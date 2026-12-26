// YQI chat search (26 Dec 2026). Firestore has no word search, so the chat keeps a small copy of message text here
// (Cloudflare D1: CHATDB, or DB until CHATDB is set up). Only the people of a chat can find its messages.
//   POST /api/cs {op:"add", chats:[{cid, mem:[uids], L:[{id,by,at,k,t,tx,fn}]}]}   a member adds the messages he sees
//   POST /api/cs {op:"find", q, cids:[...]}                                        -> {hits:[{cid,id,by,at,t,tx,fn}]}
import { fbUser } from "./f.js";
const J = (s, b) => new Response(JSON.stringify(b), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const KEEP = 150 * 864e5;
let READY = null;
const ready = (db) => READY || (READY = db.batch([
  db.prepare("CREATE TABLE IF NOT EXISTS cs_msg (id TEXT PRIMARY KEY, cid TEXT NOT NULL, by TEXT, at INTEGER, k TEXT, t TEXT, tx TEXT, fn TEXT, q TEXT)"),
  db.prepare("CREATE INDEX IF NOT EXISTS cs_msg_cid ON cs_msg (cid, at)"),
  db.prepare("CREATE TABLE IF NOT EXISTS cs_mem (cid TEXT PRIMARY KEY, mem TEXT NOT NULL, at INTEGER)"),
]).catch((e) => { READY = null; throw e; }));
const S = (v, n) => String(v == null ? "" : v).slice(0, n);
export async function onRequest({ request, env }) {
  try {
    const db = env.CHATDB || env.DB; if (!db) return J(503, { error: "Search store not connected" });
    if (request.method !== "POST") return J(405, { error: "method" });
    const tok = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, ""), me = tok ? await fbUser(tok).catch(() => null) : null;
    if (!me || !me.uid) return J(401, { error: "Please sign in again" });
    const raw = await request.text(); if (raw.length > 600000) return J(413, { error: "Too much at once" });
    const b = JSON.parse(raw || "{}"); await ready(db);
    if (b.op === "add") {
      const chats = (Array.isArray(b.chats) ? b.chats : []).slice(0, 12), st = [];
      for (const c of chats) {
        const cid = S(c.cid, 120), mem = (Array.isArray(c.mem) ? c.mem : []).map((u) => S(u, 80)).filter(Boolean).slice(0, 400);
        if (!cid || mem.indexOf(me.uid) < 0) continue;
        const had = await db.prepare("SELECT mem FROM cs_mem WHERE cid = ?1").bind(cid).first();
        if (had && JSON.parse(had.mem || "[]").indexOf(me.uid) < 0) continue; // only someone already in the chat may change who is in it
        st.push(db.prepare("INSERT INTO cs_mem (cid, mem, at) VALUES (?1, ?2, ?3) ON CONFLICT(cid) DO UPDATE SET mem = excluded.mem, at = excluded.at").bind(cid, JSON.stringify(mem), Date.now()));
        for (const m of (Array.isArray(c.L) ? c.L : []).slice(0, 120)) {
          const id = S(m.id, 80); if (!id) continue; const t = S(m.t, 1500), tx = S(m.tx, 1500), fn = S(m.fn, 160);
          st.push(db.prepare("INSERT INTO cs_msg (id, cid, by, at, k, t, tx, fn, q) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9) ON CONFLICT(id) DO UPDATE SET t = excluded.t, tx = excluded.tx, q = excluded.q")
            .bind(cid + "/" + id, cid, S(m.by, 80), Number(m.at) || 0, S(m.k, 10), t, tx, fn, (t + " " + tx + " " + fn).toLowerCase()));
        }
      }
      if (Math.random() < 0.02) st.push(db.prepare("DELETE FROM cs_msg WHERE at < ?1").bind(Date.now() - KEEP));
      for (let i = 0; i < st.length; i += 90) await db.batch(st.slice(i, i + 90));
      return J(200, { ok: true });
    }
    if (b.op === "find") {
      const q = S(b.q, 80).trim().toLowerCase(); if (q.length < 3) return J(200, { hits: [] });
      const like = "%" + q.replace(/[\\%_]/g, (x) => "\\" + x) + "%", cids = [...new Set((Array.isArray(b.cids) ? b.cids : []).map((c) => S(c, 120)).filter(Boolean))].slice(0, 600), hits = [];
      for (let i = 0; i < cids.length && hits.length < 80; i += 80) {
        const part = cids.slice(i, i + 80), ph = part.map((_, k) => "?" + (k + 2)).join(",");
        const ok = ((await db.prepare("SELECT cid, mem FROM cs_mem WHERE cid IN (" + ph.replace(/\?(\d+)/g, (a, n) => "?" + (n - 1)) + ")").bind(...part).all()).results || []).filter((r) => JSON.parse(r.mem || "[]").indexOf(me.uid) >= 0).map((r) => r.cid);
        if (!ok.length) continue;
        const ph2 = ok.map((_, k) => "?" + (k + 2)).join(",");
        const rows = (await db.prepare("SELECT id, cid, by, at, t, tx, fn FROM cs_msg WHERE q LIKE ?1 ESCAPE '\\' AND cid IN (" + ph2 + ") ORDER BY at DESC LIMIT 80").bind(like, ...ok).all()).results || [];
        rows.forEach((r) => hits.push({ cid: r.cid, id: String(r.id).slice(r.cid.length + 1), by: r.by, at: r.at, t: r.t, tx: r.tx, fn: r.fn }));
      }
      hits.sort((a, b2) => b2.at - a.at);
      return J(200, { hits: hits.slice(0, 80) });
    }
    return J(400, { error: "Not valid" });
  } catch (e) { return J(500, { error: "Search failed" }); }
}
