# Owner sets a temporary password for a user (YQI · People & access).
# The owner writes people/<ownerUid>/pwReq/<id> {email, pw, st:"new"} in the app. This job sets that password on the
# user's account, marks people/<userUid>.pwTemp = true (the app then asks "keep this password or change it?"),
# and blanks the password in the request. Logs print counts only (public repository).
import os, json, time
import firebase_admin
from firebase_admin import credentials, firestore, auth
OWNER = "yqi.ytm7@gmail.com"
firebase_admin.initialize_app(credentials.Certificate(json.loads(os.environ["FIREBASE_SA"])))
db = firestore.client()
col = db.collection("people").document(auth.get_user_by_email(OWNER).uid).collection("pwReq")
n = ok = 0
for d in col.where("st", "==", "new").stream():
    n += 1
    x = d.to_dict() or {}
    em, pw = str(x.get("email", "")).strip().lower(), str(x.get("pw", ""))
    now = int(time.time() * 1000)
    try:
        if len(pw) < 6:
            raise ValueError("password must have at least 6 characters")
        u = auth.get_user_by_email(em)
        auth.update_user(u.uid, password=pw, email_verified=True)
        db.collection("people").document(u.uid).set({"pwTemp": True, "pwTempAt": now}, merge=True)
        d.reference.update({"st": "done", "pw": "", "doneAt": now})
        ok += 1
    except Exception as e:
        d.reference.update({"st": "err", "pw": "", "err": type(e).__name__ + ": " + str(e)[:160], "doneAt": now})
print(f"requests: {n}, passwords set: {ok}")
