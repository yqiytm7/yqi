// QC sections (30 Dec 2026): every floor's cutting, stitching, checking and packing has its own QC sign-in (user name + password, set by the YQI owner).
// The QC manager gives a section to employees by their code; a QC writes the code before each inspection. Also the saved signatures of
// incharges and managers (put on a report with their own PIN) and the One Liner copy the section phones use. Kept in D1, never in Firestore.
// 2 Jan 2027: a QC's own phone needs no password. He scans the poster of his section (at_pl) and writes his code once; the code then works only on that phone, and the phone only
// for that code, until the manager allows another one (qs_dev, qs_ask). Such a sign-in belongs to the person (qs_per). Also the floor and duty managers of every floor (qs_ld).
// There are no user names and passwords any more for a QC: code + name must be in the manager's list (hello), then the poster (scan). login stays only for phones that still use the page of 30 Dec.
//   nothing                                 ops: hello (code + name), scan (poster + code + phone), login (old)
//   authorization: Section <token>          a section phone          ops: me, out, sign, today (the lines that run today), mine (his own work); GET ?ol=1, ?ol=data
//   authorization: Bearer <Firebase token>  a YQI person             ops: list, sec, pw, add, rem, psave, pdel, dev, ld, ldx, floor (the four sections of a floor), paste (a whole list), perf (the work of every QC) (management), sign (QC, management); PUT ?ol=1 (management)
import { signedIn } from "./f.js";
import { YQ_OWNER } from "../qa/api/[[path]].js";
import { access, ready as qcReady } from "./qc.js";
const J = (s, b) => new Response(JSON.stringify(b), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const S = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const bad = (m, c = 400) => { throw Object.assign(new Error(m), { code: c }); };
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""), enc = (s) => new TextEncoder().encode(s);
const sha = async (s) => hex(await crypto.subtle.digest("SHA-256", enc(s))), rnd = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
const ITER = 60000, kdf = async (p, s, it) => hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc(s), iterations: it }, await crypto.subtle.importKey("raw", enc(p), "PBKDF2", false, ["deriveBits"]), 256));
const mk = async (p) => { const s = rnd(12); return ITER + "$" + s + "$" + (await kdf(p, s, ITER)); };
const okp = async (p, st) => { const [it, s, h] = String(st || "").split("$"), g = await kdf(String(p || "").slice(0, 200), s || "x", +it || ITER); if (!h || g.length !== h.length) return false; let d = 0; for (let i = 0; i < g.length; i++) d |= g.charCodeAt(i) ^ h.charCodeAt(i); return d === 0; };
let READY = null;
const ready = (db) => READY || (READY = Promise.all([qcReady(db), db.batch([
  "CREATE TABLE IF NOT EXISTS qs_sec (id TEXT PRIMARY KEY, u TEXT NOT NULL UNIQUE, unit TEXT NOT NULL, bld TEXT NOT NULL, sec TEXT NOT NULL, active INTEGER NOT NULL, pw TEXT NOT NULL, at INTEGER NOT NULL, by TEXT)",
  "CREATE UNIQUE INDEX IF NOT EXISTS qs_sec_pl ON qs_sec (unit, bld, sec)",
  "CREATE TABLE IF NOT EXISTS qs_ses (h TEXT PRIMARY KEY, sid TEXT NOT NULL, at INTEGER NOT NULL, seen INTEGER NOT NULL)",
  // day '' = until it is taken away; a date = only that day (somebody is absent). off = when it was taken away
  "CREATE TABLE IF NOT EXISTS qs_who (sid TEXT NOT NULL, code TEXT NOT NULL, day TEXT NOT NULL, name TEXT NOT NULL, at INTEGER NOT NULL, off INTEGER NOT NULL DEFAULT 0, by TEXT, PRIMARY KEY (sid, code, day))",
  "CREATE TABLE IF NOT EXISTS qs_sig (code TEXT PRIMARY KEY, name TEXT NOT NULL, post TEXT NOT NULL, im TEXT NOT NULL, pin TEXT NOT NULL, at INTEGER NOT NULL, by TEXT)",
  "CREATE TABLE IF NOT EXISTS qs_try (k TEXT PRIMARY KEY, n INTEGER NOT NULL, until INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS qs_per (h TEXT PRIMARY KEY, code TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS qs_dev (code TEXT PRIMARY KEY, d TEXT NOT NULL UNIQUE, at INTEGER NOT NULL, by TEXT)",
  "CREATE TABLE IF NOT EXISTS qs_ask (code TEXT PRIMARY KEY, d TEXT NOT NULL, at INTEGER NOT NULL, sid TEXT NOT NULL, name TEXT NOT NULL, was TEXT)",
  "CREATE TABLE IF NOT EXISTS qs_ld (unit TEXT NOT NULL, bld TEXT NOT NULL, role TEXT NOT NULL, code TEXT NOT NULL, name TEXT NOT NULL, at INTEGER NOT NULL, by TEXT, PRIMARY KEY (unit, bld, role, code))",
  "CREATE TABLE IF NOT EXISTS qs_ol (part INTEGER PRIMARY KEY, at INTEGER NOT NULL, b TEXT NOT NULL)",
].map((q) => db.prepare(q)))]).catch((e) => { READY = null; throw e; }));
async function slow(db, k, max, ms, m) { const now = Date.now(), r = await db.prepare("INSERT INTO qs_try (k, n, until) VALUES (?1, 1, ?2) ON CONFLICT(k) DO UPDATE SET n = CASE WHEN until < ?3 THEN 1 ELSE n + 1 END, until = CASE WHEN until < ?3 THEN ?2 ELSE until END RETURNING n").bind(k, now + ms, now).first(); if (r.n > max) bad(m || "Too many tries. Wait 10 minutes and try again.", 429); }
const free = (db, k) => db.prepare("DELETE FROM qs_try WHERE k = ?1").bind(k).run();

