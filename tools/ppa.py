# YQI pre-production alerts, server part (26 Dec 2026). Runs with the 5-minute job (.github/workflows/setpw.yml), after remind.py.
# The owner sends each alert himself from Workload (the app posts the card in chat). This job only:
#   once a working day (Sunday not), at the owner's hour: an alert still without an answer (or a "will do" past its date) goes one step up:
#      reminder to the QA manager, then his senior, then that senior, then straight to the top of Deputation (Obaid sahab), each with the dates so far
# Nothing at all unless the owner has turned the reminders on (Settings › Deputation › Pre-production alerts, ol/_ppa rem = "on").
# Since 27 Dec 2026 the owner sends alerts by hand from the app. Since 1 Jan 2027 the job also sends the queued ones (auto()), only while the owner's
# switch "Send by themselves" is On (ol/_ppa auto = "on"); Off = nothing new is sent.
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
    return bool(a) and a.get("s") in ("done", "yqi", "ext", "no")


def st_txt(a):
    a = a or {}
    s = a.get("s")
    if s == "yqi":
        return "Done in YQI" + (" · " + str(a.get("no")) if a.get("no") else "")
    if s == "done":
        pl = (a.get("app") or "another app") if a.get("pl") == "Other" else (a.get("pl") or "")
        return "Done on " + pl + (" · " + str(a.get("no")) if a.get("no") else "")
    if s == "ext":
        return "Explained · report " + str(a.get("no") or "")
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


# 1 Jan 2027: the QA manager is not in YQI (or Deputation names nobody): the app queues the alert for the senior above him, x["sub"] = {n: the manager's name or ""}
def sub_of(x):
    s = x.get("sub")
    return {"n": str(s.get("n") or "")} if isinstance(s, dict) else None


def sub_note(x):
    s = sub_of(x)
    if not s:
        return ""
    return "In place of " + s["n"] + ", who is not in the YQI app" if s["n"] else "No QA manager is set for this customer, so it comes to you"


def to_txt(x, d="the QA manager"):
    """who it went to, and in whose place"""
    s = sub_of(x)
    return (x.get("asgName") or d) + ((" (in place of " + s["n"] + ", no YQI account)" if s["n"] else " (no QA manager in Deputation)") if s else "")


