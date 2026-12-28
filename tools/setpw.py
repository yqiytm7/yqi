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

# Owner deletes someone's account (YQI · People, person panel · Delete account, 22 Dec 2026).
# The app has already taken away the access; this deletes the sign-in and the person's profile (people/<uid> and what is under it).
# Inspections, reports and chats stay as a record. The owner's own account is never deleted.
dcol = db.collection("people").document(auth.get_user_by_email(OWNER).uid).collection("delReq")
dn = dok = 0
for d in dcol.where("st", "==", "new").stream():
    dn += 1
    x = d.to_dict() or {}
    em = str(x.get("email", "")).strip().lower()
    now = int(time.time() * 1000)
    try:
        if not em or "@" not in em:
            raise ValueError("no email")
        if em == OWNER:
            raise ValueError("the owner's account cannot be deleted")
        uids = []
        try:
            uids.append(auth.get_user_by_email(em).uid)
        except auth.UserNotFoundError:
            pass
        for p in db.collection("people").where("email", "==", em).stream():
            if p.id not in uids:
                uids.append(p.id)
        for uid in uids:
            ref = db.collection("people").document(uid)
            try:
                db.recursive_delete(ref)
            except Exception:
                ref.delete()
            try:
                auth.delete_user(uid)
            except auth.UserNotFoundError:
                pass
        d.reference.update({"st": "done", "doneAt": now, "n": len(uids)})
        dok += 1
    except Exception as e:
        d.reference.update({"st": "err", "err": type(e).__name__ + ": " + str(e)[:160], "doneAt": now})
print(f"delete requests: {dn}, accounts deleted: {dok}")

# Owner blocks or unblocks someone's YQI account (Settings › People › Signed-in devices › Block account, 28 Dec 2026).
# Block: the sign-in is switched off and every device's sign-in is ended (Google ends them within an hour; YQI signs the screens out within 5 minutes).
# Unblock: the sign-in is switched on again. The owner's own account is never blocked.
bcol = db.collection("people").document(auth.get_user_by_email(OWNER).uid).collection("blkReq")
bn = bok = 0
for d in bcol.where("st", "==", "new").stream():
    bn += 1
    x = d.to_dict() or {}
    em, act = str(x.get("email", "")).strip().lower(), str(x.get("act", ""))
    now = int(time.time() * 1000)
    try:
        if not em or "@" not in em:
            raise ValueError("no email")
        if em == OWNER:
            raise ValueError("the owner's account cannot be blocked")
        if act not in ("block", "unblock"):
            raise ValueError("unknown request")
        try:
            u = auth.get_user_by_email(em)
        except auth.UserNotFoundError:
            d.reference.update({"st": "done", "doneAt": now, "n": 0}); bok += 1; continue
        auth.update_user(u.uid, disabled=(act == "block"))
        if act == "block":
            auth.revoke_refresh_tokens(u.uid)
        d.reference.update({"st": "done", "doneAt": now, "n": 1})
        bok += 1
    except Exception as e:
        d.reference.update({"st": "err", "err": type(e).__name__ + ": " + str(e)[:160], "doneAt": now})
print(f"block requests: {bn}, done: {bok}")
