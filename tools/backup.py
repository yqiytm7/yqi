# YQI daily copy: Firebase (Firestore) -> Supabase + MongoDB Atlas.
# Runs in GitHub Actions. Secrets: FIREBASE_SA, SUPABASE_URL, SUPABASE_KEY, MONGO_URI.
# Logs only counts (repo is public): never print document data.
import os, sys, json, base64, datetime, time
import requests
import firebase_admin
from firebase_admin import credentials, firestore
from google.cloud.firestore_v1 import DocumentReference, GeoPoint

RUN = datetime.datetime.now(datetime.timezone.utc).isoformat()
DRY = os.environ.get("DRY_RUN") == "1"
LIMIT = int(os.environ.get("LIMIT") or 0)


def clean(v):
    if isinstance(v, dict):
        return {str(k): clean(x) for k, x in v.items()}
    if isinstance(v, (list, tuple)):
        return [clean(x) for x in v]
    if isinstance(v, datetime.datetime):
        return v.isoformat()
    if isinstance(v, DocumentReference):
        return {"__ref": v.path}
    if isinstance(v, GeoPoint):
        return {"__geo": [v.latitude, v.longitude]}
    if isinstance(v, bytes):
        return {"__b64": base64.b64encode(v).decode()}
    return v


SKIP = set(os.environ.get("SKIP", "cblob,cblobc,blob,blobc,sqa_photos").split(","))  # photo/file chunks: too big for free 500 MB
SUBS = set(os.environ.get("SUBS", "chats,calls,people,meets,ws,assistant_sessions").split(","))  # the only collections with subcollections (see firestore.rules)


def pages(c, size=100):
    """All docs of a collection in short requests: one long stream was cut off by Firebase after 5 minutes."""
    last = None
    while True:
        q = c.order_by("__name__").limit(size)
        if last is not None:
            q = q.start_after(last)
        for i in range(4):
            try:
                got = list(q.stream(timeout=120)); break
            except Exception:
                if i == 3:
                    raise
                time.sleep(5 * (i + 1))
        yield from got
        if len(got) < size:
            return
        last = got[-1]


def walk(db):
    """Yield (path, collection, data) for every doc. 1 Firebase read per doc.
    Subcollections: looked up only under collections named in SUBS (chats/{id}/m, ws/_all/..., ...),
    because every lookup costs a Firebase read too."""
    def coll(c, depth):
        if c.id in SKIP:
            return
        seen = set()
        for snap in pages(c):
            seen.add(snap.id)
            yield snap.reference.path, c.id, clean(snap.to_dict() or {})
            if c.id in SUBS:
                for sub in snap.reference.collections():
                    yield from coll(sub, depth + 1)
        if depth == 1 and c.id in SUBS:  # parents that have no fields themselves (e.g. ws/_all)
            for ref in c.list_documents(page_size=500):
                if ref.id not in seen:
                    for sub in ref.collections():
                        yield from coll(sub, depth + 1)
    for c in db.collections():
        yield from coll(c, 1)


class Supa:
    def __init__(s):
        s.url = os.environ.get("SUPABASE_URL", "").rstrip("/")
        k = os.environ.get("SUPABASE_KEY", "")
        s.on = bool(s.url and k)
        s.h = {"apikey": k, "Content-Type": "application/json",
               "Prefer": "resolution=merge-duplicates,return=minimal"}
        if k.startswith("eyJ"):
            s.h["Authorization"] = "Bearer " + k
        s.buf, s.size, s.n, s.err = [], 0, 0, None

    def add(s, path, col, data):
        if not s.on or s.err:
            return
        row = {"path": path, "coll": col, "data": data, "synced_at": RUN}
        b = len(json.dumps(row, default=str))
        if s.buf and s.size + b > 3_000_000:
            s.flush()
        s.buf.append(row); s.size += b

    def flush(s):
        if not s.buf or s.err:
            return
        for i in range(3):
            r = requests.post(s.url + "/rest/v1/yqi_docs?on_conflict=path", headers=s.h,
                              data=json.dumps(s.buf, default=str), timeout=120)
            if r.status_code < 300:
                s.n += len(s.buf); break
            time.sleep(3 * (i + 1))
        else:
            s.err = "HTTP %s %s" % (r.status_code, r.text[:160])
        s.buf, s.size = [], 0


class Mongo:
    def __init__(s):
        uri = os.environ.get("MONGO_URI", "")
        s.on, s.n, s.err, s.buf = bool(uri), 0, None, []
        if s.on:
            from pymongo import MongoClient
            from urllib.parse import quote, unquote
            uri = uri.strip()
            pre, rest = uri.split("://", 1)
            if "@" in rest:  # escape user/password (special characters break the link)
                cred, host = rest.rsplit("@", 1)
                u, _, pw = cred.partition(":")
                pw = pw.strip().strip("<>")
                uri = pre + "://" + quote(unquote(u), safe="") + ":" + quote(unquote(pw), safe="") + "@" + host
            s.c = MongoClient(uri, serverSelectionTimeoutMS=20000)["yqi"]["docs"]

    def add(s, path, col, data):
        if not s.on or s.err:
            return
        from pymongo import ReplaceOne
        s.buf.append(ReplaceOne({"_id": path}, {"_id": path, "coll": col, "data": data, "synced_at": RUN}, upsert=True))
        if len(s.buf) >= 300:
            s.flush()

    def flush(s):
        if not s.buf or s.err:
            return
        try:
            s.c.bulk_write(s.buf, ordered=False); s.n += len(s.buf)
        except Exception as e:
            s.err = type(e).__name__
        s.buf = []


def wait_for_slot():
    """Scheduled runs start just before Firebase's daily limit resets (08:00 UTC, 1 PM Pakistan),
    so the copy never eats the reads the app needs. GitHub starts them at uneven times, so wait here."""
    if os.environ.get("GITHUB_EVENT_NAME") != "schedule":
        return
    now = datetime.datetime.now(datetime.timezone.utc)
    at = now.replace(hour=7, minute=35, second=0, microsecond=0)
    if now > at + datetime.timedelta(minutes=20):
        sys.exit("started too late (after the safe time), skipped today")
    time.sleep(max(0, (at - now).total_seconds()))


def main():
    wait_for_slot()
    sa = json.loads(os.environ["FIREBASE_SA"])
    firebase_admin.initialize_app(credentials.Certificate(sa))
    db = firestore.client()
    sp, mg = (None, None) if DRY else (Supa(), Mongo())
    tot, by, size = 0, {}, 0
    for path, col, data in walk(db):
        tot += 1
        top = path.split("/")[0] + ("/" + col if col != path.split("/")[0] else "")
        by[top] = by.get(top, 0) + 1
        size += len(json.dumps(data, default=str))
        if not DRY:
            sp.add(path, col, data); mg.add(path, col, data)
        if LIMIT and tot >= LIMIT:
            print("test run: stopped at", LIMIT, "docs"); break
    if not DRY:
        sp.flush(); mg.flush()
    print("docs read from Firebase:", tot, "| approx size MB:", round(size / 1e6, 1))
    for k in sorted(by, key=lambda k: -by[k])[:40]:
        print("  ", k, by[k])
    if not DRY:
        print("Supabase:", "off" if not sp.on else (sp.n, sp.err or "ok"))
        print("MongoDB:", "off" if not mg.on else (mg.n, mg.err or "ok"))
        if (sp.on and sp.err) or (mg.on and mg.err):
            sys.exit(1)


if __name__ == "__main__":
    main()
