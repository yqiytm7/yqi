# YQI chat reminders on the phone, even when YQI is closed (26 Dec 2026).
# Runs with the 5-minute job (.github/workflows/setpw.yml). Two small Firestore queries a run:
#   meetings that start in the next 15 minutes  -> everyone in the meeting
#   tasks that fall due in the next 35 minutes   -> the person who has to do it
# Each one is sent once (rem / drem marks on the meeting or task). Logs print counts only (public repository).
import os, json, time
from datetime import datetime, timezone, timedelta
import firebase_admin
from firebase_admin import credentials, firestore, messaging
if not firebase_admin._apps:
    firebase_admin.initialize_app(credentials.Certificate(json.loads(os.environ["FIREBASE_SA"])))
db = firestore.client()
PKT = timezone(timedelta(hours=5))
now = int(time.time() * 1000)
TOK = {}
def tokens(uid):
    if uid not in TOK:
        d = db.collection("people").document(uid).get()
        TOK[uid] = list(((d.to_dict() or {}).get("fcm") or {}).values()) if d.exists else []
    return [t for t in TOK[uid] if isinstance(t, str) and len(t) > 20]
def hm(ms):
    return datetime.fromtimestamp(ms / 1000, PKT).strftime("%H:%M")
def send(uids, title, body, kind):
    msgs = []
    for u in uids:
        for t in tokens(u):
            msgs.append(messaging.Message(token=t, notification=messaging.Notification(title=title[:80], body=body[:200]), data={"cid": "", "kind": kind},
                android=messaging.AndroidConfig(priority="high", ttl=timedelta(hours=2), notification=messaging.AndroidNotification(channel_id="yqi_msg", sound="default", tag=kind)),
                webpush=messaging.WebpushConfig(headers={"Urgency": "high", "TTL": "7200"}, notification=messaging.WebpushNotification(icon="https://yqi-app.pages.dev/icon-192.png", tag=kind), fcm_options=messaging.WebpushFCMOptions(link="https://yqi-app.pages.dev/"))))
    ok = 0
    for i in range(0, len(msgs), 400):
        try:
            r = messaging.send_each(msgs[i:i + 400]); ok += r.success_count
        except Exception as e:
            print("send failed:", type(e).__name__)
    return ok
sent = meets = tasks = 0
try:
    for d in db.collection("meets").where("at", ">=", now - 5 * 60000).where("at", "<=", now + 15 * 60000).stream():
        x = d.to_dict() or {}
        if x.get("kind") == "task" or x.get("rem") or x.get("done") or x.get("adhoc"):
            continue
        meets += 1
        mem = [u for u in (x.get("members") or []) if isinstance(u, str)]
        sent += send(mem, "📅 " + str(x.get("title") or "Meeting") + " at " + hm(int(x.get("at") or now)), "Your YQI meeting starts soon. Open YQI chat to join.", "meet")
        d.reference.update({"rem": now})
except Exception as e:
    print("meetings:", type(e).__name__)
try:
    for d in db.collection("meets").where("due", ">=", now - 10 * 60000).where("due", "<=", now + 35 * 60000).stream():
        x = d.to_dict() or {}
        if x.get("kind") != "task" or x.get("done") or x.get("drem"):
            continue
        tasks += 1
        who = x.get("who")
        if isinstance(who, str) and who:
            sent += send([who], "⏰ Task due at " + hm(int(x.get("due") or now)), str(x.get("t") or "A task")[:180], "task")
        d.reference.update({"drem": now})
except Exception as e:
    print("tasks:", type(e).__name__)
print(f"reminders: meetings {meets}, tasks {tasks}, sent {sent}")
