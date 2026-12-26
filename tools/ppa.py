# YQI pre-production alerts, server part (26 Dec 2026). Runs with the 5-minute job (.github/workflows/setpw.yml), after remind.py.
# The app makes the alerts (qi records of type "ppa") when a One-liner brings a New / One-time program; this job:
#   1. sends each new alert: a message from "YQI Pre-production" to the QA manager (chat) with the answer buttons, the same card in the group, a phone notification
#   2. writes each answer into the group (when the phone could not) and keeps every copy of the card up to date; all 4 recorded closes the alert
#   3. once a working day (Sunday not), at the owner's hour: an alert still without an answer (or a "will do" past its date) goes one step up:
#      reminder to the QA manager, then his senior, then that senior, then straight to the top of Deputation (Obaid sahab), each with the dates so far
# Nothing at all while Settings › Deputation › Pre-production alerts is Off (ol/_ppa mode). In Test only the test accounts get anything.
# Reads: 1 a run while Off. Logs print counts only (public repository).
import os, json, time
from datetime import datetime, timezone, timedelta
import firebase_admin
from firebase_admin import credentials, firestore, messaging

PKT = timezone(timedelta(hours=5))
PPT = [("PPM", "PP Meeting"), ("SE", "Sample Evaluation"), ("AC", "Assembly Changeover"), ("TR", "1st Bulk Output (Trial Run)")]
BOT = "yqi"
DRY = os.environ.get("PPA_DRY") == "1"          # tests: no phone notifications, they are printed


def client():
    if os.environ.get("FIRESTORE_EMULATOR_HOST"):
        from google.auth.credentials import AnonymousCredentials
        from google.cloud import firestore as gcf
        return gcf.Client(project=os.environ.get("PPA_PROJECT", "demo-yqi"), credentials=AnonymousCredentials())
    if not firebase_admin._apps:
        firebase_admin.initialize_app(credentials.Certificate(json.loads(os.environ["FIREBASE_SA"])))
    return firestore.client()


def nowms():
    return int(os.environ.get("PPA_NOW") or time.time() * 1000)


def day(ms):
    return datetime.fromtimestamp(ms / 1000, PKT).strftime("%d %b")


def ymd(ms):
    return datetime.fromtimestamp(ms / 1000, PKT).strftime("%Y-%m-%d")


def nm(T):
    return dict(PPT).get(T, T)


def ok(a):
    return bool(a) and a.get("s") in ("done", "yqi", "no")


def st_txt(a):
    a = a or {}
    s = a.get("s")
    if s == "yqi":
        return "Done in YQI" + (" · " + str(a.get("no")) if a.get("no") else "")
    if s == "done":
        pl = (a.get("app") or "another app") if a.get("pl") == "Other" else (a.get("pl") or "")
        return "Done on " + pl + (" · " + str(a.get("no")) if a.get("no") else "")
    if s == "will":
        return "Will do" + (" by " + datetime.strptime(a["d"], "%Y-%m-%d").strftime("%d %b") if a.get("d") else "")
    return "No answer yet"


def place(x):
    fl = x.get("floors") or []
    p = [", ".join(fl[:2]) + (" +" + str(len(fl) - 2) if len(fl) > 2 else "")]
    if x.get("n"):
        p.append(str(x["n"]) + (" YTM" if x["n"] == 1 else " YTMs"))
    if x.get("qty"):
        p.append("{:,}".format(int(x["qty"])) + " sets")
    if x.get("insp"):
        p.append("plan inspection " + datetime.strptime(x["insp"], "%Y-%m-%d").strftime("%d %b"))
    return " · ".join([z for z in p if z])


def working_days(a_ms, b_ms):
    """working days (Sunday not) after day a up to and including day b"""
    a = datetime.fromtimestamp(a_ms / 1000, PKT).date()
    b = datetime.fromtimestamp(b_ms / 1000, PKT).date()
    n, d = 0, a
    while d < b:
        d += timedelta(days=1)
        if d.weekday() != 6:
            n += 1
    return n


