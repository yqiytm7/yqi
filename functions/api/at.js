// Who is where on the floor (1 Jan 2027). Every floor and section has a QR poster; a QC or QA scans it on arriving. The Floor map and QC inspection > Sections show it live.
// A scan says where a person is at that time; the checks saved in QC inspection say it too, so somebody who walks on and checks elsewhere is shown there.
// Kept in D1, never in Firestore. Nothing here changes the checks or the section sign-ins.
//   authorization: Section <token>          a section phone, with the employee code     POST in, out, me
//   authorization: Bearer <Firebase token>  a YQI person                                POST in, out, me; GET ?now=1 (management, and who may see the Floor map)
//                                           management only                             GET ?day=YYYY-MM-DD, ?pl=1; POST mk (make QR), new (a new QR for a place, the old poster stops); the owner only: del (delete scans for good; saved checks stay)
// how: qr = scanned, chk = seen from a saved check. Later a beacon can send the same "in" with how: "bea".
import { signedIn } from "./f.js";
import { YQ_OWNER } from "../qa/api/[[path]].js";
import { access } from "./qc.js";
import { secUser, whoOk, SECS } from "./qs.js";
const PROJECT = "yqi-yunus", PLACES = [...Object.keys(SECS), "fl"]; // fl = the whole floor
const J = (s, b) => new Response(JSON.stringify(b), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const S = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const bad = (m, c = 400) => { throw Object.assign(new Error(m), { code: c }); };
const AZ = "abcdefghjkmnpqrstuvwxyz23456789", rid = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => AZ[x % AZ.length]).join("");
let READY = null;
const ready = (db) => READY || (READY = db.batch([
  "CREATE TABLE IF NOT EXISTS at_pl (id TEXT PRIMARY KEY, unit TEXT NOT NULL, bld TEXT NOT NULL, sec TEXT NOT NULL, at INTEGER NOT NULL, by TEXT, off INTEGER NOT NULL DEFAULT 0)",
  "CREATE UNIQUE INDEX IF NOT EXISTS at_pl_one ON at_pl (unit, bld, sec) WHERE off = 0",
  "CREATE TABLE IF NOT EXISTS at_ev (id TEXT PRIMARY KEY, day TEXT NOT NULL, at INTEGER NOT NULL, ev TEXT NOT NULL, k TEXT NOT NULL, nm TEXT NOT NULL, code TEXT, em TEXT, r TEXT, unit TEXT, bld TEXT, sec TEXT, how TEXT)",
  "CREATE INDEX IF NOT EXISTS at_ev_day ON at_ev (day, at)",
].map((q) => db.prepare(q))).catch((e) => { READY = null; throw e; }));
const H = 36e5, pday = (t) => new Date(t + 5 * H).toISOString().slice(0, 10), DAY = /^20\d\d-\d\d-\d\d$/;
export const QUIET = 45 * 6e4, GONE = 4 * H; // 45 minutes without a scan or a check = quiet; 4 hours = gone, he left without saying so

// the day of every person, from his scans (ev) and his saved checks (rec): one row for each stay in a place, oldest first
export function trail(ev, rec, now) {
  const P = new Map(), by = new Map(), sec = (t) => Object.keys(SECS).find((k) => SECS[k].includes(t)) || "fl", get = (k, nm, r, code) => { let p = P.get(k); if (!p) P.set(k, (p = { k, nm, r, code: code || "", L: [] })); return p; };
  ev.forEach((e) => { const p = get(e.k, e.nm, e.r, e.code); p.nm = e.nm || p.nm; p.r = e.r || p.r; p.L.push({ id: e.id, at: e.at, ev: e.ev, unit: e.unit, bld: e.bld, sec: e.sec, how: e.how }); if (e.k.startsWith("c:")) by.set(e.nm.toLowerCase(), e.k); });
  rec.forEach((x) => { const nm = S(x.nm, 60), k = x.em.startsWith("sec:") ? by.get(nm.toLowerCase()) || "n:" + nm.toLowerCase() : "e:" + x.em; if (!nm && !P.has(k)) return; get(k, nm, "qc").L.push({ at: x.at, ev: "rec", unit: x.unit, bld: x.bld, sec: sec(x.t), b: x.b ? 1 : 0 }); });
  const out = [];
  for (const p of P.values()) { let c = null; const end = (t, lf) => { if (c) { c.z = Math.max(c.a, t); if (lf) c.lf = lf; out.push(c); c = null; } };
    const open = (e, how) => { c = { nm: p.nm, r: p.r, code: p.code, unit: e.unit, bld: e.bld, sec: e.sec, a: e.at, z: 0, l: e.at, n: 0, f: 0, how, ids: e.id ? [e.id] : [] }; };
    for (const e of p.L.sort((a, b) => a.at - b.at || (a.ev === "rec") - (b.ev === "rec"))) { if (c && e.at - c.l > GONE) end(c.l, "gone");
      if (e.ev === "out") { if (c) c.ids.push(e.id); end(e.at, "out"); continue; } const same = c && c.unit === e.unit && c.bld === e.bld;
      if (e.ev === "in") { if (same && (c.sec === e.sec || c.how === "chk")) { c.sec = e.sec; c.how = e.how || "qr"; c.l = Math.max(c.l, e.at); c.ids.push(e.id); } else { end(e.at); open(e, e.how || "qr"); } continue; }
      if (!same) { end(e.at); open(e, "chk"); } c.l = Math.max(c.l, e.at); c.n++; c.f += e.b; }
    if (c && now - c.l > GONE) end(c.l, "gone"); if (c) out.push(c); }
  return out.sort((a, b) => a.a - b.a); }

