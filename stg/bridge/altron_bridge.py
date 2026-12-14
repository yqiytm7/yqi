"""Altron PC Bridge — lets YQI's Altron use Outlook on this PC.

Runs on 127.0.0.1 only. Accepts commands only from the YQI web app
(checked by the browser's Origin header). Never deletes anything.
Every action is written to altron_bridge.log next to this file.

Start:  py -3 altron_bridge.py          (needs: pip install pywin32)
Test:   python3 altron_bridge.py --fake (sample emails, no Outlook)
"""
import asyncio, base64, datetime, hashlib, html, json, os, struct, sys, threading, traceback
from concurrent.futures import ThreadPoolExecutor

VERSION = "1.0"
HOST, PORT = "127.0.0.1", 8765
ALLOWED_ORIGINS = {"https://yqi-app.pages.dev", "https://yqiytm7.github.io"}
HERE = os.path.dirname(os.path.abspath(__file__))
LOG = os.path.join(HERE, "altron_bridge.log")
FAKE = "--fake" in sys.argv
if FAKE:
    ALLOWED_ORIGINS.add("http://localhost")


def log(msg):
    line = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S") + "  " + msg
    print(line, flush=True)
    try:
        with open(LOG, "a", encoding="utf-8") as f:
            f.write(line + "\n")
    except Exception:
        pass


# ------------------------------------------------------------------ Outlook
class Outlook:
    """All Outlook work runs on one thread (COM needs that)."""

    def __init__(self):
        self.pool = ThreadPoolExecutor(max_workers=1, initializer=self._init)
        self.ns = None

    def _init(self):
        if FAKE:
            return
        import pythoncom  # noqa
        pythoncom.CoInitialize()

    def _ns(self):
        if self.ns is None:
            import win32com.client
            self.ns = win32com.client.Dispatch("Outlook.Application").GetNamespace("MAPI")
        return self.ns

    def run(self, fn, *a):
        return asyncio.get_running_loop().run_in_executor(self.pool, fn, *a)

    @staticmethod
    def _smtp(item):
        try:
            if item.SenderEmailType == "EX":
                u = item.Sender.GetExchangeUser()
                if u:
                    return u.PrimarySmtpAddress
        except Exception:
            pass
        try:
            return item.SenderEmailAddress
        except Exception:
            return ""

    @staticmethod
    def _when(item):
        try:
            t = item.ReceivedTime
            return datetime.datetime(t.year, t.month, t.day, t.hour, t.minute)
        except Exception:
            return None

    def ping(self):
        if FAKE:
            return {"outlook": True, "me": "qa@example.com", "fake": True}
        ns = self._ns()
        me = ""
        try:
            me = ns.CurrentUser.Address
            u = ns.CurrentUser.AddressEntry.GetExchangeUser()
            if u:
                me = u.PrimarySmtpAddress
        except Exception:
            pass
        return {"outlook": True, "me": me}

    def mail_list(self, days=1, limit=30, unread=False):
        days = max(1, min(14, int(days or 1)))
        limit = max(1, min(60, int(limit or 30)))
        now = datetime.datetime.now()
        since = datetime.datetime(now.year, now.month, now.day) - datetime.timedelta(days=days - 1)
        if FAKE:
            return {"since": since.strftime("%Y-%m-%d"), "mails": FAKE_MAILS[:limit]}
        inbox = self._ns().GetDefaultFolder(6)
        items = inbox.Items
        items.Sort("[ReceivedTime]", True)
        out = []
        it = items.GetFirst()
        seen = 0
        while it is not None and len(out) < limit and seen < 400:
            seen += 1
            try:
                if it.Class == 43:  # mail item
                    w = self._when(it)
                    if w and w < since:
                        break
                    if not unread or it.UnRead:
                        out.append({
                            "id": it.EntryID,
                            "from": it.SenderName or "",
                            "email": self._smtp(it),
                            "subject": it.Subject or "(no subject)",
                            "time": w.strftime("%Y-%m-%d %H:%M") if w else "",
                            "unread": bool(it.UnRead),
                            "att": int(it.Attachments.Count),
                            "preview": " ".join((it.Body or "").split())[:240],
                        })
            except Exception:
                pass
            it = items.GetNext()
        return {"since": since.strftime("%Y-%m-%d"), "mails": out}

    def _get(self, mid):
        if not mid:
            raise ValueError("email id missing")
        return self._ns().GetItemFromID(mid)

    def mail_read(self, mid):
        if FAKE:
            m = next((x for x in FAKE_MAILS if x["id"] == mid), None)
            if not m:
                raise ValueError("email not found")
            return dict(m, body=m["preview"] + "\n\nRegards,\n" + m["from"], to="qa@example.com", cc="", files=[])
        it = self._get(mid)
        files = []
        try:
            for i in range(1, it.Attachments.Count + 1):
                files.append(it.Attachments.Item(i).FileName)
        except Exception:
            pass
        w = self._when(it)
        return {"id": mid, "from": it.SenderName, "email": self._smtp(it), "subject": it.Subject,
                "time": w.strftime("%Y-%m-%d %H:%M") if w else "", "to": it.To or "", "cc": it.CC or "",
                "files": files, "body": (it.Body or "").strip()[:6000]}

    @staticmethod
    def _html(text):
        return "<div style=\"font-family:Calibri,Arial,sans-serif;font-size:11pt\">" + \
            "<br>".join(html.escape(x) for x in str(text).split("\n")) + "</div><br>"

    def mail_reply(self, mid, body, reply_all=False):
        body = str(body or "").strip()
        if not body:
            raise ValueError("reply text is empty")
        if FAKE:
            m = next((x for x in FAKE_MAILS if x["id"] == mid), None)
            if not m:
                raise ValueError("email not found")
            return {"sent": True, "to": m["email"], "subject": "RE: " + m["subject"]}
        it = self._get(mid)
        r = it.ReplyAll() if reply_all else it.Reply()
        r.HTMLBody = self._html(body) + r.HTMLBody
        to = r.To
        subj = r.Subject
        r.Send()
        return {"sent": True, "to": to, "subject": subj}

    def mail_send(self, to, subject, body, cc=""):
        to, body = str(to or "").strip(), str(body or "").strip()
        if not to or "@" not in to:
            raise ValueError("a full email address is needed")
        if not body:
            raise ValueError("email text is empty")
        if FAKE:
            return {"sent": True, "to": to, "subject": subject}
        m = self._ns().Application.CreateItem(0)
        m.To = to
        if cc:
            m.CC = cc
        m.Subject = str(subject or "")
        m.HTMLBody = self._html(body)
        m.Send()
        return {"sent": True, "to": to, "subject": str(subject or "")}


