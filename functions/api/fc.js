// YQI floor chat (26 Dec 2026): floor and accessories sign-ins (no YQI e-mail) talk to QC / QA, and management can
// send one message to many floors (broadcast) and see which floors have read it. Kept in Cloudflare D1 (CHATDB, or DB until
// CHATDB is set up), never in Firestore.
//   Floor screen:  authorization: Floor <QA session token>     ops: thread, send, unread
//   YQI people:    authorization: Bearer <Firebase ID token>   ops: floors, thread, send, bc, bclist   (QC, QA, Authorised, management, owner)
import { fbUser } from "./f.js";
import { YQ_OWNER } from "../qa/api/[[path]].js";
const PROJECT = "yqi-yunus", CO = "@yunustextile.com", ACC = "Accessories inspection";
const J = (s, b) => new Response(JSON.stringify(b), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const S = (v, n) => String(v == null ? "" : v).replace(/\u0000/g, "").slice(0, n);
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha = async (s) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
let READY = null;
const ready = (db) => READY || (READY = db.batch([
  db.prepare("CREATE TABLE IF NOT EXISTS fc_msg (id INTEGER PRIMARY KEY AUTOINCREMENT, floor TEXT NOT NULL, kind TEXT NOT NULL, uid TEXT, name TEXT, at INTEGER NOT NULL, t TEXT, ph TEXT, bc TEXT)"),
  db.prepare("CREATE INDEX IF NOT EXISTS fc_msg_floor ON fc_msg (floor, at)"),
  db.prepare("CREATE TABLE IF NOT EXISTS fc_read (floor TEXT NOT NULL, who TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (floor, who))"),
  db.prepare("CREATE TABLE IF NOT EXISTS fc_bc (id TEXT PRIMARY KEY, at INTEGER NOT NULL, by TEXT, name TEXT, t TEXT, floors TEXT)"),
]).catch((e) => { READY = null; throw e; }));

// a floor sign-in: the QA session of a production (floor) or accessories user
async function floorUser(qadb, tok) {
  if (!tok || tok.length > 200 || !qadb) return null;
  const u = await qadb.prepare("SELECT u.id, u.name, u.role, u.info FROM y1_sessions s JOIN y1_users u ON u.id = s.uid WHERE s.h = ?1 AND s.exp > ?2 AND u.active = 1 AND u.pending = 0").bind(await sha(tok), Date.now()).first().catch(() => null);
  if (!u) return null; let info = {}; try { info = JSON.parse(u.info || "{}"); } catch (e) { }
  if (u.role === "accinsp") return { id: u.id, name: u.name, floor: ACC };
  if (u.role === "production" && info.unit) return { id: u.id, name: u.name, floor: S(info.unit, 80) };
  return null;
}
// a YQI person: QC, QA, Authorised, management or the owner (access read from meta/levels with his own sign-in)
const LVC = new Map();
async function staffOf(me, tok) {
  if (me.email === YQ_OWNER) return { staff: true, boss: true };
  const h = LVC.get(me.email); if (h && Date.now() - h.at < 60e3) return h.v;
  let v = { staff: me.email.endsWith(CO), boss: false };
  try {
    const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/meta/levels?mask.fieldPaths=m&mask.fieldPaths=mg`, { headers: { authorization: "Bearer " + tok } });
    if (r.ok) { const f = (await r.json()).fields || {}, m = ((f.m || {}).mapValue || {}).fields || {}, lv = ((m[me.email] || {}).stringValue) || "", mg = (((f.mg || {}).arrayValue || {}).values || []).map((x) => String(x.stringValue || "").toLowerCase());
      const isMg = mg.indexOf(me.email) >= 0; v = { staff: v.staff || ["qc", "qa", "auth"].indexOf(lv) >= 0 || isMg, boss: isMg || lv === "auth" }; if (lv === "guest" && !isMg) v.staff = false; }
  } catch (e) { }
  LVC.set(me.email, { at: Date.now(), v }); return v;
}
async function seenTimes(db, floor) { const R = (await db.prepare("SELECT who, at FROM fc_read WHERE floor = ?1").bind(floor).all()).results || []; let fl = 0, st = 0; R.forEach((r) => { if (r.who === "floor") fl = Math.max(fl, r.at); else st = Math.max(st, r.at); }); return { fl, st }; }
async function thread(db, floor, who) {
  const L = ((await db.prepare("SELECT id, kind, uid, name, at, t, ph, bc FROM fc_msg WHERE floor = ?1 ORDER BY at DESC, id DESC LIMIT 200").bind(floor).all()).results || []).reverse();
  await db.prepare("INSERT INTO fc_read (floor, who, at) VALUES (?1, ?2, ?3) ON CONFLICT(floor, who) DO UPDATE SET at = excluded.at").bind(floor, who, Date.now()).run();
  const s = await seenTimes(db, floor);
  return L.map((m) => ({ id: m.id, kind: m.kind, uid: m.uid, name: m.name, at: m.at, t: m.t || "", ph: m.ph || "", bc: m.bc || "", seen: m.kind === "floor" ? s.st >= m.at : s.fl >= m.at }));
}
async function add(db, floor, kind, uid, name, t, ph, bc) {
  t = S(t, 2000).trim(); ph = /^[A-Za-z0-9+/=]*$/.test(String(ph || "")) ? S(ph, 300000) : ""; if (!t && !ph) throw Object.assign(new Error("Write a message"), { code: 400 });
  const now = Date.now();
  await db.batch([db.prepare("INSERT INTO fc_msg (floor, kind, uid, name, at, t, ph, bc) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)").bind(floor, kind, uid, S(name, 80), now, t, ph, bc || ""),
    db.prepare("INSERT INTO fc_read (floor, who, at) VALUES (?1, ?2, ?3) ON CONFLICT(floor, who) DO UPDATE SET at = excluded.at").bind(floor, kind === "floor" ? "floor" : uid, now)]);
}
async function floorsOf(qadb) { // every floor that has a sign-in, plus Accessories inspection
  const R = ((await qadb.prepare("SELECT role, info FROM y1_users WHERE active = 1 AND pending = 0 AND role IN ('production', 'accinsp')").all().catch(() => ({ results: [] }))).results || []), F = {};
  R.forEach((r) => { let i = {}; try { i = JSON.parse(r.info || "{}"); } catch (e) { } const f = r.role === "accinsp" ? ACC : S(i.unit, 80); if (f) F[f] = (F[f] || 0) + 1; });
  return F;
}

export async function onRequest({ request, env }) {
  try {
    const db = env.CHATDB || env.DB; if (!db) return J(503, { error: "Chat store not connected" });
    if (request.method !== "POST") return J(405, { error: "method" });
    const raw = await request.text(); if (raw.length > 400000) return J(413, { error: "Too big" });
    const b = JSON.parse(raw || "{}"), ah = request.headers.get("authorization") || ""; await ready(db);
    // ---- floor screen
    if (/^Floor\s+/i.test(ah)) {
      const f = await floorUser(env.DB, ah.replace(/^Floor\s+/i, "")); if (!f) return J(401, { error: "Please sign in to the floor again" });
      if (b.op === "unread") { const r = await db.prepare("SELECT COUNT(*) n FROM fc_msg m WHERE m.floor = ?1 AND m.kind = 'yqi' AND m.at > COALESCE((SELECT at FROM fc_read WHERE floor = ?1 AND who = 'floor'), 0)").bind(f.floor).first(); return J(200, { unread: (r && r.n) || 0 }); }
      if (b.op === "thread") return J(200, { floor: f.floor, msgs: await thread(db, f.floor, "floor") });
      if (b.op === "send") { await add(db, f.floor, "floor", f.id, f.name, b.t, b.ph, ""); return J(200, { ok: true }); }
      return J(400, { error: "Not valid" });
    }
    // ---- YQI people
    const tok = ah.replace(/^Bearer\s+/i, ""), me = tok ? await fbUser(tok).catch(() => null) : null; if (!me) return J(401, { error: "Please sign in again" });
    const acc = await staffOf(me, tok); if (!acc.staff) return J(403, { error: "Floor chat is for QC, QA and management" });
    const floor = S(b.floor, 80);
    if (b.op === "floors") {
      const F = await floorsOf(env.DB), last = (await db.prepare("SELECT m.floor, m.name, m.kind, m.at, m.t, m.ph FROM fc_msg m JOIN (SELECT floor, MAX(id) mid FROM fc_msg GROUP BY floor) x ON m.id = x.mid").all()).results || [];
      const un = (await db.prepare("SELECT m.floor, COUNT(*) n FROM fc_msg m LEFT JOIN fc_read r ON r.floor = m.floor AND r.who = ?1 WHERE m.kind = 'floor' AND m.at > COALESCE(r.at, 0) GROUP BY m.floor").bind(me.uid).all()).results || [];
      const out = {}; Object.keys(F).forEach((f) => { out[f] = { floor: f, users: F[f], at: 0, last: "", lby: "", unread: 0 }; });
      last.forEach((m) => { const o = out[m.floor] || (out[m.floor] = { floor: m.floor, users: 0, unread: 0 }); o.at = m.at; o.last = m.t || (m.ph ? "📷 Photo" : ""); o.lby = m.kind === "floor" ? m.name : (m.name || "YQI"); });
      un.forEach((u) => { if (out[u.floor]) out[u.floor].unread = u.n; });
      return J(200, { floors: Object.values(out).sort((a, c) => (c.unread - a.unread) || (c.at - a.at) || a.floor.localeCompare(c.floor)) });
    }
    if (b.op === "thread") { if (!floor) return J(400, { error: "Which floor?" }); return J(200, { floor, msgs: await thread(db, floor, me.uid) }); }
    if (b.op === "send") { if (!floor) return J(400, { error: "Which floor?" }); await add(db, floor, "yqi", me.uid, S(b.name, 80) || me.email.split("@")[0], b.t, b.ph, ""); return J(200, { ok: true }); }
    if (b.op === "bc" || b.op === "bclist") {
      if (!acc.boss) return J(403, { error: "Only management can send to many floors" });
      if (b.op === "bc") {
        const F = [...new Set((Array.isArray(b.floors) ? b.floors : []).map((x) => S(x, 80)).filter(Boolean))].slice(0, 80), t = S(b.t, 1500).trim();
        if (!F.length || !t) return J(400, { error: "Choose floors and write the message" });
        const id = "bc" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name = S(b.name, 80) || me.email.split("@")[0], now = Date.now();
        const st = [db.prepare("INSERT INTO fc_bc (id, at, by, name, t, floors) VALUES (?1, ?2, ?3, ?4, ?5, ?6)").bind(id, now, me.uid, name, t, JSON.stringify(F))];
        F.forEach((f) => st.push(db.prepare("INSERT INTO fc_msg (floor, kind, uid, name, at, t, ph, bc) VALUES (?1, 'yqi', ?2, ?3, ?4, ?5, '', ?6)").bind(f, me.uid, name, now, t, id)));
        await db.batch(st); return J(200, { ok: true, id, floors: F.length });
      }
      const L = (await db.prepare("SELECT id, at, name, t, floors FROM fc_bc ORDER BY at DESC LIMIT 20").all()).results || [], R = (await db.prepare("SELECT floor, at FROM fc_read WHERE who = 'floor'").all()).results || [], RD = {};
      R.forEach((r) => { RD[r.floor] = r.at; });
      return J(200, { list: L.map((x) => { const F = JSON.parse(x.floors || "[]"); return { id: x.id, at: x.at, name: x.name, t: x.t, floors: F, seen: F.filter((f) => (RD[f] || 0) >= x.at) }; }) });
    }
    return J(400, { error: "Not valid" });
  } catch (e) { return J(e.code === 400 ? 400 : 500, { error: e.code === 400 ? e.message : "Floor chat failed" }); }
}