// cutting; stitching = changeover and inline; checking = random inspection and NCP rejection (1 Jan 2027, before that a part of stitching); packing = changeover and packing inspection
export const SECS = { ct: ["ct"], st: ["cs", "in"], ck: ["rn", "nc"], pk: ["cp", "pk"] };
// which place on the forms a saved signature may fill
const POSTS = { inch: ["inch"], chk: ["chk"], lead: ["lead"], pm: ["pm"], bh: ["bh"], qh: ["head", "qh"], qm: ["qm"] };
// a night shift: somebody given for one day may finish until 8 in the morning
const pk = (t) => new Date(t + 5 * 36e5), pday = (t) => pk(t).toISOString().slice(0, 10);
export const inDay = (day, t) => !day || day === pday(t) || (day === pday(t - 864e5) && pk(t).getUTCHours() < 8);
const MONTH = 30 * 864e5; // a sign-in by scan ends after 30 days; the phone asks for a new scan every shift, records that wait on it still go up
export async function secUser(db, tok) {
  if (!tok || tok.length > 100) return null; await ready(db); const h = await sha(tok), now = Date.now();
  const r = await db.prepare("SELECT s.*, x.seen, x.at sat, p.code pc FROM qs_ses x JOIN qs_sec s ON s.id = x.sid LEFT JOIN qs_per p ON p.h = x.h WHERE x.h = ?1 AND s.active = 1").bind(h).first(); if (!r) return null;
  if (r.pc && now - r.sat > MONTH) return null;
  if (now - r.seen > 6e5) await db.prepare("UPDATE qs_ses SET seen = ?1 WHERE h = ?2").bind(now, h).run();
  return { h, id: r.id, u: r.u, unit: r.unit, bld: r.bld, sec: r.sec, code: r.pc || "" };
}
// may this employee check in this section at this time? off = taken away later than the check is fine (it was kept on the phone without internet)
export async function whoOk(db, sid, code, at) { const L = (await db.prepare("SELECT day, name, off FROM qs_who WHERE sid = ?1 AND code = ?2").bind(sid, code).all()).results; return L.find((x) => inDay(x.day, at) && (!x.off || x.off >= at)) || null; }
const people = async (db, sid, code) => (await db.prepare("SELECT code, name, day FROM qs_who WHERE sid = ?1 AND off = 0 ORDER BY name").bind(sid).all()).results.filter((x) => (!x.day || inDay(x.day, Date.now())) && (!code || x.code === code));
const olAt = async (db) => ((await db.prepare("SELECT at FROM qs_ol WHERE part = 0").first()) || {}).at || 0;
const CODE = /^[A-Za-z0-9-]{1,12}$/, code1 = (v) => { const c = S(v, 13).toUpperCase(); if (!CODE.test(c)) bad("Write the employee code (letters and numbers only)"); return c; };
// the name as people write it: one word of it must be the same as in the list, one wrong letter is allowed
const near = (a, b) => { if (a === b) return true; if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, e = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++e > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } } return e + (a.length - i) + (b.length - j) <= 1; };
const words = (s) => S(s, 60).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1), COMMON = new Set(["muhammad", "mohammad", "mohammed", "mohd", "md", "syed", "mr"]);
export const sameName = (a, b) => { const A = words(a), B = words(b); if (!A.length || !B.length) return false; const R = B.filter((w) => !COMMON.has(w)), K = R.length ? R : B; return A.some((x) => K.some((y) => near(x, y))); };
// the first page of the app: is he in the list? The answer is the same for a wrong code and a wrong name
async function hello(db, b, ip) { const now = Date.now(), code = code1(b.code), name = S(b.name, 60); if (words(name).length < 1) bad("Write your name"); await slow(db, "sc:" + ip, 300, 6e5); await slow(db, "he:" + code + "|" + ip, 12, 6e5);
  const L = (await db.prepare("SELECT w.name, w.day, s.unit, s.bld, s.sec FROM qs_who w JOIN qs_sec s ON s.id = w.sid AND s.active = 1 WHERE w.code = ?1 AND w.off = 0").bind(code).all()).results.filter((x) => inDay(x.day, now)), w = L.find((x) => sameName(name, x.name));
  if (!w) bad("You are not in our list", 403); await free(db, "he:" + code + "|" + ip); return J(200, { ok: true, code, name: w.name, secs: L.map((x) => ({ unit: x.unit, bld: x.bld, sec: x.sec })) }); }
