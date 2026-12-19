// POST /api/act {name, items:[..]}   anyone signed in to YQI writes his own lines
// POST /api/act {get:{..filters}}    the owner, and people with the duty "log", read all lines
import { signedIn } from "./f.js";
import { YQ_OWNER } from "../qa/api/[[path]].js";
import { add, ready, T, OPS, device } from "../lib/act.js";
const PROJECT = "yqi-yunus";
const J = (s, b) => new Response(JSON.stringify(b), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const SEE = new Map();
async function maySee(em, tok) { // the access list is read with the person's own sign-in
  if (em === YQ_OWNER) return true;
  const h = SEE.get(em); if (h && Date.now() - h.at < 60e3) return h.ok;
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/meta/levels?mask.fieldPaths=du`, { headers: { authorization: "Bearer " + tok } });
  if (!r.ok) return false;
  const du = ((((await r.json()).fields || {}).du || {}).mapValue || {}).fields || {}, mine = (((du[em] || {}).arrayValue || {}).values || []).map((v) => v.stringValue), ok = mine.includes("log");
  SEE.set(em, { at: Date.now(), ok }); return ok;
}
async function read(db, g) {
  if (g.last) return { row: await db.prepare("SELECT at,em,nm,op,sec,txt,n FROM yq_act WHERE op NOT IN ('open','download') ORDER BY at DESC, id DESC LIMIT 1").first() };
  if (g.who) { const [p, s] = await db.batch([db.prepare("SELECT em, MAX(nm) nm, MAX(at) at, COUNT(*) n FROM yq_act GROUP BY em ORDER BY at DESC LIMIT 300"), db.prepare("SELECT DISTINCT sec FROM yq_act ORDER BY sec LIMIT 100")]); return { people: p.results, secs: s.results.map((x) => x.sec) }; }
  const W = [], A = [], w = (q, ...v) => { W.push(q); A.push(...v); };
  if (g.em) w("em=?", T(g.em, 120).toLowerCase()); if (g.sec) w("sec=?", T(g.sec, 40)); if (OPS.includes(g.op)) w("op=?", g.op); else w("op<>'open'");
  if (+g.from) w("at>=?", +g.from); if (+g.at) w("(at<? OR (at=? AND id<?))", +g.at, +g.at, +g.id || 0);
  for (const k of T(g.q, 100).toLowerCase().split(" ").filter(Boolean).slice(0, 5)) w("instr(lower(coalesce(nm,'')||' '||em||' '||sec||' '||coalesce(ref,'')||' '||coalesce(txt,'')||' '||coalesce(more,'')), ?)>0", k);
  const r = await db.prepare("SELECT * FROM yq_act WHERE " + W.join(" AND ") + " ORDER BY at DESC, id DESC LIMIT 101").bind(...A).all();
  return { rows: r.results.slice(0, 100), more: r.results.length > 100 };
}
export async function onRequest({ request, env }) {
  try {
    if (!env.DB) return J(503, { error: "Database not connected" });
    if (request.method !== "POST") return J(405, { error: "Not allowed" });
    const tok = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, ""), em = tok ? await signedIn(tok).catch(() => null) : null;
    if (!em) return J(401, { error: "Please sign in again" });
    const raw = await request.text(), now = Date.now(); if (raw.length > 200000) return J(413, { error: "Too much at once" });
    const b = JSON.parse(raw) || {}; await ready(env.DB);
    if (b.get) return (await maySee(em, tok)) ? J(200, await read(env.DB, b.get)) : J(403, { error: "Only the owner, and people the owner chose, can see the activity" });
    const c = await env.DB.prepare("SELECT COUNT(*) c FROM yq_act WHERE em=? AND at>?").bind(em, now - 36e5).first(); if (c.c > 1500) return J(429, { error: "Too many lines" });
    const dev = device(request.headers.get("user-agent")), nm = T(b.name, 60);
    const rows = (Array.isArray(b.items) ? b.items : []).slice(0, 80).filter((x) => x && OPS.includes(x.op) && x.sec).map((x) => ({ at: Math.min(now, Math.max(now - 14 * 864e5, +x.at || now)), em, nm, op: x.op, sec: T(x.sec, 40), ref: T(x.ref, 120), txt: T(x.txt, 240), more: (Array.isArray(x.more) ? x.more : []).slice(0, 20).map((m) => T(m, 200)).join("\n"), n: Math.min(1e6, Math.max(1, +x.n || 1)), dev }));
    await add(env.DB, rows); return J(200, { ok: true, n: rows.length });
  } catch (e) { if (e instanceof SyntaxError) return J(400, { error: "Not valid" }); console.log("act", e && e.message); return J(503, { error: "Server is busy, try again" }); }
}