def sub_txt(n, L):
    """the separate message for the senior, before the cards of one missing person (n = "": customers without a QA manager)"""
    k = len(L)
    it, card, ur = ("this pre-production alert comes", "the card", "is ka") if k == 1 else ("these " + str(k) + " pre-production alerts come", "each card", "in ka")
    how = "I will do it, or Explain (done in another app: report number and the report PDF)."
    pr = "\n".join("• " + x.get("cust", "") + " · " + x.get("prog", "") for _, x in L[:15]) + ("\n• and " + str(k - 15) + " more" if k > 15 else "")
    if n:
        return "⚠️ Your person " + n + " is not available in the YQI app (no account yet), so " + it + " to you:\n" + pr + "\nPlease answer " + card + " below in place of " + n + ": " + how + "\nAap ka banda " + n + " YQI app mein available nahin hai, is liye " + ur + " jawab aap dein."
    return "⚠️ No QA manager is available in the YQI app for " + ("this customer" if k == 1 else "these customers") + ", so " + it + " to you:\n" + pr + "\nPlease answer " + card + " below, or tell us who the QA manager is: " + how + "\n" + ("Is customer" if k == 1 else "In customers") + " ka QA manager YQI app mein available nahin hai, is liye " + ur + " jawab aap dein."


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
        self.seq = getattr(self, "seq", 0) + 1
        m["at"] = self.now + self.seq  # keeps the order of messages posted in one run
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
        return {"id": x["_id"], "u": uid, "cust": x.get("cust", ""), "prog": x.get("prog", ""), "ty": x.get("ty", "N"), "pl": place(x), "insp": x.get("insp", ""), "t": x.get("t") or {}, "sel": x.get("sel") or [k for k, _ in PPT], "lv": x.get("lv") or 0, "test": bool(x.get("test")), **({"note": " · ".join([z for z in (sub_note(x), str(x.get("note") or "")) if z])} if sub_of(x) else {})}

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
        # nobody above the person chosen as the top gets a reminder (1 Jan 2027)
        tk = str(top.get("e") or "").lower()
        if tk and tk == str(x.get("asg") or "").lower():
            return L
        for i, c in enumerate(ch):
            if (tk and str(c.get("e") or "").lower() == tk) or (top.get("n") and c.get("n") == top.get("n")):
                ch = ch[:i + 1]
                break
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
        sel = x.get("sel") or [k for k, _ in PPT]
        pend = [k for k, _ in PPT if k in sel and not ok(T.get(k)) and (not (T.get(k) or {}).get("s") or ((T.get(k) or {}).get("s") == "will" and (T.get(k) or {}).get("d", "9") < td))]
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
                txt = "⏰ Reminder: " + what + ("\n" + sub_note(x) if sub_of(x) else "") + "\nStill open: " + pl + "\nFirst sent " + day(x.get("sentAt") or last) + ". Please answer in YQI chat: I will do it, or Explain with the report number and the report PDF."
            elif p["r"] == "top":
                txt = "⛔ Not done despite reminders: " + what + "\nQA manager: " + to_txt(x, "—") + "\nStill open: " + pl + "\nDates: " + "; ".join(dates) + "\nReason given: " + (why or "none")
            else:
                txt = "⏰ Up the reporting line: " + to_txt(x, "The QA manager") + " has not " + ("answered" if any(not (T.get(k) or {}).get("s") for k in pend) else "done it") + " for " + what + "\nStill open: " + pl + "\nDates: " + "; ".join(dates) + ("\nReason given: " + why if why else "") + "\nPlease follow up."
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

    # ---------- 3. 1 Jan 2027: alerts that go by themselves ----------
    # The app puts each New / One-time program of the week in a queue (qi pp_..., ppQ true, sendFrom = Monday of its week). While the
    # owner's switch is On (ol/_ppa auto = "on"), every run sends the queued programs whose week has started: one card per program in the
    # QA manager's DM with YQI, a short summary first when one person gets more than one, one summary in QA Alerts, one phone notification.
    # A program of a week that ended before it could go is marked "not sent" (never sent late). No account: marked "cannot send" with the reason.
    def auto(self, S):
        p = datetime.fromtimestamp(self.now / 1000, PKT)
        today = p.strftime("%Y-%m-%d")
        mon = (p - timedelta(days=p.weekday())).strftime("%Y-%m-%d")
        G = {}
        U = {}
        for d in self.db.collection("qi").where("ppQ", "==", True).limit(300).stream():
            x = d.to_dict() or {}
            x["_id"] = d.id
            if x.get("type") != "ppa" or x.get("test"):
                continue
            if x.get("sentAt"):
                # designs added to a program that was already alerted: tell its manager about the new ones only
                new = [(k, v) for k, v in (x.get("dz") or {}).items() if not (v or {}).get("nAt")]
                uid = x.get("asgU") or self.uid(x.get("asg"))
                if not x.get("ppU") or not new or not uid or x.get("st") == "no":
                    d.reference.update({"ppQ": False, "ppU": False})
                    continue
                U.setdefault(uid, []).append((d.reference, x, new))
                continue
            sf = str(x.get("sendFrom") or "")
            if sf > today:
                continue
            if sf and sf < mon:
                d.reference.update({"ppQ": False, "st": "skipped", "gap": firestore.ArrayUnion(["The week ended before it could go (the switch was off or no account)"]), "ppSrv": self.now})
                self.log["skipped"] = self.log.get("skipped", 0) + 1
                continue
            uid = x.get("asgU") or self.uid(x.get("asg"))
            if not uid:
                d.reference.update({"ppQ": False, "st": "gap", "gap": [(x.get("asgName") or "The QA manager") + " has no YQI chat account (signed in at least once)"], "ppSrv": self.now})
                self.log["gaps"] += 1
                continue
            G.setdefault(uid, []).append((d.reference, x))
        if U:
            self.auto_upd(S, U)
        if not G:
            return
        gid = self.group(S.get("grp") or "grp_qa_alerts", list(G.keys()), False)
        for uid, L in G.items():
            dmc = self.dm(uid)
            name = (L[0][1].get("asgName") or "")
            first = name.split(" ")[0]
            # his own programs first, then those he answers in place of each person who is not in YQI
            own = [z for z in L if not sub_of(z[1])]
            subs = {}
            for z in L:
                if sub_of(z[1]):
                    subs.setdefault(sub_of(z[1])["n"], []).append(z)
            L = own + [z for n in sorted(subs, reverse=True) for z in subs[n]]
            told = set()
            if len(own) > 1:
                self.post(dmc, {"t": "🆕 " + str(len(own)) + " New / One-time programs this week for you" + (", " + first if first else "") + ". Please answer each card below for the 4 pre-production inspections: I will do it, or Explain (done in another app: report number and the report PDF)."})
            names = []
            for ref, x in L:
                sb = sub_of(x)
                if sb and sb["n"] not in told:
                    told.add(sb["n"])
                    self.post(dmc, {"t": sub_txt(sb["n"], subs[sb["n"]])})
                ty = "One-time" if x.get("ty") == "O" else "New"
                txt = "🆕 " + ty + " program: " + x.get("cust", "") + " · " + x.get("prog", "") + "\n" + place(x) + "\n" + (first + ", please" if first else "Please") + " answer for the 4 pre-production inspections" + (" in place of " + sb["n"] if sb and sb["n"] else "") + "."
                x["asgU"] = uid
                pth = self.post(dmc, {"t": txt, "pp": self.card(x, uid)})
                sends = (x.get("sends") or []) + [{"at": self.now, "to": name, "e": x.get("asg", ""), "sel": x.get("sel") or [k for k, _ in PPT], "auto": 1}]
                u = {"ppQ": False, "ppU": False, "st": "open", "ppOpen": True, "sentAt": self.now, "sentBy": "auto", "asgU": uid, "grp": gid, "msgs": [pth], "tS": x.get("t") or {}, "lastAt": self.now, "sends": sends[-20:], "gap": [], "ppSrv": self.now}
                for k, v in (x.get("dz") or {}).items():
                    if not (v or {}).get("nAt"):
                        u["dz." + k + ".nAt"] = self.now
                ref.update(u)
                names.append(x.get("cust", "") + " · " + x.get("prog", "") + ((" (in place of " + sb["n"] + ", no YQI account)" if sb["n"] else " (no QA manager in Deputation)") if sb else ""))
                self.log["new"] += 1
            self.post(gid, {"t": "🆕 Pre-production alert sent by YQI to " + (name or "the QA manager") + ": " + ", ".join(names[:12]) + (" and " + str(len(names) - 12) + " more" if len(names) > 12 else "")})
            self.push([uid], "🆕 Pre-production: " + (str(len(L)) + " programs" if len(L) > 1 else L[0][1].get("cust", "") + " · " + L[0][1].get("prog", "")), ("Not in the YQI app: " + ", ".join([n or "the QA manager" for n in sorted(subs, reverse=True)]) + ". Please answer in their place" if subs and not own else "Answer for the 4 inspections: I will do it, or Explain with the report number"), dmc)

    def auto_upd(self, S, U):
        gid = self.group(S.get("grp") or "grp_qa_alerts", list(U.keys()), False)
        for uid, L in U.items():
            dmc = self.dm(uid)
            name = L[0][1].get("asgName") or ""
            first = name.split(" ")[0]
            lines = []
            for ref, x, new in L:
                ds = sorted([(v or {}).get("d", "") for k, v in new])
                lines.append("• " + x.get("cust", "") + " · " + x.get("prog", "") + ": " + ", ".join(ds[:15]) + (" and " + str(len(ds) - 15) + " more" if len(ds) > 15 else ""))
            t = "➕ New designs were added in the One-liner to " + ("a program" if len(L) == 1 else str(len(L)) + " programs") + " you already have" + (", " + first if first else "") + ":\n" + "\n".join(lines) + "\nYour answers on the card stay as they are. If these designs need their own PP Meeting, Sample Evaluation, Assembly Changeover or 1st Bulk, answer again on the same card."
            self.post(dmc, {"t": t})
            for ref, x, new in L:
                u = {"ppQ": False, "ppU": False, "lastAt": self.now, "ppSrv": self.now, "sends": ((x.get("sends") or []) + [{"at": self.now, "to": name, "e": x.get("asg", ""), "auto": 1, "upd": [(v or {}).get("d", "") for k, v in new][:30]}])[-20:]}
                for k, v in new:
                    u["dz." + k + ".nAt"] = self.now
                ref.update(u)
                self.log["upd"] = self.log.get("upd", 0) + 1
            self.post(gid, {"t": "➕ New designs sent by YQI to " + (name or "the QA manager") + ": " + ", ".join(x.get("cust", "") + " · " + x.get("prog", "") + " (" + str(len(new)) + ")" for ref, x, new in L[:12])})
            self.push([uid], "➕ New designs in your pre-production programs", str(sum(len(n) for r, x, n in L)) + " new design(s) added in the One-liner", dmc)

    # ---------- the run ----------
    def run(self):
        sref = self.db.collection("ol").document("_ppa")
        sd = sref.get()
        S = sd.to_dict() if sd.exists else {}
        # 27 Dec 2026: the owner sends every alert himself from Workload (the app posts it in chat); this job only does the
        # reminders and the reporting line, and only when he has turned them on (Settings › Deputation › Pre-production alerts)
        if S.get("auto") == "on":
            try:
                self.auto(S)
            except Exception as e:
                print("auto send failed:", type(e).__name__, str(e)[:80])
            print("pre-production by themselves:", {k: v for k, v in self.log.items() if v}, "push", self.sent)
        mode = "on" if S.get("rem") == "on" else "off"
        if mode != "on":
            print("pre-production reminders: off")
            return
        test = False
        srv = S.get("srv") or {}
        tu = []
        mx = srv.get("last") or datetime(2020, 1, 1, tzinfo=timezone.utc)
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