// a QC at the poster of his section. ask = only look who it is; nothing is kept before he says that it is him
async function scan(db, b, ip) {
  const now = Date.now(), code = code1(b.code), d = String(b.d || ""); if (!/^[a-f0-9]{48,64}$/.test(d)) bad("Not valid"); await slow(db, "sc:" + ip, 300, 6e5); await slow(db, "sc:" + code + "|" + ip, 12, 6e5);
  const p = await db.prepare("SELECT * FROM at_pl WHERE id = ?1").bind(S(b.p, 20)).first().catch(() => null); if (!p) bad("This QR is not of YQI's floors", 404); if (p.off) bad("This QR is not used any more. Ask for the new poster of this place.", 410); if (p.sec === "fl") bad("This is the poster of the whole floor. Scan the poster of your section.", 409);
  const s = await db.prepare("SELECT * FROM qs_sec WHERE unit = ?1 AND bld = ?2 AND sec = ?3 AND active = 1").bind(p.unit, p.bld, p.sec).first(); if (!s) bad("This section is not open in YQI yet. Tell the QC manager.", 404);
  const w = await whoOk(db, s.id, code, now); if (!w) bad("The code " + code + " is not given to this section. Ask the QC manager.", 403);
  const dh = await sha(d), [mine, other] = (await db.batch([db.prepare("SELECT d FROM qs_dev WHERE code = ?1").bind(code), db.prepare("SELECT code FROM qs_dev WHERE d = ?1 AND code <> ?2").bind(dh, code)])).map((r) => r.results[0]);
  if (b.ask && !mine && !other) return J(200, { ask: 1, name: w.name, code });
  if (other || (mine && mine.d !== dh)) { await db.prepare("INSERT INTO qs_ask (code, d, at, sid, name, was) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ON CONFLICT(code) DO UPDATE SET d = excluded.d, at = excluded.at, sid = excluded.sid, name = excluded.name, was = excluded.was").bind(code, dh, now, s.id, w.name, other ? other.code : "").run();
    bad(other ? "This phone belongs to another code. The QC manager was asked to allow it." : "This code works on another phone. The QC manager was asked to allow this one.", 423); }
  if (!mine) { await db.prepare("INSERT OR IGNORE INTO qs_dev (code, d, at, by) VALUES (?1, ?2, ?3, 'first')").bind(code, dh, now).run(); const x = await db.prepare("SELECT d FROM qs_dev WHERE code = ?1").bind(code).first(); if (!x || x.d !== dh) bad("Scan again", 409); }
  await free(db, "sc:" + code + "|" + ip); const t = "q" + rnd(32), h = await sha(t);
  await db.batch([db.prepare("INSERT INTO qs_ses (h, sid, at, seen) VALUES (?1, ?2, ?3, ?3)").bind(h, s.id, now), db.prepare("INSERT INTO qs_per (h, code) VALUES (?1, ?2)").bind(h, code),
    db.prepare("DELETE FROM qs_ses WHERE at < ?1 AND h IN (SELECT h FROM qs_per WHERE code = ?2)").bind(now - MONTH, code), db.prepare("DELETE FROM qs_per WHERE code = ?1 AND h NOT IN (SELECT h FROM qs_ses)").bind(code), db.prepare("DELETE FROM qs_ask WHERE code = ?1 AND d = ?2").bind(code, dh)]);
  return J(200, { t, sec: { id: s.id, u: s.u, unit: s.unit, bld: s.bld, sec: s.sec }, who: await people(db, s.id, code), me: { c: code, n: w.name }, ol: await olAt(db) });
}
// what runs in a section today: the newest session of every line, so that the next QC goes on with the same report
async function today(db, sec, day) {
  if (!/^20\d\d-\d\d-\d\d$/.test(day)) bad("Not valid"); const a = sec.unit + "|" + sec.bld + "|", K = SECS[sec.sec].filter((t) => t !== "cs" && t !== "cp" && t !== "nc");
  const [R, C] = (await db.batch([db.prepare("SELECT line, t, COUNT(*) n, MAX(at) at, s FROM qc_rec WHERE day = ?1 AND del = 0 AND substr(line, 1, ?2) = ?3 GROUP BY line, t").bind(day, a.length, a), db.prepare("SELECT line, ctx, upd FROM qc_ln WHERE day = ?1 AND substr(line, 1, ?2) = ?3 AND ctx IS NOT NULL").bind(day, a.length, a)])).map((x) => x.results), M = new Map(C.map((x) => [x.line, x.ctx]));
  return R.filter((r) => K.includes(r.t) && M.has(r.line)).sort((x, y) => y.at - x.at).slice(0, 20).map((r) => { let c = null, nm = ""; try { c = JSON.parse(M.get(r.line)); nm = JSON.parse(r.s).nm || ""; } catch (e) { } return c && { t: r.t, line: r.line, n: r.n, at: r.at, nm, c }; }).filter(Boolean);
}
const RNG = (b, max) => { const f = S(b.from, 10), t = S(b.to, 10), D = /^20\d\d-\d\d-\d\d$/; if (!D.test(f) || !D.test(t) || f > t || Date.parse(t) - Date.parse(f) > max * 864e5) bad("Choose the days"); return [f, t]; };
const FLD = "json_extract(s, '$.n') n, json_extract(s, '$.b') b";
// his own work, in every section, for his own phone
const mine = async (db, code, b) => { const [f, t] = RNG(b, 62); return (await db.prepare("SELECT id, day, line ln, t, at, " + FLD + ", json_extract(s, '$.y') y, json_extract(s, '$.cu') cu FROM qc_rec WHERE day >= ?1 AND day <= ?2 AND del = 0 AND json_extract(s, '$.ec') = ?3 ORDER BY at DESC LIMIT 4000").bind(f, t, code).all()).results; };
// the work of every QC: counted in the database, one row for each person, day, kind of check and floor. a = his first scan of the day
async function perf(db, b) { const [f, t] = RNG(b, 93), W = "FROM qc_rec WHERE day >= ?1 AND day <= ?2 AND del = 0";
  const R = (await db.prepare("SELECT COALESCE(json_extract(s, '$.ec'), '') c, json_extract(s, '$.nm') nm, day, t, substr(line, 1, instr(line, '|') + instr(substr(line, instr(line, '|') + 1), '|') - 1) fl, COUNT(*) k, SUM(json_extract(s, '$.n')) n, SUM(json_extract(s, '$.b')) b, SUM(json_extract(s, '$.b') > 0) kb, MIN(at) f, MAX(at) l " + W + " GROUP BY c, nm, day, t, fl ORDER BY day LIMIT 20000").bind(f, t).all()).results;
  const E = (await db.prepare("SELECT day, code c, nm, MIN(at) a FROM at_ev WHERE day >= ?1 AND day <= ?2 AND ev = 'in' AND r = 'qc' GROUP BY day, k").bind(f, t).all().catch(() => ({ results: [] }))).results; return { R, E }; }