const evs = async (db, d) => (await db.prepare("SELECT * FROM at_ev WHERE day = ?1 ORDER BY at LIMIT 5000").bind(d).all()).results;
const recs = async (db, d) => (await db.prepare("SELECT line, t, em, at, s FROM qc_rec WHERE day = ?1 AND del = 0 ORDER BY at LIMIT 8000").bind(d).all()).results.map((x) => { let s = {}; try { s = JSON.parse(x.s) || {}; } catch (e) { } const [unit, bld] = String(x.line).split("|"); return { at: x.at, t: x.t, em: x.em, unit, bld, nm: s.nm || "", b: +s.b || 0 }; }).filter((x) => x.unit && x.bld);
const dayOf = async (db, d, now) => { const [e, r] = await Promise.all([evs(db, d), recs(db, d)]); return trail(e, r, now); };

// may this person see who is where on the Floor map? the owner ticks the people (meta/fmap), management may always
const FM = { at: 0, L: [] };
async function mapSee(em, tok) { if (Date.now() - FM.at > 6e4) { const r = await fetch("https://firestore.googleapis.com/v1/projects/" + PROJECT + "/databases/(default)/documents/meta/fmap?mask.fieldPaths=emails", { headers: { authorization: "Bearer " + tok } }); if (r.ok) { FM.L = (((((await r.json()).fields || {}).emails || {}).arrayValue || {}).values || []).map((x) => String(x.stringValue || "").toLowerCase()); FM.at = Date.now(); } } return FM.L.includes(em); }

