# 28 Dec 2026 (Hamza, owner): QC inspection keeps only Changeover. The removed QC types are deleted from the database for good,
# once: Cutting report (cutr, cutp and its _qc half), Inline (hourly), End-line, Packing random / inline, stitching inline and
# end-line forms (stc, chk, pki) and their QC signature records (qsig). He said no backup is needed (no real QC inspection was
# ever done in these types). Old-software uploads and changeovers stay. Runs once (marker meta/purge_qc_20261228).
# Logs print counts only (public repository). Locally: FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 python3 tools/purge_qc.py
import os, json, time
import firebase_admin
from firebase_admin import credentials, firestore
GONE = ["cutr", "cutp", "inline", "endline", "packing", "stc", "chk", "pki"]
if os.environ.get("FIRESTORE_EMULATOR_HOST"):
    from google.cloud import firestore as gfs
    from google.auth.credentials import AnonymousCredentials
    db = gfs.Client(project="yqi-yunus", credentials=AnonymousCredentials())
else:
    firebase_admin.initialize_app(credentials.Certificate(json.loads(os.environ["FIREBASE_SA"])))
    db = firestore.client()
mark = db.collection("meta").document("purge_qc_20261228")
if mark.get().exists:
    print("QC purge already done"); raise SystemExit(0)
qi = db.collection("qi")
docs, nos, by = {}, set(), {}
for d in qi.where("type", "in", GONE).stream():
    x = d.to_dict() or {}
    docs[d.id] = d.reference; by[x.get("type", "")] = by.get(x.get("type", ""), 0) + 1
    if x.get("no"): nos.add(str(x["no"]))
    if x.get("type") == "cutp":
        q = qi.document(d.id + "_qc")
        if q.get().exists: docs[q.id] = q; by["cutp_qc"] = by.get("cutp_qc", 0) + 1
nos = sorted(nos)
for i in range(0, len(nos), 10):
    for d in qi.where("ref", "in", nos[i:i + 10]).stream():
        if (d.to_dict() or {}).get("type") == "qsig" and d.id not in docs:
            docs[d.id] = d.reference; by["qsig"] = by.get("qsig", 0) + 1
refs = list(docs.values())
for i in range(0, len(refs), 400):
    b = db.batch()
    for r in refs[i:i + 400]: b.delete(r)
    b.commit()
mark.set({"at": int(time.time() * 1000), "n": len(refs), "by": by})
print(f"QC purge: {len(refs)} records deleted {json.dumps(by, sort_keys=True)}")