FAKE_MAILS = [
    {"id": "f1", "from": "Lidl QA", "email": "qa@lidl.example", "subject": "Final inspection YTM 1208 - result", "time": "2026-12-15 09:10", "unread": True, "att": 1, "preview": "Please find the final inspection report for YTM 1208. Length tolerance accepted under CN-4101."},
    {"id": "f2", "from": "Bedsure Sourcing", "email": "sourcing@bedsure.example", "subject": "Claim - size label on Super King XL", "time": "2026-12-15 08:42", "unread": True, "att": 0, "preview": "We found wrong size labels on 2 cartons. Please share CAPA and re-check status."},
    {"id": "f3", "from": "Planning Dept", "email": "planning@yunus.example", "subject": "Loading plan this week", "time": "2026-12-15 08:05", "unread": False, "att": 2, "preview": "Attached is the loading plan for 15-20 Dec."},
]

OUT = Outlook()


async def handle(msg):
    act = msg.get("act")
    a = msg.get("args") or {}
    if act == "ping":
        r = await OUT.run(OUT.ping)
        return dict(r, version=VERSION)
    if act == "mail_list":
        return await OUT.run(OUT.mail_list, a.get("days", 1), a.get("limit", 30), a.get("unread", False))
    if act == "mail_read":
        return await OUT.run(OUT.mail_read, a.get("id"))
    if act == "mail_reply":
        return await OUT.run(OUT.mail_reply, a.get("id"), a.get("body"), bool(a.get("all")))
    if act == "mail_send":
        return await OUT.run(OUT.mail_send, a.get("to"), a.get("subject"), a.get("body"), a.get("cc", ""))
    raise ValueError("unknown action: " + str(act))


# ------------------------------------------------------------------ tiny WebSocket server (stdlib only)
GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"


