// QC floor checks (29 Dec 2026): inline stitching and random. QC does the checks in the YQI phone app; the web only shows them.
// Kept in YQI's own database (D1, binding DB), never in Firestore: about 1,300 checks a day would use up Firebase's free reads.
//   GET  /api/qc?day=2026-12-29[&line=YTM2|2A|MRT 1][&since=<ms>]   checks, operators, line set-up, signatures (only what changed after since)
//   GET  /api/qc?from=2026-12-23&to=2026-12-29                      short rows for the dashboard (at most 31 days)
//   GET  /api/qc?ml=1                                               operators and checkers of the last 60 days, for the phone app's lists
//   GET  /api/qc?nm=1                                               the mill's own list of operators and checkers, as the owner gave it
//   GET  /api/qc?mt=1                                               for Quality Metro: every YTM's checks added up
//   POST /api/qc {items:[..]}                                       save (the person always comes from the checked sign-in)
// Who may do what (level from meta/levels, read with the person's own sign-in):
//   see     QC, QA, Authorised, management and the owner; company accounts that are not Guest
//   check   level QC and the owner
//   sign, tell QC what to watch   the same, and Authorised / management
import { signedIn } from "./f.js";
import { YQ_OWNER } from "../qa/api/[[path]].js";
import { secUser, whoOk, SECS } from "./qs.js"; // 30 Dec 2026: a section's own sign-in (authorization: Section <token>)
const PROJECT = "yqi-yunus", CO = "@yunustextile.com", PHOTO_DAYS = 45;
const J = (s, b) => new Response(JSON.stringify(b), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const S = (v, n) => String(v == null ? "" : v).replace(/\u0000/g, "").slice(0, n);
const DAY = /^20\d\d-\d\d-\d\d$/, LINE = /^[^|]{1,20}\|[^|]{1,30}\|[^|]{1,30}$/;
let READY = null;
export const ready = (db) => READY || (READY = db.batch([
  "CREATE TABLE IF NOT EXISTS qc_rec (id INTEGER PRIMARY KEY, day TEXT NOT NULL, line TEXT NOT NULL, t TEXT NOT NULL, em TEXT NOT NULL, at INTEGER NOT NULL, upd INTEGER NOT NULL, del INTEGER NOT NULL DEFAULT 0, j TEXT, s TEXT)",
  "CREATE INDEX IF NOT EXISTS qc_rec_day ON qc_rec (day, upd)",
  "CREATE TABLE IF NOT EXISTS qc_op (id INTEGER PRIMARY KEY, line TEXT NOT NULL, kind TEXT NOT NULL, upd INTEGER NOT NULL, del INTEGER NOT NULL DEFAULT 0, em TEXT, j TEXT)",
  "CREATE INDEX IF NOT EXISTS qc_op_line ON qc_op (line)",
  "CREATE TABLE IF NOT EXISTS qc_ln (day TEXT NOT NULL, line TEXT NOT NULL, upd INTEGER NOT NULL, em TEXT, ctx TEXT, wt TEXT, run TEXT, PRIMARY KEY (day, line))",
  "CREATE TABLE IF NOT EXISTS qc_sg (day TEXT NOT NULL, line TEXT NOT NULL, f TEXT NOT NULL, role TEXT NOT NULL, upd INTEGER NOT NULL, del INTEGER NOT NULL DEFAULT 0, em TEXT, j TEXT, PRIMARY KEY (day, line, f, role))",
  "CREATE TABLE IF NOT EXISTS qc_old (id TEXT PRIMARY KEY, day TEXT NOT NULL, t TEXT NOT NULL, b INTEGER NOT NULL, s TEXT NOT NULL)",
  "CREATE INDEX IF NOT EXISTS qc_old_day ON qc_old (day)",
  // the same, in a table that costs one write a record; j = the full record (changeovers)
  "CREATE TABLE IF NOT EXISTS qc_od (day TEXT NOT NULL, id TEXT NOT NULL, t TEXT NOT NULL, b INTEGER NOT NULL, s TEXT NOT NULL, j TEXT, PRIMARY KEY (day, id)) WITHOUT ROWID",
  // all old records of a day as one small packet for the dashboard: one read instead of a thousand
  "CREATE TABLE IF NOT EXISTS qc_dz (day TEXT PRIMARY KEY, u INTEGER NOT NULL, j TEXT NOT NULL) WITHOUT ROWID",
].map((q) => db.prepare(q))).catch((e) => { READY = null; throw e; }));

// the person's access, kept for a minute
const ACC = new Map();
export async function access(em, tok) {
  if (em === YQ_OWNER) return { see: true, check: true, boss: true };
  const h = ACC.get(em); if (h && Date.now() - h.at < 60e3) return h.v;
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/meta/levels?mask.fieldPaths=m&mask.fieldPaths=mg&mask.fieldPaths=cu`, { headers: { authorization: "Bearer " + tok } });
  if (!r.ok) { if (h) return h.v; throw Object.assign(new Error("Your access could not be checked. Try again in a minute."), { code: 503 }); }
  const f = (await r.json()).fields || {}, map = (k) => ((f[k] || {}).mapValue || {}).fields || {};
  const lv = (map("m")[em] || {}).stringValue || "", cu = !!map("cu")[em], mg = (((f.mg || {}).arrayValue || {}).values || []).some((x) => String(x.stringValue || "").toLowerCase() === em);
  const boss = !cu && (mg || lv === "auth"), v = { see: !cu && (boss || lv === "qc" || lv === "qa" || (lv === "" && em.endsWith(CO))), check: !cu && lv === "qc", boss };
  ACC.set(em, { at: Date.now(), v }); return v;
}

// short row for lists and the dashboard: no photos, no drawings
export function slim(x, line, day) {
  if (x.t === "cs" || x.t === "cp") { const bad = x.t === "cp" ? [...Object.keys(CKM).filter((k) => x.mt[k] === "no").map((k) => CKM[k]), ...Object.keys(CKF).filter((k) => x.fp[k] === "no").map((k) => "First pack: " + CKF[k])] : [...x.op.flatMap((o) => Object.keys(CSV).filter((k) => o.v[k] === "no").map((k) => CSV[k])), ...Object.keys(CSP).filter((k) => x.fp[k] === "no").map((k) => "First piece: " + CSP[k])], j = (p) => [p.ar, p.sz, p.co].filter(Boolean).join(", ");
    return { id: x.id, day, ln: line, t: x.t, at: x.at, nm: S(x.nm, 60), y: x.nw.ytm, cu: x.nw.cu, de: x.nw.de, ar: S(j(x.nw), 90), op: S(j(x.pv), 90), oc: "", oo: "", w: [], n: 1, b: bad.length ? 1 : 0, r: 0, l: 0, f: [], c: bad.slice(0, 20), re: 0 }; }
  if (x.t === "ct" || x.t === "nc") { const y = x.yt || [], w = Math.round(Object.values(x.d || {}).reduce((a, v) => a + (+v || 0), 0) * 100) / 100;
    return { id: x.id, day, ln: line, t: x.t, at: x.at, nm: S(x.nm, 60), y: S(x.ytm, 20), cu: S(y[0], 60), de: S(x.dc || y[1], 80), ar: S(x.art || y[2], 60), op: x.t === "ct" ? S(x.rn, 30) : "", oc: "", oo: "", w: x.who || [], n: x.t === "ct" ? x.cm : x.q, b: x.t === "ct" ? w : x.q, r: x.t === "ct" ? 0 : x.q, l: 0, f: x.t === "nc" ? [x.d] : [], c: [], re: 0, ...(x.t === "ct" ? { rm: x.rm, d: x.d } : {}) }; }
  const P = Array.isArray(x.pcs) ? x.pcs : [], y = Array.isArray(x.yt) ? x.yt : [], o = x.o || {}, isBad = (p) => p.s === "al" || p.s === "rj", cf = x.cf || {};
  const crit = P.some((p) => (p.f || []).some((f) => f.v === "CR" || (!f.v && [14, 15, 34].includes(f.d)))), b = P.filter(isBad).length;
  return { id: x.id, day, ln: line, t: x.t, at: x.at, nm: S(x.nm, 60), y: S(x.ytm, 20), cu: S(y[0], 60), de: S(y[1], 80), ar: S(y[2], 60), op: S(o.n, 60), oc: S(o.c, 20), oo: S(o.o, 40), w: (x.who || []).slice(0, 2).map((v) => S(v, 80)),
    n: P.length, b, r: P.filter((p) => p.s === "rj").length, l: x.t === "in" ? (crit || b > 1 ? 3 : b + 1) : 0, f: P.flatMap((p) => (p.f || []).map((f) => +f.d)).slice(0, 80), c: x.t === "pk" ? P.flatMap((p) => (p.f || []).map((f) => f.pt)).slice(0, 80) : Object.keys(cf).filter((k) => cf[k] === "no"), re: x.re ? 1 : 0 };
}
// cutting: one roll (ct, the mill's form YTML/QCS/FOR/01), all in metres; NCP rejection (nc): reject pieces a checker found outside the random sample
const CTD = ["joint", "hole", "sp", "mp", "patta", "stain", "weave", "bleed", "spot", "bow", "lcr", "sw", "oth", "hid", "op"];
const M2 = (v) => Math.round(Math.max(0, Math.min(99999, +v || 0)) * 100) / 100;
function cleanCut(x, em) {
  const b = { t: x.t, ytm: S(x.ytm, 20).trim(), yt: Array.isArray(x.yt) ? x.yt.slice(0, 9).map((v) => S(v, 120)) : [], nm: S(x.nm, 60), code: S(x.code, 20), nt: S(x.nt, 200).trim(), pcs: [], at: x.at, em };
  if (x.t === "nc") { const q = Math.floor(+x.q || 0), who = (Array.isArray(x.who) ? x.who : []).slice(0, 2).map((v) => S(v, 80).trim()).filter(Boolean); return q > 0 && q <= 100000 && who.length ? { ...b, who, q, d: Math.max(0, Math.min(200, Math.floor(+x.d || 0))) } : null; }
  const d = {}; CTD.forEach((k) => { const v = M2((x.d || {})[k]); if (v) d[k] = v; }); const rm = M2(x.rm), cm = M2(x.cm), ws = CTD.reduce((a, k) => a + (d[k] || 0), 0);
  if (!S(x.rn, 30).trim() || !b.ytm || !(rm > 0) || !(cm > 0) || cm > rm || ws > cm + 0.001) return null;
  return { ...b, rn: S(x.rn, 30).trim(), rm, cm, d, q: Math.floor(M2(x.q)), ...Object.fromEntries(["job", "w", "gr", "dc", "art"].map((k) => [k, S(x[k], 60).trim()])) };
}
// changeover: stitching (cs, the mill's form YTML/QCS/FOR/05) and packing (cp, YTML/QCS/FOR/16)
const CKM = { cm: "Components", st: "Stiffner", bb: "Belly band", po: "Pouch", sm: "Shipping marks", tc: "Tag cards", ha: "Hanger", ic: "Inlay card", ca: "Cartons", bc: "Barcode", pb: "Poly bags", sf: "Stretch film", wf: "Wrapping fibers" }, CKF = { cm: "Components", fo: "Folding style", sz: "Size" };
const CSV = { el: "Elastic", fd: "Feed dog setting", lb: "Labels / accessories", ms: "Machine settings", tt: "Thread tension" }, CSP = { dir: "Direction", lp: "Label placement", th: "Thread", lc: "Label content", ss: "Stitching style" };
function cleanCo(x, em) {
  const T = (o, K, n) => Object.fromEntries(K.map((k) => [k, S((o || {})[k], n).trim()])), PK = ["ytm", "cu", "sz", "ar", "co", "de"], Q = (o, K) => Object.fromEntries(K.map((k) => [k, ["ok", "no", "na"].includes((o || {})[k]) ? o[k] : ""]));
  const op = (Array.isArray(x.op) ? x.op : []).slice(0, 7).map((o) => ({ o: S(o.o, 30), nm: S(o.nm, 40).trim(), m: S(o.m, 60).trim(), v: { ...Q(o.v, Object.keys(CSV)), ...T(o.v, ["hs", "spi", "th", "rpm"], 20) } })), nw = T(x.nw, PK, 80), pk = x.t === "cp"; if (!pk && !op.length || !nw.ytm) return null;
  return { t: x.t, st: Math.floor(+x.st || 0), pv: T(x.pv, PK, 80), nw, ...(pk ? { mt: Q(x.mt, Object.keys(CKM)), ot: S(x.ot, 80), fp: Q(x.fp, Object.keys(CKF)) } : { op, fp: { ...Q(x.fp, Object.keys(CSP)), ...T(x.fp, ["dim", "spi", "lh", "lpt"], 40) } }), nt: S(x.nt, 200), pcs: [], du: Math.max(0, Math.min(86400, +x.du || 0)), ytm: nw.ytm, yt: Array.isArray(x.yt) ? x.yt.slice(0, 9).map((v) => S(v, 120)) : [], nm: S(x.nm, 60), code: S(x.code, 20), at: x.at, em };
}
function cleanRec(it, em) {
  if (it.j && typeof it.j === "object" && (it.j.t === "cs" || it.j.t === "cp")) return cleanCo(it.j, em);
  if (it.j && typeof it.j === "object" && (it.j.t === "ct" || it.j.t === "nc")) return cleanCut(it.j, em);
  const x = it.j; if (!x || typeof x !== "object" || !["in", "rn", "pk"].includes(x.t)) return null;
  const PT = ["pp", "in", "bc", "fo", "pb", "st", "ot"], YN = (v) => (["ok", "no", "na"].includes(v) ? v : "");
  if (x.t === "pk") { x.vs = Math.max(1, Math.min(3, Math.round(+x.vs) || 1)); x.eq = { sc: YN((x.eq || {}).sc), ws: YN((x.eq || {}).ws) }; x.ct = (Array.isArray(x.ct) ? x.ct : []).slice(0, 3).map((v) => S(v, 8)); x.nt = S(x.nt, 200); x.sh = S(x.sh, 20); x.bcv = S(x.bcv, 60); x.cl = Object.fromEntries(Object.entries(x.cl || {}).filter((z) => /^\d{1,2}$/.test(z[0]) && (z[1] === "no" || z[1] === "na"))); }
  if (x.oo != null) x.oo = S(x.oo, 40);
  const P = Array.isArray(x.pcs) ? x.pcs.slice(0, x.t === "in" ? 28 : 200) : []; if (!P.length) return null;
  x.pcs = P.map((p) => ({ s: ["ok", "al", "rj"].includes(p.s) ? p.s : "ok", f: (Array.isArray(p.f) ? p.f : []).slice(0, 12).map((f) => ({ d: Math.max(0, Math.min(200, +f.d || 0)), x: Math.round((+f.x || 0) * 1000) / 1000, y: Math.round((+f.y || 0) * 1000) / 1000, ...(x.t === "pk" ? { pt: PT.includes(f.pt) ? f.pt : "ot" } : {}), ...(["CR", "MJ", "MN"].includes(f.v) ? { v: f.v } : {}), ...(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(f.ph || "") && f.ph.length < 60000 ? { ph: f.ph } : {}) })) }));
  x.em = em; return x;
}
const own = (ph) => /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(ph || "") && ph.length < 200000;

async function pull(db, q) {
  const day = q.get("day") || "", line = q.get("line") || "", since = Math.max(0, (+q.get("since") || 0) - 4000), now = Date.now();
  if (!DAY.test(day) || (line && !LINE.test(line))) return J(400, { error: "Not valid" });
  // cutting (ct) and NCP (nc) only go to pages that know them (x=1); older open pages would not be able to draw them
  const X0 = q.has("x") ? "" : " AND t NOT IN ('ct', 'nc')", L = line ? " AND line = ?3" : "", b = (s, ...a) => (line ? db.prepare(s).bind(...a, line) : db.prepare(s).bind(...a));
  const first = !since && !line, R = await db.batch([
    b("SELECT id, line, del, j FROM qc_rec WHERE day = ?1 AND upd > ?2" + X0 + L + " ORDER BY at LIMIT 3000", day, since),
    b("SELECT line, ctx, wt, run, upd, em FROM qc_ln WHERE day = ?1 AND upd > ?2" + L, day, since),
    b("SELECT line, f, role, del, j FROM qc_sg WHERE day = ?1 AND upd > ?2" + L, day, since),
    ...(line ? [db.prepare("SELECT id, line, kind, del, j FROM qc_op WHERE line = ?1 AND upd > ?2 AND (del = 0 OR ?2 > 0) LIMIT 600").bind(line, since)] : []),
    // the first load of a day also brings the records from before YQI: the day's packet is named, its changeovers come in full (their ids start with cp- or cs-)
    ...(first ? [db.prepare("SELECT u FROM qc_dz WHERE day = ?1").bind(day), db.prepare("SELECT s, j FROM qc_od WHERE day = ?1 AND id >= 'cp-' AND id < 'ct' AND j IS NOT NULL LIMIT 3000").bind(day)] : [])]);
  const [r, l, g] = R, o = line ? R[3] : { results: [] }, zu = first ? R[3].results[0] || null : null;
  const P = (t) => { try { return JSON.parse(t); } catch (e) { return null; } };
  const od = !first ? null : zu ? R[4] : await db.prepare("SELECT s, NULL AS j FROM qc_old WHERE day = ?1 UNION ALL SELECT s, j FROM qc_od WHERE day = ?1 LIMIT 6000").bind(day).all();
  const old = od ? od.results.map((x) => ({ s: P(x.s), ...(x.j ? { j: P(x.j) } : {}) })).filter((x) => x.s) : [];
  return J(200, { now, ...(old.length ? { old } : {}), ...(zu ? { z: zu.u } : {}), recs: r.results.map((x) => (x.del ? { id: x.id, del: 1 } : { ...P(x.j), id: x.id, ln: x.line })), lines: l.results.map((x) => ({ line: x.line, ctx: P(x.ctx), wt: P(x.wt) || [], run: now - x.upd < 6e5 ? P(x.run) : null, upd: x.upd })),
    sg: g.results.map((x) => ({ line: x.line, f: x.f, role: x.role, del: x.del, ...(x.del ? {} : P(x.j)) })), ops: o.results.map((x) => ({ ...(P(x.j) || {}), id: x.id, line: x.line, kind: x.kind, del: x.del })) });
}
async function range(db, q) {
  const a = q.get("from") || "", z = q.get("to") || ""; if (!DAY.test(a) || !DAY.test(z) || a > z) return J(400, { error: "Choose the dates again" });
  if ((Date.parse(z) - Date.parse(a)) / 864e5 > 31) return J(400, { error: "Choose 31 days or less" });
  const zp = q.has("z"), D = []; for (let t = Date.parse(a); t <= Date.parse(z); t += 864e5) D.push(new Date(t).toISOString().slice(0, 10));
  // days as a list: each one is a look-up in the index. A day with a packet is left out, so its thousand records are never read here
  const of = (t) => `SELECT s FROM ${t} WHERE day IN (SELECT value FROM json_each(?1)${zp ? " WHERE value NOT IN (SELECT day FROM qc_dz)" : ""})`;
  const [r, old, zd] = await db.batch([
    db.prepare("SELECT s FROM qc_rec WHERE day >= ?1 AND day <= ?2 AND del = 0" + (q.has("x") ? "" : " AND t NOT IN ('ct', 'nc')") + " ORDER BY day, at LIMIT 45000").bind(a, z),
    db.prepare(of("qc_old") + " UNION ALL " + of("qc_od") + " LIMIT 45000").bind(JSON.stringify(D)),
    ...(zp ? [db.prepare("SELECT day, u FROM qc_dz WHERE day >= ?1 AND day <= ?2").bind(a, z)] : [])]);
  const Z = zp ? zd.results.map((x) => [x.day, x.u]) : [];
  return new Response('{"rows":[' + r.results.concat(old.results).map((x) => x.s).filter(Boolean).join(",") + "]" + (zp ? ',"z":' + JSON.stringify(Z) : "") + "}", { headers: { "content-type": "application/json", "cache-control": "no-store" } });
}
// records from before YQI (the Data Studio report's own data), added by the owner from an Excel or CSV file. The same row always has the same id,
// so a newer file can be added again and only what is missing goes in. b = one upload, so a wrong one can be taken out again
const N = (v, m) => Math.max(0, Math.min(m, Math.round(+v || 0)));
async function packets(db, q) {
  const D = (q.get("zd") || "").split(",").filter((d) => DAY.test(d)).slice(0, 31); if (!D.length) return J(400, { error: "Not valid" });
  const r = await db.prepare("SELECT day, u, j FROM qc_dz WHERE day IN (SELECT value FROM json_each(?1))").bind(JSON.stringify(D)).all();
  return new Response('{"d":{' + r.results.map((x) => `"${x.day}":[${x.u},${x.j}]`).join(",") + "}}", { headers: { "content-type": "application/json", "cache-control": "no-store" } });
}
// the packet: words once in a list (S), every column on its own (it squeezes well), numbers point to the words
async function oldZip(db, day) {
  const r = (await db.prepare("SELECT id, s FROM qc_old WHERE day = ?1 UNION ALL SELECT id, s FROM qc_od WHERE day = ?1 ORDER BY id").bind(day).all()).results.map((x) => JSON.parse(x.s));
  if (!r.length) { await db.prepare("DELETE FROM qc_dz WHERE day = ?1").bind(day).run(); return 0; }
  const K = ["t", "ln", "cu", "y", "de", "ar", "nm", "oo", "op", "oc"], o = (x) => K.map((k) => x[k] || "").join("\u0001"); r.sort((a, b) => (o(a) < o(b) ? -1 : o(a) > o(b) ? 1 : a.at - b.at || (a.id < b.id ? -1 : 1)));
  const W = [], M = new Map(), w = (v) => { v = v == null ? "" : v; const k = typeof v + v; let i = M.get(k); if (i == null) { i = W.length; W.push(v); M.set(k, i); } return i; }, c0 = Date.parse(day + "T00:00:00Z") - 864e5, C = {};
  K.forEach((k) => (C[k] = r.map((x) => w(x[k])))); C.w = r.map((x) => (x.w || []).map(w)); C.f = r.map((x) => (x.f || []).map(w)); C.c = r.map((x) => (x.c || []).map(w));
  ["n", "b", "r", "l"].forEach((k) => (C[k] = r.map((x) => x[k] || 0))); C.at = r.map((x) => (x.at ? Math.round((x.at - c0) / 6e4) : 0)); C.id = r.map((x) => (x.t === "cs" || x.t === "cp" ? x.id : 0));
  await db.prepare("INSERT INTO qc_dz (day, u, j) VALUES (?1, ?2, ?3) ON CONFLICT(day) DO UPDATE SET u = excluded.u, j = excluded.j").bind(day, Date.now(), JSON.stringify({ c0, S: W, C })).run(); return r.length;
}
// Quality Metro: what QC checked for every YTM, one row for each YTM and kind of check, with its most found defects, and the last day with checks.
// Days before yesterday are added up once a day and kept as one row (qc_dz, day "_mt"); only yesterday and today are read each time
const MT_T = "WITH v AS (SELECT day, t, line, s FROM qc_rec WHERE day >= ?1 AND day < ?2 AND del = 0 UNION ALL SELECT day, t, NULL, s FROM qc_old WHERE day >= ?1 AND day < ?2 UNION ALL SELECT day, t, NULL, s FROM qc_od WHERE day >= ?1 AND day < ?2) ";
async function mtSum(db, a, z) {
  const r = await db.batch([
    db.prepare(MT_T + "SELECT json_extract(s, '$.y') y, t, COUNT(*) n, SUM(json_extract(s, '$.n')) p, SUM(json_extract(s, '$.b')) b, SUM(json_array_length(s, '$.f')) d, MIN(day) a, MAX(day) z FROM v WHERE s IS NOT NULL GROUP BY 1, 2").bind(a, z),
    db.prepare(MT_T + ", g AS (SELECT json_extract(v.s, '$.y') y, v.t t, e.value f, COUNT(*) q FROM v, json_each(v.s, '$.f') e WHERE v.s IS NOT NULL GROUP BY 1, 2, 3), h AS (SELECT *, ROW_NUMBER() OVER (PARTITION BY y, t ORDER BY q DESC) k FROM g) SELECT y, t, f, q FROM h WHERE k <= 4").bind(a, z)]);
  const F = {}; r[1].results.forEach((x) => (F[x.y + "|" + x.t] = F[x.y + "|" + x.t] || []).push([x.f, x.q]));
  return r[0].results.map((x) => [S(x.y, 20), x.t, x.n, x.p || 0, x.b || 0, x.d || 0, x.a, x.z, F[x.y + "|" + x.t] || []]);
}
// the mill's own list of operators [name, number, unit] and production checkers, given by the owner (1 Jan 2027). One row: qc_dz, day "_nm"
async function millList(db) { const r = await db.prepare("SELECT u, j FROM qc_dz WHERE day = '_nm'").first(); if (!r) return null; try { return { at: r.u, ...JSON.parse(r.j) }; } catch (e) { return null; } }
async function millSave(db, x) {
  const L = (v, n) => (Array.isArray(v) ? v : []).slice(0, n), a = new Set(), c = new Set(), op = [], ck = [];
  L(x.op, 6000).forEach((v) => { const n = S(v && v[0], 60).trim(), k = S(v && v[1], 20).trim(); if (n && k && !a.has(k)) { a.add(k); op.push([n, k, S(v[2], 20).trim()]); } });
  L(x.ck, 3000).forEach((v) => { const n = S(v, 80).trim(); if (n && !c.has(n.toLowerCase())) { c.add(n.toLowerCase()); ck.push(n); } });
  if (!op.length && !ck.length) return J(400, { error: "The list is empty" });
  await db.batch([db.prepare("INSERT INTO qc_dz (day, u, j) VALUES ('_nm', ?1, ?2) ON CONFLICT(day) DO UPDATE SET u = excluded.u, j = excluded.j").bind(Date.now(), JSON.stringify({ op, ck })), db.prepare("DELETE FROM qc_dz WHERE day = '_ml'")]);
  return J(200, { op: op.length, ck: ck.length });
}
async function names(db) {
  const today = new Date(Date.now() + 5 * 36e5).toISOString().slice(0, 10), from = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10), H = { headers: { "content-type": "application/json", "cache-control": "no-store" } };
  const k = await db.prepare("SELECT j FROM qc_dz WHERE day = '_ml'").first(); const add = async (o) => { const L = (await db.prepare("SELECT kind, j FROM qc_op WHERE del = 0 AND upd > ?1 ORDER BY upd DESC LIMIT 800").bind(Date.now() - 60 * 864e5).all()).results, so = new Set(o.op.map((x) => x[0].toLowerCase() + "|" + x[1])), sc = new Set(o.ck.map((x) => x.toLowerCase())); L.forEach((x) => { let v = null; try { v = JSON.parse(x.j); } catch (e) {} if (!v || !v.n) return; const c = v.n + (v.c ? " · " + v.c : ""); if (x.kind === "ck") { if (!sc.has(c.toLowerCase())) { sc.add(c.toLowerCase()); o.ck.unshift(c); } } else if (!so.has(v.n.toLowerCase() + "|" + (v.c || ""))) { so.add(v.n.toLowerCase() + "|" + (v.c || "")); o.op.unshift([v.n, v.c || "", v.o || ""]); } });
    // then the mill's own list: people no QC has checked yet, so they can be chosen too
    const M = await millList(db); if (M) { const no = new Set(o.op.map((x) => x[1]).filter(Boolean)), cn = (v) => (v.match(/\d{4,}/) || [])[0] || v.toLowerCase(), kn = new Set(o.ck.map(cn)); M.op.forEach((x) => { if (no.has(x[1])) return; no.add(x[1]); o.op.push([x[0], x[1], ""]); }); M.ck.forEach((x) => { const k = cn(x); if (kn.has(k)) return; kn.add(k); o.ck.push(x); }); }
    return new Response(JSON.stringify(o), H); };
  if (k && k.j.slice(0, 30).includes(`"day":"${today}"`)) return add(JSON.parse(k.j));
  const v = "WITH v AS (SELECT t, line, s FROM qc_rec WHERE day >= ?1 AND del = 0 UNION ALL SELECT t, NULL, s FROM qc_old WHERE day >= ?1 UNION ALL SELECT t, NULL, s FROM qc_od WHERE day >= ?1) ";
  const r = await db.batch([db.prepare(v + "SELECT json_extract(s, '$.op') n, json_extract(s, '$.oc') c, json_extract(s, '$.oo') o, COUNT(*) q FROM v WHERE t = 'in' AND s IS NOT NULL GROUP BY 1, 2, 3 ORDER BY q DESC LIMIT 4000").bind(from),
    db.prepare(v + "SELECT e.value n, COUNT(*) q FROM v, json_each(v.s, '$.w') e WHERE t = 'rn' AND v.s IS NOT NULL GROUP BY 1 ORDER BY q DESC LIMIT 1500").bind(from)]);
  const O = new Map(); r[0].results.forEach((x) => { const n = S(x.n, 60).trim(), key = n.toLowerCase() + "|" + S(x.c, 20); if (n && !O.has(key)) O.set(key, [n, S(x.c, 20), S(x.o, 40).replace(/^\d+\s*/, "")]); });
  const js = JSON.stringify({ day: today, op: [...O.values()].slice(0, 2500), ck: r[1].results.map((x) => S(x.n, 80)).filter(Boolean) });
  await db.prepare("INSERT INTO qc_dz (day, u, j) VALUES ('_ml', ?1, ?2) ON CONFLICT(day) DO UPDATE SET u = excluded.u, j = excluded.j").bind(Date.now(), js).run(); return add(JSON.parse(js));
}
let MTH = null;
async function metro(db, x1) {
  if (MTH && Date.now() - MTH.at < 60e3) return MTH.r(x1);
  const pk = Date.now() + 5 * 36e5, D = (n) => new Date(pk - n * 864e5).toISOString().slice(0, 10), cut = D(1), from = D(150); let k = await db.prepare("SELECT j FROM qc_dz WHERE day = '_mt'").first();
  k = k ? JSON.parse(k.j) : null; if (!k || k.cut !== cut) { k = { cut, y: await mtSum(db, from, cut) }; await db.prepare("INSERT INTO qc_dz (day, u, j) VALUES ('_mt', ?1, ?2) ON CONFLICT(day) DO UPDATE SET u = excluded.u, j = excluded.j").bind(Date.now(), JSON.stringify(k)).run(); }
  const M = new Map(k.y.map((x) => [x[0] + "|" + x[1], x])), add = (x) => { const o = M.get(x[0] + "|" + x[1]); if (!o) return M.set(x[0] + "|" + x[1], x); for (const i of [2, 3, 4, 5]) o[i] += x[i]; if (x[6] < o[6]) o[6] = x[6]; if (x[7] > o[7]) o[7] = x[7]; const f = new Map(o[8]); x[8].forEach((v) => f.set(v[0], (f.get(v[0]) || 0) + v[1])); o[8] = [...f].sort((p, q) => q[1] - p[1]).slice(0, 4); };
  (await mtSum(db, cut, "9999")).forEach(add);
  // the last day with checks
  const day = [...M.values()].reduce((m, x) => (x[7] > m ? x[7] : m), ""), T = {}; let F = [];
  if (day) { (await mtSum(db, day, day + "~")).forEach((x) => { const o = (T[x[1]] = T[x[1]] || [0, 0, 0, 0]); for (let i = 0; i < 4; i++) o[i] += x[i + 2]; });
    F = (await db.prepare(MT_T + "SELECT e.value f, COUNT(*) q FROM v, json_each(v.s, '$.f') e WHERE v.s IS NOT NULL GROUP BY 1 ORDER BY 2 DESC LIMIT 60").bind(day, day + "~").all()).results.map((x) => [x.f, x.q]); }
  const out = (x) => { const ok = (t) => x || (t !== "ct" && t !== "nc"); return JSON.stringify({ y: [...M.values()].filter((v) => ok(v[1])), day, T: Object.fromEntries(Object.entries(T).filter((v) => ok(v[0]))), F }); }, js = [out(0), out(1)];
  MTH = { at: Date.now(), r: (x) => new Response(js[x ? 1 : 0], { headers: { "content-type": "application/json", "cache-control": "no-store" } }) }; return MTH.r(x1);
}
async function oldInfo(db) { const r = await db.batch([db.prepare("SELECT t, COUNT(*) n, MIN(day) a, MAX(day) z FROM (SELECT t, day FROM qc_old UNION ALL SELECT t, day FROM qc_od) GROUP BY t"), db.prepare("SELECT b, t, COUNT(*) n, MIN(day) a, MAX(day) z FROM (SELECT b, t, day FROM qc_old UNION ALL SELECT b, t, day FROM qc_od) GROUP BY b, t ORDER BY b DESC LIMIT 5")]); return J(200, { sum: r[0].results, last: r[1].results }); }
async function oldSave(db, it) {
  if (it.names) return await millSave(db, it.names);
  if (it.zip) { if (!DAY.test(it.zip)) return J(400, { error: "Not valid" }); return J(200, { n: await oldZip(db, it.zip) }); }
  const b = Math.floor(+it.b || 0); if (!(b > 1e12)) return J(400, { error: "Not valid" });
  if (it.del) { const days = (await db.prepare("SELECT DISTINCT day FROM (SELECT day FROM qc_old WHERE b = ?1 UNION ALL SELECT day FROM qc_od WHERE b = ?1)").bind(b).all()).results.map((x) => x.day), r = await db.batch([db.prepare("DELETE FROM qc_old WHERE b = ?1").bind(b), db.prepare("DELETE FROM qc_od WHERE b = ?1").bind(b), db.prepare("DELETE FROM qc_dz WHERE day IN (SELECT value FROM json_each(?1))").bind(JSON.stringify(days))]); return J(200, { days, gone: r.slice(0, 2).reduce((a, x) => a + ((x.meta || {}).changes || 0), 0) }); }
  const R = []; let bad = 0;
  for (const x of (Array.isArray(it.rows) ? it.rows : []).slice(0, 500)) {
    if (!x || !/^[a-z0-9-]{8,60}$/.test(x.id || "") || !DAY.test(x.day || "") || !["in", "rn", "pk", "cs", "cp"].includes(x.t) || !LINE.test(x.ln || "") || !(+x.n > 0)) { bad++; continue; }
    const when = N(x.at, 4e12);
    if (x.t === "cs" || x.t === "cp") { const c = x.j && x.j.t === x.t ? cleanCo({ ...x.j, at: when }, "") : null; if (!c) { bad++; continue; } c.ap = x.j.ap === "HOLD" ? "HOLD" : ""; R.push({ id: x.id, day: x.day, t: x.t, s: JSON.stringify({ ...slim({ ...c, id: x.id }, x.ln, x.day), old: 1 }), j: JSON.stringify(c) }); continue; }
    const n = N(x.n, 100000), s = { id: x.id, day: x.day, ln: x.ln, t: x.t, at: when, nm: S(x.nm, 60), y: S(x.y, 20), cu: S(x.cu, 60), de: S(x.de, 80), ar: S(x.ar, 60), op: S(x.op, 60), oc: S(x.oc, 20), oo: S(x.oo, 40), w: (Array.isArray(x.w) ? x.w : []).slice(0, 2).map((v) => S(v, 80)),
      n, b: Math.min(n, N(x.b, 100000)), r: Math.min(n, N(x.r, 100000)), l: x.t === "in" ? Math.max(1, Math.min(3, N(x.l, 3))) : 0, f: (Array.isArray(x.f) ? x.f : []).slice(0, 80).map((v) => (typeof v === "number" ? N(v, 200) : S(v, 40))), c: (x.t === "pk" && Array.isArray(x.c) ? x.c : []).slice(0, 20).map((v) => S(v, 40)), re: 0, old: 1 };
    R.push({ id: x.id, day: x.day, t: x.t, s: JSON.stringify(s) });
  }
  if (!R.length) return J(200, { add: 0, bad });
  const X = "SELECT json_extract(value, '$.id') id, json_extract(value, '$.day') day, json_extract(value, '$.t') t, json_extract(value, '$.s') s, json_extract(value, '$.j') j FROM json_each(?1)", js = JSON.stringify(R);
  const had = ((await db.prepare(`SELECT COUNT(*) n FROM (${X}) v WHERE EXISTS (SELECT 1 FROM qc_od o WHERE o.day = v.day AND o.id = v.id)`).bind(js).first()) || {}).n || 0;
  const r = await db.batch([db.prepare(`UPDATE qc_old SET s = v.s FROM (${X}) v WHERE qc_old.id = v.id AND qc_old.s <> v.s`).bind(js),
    db.prepare(`INSERT INTO qc_od (day, id, t, b, s, j) SELECT v.day, v.id, v.t, ?2, v.s, v.j FROM (${X}) v WHERE NOT EXISTS (SELECT 1 FROM qc_old o WHERE o.id = v.id) ON CONFLICT(day, id) DO UPDATE SET s = excluded.s, j = excluded.j WHERE qc_od.s <> excluded.s OR qc_od.j IS NOT excluded.j`).bind(js, b)]);
  if (r.some((x) => (x.meta || {}).changes)) await db.prepare("DELETE FROM qc_dz WHERE day IN (SELECT value FROM json_each(?1))").bind(JSON.stringify([...new Set(R.map((x) => x.day))])).run();
  const ch = r.map((x) => (x.meta || {}).changes || 0), n0 = ((await db.prepare(`SELECT COUNT(*) n FROM (${X}) v WHERE EXISTS (SELECT 1 FROM qc_od o WHERE o.day = v.day AND o.id = v.id)`).bind(js).first()) || {}).n || 0, add = n0 - had;
  return J(200, { add, up: ch[0] + Math.max(0, ch[1] - add), bad });
}
async function save(db, items, em, me) {
  const now = Date.now(), Q = [], ok = [], no = [];
  const deny = (it, why) => no.push({ k: it.k, id: it.id, why });
  for (const it of items) {
    const line = S(it.line, 90), day = S(it.day, 10), id = Math.floor(+it.id || 0);
    if (it.k !== "del" && !LINE.test(line)) { deny(it, "line"); continue; }
    if (me.sec && it.k !== "del" && !line.startsWith(me.sec.unit + "|" + me.sec.bld + "|")) { deny(it, "This line is not in your section"); continue; }
    if (["rec", "sg", "wt", "ctx", "run"].includes(it.k) && !DAY.test(day)) { deny(it, "day"); continue; }
    if (it.k === "rec") {
      if (!me.check) { deny(it, "Only QC does checks"); continue; }
      const x = cleanRec(it, em); if (!x || !(id > 1e12)) { deny(it, "check"); continue; }
      x.id = id; x.at = Math.min(now, +x.at || now);
      if (me.sec) { if (!SECS[me.sec.sec].includes(x.t)) { deny(it, "This kind of check is not in your section"); continue; }
        const w = await whoOk(db, me.sec.id, S(x.code, 13).trim().toUpperCase(), x.at); if (!w) { deny(it, "The employee code " + S(x.code, 13) + " is not given to this section"); continue; } x.nm = w.name; x.code = S(x.code, 13).trim().toUpperCase(); } const js = JSON.stringify(x); if (js.length > 900000) { deny(it, "too big"); continue; }
      const old = await db.prepare("SELECT em, del FROM qc_rec WHERE id = ?1").bind(id).first(); if (old && old.del) { ok.push(id); continue; }
      Q.push(db.prepare("INSERT INTO qc_rec (id, day, line, t, em, at, upd, j, s) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9) ON CONFLICT(id) DO UPDATE SET j = excluded.j, s = excluded.s, upd = excluded.upd").bind(id, day, line, x.t, em, x.at, now, js, JSON.stringify(slim(x, line, day))));
      // a new check on a signed report: the signatures are asked for again
      if (!old) Q.push(db.prepare("UPDATE qc_sg SET del = 1, upd = ?1 WHERE day = ?2 AND line = ?3 AND f IN (?4, ?5) AND del = 0").bind(now, day, line, x.t === "nc" ? "rn" : x.t, x.t === "ct" ? "cd" : "-"));
      ok.push(id);
    } else if (it.k === "del") { // Undo: own check, within 15 minutes
      if (!me.check) { deny(it, "Only QC does checks"); continue; }
      Q.push(db.prepare("UPDATE qc_rec SET del = 1, upd = ?1, j = NULL, s = NULL WHERE id = ?2 AND em = ?3 AND at > ?4").bind(now, id, em, now - 9e5)); ok.push(id);
    } else if (it.k === "op") {
      if (!me.check || !["op", "ck"].includes(it.kind) || !(id > 1e12)) { deny(it, "operator"); continue; }
      const o = it.j || {}, j = { n: S(o.n, 60).trim(), c: S(o.c, 20).trim(), o: S(o.o, 40).trim(), m: S(o.m, 20).trim(), spi: Math.max(1, Math.min(40, +o.spi || 9)) }; if (!j.n) { deny(it, "name"); continue; }
      Q.push(db.prepare("INSERT INTO qc_op (id, line, kind, upd, del, em, j) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7) ON CONFLICT(id) DO UPDATE SET j = excluded.j, del = excluded.del, upd = excluded.upd, em = excluded.em").bind(id, line, it.kind, now, it.del ? 1 : 0, em, JSON.stringify(j))); ok.push(id);
    } else if (it.k === "sg") {
      if (!(me.check || me.boss) || !(["in", "rn", "pk", "ct", "cd"].includes(it.f) || /^c\d{13,17}$/.test(it.f || "")) || !["qc", "inch", "pm", "head", "lead", "qm", "chk", "by", "qh", "bh", "mt"].includes(it.role) || !own((it.j || {}).im) || !S(it.j.nm, 60).trim()) { deny(it, "signature"); continue; }
      Q.push(db.prepare("INSERT INTO qc_sg (day, line, f, role, upd, em, j) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7) ON CONFLICT(day, line, f, role) DO UPDATE SET j = excluded.j, del = 0, upd = excluded.upd, em = excluded.em WHERE qc_sg.del = 1").bind(day, line, it.f, it.role, now, em, JSON.stringify({ im: it.j.im, nm: S(it.j.nm, 60).trim(), ...(it.j.c ? { c: S(it.j.c, 13).trim() } : {}), at: now, em }))); ok.push(it.role);
    } else if (it.k === "wt" || it.k === "ctx" || it.k === "run") {
      if (it.k === "wt" ? !(me.check || me.boss) : !me.check) { deny(it, "access"); continue; }
      const v = it.j == null ? null : JSON.stringify(it.j); if (v && v.length > 20000) { deny(it, "too big"); continue; }
      Q.push(db.prepare(`INSERT INTO qc_ln (day, line, upd, em, ${it.k}) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT(day, line) DO UPDATE SET ${it.k} = excluded.${it.k}, upd = excluded.upd`).bind(day, line, now, em, v)); ok.push(it.k);
    } else deny(it, "unknown");
  }
  if (Q.length) await db.batch(Q);
  // photos of old checks are taken out, the check itself stays (the free database holds 500 MB)
  if (Math.random() < 0.004) { const cut = new Date(now - PHOTO_DAYS * 864e5).toISOString().slice(0, 10), R = (await db.prepare("SELECT id, j FROM qc_rec WHERE day < ?1 AND instr(j, 'data:image') > 0 LIMIT 40").bind(cut).all()).results; if (R.length) await db.batch(R.map((x) => db.prepare("UPDATE qc_rec SET j = ?1 WHERE id = ?2").bind(x.j.replace(/,"ph":"data:image[^"]*"/g, ""), x.id))); }
  return J(200, { ok, no, now });
}
export async function onRequest({ request, env }) {
  try {
    if (!env.DB) return J(503, { error: "Database not connected" });
    const up = ready(env.DB); up.catch(() => {});
    const sx = /^Section\s+(.+)$/i.exec(request.headers.get("authorization") || ""), sec = sx ? await secUser(env.DB, sx[1]) : null;
    const tok = sx ? "" : (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, ""), em = sx ? sec && "sec:" + sec.id : tok ? await signedIn(tok).catch(() => null) : null;
    if (!em) return J(401, { error: "Please sign in again" });
    const me = sec ? { see: true, check: true, boss: false, sec } : await access(em, tok); if (!me.see) return J(403, { error: "QC inspection is not open for this account" });
    await up; const u = new URL(request.url);
    // a section sees only its own lines
    if (sec && request.method === "GET" && !u.searchParams.has("ml") && !(u.searchParams.has("day") && (u.searchParams.get("line") || "").startsWith(sec.unit + "|" + sec.bld + "|"))) return J(403, { error: "This is not open for a section" });
    if (request.method === "GET" && u.searchParams.has("old")) return em === YQ_OWNER ? await oldInfo(env.DB) : J(403, { error: "Only the YQI owner can do this" });
    if (request.method === "GET" && u.searchParams.has("nm")) return me.check || me.boss ? J(200, (await millList(env.DB)) || { op: [], ck: [] }) : J(403, { error: "This list is not open for this account" });
    if (request.method === "GET" && u.searchParams.has("ml")) return me.check ? await names(env.DB) : J(403, { error: "Only QC does checks" });
    if (request.method === "GET" && u.searchParams.has("mt")) return await metro(env.DB, u.searchParams.has("x"));
    if (request.method === "GET" && u.searchParams.has("zd")) return await packets(env.DB, u.searchParams);
    if (request.method === "GET") return u.searchParams.has("from") ? await range(env.DB, u.searchParams) : await pull(env.DB, u.searchParams);
    if (request.method !== "POST") return J(405, { error: "Not allowed" });
    const raw = await request.text(); if (raw.length > 4e6) return J(413, { error: "Too much at once" });
    const b = JSON.parse(raw) || {}; if (b.old && em === YQ_OWNER && !b.old.zip) { MTH = null; await env.DB.prepare("DELETE FROM qc_dz WHERE day IN ('_mt', '_ml')").run(); } if (b.old) return em === YQ_OWNER ? await oldSave(env.DB, b.old) : J(403, { error: "Only the YQI owner can do this" });
    return await save(env.DB, (Array.isArray(b.items) ? b.items : []).slice(0, 40).filter(Boolean), em, me);
  } catch (e) { if (e instanceof SyntaxError) return J(400, { error: "Not valid" }); console.log("qc", e && e.message); return J((e && e.code) || 503, { error: e && e.code ? e.message : "Server is busy, try again" }); }
}