const ROLE = ["fm", "dm"], slug = (unit, bld, k) => (unit + "-" + bld + "-" + { ct: "cutting", st: "stitching", ck: "checking", pk: "packing" }[k]).toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40);
// the four sections of a floor, without a password: nobody can sign in to them with a user name, only with the list and the poster
async function floor(db, b, em) { const unit = S(b.unit, 20), bld = S(b.bld, 30), now = Date.now(); if (!unit || !bld || /\|/.test(unit + bld)) bad("Choose the unit and the floor");
  await db.batch(Object.keys(SECS).map((k) => db.prepare("INSERT OR IGNORE INTO qs_sec (id, u, unit, bld, sec, active, pw, at, by) VALUES (?1, ?2, ?3, ?4, ?5, 1, '', ?6, ?7)").bind("s" + rnd(6), slug(unit, bld, k), unit, bld, k, now, em)));
  return new Map((await db.prepare("SELECT id, sec FROM qs_sec WHERE unit = ?1 AND bld = ?2").bind(unit, bld).all()).results.map((x) => [x.sec, x.id])); }
async function paste(db, b, em) { const now = Date.now(), L = (Array.isArray(b.rows) ? b.rows : []).slice(0, 300).map((r) => ({ k: S(r[0], 2), c: code1(r[1]), n: S(r[2], 60) })); if (!L.length) bad("The list is empty"); if (L.some((x) => x.n.length < 2 || !(SECS[x.k] || ROLE.includes(x.k)))) bad("Every line needs the section, the code and the name");
  const M = await floor(db, b, em), unit = S(b.unit, 20), bld = S(b.bld, 30);
  const Q = L.map((x) => SECS[x.k] ? db.prepare("INSERT INTO qs_who (sid, code, day, name, at, off, by) VALUES (?1, ?2, '', ?3, ?4, 0, ?5) ON CONFLICT(sid, code, day) DO UPDATE SET name = excluded.name, off = 0, at = excluded.at, by = excluded.by").bind(M.get(x.k), x.c, x.n, now, em)
    : db.prepare("INSERT INTO qs_ld (unit, bld, role, code, name, at, by) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7) ON CONFLICT(unit, bld, role, code) DO UPDATE SET name = excluded.name, at = excluded.at, by = excluded.by").bind(unit, bld, x.k, x.c, x.n, now, em));
  for (let i = 0; i < Q.length; i += 50) await db.batch(Q.slice(i, i + 50)); }