async def read_frame(r):
    h = await r.readexactly(2)
    op, ln = h[0] & 0x0F, h[1] & 0x7F
    masked = h[1] & 0x80
    if ln == 126:
        ln = struct.unpack(">H", await r.readexactly(2))[0]
    elif ln == 127:
        ln = struct.unpack(">Q", await r.readexactly(8))[0]
    if ln > 2_000_000:
        raise ValueError("frame too big")
    mask = await r.readexactly(4) if masked else b"\0\0\0\0"
    data = bytearray(await r.readexactly(ln))
    for i in range(ln):
        data[i] ^= mask[i % 4]
    return op, bytes(data)


def frame(op, data):
    n = len(data)
    if n < 126:
        hd = bytes([0x80 | op, n])
    elif n < 65536:
        hd = bytes([0x80 | op, 126]) + struct.pack(">H", n)
    else:
        hd = bytes([0x80 | op, 127]) + struct.pack(">Q", n)
    return hd + data


async def client(reader, writer):
    peer = writer.get_extra_info("peername")
    try:
        req = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), 10)
        lines = req.decode("latin-1").split("\r\n")
        hdr = {}
        for l in lines[1:]:
            if ":" in l:
                k, v = l.split(":", 1)
                hdr[k.strip().lower()] = v.strip()
        origin = hdr.get("origin", "")
        ok_origin = origin in ALLOWED_ORIGINS or (FAKE and (origin == "" or origin.startswith("http://localhost")))
        if hdr.get("upgrade", "").lower() != "websocket" or "sec-websocket-key" not in hdr:
            writer.write(b"HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: 24\r\n\r\nAltron PC Bridge running")
            await writer.drain()
            return
        if not ok_origin:
            log("REFUSED connection from origin " + repr(origin))
            writer.write(b"HTTP/1.1 403 Forbidden\r\nContent-Length: 0\r\n\r\n")
            await writer.drain()
            return
        acc = base64.b64encode(hashlib.sha1((hdr["sec-websocket-key"] + GUID).encode()).digest()).decode()
        writer.write(("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
                      "Sec-WebSocket-Accept: " + acc + "\r\n\r\n").encode())
        await writer.drain()
        log("YQI connected (" + origin + ")")
        while True:
            op, data = await read_frame(reader)
            if op == 8:
                break
            if op == 9:
                writer.write(frame(10, data)); await writer.drain(); continue
            if op != 1:
                continue
            try:
                msg = json.loads(data.decode("utf-8"))
            except Exception:
                continue
            rid = msg.get("id")
            act = str(msg.get("act"))
            a = msg.get("args") or {}
            note = act + (" id=" + str(a.get("id"))[:16] if a.get("id") else "") + (" to=" + str(a.get("to")) if a.get("to") else "")
            try:
                res = await asyncio.wait_for(handle(msg), 60)
                out = {"id": rid, "ok": True, "res": res}
                if act != "ping":
                    log("OK   " + note)
            except Exception as e:
                out = {"id": rid, "ok": False, "err": str(e)[:300]}
                log("FAIL " + note + " -> " + str(e)[:200])
                if not isinstance(e, ValueError):
                    traceback.print_exc()
            writer.write(frame(1, json.dumps(out, ensure_ascii=False, default=str).encode("utf-8")))
            await writer.drain()
    except (asyncio.IncompleteReadError, ConnectionError, asyncio.TimeoutError):
        pass
    except Exception as e:
        log("connection error: " + str(e)[:200])
    finally:
        try:
            writer.close()
        except Exception:
            pass


async def main():
    srv = await asyncio.start_server(client, HOST, PORT)
    log("Altron PC Bridge " + VERSION + (" (FAKE test mode)" if FAKE else "") + " — listening on " + HOST + ":" + str(PORT))
    log("Keep this window open. Altron in YQI can now read and reply to Outlook emails (send only after you say yes).")
    async with srv:
        await srv.serve_forever()


if __name__ == "__main__":
    if not FAKE:
        try:
            import win32com.client  # noqa
        except ImportError:
            print("pywin32 is missing. Run 'Altron Bridge - Setup.bat' first.")
            input("Press Enter to close…")
            sys.exit(1)
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
    except OSError as e:
        print("Could not start (is the bridge already running?):", e)
        input("Press Enter to close…")
