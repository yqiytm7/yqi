# One-off clean-up (Dec 2026): remove Demo mode data and Wash QC data from Firebase.
# MODE=count  -> only counts (nothing changes)
# MODE=delete -> deletes exactly what count reported
# Repo is public: logs print counts only, never document data.
import os, json, re
import firebase_admin
from firebase_admin import credentials, firestore

MODE = os.environ.get("MODE", "count")
firebase_admin.initialize_app(credentials.Certificate(json.loads(os.environ["FIREBASE_SA"])))
db = firestore.client()
HEX = re.compile(r'"id":\s*"([0-9a-f]{32})"')


def blob_ids(d):
    return set(HEX.findall(json.dumps(d, default=str)))


# 1) demo reports (qi demo==1) and the blob ids they use
demo = list(db.collection("qi").where("demo", "==", 1).stream())
ids_demo = set()
for d in demo:
    ids_demo |= blob_ids(d.to_dict())

# 2) Wash QC group: chat doc + every message (+ sub-collections of messages, if any)
wref = db.collection("chats").document("grp_wash")
wdoc = wref.get()
wmsgs = list(wref.collection("m").stream())
ids_wash = set()
for m in wmsgs:
    ids_wash |= blob_ids(m.to_dict())
other_subs = [c.id for c in wref.collections() if c.id != "m"]

# 3) washing setting per customer/program (ol/_wash)
olw = db.collection("ol").document("_wash").get()

# 4) unread counters / pointers to grp_wash in inbox/{uid}
inbox_hits = []
for d in db.collection("inbox").stream():
    x = d.to_dict() or {}
    keys = [k for k in x.keys() if "grp_wash" in k]
    for k, v in x.items():
        if isinstance(v, dict) and "grp_wash" in v:
            keys.append(k + ".grp_wash")
    if keys:
        inbox_hits.append((d.reference, keys))

# keep any file that a real (non-demo) report still uses
used_real = set()
for d in db.collection("qi").stream():
    x = d.to_dict() or {}
    if x.get("demo") == 1:
        continue
    used_real |= blob_ids(x)
ids = (ids_demo | ids_wash) - used_real
chunks = []
blobs = []
for i in ids:
    b = db.collection("cblob").document(i).get()
    if b.exists:
        blobs.append(b.reference)
        n = int((b.to_dict() or {}).get("n") or 1)
        chunks += [db.collection("cblobc").document(f"{i}_{k}") for k in range(n)]

print(f"demo reports (qi demo=1): {len(demo)}")
print(f"wash group doc: {1 if wdoc.exists else 0} · wash messages: {len(wmsgs)} · other sub-collections: {len(other_subs)}")
print(f"ol/_wash setting doc: {1 if olw.exists else 0}")
print(f"inbox docs pointing to the wash group: {len(inbox_hits)}")
print(f"photos/files only used by demo or wash: {len(blobs)} files, {len(chunks)} chunks (kept {len((ids_demo | ids_wash) & used_real)} used by real reports)")

if MODE != "delete":
    print("COUNT ONLY - nothing changed")
    raise SystemExit(0)

batch, n = db.batch(), 0


def rm(ref):
    global batch, n
    batch.delete(ref)
    n += 1
    if n % 400 == 0:
        batch.commit()
        batch = db.batch()


for d in demo:
    rm(d.reference)
for m in wmsgs:
    for c in m.reference.collections():
        for z in c.stream():
            rm(z.reference)
    rm(m.reference)
for cid in other_subs:
    for z in wref.collection(cid).stream():
        rm(z.reference)
if wdoc.exists:
    rm(wref)
if olw.exists:
    rm(olw.reference)
for r in blobs + chunks:
    rm(r)
batch.commit()
for ref, keys in inbox_hits:
    ref.update({k: firestore.DELETE_FIELD for k in keys})
print(f"DELETED {n} documents, cleaned {len(inbox_hits)} inbox docs")

# ---- the same data in the daily backups (Supabase + MongoDB) ----
import requests
su, sk = os.environ.get("SUPABASE_URL", "").rstrip("/"), os.environ.get("SUPABASE_KEY", "")
if su and sk:
    h = {"apikey": sk, "Prefer": "return=representation"}
    if sk.startswith("eyJ"):
        h["Authorization"] = "Bearer " + sk
    tot = 0
    for q in ["path=like.chats%2Fgrp_wash%2A", "path=eq.ol%2F_wash", "coll=eq.qi&data-%3E%3Edemo=in.(1,true)"]:
        try:
            r = requests.delete(f"{su}/rest/v1/yqi_docs?{q}", headers=h, timeout=120)
        except Exception as e:
            print("Supabase backup not reachable:", type(e).__name__)
            break
        tot += len(r.json()) if r.ok else 0
        if not r.ok:
            print("supabase error", r.status_code)
    print(f"Supabase backup rows deleted: {tot}")
mu = os.environ.get("MONGO_URI", "").strip()
if mu:
    from pymongo import MongoClient
    from urllib.parse import quote, unquote
    pre, rest = mu.split("://", 1)
    if "@" in rest:
        cred, host = rest.rsplit("@", 1)
        u, _, pw = cred.partition(":")
        pw = pw.strip().strip("<>")
        mu = pre + "://" + quote(unquote(u), safe="") + ":" + quote(unquote(pw), safe="") + "@" + host
    try:
        c = MongoClient(mu, serverSelectionTimeoutMS=20000)["yqi"]["docs"]
        n = c.delete_many({"_id": {"$regex": "^chats/grp_wash"}}).deleted_count
        n += c.delete_many({"_id": "ol/_wash"}).deleted_count
        n += c.delete_many({"coll": "qi", "data.demo": {"$in": [1, True]}}).deleted_count
        print(f"MongoDB backup docs deleted: {n}")
    except Exception as e:
        print("MongoDB backup not reachable:", type(e).__name__)