const png = (v) => /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(v || "") && v.length < 200000;

async function sign(db, b, em, me, sec) {
  const day = S(b.day, 10), line = S(b.line, 90), f = S(b.f, 20), role = S(b.role, 6), code = code1(b.code);
  if (!/^20\d\d-\d\d-\d\d$/.test(day) || !/^[^|]{1,20}\|[^|]{1,30}\|[^|]{1,30}$/.test(line) || !(["in", "rn", "pk", "ct", "cd"].includes(f) || /^c\d{13,17}$/.test(f))) bad("Not valid");
  if (sec && !line.startsWith(sec.unit + "|" + sec.bld + "|")) bad("This report is of another section", 403);
  await slow(db, "pin:" + code, 5, 6e5, "Wrong PIN too many times. Wait 10 minutes, or ask the QC manager to set a new PIN.");
  const p = await db.prepare("SELECT * FROM qs_sig WHERE code = ?1").bind(code).first();
  if (!p || !(await okp(b.pin, p.pin))) bad(p ? "Wrong PIN" : "No saved signature for this code. The QC manager can add it in Sections.", 403);
  await free(db, "pin:" + code);
  const may = p.post.split(",").some((k) => (POSTS[k] || []).includes(role) || (k === "qm" && f === "ct" && role === "head")); if (!may) bad(p.name + " is not saved for this place on the report.", 403);
  const now = Date.now(), j = { im: p.im, nm: p.name, c: code, at: now, em, sv: 1 };
  await db.prepare("INSERT INTO qc_sg (day, line, f, role, upd, em, j) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7) ON CONFLICT(day, line, f, role) DO UPDATE SET j = excluded.j, del = 0, upd = excluded.upd, em = excluded.em WHERE qc_sg.del = 1").bind(day, line, f, role, now, em, JSON.stringify(j)).run();
  return J(200, { ok: true, j });
}
const list = async (db) => { const [s, w, g, n, dv, ak, ld] = await db.batch([db.prepare("SELECT s.id, s.u, s.unit, s.bld, s.sec, s.active, s.pw <> '' pw, (SELECT COUNT(*) FROM qs_ses x WHERE x.sid = s.id) ph, (SELECT MAX(seen) FROM qs_ses x WHERE x.sid = s.id) seen FROM qs_sec s ORDER BY s.unit, s.bld, s.sec"), db.prepare("SELECT sid, code, name, day FROM qs_who WHERE off = 0 ORDER BY name"), db.prepare("SELECT code, name, post, im, at FROM qs_sig ORDER BY name"), db.prepare("SELECT code, name, MAX(at) at FROM qs_who GROUP BY code LIMIT 3000"), db.prepare("SELECT code, at FROM qs_dev"), db.prepare("SELECT code, at, sid, name, was FROM qs_ask ORDER BY at DESC LIMIT 100"), db.prepare("SELECT unit, bld, role, code, name FROM qs_ld ORDER BY name")]);
  const now = Date.now(); return { secs: s.results, who: w.results.filter((x) => !x.day || x.day >= pday(now) || inDay(x.day, now)), sigs: g.results, names: Object.fromEntries(n.results.map((x) => [x.code, x.name])), dev: dv.results, ask: ak.results, ld: ld.results, today: pday(now) }; };