export async function onRequest({ request, env }) {
  try {
    const db = env.DB; if (!db) return J(503, { error: "Database not connected" });
    const u = new URL(request.url), m = request.method, a = request.headers.get("authorization") || "", st = /^Section\s+(.+)$/i.exec(a), now = Date.now();
    let em = "", me = {}, sec = null, tok = "";
    if (st) { sec = await secUser(db, st[1]); if (!sec) return J(401, { error: "Please sign in again" }); em = "sec:" + sec.id; me = { see: true, check: true }; }
    else { tok = a.replace(/^Bearer\s+/i, ""); em = tok ? await signedIn(tok).catch(() => null) : null; if (!em) return J(401, { error: "Please sign in again" }); me = await access(em, tok); }
    if (!me.see) return J(403, { error: "Only the quality team of Yunus Textile can use this" }); await ready(db);
    // ids = the scans behind a stay; only the YQI owner gets them, because only he may delete scans
    const own = (L) => em === YQ_OWNER ? L : L.map(({ ids, ...x }) => x);
    if (m === "GET") { if (sec) return J(403, { error: "Not allowed" });
      if (u.searchParams.has("now")) { if (!me.boss && !(await mapSee(em, tok).catch(() => false))) return J(403, { error: "Not allowed" }); const d = pday(now), h = new Date(now + 5 * H).getUTCHours(); let L = await dayOf(db, d, now);
        // a night shift that began yesterday goes on until the morning
        if (h < 8) { const k = (x) => (x.code || x.nm).toLowerCase(), has = new Set(L.map(k)); L = (await dayOf(db, pday(now - 864e5), now)).filter((x) => !x.z && !has.has(k(x))).concat(L); }
        return J(200, { now, day: d, quiet: QUIET, L: me.boss ? own(L) : L.map(({ code, ids, ...x }) => x) }); }
      if (!me.boss) return J(403, { error: "Only the QC manager, management and the YQI owner can open this" });
      if (u.searchParams.has("day")) { const d = u.searchParams.get("day"); if (!DAY.test(d)) bad("Not valid"); return J(200, { now, day: d, quiet: QUIET, L: own(await dayOf(db, d, now)) }); }
      if (u.searchParams.has("pl")) return J(200, { L: (await db.prepare("SELECT id, unit, bld, sec, at FROM at_pl WHERE off = 0 ORDER BY unit, bld, sec").all()).results });
      return J(400, { error: "Not valid" }); }
    if (m !== "POST") return J(405, { error: "Not allowed" });
    const t = await request.text(); if (t.length > 60000) bad("Too much at once", 413); const b = JSON.parse(t) || {}, op = b.op;
    if (op === "in" || op === "out" || op === "me") {
      // who it is: on a section phone the employee code, else the person's own sign-in. A scan kept on the phone without internet counts at its own time, up to 12 hours back
      const at = +b.at > now - 12 * H && +b.at < now + 5 * 6e4 ? Math.min(now, Math.floor(+b.at)) : now; let k = "e:" + em, nm = S(b.nm, 60) || em.split("@")[0], code = "", r = me.lv === "qa" ? "qa" : me.check && em !== YQ_OWNER ? "qc" : "st";
      if (sec) { code = sec.code || S(b.code, 13).toUpperCase(); const w = code && (await whoOk(db, sec.id, code, at)); if (!w) bad("The employee code " + code + " is not given to this section", 403); k = "c:" + code; nm = w.name; r = "qc"; }
      let pl = null; if (op === "in") { pl = await db.prepare("SELECT * FROM at_pl WHERE id = ?1").bind(S(b.p, 20)).first(); if (!pl) bad("This QR is not of YQI's floors", 404); if (pl.off && pl.off < at) bad("This QR is not used any more. Ask for the new poster of this place.", 410);
        if (sec && (pl.unit !== sec.unit || pl.bld !== sec.bld || (pl.sec !== "fl" && pl.sec !== sec.sec))) bad("This phone is signed in for another section. Scan the QR of your own section.", 409); }
      if (op !== "me") await db.prepare("INSERT OR IGNORE INTO at_ev (id, day, at, ev, k, nm, code, em, r, unit, bld, sec, how) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)").bind(/^[a-z0-9]{8,24}$/.test(b.id || "") ? b.id : rid(16), pday(at), at, op, k, nm, code, em, r, pl ? pl.unit : "", pl ? pl.bld : "", pl ? pl.sec : "", "qr").run();
      const ev = (await db.prepare("SELECT * FROM at_ev WHERE day = ?1 AND k = ?2 ORDER BY at").bind(pday(at), k).all()).results, c = trail(ev, [], now).pop();
      return J(200, { ok: true, me: c && !c.z ? { unit: c.unit, bld: c.bld, sec: c.sec, at: c.a, nm: c.nm } : null });
    }
    if (sec || !me.boss) return J(403, { error: "Only the QC manager, management and the YQI owner can make the QR posters" });
    if (op === "del") { if (em !== YQ_OWNER) return J(403, { error: "Only the YQI owner can delete scans" }); const I = [...new Set(Array.isArray(b.ids) ? b.ids : [])]; if (!I.length || I.length > 400 || I.some((x) => !/^[a-z0-9]{8,24}$/.test(x))) bad("Not valid"); let n = 0;
      for (let i = 0; i < I.length; i += 50) { const q = I.slice(i, i + 50); n += (await db.prepare("DELETE FROM at_ev WHERE id IN (" + q.map((_, j) => "?" + (j + 1)).join(",") + ")").bind(...q).run()).meta.changes || 0; } return J(200, { ok: true, n }); }
    if (op === "mk") { const L = (Array.isArray(b.L) ? b.L : []).slice(0, 300).map((x) => [S(x && x[0], 20), S(x && x[1], 30), S(x && x[2], 2)]); if (!L.length || L.some((x) => !x[0] || !x[1] || /\|/.test(x[0] + x[1]) || !PLACES.includes(x[2]))) bad("Choose the floors and sections");
      for (let i = 0; i < L.length; i += 50) await db.batch(L.slice(i, i + 50).map((x) => db.prepare("INSERT OR IGNORE INTO at_pl (id, unit, bld, sec, at, by) VALUES (?1, ?2, ?3, ?4, ?5, ?6)").bind(rid(10), x[0], x[1], x[2], now, em))); }
    else if (op === "new") { const o = await db.prepare("SELECT * FROM at_pl WHERE id = ?1 AND off = 0").bind(S(b.p, 20)).first(); if (!o) bad("This QR was not found", 404);
      await db.batch([db.prepare("UPDATE at_pl SET off = ?1 WHERE id = ?2").bind(now, o.id), db.prepare("INSERT INTO at_pl (id, unit, bld, sec, at, by) VALUES (?1, ?2, ?3, ?4, ?5, ?6)").bind(rid(10), o.unit, o.bld, o.sec, now, em)]); }
    else return J(400, { error: "Not valid" });
    return J(200, { L: (await db.prepare("SELECT id, unit, bld, sec, at FROM at_pl WHERE off = 0 ORDER BY unit, bld, sec").all()).results });
  } catch (e) { if (e instanceof SyntaxError) return J(400, { error: "Not valid" }); if (!(e && e.code)) console.log("at", e && e.message); return J((e && e.code) || 503, { error: e && e.code ? e.message : "Server is busy, try again" }); }
}