class Job:
    def __init__(self, db):
        self.db = db
        self.now = nowms()
        self.uids = {}
        self.chats = {}
        self.sent = 0
        self.log = {"new": 0, "answers": 0, "closed": 0, "steps": 0, "gaps": 0}

    # ---------- people and chats ----------
    def uid(self, email):
        e = str(email or "").strip().lower()
        if not e:
            return ""
        if e not in self.uids:
            u = ""
            for v in (e, email):
                for d in self.db.collection("people").where("email", "==", v).limit(1).stream():
                    u = d.id
                if u:
                    break
            self.uids[e] = u
        return self.uids[e]

    def tokens(self, uid):
        d = self.db.collection("people").document(uid).get()
        return [t for t in (((d.to_dict() or {}).get("fcm") or {}).values()) if isinstance(t, str) and len(t) > 20] if d.exists else []

    def push(self, uids, title, body, cid):
        msgs = []
        for u in uids:
            if not u or u == BOT:
                continue
            if DRY:
                print("PUSH", u, "|", title, "|", body[:80])
                self.sent += 1
                continue
            for t in self.tokens(u):
                msgs.append(messaging.Message(token=t, notification=messaging.Notification(title=title[:80], body=body[:200]), data={"cid": cid, "kind": "pp"},
                    android=messaging.AndroidConfig(priority="high", ttl=timedelta(hours=12), notification=messaging.AndroidNotification(channel_id="yqi_msg", sound="default", tag="pp")),
                    webpush=messaging.WebpushConfig(headers={"Urgency": "high", "TTL": "43200"}, notification=messaging.WebpushNotification(icon="https://yqi-app.pages.dev/icon-192.png", tag="pp"), fcm_options=messaging.WebpushFCMOptions(link="https://yqi-app.pages.dev/"))))
        for i in range(0, len(msgs), 400):
            try:
                r = messaging.send_each(msgs[i:i + 400])
                self.sent += r.success_count
            except Exception as e:
                print("push failed:", type(e).__name__)

    def chat(self, cid):
        if cid not in self.chats:
            d = self.db.collection("chats").document(cid).get()
            self.chats[cid] = d.to_dict() if d.exists else None
        return self.chats[cid]

    def dm(self, uid):
        cid = "dm_" + "_".join(sorted([uid, BOT]))
        if not self.chat(cid):
            c = {"type": "dm", "members": sorted([uid, BOT]), "at": self.now, "made": self.now, "by": BOT, "n": {}, "rd": {}}
            self.db.collection("chats").document(cid).set(c, merge=True)
            self.chats[cid] = c
        return cid

    def group(self, gid, members, test):
        c = self.chat(gid)
        if not c:
            c = {"type": "group", "title": "Pre-production TEST" if test else "QA Alerts", "desc": "Test of pre-production alerts (only test accounts)" if test else "Inspection fail alerts and urgent quality issues",
                 "members": sorted(set([BOT] + members)), "admins": [BOT], "at": self.now, "made": self.now, "by": BOT, "n": {}, "rd": {}, "open": 0 if test else 1}
            self.db.collection("chats").document(gid).set(c, merge=True)
            self.chats[gid] = c
            return gid
        add = [u for u in members + [BOT] if u and u not in (c.get("members") or [])]
        if add:
            self.db.collection("chats").document(gid).update({"members": firestore.ArrayUnion(add)})
            c["members"] = (c.get("members") or []) + add
        return gid

    def post(self, cid, m, by=BOT):
        m = dict(m)
        m.setdefault("k", "text")
        m["by"] = by
        m["at"] = self.now
        ref = self.db.collection("chats").document(cid).collection("m").document()
        ref.set(m)
        c = self.chat(cid) or {}
        u = {"at": self.now, "last": {"t": str(m.get("t", ""))[:120], "by": by, "at": self.now, "k": m["k"]}}
        for x in c.get("members") or []:
            if x != by and x != BOT:
                u["n." + x] = firestore.Increment(1)
        self.db.collection("chats").document(cid).update(u)
        return "chats/" + cid + "/m/" + ref.id

    def mirror(self, x, upd):
        for p in x.get("msgs") or []:
            try:
                self.db.document(p).update(upd)
            except Exception as e:
                print("card update failed:", type(e).__name__)

    # ---------- 1. a new alert ----------
    def card(self, x, uid):
        return {"id": x["_id"], "u": uid, "cust": x.get("cust", ""), "prog": x.get("prog", ""), "ty": x.get("ty", "N"), "pl": place(x), "insp": x.get("insp", ""), "t": x.get("t") or {}, "lv": x.get("lv") or 0, "test": bool(x.get("test"))}

    def send_new(self, ref, x, S):
        test = bool(x.get("test"))
        uid = x.get("asgU") or self.uid(x.get("asg"))
        if not uid:
            gap = (x.get("asgName") or x.get("asg") or "The QA manager") + " has no YQI chat account yet (signed in at least once)"
            ref.update({"st": "gap", "ppNew": False, "ppOpen": False, "gap": firestore.ArrayUnion([gap]), "ppSrv": self.now})
            self.log["gaps"] += 1
            return
        tu = [u for u in (self.uid(e) for e in (S.get("test") or [])) if u] if test else []
        gid = self.group("grp_pp_test" if test else (S.get("grp") or "grp_qa_alerts"), (tu or [uid]) if test else [uid], test)
        ty = "One-time" if x.get("ty") == "O" else "New"
        who = (x.get("asgName") or "").split(" ")[0]
        txt = ("TEST · real QA manager: " + (x.get("asgName") or "—") + "\n" if test else "") + "🆕 " + ty + " program: " + x.get("cust", "") + " · " + x.get("prog", "") + "\n" + place(x) + "\n" + (who + ", please" if who else "Please") + " answer for the 4 pre-production inspections."
        dmc = self.dm(uid)
        c = self.card(x, uid)
        p1 = self.post(dmc, {"t": txt, "pp": c})
        p2 = self.post(gid, {"t": txt, "pp": c})
        self.push([uid], "🆕 Pre-production: " + x.get("cust", "") + " · " + x.get("prog", ""), "Answer for the 4 inspections: I will do it, or Done already with the report number", dmc)
        ref.update({"st": "open", "ppNew": False, "sentAt": self.now, "asgU": uid, "grp": gid, "msgs": [p1, p2], "tS": x.get("t") or {}, "lastAt": self.now, "ppSrv": self.now})
        self.log["new"] += 1

    # ---------- 2. answers ----------
    def answers(self, ref, x):
        T, T0 = x.get("t") or {}, x.get("tS") or {}
        new = [k for k, _ in PPT if (T.get(k) or {}).get("s") and json.dumps(T.get(k), sort_keys=True, default=str) != json.dumps(T0.get(k), sort_keys=True, default=str)]
        if not new and x.get("st") != "open":
            return
        gid = x.get("grp")
        for k in new:
            a = T[k]
            self.log["answers"] += 1
            if a.get("s") in ("done", "will") and not a.get("g") and gid and self.chat(gid):
                by = x.get("asgU") or BOT
                if by not in (self.chat(gid).get("members") or []):
                    by = BOT
                t = ("🗓 " if a.get("s") == "will" else "✅ ") + (a.get("n") or x.get("asgName") or "") + ": " + nm(k) + " for " + x.get("cust", "") + " · " + x.get("prog", "") + " — " + st_txt(a) + ("\n" + a["note"] if a.get("note") else "")
                f = a.get("f") or {}
                self.post(gid, {"k": "file", "t": t, "f": {"id": f.get("id"), "name": f.get("n") or "report", "size": 0}} if f.get("id") else {"t": t}, by)
        upd = {"tS": T, "ppSrv": self.now}
        card = {"pp.t": T}
        if all(ok(T.get(k)) for k, _ in PPT) or x.get("st") == "no":
            upd.update({"st": x.get("st") if x.get("st") == "no" else "done", "ppOpen": False, "doneAt": self.now})
            card["pp.done"] = True
            if gid and self.chat(gid) and x.get("st") != "no":
                self.post(gid, {"t": "✅ All 4 pre-production inspections recorded: " + x.get("cust", "") + " · " + x.get("prog", "") + "\n" + " · ".join(nm(k) + ": " + st_txt(T.get(k)) for k, _ in PPT)})
            self.log["closed"] += 1
        self.mirror(x, card)
        ref.update(upd)

    # ---------- 3. the reporting line ----------
    def ladder(self, x, S):
        top = S.get("top") or {}
        ch = [c for c in (x.get("chain") or []) if c.get("n")]
        if not top.get("n") and ch:
            top = ch[-1]
        L, seen = [{"n": x.get("asgName") or "QA manager", "e": x.get("asg"), "r": "qa"}], {str(x.get("asg") or "").lower() or "-"}
        for i, c in enumerate([ch[0] if len(ch) > 0 else None, ch[1] if len(ch) > 1 else None, top if top.get("n") else None]):
            if not c:
                continue
            k = str(c.get("e") or "").lower() or c.get("n")
            if k in seen:
                continue
            seen.add(k)
            L.append({"n": c.get("n"), "e": c.get("e") or "", "r": "top" if c is top else "sr"})
        if L[-1]["r"] != "top" and len(L) > 1:
            L[-1]["r"] = "top"
        return L

    def step(self, ref, x, S, test, tu):
        td = ymd(self.now)
        T = x.get("t") or {}
        pend = [k for k, _ in PPT if not ok(T.get(k)) and (not (T.get(k) or {}).get("s") or ((T.get(k) or {}).get("s") == "will" and (T.get(k) or {}).get("d", "9") < td))]
        if not pend:
            return
        last = x.get("lastAt") or x.get("sentAt") or self.now
        if test and S.get("testMin"):
            if self.now - last < int(S["testMin"]) * 60000:
                return
        elif working_days(last, self.now) < int(S.get("days") or 1):
            return
        L = self.ladder(x, S)
        lv = int(x.get("lv") or 0)
        rem = list(x.get("rem") or [])
        while lv < len(L):
            p = L[lv]
            lv += 1
            uid = self.uid(p["e"]) if p["e"] else ""
            if not uid:
                rem.append({"at": self.now, "lv": lv, "to": p["n"], "gap": "no YQI account linked" if not p["e"] else "no YQI chat account yet"})
                self.log["gaps"] += 1
                continue
            dates = ["sent to " + (x.get("asgName") or "QA manager") + " " + day(x.get("sentAt") or last)] + [("reminded " if r.get("lv") == 1 else "") + str(r.get("to")) + " " + day(r["at"]) for r in rem if not r.get("gap")]
            what = x.get("cust", "") + " · " + x.get("prog", "") + " (" + ("One-time" if x.get("ty") == "O" else "New") + ", " + place(x) + ")"
            pl = ", ".join(nm(k) + (" (will do by " + datetime.strptime(T[k]["d"], "%Y-%m-%d").strftime("%d %b") + ")" if (T.get(k) or {}).get("s") == "will" and T[k].get("d") else "") for k in pend)
            why = "; ".join(str((T.get(k) or {}).get("note")) for k in pend if (T.get(k) or {}).get("note"))
            if p["r"] == "qa":
                txt = "⏰ Reminder: " + what + "\nStill open: " + pl + "\nFirst sent " + day(x.get("sentAt") or last) + ". Please answer: I will do it, or Done already with the report number."
            elif p["r"] == "top":
                txt = "⛔ Not done despite reminders: " + what + "\nQA manager: " + (x.get("asgName") or "—") + "\nStill open: " + pl + "\nDates: " + "; ".join(dates) + "\nReason given: " + (why or "none")
            else:
                txt = "⏰ Up the reporting line: " + (x.get("asgName") or "The QA manager") + " has not " + ("answered" if any(not (T.get(k) or {}).get("s") for k in pend) else "done it") + " for " + what + "\nStill open: " + pl + "\nDates: " + "; ".join(dates) + ("\nReason given: " + why if why else "") + "\nPlease follow up."
            if test:
                txt = "TEST · would go to " + p["n"] + "\n" + txt
            to = tu if test else [uid]
            card = self.card(dict(x, lv=lv), x.get("asgU") or "")
            msgs = list(x.get("msgs") or [])
            for u in to:
                msgs.append(self.post(self.dm(u), {"t": txt, "pp": card}))
            gid = x.get("grp")
            if gid and self.chat(gid):
                self.post(gid, {"t": txt})
            self.push(to, ("⛔ " if p["r"] == "top" else "⏰ ") + "Pre-production: " + x.get("cust", "") + " · " + x.get("prog", ""), txt.split("\n")[0][:180], self.dm(to[0]) if to else "")
            rem.append({"at": self.now, "lv": lv, "to": p["n"], "e": p["e"], "top": p["r"] == "top"})
            self.log["steps"] += 1
            self.mirror({"msgs": x.get("msgs")}, {"pp.lv": lv})
            ref.update({"lv": lv, "rem": rem, "lastAt": self.now, "msgs": msgs[-12:], "ppSrv": self.now})
            return
        ref.update({"lv": lv, "rem": rem, "lastAt": self.now, "ppSrv": self.now})

    # ---------- the run ----------
    def run(self):
        sref = self.db.collection("ol").document("_ppa")
        sd = sref.get()
        S = sd.to_dict() if sd.exists else {}
        mode = S.get("mode") or "off"
        if mode not in ("test", "on"):
            print("pre-production: off")
            return
        test = mode == "test"
        srv = S.get("srv") or {}
        tu = [u for u in (self.uid(e) for e in (S.get("test") or [])) if u] if test else []
        last = srv.get("last") or datetime(2020, 1, 1, tzinfo=timezone.utc)
        mx = last
        # new alerts (ppNew stays true until sent, so an alert made while the mode was different is sent when it fits)
        for d in self.db.collection("qi").where("ppNew", "==", True).limit(200).stream():
            x = d.to_dict() or {}
            x["_id"] = d.id
            if x.get("type") != "ppa" or bool(x.get("test")) != test or x.get("st") != "new":
                continue
            try:
                self.send_new(d.reference, x, S)
            except Exception as e:
                print("alert failed:", type(e).__name__, str(e)[:80])
        # answers and owner changes since the last run
        for d in self.db.collection("qi").where("ppUp", ">", last).order_by("ppUp").limit(300).stream():
            x = d.to_dict() or {}
            x["_id"] = d.id
            if x.get("ppUp") and x["ppUp"] > mx:
                mx = x["ppUp"]
            if x.get("type") != "ppa" or bool(x.get("test")) != test:
                continue
            try:
                if x.get("st") in ("open", "no") and x.get("sentAt"):
                    self.answers(self.db.collection("qi").document(d.id), dict(self.db.collection("qi").document(d.id).get().to_dict() or {}, _id=d.id))
            except Exception as e:
                print("alert failed:", type(e).__name__, str(e)[:80])
        # once a working day at the owner's hour (in Test with fast steps: every run)
        p = datetime.fromtimestamp(self.now / 1000, PKT)
        due = (test and S.get("testMin")) or (p.weekday() != 6 and p.hour >= int(S.get("hour") or 10) and srv.get("escDay") != p.strftime("%Y-%m-%d"))
        esc = 0
        if due:
            for d in self.db.collection("qi").where("ppOpen", "==", True).limit(800).stream():
                x = d.to_dict() or {}
                x["_id"] = d.id
                if x.get("type") != "ppa" or bool(x.get("test")) != test or x.get("st") != "open":
                    continue
                esc += 1
                try:
                    self.step(d.reference, x, S, test, tu)
                except Exception as e:
                    print("step failed:", type(e).__name__, str(e)[:80])
        nsrv = {"at": self.now, "last": mx, "sent": int(srv.get("sent") or 0) + self.sent + self.log["new"] * 2}
        nsrv["escDay"] = p.strftime("%Y-%m-%d") if due and not test else srv.get("escDay", "")
        sref.set({"srv": nsrv}, merge=True)
        print("pre-production:", mode, self.log, "checked", esc, "push", self.sent)


if __name__ == "__main__":
    try:
        Job(client()).run()
    except Exception as e:
        print("pre-production failed:", type(e).__name__)