export async function onRequest({ request, env }) {
  try {
    const db = env.DB; if (!db) return J(503, { error: "Database not connected" }); await ready(db);
    const u = new URL(request.url), m = request.method, a = request.headers.get("authorization") || "", st = /^Section\s+(.+)$/i.exec(a);
    const read = async (max) => { const t = await request.text(); if (t.length > max) bad("Too much at once", 413); return JSON.parse(t) || {}; };
    if (!a && m === "POST") { // sign-in of a section
      const b = await read(4000); if (b.op === "hello") return await hello(db, b, request.headers.get("cf-connecting-ip") || ""); if (b.op === "scan") return await scan(db, b, request.headers.get("cf-connecting-ip") || ""); if (b.op !== "login") return J(401, { error: "Please sign in again" });
      const un = S(b.u, 40).toLowerCase(), ip = request.headers.get("cf-connecting-ip") || "", k = "in:" + un + "|" + ip; await slow(db, k, 10, 6e5);
      const s = await db.prepare("SELECT * FROM qs_sec WHERE u = ?1").bind(un).first(), ok = await okp(b.p, s && s.pw ? s.pw : ITER + "$x$" + "0".repeat(64)); if (!s || !ok) bad("Wrong user name or password", 403); if (!s.active) bad("This section is switched off. Ask the YQI owner.", 403);
      await free(db, k); const t = "q" + rnd(32), now = Date.now(); await db.prepare("INSERT INTO qs_ses (h, sid, at, seen) VALUES (?1, ?2, ?3, ?3)").bind(await sha(t), s.id, now).run();
      return J(200, { t, sec: { id: s.id, u: s.u, unit: s.unit, bld: s.bld, sec: s.sec }, who: await people(db, s.id), ol: await olAt(db) });
    }
    let em = "", me = {}, sec = null;
    if (st) { sec = await secUser(db, st[1]); if (!sec) return J(401, { error: "Please sign in again" }); em = "sec:" + sec.id; me = { see: true, check: true }; }
    else { const tok = a.replace(/^Bearer\s+/i, ""); em = tok ? await signedIn(tok).catch(() => null) : null; if (!em) return J(401, { error: "Please sign in again" }); me = await access(em, tok); }
    if (u.searchParams.has("ol")) {
      if (m === "GET" && u.searchParams.get("ol") !== "data") return J(200, { at: await olAt(db), n: ((await db.prepare("SELECT COUNT(*) n FROM qs_sec").first()) || {}).n || 0 });
      if (m === "GET") { const r = (await db.prepare("SELECT b FROM qs_ol ORDER BY part").all()).results; if (!r.length) bad("The One Liner is not here yet", 404); const s = atob(r.map((x) => x.b).join("")), o = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) o[i] = s.charCodeAt(i); return new Response(o, { headers: { "content-type": "application/octet-stream", "cache-control": "no-store" } }); }
      if (m === "PUT") { if (!me.boss) return J(403, { error: "Not allowed" }); const b = await read(14e6), s = String(b.b || ""), at = Math.floor(+b.at || 0); if (!(at > 1e12) || at > Date.now() + 864e5 || !s || s.length % 4 || !/^[A-Za-z0-9+/=]+$/.test(s)) bad("Not valid"); if (at <= (await olAt(db))) return J(200, { ok: true, same: 1 });
        const Q = [db.prepare("DELETE FROM qs_ol")]; for (let i = 0, n = 0; i < s.length; i += 800000, n++) Q.push(db.prepare("INSERT INTO qs_ol (part, at, b) VALUES (?1, ?2, ?3)").bind(n, at, s.slice(i, i + 800000))); await db.batch(Q); return J(200, { ok: true }); }
      return J(405, { error: "Not allowed" });
    }
    if (m !== "POST") return J(405, { error: "Not allowed" });
    const b = await read(400000), op = b.op, now = Date.now();
    if (sec) {
      if (op === "me") return J(200, { sec: { id: sec.id, u: sec.u, unit: sec.unit, bld: sec.bld, sec: sec.sec }, who: await people(db, sec.id, sec.code), ol: await olAt(db), now,
        ...(sec.code ? { any: (await db.prepare("SELECT w.day FROM qs_who w JOIN qs_sec s ON s.id = w.sid AND s.active = 1 WHERE w.code = ?1 AND w.off = 0").bind(sec.code).all()).results.filter((x) => inDay(x.day, Date.now())).length } : {}) });
      if (op === "mine") return sec.code ? J(200, { L: await mine(db, sec.code, b) }) : J(403, { error: "Not allowed" });
      if (op === "today") return J(200, { L: await today(db, sec, S(b.day, 10)) });
      if (op === "out") { await db.prepare("DELETE FROM qs_ses WHERE h = ?1").bind(sec.h).run(); return J(200, { ok: true }); }
      if (op === "sign") return await sign(db, b, em, me, sec); return J(403, { error: "Not allowed" });
    }
    if (op === "sign") return me.check || me.boss ? await sign(db, b, em, me, null) : J(403, { error: "Not allowed" });
    if (!me.boss) return J(403, { error: "Only the QC manager, management and the YQI owner can open this" });
    const secOf = async () => (await db.prepare("SELECT * FROM qs_sec WHERE id = ?1").bind(S(b.sid, 40)).first()) || bad("This section was not found", 404);
    if (op === "sec" || op === "pw") { if (em !== YQ_OWNER) return J(403, { error: "Only the YQI owner makes sections and passwords" });
      if (op === "sec" && !b.sid) { const unit = S(b.unit, 20), bld = S(b.bld, 30), k = S(b.sec, 2), un = S(b.u, 40).toLowerCase(), p = String(b.p || ""); if (!unit || !bld || /\|/.test(unit + bld) || !SECS[k]) bad("Choose the unit, the floor and the section"); if (!/^[a-z0-9][a-z0-9-]{2,39}$/.test(un)) bad("User name: small letters, numbers and - only"); if (p.length < 6) bad("Password: at least 6 letters or numbers");
        const x = await db.prepare("SELECT u, unit, bld, sec FROM qs_sec WHERE u = ?1 OR (unit = ?2 AND bld = ?3 AND sec = ?4)").bind(un, unit, bld, k).first(); if (x) bad(x.u === un ? "This user name is used already" : "This section is there already", 409);
        await db.prepare("INSERT INTO qs_sec (id, u, unit, bld, sec, active, pw, at, by) VALUES (?1, ?2, ?3, ?4, ?5, 1, ?6, ?7, ?8)").bind("s" + rnd(6), un, unit, bld, k, await mk(p), now, em).run(); }
      else { const s = await secOf(); if (op === "sec") { const on = b.active ? 1 : 0; await db.batch([db.prepare("UPDATE qs_sec SET active = ?1 WHERE id = ?2").bind(on, s.id), ...(on ? [] : [db.prepare("DELETE FROM qs_ses WHERE sid = ?1").bind(s.id)])]); }
        else { const p = String(b.p || ""); if (p.length < 6) bad("Password: at least 6 letters or numbers"); await db.batch([db.prepare("UPDATE qs_sec SET pw = ?1 WHERE id = ?2").bind(await mk(p), s.id), db.prepare("DELETE FROM qs_ses WHERE sid = ?1").bind(s.id)]); } } }
    else if (op === "add") { const s = await secOf(), c = code1(b.code), n = S(b.name, 60); if (n.length < 2) bad("Write the name"); const d = b.today ? pday(now) : "";
      await db.prepare("INSERT INTO qs_who (sid, code, day, name, at, off, by) VALUES (?1, ?2, ?3, ?4, ?5, 0, ?6) ON CONFLICT(sid, code, day) DO UPDATE SET name = excluded.name, off = 0, at = excluded.at, by = excluded.by").bind(s.id, c, d, n, now, em).run(); }
    else if (op === "rem") { await db.prepare("UPDATE qs_who SET off = ?1, by = ?2 WHERE sid = ?3 AND code = ?4 AND day = ?5 AND off = 0").bind(now, em, S(b.sid, 40), S(b.code, 13), S(b.day, 10)).run(); }
    else if (op === "dev") { const c = S(b.code, 13), q = await db.prepare("SELECT * FROM qs_ask WHERE code = ?1").bind(c).first(); if (!q) bad("This phone does not wait any more", 404);
      // the new phone takes the place of the old one: the old phone is signed out, and a code that had this phone before is free again
      await db.batch([...(b.ok ? [db.prepare("DELETE FROM qs_ses WHERE h IN (SELECT h FROM qs_per WHERE code = ?1 OR code IN (SELECT code FROM qs_dev WHERE d = ?2))").bind(c, q.d), db.prepare("DELETE FROM qs_dev WHERE code = ?1 OR d = ?2").bind(c, q.d), db.prepare("INSERT INTO qs_dev (code, d, at, by) VALUES (?1, ?2, ?3, ?4)").bind(c, q.d, now, em)] : []), db.prepare("DELETE FROM qs_ask WHERE code = ?1").bind(c)]); }
    else if (op === "floor") await floor(db, b, em);
    else if (op === "paste") await paste(db, b, em);
    else if (op === "perf") return J(200, await perf(db, b));
    else if (op === "ld") { const unit = S(b.unit, 20), bld = S(b.bld, 30), c = code1(b.code), n = S(b.name, 60); if (!unit || !bld || /\|/.test(unit + bld) || !["fm", "dm"].includes(b.role)) bad("Not valid"); if (n.length < 2) bad("Write the name");
      await db.prepare("INSERT INTO qs_ld (unit, bld, role, code, name, at, by) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7) ON CONFLICT(unit, bld, role, code) DO UPDATE SET name = excluded.name, at = excluded.at, by = excluded.by").bind(unit, bld, b.role, c, n, now, em).run(); }
    else if (op === "ldx") await db.prepare("DELETE FROM qs_ld WHERE unit = ?1 AND bld = ?2 AND role = ?3 AND code = ?4").bind(S(b.unit, 20), S(b.bld, 30), S(b.role, 2), S(b.code, 13)).run();
    else if (op === "psave") { const c = code1(b.code), n = S(b.name, 60), P = [...new Set((Array.isArray(b.post) ? b.post : []).filter((x) => POSTS[x]))], o = await db.prepare("SELECT im, pin FROM qs_sig WHERE code = ?1").bind(c).first(); if (n.length < 2) bad("Write the name"); if (!P.length) bad("Choose the post"); const im = b.im ? (png(b.im) ? b.im : bad("Please sign again")) : o ? o.im : bad("Please sign in the box"); if (b.pin ? !/^\d{4,8}$/.test(b.pin) : !o) bad("PIN: 4 to 8 numbers");
      if (o && !b.old) bad("A signature is saved for this code already. Open it in the list to change it.", 409);
      await db.prepare("INSERT INTO qs_sig (code, name, post, im, pin, at, by) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7) ON CONFLICT(code) DO UPDATE SET name = excluded.name, post = excluded.post, im = excluded.im, pin = excluded.pin, at = excluded.at, by = excluded.by").bind(c, n, P.join(","), im, b.pin ? await mk(b.pin) : o.pin, now, em).run(); await free(db, "pin:" + c); }
    else if (op === "pdel") await db.prepare("DELETE FROM qs_sig WHERE code = ?1").bind(S(b.code, 13)).run();
    else if (op !== "list") return J(400, { error: "Not valid" });
    return J(200, { ...(await list(db)), own: em === YQ_OWNER });
  } catch (e) { if (e instanceof SyntaxError) return J(400, { error: "Not valid" }); if (!(e && e.code)) console.log("qs", e && e.message); return J((e && e.code) || 503, { error: e && e.code ? e.message : "Server is busy, try again" }); }
}
