import { add as addAct } from "../../lib/act.js";
// YQI · QA inspection server (YQI's own copy).
// YQI · QA inspection server: only /qa/api/* runs here.
const J = (o, s = 200) => new Response(o && o.raw ? JSON.stringify({ ...o, raw: undefined }).replace('"@recs"', () => o.raw) : JSON.stringify(o), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
class E extends Error { constructor(m, s = 400) { super(m); this.s = s; } }
const KINDS = ["ins", "capa", "po", "org", "item", "acc", "rpt", "cfg", "lab", "sty", "mat"], DAY = 864e5, ITER = 50000;
const PK = { ins: "inspections", capa: "capa", po: "orders", org: "orgs", item: "items", acc: "acc", rpt: "analytics", lab: "items", sty: "items", mat: "items" };
const AREAS = ["product", "accessories", "barcode", "repacking", "dashboard", "items", "orders", "ta", "inspections", "assign", "monitor", "capa", "analytics", "orgs", "acc", "users", "config"];
const P = (d, x = {}) => Object.fromEntries(AREAS.map(k => [k, x[k] || d]));
const ROLES0 = { yqview: { name: "View only (YQI)", field: false, scope: "all", perms: P("view", { users: "none", config: "none", product: "none", accessories: "none", barcode: "none", repacking: "none", assign: "none" }) }, admin: { name: "Admin", field: false, scope: "all", perms: P("edit"), locked: true }, planner: { name: "Quality Management", field: false, scope: "all", perms: P("edit", { users: "none", config: "view" }) }, inspector: { name: "QA", field: true, scope: "own", perms: P("none", { product: "edit", accessories: "edit", repacking: "edit" }) }, production: { name: "Production", field: false, scope: "own", perms: P("none", { repacking: "edit", barcode: "edit" }) }, customer: { name: "Customer (view only)", field: false, scope: "own", perms: P("none") }, barcode: { name: "Barcode scanning only", field: false, scope: "own", perms: P("none", { barcode: "edit" }) }, prodinsp: { name: "Product inspector", field: true, scope: "own", perms: P("none", { product: "edit", repacking: "edit" }) }, accinsp: { name: "Accessories inspector", field: true, scope: "own", perms: P("none", { accessories: "edit", barcode: "edit" }) } };
const fillR = R => { for (const r of Object.values(R)) { const p = r.perms = { ...(r.perms || {}) }; for (const k of ["product", "accessories"]) if (p[k] == null) p[k] = r.field ? "edit" : (p.inspections || "none"); if (p.repacking == null) p.repacking = "edit"; } return R; };
// The first admin logs in with the password of the earlier version, once; after that this is never used again.
const OLD = "";
let READY = null;
function ready(db) {
  return READY || (READY = db.batch([
    "CREATE TABLE IF NOT EXISTS y1_users (id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, name TEXT NOT NULL, lname TEXT NOT NULL UNIQUE, role TEXT NOT NULL, active INTEGER NOT NULL, pending INTEGER NOT NULL, pw TEXT NOT NULL, info TEXT NOT NULL, created INTEGER)",
    "CREATE TABLE IF NOT EXISTS y1_sessions (h TEXT PRIMARY KEY, uid TEXT NOT NULL, exp INTEGER NOT NULL)",
    "CREATE TABLE IF NOT EXISTS y1_vsess (h TEXT PRIMARY KEY, uid TEXT NOT NULL, exp INTEGER NOT NULL, at INTEGER)",
    "CREATE TABLE IF NOT EXISTS y1_tries (k TEXT PRIMARY KEY, n INTEGER NOT NULL, until INTEGER NOT NULL)",
    "CREATE TABLE IF NOT EXISTS y1_kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)",
    "CREATE TABLE IF NOT EXISTS y1_dev (did TEXT NOT NULL, acct TEXT NOT NULL, kind TEXT, name TEXT, uid TEXT, sh TEXT, qh TEXT, ip TEXT, place TEXT, isp TEXT, ua TEXT, os TEXT, br TEXT, model TEXT, phone INTEGER, app TEXT, site TEXT, scr TEXT, tz TEXT, lang TEXT, label TEXT, plabel TEXT, at INTEGER, seen INTEGER, ips TEXT, st TEXT, stby TEXT, stat INTEGER, PRIMARY KEY(did, acct))",
    "CREATE INDEX IF NOT EXISTS y1_dev_sh ON y1_dev(sh)",
    "CREATE INDEX IF NOT EXISTS y1_dev_seen ON y1_dev(seen)",
    "CREATE TABLE IF NOT EXISTS y1_recs (kind TEXT NOT NULL, id TEXT NOT NULL, seq INTEGER NOT NULL, own TEXT, by_name TEXT, data TEXT NOT NULL, PRIMARY KEY(kind, id)) WITHOUT ROWID",
    "CREATE INDEX IF NOT EXISTS y1_recs_seq ON y1_recs(seq)",
    "CREATE TABLE IF NOT EXISTS y1_push (uid TEXT PRIMARY KEY, ep TEXT NOT NULL, at INTEGER)",
    "CREATE TABLE IF NOT EXISTS y1_photos (id TEXT PRIMARY KEY, uid TEXT, type TEXT, at INTEGER, data BLOB NOT NULL)",
    "CREATE TABLE IF NOT EXISTS y1_keys (id TEXT PRIMARY KEY, uid TEXT NOT NULL, pk TEXT NOT NULL, alg INTEGER NOT NULL, cnt INTEGER NOT NULL, at INTEGER)",
    "CREATE TABLE IF NOT EXISTS y1_apilog (at INTEGER, name TEXT, n INTEGER, bad INTEGER, pos TEXT, err TEXT)",
    "CREATE TABLE IF NOT EXISTS y1_hooklog (id TEXT PRIMARY KEY, hook TEXT, at INTEGER, ev TEXT, code INTEGER, tries INTEGER, err TEXT, body TEXT)",
    "CREATE TABLE IF NOT EXISTS yq_repack (id TEXT PRIMARY KEY, uid TEXT NOT NULL, by_name TEXT, created INTEGER, upd INTEGER, data TEXT NOT NULL)",
    "CREATE INDEX IF NOT EXISTS yq_repack_uid ON yq_repack(uid, created)",
    "CREATE INDEX IF NOT EXISTS yq_repack_created ON yq_repack(created)",
    "CREATE TABLE IF NOT EXISTS yq_repack_file (id TEXT PRIMARY KEY, uid TEXT NOT NULL, name TEXT, at INTEGER, data TEXT NOT NULL)"
  ].map(q => db.prepare(q))).catch(e => { READY = null; throw e; }));
}
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""), rnd = n => hex(crypto.getRandomValues(new Uint8Array(n))), enc = s => new TextEncoder().encode(s);
const sha = async s => hex(await crypto.subtle.digest("SHA-256", enc(s)));
async function kdf(pw, salt, it) { const k = await crypto.subtle.importKey("raw", enc(pw), "PBKDF2", false, ["deriveBits"]); return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc(salt), iterations: it }, k, 256)); }
async function mkpw(pw, min = 4) { pw = String(pw || ""); if (pw.length < min) throw new E("Password needs at least " + min + " characters"); if (pw.length > 200) throw new E("Password is too long"); const s = rnd(16); return ITER + "$" + s + "$" + await kdf(pw, s, ITER); }
async function okpw(pw, st) { const [it, s, h] = String(st).split("$"), g = await kdf(String(pw || ""), s || "x", +it || ITER); if (!h || g.length !== h.length) return false; let d = 0; for (let i = 0; i < g.length; i++) d |= g.charCodeAt(i) ^ h.charCodeAt(i); return d === 0; }
const T = (v, n = 120) => String(v == null ? "" : v).trim().slice(0, n), uname = v => T(v, 60).toLowerCase(), lname = v => T(v).toLowerCase().replace(/\s+/g, " ");
const pub0 = u => ({ id: u.id, username: u.username, name: u.name, role: u.role, active: !!u.active, pending: !!u.pending, empid: "", unit: "", resetReq: 0, resetNote: "", email: "", mobile: "", ...JSON.parse(u.info), created: u.created || 0 });
const BR = v => [...new Set((Array.isArray(v) ? v : String(v || "").split(/[,\n]/)).map(x => T(x, 80)).filter(Boolean))].slice(0, 30);
const pub = u => { const o = pub0(u); o.phone = !!o.dev; o.blocked = !!o.blocked; delete o.dev; if (isOwnerU(u)) o.own = true; else delete o.own; return o; };
const NOROLE = { name: "", field: true, scope: "own", perms: P("none") };
const getRoles = async db => { const r = await db.prepare("SELECT v FROM y1_kv WHERE k='roles'").first(); return fillR({ ...ROLES0, ...(r ? JSON.parse(r.v) : {}), admin: ROLES0.admin, production: ROLES0.production, customer: ROLES0.customer }); };
async function slow(db, k, max, ms) { // counts tries; throws when there are too many
  const now = Date.now(), r = await db.prepare("INSERT INTO y1_tries(k,n,until) VALUES(?1,1,?2) ON CONFLICT(k) DO UPDATE SET n=CASE WHEN until<?3 THEN 1 ELSE n+1 END, until=CASE WHEN until<?3 THEN ?2 ELSE until END RETURNING n").bind(k, now + ms, now).first();
  if (r.n > max) throw new E("Too many tries. Wait a few minutes and try again.", 429);
}
// 28 Dec 2026: a floor or accessories user name stays signed in on its computer until someone signs it out (no end date); others 60 days, renewed while used
// (only sign-ins made by the new YQI screens, which send their device id: the live screens keep 60 days until this is released)
const FLOORU = u => /@floors\.yqi$/.test(String(u && u.username || "")), SESSD = (u, lg) => (lg && FLOORU(u) ? 3650 : 60) * DAY;
async function session(db, u, mob, lg) { const t = (mob ? "m" : "p") + rnd(32), now = Date.now(); await db.batch([db.prepare("DELETE FROM y1_sessions WHERE exp<?").bind(now), db.prepare("INSERT INTO y1_sessions(h,uid,exp) VALUES(?,?,?)").bind(await sha(t), u.id, now + SESSD(u, lg))]); return { token: t, me: pub(u) }; }
async function auth(db, t) {
  if (!t || t.length > 200) return null; const h = await sha(t); let u = await db.prepare("SELECT u.*, s.exp AS s_exp FROM y1_sessions s JOIN y1_users u ON u.id=s.uid WHERE s.h=? AND s.exp>? AND u.active=1 AND u.pending=0").bind(h, Date.now()).first(), ro = false;
  // 25 Dec 2026: the YQI owner looking at YQI as this person (view only). Kept apart from y1_sessions, so a floor's 2-computer count and the person's own sign-ins are not touched
  if (!u) { u = await db.prepare("SELECT u.*, s.exp AS s_exp FROM y1_vsess s JOIN y1_users u ON u.id=s.uid WHERE s.h=? AND s.exp>? AND u.active=1 AND u.pending=0").bind(h, Date.now()).first().catch(() => null); if (!u) return null; ro = true; u.s_exp = Date.now() + 60 * DAY; }
  if (u.s_exp - Date.now() < 30 * DAY) { try { await db.prepare("UPDATE y1_sessions SET exp=MAX(exp,?) WHERE h=?").bind(Date.now() + 60 * DAY, h).run(); } catch (e) { } } delete u.s_exp;
  const mob = t[0] === "m", roles = await getRoles(db), role = mob ? NOROLE : roles[u.role] || { perms: {}, scope: "own" }; // a phone can only do its own inspections, whatever the role
  const names = await namesOf(db, u, roles);
  return { h, u, mob, ro, me: pub(u), names, roles, role, can: (a, l) => !mob && (u.role === "admin" || role.perms[a] === "edit" || (l !== "edit" && role.perms[a] === "view")) };
}
// 22 Dec 2026: an inspection can be given to the name that YQI shows for a person (saved at sign-in as info.yqn), which can differ from
// the QA account's own name (for example "Hamza Khan" next to "Hamza Khan · yqi.ytm7"). That name counts as theirs too: always for the
// owner and managers; for others only when no other active account that someone can sign in to (YQI e-mail) has that name.
async function namesOf(db, u, roles) { const N = [u.name]; let i = {}; try { i = JSON.parse(u.info || "{}"); } catch (e) {} let y = T(i.yqn || "").replace(/\s+/g, " ");
  // a sign-in made before the YQI name was saved: the name given at sign-up was "<YQI name> · <e-mail start>", so the YQI name is the part before " · "
  if (!y) { const mm = /^(.+) · ([^·]+)$/.exec(u.name || ""), es = String(i.yqi || i.email || u.username || "").split("@")[0]; if (mm && es && T(mm[2]) === T(es)) y = T(mm[1]); }
  if (!y || lname(y) === u.lname) return N; const r = (roles || {})[u.role] || {}, pm = r.perms || {}, office = u.role === "admin" || pm.assign === "edit" || pm.inspections === "edit";
  if (!office) { const L = (await db.prepare("SELECT username,info FROM y1_users WHERE lname=? AND id<>? AND active=1").bind(lname(y), u.id).all()).results || []; if (L.some(x => { let f = {}; try { f = JSON.parse(x.info || "{}"); } catch (e) {} return !!(f.yqi || /@/.test(x.username || "") || f.email); })) return N; }
  const n0 = (await db.prepare("SELECT name FROM y1_users WHERE lname=? AND active=1 LIMIT 1").bind(lname(y)).first()); N.push(n0 ? n0.name : y); return N; }
const addUser = (db, u) => db.prepare("INSERT INTO y1_users(id,username,name,lname,role,active,pending,pw,info,created) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(u.id, u.username, u.name, lname(u.name), u.role, u.active, u.pending, u.pw, u.info, Date.now()).run();
async function newUser(db, b, o) {
  const username = uname(b.username), name = T(b.name).replace(/\s+/g, " "); if (!name || !username) throw new E("Full name and email are needed"); if (!/^[^\s@<>"'&]+@[^\s@<>"'&]+\.[^\s@<>"'&]+$/.test(username)) throw new E("Write a correct email");
  const x = await db.prepare("SELECT username FROM y1_users WHERE username=? OR lname=?").bind(username, lname(name)).first(); if (x) throw new E(x.username === username ? "This email already has an account" : "This name is already used. Add a father name or employee ID to it.", 409);
  const info = {}; for (const k of ["empid", "unit", "email", "mobile"]) info[k] = T(b[k]); info.email = username; if (o.role === "customer") info.brands = BR(b.brands);
  const u = { id: "u" + rnd(8), username, name, role: o.role, active: o.pending ? 0 : 1, pending: o.pending ? 1 : 0, pw: await mkpw(b.password, o.min), info: JSON.stringify(info) }; await addUser(db, u); return u;
}
async function login(db, b, ip) {
  const un = uname(b.username), key = "in:" + un + "|" + ip; await slow(db, key, 10, 6e5);
  let u = await db.prepare("SELECT * FROM y1_users WHERE username=?").bind(un).first();
  if (!u && un.includes("@")) { const a = (await db.prepare("SELECT * FROM y1_users WHERE lower(json_extract(info,'$.email'))=? LIMIT 2").bind(un).all()).results; if (a.length === 1) u = a[0]; }
  if (!u && !(await db.prepare("SELECT 1 k FROM y1_users WHERE role='admin' LIMIT 1").first())) {
    const r = null && await fetch(OLD, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: un, password: String(b.password || "") }) }).catch(() => null), j = r && r.ok ? await r.json() : null;
    if (j && j.me && j.me.role === "admin" && j.me.active !== false && !j.me.pending && uname(j.me.username) === un) { u = { id: "u" + rnd(8), username: un, name: T(j.me.name), role: "admin", active: 1, pending: 0, pw: await mkpw(b.password, 1), info: JSON.stringify({ empid: T(j.me.empid), unit: T(j.me.unit), email: T(j.me.email), mobile: T(j.me.mobile) }) }; await addUser(db, u); }
  } else if (!(await okpw(b.password, u ? u.pw : ITER + "$x$" + "0".repeat(64)))) u = null;
  if (!u) throw new E("Wrong email or password", 403);
  if (u.pending) throw new E("Your account is waiting for admin approval", 403); if (!u.active) throw new E("This account is disabled", 403);
  await db.prepare("DELETE FROM y1_tries WHERE k=?").bind(key).run();
  return enter(db, u, b);
}
async function enter(db, u, b) {
  // one account = one phone. Another phone blocks the account until an admin unblocks it (an admin is only refused, so he can never lock himself out).
  const info = JSON.parse(u.info), save = () => db.prepare("UPDATE y1_users SET info=? WHERE id=?").bind(JSON.stringify(info), u.id), mob = !!b.mob && u.role !== "customer", dev = T(b.dev, 64);
  if (info.blocked) throw new E("Account blocked: it was used on another phone. Ask your admin to unblock it.", 403);
  if (mob) {
    if (!/^[0-9a-f]{32}$/.test(dev)) throw new E("Refresh the page and try again");
    if (!info.dev) { const h = await sha(dev), r = await db.prepare("UPDATE y1_users SET info=json_set(info,'$.dev',?1) WHERE id=?2 AND json_extract(info,'$.dev') IS NULL RETURNING id").bind(h, u.id).first(); if (!r) throw new E("Try again"); }
    else if (info.dev !== await sha(dev)) {
      if (u.role === "admin") throw new E("Admin: another phone is already linked. On PC open Users and press New phone.", 403);
      info.blocked = Date.now(); await db.batch([save(), db.prepare("DELETE FROM y1_sessions WHERE uid=?").bind(u.id), db.prepare("DELETE FROM y1_push WHERE uid=?").bind(u.id)]); throw new E("This ID is already used on another phone. The account is now blocked. Ask your admin to unblock it.", 403);
    }
  }
  const did = await devLogin(db, u, b); // 28 Dec 2026: blocked accounts and devices; the same browser's own old sign-in is let go
  // a floor user (production) may be signed in on 2 computers at most; a third waits until one of them signs out (21 Dec 2026). Computers the owner signed out do not count (28 Dec 2026)
  if (u.role === "production" && !mob) { const H = await devHolders(db, u); if (H.length >= 2) { const ago = t => { const m = Math.round((Date.now() - t) / 60e3); return m < 2 ? "in use now" : m < 60 ? "used " + m + " min ago" : m < 1440 ? "used " + Math.round(m / 60) + " h ago" : "used " + Math.round(m / 1440) + " days ago"; };
    const K = H.filter(x => x.seen), nm = K.slice(0, 2).map(x => (x.label || x.plabel || [x.os, x.br].filter(Boolean).join(" · ") || "a computer") + " (" + ago(x.seen) + ")"), un = H.length - K.length; if (un) nm.push(un === 1 ? "a computer signed in before 28 Dec (no details)" : un + " computers signed in before 28 Dec (no details)");
    throw new E(did ? "This floor is already signed in on 2 computers: " + nm.join(" and ") + ". Sign out on one of them, or ask the YQI owner to sign one out (People › Signed-in devices)." : "This floor is already signed in on 2 computers. Sign out on one of them first.", 403); } }
  return session(db, u, mob, !!did);
}
// ---- fingerprint / face login (WebAuthn): the phone keeps the private key, the server only checks its signature ----
const unb = t => Uint8Array.from(atob(String(t || "").replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)), same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]), dig = async b => new Uint8Array(await crypto.subtle.digest("SHA-256", b));
async function bioNew(db, ip) { await slow(db, "bn:" + ip, 300, 6e5); const c = b64(crypto.getRandomValues(new Uint8Array(32))), now = Date.now(); await db.batch([db.prepare("DELETE FROM y1_tries WHERE k LIKE 'ch:%' AND until<?").bind(now), db.prepare("INSERT INTO y1_tries(k,n,until) VALUES(?,0,?)").bind("ch:" + c, now + 3e5)]); return { ch: c }; }
async function bioCheck(db, b, type, org) { // the answer must be fresh, from this site, and the phone must have checked the person
  let c, ad; try { c = JSON.parse(new TextDecoder().decode(unb(b.cd))); ad = unb(b.ad); } catch { throw new E("Not valid"); }
  if (c.type !== type || c.origin !== org.origin || !c.challenge || !(await db.prepare("DELETE FROM y1_tries WHERE k=? AND until>? RETURNING k").bind("ch:" + String(c.challenge), Date.now()).first())) throw new E("Try again", 403);
  if (ad.length < 37 || !same(ad.slice(0, 32), await dig(enc(org.hostname))) || (ad[32] & 5) !== 5) throw new E("The phone did not confirm it is you", 403); return ad;
}
const bioKey = (pk, alg) => crypto.subtle.importKey("spki", unb(pk), alg === -7 ? { name: "ECDSA", namedCurve: "P-256" } : { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
async function bioAdd(db, S, b, org) {
  const ad = await bioCheck(db, b, "webauthn.create", org), id = T(b.id, 700), pk = T(b.pk, 1500), alg = +b.alg; if (![-7, -257].includes(alg) || !/^[\w-]{16,700}$/.test(id)) throw new E("This phone's lock cannot be used here");
  const n = (ad[53] << 8) | ad[54]; if (!(ad[32] & 64) || !same(ad.slice(55, 55 + n), unb(id))) throw new E("Not valid"); try { await bioKey(pk, alg); } catch { throw new E("Not valid"); }
  if (await db.prepare("SELECT 1 k FROM y1_keys WHERE id=?").bind(id).first()) throw new E("Try again", 409);
  await db.batch([db.prepare("INSERT INTO y1_keys(id,uid,pk,alg,cnt,at) VALUES(?,?,?,?,0,?)").bind(id, S.u.id, pk, alg, Date.now()), db.prepare("DELETE FROM y1_keys WHERE uid=?1 AND id NOT IN (SELECT id FROM y1_keys WHERE uid=?1 ORDER BY at DESC, rowid DESC LIMIT 4)").bind(S.u.id)]); return { ok: true };
}
function rawSig(d) { const o = new Uint8Array(64); let p = d[1] & 128 ? 3 : 2; for (const e of [32, 64]) { if (d[p] !== 2) throw 0; let l = d[p + 1], q = p + 2; p = q + l; while (l > 32) { q++; l--; } o.set(d.slice(q, q + l), e - l); } return o; }
async function bioLogin(db, b, org, ip) {
  await slow(db, "bl:" + ip, 120, 6e5); const ad = await bioCheck(db, b, "webauthn.get", org), k = await db.prepare("SELECT * FROM y1_keys WHERE id=?").bind(T(b.id, 700)).first(); if (!k) throw new E("Log in with your password, then turn on fingerprint again in Profile.", 404);
  const h = await dig(unb(b.cd)), m = new Uint8Array(ad.length + 32); m.set(ad); m.set(h, ad.length); let ok = false;
  try { const g = unb(b.sig); ok = await crypto.subtle.verify(k.alg === -7 ? { name: "ECDSA", hash: "SHA-256" } : "RSASSA-PKCS1-v1_5", await bioKey(k.pk, k.alg), k.alg === -7 ? rawSig(g) : g, m); } catch { }
  const c = new DataView(ad.buffer, ad.byteOffset).getUint32(33); if (!ok || (c && c <= k.cnt)) throw new E("Fingerprint not accepted. Use your password.", 403);
  const u = await db.prepare("SELECT * FROM y1_users WHERE id=?").bind(k.uid).first(); if (!u || u.pending || !u.active) throw new E("This account is disabled", 403); if (c) await db.prepare("UPDATE y1_keys SET cnt=? WHERE id=?").bind(c, k.id).run(); return enter(db, u, b);
}
// ---- records ----
const readable = S => S.u.role === "customer" ? ["cfg", "ins", "po"] : KINDS.filter(k => k === "cfg" || (k === "ins" ? ["inspections", "assign", "monitor", "dashboard", "analytics", "capa"].some(a => S.can(a)) : k === "po" ? ["orders", "ta", "inspections", "assign", "dashboard"].some(a => S.can(a)) : k === "capa" ? ["capa", "dashboard", "analytics", "inspections"].some(a => S.can(a)) : k === "org" || k === "item" || k === "acc" ? ["inspections", "assign", "dashboard", "analytics", "orders", "monitor", PK[k]].some(a => S.can(a)) : S.can(PK[k])));
async function recs(db, S, since) {
  const all = !S.mob && (S.role.scope === "all" || S.u.role === "admin"), ks = readable(S), out = Object.fromEntries(KINDS.map(k => [k, []])), top = ((await db.prepare("SELECT MAX(seq) m FROM y1_recs").first()) || {}).m || 0;
  let rows = [];
  if (top > since) {
    const cb = S.u.role === "customer" ? JSON.stringify((JSON.parse(S.u.info).brands || []).map(x => x.toLowerCase())) : null;
    const q = cb ? db.prepare("SELECT kind,data FROM y1_recs WHERE seq>?1 AND seq<=?2 AND (kind='cfg' OR (kind IN ('ins','po') AND (lower(trim(json_extract(data,'$.client'))) IN (SELECT value FROM json_each(?3)) OR lower(trim(json_extract(data,'$.recv'))) IN (SELECT value FROM json_each(?3)) OR lower(trim(json_extract(data,'$.provider'))) IN (SELECT value FROM json_each(?3))) AND json_extract(data,'$.deleted') IS NOT 1)) ORDER BY seq DESC").bind(since, top, cb)
      : all ? db.prepare("SELECT kind,data FROM y1_recs WHERE seq>?1 AND seq<=?2 AND kind IN (" + ks.map(k => "'" + k + "'").join() + ") ORDER BY seq DESC").bind(since, top)
      : db.prepare("SELECT kind,data FROM y1_recs WHERE seq>?1 AND seq<=?2 AND (kind='cfg' OR (kind='ins' AND json_extract(data,'$.offer.uid')=?4) OR (kind IN ('ins','acc') AND own IN (SELECT value FROM json_each(?3))) OR (kind='ins' AND json_extract(data,'$.prevIns') IN (SELECT value FROM json_each(?3))) OR (kind='po' AND id IN (SELECT json_extract(data,'$.po') FROM y1_recs WHERE kind='ins' AND own IN (SELECT value FROM json_each(?3))))) ORDER BY seq DESC").bind(since, top, JSON.stringify(S.names || [S.me.name]), S.u.id);
    rows = (await q.all()).results;
  }
  for (const r of rows) out[r.kind].push(r.kind === "ins" && S.u.role !== "admin" && /"fix"|"team"|"shadow"|"probs"|"asg"|"reopen"|alarm stopped by/.test(r.data) ? JSON.stringify(await scrubIns(JSON.parse(r.data), S, false)) : r.data); return { recs: "@recs", raw: "{" + KINDS.map(k => JSON.stringify(k) + ":[" + out[k].join() + "]").join() + "}", cursor: top, roles: S.roles, now: Date.now() };
}
// owner only (22 Dec 2026): a deleted inspection is removed for good. The row keeps only a small "purged" mark, so every
// phone and PC drops it and an old copy on a device can never bring it back; its photos go too (when no other record uses them).
const isOwnerU = u => { if (!u || u.role !== "admin") return false; let i = {}; try { i = JSON.parse(u.info || "{}"); } catch (e) {} return [u.username, i.yqi, i.email].some(v => String(v || "").toLowerCase() === YQ_OWNER); };
async function purgeIns(db, S, id) {
  if (!isOwnerU(S.u)) throw new E("Only the owner can delete an inspection for good", 403);
  const o = await db.prepare("SELECT data FROM y1_recs WHERE kind='ins' AND id=?").bind(id).first(); if (!o) throw new E("Inspection not found", 404);
  const d = JSON.parse(o.data); if (d.purged) return { ok: true, already: true }; if (!d.deleted) throw new E("Delete it first; only a deleted inspection can be removed for good", 400);
  const ids = [...new Set((o.data.match(/"[A-Za-z0-9_-]{8,48}"/g) || []).map(x => x.slice(1, -1)))].slice(0, 400), ph = [];
  for (let k = 0; k < ids.length; k += 90) { const c = ids.slice(k, k + 90); const r = await db.prepare("SELECT id FROM y1_photos WHERE id IN (" + c.map(() => "?").join() + ")").bind(...c).all(); ph.push(...r.results.map(x => x.id)); }
  const mine = []; for (const f of ph) { const z = await db.prepare("SELECT 1 k FROM y1_recs WHERE NOT (kind='ins' AND id=?1) AND instr(data, ?2) > 0 LIMIT 1").bind(id, '"' + f + '"').first(); if (!z) mine.push(f); }
  const t = { id, type: d.type || "", po: "", client: "", fac: "", items: [], date: d.date || "", status: d.status === "Draft" ? "Draft" : "Canceled", deleted: true, purged: true, del: { by: S.me.name, at: Date.now(), why: "Deleted for good" }, data: { ans: {}, defs: { pack: [], work: [] }, meas: {}, scans: [], photos: {}, pics: {}, notes: {}, sign: {}, remarks: "", lv: {} }, log: [], upd: Date.now() };
  await db.batch([db.prepare("UPDATE y1_recs SET seq=(SELECT COALESCE(MAX(seq),0)+1 FROM y1_recs), own='', by_name=?2, data=?3 WHERE kind='ins' AND id=?1").bind(id, S.me.name, JSON.stringify(t)), ...mine.map(f => db.prepare("DELETE FROM y1_photos WHERE id=?").bind(f))]);
  return { ok: true, photos: mine.length, rec: t };
}
async function saveRec(db, S, kind, id, d) {
  if (!KINDS.includes(kind) || !id || id.length > 200 || !d || typeof d !== "object" || Array.isArray(d)) throw new E("Not valid"); if (String(kind === "po" ? d.po : d.id) !== id) throw new E("Not valid");
  const office = kind === "ins" ? S.can("inspections", "edit") || S.can("assign", "edit") : kind === "po" ? S.can("orders", "edit") || S.can("ta", "edit") : kind === "cfg" ? S.can("config", "edit") : kind === "rpt" ? S.can("analytics") : S.can(PK[kind], "edit");
  const isMe = n => !!n && (S.names || [S.me.name]).includes(n);
  if (!office && !(kind === "ins" && (S.mob || ["BC", "AC"].includes(d.type) || isMe(d.inspector)))) throw new E(kind === "ins" ? "Inspections are done on the phone only" : "Your role cannot change this", 403);
  let call = "", ev = "";
  if (kind === "ins") {
    const o = await db.prepare("SELECT own,data FROM y1_recs WHERE kind='ins' AND id=?").bind(id).first(), old = o ? JSON.parse(o.data) : null, NID = v => String(v || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase(), tm = old && old.bc && old.bc.team || {}, reo = !!(old && old.status === "Completed" && old.type === "BC" && d.type === "BC" && d.status === "In progress" && d.reopen && NID(d.reopen.qc) && NID(d.reopen.qc) === NID(tm.qc && tm.qc.id) && NID(d.reopen.op) === NID(tm.op && tm.op.id)), st = reo ? "In progress" : old && old.status; delete d.reopen; if (reo) { o.own = S.me.name; d.inspector = S.me.name; d.bc = old.bc; }
    // 22 Dec 2026: whoever an inspection is given to may do it, whatever their role (a sign-in that is not a phone one included)
    const giv = !S.mob && !office && !["BC", "AC"].includes(d.type) && !!o && isMe(o.own) && isMe(d.inspector), ph = S.mob || giv;
    if (!S.mob && !office && !["BC", "AC"].includes(d.type) && !giv) throw new E("This inspection is not assigned to you", 403);
    if (old && old.purged) return { ok: true, seq: ((await db.prepare("SELECT MAX(seq) m FROM y1_recs").first()) || {}).m || 0, now: Date.now(), purged: true };
    if ((["BC", "AC"].includes(d.type) || (old && ["BC", "AC"].includes(old.type))) && d.deleted && !(old && old.deleted) && S.u.role !== "admin") throw new E("Only the admin can delete a barcode report", 403);
    if (st !== d.status || (d.inspector && d.status === "Assigned" && old && old.inspector !== d.inspector)) ev = evOf(d.status);
    if (old && old.inspector && d.inspector && old.inspector !== d.inspector) d.prevIns = old.inspector; else if (old && old.prevIns && !d.prevIns) d.prevIns = old.prevIns; if (old && old.rel) d.rel = old.rel; else delete d.rel; if (old && old.bc && old.bc.team && d.bc) d.bc.team = old.bc.team; if (old && old.reopen && !d.reopen) d.reopen = old.reopen; if (d.bc && d.bc.team) { const tm = d.bc.team = { ...d.bc.team }; for (const k of ["qc", "op"]) { const m = tm[k]; if (m && m.id && !String(m.ih || "").startsWith("p1:")) tm[k] = { ...m, ih: await ihH(NIDs(m.id), d.id) }; } } { const op = old && old.data && old.data.cs && old.data.cs.probs, np = d.data && d.data.cs && d.data.cs.probs; if (Array.isArray(op) && Array.isArray(np)) np.forEach((p, k) => { const q = op[k]; if (p && p.by && !p.by.id && q && q.by && q.by.id && q.t === p.t) p.by = { ...p.by, id: q.by.id }; }); } if (old && old.fix) { d.fix = old.fix; d.data = old.data; d.result = old.result; d.status = "Completed"; } else delete d.fix; /* 30 Dec 2026: a report the owner corrected: an older copy on a phone or PC never puts the mistake back */ for (const f of ["cmts", "shadow", "from", "rfri"]) { if (old && old[f] !== undefined) d[f] = old[f]; else if (f !== "from") delete d[f]; } { const asgNow = d.inspector && ["Assigned", "Released"].includes(d.status) && (!old || old.inspector !== d.inspector || !["Assigned", "Released"].includes(st)); if (asgNow) d.asg = { by: S.me.name, at: Date.now() }; else if (old && old.asg) d.asg = old.asg; else delete d.asg; } S._rfri = ["FRI", "PFRI"].includes(d.type) && d.status === "Completed" && d.result === "Fail" && !d.deleted && st !== "Completed" && !(old && old.rfri); // only /rel can change the release note
    if (old && old.qr) d.qr = old.qr; else delete d.qr; // the report QR is made only here
    if (ph && old && old.deleted && old.del) { d.deleted = true; d.del = old.del; } // deleted in the office: an old copy on a phone does not bring it back
    else if (d.deleted && d.del && !(old && old.deleted) && (old && old.status === "Completed")) throw new E("A finished report cannot be deleted", 409);
    if (ph) {
      if (S.u.role === "production") throw new E("Production can only offer inspections", 403);
      if ((!o && !(["BC", "AC"].includes(d.type) && isMe(d.inspector))) || (o && !isMe(o.own)) || !isMe(d.inspector)) throw new E("This inspection is not assigned to you", 403);
      if (["Completed", "Canceled", "Rejected", "Waived"].includes(st) && d.status !== st) throw new E("This inspection is already closed", 409);
    } else {
      if (old && old.offer) { if (st === "Canceled" && d.status !== st) throw new E("Production took this offer back. Refresh the page.", 409); d.offer = { ...old.offer, why: T((d.offer || {}).why, 300) }; } else delete d.offer;
      if (!office && (!["BC", "AC"].includes(d.type) || d.inspector !== S.me.name || (o && o.own !== S.me.name))) throw new E("Your role cannot change this", 403); // accessories (barcode) inspections can be done on the PC by their own inspector
      const selfDo = office && !["BC", "AC"].includes(d.type) && isMe(d.inspector) && (!old || isMe(old.inspector)); // 22 Dec 2026: the owner or a manager may do an inspection given to themselves (on the phone app their sign-in is not a phone one)
      if (["In progress", "Completed"].includes(d.status) && st !== d.status && !["BC", "AC"].includes(d.type) && !selfDo) throw new E("Inspections are done on the phone only", 403);
      if (st === "Completed" && d.status !== st) throw new E("This report is already submitted. Refresh the page.", 409);
      if ((st === "In progress" && !["BC", "AC"].includes(d.type) && (!selfDo || ["New", "Assigned", "Released"].includes(d.status))) || st === "Completed") { d.data = old.data; if (old.type && d.type !== old.type) for (const f of ["type", "wf", "form", "det", "bq"]) { if (old[f] === undefined) delete d[f]; else d[f] = old[f]; } if (st === "In progress" && d.inspector === old.inspector && ["New", "Assigned", "Released"].includes(d.status)) d.status = st; } // the phone's answers always stay
      if (d.inspector && ["Assigned", "Released"].includes(d.status) && (!old || old.inspector !== d.inspector || !["Assigned", "Released"].includes(st))) call = d.inspector;
    }
  }
  if (kind === "cfg" && id === "main") { const o = await cfgMain(db); for (const k in o.listAt || {}) if ((d.listAt || {})[k] !== o.listAt[k]) { d.lists = { ...(d.lists || {}), [k]: (o.lists || {})[k] || [] }; d.listAt = { ...(d.listAt || {}), [k]: o.listAt[k] }; } if (o.pomAt && d.pomAt !== o.pomAt) { d.lists = { ...(d.lists || {}), poms: (o.lists || {}).poms || [] }; d.pomAt = o.pomAt; } } // a PC that has not seen the newest charts cannot remove them
  if (kind === "po") { const r = await db.prepare("SELECT json_extract(data,'$.pack') p FROM y1_recs WHERE kind='po' AND id=?").bind(id).first(); if (r && r.p) d.pack = JSON.parse(r.p); else delete d.pack; }
  if (kind === "ins" && d.status === "Completed" && !d.deleted && !d.qr) d.qr = { tok: rnd(16), at: Date.now() }; // every completed report gets its QR
  if (kind === "ins" && d.status === "Completed" && d.result === "Pass" && ["FRI", "RFRI", "PFRI"].includes(String(d.type || "").toUpperCase()) && !d.deleted && !d.rel) d.rel = await relNew(db, d.inspector || S.me.name, ""); // passed report: release note at once
  if (kind === "ins") await caseNoV2(db, d); // case number: the server gives it once; an existing one never changes
  const s = JSON.stringify(d); if (s.length > 15e5) throw new E("This record is too big", 413);
  const r = await db.prepare("INSERT INTO y1_recs(kind,id,seq,own,by_name,data) VALUES(?1,?2,(SELECT COALESCE(MAX(seq),0)+1 FROM y1_recs),?3,?4,?5) ON CONFLICT(kind,id) DO UPDATE SET seq=excluded.seq,own=excluded.own,by_name=excluded.by_name,data=excluded.data RETURNING seq").bind(kind, id, kind === "ins" ? d.inspector || "" : kind === "acc" ? d.insp || d.name || d.user || "" : null, S.me.name, s).first();
  if (kind === "ins" && S._rfri) { try { const nid = d.id + "-R", ex = await db.prepare("SELECT id FROM y1_recs WHERE kind='ins' AND id=?").bind(nid).first(); if (!ex) { const td = new Date(Date.now() + 5 * 36e5).toISOString().slice(0, 10), nr = { id: nid, type: "RFRI", po: d.po, ...(d.pos ? { pos: d.pos } : {}), client: d.client, fac: d.fac, addr: d.addr, cat: d.cat, style: d.style, items: (d.items || []).map(x => ({ ...x })), date: td, status: "New", inspector: "", recv: d.recv, line: d.line, office: d.office, exec: d.exec, creator: "System", from: d.id, src: "Auto RFRI", data: { ans: {}, defs: { pack: [], work: [] }, meas: {}, scans: [], photos: {}, pics: {}, notes: {}, sign: {}, remarks: "", lv: {}, ...(d.data && d.data.pom ? { pom: d.data.pom } : {}), ...(d.data && d.data.wash ? { wash: d.data.wash } : {}), ...(d.data && d.data.wash && d.data.wash.src !== "Unwash" && d.data.shr ? { shr: d.data.shr } : {}) }, log: [["Auto-created because " + (d.no || d.id) + " failed", td]], created: Date.now() }; await putRow(db, "ins", nid, nr, "System"); d.rfri = nid; await putRow(db, "ins", d.id, d, S.me.name); const lead = (d.asg && d.asg.by) || ""; if (lead) await ntfAdd(db, lead, { t: "RFRI ready to assign", b: (d.no || d.id) + " failed · " + d.client + " · PO " + d.po + " — RFRI " + nid + " is waiting for a QA", h: "#ins-" + nid }); } } catch (e) { console.log("rfri", e && e.message); } }
  if (call && S.later) S.later(notify(db, call)); if (S.later) { if (ev) S.later(hooks(db, "inspection." + ev, insEv(d))); if (kind === "capa") S.later(hooks(db, "capa.updated", { id: d.id, inspection: d.ins, status: d.status, due: d.due || null })); if (kind === "lab") S.later(hooks(db, "lab_test.updated", { id: d.id, test: d.test, po_number: d.po || null, result: d.result || null, status: d.status })); } return { ok: true, seq: r.seq, now: Date.now() };
}
// 31 Dec 2026 (Hamza): Senior Managers the owner chose (People, "Corrects reports") may correct too, but never a report of their own inspection
const canFix = u => { if (isOwnerU(u)) return true; if (!u || ["customer", "production", "barcode"].includes(u.role)) return false; try { return JSON.parse(u.info || "{}").fix === 1; } catch (e) { return false; } };
// 30 Dec 2026 (Hamza): only the owner corrects a mistake in a finished report. The new result and what was changed (old and new value) stay on the report.
async function fixRep(db, S, b) {
  if (S.ro || !canFix(S.u)) throw new E("You do not have the right to correct a finished report", 403);
  const o = await db.prepare("SELECT data FROM y1_recs WHERE kind='ins' AND id=?").bind(String(b.id || "")).first(); if (!o) throw new E("Report not found", 404);
  const d = JSON.parse(o.data), F = d.fix || [], why = T(b.why, 300), ob = x => x && typeof x === "object" && !Array.isArray(x), KS = { pics: x => ob(x) && Object.entries(x).length <= 80 && Object.entries(x).every(([k, v]) => /^(fx[ab]_)?[\w:.\/ -]{1,90}$/.test(k) && Array.isArray(v) && v.length <= 20 && v.every(z => typeof z === "string" && /^[\w-]{4,80}$/.test(z))), meas: ob, pom: ob, shr: ob, ans: ob, notes: ob, lv: ob, scans: Array.isArray, remarks: x => typeof x === "string", defs: x => ob(x) && Array.isArray(x.pack) && Array.isArray(x.work) };
  if (d.deleted || d.purged || d.status !== "Completed" || d.type === "BC") throw new E("Only a finished report can be corrected", 409);
  if (!isOwnerU(S.u) && (S.names || [S.me.name]).some(n => lname(n) === lname(d.inspector))) throw new E("You did this inspection yourself, so another person has to correct it", 403);
  if (+b.n !== F.length) throw new E("This report was changed meanwhile. Open it again.", 409);
  if (why.length < 3) throw new E("Write the reason"); if (!["Pass", "Fail"].includes(b.result)) throw new E("Not valid");
  const set = {}; for (const k in b.set || {}) { if (!KS[k] || !KS[k](b.set[k])) throw new E("Not valid"); set[k] = b.set[k]; }
  const ch = (Array.isArray(b.ch) ? b.ch : []).slice(0, 400).map(r => [0, 1, 2].map(k => T((r || [])[k], 200))); if (!ch.length || !Object.keys(set).length) throw new E("Nothing was changed");
  const was = d.result, now = Date.now(); if (set.pics) { const ids = [...new Set(Object.values(set.pics).flat())]; for (const z of ids) if (!(await db.prepare("SELECT 1 k FROM y1_photos WHERE id=?").bind(z).first())) throw new E("A photo did not arrive. Press Save again.", 409); const P = { ...(d.data.pics || {}) }; for (const k in P) if (/^fx[ab]_/.test(k) || set.pics[k]) set.pics[k] = [...new Set([...P[k], ...(set.pics[k] || [])])]; set.pics = { ...P, ...set.pics };
      if (Array.isArray(b.pdel) && b.pdel.length) { const del = new Set(b.pdel.slice(0, 40).filter(z => typeof z === "string" && /^[\w-]{4,80}$/.test(z))); for (const k in set.pics) if (Array.isArray(set.pics[k])) set.pics[k] = set.pics[k].filter(z => !del.has(z)); }   /* 31 Dec 2026: the owner can take a wrong photo off (the inspection's own, before or after correction); its file stays in y1_photos */ set.photos = { ...(d.data.photos || {}), ...Object.fromEntries(Object.entries(set.pics).map(([k, v]) => [k, v.length])) }; } /* 31 Dec 2026: photos before and after a correction; a photo goes only when the owner takes it off (pdel) */ d.data = { ...d.data, ...set }; d.result = b.result; d.fix = [...F, { by: S.me.name, at: now, why, was, res: b.result, ch }].slice(-30);
  d.acts = [...(d.acts || []), { by: S.me.name, t: now, what: "corrected the report" }]; const out = {};
  const fin = ["FRI", "RFRI", "PFRI"].includes(String(d.type || "").toUpperCase());
  if (d.result === "Pass" && fin && (!d.rel || d.rel.cancel)) d.rel = await relNew(db, S.me.name, d.rel && d.rel.cancel ? d.rel.no : "");
  if (d.result === "Fail" && d.rel && !d.rel.cancel) d.rel = { ...d.rel, cancel: { by: S.me.name, at: now, why: "The report was corrected: Fail" } };
  if (was === "Fail" && d.result === "Pass" && d.rfri) { const r = await db.prepare("SELECT data FROM y1_recs WHERE kind='ins' AND id=?").bind(d.rfri).first(), x = r && JSON.parse(r.data); if (x && !x.deleted && ["New", "Assigned", "Released"].includes(x.status)) { x.status = "Canceled"; x.acts = [...(x.acts || []), { by: S.me.name, t: now, what: "cancelled it: the first report was corrected to Pass" }]; await putRow(db, "ins", x.id, x, S.me.name); delete d.rfri; out.rfri = "off"; } }
  if (was !== d.result) { const L = (await db.prepare("SELECT id,data FROM y1_recs WHERE kind='capa' AND json_extract(data,'$.ins')=?").bind(d.id).all()).results; for (const r of L) { const c = JSON.parse(r.data), n = d.result === "Pass" && c.status === "Waiting for factory" ? "Canceled" : d.result === "Fail" && c.status === "Canceled" ? "Waiting for factory" : ""; if (n) { c.status = n; await putRow(db, "capa", r.id, c, S.me.name); } } }
  if (JSON.stringify(d).length > 15e5) throw new E("This record is too big", 413);
  await putRow(db, "ins", d.id, d, S.me.name);
  if (d.inspector && !(S.names || [S.me.name]).includes(d.inspector)) await ntfAdd(db, d.inspector, { t: "Your report was corrected", b: (d.no || d.id) + " · " + (was === d.result ? d.result : was + " → " + d.result) + " · " + why.slice(0, 120), h: "#report-" + d.id });
  return { ok: true, rec: await scrubIns(d, S, false), ...out };
}
// ---- production offers packed goods; it becomes a new inspection waiting for Quality Management ----
const putIns = async (db, S, d) => { await caseNoV2(db, d); return putIns0(db, S, d); };
const putIns0 = (db, S, d) => db.prepare("INSERT INTO y1_recs(kind,id,seq,own,by_name,data) VALUES('ins',?1,(SELECT COALESCE(MAX(seq),0)+1 FROM y1_recs),?2,?3,?4) ON CONFLICT(kind,id) DO UPDATE SET seq=excluded.seq,own=excluded.own,by_name=excluded.by_name,data=excluded.data").bind(d.id, d.inspector || "", S.me.name, JSON.stringify(d)).run();
const pkT = t => new Date(t + 5 * 36e5).toISOString().slice(5, 16).replace(/(\d\d)-(\d\d)T/, "$2/$1 ");
async function offer(db, S, b) {
  const d = b.data || {}, o = b.offer || {}, n = v => Math.min(1e8, Math.max(0, Math.round(+v || 0))); if (!/^INS-\d\d-[A-Z0-9]{4,30}$/.test(d.id) || !["PFRI", "FRI", "RFRI", "TPR"].includes(d.type) || !Array.isArray(d.items) || !d.data) throw new E("Not valid");
  for (const k of ["po", "client", "fac", "style", "office", "exec", "line", "no", "addr", "cat"]) d[k] = T(d[k], 160); if (!d.po || !d.client || !T(o.floor) || !n(o.qty) || !n(o.cartons) || !/^\d{4}-\d\d-\d\d$/.test(d.date)) throw new E("Fill floor, PO, customer, quantity, cartons and date"); if (S.u.role === "production") { const fl = T(JSON.parse(S.u.info || "{}").unit); if (fl && T(o.floor) !== fl) throw new E("You can offer inspections only for your own floor (" + fl + ")", 403); } if (JSON.stringify(d).length > 3e5) throw new E("Too big", 413);
  if (d.pos !== undefined) { if (!Array.isArray(d.pos) || d.pos.length < 2 || d.pos.length > 60) throw new E("Not valid"); d.pos = [...new Set(d.pos.map(x => T(x, 160)).filter(Boolean))]; if (d.items.some(x => !d.pos.includes(x.po))) throw new E("Not valid"); }
  for (const poNo of d.pos || [d.po]) { const own = d.pos ? d.items.filter(x => x.po === poNo) : d.items, oq = d.pos ? own.reduce((a, x) => a + n(x.avail), 0) : n(o.qty), r = await db.prepare("SELECT data FROM y1_recs WHERE kind='po' AND id=?").bind(poNo).first(), z = r && JSON.parse(r.data); if (z && z.cancel) throw new E("PO " + poNo + " is canceled", 409); const w = ["PFRI", "FRI"].includes(d.type) ? await packFree(db, z || {}) : packReady(z, packHrs(await cfgMain(db))); if (w && w.items) { const b = own.find(x => w.items[itKey(x)] != null && n(x.avail) > w.items[itKey(x)]); if (b) throw new E("Item " + b.id + ": only " + w.items[itKey(b)] + " pcs can be offered now.", 409); } if (w && oq > w.qty) throw new E((w.qty ? "Only " + w.qty + " pcs can be offered now." : w.used ? "Everything packed so far is already inspected or booked." : "This PO cannot be offered yet.") + (w.next ? " More at " + pkT(w.next) + " (" + w.hrs + " hours after packing)." : " Oracle shows " + w.total + " pcs packed."), 409); }
  if (await db.prepare("SELECT 1 k FROM y1_recs WHERE kind='ins' AND id=?").bind(d.id).first()) throw new E("Try again", 409);
  Object.assign(d, { status: "New", inspector: "", creator: S.me.name, created: Date.now(), offer: { uid: S.u.id, by: S.me.name, floor: T(o.floor), qty: n(o.qty), cartons: n(o.cartons), note: T(o.note, 200), at: Date.now() } }); delete d.result; delete d.done; await putIns(db, S, d); if (S.later) S.later(hooks(db, "inspection.offered", { ...insEv(d), floor: d.offer.floor, quantity: d.offer.qty, cartons: d.offer.cartons })); return { ok: true, data: d };
}
async function unoffer(db, S, id) { const r = await db.prepare("SELECT data FROM y1_recs WHERE kind='ins' AND id=?").bind(id).first(), d = r && JSON.parse(r.data); if (!d || !d.offer || d.offer.uid !== S.u.id) throw new E("Not found", 404); if (d.status !== "New") throw new E("Quality has already taken it", 409); d.status = "Canceled"; (d.log || (d.log = [])).push(["Taken back by production", new Date().toISOString().slice(0, 10)]); await putIns(db, S, d); return { ok: true, data: d }; }
// ---- own API: the company's Oracle / SAP program sends purchase orders here. Keys are made by the admin, only their sha256 is kept. ----
const kvGet = async (db, k, d) => { const r = await db.prepare("SELECT v FROM y1_kv WHERE k=?").bind(k).first(); return r ? JSON.parse(r.v) : d; }, kvPut = (db, k, v) => db.prepare("INSERT INTO y1_kv(k,v) VALUES(?1,?2) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(k, JSON.stringify(v));
// ---- case number (20 Dec 2026): TYPE-CUS-unit-building-floor-MMYY-customer count-floor count, e.g. FRI-JYS-7-B-2-1226-05-20.
// Both counts run per floor per month across all inspection types and start again each month; old case numbers stay as they were.
const cnFl = f => { f = String(f || "").toUpperCase(); const um = f.match(/YTM\s*-?\s*(\d+)/) || f.match(/UNIT\s*(\d+)/); const u = um ? um[1] : "X"; const b = (f.match(/[-\s]([A-G])\s*$/) || f.match(/\d([A-G])\b/) || [])[1] || "X"; const l = /GROUND|MULTI/.test(f) ? "0" : /FIRST/.test(f) ? "1" : /SECOND/.test(f) ? "2" : /THIRD/.test(f) ? "3" : /FOURTH/.test(f) ? "4" : /SAMPLE/.test(f) ? "S" : "X"; return u + "-" + b + "-" + l; };
const cnCode = (cfg, c) => { c = String(c || ""); return ((cfg && cfg.custCodes) || {})[c.toLowerCase().trim()] || c.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3) || "XXX"; };
async function cnNext(db, k, seed, binds) { // one atomic step per number, so two people booking at once never get the same count
  if (!(await db.prepare("SELECT 1 x FROM y1_kv WHERE k=?").bind(k).first())) { const c = await db.prepare(seed).bind(...binds).first(); await db.prepare("INSERT INTO y1_kv(k,v) VALUES(?1,?2) ON CONFLICT(k) DO NOTHING").bind(k, String(c ? c.n : 0)).run(); }
  const r = await db.prepare("UPDATE y1_kv SET v=CAST(CAST(v AS INTEGER)+1 AS TEXT) WHERE k=? RETURNING v").bind(k).first(); return +r.v; }
async function caseNoV2(db, d) {
  if (!d || !d.id) return;
  const o = await db.prepare("SELECT json_extract(data,'$.no') no, json_extract(data,'$.noV') v, json_extract(data,'$.type') t, json_extract(data,'$.status') s FROM y1_recs WHERE kind='ins' AND id=?").bind(d.id).first();
  if (o) { if (o.no) d.no = o.no; if (o.v && o.t && d.type && o.t !== d.type && ["New", "Assigned", "Released"].includes(o.s) && String(o.no || "").startsWith(o.t + "-")) d.no = String(d.type).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6) + String(o.no).slice(String(o.t).length); // 30 Dec 2026: type put right before the start: same number, new type in front
    if (o.v) d.noV = o.v; else delete d.noV; return; }
  const dt = /^\d{4}-\d\d/.test(String(d.date || "")) ? String(d.date) : new Date(Date.now() + 5 * 36e5).toISOString().slice(0, 10), ym = dt.slice(0, 7), fl = cnFl(d.fac);
  const cc = cnCode(await cfgMain(db), d.client), ty = String(d.type || "INS").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6) || "INS", p2 = n => String(n).padStart(2, "0");
  const seed = "SELECT COUNT(*) n FROM y1_recs WHERE kind='ins' AND substr(json_extract(data,'$.date'),1,7)=?1 AND COALESCE(json_extract(data,'$.fac'),'')=?2 AND COALESCE(json_extract(data,'$.deleted'),0)=0";
  const fn = await cnNext(db, "cno:f:" + ym + ":" + fl, seed, [ym, d.fac || ""]);
  const cn = await cnNext(db, "cno:c:" + ym + ":" + fl + ":" + cc, seed + " AND COALESCE(json_extract(data,'$.client'),'')=?3", [ym, d.fac || "", d.client || ""]);
  d.no = [ty, cc, fl, dt.slice(5, 7) + dt.slice(2, 4), p2(cn), p2(fn)].join("-"); d.noV = 2;
}
const low = o => { const r = {}; for (const [k, v] of Object.entries(o && typeof o === "object" ? o : {})) r[k.toLowerCase().replace(/[^a-z0-9]/g, "")] = v; return r; }; // PO_Number, poNumber and po_number are the same
function inPo(p) {
  const o = low(p), g = (...n) => { for (const k of n) if (o[k] != null && o[k] !== "") return T(o[k], 160); return ""; }, n = v => { const x = Math.round(Number(String(v == null ? 0 : v).replace(/,/g, ""))); return x > 0 && x < 1e9 ? x : 0; }, m = new Map();
  const day = (...k) => { const v = g(...k); if (!v) return ""; const x = /^(\d{4})-?(\d\d)-?(\d\d)/.exec(v); if (!x || +x[2] > 12 || +x[3] > 31) throw new E("Date must be YYYY-MM-DD: " + v.slice(0, 20)); return x[1] + "-" + x[2] + "-" + x[3]; };
  const add = (x, qty, cases, packing) => { const id = T(x.itemid || x.item || x.sku || x.id, 80), color = T(x.color || x.colour), size = T(x.size || x.linesize), k = id + "|" + color + "|" + size, z = m.get(k); if (!id) throw new E("An item has no item_id"); if (z) { z.qty += qty; z.cases += cases; } else { const w = { id, color, size, qty, cases: cases || 1, packing }, u = T(x.barcode || x.upc || x.ean || x.gtin, 40); if (u) w.upc = u; for (const [a, b] of [["dept", x.department], ["cls", x.class], ["cp", x.casepack ?? x.casepackquantity], ["style", x.styleid], ["styleName", x.stylename]]) if (b != null && b !== "") w[a] = T(b, 80); m.set(k, w); } };
  for (const r of Array.isArray(o.items) ? o.items : []) { const x = low(r); add(x, n(x.quantity ?? x.orderquantity ?? x.qty), n(x.cartons ?? x.cartonquantity ?? x.cases), T(x.packing || x.packingtype || x.packagingtype, 20).toUpperCase() || "SOLID"); }
  const st = Array.isArray(o.styles) ? o.styles : []; for (const s of st) { for (const r of s.solids || []) { const x = low(r), q = n(x.quantity), c = n(x.casepackquantity); add(x, q, n(x.cartonquantity) || (c ? Math.ceil(q / c) : 1), "SOLID"); } for (const a of s.assortments || []) for (const r of a.items || []) { const x = low(r); add(x, n(x.quantity) || n(x.configuration) * n(a.cartonQuantity), n(a.cartonQuantity) || 1, "ASSORTMENT"); } }
  const z = low(st[0]), w = v => T(v, 160), d = { po: g("ponumber", "po"), client: g("customer", "clientname", "client", "brand", "retailer", "clientid"), fac: g("factory", "factoryname", "factoryid"), cat: g("product", "productcategory", "productcategoryname") || w(z.productcategoryname) || g("productcategoryid") || w(z.productcategoryid), style: g("styleid", "style") || w(z.styleid), styleName: g("stylename") || w(z.stylename), ship: day("shipdate", "deliverydate", "shipbegindate"), provider: g("dataprovider", "provider"), inStore: day("instoredate"), shipEnd: day("shipenddate"), opo: g("oponumber"), ptype: g("potype"), supplier: g("supplier", "vendorname", "vendor", "vendorid", "supplierid"), line: g("productline", "productlinename", "productlineid"), addr: g("factoryaddress"), issue: day("issuedate", "poissuedate") };
  if (!d.po) throw new E("po_number is missing"); for (const k in d) if (!d[k]) delete d[k]; return { d, items: [...m.values()].slice(0, 400), cancel: /^cancel/i.test(g("status", "postatus")) };
}
// packed totals come from Oracle. Goods can be offered when they have been packed for cfg.packHrs hours (3 unless changed).
const packReady = (po, hrs) => { const L = (po && po.pack) || []; if (!L.length) return null; const t = Date.now() - hrs * 36e5, r = L.filter(x => x.at <= t).pop() || { qty: 0, cartons: 0 }, nx = L.find(x => x.at > t && x.qty > r.qty), z = L[L.length - 1]; return { qty: r.qty, cartons: r.cartons, total: z.qty, next: nx ? nx.at + hrs * 36e5 : 0, hrs }; };
const itKey = x => [x.id, x.color || "", x.size || ""].join("|");
// item packing from Oracle -> { "id|color|size": packed so far }, matched with the items of the order
function packItems(po, L) { if (!L || !L.length) return null; const out = {}, I = po.items || [], eq = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase(); let n = 0; for (const x of L) { const c = I.filter(i => x.id ? eq(i.id, x.id) : i.upc && i.upc === x.upc), m = c.length > 1 ? c.find(i => (!x.color || eq(i.color, x.color)) && (!x.size || eq(i.size, x.size))) || null : c[0]; if (!m) continue; const k = itKey(m); out[k] = (out[k] || 0) + x.q; n++; } return n ? out : null; }
// pieces already inspected or booked (a re-final uses the failed pieces again, so it is not counted)
async function poUsed(db, po) { const L = (await db.prepare("SELECT data FROM y1_recs WHERE kind='ins' AND (json_extract(data,'$.po')=?1 OR (json_type(data,'$.pos')='array' AND EXISTS (SELECT 1 FROM json_each(y1_recs.data,'$.pos') WHERE value=?1))) AND json_extract(data,'$.type') IN ('PFRI','FRI') AND json_extract(data,'$.status') NOT IN ('Draft','Canceled','Rejected','Aborted') AND json_extract(data,'$.deleted') IS NOT 1").bind(po).all()).results.map(r => JSON.parse(r.data)), it = {}; let qty = 0; for (const d of L) for (const x of d.items || []) { if (x.po && x.po !== po) continue; const a = +x.avail || 0, k = itKey(x); qty += a; it[k] = (it[k] || 0) + a; } return { qty, it }; }
// what can be offered now: packed for packHrs hours, less what is used; for each item when Oracle sends the items
// pieces already inspected or booked of these orders, for a floor that sees only its own offers
async function usedOf(db, pos) { const L = [...new Set((Array.isArray(pos) ? pos : []).map(x => T(x, 160)).filter(Boolean))].slice(0, 80); if (!L.length) return { rows: [] };
  const r = await db.prepare("SELECT COALESCE(json_extract(i.value,'$.po'),json_extract(y1_recs.data,'$.po')) po,json_extract(y1_recs.data,'$.fac') fac,json_extract(i.value,'$.id') id,json_extract(i.value,'$.color') color,json_extract(i.value,'$.size') size,SUM(COALESCE(json_extract(i.value,'$.avail'),0)) q FROM y1_recs,json_each(y1_recs.data,'$.items') i WHERE y1_recs.kind='ins' AND json_extract(y1_recs.data,'$.type') IN ('PFRI','FRI') AND json_extract(y1_recs.data,'$.status') NOT IN ('Draft','Canceled','Rejected','Aborted') AND json_extract(y1_recs.data,'$.deleted') IS NOT 1 AND COALESCE(json_extract(i.value,'$.po'),json_extract(y1_recs.data,'$.po')) IN (SELECT value FROM json_each(?1)) GROUP BY 1,2,3,4,5").bind(JSON.stringify(L)).all(); return { rows: r.results.map(x => [x.po, x.fac || "", itKey(x), +x.q || 0]) }; }
async function packFree(db, po) { const c = packHrs(await cfgMain(db)), w = packReady(po, c); if (!w) return null; const u = await poUsed(db, po.po), t = Date.now() - c * 36e5, r = (po.pack || []).filter(x => x.at <= t).pop(), items = (po.pack || []).some(x => x.i) ? Object.fromEntries((po.items || []).map(x => { const k = itKey(x), p = ((r && r.i) || {})[k] || 0; return [k, Math.max(0, p - (u.it[k] || 0))]; })) : null; return { ...w, packed: w.qty, used: u.qty, qty: Math.max(0, w.qty - u.qty), items }; }
const cfgMain = async db => { const r = await db.prepare("SELECT data FROM y1_recs WHERE kind='cfg' AND id='main'").first(); return r ? JSON.parse(r.data) : {}; }, packHrs = c => c.packHrs == null || c.packHrs === "" ? 3 : Math.min(72, Math.max(0, +c.packHrs || 0));
function inPack(p) {
  const o = low(p), num = v => { const x = Math.round(Number(String(v == null ? 0 : v).replace(/,/g, ""))); return x > 0 && x < 1e9 ? x : 0; }, L = Array.isArray(o.items) ? o.items.map(low) : [], sum = (...k) => L.reduce((a, x) => a + num(k.map(y => x[y]).find(v => v != null)), 0);
  const po = T(o.ponumber ?? o.po, 160), qty = num(o.packedquantity ?? o.quantity) || sum("packedquantity", "quantity"), cartons = num(o.packedcartons ?? o.cartons) || sum("packedcartons", "cartons"), now = Date.now(); if (!po) throw new E("po_number is missing"); if (!qty) throw new E("packed_quantity is missing");
  const items = L.slice(0, 600).map(x => ({ id: T(x.itemid ?? x.item ?? x.sku ?? x.id, 80), color: T(x.color ?? x.colour), size: T(x.size ?? x.linesize), upc: T(x.barcode ?? x.upc ?? x.ean ?? x.gtin, 40), q: num(x.packedquantity ?? x.quantity) })).filter(x => x.id || x.upc);
  let at = now; if (o.packedat) { const v = String(o.packedat); at = Date.parse(/^\d{4}-\d\d-\d\d[T ]\d\d:\d\d(:\d\d)?(\.\d+)?$/.test(v) ? v.replace(" ", "T") + "+05:00" : v); if (!at || !/\d:\d\d/.test(v)) throw new E("packed_at must be like 2026-12-07T15:30"); if (at > now + 3e5) throw new E("packed_at is in the future"); } return { po, qty, cartons, at: Math.min(at, now), items };
}
// ---- webhooks: YQI tells another program when something happens (Standard Webhooks signing) ----
const EVENTS = ["inspection.offered", "inspection.assigned", "inspection.started", "inspection.completed", "inspection.aborted", "inspection.canceled", "capa.updated", "lab_test.updated"];
const evOf = s => ({ New: "", Assigned: "assigned", "In progress": "started", Completed: "completed", Aborted: "aborted", Canceled: "canceled", Rejected: "canceled", Waived: "canceled" })[s] || "";
const insEv = d => ({ id: d.id, po_number: d.po, customer: d.client, factory: d.fac, type: d.type, date: d.date, status: d.status, result: d.result || null, inspector: d.inspector || null, reason: d.reason || null });
function hookUrl(v) { let u; try { u = new URL(String(v || "")); } catch { throw new E("Address is not correct"); } const h = u.hostname.toLowerCase(); if (u.protocol !== "https:" || u.username || (u.port && u.port !== "443") || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(h) || /(^|\.)(localhost|local|internal|lan|home|test)$/.test(h) || h.endsWith("yqi-app.pages.dev")) throw new E("Use a public https:// address"); return u.href.slice(0, 500); }
async function sendHook(db, k, id, ev, body, tries = 0) {
  let code = 0, err = ""; const key = await crypto.subtle.importKey("raw", Uint8Array.from(atob(k.secret.slice(6)), c => c.charCodeAt(0)), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  for (let t = 0; t < 2 && !(code >= 200 && code < 300); t++) { if (t) await new Promise(r => setTimeout(r, 3000)); tries++; code = 0; err = ""; const ts = String(Math.floor(Date.now() / 1000)), sig = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign("HMAC", key, enc(id + "." + ts + "." + body))))); try { const r = await fetch(k.url, { method: "POST", redirect: "manual", signal: AbortSignal.timeout(10000), headers: { "content-type": "application/json", "webhook-id": id, "webhook-timestamp": ts, "webhook-signature": "v1," + sig }, body }); code = r.status; if (!(code >= 200 && code < 300)) err = "Answer " + code; } catch (e) { err = "No answer"; } }
  await db.prepare("INSERT INTO y1_hooklog(id,hook,at,ev,code,tries,err,body) VALUES(?1,?2,?3,?4,?5,?6,?7,?8) ON CONFLICT(id) DO UPDATE SET at=excluded.at,code=excluded.code,tries=excluded.tries,err=excluded.err").bind(id + "_" + k.id, k.id, Date.now(), ev, code, tries, err, body).run(); return { code, err };
}
async function hooks(db, ev, data) { try { const H = (await kvGet(db, "webhooks", [])).filter(k => k.on && k.events.includes(ev)); if (!H.length) return; const id = "msg_" + rnd(10), body = JSON.stringify({ type: ev, timestamp: new Date().toISOString(), data }); await Promise.all(H.map(k => sendHook(db, k, id, ev, body))); await db.prepare("DELETE FROM y1_hooklog WHERE at<?").bind(Date.now() - 30 * DAY).run(); } catch (e) { console.log("webhook", e.message); } }
async function hookApi(db, S, p, m, req) {
  if (S.mob || S.u.role !== "admin") throw new E("Only an admin can open this", 403); const K = await kvGet(db, "webhooks", []), x = /^\/webhooks\/([\w]{4,60})(\/test|\/again)?$/.exec(p);
  if (p === "/webhooks" && m === "GET") return { events: EVENTS, hooks: K.map(({ secret, ...k }) => k), log: (await db.prepare("SELECT id,hook,at,ev,code,tries,err FROM y1_hooklog ORDER BY at DESC LIMIT 60").all()).results };
  if (p === "/webhooks" && m === "POST") { const b = await req.json(), name = T(b.name, 60), events = EVENTS.filter(e => (b.events || []).includes(e)), url = hookUrl(b.url); if (!name || !events.length) throw new E("Write a name and choose at least one event"); if (K.length >= 10) throw new E("Remove an old webhook first"); const secret = "whsec_" + btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24)))); await kvPut(db, "webhooks", [...K, { id: rnd(6), name, url, events, on: true, at: Date.now(), secret }]).run(); return { secret }; }
  if (x && x[2] === "/again" && m === "POST") { const r = await db.prepare("SELECT * FROM y1_hooklog WHERE id=?").bind(x[1]).first(), k = r && K.find(y => y.id === r.hook); if (!k) throw new E("Not found", 404); return sendHook(db, k, r.id.slice(0, -k.id.length - 1), r.ev, r.body, r.tries); }
  const k = x && K.find(y => y.id === x[1]); if (!k) throw new E("Not found", 404);
  if (x[2] === "/test" && m === "POST") return sendHook(db, k, "msg_" + rnd(10), "test", JSON.stringify({ type: "test", timestamp: new Date().toISOString(), data: { message: "YQI webhook works" } }));
  if (m === "PUT") { k.on = !!(await req.json()).on; await kvPut(db, "webhooks", K).run(); return { ok: true }; } if (m === "DELETE") { await kvPut(db, "webhooks", K.filter(y => y !== k)).run(); return { ok: true }; } throw new E("Not found", 404);
}
async function usage(db, S) {
  if (S.mob || S.u.role !== "admin") throw new E("Only an admin can open this", 403); const one = async q => (await db.prepare(q).first()) || {}, r = await db.prepare("SELECT kind,COUNT(*) n FROM y1_recs GROUP BY kind").all(), u = await one("SELECT COUNT(*) n,SUM(active AND NOT pending) a FROM y1_users"), f = await one("SELECT COUNT(*) n,COALESCE(SUM(length(data)),0) b FROM y1_photos");
  return { users: u.n, active: u.a || 0, recs: Object.fromEntries(r.results.map(x => [x.kind, x.n])), files: f.n, fileBytes: f.b, size: (r.meta && r.meta.size_after) || 0, max: 5e8 };
}
// ---- more data from Oracle / SAP: charts, barcodes, milestones, master data, lab tests ----
const putRec = (db, kind, id, d, by) => db.prepare("INSERT INTO y1_recs(kind,id,seq,own,by_name,data) VALUES(?1,?2,(SELECT COALESCE(MAX(seq),0)+1 FROM y1_recs),NULL,?3,?4) ON CONFLICT(kind,id) DO UPDATE SET seq=excluded.seq,by_name=excluded.by_name,data=excluded.data").bind(kind, id, by, JSON.stringify(d));
const MAST = { items: ["item", { id: ["itemid", "id"], name: ["itemname", "name"], desc: ["description"], styleId: ["styleid"], styleName: ["stylename"], color: ["color"], size: ["size"], origin: ["countryoforigin", "origin"], brand: ["brand", "customer"], line: ["productline"], cat: ["product", "productcategory"] }], styles: ["sty", { id: ["styleid", "id"], name: ["stylename", "name"], client: ["customer", "brand"], cat: ["product", "productcategory"], line: ["productline"], mats: ["materials"], season: ["season"], note: ["note"] }], materials: ["mat", { id: ["materialid", "id"], name: ["materialname", "name"], type: ["type"], comp: ["composition"], sup: ["supplier"], origin: ["countryoforigin", "origin"], note: ["note"] }], organizations: ["org", { localId: ["organizationid", "id", "code"], name: ["name"], type: ["type"], country: ["country"], city: ["city"], addr: ["address"], contact: ["contact"], phone: ["phone"], email: ["email"] }], "lab-tests": ["lab", { rep: ["reportnumber"], test: ["test", "testname"], po: ["ponumber"], item: ["itemid", "styleid"], client: ["customer"], lab: ["laboratory", "lab"], sent: ["sampledate"], recv: ["samplereceiptdate"], rdate: ["reportissuedate", "reportdate"], result: ["overallresult", "result"], note: ["note"] }] };
// ---- the full data API: list, get, create, update and delete ----
const jdb = r => JSON.parse(r.data), sumQ = (p) => (p.items || []).reduce((a, x) => a + (+x.qty || 0), 0);
const OUT = {
  po: d => ({ po_number: d.po, customer: d.client || "", factory: d.fac || "", factory_address: d.addr || "", supplier: d.supplier || "", product: d.cat || "", product_line: d.line || "", style_id: d.style || "", style_name: d.styleName || "", ship_date: d.ship || null, ship_end_date: d.shipEnd || null, status: d.cancel ? "canceled" : "open", source: d.source || "Manual", quantity: sumQ(d), packed_quantity: ((d.pack || []).slice(-1)[0] || {}).qty || 0, items: (d.items || []).map(x => ({ item_id: x.id, color: x.color || "", size: x.size || "", quantity: +x.qty || 0, cartons: +x.cases || 0, packing: x.packing || "SOLID", barcode: x.upc || null })) }),
  book: d => ({ id: d.id, number: d.no || null, po_number: d.po, customer: d.client || "", factory: d.fac || "", type: d.type, date: d.date, status: d.status, inspector: d.inspector || null, quantity: (d.items || []).reduce((a, x) => a + (+x.avail || 0), 0), offered_by: d.offer ? d.offer.by : null, floor: d.offer ? d.offer.floor : null, reason: d.reason || null }),
  ins: (d, full) => { const g = d.data || {}, D = [...((g.defs || {}).pack || []).map(x => ({ ...x, s: "Packaging" })), ...((g.defs || {}).work || []).map(x => ({ ...x, s: "Workmanship" }))], lv = { C: "Critical", M: "Major", m: "Minor" }, n = l => D.filter(x => x.lvl === l).reduce((a, x) => a + (+x.qty || 0), 0), o = { ...OUT.book(d), result: d.result || null, finished_at: d.done ? new Date(d.done).toISOString() : null, defects: { critical: n("C"), major: n("M"), minor: n("m") } }; if (!full) return o;
    const ms = Object.values(g.meas || {}).flat().filter(x => x && x.v !== "" && x.v != null); return { ...o, items: (d.items || []).map(x => ({ item_id: x.id, color: x.color || "", size: x.size || "", quantity: +x.qty || 0, available: +x.avail || 0 })), defect_list: D.map(x => ({ section: x.s, code: x.code, name: x.name, level: lv[x.lvl] || x.lvl, quantity: +x.qty || 0, item_id: x.item, piece: x.unit || null, photos: ((g.pics || {})[x.uid] || []).length })), measurements: { readings: ms.length, out_of_tolerance: ms.filter(x => +x.v > 0 ? +x.v > x.t : -x.v > (x.n ?? x.t)).length }, answers: { yes: Object.values(g.ans || {}).filter(x => x === "Y").length, no: Object.values(g.ans || {}).filter(x => x === "N").length }, remarks: g.remarks || "" }; },
  capa: (d, full) => ({ id: d.id, inspection: d.ins, status: d.status, due: d.due || null, ...(full ? { items: (d.items || []).map(x => ({ code: x.code, name: x.name, quantity: +x.qty || 0, root_cause: x.root || "", corrective_action: x.corr || "", preventive_action: x.prev || "" })) } : {}) }),
  item: d => ({ item_id: d.id, item_name: d.name || "", description: d.desc || "", style_id: d.styleId || "", color: d.color || "", size: d.size || "", brand: d.brand || "", product_line: d.line || "", product: d.cat || "" }), sty: d => ({ style_id: d.id, style_name: d.name || "", customer: d.client || "", product: d.cat || "", product_line: d.line || "", materials: d.mats || "", season: d.season || "", note: d.note || "" }), mat: d => ({ material_id: d.id, material_name: d.name || "", type: d.type || "", composition: d.comp || "", supplier: d.sup || "", origin: d.origin || "", note: d.note || "" }),
  org: d => ({ id: d.localId || d.id, name: d.name, type: d.type || "", country: d.country || "", city: d.city || "", address: d.addr || "", contact: d.contact || "", phone: d.phone || "", email: d.email || "" }),
  lab: d => ({ id: d.id, test: d.test, po_number: d.po || null, item_id: d.item || null, customer: d.client || "", laboratory: d.lab || "", sample_date: d.sent || null, sample_receipt_date: d.recv || null, report_number: d.rep || null, report_date: d.rdate || null, result: d.result || null, status: d.status, files: (d.files || []).length, properties: (d.props || []).map(x => ({ name: x.n, requirement: x.r || "", result: x.v || "", status: x.o || "" })) })
};
const ST = a => "json_extract(data,'$.status') IN (" + a.map(x => "'" + x + "'").join() + ")";
const RD = { "purchase-orders/list": ["po", "po", "1"], bookings: ["ins", "book", ST(["New", "Canceled", "Rejected", "Waived"])], assignments: ["ins", "book", ST(["Assigned", "Released", "In progress"])], inspections: ["ins", "ins", "json_extract(data,'$.status')<>'Draft'"], capa: ["capa", "capa", "1"], items: ["item", "item", "1"], styles: ["sty", "sty", "1"], materials: ["mat", "mat", "1"], organizations: ["org", "org", "1"], "lab-tests": ["lab", "lab", "1"] };
const CL = { brands: ["brands", { id: ["id", "brandid"], name: ["name", "brandname"], desc: ["description"] }], "product-lines": ["lines", { id: ["id", "productlineid"], name: ["name", "productlinename"] }, [{ id: "1", name: "Product" }, { id: "535", name: "HOME" }]], "product-categories": ["cats", { id: ["id", "productcategoryid"], name: ["name", "productcategoryname"], line: ["productline"], desc: ["description"] }], "lab-test-packages": ["labpk", { name: ["name"], props: ["properties"] }], "critical-quality-points": ["cqps", { name: ["name"], prod: ["product", "styleid", "customer"], type: ["type"], mit: ["control"], ver: ["check"] }] };
const clOut = (n, x) => n === "lab-test-packages" ? { name: x.name, properties: String(x.props || "").split(";").map(s => s.trim()).filter(Boolean).map(s => ({ name: s.split("=")[0].trim(), requirement: s.split("=").slice(1).join("=").trim() })) } : n === "critical-quality-points" ? { name: x.name, product: x.prod || "", type: x.type || "", control: x.mit || "", check: x.ver || "" } : n === "product-categories" ? { id: x.id, name: x.name, product_line: x.line || "", description: x.desc || "" } : n === "brands" ? { id: x.id, name: x.name, description: x.desc || "" } : { id: x.id, name: x.name };
async function apiFull(db, k, u, req) {
  const m = req.method, M = /^\/api\/v1\/([a-z-]+)(?:\/([^/]+))?(?:\/([a-z-]+))?\/?$/.exec(u.pathname); if (!M) return null; let [, name, id, sub] = M; id = id ? decodeURIComponent(id) : ""; const by = "API " + k.name, dry = u.searchParams.get("test") === "1", sp = u.searchParams;
  const lim = Math.min(200, Math.max(1, parseInt(sp.get("limit")) || 50)), off = Math.max(0, parseInt(sp.get("offset")) || 0), low1 = v => String(v || "").trim().toLowerCase(), json = async () => { const t = await req.text(); if (t.length > 1e6) throw new E("Too big. Send at most 1 MB at a time.", 413); try { return JSON.parse(t); } catch { throw new E("Body must be JSON"); } };
  const log = (n, what) => db.prepare("INSERT INTO y1_apilog(at,name,n,bad,pos,err) VALUES(?,?,?,0,?,'')").bind(Date.now(), k.name, n, String(what).slice(0, 300));
  if (name === "purchase-orders" && id === "list") { name = "purchase-orders/list"; id = ""; }
  if (name === "purchase-orders" && id && sub && m === "GET") { const r = await db.prepare("SELECT data FROM y1_recs WHERE kind='po' AND id=?").bind(id).first(), d = r && jdb(r); if (!d || d.deleted) throw new E("PO not found", 404); if (sub === "barcodes") return J({ po_number: id, data: OUT.po(d).items.map(({ item_id, color, size, barcode }) => ({ item_id, color, size, barcode })) }); if (sub === "packing") return J({ po_number: id, ready: packReady(d, packHrs(await cfgMain(db))), data: (d.pack || []).map(x => ({ packed_at: new Date(x.at).toISOString(), packed_quantity: x.qty, packed_cartons: x.cartons })) }); if (sub === "milestones") return J({ po_number: id, data: Object.entries(d.ta || {}).map(([a, x]) => ({ milestone: a, planned_date: x.plan || null, actual_date: x.act || null, note: x.note || "" })) }); throw new E("Not found", 404); }
  // lists that live in the settings: brands, product lines, categories, lab packages, critical points
  if (CL[name] || name === "measurement-charts" && (m !== "POST")) {
    const c = await cfgMain(db), chart = name === "measurement-charts", [key, F, dflt] = chart ? ["poms"] : CL[name], A = (c.lists || {})[key] || dflt || [], save = async (L, n, what) => { if (dry) return; c.id = "main"; c.lists = { ...(c.lists || {}), [key]: L }; c.listAt = { ...(c.listAt || {}), [key]: Date.now() }; if (chart) c.pomAt = Date.now(); await db.batch([putRec(db, "cfg", "main", c, by), log(n, name + ": " + what)]); };
    if (chart) { const G = {}; for (const p of A) { const g = G[p.prod] || (G[p.prod] = { styleId: p.prod, measurements: {} }), q = g.measurements[p.name + "|" + p.tol] || (g.measurements[p.name + "|" + p.tol] = { caption: p.name, tolerance: +p.tol, sizes: [] }); q.sizes.push({ size: p.size || "", measurement: +p.std }); } const L = Object.values(G).map(g => ({ ...g, measurements: Object.values(g.measurements) })); if (!id && m === "GET") return J({ total: L.length, limit: lim, offset: off, data: L.slice(off, off + lim) }); const x = L.find(g => low1(g.styleId) === low1(id)); if (!x) throw new E("Not found", 404); if (m === "GET") return J(x); if (m === "DELETE") { await save(A.filter(p => low1(p.prod) !== low1(id)), 1, "deleted " + id); return J({ id, ok: true, action: "deleted", ...(dry ? { test: true } : {}) }); } throw new E("Use GET, POST or DELETE", 405); }
    const idk = F.id ? "id" : "name", find = (L, v) => L.findIndex(x => low1(x[idk]) === low1(v)), read = r => { const o = low(r), d = {}; for (const f in F) for (const a of F[f]) if (o[a] != null) { d[f] = f === "props" && Array.isArray(o[a]) ? o[a].map(low).filter(x => x.name).map(x => T(x.name, 80).replace(/[;=]/g, " ") + (x.requirement ? "=" + T(x.requirement, 80).replace(/;/g, ",") : "")).join("; ").slice(0, 4000) : T(o[a], 300); break; } return d; };
    if (m === "GET") { if (!id) return J({ total: A.length, limit: lim, offset: off, data: A.slice(off, off + lim).map(x => clOut(name, x)) }); const n = find(A, id); if (n < 0) throw new E("Not found", 404); return J(clOut(name, A[n])); }
    if (m === "DELETE" && id) { const n = find(A, id); if (n < 0) throw new E("Not found", 404); await save(A.filter((_, j) => j !== n), 1, "deleted " + id); return J({ id, ok: true, action: "deleted", ...(dry ? { test: true } : {}) }); }
    if (m === "POST" && !id || m === "PUT" && id) { const b = await json(), R = m === "PUT" ? [{ ...(b && typeof b === "object" ? b : {}), [idk]: id }] : Array.isArray(b) ? b : Array.isArray(b && b.data) ? b.data : [b], L = [...A], out = []; if (!R.length || R.length > 200) throw new E("Send 1 to 200 rows at a time"); for (const r of R) { const d = read(r), v = d[idk]; if (!v || (idk === "id" && !d.name && find(L, v) < 0)) { out.push({ id: v || "", ok: false, error: idk === "id" ? "id and name are needed" : "name is needed" }); continue; } const n = find(L, v); if (n < 0 && L.length >= 3000) { out.push({ id: v, ok: false, error: "Too many rows" }); continue; } if (n >= 0) L[n] = { ...L[n], ...d }; else L.push(d); out.push({ id: v, ok: true, action: n >= 0 ? "updated" : "created" }); } const f = out.filter(x => !x.ok).length; if (f < out.length) await save(L, out.length - f, out.slice(0, 5).map(x => x.id).join(", ")); return J({ ...(dry ? { test: true } : {}), received: out.length, saved: dry ? 0 : out.length - f, failed: f, results: out }, f === out.length ? 422 : 200); }
    throw new E("This method is not allowed here", 405);
  }
  if (name === "factory-risk-profiles" && m === "GET") { const to = sp.get("to") || new Date(Date.now() + 18e6).toISOString().slice(0, 10), from = sp.get("from") || new Date(Date.parse(to) - 90 * DAY || Date.now()).toISOString().slice(0, 10); if (![from, to].every(v => /^\d{4}-\d\d-\d\d$/.test(v))) throw new E("from and to must be YYYY-MM-DD"); const L = (await db.prepare("SELECT json_extract(data,'$.fac') factory,COUNT(*) inspections,SUM(json_extract(data,'$.result')='Fail') failed FROM y1_recs WHERE kind='ins' AND json_extract(data,'$.status')='Completed' AND json_extract(data,'$.deleted') IS NULL AND json_extract(data,'$.type') IN ('FRI','PFRI','RFRI') AND json_extract(data,'$.date')>=?1 AND json_extract(data,'$.date')<=?2 GROUP BY factory ORDER BY factory").bind(from, to).all()).results.map(x => { const r = Math.round((x.failed || 0) / x.inspections * 1000) / 10; return { factory: x.factory, inspections: x.inspections, passed: x.inspections - (x.failed || 0), failed: x.failed || 0, fail_rate: r, risk: x.inspections < 5 ? "not enough data" : r >= 20 ? "high" : r >= 10 ? "medium" : "low" }; }); if (!id) return J({ from, to, total: L.length, data: L }); const x = L.find(y => low1(y.factory) === low1(id)); if (!x) throw new E("Not found", 404); return J({ from, to, ...x }); }
  if (name === "files" && m === "POST" && !id) { const t = (req.headers.get("content-type") || "").split(";")[0], b = await req.arrayBuffer(), h = new Uint8Array(b.slice(0, 4)), sig = t === "application/pdf" ? [37, 80, 68, 70] : t === "image/jpeg" ? [255, 216, 255] : t === "image/png" ? [137, 80, 78, 71] : null; if (!sig) throw new E("Send a PDF, JPG or PNG", 415); if (!b.byteLength || b.byteLength > 9e5) throw new E("File must be smaller than 900 KB", 413); if (!sig.every((x, n) => h[n] === x)) throw new E("The file is not a correct " + t); const f = "lab" + rnd(8), nm = T(sp.get("name"), 80).replace(/[^\w .()-]/g, "_") || "report." + t.split("/")[1]; if (!dry) await db.batch([db.prepare("INSERT INTO y1_photos(id,uid,type,at,data) VALUES(?,?,?,?,?)").bind(f, "api:" + k.id, t, Date.now(), b), log(1, "file: " + nm)]); return J({ file_id: f, name: nm, ...(dry ? { test: true } : {}) }, 201); }
  if (name === "bookings" && m === "POST" && !id) { const o = low(await json()), po = T(o.ponumber, 160), type = T(o.type, 10).toUpperCase() || "FRI", date = T(o.date, 10); if (!["FRI", "PFRI", "RFRI"].includes(type)) throw new E("type must be FRI, PFRI or RFRI"); if (!/^\d{4}-\d\d-\d\d$/.test(date) || !Date.parse(date)) throw new E("date must be YYYY-MM-DD"); const r = po && await db.prepare("SELECT data FROM y1_recs WHERE kind='po' AND id=?").bind(po).first(), p = r && jdb(r); if (!p || p.deleted) throw new E("PO not found. Send the PO first.", 404); if (p.cancel) throw new E("This PO is canceled", 409);
    const open = await db.prepare("SELECT id FROM y1_recs WHERE kind='ins' AND json_extract(data,'$.po')=?1 AND json_extract(data,'$.type')=?2 AND json_extract(data,'$.date')=?3 AND json_extract(data,'$.deleted') IS NULL AND json_extract(data,'$.status') IN ('New','Assigned','Released','In progress') LIMIT 1").bind(po, type, date).first(); if (open) return J({ id: open.id, ok: true, action: "same" }); const nid = "INS-" + date.slice(2, 4) + "-" + rnd(6).toUpperCase(), d = { id: nid, type, po: p.po, client: p.client, fac: p.fac, addr: p.addr || "", cat: p.cat || "", style: p.style || "", styleName: p.styleName || "", line: p.line || "Product", items: (p.items || []).map(x => ({ ...x, avail: x.qty })), date, status: "New", inspector: "", creator: by, data: { ans: {}, defs: { pack: [], work: [] }, meas: {}, scans: [], photos: {}, pics: {}, notes: {}, sign: {}, remarks: "", lv: {} }, log: [["Booked by " + by, new Date(Date.now() + 18e6).toISOString().slice(0, 10)]], created: Date.now() }; if (!dry) await db.batch([putRec(db, "ins", nid, d, by), log(1, "booking: " + po)]); return J({ id: nid, ok: true, action: "created", ...(dry ? { test: true } : {}) }, dry ? 200 : 201); }
  const R = RD[name]; if (!R) return null; const [kind, o, w] = R;
  const one = async () => { let r = await db.prepare("SELECT id,data FROM y1_recs WHERE kind=?1 AND id=?2").bind(kind, id).first(); if (!r && (kind === "org" || kind === "lab")) r = await db.prepare("SELECT id,data FROM y1_recs WHERE kind=?1 AND json_extract(data,?2)=?3 AND json_extract(data,'$.deleted') IS NULL LIMIT 1").bind(kind, kind === "org" ? "$.localId" : "$.rep", id).first(); const d = r && jdb(r); if (!d || d.deleted) throw new E("Not found", 404); return [r.id, d]; };
  if (m === "GET" && id && !sub) return J(OUT[o]((await one())[1], true));
  if (m === "DELETE" && id && !sub && ["item", "sty", "mat", "org"].includes(kind)) { const [rid, d] = await one(); d.deleted = true; d.upd = Date.now(); if (!dry) await db.batch([putRec(db, kind, rid, d, by), log(1, name + ": deleted " + id)]); return J({ id, ok: true, action: "deleted", ...(dry ? { test: true } : {}) }); }
  if (m === "GET" && !id) { const q = ["kind='" + kind + "'", w, "json_extract(data,'$.deleted') IS NULL"], a = [], f = (p, path) => { const v = sp.get(p); if (v) { a.push(v); q.push("json_extract(data,'" + path + "')=?" + a.length); } }, since = parseInt(sp.get("since")) || 0; if (kind === "po" || kind === "ins") { f("customer", "$.client"); f("factory", "$.fac"); f("style_id", "$.style"); } if (kind === "ins" || kind === "lab") f("po_number", "$.po"); if (["ins", "lab", "capa"].includes(kind)) f("status", "$.status"); if (kind === "ins") { f("type", "$.type"); f("result", "$.result"); } const dp = kind === "po" ? "$.ship" : kind === "ins" ? "$.date" : ""; if (dp) for (const [p, c] of [["from", ">="], ["to", "<="]]) { const v = sp.get(p); if (v) { if (!/^\d{4}-\d\d-\d\d$/.test(v)) throw new E("from and to must be YYYY-MM-DD"); a.push(v); q.push("json_extract(data,'" + dp + "')" + c + "?" + a.length); } }
    if (since) { a.push(since); q.push("seq>?" + a.length); } const W = q.join(" AND "), tot = await db.prepare("SELECT COUNT(*) n FROM y1_recs WHERE " + W.replace("kind=", "kind=")).bind(...a).first(), L = (await db.prepare("SELECT seq,data FROM y1_recs WHERE " + W + " ORDER BY seq " + (sp.has("since") ? "ASC" : "DESC") + " LIMIT " + lim + " OFFSET " + off).bind(...a).all()).results; return J({ total: tot.n, limit: lim, offset: off, last_change: L.reduce((x, r) => Math.max(x, r.seq), since), data: L.map(r => OUT[o](jdb(r))) }); }
  return null;
}
async function apiMore(db, k, u, req) {
  const name = (/^\/api\/v1\/([a-z-]+)\/?$/.exec(u.pathname) || [])[1], by = "API " + k.name;
  if (!MAST[name] && !["measurement-charts", "barcodes", "milestones"].includes(name)) return null; if (req.method !== "POST") throw new E("Use POST", 405);
  const t = await req.text(); if (t.length > 1e6) throw new E("Too big. Send at most 1 MB at a time.", 413); let b; try { b = JSON.parse(t); } catch { throw new E("Body must be JSON"); } const L = Array.isArray(b) ? b : Array.isArray(b && b.data) ? b.data : [b]; if (!L.length || L.length > 200) throw new E("Send 1 to 200 rows at a time");
  const q = [], out = [], S1 = new Map(), get = async (kind, id) => { const z = kind + ":" + id; if (!S1.has(z)) { const r = await db.prepare("SELECT data FROM y1_recs WHERE kind=? AND id=?").bind(kind, id).first(); S1.set(z, r ? JSON.parse(r.data) : null); } return S1.get(z); }, dirty = new Map(), set = (kind, id, d) => { S1.set(kind + ":" + id, d); dirty.set(kind + ":" + id, [kind, id, d]); };
  const day = v => { if (v == null || v === "") return ""; const x = /^(\d{4}-\d\d-\d\d)/.exec(String(v)); if (!x) throw new E("Date must be YYYY-MM-DD"); return x[1]; };
  const orgs = name === "organizations" ? (await db.prepare("SELECT data FROM y1_recs WHERE kind='org'").all()).results.map(r => JSON.parse(r.data)) : [], labs = name === "lab-tests" ? (await db.prepare("SELECT data FROM y1_recs WHERE kind='lab'").all()).results.map(r => JSON.parse(r.data)) : [], cfg = name === "measurement-charts" || name === "milestones" ? (await get("cfg", "main")) || { id: "main" } : null;
  for (const raw of L) { let id = ""; try {
    const o = low(raw);
    if (MAST[name]) {
      const [kind, F] = MAST[name], d = {}; for (const f in F) for (const a of F[f]) if (o[a] != null && typeof o[a] !== "object") { d[f] = T(o[a], 200); break; }
      if (kind === "org") { id = d.localId || d.name || ""; if (!d.localId || !d.name) throw new E("id and name are needed"); const z = orgs.find(x => x.localId === d.localId), n = { ...(z || { id: "ORG-" + rnd(6), active: true, type: "Factory" }), ...d }; if (!z) orgs.push(n); else Object.assign(z, n); set("org", n.id, n); }
      else if (kind === "lab") { id = d.rep || d.test || ""; if (!d.test && !labs.some(x => x.rep && x.rep === d.rep && !x.deleted)) throw new E("test is needed"); for (const f of ["sent", "recv", "rdate"]) if (d[f]) d[f] = day(d[f]); if (d.result) { d.result = /^pass/i.test(d.result) ? "Pass" : /^fail/i.test(d.result) ? "Fail" : ""; if (!d.result) throw new E("result must be Pass or Fail"); } const z = d.rep && labs.find(x => x.rep === d.rep && !x.deleted); if (z && z.status === "Approved") throw new E("This report is already approved"); const n = { ...(z || { id: "LAB-" + rnd(6).toUpperCase(), created: Date.now(), files: [], log: [] }), ...d, upd: Date.now() }; if (Array.isArray(o.fileids)) { const F = [...(n.files || [])]; for (const f of o.fileids.slice(0, 10)) { const v = T(f, 60); if (F.some(x => x.id === v)) continue; if (!(await db.prepare("SELECT 1 k FROM y1_photos WHERE id=? AND uid=?").bind(v, "api:" + k.id).first())) throw new E("file_id not found: " + v); F.push({ id: v, name: "Lab report " + (F.length + 1) }); } n.files = F; } if (Array.isArray(o.properties)) n.props = o.properties.slice(0, 60).map(low).map(x => ({ n: T(x.name, 80), r: T(x.requirement, 80), v: T(x.result, 80), o: /^pass/i.test(x.status) ? "Pass" : /^fail/i.test(x.status) ? "Fail" : "" })).filter(x => x.n); if (n.result === "Pass" && (n.props || []).some(x => x.o === "Fail")) throw new E("A property failed, so the result cannot be Pass"); n.status = n.rep && n.rdate && n.result ? "Submitted" : "New"; n.log = [...(n.log || []), n.status + " · " + by].slice(-20); if (z) Object.assign(z, n); else labs.push(n); set("lab", n.id, n); }
      else { id = d.id || ""; if (!id) throw new E("id is missing"); const z = await get(kind, id), n = { ...(z || (kind === "item" ? { active: true } : {})), ...d, upd: Date.now() }; if (z && z.deleted) throw new E("This was deleted in YQI"); set(kind, id, n); }
    } else if (name === "measurement-charts") {
      id = T(o.styleid ?? o.product ?? o.itemid, 120); const M = Array.isArray(o.measurements) ? o.measurements : []; if (!id || !M.length) throw new E("styleId and measurements are needed"); const add = [];
      for (const r of M) { const x = low(r), lo = x.tolerancelower ?? x.tolerance, hi = x.toleranceupper ?? x.tolerance, un = T(x.unit, 10).toLowerCase(), nm = T(x.caption || x.pom || x.name, 80) + (un && !/^in/.test(un) ? " (" + un + ")" : ""); if (!nm || !(+lo >= 0) || lo == null) throw new E("Each measurement needs a name and a tolerance"); if (+lo !== +hi) throw new E(nm + ": lower and upper tolerance must be the same"); for (const z of Array.isArray(x.sizes) ? x.sizes.map(low) : [{ size: x.size, measurement: x.measurement ?? x.standard }]) { if (!(+z.measurement >= 0) || z.measurement == null) throw new E(nm + ": measurement is missing"); add.push({ prod: id, size: T(z.size, 60), name: nm, std: +z.measurement, tol: +lo }); } }
      const P = ((cfg.lists || {}).poms || []).filter(p => String(p.prod).toLowerCase() !== id.toLowerCase()); if (P.length + add.length > 5000) throw new E("Too many charts"); cfg.lists = { ...(cfg.lists || {}), poms: [...P, ...add] }; cfg.pomAt = Date.now(); set("cfg", "main", cfg);
    } else {
      id = T(o.ponumber, 160); const p = id && await get("po", id); if (!p || p.deleted) throw new E("PO not found. Send the PO first.");
      if (name === "barcodes") { const it = T(o.itemid, 80), bc = T(o.barcode, 40), M = (p.items || []).filter(x => x.id === it && (o.color == null || x.color === T(o.color)) && (o.size == null || x.size === T(o.size))); if (!bc) throw new E("barcode is missing"); if (M.length !== 1) throw new E(M.length ? "More than one line has this item. Send color and size too." : "Item not found in this PO"); M[0].upc = bc; }
      else { const D = [["fab", "Fabric in-house"], ["trim", "Trims & accessories"], ["cut", "Cutting start"], ["sew", "Stitching start"], ["inl", "Inline inspection"], ["pack", "Packing start"], ["fin", "Final inspection"], ["ship", "Ex-factory / ship"]], TM = cfg.taTpl && cfg.taTpl.length ? cfg.taTpl : D, v = T(o.milestone, 80).toLowerCase(), z = TM.find(x => x[0] === v || x[1].toLowerCase() === v); if (!z) throw new E("milestone must be one of: " + TM.map(x => x[1]).join(", ")); const c = (p.ta || {})[z[0]] || {}; p.ta = { ...(p.ta || {}), [z[0]]: { plan: o.planneddate != null ? day(o.planneddate) : c.plan || "", act: o.actualdate != null ? day(o.actualdate) : c.act || "", note: o.note != null ? T(o.note, 200) : c.note || "" } }; }
      set("po", id, p);
    } out.push({ id, ok: true }); } catch (e) { if (!(e instanceof E)) console.log("api", e.message); out.push({ id, ok: false, error: e instanceof E ? e.message : "Not valid" }); } }
  for (const [kind, id, d] of dirty.values()) q.push(putRec(db, kind, id, d, by)); const f = out.filter(x => !x.ok); if (u.searchParams.get("test") === "1") return J({ test: true, message: "Checked only. Nothing was saved.", received: out.length, saved: 0, failed: f.length, results: out }, f.length === out.length ? 422 : 200); q.push(db.prepare("INSERT INTO y1_apilog(at,name,n,bad,pos,err) VALUES(?,?,?,?,?,?)").bind(Date.now(), k.name, out.length, f.length, (name + ": " + out.slice(0, 5).map(x => x.id).join(", ")).slice(0, 300), f.length ? (f[0].id + ": " + f[0].error).slice(0, 300) : "")); await db.batch(q);
  return J({ received: out.length, saved: out.length - f.length, failed: f.length, results: out }, f.length === out.length ? 422 : 200);
}
async function apiIn(req, db, ip, u) {
  const key = (req.headers.get("apikey") || (req.headers.get("authorization") || "").replace(/^Bearer /i, "")).trim(), K = await kvGet(db, "apikeys", []), h = key && key.length < 200 ? await sha(key) : "", k = K.find(x => x.h === h);
  if (!k) { await slow(db, "ak:" + ip, 40, 6e5); throw new E("API key is not valid", 401); } await slow(db, "ar:" + k.id, 600, 6e4); if (k.can === "send" && req.method === "GET" && !/^\/api\/v[12]\/purchase-orders\/?$/.test(u.pathname)) throw new E("This key can only send data", 403); if (k.can === "read" && req.method !== "GET") throw new E("This key can only read data", 403); if (k.can === "send" && req.method === "DELETE") throw new E("This key can only send data", 403); { const r = (await apiFull(db, k, u, req)) || (await apiMore(db, k, u, req)); if (r) return r; }
  const R = /^\/api\/v[12]\/purchase-orders(?:\/([^/]+))?\/?$/.exec(u.pathname), pk = u.pathname === "/api/v1/packing", rp = u.pathname === "/api/v1/reports", one = R && R[1] ? decodeURIComponent(R[1]) : ""; if (!R && !pk && !rp) throw new E("Not found", 404);
  if (rp) {
    if (req.method !== "GET") throw new E("Use GET", 405); const f = u.searchParams.get("from") || new Date(Date.now() - 7 * DAY + 5 * 36e5).toISOString().slice(0, 10), t = u.searchParams.get("to") || "9999-12-31", po = u.searchParams.get("po_number") || "", lim = Math.min(500, Math.max(1, parseInt(u.searchParams.get("limit")) || 500)), off = Math.max(0, parseInt(u.searchParams.get("offset")) || 0); if (![f, t].every(v => /^\d{4}-\d\d-\d\d$/.test(v))) throw new E("from and to must be YYYY-MM-DD");
    const L = (await db.prepare("SELECT json_extract(data,'$.id') id,json_extract(data,'$.no') no,json_extract(data,'$.po') po_number,json_extract(data,'$.client') customer,json_extract(data,'$.fac') factory,json_extract(data,'$.type') type,json_extract(data,'$.date') date,json_extract(data,'$.status') status,json_extract(data,'$.result') result,json_extract(data,'$.inspector') inspector,json_extract(data,'$.reason') reason FROM y1_recs WHERE kind='ins' AND json_extract(data,'$.status') IN ('Completed','Aborted') AND json_extract(data,'$.deleted') IS NULL AND json_extract(data,'$.date')>=?1 AND json_extract(data,'$.date')<=?2 AND (?3='' OR json_extract(data,'$.po')=?3) ORDER BY json_extract(data,'$.date') DESC, id LIMIT ?4 OFFSET ?5").bind(f, t, po, lim, off).all()).results; return J({ from: f, to: t, limit: lim, offset: off, count: L.length, data: L });
  }
  if (one && req.method === "GET") { const r = await db.prepare("SELECT data FROM y1_recs WHERE kind='po' AND id=?").bind(one).first(), d = r && JSON.parse(r.data); if (!d || d.deleted) throw new E("PO not found", 404); return J({ poNumber: d.po, uid: d.po, clientName: d.client, factoryName: d.fac, deliveryDate: d.ship || null, poStatus: d.cancel ? "canceled" : null, items: d.items, packed: packReady(d, packHrs(await cfgMain(db))) }); }
  if (req.method === "GET") return J({ ok: true, message: "Key works. Send data with POST." }); if (req.method !== (one ? "PUT" : "POST")) throw new E(one ? "Use PUT or GET" : "Use POST", 405);
  let b; const t = await req.text(); if (t.length > 1e6) throw new E("Too big. Send at most 1 MB at a time.", 413); try { b = JSON.parse(t); } catch { throw new E("Body must be JSON"); }
  if (one) { if (!b || typeof b !== "object" || Array.isArray(b)) throw new E("Body must be one purchase order"); const v = T(low(b).ponumber, 160); if (v && v !== one) throw new E("poNumber in the body and in the address are different"); b.poNumber = one; delete b.po_number; } const solo = !Array.isArray(b) && !Array.isArray(b && b.data), L = solo ? [b] : Array.isArray(b) ? b : b.data; if (!L.length || L.length > 50) throw new E("Send 1 to 50 purchase orders at a time");
  // Inspectorio sends codes (clientId, factoryId...). Codes saved in Data Source and Organizations become names.
  const C = pk ? {} : await cfgMain(db), li = C.lists || {}, mp = a => new Map((Array.isArray(a) ? a : []).filter(x => x && x.name).flatMap(x => [x.id, x.code, x.localId].filter(Boolean).map(k => [String(k).toLowerCase(), x.name]))), ORG = pk ? [] : (await db.prepare("SELECT data FROM y1_recs WHERE kind='org'").all()).results.map(r => JSON.parse(r.data)), og = mp(ORG), cl = new Map([...og, ...mp(li.brands)]), ct = mp(li.cats), ln = mp(li.lines);
  const N = L.map(p => { try { if (pk) { const x = inPack(p); return { d: { po: x.po }, pack: x }; } const x = inPo(p); for (const [k, M] of [["client", cl], ["fac", og], ["supplier", og], ["cat", ct], ["line", ln]]) { const v = x.d[k] && M.get(x.d[k].toLowerCase()); if (v) x.d[k] = v; } return x; } catch (e) { return { err: e instanceof E ? e.message : "Not valid", po: T((low(p).ponumber), 80) }; } }), ids = [...new Set(N.filter(x => x.d).map(x => x.d.po))], old = new Map(), q = [], out = [], up = (id, d) => db.prepare("INSERT INTO y1_recs(kind,id,seq,own,by_name,data) VALUES('po',?1,(SELECT COALESCE(MAX(seq),0)+1 FROM y1_recs),NULL,?2,?3) ON CONFLICT(kind,id) DO UPDATE SET seq=excluded.seq,by_name=excluded.by_name,data=excluded.data").bind(id, "API " + k.name, d);
  if (ids.length) for (const r of (await db.prepare("SELECT id,data FROM y1_recs WHERE kind='po' AND id IN (" + ids.map(() => "?").join() + ")").bind(...ids).all()).results) old.set(r.id, r.data);
  for (const x of N) {
    if (x.err) { out.push({ po_number: x.po, ok: false, error: x.err }); continue; } const id = x.d.po, was = old.get(id), o = was ? JSON.parse(was) : null, bad = m => out.push({ po_number: id, ok: false, error: m });
    if (x.pack) { if (!o || o.deleted) { bad("PO not found. Send the PO first."); continue; } const { at, qty, cartons } = x.pack, A = (o.pack || []).filter(y => y.qty < qty && y.at <= at), z = (o.pack || []).find(y => y.qty === qty); const ip = packItems(o, x.pack.items); o.pack = [...A, { ...(z && z.at <= at ? { ...z, cartons } : { at, qty, cartons }), ...(ip ? { i: ip } : {}) }].slice(-40); o.pack.forEach((y, n) => { if (n < o.pack.length - 8 && y.at < Date.now() - 3 * DAY) delete y.i; }); const d = JSON.stringify(o); out.push({ po_number: id, ok: true, action: d === was ? "same" : "packed" }); if (d !== was) { old.set(id, d); q.push(up(id, d)); } continue; }
    if (!o && x.cancel) { out.push({ po_number: id, ok: true, action: "ignored" }); continue; } if (!o && (!x.d.client || !x.items.length)) { bad("customer and items are needed for a new PO"); continue; } if (o && o.deleted) { bad("This PO was deleted in YQI"); continue; }
    for (const i of x.items) { const z = ((o && o.items) || []).find(y => y.id === i.id && y.color === i.color && y.size === i.size); if (z && z.upc && !i.upc) i.upc = z.upc; }
    const n = { ...(o || { fac: "", addr: "", cat: "", style: "", ship: "", line: "Product" }), ...x.d, items: x.items.length ? x.items : o.items, source: "API" }; if (x.cancel) n.cancel = true; else delete n.cancel; const d = JSON.stringify(n);
    if (d === was) { out.push({ po_number: id, ok: true, action: "same" }); continue; } out.push({ po_number: id, ok: true, action: o ? "updated" : "created" }); old.set(id, d);
    q.push(up(id, d));
  }
  const now = Date.now(), f = out.filter(x => !x.ok), dry = u.searchParams.get("test") === "1"; if (dry) return J({ test: true, message: "Checked only. Nothing was saved.", received: out.length, saved: 0, failed: f.length, results: out }, f.length === out.length ? 422 : 200); q.push(db.prepare("INSERT INTO y1_apilog(at,name,n,bad,pos,err) VALUES(?,?,?,?,?,?)").bind(now, k.name, out.length, f.length, out.slice(0, 5).map(x => x.po_number).join(", ").slice(0, 300), f.length ? (f[0].po_number + ": " + f[0].error).slice(0, 300) : ""), db.prepare("DELETE FROM y1_apilog WHERE at<?").bind(now - 30 * DAY));
  if (now - (k.last || 0) > 6e4) { k.last = now; q.push(db.prepare("UPDATE y1_kv SET v=json_set(v,?1,?2) WHERE k='apikeys' AND json_extract(v,?3)=?4").bind("$[" + K.indexOf(k) + "].last", now, "$[" + K.indexOf(k) + "].id", k.id)); } await db.batch(q);
  return J({ ...(solo && !f.length ? { poNumber: out[0].po_number, uid: out[0].po_number } : {}), received: out.length, saved: out.length - f.length, failed: f.length, results: out }, f.length === out.length ? 422 : solo && out[0].action === "created" ? 201 : 200);
}
async function apiKeys(db, S, p, m, req) {
  if (S.mob || S.u.role !== "admin") throw new E("Only an admin can open this", 403); const K = await kvGet(db, "apikeys", []);
  if (p === "/apikeys" && m === "GET") return { keys: K.map(({ h, ...x }) => x), log: (await db.prepare("SELECT at,name,n,bad,pos,err FROM y1_apilog ORDER BY at DESC LIMIT 60").all()).results };
  if (p === "/apikeys" && m === "POST") { const kb = await req.json(), name = T(kb.name, 60), can = ["send", "read"].includes(kb.can) ? kb.can : "all"; if (!name) throw new E("Write who will use this key"); if (K.length >= 10) throw new E("Remove an old key first"); const key = "yqi_" + rnd(24); await kvPut(db, "apikeys", [...K, { id: rnd(6), name, can, pre: key.slice(0, 10), at: Date.now(), last: 0, h: await sha(key) }]).run(); return { key }; }
  const x = /^\/apikeys\/([0-9a-f]{12})$/.exec(p); if (x && m === "DELETE") { await kvPut(db, "apikeys", K.filter(k => k.id !== x[1])).run(); return { ok: true }; } throw new E("Not found", 404);
}
async function saveMe(db, S, b) {
  const q = []; for (const k of ["empid", "unit", "mobile"]) if (b[k] != null) q.push([k, T(b[k], 60)]);
  if (b.photo != null) { const v = String(b.photo); if (v && (v.length > 24000 || !/^data:image\/jpeg;base64,[A-Za-z0-9+\/]+=*$/.test(v))) throw new E("This photo cannot be used"); q.push(["photo", v]); }
  for (const [k, v] of q) await db.prepare("UPDATE y1_users SET info=json_set(info,'$." + k + "',?) WHERE id=?").bind(v, S.u.id).run(); return { me: pub(await db.prepare("SELECT * FROM y1_users WHERE id=?").bind(S.u.id).first()) };
}
// ---- phone notifications (web push without content; the phone then reads its own newest inspection) ----
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function vapid(db) {
  let r = await db.prepare("SELECT v FROM y1_kv WHERE k='vapid'").first();
  if (!r) { const k = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]), v = JSON.stringify({ pub: b64(await crypto.subtle.exportKey("raw", k.publicKey)), jwk: await crypto.subtle.exportKey("jwk", k.privateKey) }); await db.prepare("INSERT OR IGNORE INTO y1_kv(k,v) VALUES('vapid',?)").bind(v).run(); r = await db.prepare("SELECT v FROM y1_kv WHERE k='vapid'").first(); }
  return JSON.parse(r.v);
}
const PUSHOK = h => h === "fcm.googleapis.com" || h === "updates.push.services.mozilla.com" || h === "web.push.apple.com" || h.endsWith(".push.apple.com") || h.endsWith(".notify.windows.com");
const isLead = S => S.u.role === "admin" || (((S.roles[S.u.role] || {}).perms || {}).assign === "edit");
async function ntfAdd(db, name, n) { if (!name) return; const L = await kvGet(db, "ntf:" + name, []); L.unshift({ id: rnd(6), at: Date.now(), r: 0, ...n }); await kvPut(db, "ntf:" + name, L.slice(0, 60)).run(); try { const now = Date.now(), Q = (await kvGet(db, "pushq", [])).filter(x => now - (x.at || 0) < 864e5); Q.push({ id: rnd(6), at: now, name, t: n.t || "", b: n.b || "" }); await kvPut(db, "pushq", Q.slice(-100)).run(); } catch (e) {} await notify(db, name); }
const pkDay = (t = Date.now()) => new Date(t + 5 * 36e5).toISOString().slice(0, 10);
async function putRow(db, kind, id, d, by) { return db.prepare("INSERT INTO y1_recs(kind,id,seq,own,by_name,data) VALUES(?1,?2,(SELECT COALESCE(MAX(seq),0)+1 FROM y1_recs),?3,?4,?5) ON CONFLICT(kind,id) DO UPDATE SET seq=excluded.seq,own=excluded.own,by_name=excluded.by_name,data=excluded.data").bind(kind, id, kind === "ins" ? d.inspector || "" : null, by || "System", JSON.stringify(d)).run(); }
// shadow audit: from today's inspections a lead gave out, the 4 with the most trouble in the last 30 days
async function shadowFor(db, lead, send) {
  const day = pkDay(), key = "sha:" + day + ":" + lead, have = await kvGet(db, key, null); if (have && !send) return have;
  const since = Date.now() - 30 * 864e5, H = (await db.prepare("SELECT json_extract(data,'$.client') c,json_extract(data,'$.fac') f,json_extract(data,'$.result') r FROM y1_recs WHERE kind='ins' AND json_extract(data,'$.status')='Completed' AND json_extract(data,'$.deleted') IS NULL AND json_extract(data,'$.type') NOT IN ('BC','AC') AND COALESCE(json_extract(data,'$.done'),json_extract(data,'$.created'),0)>=?").bind(since).all()).results;
  const rate = k => { const m = {}; H.forEach(x => { const v = x[k] || ""; m[v] = m[v] || [0, 0]; m[v][1]++; if (x.r === "Fail") m[v][0]++; }); return m; }, C = rate("c"), F = rate("f");
  const T = (await db.prepare("SELECT data FROM y1_recs WHERE kind='ins' AND json_extract(data,'$.asg.by')=? AND json_extract(data,'$.deleted') IS NULL AND json_extract(data,'$.type') NOT IN ('BC','AC') AND json_extract(data,'$.status') IN ('Assigned','Released','In progress','Completed') AND (json_extract(data,'$.date')=? OR json_extract(data,'$.asg.at')>=?)").bind(lead, day, Date.now() - 864e5).all()).results.map(r => JSON.parse(r.data));
  const sc = T.map(d => { const c = C[d.client || ""] || [0, 0], f = F[d.fac || ""] || [0, 0], cr = c[1] ? c[0] / c[1] : 0, fr = f[1] ? f[0] / f[1] : 0; return { id: d.id, no: d.no || d.id, type: d.type, client: d.client, fac: d.fac, po: d.po, inspector: d.inspector, status: d.status, cr: Math.round(cr * 100), fr: Math.round(fr * 100), n: c[1], s: cr * 2 + fr + (c[1] ? 0 : .05) }; }).sort((a, b) => b.s - a.s).slice(0, 4);
  const out = { day, list: sc, at: Date.now() }; if (sc.length) await kvPut(db, key, out).run();
  if (send && sc.length) await ntfAdd(db, lead, { t: "Shadow audit — today's picks", b: "Shadow-audit any one of these " + sc.length + ": " + sc.map(x => x.client).join(", "), h: "#shadow" });
  return out;
}
// runs at most every 5 minutes, when someone pulls changes
async function tick(db) { try {
  const now = Date.now(), last = await kvGet(db, "tick", 0); if (now - last < 3e5) return; await kvPut(db, "tick", now).run();
  const done = await kvGet(db, "rem2h", {}), R = (await db.prepare("SELECT data FROM y1_recs WHERE kind='ins' AND json_extract(data,'$.status') IN ('Assigned','Released') AND json_extract(data,'$.deleted') IS NULL AND json_extract(data,'$.asg.at')<? AND json_extract(data,'$.asg.at')>? LIMIT 200").bind(now - 72e5, now - 3 * 864e5).all()).results.map(r => JSON.parse(r.data));
  let ch = 0; for (const d of R) { const k = d.id + "@" + d.asg.at, nm = (d.no || d.id) + " · " + d.client + " · PO " + d.po;
    // 23 Dec 2026 escalation: 2 hours → the QA and who gave it; 4 hours → also the owner (admin)
    if (!done[k]) { done[k] = now; ch++; await ntfAdd(db, d.asg.by, { t: "Inspection not started", b: nm + " — given to " + d.inspector + " 2+ hours ago, not started yet", h: "#ins-" + d.id });
      if (d.inspector && d.inspector !== d.asg.by) await ntfAdd(db, d.inspector, { t: "Please start your inspection", b: nm + " — given to you 2+ hours ago", h: "#ins-" + d.id }); }
    if (!done[k + "#4"] && d.asg.at < now - 144e5) { done[k + "#4"] = now; ch++; const A = (await db.prepare("SELECT name FROM y1_users WHERE role='admin' AND active=1").all()).results.map(x => x.name);
      for (const a2 of new Set([...A, d.asg.by].filter(Boolean))) await ntfAdd(db, a2, { t: "Still not started · 4 hours", b: nm + " — given to " + d.inspector + " 4+ hours ago, still not started", h: "#ins-" + d.id }); } }
  if (ch) { for (const k in done) if (now - done[k] > 4 * 864e5) delete done[k]; await kvPut(db, "rem2h", done).run(); }
  const day = pkDay(), hr = new Date(now + 5 * 36e5).getUTCHours();
  if (hr >= 10 && (await kvGet(db, "shaday", "")) !== day) { await kvPut(db, "shaday", day).run(); const L = (await db.prepare("SELECT DISTINCT json_extract(data,'$.asg.by') b FROM y1_recs WHERE kind='ins' AND json_extract(data,'$.asg.at')>=?").bind(now - 864e5).all()).results.map(r => r.b).filter(Boolean); for (const lead of L) await shadowFor(db, lead, true); }
} catch (e) { console.log("tick", e && e.message); } }
const ihH = async (id, iid) => { const k = await crypto.subtle.importKey("raw", enc(id), "PBKDF2", false, ["deriveBits"]); return "p1:" + hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc("yqi-ih|" + iid), iterations: 50000 }, k, 128)); }, NIDs = v => String(v || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
// what non-admins and the public QR must not see: employee IDs of the barcode team, internal audit notes
async function scrubIns(d, S, pub) {
  const adm = S && S.u.role === "admin"; if (adm && !pub) return d;
  const t = d.bc && d.bc.team; if (t) { d.bc = { ...d.bc, team: { ...t } }; for (const k of ["qc", "op"]) { const m = t[k]; if (m && m.id) { d.bc.team[k] = { n: m.n, ih: String(m.ih || "").startsWith("p1:") ? m.ih : await ihH(NIDs(m.id), d.id) }; } } }
  const cs = d.data && d.data.cs; if (cs && Array.isArray(cs.probs)) cs.probs = cs.probs.map(p => p && p.by && p.by.id ? { ...p, by: { n: p.by.n, role: p.by.role } } : p);
  if (Array.isArray(d.log)) d.log = d.log.map(l => Array.isArray(l) && typeof l[0] === "string" ? [l[0].replace(/(alarm stopped by [^()]+?) \([^)]*\)/g, "$1"), ...l.slice(1)] : l);
  if (pub || (S && S.u.role === "customer")) { delete d.shadow; delete d.asg; if (d.fix) d.fix = d.fix.map(x => ({ at: x.at })); } delete d.reopen; if (pub) { delete d.cmts; delete d.acts; }
  return d;
}
async function invGet(db, t) { if (!/^[a-f0-9]{24}$/.test(t)) return null; const iv = await kvGet(db, "inv:" + t, null); if (!iv || iv.off || iv.exp < Date.now() || (iv.max && (iv.used || 0) >= iv.max)) return null; return iv; }
async function notify(db, name) {
  try {
    let p = await db.prepare("SELECT p.uid,p.ep FROM y1_push p JOIN y1_users u ON u.id=p.uid WHERE u.name=? AND u.active=1").bind(name).first();
    // 22 Dec 2026: an inspection given to someone's YQI name reaches the phone of the account that signed in with that name, unless that exact name is someone else's own sign-in
    if (!p) { const ex = await db.prepare("SELECT username,info FROM y1_users WHERE name=? AND active=1").bind(name).first(), xi = ex ? JSON.parse(ex.info || "{}") : {}; if (!(ex && (xi.yqi || xi.email || String(ex.username).includes("@")))) p = await db.prepare("SELECT p.uid,p.ep FROM y1_push p JOIN y1_users u ON u.id=p.uid WHERE (json_extract(u.info,'$.yqn')=? OR u.name LIKE ? ESCAPE '!') AND u.active=1 ORDER BY p.at DESC").bind(name, name.replace(/[!%_]/g, "!$&") + " · %").first(); }
    if (!p) return;
    const v = await vapid(db), e = o => b64(enc(JSON.stringify(o))), j = e({ typ: "JWT", alg: "ES256" }) + "." + e({ aud: new URL(p.ep).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: "https://yqi-app.pages.dev" });
    const k = await crypto.subtle.importKey("jwk", v.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]), g = b64(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, k, enc(j)));
    const r = await fetch(p.ep, { method: "POST", headers: { authorization: "vapid t=" + j + "." + g + ", k=" + v.pub, ttl: "86400", urgency: "high" } }); if (r.status === 404 || r.status === 410) await db.prepare("DELETE FROM y1_push WHERE uid=? AND ep=?").bind(p.uid, p.ep).run(); else if (!r.ok) console.log("push", r.status);
  } catch (e) { console.log("push", e && e.message); }
}
// ---- users ----
const usersList = async db => (await db.prepare("SELECT * FROM y1_users ORDER BY lname").all()).results.filter(u => { try { return !JSON.parse(u.info || "{}").gone; } catch (e) { return true; } }).map(u => { const o = pub(u); delete o.photo; return o; });
async function editUser(db, S, id, b) {
  const u = await db.prepare("SELECT * FROM y1_users WHERE id=?").bind(id).first(); if (!u) throw new E("User not found", 404); const adm = S.u.role === "admin"; if (u.role === "admin" && !adm) throw new E("Only an admin can change an admin", 403);
  const info = JSON.parse(u.info), q = [], self = u.id === S.u.id, kill = () => q.push(db.prepare("DELETE FROM y1_sessions WHERE uid=? AND h<>?").bind(id, S.h), db.prepare("DELETE FROM y1_push WHERE uid=?").bind(id));
  if (b.reject) { if (!u.pending) throw new E("Only a waiting request can be rejected"); q.push(db.prepare("DELETE FROM y1_users WHERE id=? AND pending=1").bind(id)); }
  if (b.password != null) { delete info.resetReq; delete info.resetNote; q.push(db.prepare("DELETE FROM y1_keys WHERE uid=?").bind(id), db.prepare("UPDATE y1_users SET pw=? WHERE id=?").bind(await mkpw(b.password), id)); kill(); }
  if (b.freePhone) { delete info.blocked; delete info.dev; q.push(db.prepare("DELETE FROM y1_keys WHERE uid=?").bind(id), db.prepare("DELETE FROM y1_sessions WHERE uid=? AND h<>?").bind(id, S.h), db.prepare("DELETE FROM y1_push WHERE uid=?").bind(id)); }
  if (b.dismissReset) { delete info.resetReq; delete info.resetNote; }
  if (b.gone) { if (!adm) throw new E("Only the owner can delete an account", 403); if (self) throw new E("You cannot delete yourself"); info.gone = Date.now(); q.push(db.prepare("UPDATE y1_users SET active=0, pending=0 WHERE id=?").bind(id)); kill(); }
  if (b.active != null) { if (self && !b.active) throw new E("You cannot disable yourself"); q.push(db.prepare("UPDATE y1_users SET active=?, pending=CASE WHEN ?=1 THEN 0 ELSE pending END WHERE id=?").bind(b.active ? 1 : 0, b.active ? 1 : 0, id)); if (!b.active) kill(); }
  if (b.role != null) { if (!S.roles[b.role] || (b.role === "admin" && !adm)) throw new E("This role cannot be given", 403); if (self) throw new E("You cannot change your own role"); q.push(db.prepare("UPDATE y1_users SET role=? WHERE id=?").bind(b.role, id)); }
  if (b.profile) { for (const k of ["empid", "unit", "email", "mobile"]) if (b.profile[k] != null) info[k] = T(b.profile[k]); if (b.profile.yqi != null) { if (!adm) throw new E("Only an admin can link a YQI login", 403); info.yqi = uname(b.profile.yqi); kill(); } if (b.profile.brands != null) { info.brands = BR(b.profile.brands); kill(); } }
  if (b.fix != null) { if (!isOwnerU(S.u)) throw new E("Only the owner can give this right", 403); if (b.fix) info.fix = 1; else delete info.fix; }
  if (b.fix != null || b.profile || b.freePhone || b.dismissReset || b.gone || b.password != null) q.push(db.prepare("UPDATE y1_users SET info=? WHERE id=?").bind(JSON.stringify(info), id)); if (q.length) await db.batch(q); return { ok: true };
}
async function saveRoles(db, S, r) {
  if (S.u.role !== "admin") throw new E("Only an admin can change roles", 403); const out = {}; for (const [k, v] of Object.entries(r || {}).slice(0, 40)) { if (!/^[\w-]{1,40}$/.test(k) || k === "admin" || k === "production" || k === "customer" || k === "__proto__" || !v) continue; out[k] = { name: T(v.name, 60) || k, field: !!v.field, scope: v.scope === "all" ? "all" : "own", perms: Object.fromEntries(AREAS.map(a => [a, ["view", "edit"].includes((v.perms || {})[a]) ? v.perms[a] : "none"])) }; }
  for (const x of (await db.prepare("SELECT DISTINCT role FROM y1_users").all()).results) if (!["admin", "production", "customer"].includes(x.role) && !out[x.role]) throw new E("A role that users still have cannot be removed", 409);
  await db.prepare("INSERT INTO y1_kv(k,v) VALUES('roles',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(JSON.stringify(out)).run(); return { ok: true, roles: fillR({ ...ROLES0, ...out, admin: ROLES0.admin, production: ROLES0.production, customer: ROLES0.customer }) };
}
// ---- QA Release Note: made only for a passed inspection; its QR opens the report for anyone, read only ----
const relNew = async (db, by, prev) => { const n = (+(await kvGet(db, "relno", 0)) || 0) + 1; await kvPut(db, "relno", n).run(); return { no: "QRN-" + String(new Date(Date.now() + 5 * 36e5).getUTCFullYear()).slice(2) + "-" + String(n).padStart(5, "0"), tok: rnd(16), at: Date.now(), by, erp: {}, ...(prev ? { prev } : {}) }; };
async function relAct(db, S, id, b) {
  if (S.u.role === "customer") throw new E("Your role cannot do this", 403);
  const o = await db.prepare("SELECT own,data FROM y1_recs WHERE kind='ins' AND id=?").bind(id).first(); if (!o) throw new E("Inspection not found", 404);
  const d = JSON.parse(o.data), office = S.can("inspections", "edit") || S.can("assign", "edit"), a = b && b.act; let R = d.rel || null;
  const prod = S.u.role === "production" && d.offer && d.offer.uid === S.u.id; // production that offered these goods may write the ERP transfer numbers
  if (!office && !(S.names || [S.me.name]).includes(o.own) && !(prod && a === "erp")) throw new E("Your role cannot do this", 403);
  if (a === "make") {
    if (d.status !== "Completed" || d.result !== "Pass" || d.deleted) throw new E("Only a passed inspection gets a release note", 409); if (!["FRI", "RFRI", "PFRI"].includes(String(d.type || "").toUpperCase())) throw new E("A release note is made only for FRI, Re-FRI and Pre-final (PFRI) inspections", 409);
    if (!R || R.cancel) R = d.rel = await relNew(db, S.me.name, d.rel && d.rel.cancel ? d.rel.no : "");
  } else {
    if (!R || R.cancel) throw new E("This inspection has no valid release note", 409);
    if (a === "erp") { if (R.recv) throw new E("Already received", 409); R.erp = R.erp || {}; for (const [k, v] of Object.entries((b && b.erp) || {}).slice(0, 300)) if ((d.items || []).some(x => x.id === k)) { const t = T(v, 40); if (t) R.erp[k] = t; else delete R.erp[k]; } }
    else if (a === "recv") { if (!office) throw new E("Only Quality Management or the warehouse can do this", 403); if (R.recv) throw new E("Already received", 409); R.recv = { by: S.me.name, at: Date.now() }; }
    else if (a === "cancel") { if (!office) throw new E("Only Quality Management can cancel", 403); if (R.recv) throw new E("Goods are already received", 409); R.cancel = { by: S.me.name, at: Date.now(), why: T(b.why, 200) }; }
    else throw new E("Not valid");
  }
  const r = await db.prepare("UPDATE y1_recs SET seq=(SELECT COALESCE(MAX(seq),0)+1 FROM y1_recs),data=? WHERE kind='ins' AND id=? RETURNING seq").bind(JSON.stringify(d), id).first();
  return { ok: true, rel: d.rel, seq: r.seq, now: Date.now() };
}
// dummy reports: marked dummy everywhere, only an admin makes or removes them
async function demo(db, S, b) {
  if (S.u.role !== "admin") throw new E("Only an admin can do this", 403);
  const put = (kind, id, d) => db.prepare("INSERT INTO y1_recs(kind,id,seq,own,by_name,data) VALUES(?1,?2,(SELECT COALESCE(MAX(seq),0)+1 FROM y1_recs),?3,?4,?5) ON CONFLICT(kind,id) DO UPDATE SET seq=excluded.seq,own=excluded.own,by_name=excluded.by_name,data=excluded.data").bind(kind, id, kind === "ins" ? d.inspector || "" : null, S.me.name, JSON.stringify(d)).run();
  if (!b) { const L = (await db.prepare("SELECT kind,id,data FROM y1_recs WHERE kind IN ('ins','po') AND json_extract(data,'$.dummy')=1 AND json_extract(data,'$.deleted') IS NOT 1").all()).results; for (const r of L) { const d = JSON.parse(r.data); d.deleted = true; if (d.rel && !d.rel.cancel) d.rel.cancel = { by: S.me.name, at: Date.now(), why: "Dummy report removed" }; await put(r.kind, r.id, d); } return { ok: true, removed: L.filter(r => r.kind === "ins").length }; }
  const po = b.po || {}, L = Array.isArray(b.ins) ? b.ins.slice(0, 10) : [];
  if (!po.dummy || !/^DUMMY-/.test(po.po || "") || !L.length || L.some(d => !d || !d.dummy || !/^INS-\d\d-DUMMY-[A-Z]{2,6}$/.test(d.id || "") || d.po !== po.po || JSON.stringify(d).length > 3e5)) throw new E("Not valid");
  await put("po", po.po, po);
  for (const d of L) { const o = await db.prepare("SELECT data FROM y1_recs WHERE kind='ins' AND id=?").bind(d.id).first(), old = o && JSON.parse(o.data); d.status = ["Aborted", "In progress"].includes(d.status) ? d.status : "Completed"; delete d.deleted; if (d.status !== "Completed") { delete d.result; delete d.done; } d.qr = d.status !== "Completed" ? undefined : old && old.qr && !old.deleted ? old.qr : { tok: rnd(16), at: Date.now() }; if (!d.qr) delete d.qr; d.rel = d.status !== "Completed" ? undefined : old && old.rel && !old.rel.cancel && !old.deleted ? old.rel : d.result === "Pass" && ["FRI", "RFRI", "PFRI"].includes(String(d.type || "").toUpperCase()) ? await relNew(db, d.inspector || S.me.name, "") : undefined; if (!d.rel) delete d.rel; await put("ins", d.id, d); }
  return { ok: true, made: L.length };
}
async function qrMake(db, S, id) { // QR for a report that was completed before v1.47
  const o = await db.prepare("SELECT own,data FROM y1_recs WHERE kind='ins' AND id=?").bind(id).first(); if (!o) throw new E("Inspection not found", 404);
  const d = JSON.parse(o.data), office = S.can("inspections", "edit") || S.can("assign", "edit") || S.can("inspections");
  if (!(office || o.own === S.me.name || (S.u.role === "production" && d.offer && d.offer.uid === S.u.id))) throw new E("Your role cannot do this", 403);
  if (d.status !== "Completed" || d.deleted) throw new E("Only a completed report gets a QR", 409);
  if (!d.qr) { d.qr = { tok: rnd(16), at: Date.now() }; await db.prepare("UPDATE y1_recs SET seq=(SELECT COALESCE(MAX(seq),0)+1 FROM y1_recs),data=? WHERE kind='ins' AND id=?").bind(JSON.stringify(d), id).run(); }
  return { ok: true, qr: d.qr };
}
async function pubGet(db, tok, ph, ip) {
  await slow(db, "pub:" + ip, 900, 36e5);
  const r = await db.prepare("SELECT data FROM y1_recs WHERE kind='ins' AND (json_extract(data,'$.rel.tok')=?1 OR json_extract(data,'$.qr.tok')=?1)").bind(tok).first(); if (!r) throw new E("This QR is not valid", 404);
  const isQr = (JSON.parse(r.data).qr || {}).tok === tok; if (isQr) { const z = JSON.parse(r.data); if (z.deleted || z.status !== "Completed") throw new E("This report is not available any more", 404); }
  if (ph) { if (!r.data.includes('"' + ph + '"')) throw new E("Photo not found", 404); const f = await db.prepare("SELECT type,data FROM y1_photos WHERE id=?").bind(ph).first(); if (!f || !/^image\//.test(f.type)) throw new E("Photo not found", 404); return new Response(new Uint8Array(f.data), { headers: { "content-type": f.type, "cache-control": "public, max-age=86400", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'" } }); }
  const d = JSON.parse(r.data), p = d.po ? await db.prepare("SELECT data FROM y1_recs WHERE kind='po' AND id=?").bind(d.po).first() : null, c = await cfgMain(db), cfg = {};
  for (const k of ["orgName", "lists", "rules", "forms", "qs", "wfs", "progs", "typesOff", "relTo", "upd"]) if (c[k] !== undefined) cfg[k] = c[k];
  await scrubIns(d, null, true); delete d.log; delete d.offer; if (d.rel) { d.rel = { ...d.rel }; if (isQr) delete d.rel.tok; } if (d.qr) d.qr = isQr ? { ...d.qr } : null; if (!d.qr) delete d.qr;
  return J({ ins: d, po: p ? JSON.parse(p.data) : null, cfg, kind: isQr ? "report" : "note", valid: isQr ? true : d.status === "Completed" && d.result === "Pass" && !d.deleted && !!d.rel && !d.rel.cancel, now: Date.now() });
}
// ---- 28 Dec 2026: where every YQI account is signed in (the owner's "Signed-in devices"). Each browser or phone app keeps its own
// device id (yqi_did) and tells this server, on opening and every few minutes, which account is in use there. The server adds what it
// sees itself (internet address, city, internet company, browser). Only the owner reads the list and signs a device out or blocks it.
// A browser cannot read a computer's Windows name: a computer gets the name typed at Floor sign-in or the name the owner gives it.
const DEVOUT = 30 * 60e3, DEVQ = s => /^d[0-9a-f]{32}$/.test(String(s || "")) ? String(s) : "";
const devUA = h => { h = String(h || ""); const os = /Windows NT 10\.0/.test(h) ? "Windows 10/11" : /Windows NT 6\.[123]/.test(h) ? "Windows 7/8" : /Windows/.test(h) ? "Windows" : /Android ([\d.]+)/.test(h) ? "Android " + RegExp.$1 : /iPhone|iPad/.test(h) ? (/iPad/.test(h) ? "iPad" : "iPhone") : /Mac OS X/.test(h) ? "Mac" : /CrOS/.test(h) ? "Chromebook" : /Linux/.test(h) ? "Linux" : "";
  const br = /Edg\/(\d+)/.test(h) ? "Edge " + RegExp.$1 : /OPR\/(\d+)/.test(h) ? "Opera " + RegExp.$1 : /SamsungBrowser\/(\d+)/.test(h) ? "Samsung Internet " + RegExp.$1 : /Firefox\/(\d+)/.test(h) ? "Firefox " + RegExp.$1 : /; wv\)/.test(h) ? "YQI phone app" : /Chrome\/(\d+)/.test(h) ? "Chrome " + RegExp.$1 : /Safari\//.test(h) ? "Safari" : "";
  const md = /Android [\d.]+; ([^;)]+?)(?: Build|\))/.exec(h), model = md && !/^(K|wv)$/.test(md[1].trim()) ? md[1].trim() : "";
  const phone = /Mobile|iPhone|Android/.test(h) && !/iPad|Tablet/.test(h);
  return { os, br, model: T(model, 40), phone }; };
const devCan = async (db, req) => { const tok = (req.headers.get("authorization") || "").replace(/^Bearer /, ""), fb = tok.length < 4000 && tok.split(".").length === 3 ? await yqFb(tok).catch(() => null) : null; if (!fb || !fb.email) throw new E("Please sign in to YQI again", 401); if (fb.email !== YQ_OWNER) throw new E("Only the YQI owner can see and change devices", 403); return fb; };
const devKind = u => !u ? "email" : u.role === "production" ? "floor" : u.role === "accinsp" && /@floors\.yqi$/.test(u.username || "") ? "acc" : "qa";
// the QA sign-ins (y1_sessions) that a device row stands for
const devSess = r => [r && r.sh, r && r.qh].filter(h => /^[0-9a-f]{64}$/.test(String(h || "")));
async function devKill(db, rows) { const H = [...new Set(rows.flatMap(devSess))]; for (let i = 0; i < H.length; i += 50) { const P = H.slice(i, i + 50); await db.prepare("DELETE FROM y1_sessions WHERE h IN (" + P.map(() => "?").join() + ")").bind(...P).run(); } return H.length; }
// sign-outs and blocks wait up to 30 minutes on a device that is still uploading, then its sign-ins are removed anyway
async function devTidy(db) { const now = Date.now(), L = (await db.prepare("SELECT * FROM y1_dev WHERE st IN ('out','blk') AND (sh IS NOT NULL OR qh IS NOT NULL) AND (stat<?1 OR seen<?2)").bind(now - DEVOUT, now - 10 * 60e3).all()).results || [];
  if (!L.length) return; await devKill(db, L); await db.batch(L.map(r => db.prepare("UPDATE y1_dev SET sh=NULL, qh=NULL, st=CASE WHEN st='out' THEN 'done' ELSE st END WHERE did=? AND acct=?").bind(r.did, r.acct))); }
const devBlocks = async db => { const [a, d] = await Promise.all([kvGet(db, "blkacct", {}), kvGet(db, "blkdev", {})]); return { a: a || {}, d: d || {} }; };
async function devPing(db, req, ip) {
  const b = await req.json().catch(() => ({})), did = DEVQ(b.did); if (!did) throw new E("Not valid");
  await slow(db, "dp:" + did, 120, 6e5);
  const tok = (req.headers.get("authorization") || "").replace(/^Bearer /, ""); let acct = "", name = "", uid = null, sh = null, qh = null, kind = "email";
  if (tok.split(".").length === 3 && tok.length < 4000) { const fb = await yqFb(tok).catch(() => null); if (!fb || !fb.email) throw new E("Please sign in to YQI again", 401); acct = fb.email; name = T(b.nm || fb.name || "", 80);
    const qt = typeof b.qt === "string" && b.qt.length < 200 ? b.qt : ""; if (qt) { const q = await db.prepare("SELECT s.h, u.id, u.username, u.info FROM y1_sessions s JOIN y1_users u ON u.id=s.uid WHERE s.h=?").bind(await sha(qt)).first(); if (q) { let i = {}; try { i = JSON.parse(q.info || "{}"); } catch (e) {} if ([q.username, i.yqi, i.email].map(x => String(x || "").toLowerCase()).includes(acct)) { qh = q.h; uid = q.id; } } } }
  else { const S = await auth(db, tok);
    // the sign-in is gone: tell the screen why when the owner ended it (signed out, device or account blocked), so it does not just say "sign in again"
    if (!S) { const B0 = await devBlocks(db), r0 = await db.prepare("SELECT acct, st, stat FROM y1_dev WHERE did=? ORDER BY stat DESC LIMIT 1").bind(did).first(); if (B0.d[did] || (r0 && r0.st === "blk")) return { act: "blkdev", wait: 0 }; if (r0 && B0.a[r0.acct]) return { act: "blkacct", wait: 0 }; if (r0 && r0.st === "done" && r0.stat && Date.now() - r0.stat < DAY) return { act: "out", wait: 0 }; throw new E("Please log in again", 401); } if (S.ro) return { act: "" }; acct = String(S.u.username || "").toLowerCase(); name = T(S.u.name, 80); uid = S.u.id; kind = devKind(S.u); if (kind === "qa") { kind = "email"; let i = {}; try { i = JSON.parse(S.u.info || "{}"); } catch (e) {} acct = String(i.yqi || i.email || acct).toLowerCase(); qh = S.h; } else sh = S.h; }
  if (!acct) throw new E("Not valid");
  const now = Date.now(), cf = req.cf || {}, ua = T(req.headers.get("user-agent"), 400), U = devUA(ua), place = [cf.city, cf.region, cf.country].filter(Boolean).map(x => T(x, 40)).join(", "), isp = T(cf.asOrganization, 60);
  const B = await devBlocks(db), r = await db.prepare("SELECT * FROM y1_dev WHERE did=? AND acct=?").bind(did, acct).first(), uns = Math.max(0, Math.min(99999, +b.uns || 0));
  const blk = acct !== YQ_OWNER && (B.a[acct] ? "blkacct" : B.d[did] ? "blkdev" : r && r.st === "blk" ? "blkdev" : ""), out = r && r.st === "out" ? "out" : "";
  if (blk || out) { const wait = uns > 0 && r && r.stat && now - r.stat < DEVOUT; const cur = { ...(r || {}), sh: sh || (r && r.sh), qh: qh || (r && r.qh) };
    if (!wait) { await devKill(db, [cur]); if (r) await db.prepare("UPDATE y1_dev SET sh=NULL, qh=NULL, seen=?3, st=CASE WHEN st='out' THEN 'done' ELSE st END WHERE did=?1 AND acct=?2").bind(did, acct, now).run(); }
    else if (r) await db.prepare("UPDATE y1_dev SET seen=?3, sh=COALESCE(sh,?4), qh=COALESCE(qh,?5) WHERE did=?1 AND acct=?2").bind(did, acct, now, sh, qh).run();
    return { act: blk || out, wait: wait ? uns : 0, who: blk === "blkacct" ? "account" : "device" }; }
  // the same browser signed in again (new sign-in): the earlier one of this device is not counted any more
  if (r && sh && r.sh && r.sh !== sh) await db.prepare("DELETE FROM y1_sessions WHERE h=? AND uid=?").bind(r.sh, uid).run();
  let ips = []; try { ips = JSON.parse((r && r.ips) || "[]"); } catch (e) {} if (!ips.length || ips[0].ip !== ip) { ips.unshift({ ip: T(ip, 64), pl: place, isp, at: now }); ips = ips.slice(0, 12); } else ips[0].to = now;
  const app = ["web", "apk", "stg"].includes(b.app) ? b.app : "web", site = T(b.site, 60), scr = T(b.scr, 20), tz = T(b.tz, 50), lang = T(b.lang, 20), pn = T(b.pn, 40), on = now - ((r && r.seen) || 0);
  if (r && r.st !== "done" && on < 60e3 && r.ip === ip && (!sh || r.sh === sh) && (!qh || r.qh === qh) && (!pn || r.plabel === pn)) return { act: "", label: r.label || r.plabel || "" };
  await db.prepare("INSERT INTO y1_dev(did,acct,kind,name,uid,sh,qh,ip,place,isp,ua,os,br,model,phone,app,site,scr,tz,lang,plabel,at,seen,ips,st) VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18,?19,?20,?21,?22,?22,?23,'')" +
    " ON CONFLICT(did,acct) DO UPDATE SET kind=excluded.kind, name=CASE WHEN excluded.name<>'' THEN excluded.name ELSE name END, uid=COALESCE(excluded.uid,uid), sh=COALESCE(excluded.sh,sh), qh=COALESCE(excluded.qh,qh), ip=excluded.ip, place=excluded.place, isp=excluded.isp, ua=excluded.ua, os=excluded.os, br=excluded.br, model=excluded.model, phone=excluded.phone, app=excluded.app, site=excluded.site, scr=excluded.scr, tz=excluded.tz, lang=excluded.lang, plabel=CASE WHEN excluded.plabel<>'' THEN excluded.plabel ELSE plabel END, seen=excluded.seen, ips=excluded.ips, st=CASE WHEN st='done' THEN '' ELSE st END, at=CASE WHEN st='done' THEN excluded.at ELSE at END")
    .bind(did, acct, kind, name, uid, sh, qh, T(ip, 64), place, isp, ua, U.os, U.br, U.model, U.phone ? 1 : 0, app, site, scr, tz, lang, pn, now, JSON.stringify(ips)).run();
  if (Math.random() < 0.02) await devTidy(db).catch(() => {});
  return { act: "", label: (r && r.label) || pn || "" };
}
// a floor computer signing in: the same browser's old sign-in is let go first; blocked devices and accounts are refused
async function devLogin(db, u, b) { const did = DEVQ(b && b.did), acct = String(u.username || "").toLowerCase(), B = await devBlocks(db); let ac = acct; try { const i = JSON.parse(u.info || "{}"); ac = String(i.yqi || i.email || acct).toLowerCase(); } catch (e) {}
  if (u.role !== "admin" && (B.a[acct] || B.a[ac])) throw new E("This account is blocked by the YQI owner.", 403);
  if (did && u.role !== "admin" && B.d[did]) throw new E("This device is blocked by the YQI owner. YQI cannot be used on it.", 403);
  if (did && u.role === "production") { const r = await db.prepare("SELECT sh FROM y1_dev WHERE did=? AND acct=?").bind(did, acct).first(); if (r && r.sh) await db.prepare("DELETE FROM y1_sessions WHERE h=? AND uid=?").bind(r.sh, u.id).run(); }
  return did; }
// which computers hold a floor's 2 places (for the sign-in page and the owner)
async function devHolders(db, u) { const now = Date.now(), L = (await db.prepare("SELECT s.h, s.exp, d.label, d.plabel, d.os, d.br, d.seen, d.st FROM y1_sessions s LEFT JOIN y1_dev d ON d.sh=s.h WHERE s.uid=? AND s.exp>?").bind(u.id, now).all()).results || [];
  return L.filter(x => !["out", "blk"].includes(x.st)); }
async function devList(db, req) { await devCan(db, req); await devTidy(db).catch(() => {}); const now = Date.now();
  const rows = ((await db.prepare("SELECT did,acct,kind,name,uid,sh IS NOT NULL AS hs,qh IS NOT NULL AS hq,ip,place,isp,ua,os,br,model,phone,app,site,scr,tz,lang,label,plabel,at,seen,ips,st,stby,stat FROM y1_dev WHERE seen>? OR st IN ('out','blk') ORDER BY seen DESC LIMIT 3000").bind(now - 180 * DAY).all()).results || []).map(r => { try { r.ips = JSON.parse(r.ips || "[]"); } catch (e) { r.ips = []; } return r; });
  // floors and accessories users: their sign-ins from before this list existed (no device details), so the owner can let them go
  const old = ((await db.prepare("SELECT s.h, s.exp, u.id uid, u.username, u.name, u.role FROM y1_sessions s JOIN y1_users u ON u.id=s.uid WHERE s.exp>?1 AND u.username LIKE '%@floors.yqi' AND NOT EXISTS (SELECT 1 FROM y1_dev d WHERE d.sh=s.h)").bind(now).all()).results || []).map(x => ({ h: x.h, made: x.exp - (x.exp - now > 400 * DAY ? 3650 : 60) * DAY, uid: x.uid, acct: String(x.username).toLowerCase(), name: x.name, kind: x.role === "production" ? "floor" : "acc" }));
  const B = await devBlocks(db), ipn = await kvGet(db, "ipnames", {}); return { rows, old, blkacct: B.a, blkdev: B.d, ipnames: ipn || {}, now, ip: T(req.headers.get("cf-connecting-ip") || "", 64) }; }
async function devAct(db, req) { const fb = await devCan(db, req), b = await req.json().catch(() => ({})), a = String(b.act || ""), did = DEVQ(b.did), acct = T(b.acct, 120).toLowerCase(), now = Date.now(), by = T(fb.name || fb.email, 80);
  const me = DEVQ(b.me), row = did && acct ? await db.prepare("SELECT * FROM y1_dev WHERE did=? AND acct=?").bind(did, acct).first() : null;
  if (["out", "blk", "unblk", "name", "forget"].includes(a) && !row) throw new E("This device is not in the list any more", 404);
  if (["out", "blk", "blkdev"].includes(a) && did && did === me) throw new E("This is the device you are using now. Sign out here with Sign out.");
  if ((a === "blkacct" || a === "blk") && acct === YQ_OWNER) throw new E("Your own account cannot be blocked");
  const fresh = r => r && now - (r.seen || 0) < 10 * 60e3;
  if (a === "out" || a === "blk") { const st = a === "out" ? "out" : "blk"; if (!fresh(row)) { await devKill(db, [row]); await db.prepare("UPDATE y1_dev SET st=?3, stby=?4, stat=?5, sh=NULL, qh=NULL WHERE did=?1 AND acct=?2").bind(did, acct, st === "out" ? "done" : "blk", by, now).run(); return { ok: true, now: true }; }
    await db.prepare("UPDATE y1_dev SET st=?3, stby=?4, stat=?5 WHERE did=?1 AND acct=?2").bind(did, acct, st, by, now).run(); return { ok: true, now: false }; }
  if (a === "unblk") { await db.prepare("UPDATE y1_dev SET st='done', stby=?3, stat=?4 WHERE did=?1 AND acct=?2 AND st='blk'").bind(did, acct, by, now).run(); return { ok: true }; }
  if (a === "blkdev" || a === "unblkdev") { if (!did) throw new E("Not valid"); const D = await kvGet(db, "blkdev", {}); if (a === "blkdev") { const L = (await db.prepare("SELECT * FROM y1_dev WHERE did=?").bind(did).all()).results || []; if (L.some(r => r.acct === YQ_OWNER)) throw new E("Your own account was used on this device. Sign it out instead, or block only the other account on it.");
      D[did] = { at: now, by, label: T(b.label, 60) }; await kvPut(db, "blkdev", D).run(); const old = L.filter(r => !fresh(r)); if (old.length) await devKill(db, old); await db.batch(L.map(r => db.prepare("UPDATE y1_dev SET st='blk', stby=?2, stat=?3" + (fresh(r) ? "" : ", sh=NULL, qh=NULL") + " WHERE did=?1 AND acct=?4").bind(did, by, now, r.acct))); return { ok: true }; }
    delete D[did]; await kvPut(db, "blkdev", D).run(); await db.prepare("UPDATE y1_dev SET st='done', stby=?2, stat=?3 WHERE did=?1 AND st='blk'").bind(did, by, now).run(); return { ok: true }; }
  if (a === "blkacct" || a === "unblkacct") { if (!acct) throw new E("Not valid"); const A = await kvGet(db, "blkacct", {});
    if (a === "blkacct") { A[acct] = { at: now, by, name: T(b.name, 80) }; await kvPut(db, "blkacct", A).run(); const U = (await db.prepare("SELECT id FROM y1_users WHERE lower(username)=?1 OR lower(json_extract(info,'$.yqi'))=?1 OR lower(json_extract(info,'$.email'))=?1").bind(acct).all()).results || [];
      // the account's QA and floor sign-ins end at once on every device; open screens are told on their next check (within 5 minutes)
      for (const u of U) await db.prepare("DELETE FROM y1_sessions WHERE uid=?").bind(u.id).run(); await db.prepare("UPDATE y1_dev SET st='blk', stby=?2, stat=?3, sh=NULL, qh=NULL WHERE acct=?1").bind(acct, by, now).run(); return { ok: true }; }
    delete A[acct]; await kvPut(db, "blkacct", A).run(); await db.prepare("UPDATE y1_dev SET st='done', stby=?2, stat=?3 WHERE acct=?1 AND st='blk'").bind(acct, by, now).run(); return { ok: true }; }
  if (a === "name") { await db.prepare("UPDATE y1_dev SET label=? WHERE did=?").bind(T(b.label, 40), did).run(); return { ok: true }; }
  if (a === "forget") { if (row.st === "blk") throw new E("Unblock it first"); await devKill(db, [row]); await db.prepare("DELETE FROM y1_dev WHERE did=? AND acct=?").bind(did, acct).run(); return { ok: true }; }
  if (a === "ipname") { const ipx = T(b.ip, 64); if (!ipx) throw new E("Not valid"); const N = await kvGet(db, "ipnames", {}); const nm = T(b.label, 40); if (nm) N[ipx] = nm; else delete N[ipx]; await kvPut(db, "ipnames", N).run(); return { ok: true, ipnames: N }; }
  if (a === "oldout") { const h = String(b.h || ""); if (!/^[0-9a-f]{64}$/.test(h)) throw new E("Not valid"); const r = await db.prepare("DELETE FROM y1_sessions WHERE h=?1 AND uid IN (SELECT id FROM y1_users WHERE username LIKE '%@floors.yqi') AND NOT EXISTS (SELECT 1 FROM y1_dev d WHERE d.sh=?1) RETURNING h").bind(h).first(); return { ok: true, gone: !!r }; }
  throw new E("Not valid"); }
async function handle(req, env, u, ctx) {
  const p = u.pathname.slice(4), m = req.method, db = env.DB, ip = req.headers.get("cf-connecting-ip") || "", at = (a, b) => p === b && m === a; if (!db) throw new E("Database not connected", 503); await ready(db);
  if (at("GET", "/status")) return J({ setup: false, photos: "d1", now: Date.now() });
  if (at("POST", "/sso")) return J(await yqSso(db, req, ip));
  if (at("POST", "/viewas")) return J(await yqViewAs(db, req, ip));
  if (at("POST", "/dev/ping")) return J(await devPing(db, req, ip)); // 28 Dec 2026: signed-in devices
  if (at("GET", "/dev/list")) return J(await devList(db, req));
  if (at("POST", "/dev/act")) { const r = await devAct(db, req.clone()); try { const b = await req.json(); if (b.act !== "ipname" && b.act !== "name") await addAct(db, [{ at: Date.now(), em: YQ_OWNER, nm: "", op: "access", sec: "People", ref: T(b.acct || b.did || "", 120), txt: ({ out: "Signed out a device", blk: "Blocked an account on a device", unblk: "Unblocked an account on a device", blkdev: "Blocked a device", unblkdev: "Unblocked a device", blkacct: "Blocked an account everywhere", unblkacct: "Unblocked an account", forget: "Removed a device from the list", oldout: "Signed out an old floor sign-in" })[b.act] || "Devices", more: T([b.acct, b.label].filter(Boolean).join(" · "), 200), n: 1, dev: "" }]); } catch (e) {} return J(r); }
  if (p.startsWith("/v1/") || p.startsWith("/v2/")) return apiIn(req, db, ip, u);
  if (at("POST", "/login")) return J(await login(db, await req.json(), ip));
  if (at("POST", "/bio/new")) return J(await bioNew(db, ip));
  if (at("POST", "/bio/login")) return J(await bioLogin(db, await req.json(), u, ip));
  if (at("POST", "/signup")) { const b = await req.json(); await slow(db, "up:" + ip, 150, 36e5); const iv = b.inv ? await invGet(db, String(b.inv)) : null; if (b.inv && !iv) throw new E("This join link is not valid any more. Ask your admin for a new one.", 410); await newUser(db, b, { role: iv ? iv.role : "inspector", pending: iv ? 0 : 1, min: 6 }); if (iv) { iv.used = (iv.used || 0) + 1; iv.who = [...(iv.who || []), { n: T(b.name, 60), at: Date.now() }].slice(-50); await kvPut(db, "inv:" + b.inv, iv).run(); } return J({ ok: true, ready: !!iv }); }
  const ivm = /^\/invite\/([a-f0-9]{24})$/.exec(p); if (ivm && m === "GET") { await slow(db, "iv:" + ip, 300, 36e5); const iv = await invGet(db, ivm[1]); if (!iv) throw new E("This join link is not valid any more. Ask your admin for a new one.", 410); const R = await getRoles(db); return J({ role: iv.role, name: (R[iv.role] || {}).name || iv.role, field: !!(R[iv.role] || {}).field }); }
  if (at("POST", "/forgot")) { const b = await req.json(); await slow(db, "fg:" + ip, 60, 36e5); const x = await db.prepare("SELECT id,info FROM y1_users WHERE username=? AND pending=0").bind(uname(b.username)).first(); if (x) await db.prepare("UPDATE y1_users SET info=? WHERE id=?").bind(JSON.stringify({ ...JSON.parse(x.info), resetReq: Date.now(), resetNote: T(b.note) }), x.id).run(); return J({ ok: true }); }
  const pb = /^\/pub\/([a-f0-9]{32})(?:\/ph\/([\w-]{4,80}))?$/.exec(p);
  if (pb && m === "GET") return pubGet(db, pb[1], pb[2], ip);
  let x = /^\/photo\/([\w-]{4,80})$/.exec(p);
  const S = await auth(db, (req.headers.get("authorization") || "").replace(/^Bearer /, "") || ""); if (!S) throw new E("Please log in again", 401); S.later = p => ctx && ctx.waitUntil ? ctx.waitUntil(p) : p;
  if (S.ro && m !== "GET" && m !== "HEAD") { if (at("POST", "/logout")) { await db.prepare("DELETE FROM y1_vsess WHERE h=?").bind(S.h).run(); return J({ ok: true }); } throw new E("View only: the YQI owner is looking at this screen as this person. Nothing is saved.", 403); }
  if (p === "/invite" || p === "/invite/del") { if (S.mob || S.u.role !== "admin") throw new E("Only an admin can do this", 403); const L = await kvGet(db, "invs", []);
    if (m === "GET") { const out = []; for (const t of L) { const iv = await kvGet(db, "inv:" + t, null); if (iv && !iv.off) out.push({ tok: t, ...iv }); } return J({ list: out }); }
    if (m !== "POST") throw new E("Not found", 404); const b = await req.json();
    if (p === "/invite/del") { const iv = await kvGet(db, "inv:" + b.tok, null); if (iv) { iv.off = 1; await kvPut(db, "inv:" + b.tok, iv).run(); } await kvPut(db, "invs", L.filter(x => x !== b.tok)).run(); return J({ ok: true }); }
    const R = await getRoles(db); if (!R[b.role] || ["admin", "customer"].includes(b.role)) throw new E("Choose a role", 400);
    const tok = rnd(12), days = Math.min(90, Math.max(1, +b.days || 30)), iv = { role: b.role, by: S.me.name, at: Date.now(), exp: Date.now() + days * 864e5, max: Math.min(500, Math.max(0, +b.max || 0)), used: 0 };
    await kvPut(db, "inv:" + tok, iv).run(); await kvPut(db, "invs", [...L, tok].slice(-100)).run(); return J({ tok, ...iv }); }
  if (at("POST", "/fix")) return J(await fixRep(db, S, await req.json()));
  const rl = /^\/rel\/([\w-]{3,80})$/.exec(p); if (rl && m === "POST") return J(await relAct(db, S, rl[1], await req.json()));
  const qx = /^\/qr\/([\w-]{3,80})$/.exec(p); if (qx && m === "POST") return J(await qrMake(db, S, qx[1]));
  if (p === "/bcmreq" && m === "POST") { if (S.u.role === "customer") throw new E("Not allowed", 403); const x = await req.json(), code = String(x.code || "").replace(/[^A-Za-z0-9-]/g, "").toUpperCase().slice(0, 20); if (code.length < 2) throw new E("Lot no. missing"); const b = await kvGet(db, "bcm", { lots: {}, files: [] }); if ((b.lots || {})[code]) return J({ ok: true, have: true }); const R = (b.reqs || []).filter(r => r.code !== code); R.unshift({ code, by: S.u.name, at: Date.now(), ytm: String(x.ytm || "").slice(0, 40), des: String(x.des || "").slice(0, 80), cust: String(x.cust || "").slice(0, 80) }); await kvPut(db, "bcm", { ...b, reqs: R.slice(0, 200) }).run(); return J({ ok: true }); } if (p === "/bcm" && m === "GET") { if (S.u.role === "customer") throw new E("Not allowed", 403); const b = await kvGet(db, "bcm", { lots: {}, files: [] }); return J({ lots: b.lots || {}, files: S.u.role === "admin" || S.can("inspections", "edit") ? (b.files || []) : [], reqs: S.u.role === "admin" || S.can("inspections", "edit") ? (b.reqs || []).filter(r => !(b.lots || {})[r.code]) : [] }); }
  if (p === "/bcm" && m === "POST") { if (!(S.u.role === "admin" || S.can("inspections", "edit"))) throw new E("Only QA management can upload barcode layouts", 403); const x = await req.json(), b = await kvGet(db, "bcm", { lots: {}, files: [] }), L = b.lots || {}; let n = 0; if (S.u.role === "admin" && Array.isArray(x.remove)) for (const c of x.remove.slice(0, 500)) delete L[String(c).replace(/[^A-Za-z0-9-]/g, "").toUpperCase()]; for (const e of (Array.isArray(x.entries) ? x.entries : []).slice(0, 3000)) { const c = String(e.code || "").replace(/[^A-Za-z0-9-]/g, "").toUpperCase().slice(0, 20), fn = String(e.fn || "").replace(/[^A-Za-z0-9-]/g, "").toUpperCase().slice(0, 40); if (c.length < 2 || !fn) continue; L[c] = { fn, sku: String(e.sku || "").slice(0, 40), desc: String(e.desc || "").slice(0, 160), brand: String(e.brand || "").slice(0, 60), labels: Math.max(0, Math.round(+e.labels || 0)), lots: (Array.isArray(e.lots) ? e.lots : []).map(v => String(v).slice(0, 30)).slice(0, 60), file: String(x.file || "").slice(0, 160), at: Date.now() }; n++; } const files = [{ name: String(x.file || "upload").slice(0, 160), at: Date.now(), by: S.u.name, n, labels: Math.max(0, Math.round(+x.labels || 0)) }, ...(b.files || [])].slice(0, 100); await kvPut(db, "bcm", { lots: L, files, reqs: (b.reqs || []).filter(r => !L[r.code]) }).run(); return J({ ok: true, n, total: Object.keys(L).length }); }
  if (p === "/ol" && m === "GET") { if (S.u.role === "customer") throw new E("Not allowed", 403); return J({ meta: await kvGet(db, "ol:meta", null) }); }
  if (p === "/ol/data" && m === "GET") { if (S.u.role === "customer") throw new E("Not allowed", 403); const meta = await kvGet(db, "ol:meta", null); if (!meta) throw new E("No One Liner yet", 404); let s = ""; for (let i = 0; i < meta.parts; i++) s += await kvGet(db, "ol:p" + i, ""); const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Response(u, { headers: { "content-type": "application/octet-stream", "cache-control": "no-store" } }); }
  if (p === "/ol" && m === "PUT") { if (!(S.can("orders", "edit") || S.can("inspections", "edit"))) throw new E("Your role cannot upload the One Liner", 403); const b = await req.json(); const s = String(b.b64 || ""); if (!s || s.length > 12e6 || !/^[A-Za-z0-9+/=]+$/.test(s)) throw new E("Not valid"); const mt = b.meta || {}; const parts = Math.ceil(s.length / 800000); const st = []; for (let i = 0; i < parts; i++) st.push(kvPut(db, "ol:p" + i, s.slice(i * 800000, (i + 1) * 800000))); const meta = { name: String(mt.name || "One Liner").slice(0, 120), at: Math.min(Date.now(), +mt.at || Date.now()), open: +mt.open || 0, lines: +mt.lines || 0, by: String(S.u.name || mt.by || "").slice(0, 80), size: +mt.size || 0, parts }; st.push(kvPut(db, "ol:meta", meta)); await db.batch(st); return J({ ok: true, meta }); }
  if (p === "/demo" && (m === "POST" || m === "DELETE")) return J(await demo(db, S, m === "POST" ? await req.json() : null));
  if (x && m === "GET" && S.u.role === "customer") { const cb = JSON.stringify((JSON.parse(S.u.info).brands || []).map(v => String(v).toLowerCase().trim())), ok = await db.prepare("SELECT 1 k FROM y1_recs WHERE kind='ins' AND instr(data,?1)>0 AND json_extract(data,'$.deleted') IS NOT 1 AND (lower(trim(json_extract(data,'$.client'))) IN (SELECT value FROM json_each(?2)) OR lower(trim(json_extract(data,'$.recv'))) IN (SELECT value FROM json_each(?2))) LIMIT 1").bind('"' + x[1] + '"', cb).first(); if (!ok) throw new E("Photo not found", 404); }
  if (x && m === "GET") { const r = await db.prepare("SELECT type,data FROM y1_photos WHERE id=?").bind(x[1]).first(); if (!r) throw new E("Photo not found", 404); return new Response(new Uint8Array(r.data), { headers: { "content-type": r.type, "cache-control": "private, max-age=31536000, immutable", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'" } }); }
  if (x && m === "PUT") { const b = await req.arrayBuffer(), t = (req.headers.get("content-type") || "").split(";")[0]; const cfOk = /^cf[\w-]+$/.test(x[1]) && S.can("capa") && ["application/pdf", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/msword", "text/csv"].includes(t); if (!["image/jpeg", "image/png", "image/webp"].includes(t) && !(t === "application/pdf" && S.can("items", "edit")) && !cfOk) throw new E("Only photos, PDF, Excel or Word files", 415); if (cfOk) { const h4 = new Uint8Array(b.slice(0, 4)), sg = t === "application/pdf" ? [37, 80, 68, 70] : /openxml/.test(t) ? [80, 75, 3, 4] : /ms-excel|msword/.test(t) ? [208, 207, 17, 224] : null; if (sg && sg.some((v, i) => h4[i] !== v)) throw new E("The file type does not match its name", 415); } if (!b.byteLength || b.byteLength > 9e5) throw new E("Photo is too big", 413); await db.prepare("INSERT OR IGNORE INTO y1_photos(id,uid,type,at,data) VALUES(?,?,?,?,?)").bind(x[1], S.u.id, t, Date.now(), b).run(); return J({ ok: true }); }
  if (p === "/repack" || p.startsWith("/repack/")) return repack(req, env, p.slice(7), S);
  if (at("GET", "/yq/ins")) return J(await yqIns(db, S));
  if (at("GET", "/boot")) { const own = S.mob || S.u.role === "customer" || (S.role.scope !== "all" && S.u.role !== "admin"); return J({ me: S.me, users: S.can("users") ? await usersList(db) : S.u.role === "customer" ? [S.me] : own ? [S.me] : (await usersList(db)).filter(z => !z.pending).map(z => ({ id: z.id, username: "", name: z.name, role: z.role, active: z.active, pending: false, empid: z.empid, unit: z.unit })), ...(await recs(db, S, -1)) }); }
  if (p === "/offer" || p.startsWith("/offer/") || p.startsWith("/po/")) { if (S.u.role !== "production" && !S.can("assign", "edit")) throw new E("Only production can offer", 403); if (at("POST", "/offer")) return J(await offer(db, S, await req.json())); if (at("POST", "/offer/used")) return J(await usedOf(db, (await req.json()).pos)); if (m === "DELETE") return J(await unoffer(db, S, decodeURIComponent(p.slice(7)))); if (m === "GET") { const r = await db.prepare("SELECT data FROM y1_recs WHERE kind='po' AND id=?").bind(decodeURIComponent(p.slice(4))).first(), d = r && JSON.parse(r.data); const w = d && !d.deleted ? await packFree(db, d) : null; return J(d && !d.deleted ? { po: d.po, client: d.client, style: d.style, items: d.items, cancel: d.cancel, ready: w && { qty: w.qty, cartons: w.cartons, total: w.total, next: w.next, hrs: w.hrs }, readyItems: w && w.items } : {}); } }
  if (at("POST", "/bio/add")) return J(await bioAdd(db, S, await req.json(), u));
  if (at("POST", "/bio/off")) { await db.prepare("DELETE FROM y1_keys WHERE uid=? AND id=?").bind(S.u.id, T((await req.json()).id, 700)).run(); return J({ ok: true }); }
  if (p === "/webhooks" || p.startsWith("/webhooks/")) return J(await hookApi(db, S, p, m, req));
  if (at("GET", "/usage")) return J(await usage(db, S));
  if (p === "/apikeys" || p.startsWith("/apikeys/")) return J(await apiKeys(db, S, p, m, req));
  if (at("POST", "/me")) return J(await saveMe(db, S, await req.json()));
  if (at("GET", "/pushkey")) return J({ key: (await vapid(db)).pub });
  if (at("POST", "/push")) { const ep = String((await req.json()).endpoint || ""); let o; try { o = new URL(ep); } catch { throw new E("Not valid"); } if (!S.mob || o.protocol !== "https:" || o.port || !PUSHOK(o.hostname) || ep.length > 1000) throw new E("Not valid"); await db.batch([db.prepare("DELETE FROM y1_push WHERE ep=?").bind(ep), db.prepare("INSERT INTO y1_push(uid,ep,at) VALUES(?,?,?) ON CONFLICT(uid) DO UPDATE SET ep=excluded.ep,at=excluded.at").bind(S.u.id, ep, Date.now())]); return J({ ok: true }); }
  if (at("POST", "/pushq/take")) { if (!isLead(S)) return J({ list: [] }); const Q = (await kvGet(db, "pushq", [])).filter(x => Date.now() - (x.at || 0) < 864e5); if (Q.length) await kvPut(db, "pushq", []).run(); return J({ list: Q }); }
  if (at("GET", "/ntf")) { const NL = []; for (const nn of (S.names || [S.me.name])) NL.push(...await kvGet(db, "ntf:" + nn, [])); NL.sort((a, b) => (b.at || 0) - (a.at || 0)); return J({ list: NL.slice(0, 60) }); } if (at("POST", "/ntf/read")) { for (const nn of (S.names || [S.me.name])) { const L = await kvGet(db, "ntf:" + nn, []); if (!L.length) continue; L.forEach(n => { n.r = 1; }); await kvPut(db, "ntf:" + nn, L).run(); } return J({ ok: true }); }
  if (p === "/lc" || p.startsWith("/lc/") || p === "/lcs" || p.startsWith("/lcs/")) return await lcApi(db, S, p, m, req); // 23 Dec 2026 Label check records and locked samples
  if (at("GET", "/shadow")) { if (!isLead(S)) throw new E("Only leads can do shadow audits", 403); const r = await shadowFor(db, S.me.name, false), man = await kvGet(db, "shman", []); r.man = ["admin", "planner"].includes(S.u.role) ? man : man.filter(x => x.by === S.me.name); r.cl = await kvGet(db, "shcl", {}); return J(r); }
  // 23 Dec 2026: each inspection type has its own shadow-audit checklist; leads can change it (a type's list replaced whole), and audit by hand without an inspection in the app
  if (at("PUT", "/shadow/cl")) { if (!isLead(S)) throw new E("Only leads can change the checklists", 403); const b = await req.json(), t = String(b.type || "").replace(/[^A-Z]/g, "").slice(0, 8); if (!t) throw new E("Type missing"); const C = await kvGet(db, "shcl", {});
    if (b.reset) delete C[t]; else { const L = (Array.isArray(b.list) ? b.list : []).map(x => ({ k: String(x.k || "").replace(/[^\w-]/g, "").slice(0, 12) || "x" + rnd(4), q: String(x.q || "").replace(/\s+/g, " ").trim().slice(0, 240) })).filter(x => x.q).slice(0, 60); if (!L.length) throw new E("Keep at least one point"); C[t] = { list: L, by: S.me.name, at: Date.now() }; }
    await kvPut(db, "shcl", C).run(); return J({ ok: true, cl: C }); }
  if (at("POST", "/shadow")) { if (!isLead(S)) throw new E("Only leads can do shadow audits", 403); const b = await req.json(), Tx = (v, n) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, n || 120);
    const PH = L => (Array.isArray(L) ? L : []).map(p => String(p).replace(/[^\w-]/g, "").slice(0, 40)).filter(Boolean).slice(0, 12), cid = Tx(b.cid, 40), photos = PH(b.photos), sig = {};
    for (const k of ["aud", "ins"]) { const g = (b.sig || {})[k]; const id = g && String(g.id || "").replace(/[^\w-]/g, "").slice(0, 40); if (id) sig[k] = { n: Tx(g.n, 80), id }; }
    const items = (Array.isArray(b.items) ? b.items : []).slice(0, 80).map(x => ({ k: Tx(x.k, 12), q: Tx(x.q, 240), a: ["Y", "N", "NA"].includes(x.a) ? x.a : "NA", n: Tx(x.n, 300), ph: PH(x.ph) })), yy = items.filter(x => x.a === "Y").length, nn = items.filter(x => x.a === "N").length, score = yy + nn ? Math.round(yy * 100 / (yy + nn)) : null;
    const hd = {}; for (const k of ["type", "client", "po", "style", "fac", "line", "inspector", "stage", "no"]) hd[k] = Tx((b.head || {})[k]);
    // every audit gets its own number: SA-<type>-<yymm>-<running no. for that type and month>, so two people auditing the same type never share one
    const shNo = async t => { const C = await kvGet(db, "shno", {}), ym = new Date(Date.now() + 5 * 36e5).toISOString().slice(2, 7).replace("-", ""), key = (t || "X") + ym; C[key] = (C[key] || 0) + 1; await kvPut(db, "shno", C).run(); return "SA-" + (t || "X") + "-" + ym + "-" + String(C[key]).padStart(4, "0"); };
    if (!b.id) { if (!hd.type) throw new E("Choose the inspection type"); const man = await kvGet(db, "shman", []), dup = cid && man.find(x => x.cid === cid); if (dup) return J({ ok: true, id: dup.id, no: dup.no });
      const rec = { id: "SH" + Date.now().toString(36).toUpperCase() + rnd(3), cid, no: await shNo(hd.type), by: S.me.name, at: Date.now(), head: hd, items, photos, sig, score, agree: b.agree === "N" ? "N" : "Y", remark: Tx(b.remark, 1200) }; man.unshift(rec); await kvPut(db, "shman", man.slice(0, 800)).run();
      if (hd.inspector && hd.inspector !== S.me.name) await ntfAdd(db, hd.inspector, { t: "Shadow audit done", b: S.me.name + " shadow-audited your " + hd.type + " inspection" + (hd.client ? " · " + hd.client : "") + (score != null ? " · score " + score + "%" : "") + " · " + rec.no, h: "#shadow" }); return J({ ok: true, id: rec.id, no: rec.no }); }
    const o = await db.prepare("SELECT data FROM y1_recs WHERE kind='ins' AND id=?").bind(String(b.id || "")).first(); if (!o) throw new E("Inspection not found", 404); const d = JSON.parse(o.data), A = {}; if (cid && d.shadow && d.shadow.cid === cid) return J({ ok: true, no: d.shadow.no }); for (const k of ["sample", "dcl", "meas", "pack", "result"]) A[k] = ["Y", "N", "NA"].includes((b.ans || {})[k]) ? b.ans[k] : "NA"; d.shadow = { cid, no: await shNo(d.type || hd.type), by: S.me.name, at: Date.now(), ans: A, items, photos, sig, score, head: hd, agree: b.agree === "N" ? "N" : "Y", remark: String(b.remark || "").slice(0, 1200) }; await putRow(db, "ins", d.id, d, S.me.name); if (d.inspector) await ntfAdd(db, d.inspector, { t: "Shadow audit done", b: S.me.name + " shadow-audited " + (d.no || d.id) + (d.shadow.agree === "N" ? " · does not agree with the result" : " · agrees") + " · " + d.shadow.no, h: "#report-" + d.id }); return J({ ok: true, no: d.shadow.no }); }
  if (at("POST", "/cmt")) { const b = await req.json(), o = await db.prepare("SELECT data FROM y1_recs WHERE kind='ins' AND id=?").bind(String(b.id || "")).first(); if (!o) throw new E("Report not found", 404); const d = JSON.parse(o.data), text = String(b.text || "").replace(/\s+$/, "").slice(0, 1000); if (text.trim().length < 2) throw new E("Write the comment"); const isIns = (S.names || [S.me.name]).includes(d.inspector), cust = S.u.role === "customer" && (JSON.parse(S.u.info).brands || []).map(x => String(x).toLowerCase().trim()).includes(String(d.client || "").toLowerCase().trim()), mgr = S.u.role === "admin" || isLead(S) || ((S.roles[S.u.role] || {}).perms || {}).inspections === "edit"; if (!(isIns || cust || mgr)) throw new E("You cannot comment on this report", 403); const role = isIns ? "Inspector" : cust ? "Customer" : "QA manager"; d.cmts = [...(d.cmts || []), { by: S.me.name, role, at: Date.now(), text }].slice(-100); await putRow(db, "ins", d.id, d, S.me.name); const to = isIns ? [...new Set(d.cmts.filter(c => c.by !== S.me.name).map(c => c.by))] : d.inspector ? [d.inspector] : []; for (const n of to) await ntfAdd(db, n, { t: "New comment on " + (d.no || d.id), b: S.me.name + " (" + role + "): " + text.slice(0, 120), h: "#report-" + d.id }); return J({ ok: true, cmts: d.cmts }); }
  if (at("GET", "/newest")) { let nl = null; for (const nn of (S.names || [S.me.name])) { nl = (await kvGet(db, "ntf:" + nn, [])).find(n => !n.r && Date.now() - n.at < 6e5); if (nl) break; } if (nl) return J({ title: nl.t, body: nl.b, h: nl.h }); const r = await db.prepare("SELECT data FROM y1_recs WHERE kind='ins' AND own IN (SELECT value FROM json_each(?)) AND json_extract(data,'$.status') IN ('Assigned','Released') ORDER BY seq DESC LIMIT 1").bind(JSON.stringify(S.names || [S.me.name])).first(), d = r && JSON.parse(r.data); return J(d ? { id: d.id, type: d.type, client: d.client, po: d.po, fac: d.fac, date: d.date } : {}); }
  if (at("GET", "/changes")) { if (S.later) S.later(tick(db)); return J(await recs(db, S, Number(u.searchParams.get("since")) || 0)); }
  if ((x = /^\/rec\/ins\/(.+)\/purge$/.exec(p)) && m === "POST") return J(await purgeIns(db, S, decodeURIComponent(x[1])));
  if ((x = /^\/rec\/(\w+)\/(.+)$/.exec(p)) && m === "PUT") return J(await saveRec(db, S, x[1], decodeURIComponent(x[2]), (await req.json()).data));
  if (at("POST", "/logout")) { await db.batch([db.prepare("DELETE FROM y1_sessions WHERE h=?").bind(S.h), ...(S.mob ? [db.prepare("DELETE FROM y1_push WHERE uid=?").bind(S.u.id)] : [])]); return J({ ok: true }); }
  if (at("POST", "/password")) { const b = await req.json(); await slow(db, "pw:" + S.u.id, 10, 6e5); if (!(await okpw(b.old, S.u.pw))) throw new E("Old password is wrong", 403); await db.batch([db.prepare("UPDATE y1_users SET pw=? WHERE id=?").bind(await mkpw(b.password), S.u.id), db.prepare("DELETE FROM y1_keys WHERE uid=?").bind(S.u.id), db.prepare("DELETE FROM y1_sessions WHERE uid=? AND h<>?").bind(S.u.id, S.h)]); return J({ ok: true }); }
  if (at("PUT", "/roles")) return J(await saveRoles(db, S, (await req.json()).roles));
  if (at("GET", "/users")) { if (!S.can("users")) throw new E("Your role cannot see users", 403); return J(await usersList(db)); }
  if (at("POST", "/users/yqi")) { if (S.u.role !== "admin") throw new E("Only the owner can do this", 403); const b = await req.json(), em = String(b.email || "").trim().toLowerCase(), role = String(b.role || "");
    if (!/^[^\s@<>"'&]+@[^\s@<>"'&]+\.[^\s@<>"'&]+$/.test(em) || !S.roles[role] || role === "admin") throw new E("Not valid");
    const ex = await db.prepare("SELECT id FROM y1_users WHERE lower(json_extract(info,'$.yqi'))=?1 OR username=?1 OR lower(json_extract(info,'$.email'))=?1 LIMIT 1").bind(em).first(); if (ex) return J({ ok: true, id: ex.id, had: 1 });
    const n0 = T(b.name || em.split("@")[0]).replace(/\s+/g, " ") || em; let name = n0; if (await db.prepare("SELECT 1 k FROM y1_users WHERE lname=?").bind(lname(name)).first()) name = T(n0 + " · " + em.split("@")[0]);
    const u = { id: "u" + rnd(8), username: em, name, role, active: 1, pending: 0, pw: await mkpw(rnd(24), 1), info: JSON.stringify({ empid: "", unit: "", email: em, mobile: "", yqi: em }) }; await addUser(db, u); return J({ ok: true, id: u.id }); }
  if (p === "/users" || p.startsWith("/users/")) { if (!S.can("users", "edit")) throw new E("Your role cannot change users", 403); const b = await req.json(); if (at("POST", "/users")) { if (!S.roles[b.role] || (b.role === "admin" && S.u.role !== "admin")) throw new E("This role cannot be given", 403); await newUser(db, b, { role: b.role, min: 4 }); return J({ ok: true }); } if (m === "PUT") return J(await editUser(db, S, p.slice(7), b)); }
  throw new E("Not found", 404);
}
// ---- repacking ----
const TXT = ["insp", "type", "agency", "idate", "cust", "factory", "po", "ytm", "design", "dqa", "rdate", "remarks", "due", "reason", "ref", "insId", "result"], NUM = ["oq", "ofq", "cartons"];
function clean(d) {
  const o = { st: ["done", "due"].includes(d.st) ? d.st : "pend" };
  for (const k of TXT) if (d[k] != null) o[k] = String(d[k]).slice(0, k === "remarks" || k === "reason" ? 3000 : 200);
  for (const k of NUM) o[k] = d[k] == null || d[k] === "" || !isFinite(d[k]) ? null : Math.max(0, +d[k]);
  for (const [k, n] of [["pl", 10], ["ev", 1], ["all", 1]]) o[k] = (Array.isArray(d[k]) ? d[k] : []).filter(f => f && /^rf[a-z0-9]{8,40}$/.test(f.id)).slice(0, n).map(f => ({ id: f.id, name: String(f.name || "").slice(0, 80) }));
  return o;
}
async function repack(req, env, path, S) {
  try {
    const role = S.role, p = (role.perms || {}).inspections, admin = !S.mob && S.me.role === "admin", all = admin || (role.scope === "all" && (p === "view" || p === "edit"));
    const u = { id: S.me.id, name: S.me.name, admin, all, edit: admin || (all && p === "edit") }, db = env.DB, m = req.method;
    if (path === "" && m === "GET") {
      const q = u.all ? db.prepare("SELECT * FROM yq_repack ORDER BY created DESC LIMIT 1500") : db.prepare("SELECT * FROM yq_repack WHERE uid=? ORDER BY created DESC LIMIT 500").bind(u.id);
      return J({ me: u, recs: (await q.all()).results.map(r => ({ ...JSON.parse(r.data), id: r.id, uid: r.uid, by: r.by_name, created: r.created, upd: r.upd })) });
    }
    let x = /^\/rec\/(rp[a-z0-9]{8,40})$/.exec(path);
    if (x) {
      const old = await db.prepare("SELECT uid,data FROM yq_repack WHERE id=?").bind(x[1]).first();
      if (m === "DELETE") {
        if (!u.admin) return J({ error: "Only an admin can delete." }, 403);
        if (old) { const d = JSON.parse(old.data), ids = [...d.pl, ...d.ev, ...d.all]; await db.batch([db.prepare("DELETE FROM yq_repack WHERE id=?").bind(x[1]), ...ids.map(f => db.prepare("DELETE FROM yq_repack_file WHERE id=?").bind(f.id))]); }
        return J({ ok: 1 });
      }
      if (m !== "PUT") return J({ error: "Not allowed" }, 405);
      if (old && old.uid !== u.id && !u.edit) return J({ error: "This report belongs to someone else." }, 403);
      const b = await req.json(), now = Date.now(), d = clean(b.data || {}), was = old ? JSON.parse(old.data) : {};
      if (d.st === "done") d.doneAt = was.doneAt || now; // time is set here, nobody can type it
      await db.prepare("INSERT INTO yq_repack(id,uid,by_name,created,upd,data) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET upd=excluded.upd,data=excluded.data").bind(x[1], u.id, u.name, now, now, JSON.stringify(d)).run();
      return J({ ok: 1 });
    }
    x = /^\/file\/(rf[a-z0-9]{8,40})$/.exec(path);
    if (x && m === "GET") {
      const f = await db.prepare("SELECT * FROM yq_repack_file WHERE id=?").bind(x[1]).first();
      if (!f || (!u.all && f.uid !== u.id && !(await db.prepare("SELECT 1 k FROM yq_repack WHERE uid=? AND instr(data,?)>0").bind(u.id, x[1]).first()))) return J({ error: "File not found" }, 404);
      return J({ id: f.id, name: f.name, data: f.data });
    }
    if (x && m === "PUT") {
      const b = await req.json(), d = String(b.data || ""); if (!/^data:[\w.+\/-]*(;[\w=.-]+)*;base64,/.test(d) || d.length > 15e5) return J({ error: "File is too big." }, 413);
      await db.prepare("INSERT OR IGNORE INTO yq_repack_file(id,uid,name,at,data) VALUES(?,?,?,?,?)").bind(x[1], u.id, String(b.name || "").slice(0, 80), Date.now(), d).run(); return J({ ok: 1 });
    }
    return J({ error: "Not found" }, 404);
  } catch (e) { console.log("repack", e && e.message); return J({ error: "Server is busy, try again." }, 503); }
}
const QAW = {
  async fetch(req, env, ctx) {
    const u = new URL(req.url); if (u.pathname === "/.well-known/assetlinks.json") return new Response("[{\"relation\": [\"delegate_permission/common.handle_all_urls\"], \"target\": {\"namespace\": \"android_app\", \"package_name\": \"dev.pages.yqi_inspections.twa\", \"sha256_cert_fingerprints\": [\"2C:69:26:DE:BA:38:61:6F:2A:CE:B9:98:4C:E3:80:80:36:F1:6C:7E:E6:08:E9:77:6A:62:58:7D:2D:82:1A:06\"]}}]", { headers: { "content-type": "application/json", "cache-control": "max-age=300" } });
    if (!u.pathname.startsWith("/api/")) { const r = await env.ASSETS.fetch(req), h = new Headers(r.headers); h.set("X-Frame-Options", "SAMEORIGIN"); h.set("X-Content-Type-Options", "nosniff"); h.set("Referrer-Policy", "strict-origin-when-cross-origin"); h.set("Permissions-Policy", "camera=(self), geolocation=(self), microphone=(), payment=()"); h.set("Strict-Transport-Security", "max-age=31536000"); return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h }); }
    try { return await handle(req, env, u, ctx); } catch (e) { if (e instanceof E) return J({ error: e.message }, e.s); if (e instanceof SyntaxError || e instanceof URIError) return J({ error: "Not valid" }, 400); console.log("api", u.pathname, e && e.message); return J({ error: "Server is busy, try again" }, 503); }
  }
};

// ---- YQI single sign-in (added by tools/qa_build.py): the YQI (Firebase) login opens the QA part. No QA password.
//   POST /api/sso   authorization: Bearer <Firebase ID token>   body { mob }
//   Finds the QA user by YQI e-mail (info.yqi, username or info.email). A YQI user without a QA account gets one,
//   with a QA role from his YQI access level. A YQI user without access in YQI gets no QA session.
export const YQ_PROJECT = "yqi-yunus", YQ_OWNER = "yqi.ytm7@gmail.com", YQ_JWKS = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
let YQ_KEYS = null, YQ_KEYS_AT = 0;
const yqB64 = s => { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
async function yqFb(tok) {
  const [h, p, s] = tok.split("."); if (!h || !p || !s) return null;
  const head = JSON.parse(new TextDecoder().decode(yqB64(h))), pay = JSON.parse(new TextDecoder().decode(yqB64(p)));
  if (!YQ_KEYS || Date.now() - YQ_KEYS_AT > 3600e3) { const r = await fetch(YQ_JWKS); if (!r.ok) return null; YQ_KEYS = (await r.json()).keys || []; YQ_KEYS_AT = Date.now(); }
  const jwk = YQ_KEYS.find(k => k.kid === head.kid); if (!jwk) { YQ_KEYS = null; return null; }
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  if (!(await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, yqB64(s), new TextEncoder().encode(h + "." + p)))) return null;
  if (pay.exp < Date.now() / 1000 || pay.aud !== YQ_PROJECT || pay.iss !== "https://securetoken.google.com/" + YQ_PROJECT || !pay.email_verified) return null;
  return { email: String(pay.email || "").toLowerCase(), name: T(pay.name || "") };
}
const yqFs = v => { if (!v) return null; if ("stringValue" in v) return v.stringValue; if ("booleanValue" in v) return v.booleanValue; if ("integerValue" in v) return +v.integerValue; if ("doubleValue" in v) return v.doubleValue;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(yqFs); if ("mapValue" in v) { const o = {}; for (const [k, x] of Object.entries(v.mapValue.fields || {})) o[k] = yqFs(x); return o; } return null; };
async function yqLevels(tok) { // read with the user's own sign-in, so Firestore's rules decide what he may see
  const r = await fetch("https://firestore.googleapis.com/v1/projects/" + YQ_PROJECT + "/databases/(default)/documents/meta/levels", { headers: { authorization: "Bearer " + tok } });
  if (!r.ok) return { __fail: r.status }; const d = await r.json(), o = {}; for (const [k, x] of Object.entries(d.fields || {})) o[k] = yqFs(x); return o;
}
async function yqSso(db, req, ip) {
  await slow(db, "sso:" + ip, 120, 6e5);
  const tok = (req.headers.get("authorization") || "").replace(/^Bearer /, ""), fb = tok.length < 4000 && tok.split(".").length === 3 ? await yqFb(tok).catch(() => null) : null;
  if (!fb || !fb.email) throw new E("Please sign in to YQI again", 401);
  const b = await req.json().catch(() => ({})), em = fb.email, own = em === YQ_OWNER;
  if (!own) { const B = await devBlocks(db); if (B.a[em]) throw new E("This account is blocked by the YQI owner.", 403); if (DEVQ(b.did) && B.d[DEVQ(b.did)]) throw new E("This device is blocked by the YQI owner. YQI cannot be used on it.", 403); } // 28 Dec 2026
  // 24 Dec 2026: when YQI's access list cannot be read (e.g. Firebase's daily read limit is used up), a person who already has a QA account keeps the work it has
  const L0 = own ? null : await yqLevels(tok).catch(() => ({ __fail: 1 })), lvFail = !!(L0 && L0.__fail), L = lvFail ? null : L0;
  const lv = own ? "owner" : String(((L && L.m) || {})[em] || ""), du = (((L && L.du) || {})[em]) || [], cu = ((L && L.cu) || {})[em];
  const rl = String((((L && L.rl) || {})[em]) || ""); // 22 Dec 2026: QA (phone app) and Inspections only are inspectors, Barcode only is barcode (was View only)
  const yrole = own ? "admin" : lv === "auth" || ["am", "dm", "mgr", "head", "srm", "dgm", "gm", "sgm"].includes(rl) || du.includes("lead") || du.includes("somos") ? "planner" : lv === "qc" ? "inspector" : lv === "qa" ? (!rl || rl === "insp" ? "inspector" : rl === "bc" ? "barcode" : "yqview") : lv && lv !== "guest" ? "yqview" : cu ? "customer" : "";
  let u = await db.prepare("SELECT * FROM y1_users WHERE lower(json_extract(info,'$.yqi'))=?1 OR username=?1 OR lower(json_extract(info,'$.email'))=?1 ORDER BY CASE WHEN lower(json_extract(info,'$.yqi'))=?1 THEN 0 WHEN username=?1 THEN 1 ELSE 2 END LIMIT 1").bind(em).first();
  // a QA join link opened in YQI: the person gets the link's role (also without a YQI access level)
  const ivt = typeof b.inv === "string" && /^[a-f0-9]{24}$/.test(b.inv) ? b.inv : "", iv = ivt && (!u || u.role === "yqview") ? await invGet(db, ivt) : null;
  if (iv && iv.role !== "admin") { const use = async () => { iv.used = (iv.used || 0) + 1; iv.who = [...(iv.who || []), { n: T(b.name || fb.name || em, 60), at: Date.now() }].slice(-50); await kvPut(db, "inv:" + ivt, iv).run(); };
    if (u) { const inf0 = JSON.parse(u.info || "{}"); inf0.inv = 1; await db.prepare("UPDATE y1_users SET role=?, info=? WHERE id=?").bind(iv.role, JSON.stringify(inf0), u.id).run(); u = await db.prepare("SELECT * FROM y1_users WHERE id=?").bind(u.id).first(); await use(); }
    else { const n0 = T(b.name || fb.name || em.split("@")[0]).replace(/\s+/g, " ") || em; let name = n0;
      if (await db.prepare("SELECT 1 k FROM y1_users WHERE lname=?").bind(lname(name)).first()) name = T(n0 + " · " + em.split("@")[0]);
      const info = { empid: "", unit: "", email: em, mobile: "", yqi: em, inv: 1 };
      const nu = { id: "u" + rnd(8), username: em, name, role: iv.role, active: 0, pending: 1, pw: await mkpw(rnd(24), 1), info: JSON.stringify(info) }; await addUser(db, nu);
      u = await db.prepare("SELECT * FROM y1_users WHERE id=?").bind(nu.id).first(); await use(); } }
  if (lvFail && !u) throw new E("YQI's server is busy just now. Please try again in a few minutes.", 503);
  if (!yrole && !(u && JSON.parse(u.info || "{}").inv) && !(lvFail && u)) throw new E("You do not have access to QA inspections. Ask the YQI owner in People & access.", 403);
  if (!u) {
    const n0 = T(b.name || fb.name || em.split("@")[0]).replace(/\s+/g, " ") || em; let name = n0;
    if (await db.prepare("SELECT 1 k FROM y1_users WHERE lname=?").bind(lname(name)).first()) name = T(n0 + " · " + em.split("@")[0]);
    const info = { empid: "", unit: "", email: em, mobile: "", yqi: em }; if (yrole === "customer") info.brands = BR(cu);
    u = { id: "u" + rnd(8), username: em, name, role: yrole, active: 1, pending: 0, pw: await mkpw(rnd(24), 1), info: JSON.stringify(info) }; await addUser(db, u);
    u = await db.prepare("SELECT * FROM y1_users WHERE id=?").bind(u.id).first();
  } else if (u.pending && yrole) await db.prepare("UPDATE y1_users SET pending=0, active=1 WHERE id=?").bind(u.id).run(), u.pending = 0, u.active = 1;
  if (u.pending) throw new E("Your request is with the YQI owner. Your access opens after they press OK.", 403);
  if (!u.active) throw new E("Your QA account is switched off. Ask the QA admin.", 403);
  // an account YQI made (username = YQI e-mail) takes the person's YQI name while it has no inspections under its old name
  const nm = T(b.name).replace(/\s+/g, " "), inf = JSON.parse(u.info || "{}");
  if (nm && u.username === em && inf.yqi === em && lname(nm) !== u.lname && !(await db.prepare("SELECT 1 k FROM y1_users WHERE lname=?").bind(lname(nm)).first()) && !(await db.prepare("SELECT 1 k FROM y1_recs WHERE own=? LIMIT 1").bind(u.name).first())) {
    await db.prepare("UPDATE y1_users SET name=?, lname=? WHERE id=?").bind(nm, lname(nm), u.id).run(); u = await db.prepare("SELECT * FROM y1_users WHERE id=?").bind(u.id).first(); }
  { const inf2 = JSON.parse(u.info || "{}"), fx0 = inf2.fix && L && !["srm", "dgm", "gm", "sgm"].includes(rl); if (fx0) delete inf2.fix; /* no longer a Senior Manager: the right to correct reports ends */ if (fx0 || (nm && inf2.yqn !== nm)) { if (nm) inf2.yqn = nm; await db.prepare("UPDATE y1_users SET info=? WHERE id=?").bind(JSON.stringify(inf2), u.id).run(); u.info = JSON.stringify(inf2); } } // 22 Dec 2026: the YQI name, see namesOf
  const R = await getRoles(db), mob = !!b.mob && u.role !== "customer" && !!(R[u.role] || {}).field;
  const s = await session(db, u, mob); return { token: s.token, me: s.me, mob, joined: !!iv };
}
// 25 Dec 2026: the YQI owner sees YQI as one person of a team (QA, QC, Management, a floor, an accessories user). Only the owner's own
// YQI sign-in can ask. The sign-in made here is view only (every change is refused above) and ends after 12 hours or at "Back to owner".
async function yqViewAs(db, req, ip) {
  await slow(db, "va:" + ip, 120, 6e5);
  const tok = (req.headers.get("authorization") || "").replace(/^Bearer /, ""), fb = tok.length < 4000 && tok.split(".").length === 3 ? await yqFb(tok).catch(() => null) : null;
  if (!fb || !fb.email) throw new E("Please sign in to YQI again", 401);
  if (fb.email !== YQ_OWNER) throw new E("Only the YQI owner can do this", 403);
  const b = await req.json().catch(() => ({})), em = String(b.email || "").trim().toLowerCase(), id = String(b.uid || "").replace(/[^\w-]/g, "").slice(0, 40);
  if (em === YQ_OWNER) throw new E("This is your own account");
  const u = id ? await db.prepare("SELECT * FROM y1_users WHERE id=?").bind(id).first() : em ? await db.prepare("SELECT * FROM y1_users WHERE lower(json_extract(info,'$.yqi'))=?1 OR username=?1 OR lower(json_extract(info,'$.email'))=?1 ORDER BY CASE WHEN lower(json_extract(info,'$.yqi'))=?1 THEN 0 WHEN username=?1 THEN 1 ELSE 2 END LIMIT 1").bind(em).first() : null;
  if (!u) throw new E("This person has no QA inspection account yet (it is made the first time they open YQI), so their inspection screens are empty for now.", 404);
  if (u.pending || !u.active) throw new E("This person's QA inspection account is switched off, so they cannot open these screens either.", 403);
  if (u.role === "admin") throw new E("This is an owner account");
  const R = await getRoles(db), mob = !!b.mob && u.role !== "customer" && !!(R[u.role] || {}).field, t = (mob ? "m" : "p") + rnd(32), now = Date.now();
  await db.batch([db.prepare("DELETE FROM y1_vsess WHERE exp<?").bind(now), db.prepare("INSERT INTO y1_vsess(h,uid,exp,at) VALUES(?,?,?,?)").bind(await sha(t), u.id, now + 12 * 36e5, now)]);
  return { token: t, me: pub(u), mob, ro: true };
}
// YQI reads QA inspections for its own screens (home, search, CAPA, repacking): a small list, same rights as /boot
async function yqIns(db, S) {
  const own = S.mob || S.u.role === "customer" || (S.role.scope !== "all" && S.u.role !== "admin");
  const q = own ? db.prepare("SELECT data FROM y1_recs WHERE kind='ins' AND own IN (SELECT value FROM json_each(?))").bind(JSON.stringify(S.names || [S.me.name])) : db.prepare("SELECT data FROM y1_recs WHERE kind='ins'");
  const out = [];
  for (const r of (await q.all()).results) {
    let d; try { d = JSON.parse(r.data); } catch (e) { continue; }
    if (!d || d.deleted || d.status === "Draft" || d.dummy || /DUMMY/i.test(String(d.id || "") + String(d.po || ""))) continue;
    const it = Array.isArray(d.items) ? d.items : [], bc = d.bc || {};
    out.push({ id: d.id, no: d.no || d.id, type: d.type, form: d.form || "", status: d.status, result: d.result || "", client: d.client || "", po: d.po || "", style: d.style || "",
      ytm: String(bc.ytm || d.ytm || "").trim(), ytms: [...new Set([bc.ytm, d.ytm, ...(Array.isArray(d.ytms) ? d.ytms : []), ...(Array.isArray(d.cons) ? d.cons : []), ...it.map(x => x && x.con)].map(v => String(v || "").trim()).filter(Boolean))], fac: d.fac || "", insp: d.inspector || "", date: d.date || "", done: +d.done || 0, upd: +d.upd || 0, line: d.line || "",
      qty: it.reduce((s, x) => s + (+x.qty || 0), 0), avail: it.reduce((s, x) => s + (+(x.avail ?? x.qty) || 0), 0), ya: it.reduce((m, x) => { const c = String((x && x.con) || "").trim(); if (c) m[c] = (m[c] || 0) + (+(x.avail ?? x.qty) || 0); return m; }, {}) });
  }
  return { list: out, now: Date.now() };
}

// ---- YQI: this server runs inside YQI at /qa/api/*
// QA's data lives in YQI's own database (binding DB = yqi-data). It was copied in once (19 Dec 2026) from the
// separate QA app; there is no link to that app or its database any more.
export async function onRequest(ctx) {
  const { request, env } = ctx;
  if (!env.DB) return new Response(JSON.stringify({ error: "Database not connected" }), { status: 503, headers: { "content-type": "application/json" } });
  const u = new URL(request.url); u.pathname = u.pathname.replace(/^\/qa\/api\//, "/api/");
  return QAW.fetch(new Request(u.toString(), request), env, ctx);
}
// 23 Dec 2026 · Label check records and locked approved samples. Own storage (y1_recs kinds 'lc' and 'lcs', never in the
// inspections sync), so the 1,000+ label checks a day stay out of every inspection list, count and report.
const LCP = (S, k) => { const v = ((S.roles[S.u.role] || {}).perms || {})[k]; return S.u.role === "admin" || v === "edit" || v === "view"; };
const lcUse = S => !["customer", "production"].includes(S.u.role) && ["barcode", "accessories", "inspections", "assign"].some(k => LCP(S, k));
const lcOffice = S => S.u.role === "admin" || ["inspections", "assign"].some(k => ((S.roles[S.u.role] || {}).perms || {})[k] === "edit");
async function lcApi(db, S, p, m, req) {
  if (!lcUse(S)) throw new E("Your role cannot use Label check", 403);
  const Tx = (v, n) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, n || 120), PH = v => String(v || "").replace(/[^\w-]/g, "").slice(0, 60);
  const one = (kind, id) => db.prepare("SELECT own,data FROM y1_recs WHERE kind=? AND id=?").bind(kind, id).first();
  const put = (kind, id, own, d) => db.prepare("INSERT INTO y1_recs (kind,id,seq,own,by_name,data) VALUES (?1,?2,0,?3,?4,?5) ON CONFLICT(kind,id) DO UPDATE SET own=excluded.own,by_name=excluded.by_name,data=excluded.data").bind(kind, id, own, S.me.name, JSON.stringify(d)).run();
  /* a check: saved once by the person who did it (again from the phone queue is fine), then only the decision by eye can be added */
  if (p === "/lc" && m === "POST") {
    const b = await req.json(); const id = String(b.id || "").replace(/[^\w-]/g, "").slice(0, 40); if (!/^LC[\w-]{6,}$/.test(id)) throw new E("Not valid");
    const o = await one("lc", id), old = o ? JSON.parse(o.data) : null;
    if (old && old.by !== S.me.name && !lcOffice(S)) throw new E("This check is not yours", 403);
    // 23 Dec 2026: a check waiting on a shared device is sent only by the person who did it (another sign-in on that device keeps it waiting)
    if (!old && b.by && !(S.names || [S.me.name]).includes(Tx(b.by, 120))) throw new E("This check was done by " + Tx(b.by, 60) + ". It is sent when they sign in on this device.", 409);
    const V = ["pass", "fail", "eye"], items = (Array.isArray(b.items) ? b.items : []).slice(0, 120).map(x => ({ st: Tx(x.st, 10), k: Tx(x.k, 60), t: Tx(x.t, 300) }));
    const d = old ? { ...old } : { id, no: "", by: S.me.name, at: Date.now(), head: {}, photos: {}, auto: V.includes(b.auto) ? b.auto : "eye", reasons: [], items: [], sample: null, q: null, ms: 0, ver: "" };
    if (!old) { for (const k of ["client", "style", "po", "lt", "fac", "note"]) d.head[k] = Tx((b.head || {})[k]); d.photos = { a: PH((b.photos || {}).a), b: PH((b.photos || {}).b) };
      d.reasons = (Array.isArray(b.reasons) ? b.reasons : []).slice(0, 30).map(x => Tx(x, 40)); d.items = items; d.ms = Math.max(0, +b.ms || 0); d.ver = Tx(b.ver, 20);
      d.sample = b.sample && b.sample.key ? { key: Tx(b.sample.key, 160), v: +b.sample.v || 0 } : null; d.at0 = Math.min(Date.now(), +b.at || Date.now()); d.rx = Date.now(); d.at = Math.max(Date.now() - 7 * 864e5, d.at0);
      const C = await kvGet(db, "lcno", {}), ym = new Date(d.at + 5 * 36e5).toISOString().slice(2, 7).replace("-", ""); C[ym] = (C[ym] || 0) + 1; await kvPut(db, "lcno", C).run(); d.no = "LC-" + ym + "-" + String(C[ym]).padStart(5, "0"); }
    /* a person's decision on a "check by eye" result, kept next to the app's own result */
    if (b.human && V.includes(b.human.v) && b.human.v !== "eye") d.human = { v: b.human.v, by: S.me.name, at: Date.now(), note: Tx(b.human.note, 300) };
    d.result = d.human ? d.human.v : d.auto;
    await put("lc", id, d.by, d); return J({ ok: true, rec: d });
  }
  if (p === "/lc" && m === "GET") {
    const u = new URL(req.url), from = +u.searchParams.get("from") || 0, to = +u.searchParams.get("to") || Date.now() + 864e5, all = lcOffice(S) && u.searchParams.get("mine") !== "1";
    const q = all ? db.prepare("SELECT data FROM y1_recs WHERE kind='lc' AND json_extract(data,'$.at')>=?1 AND json_extract(data,'$.at')<?2 ORDER BY json_extract(data,'$.at') DESC LIMIT 3000").bind(from, to)
      : db.prepare("SELECT data FROM y1_recs WHERE kind='lc' AND own=?3 AND json_extract(data,'$.at')>=?1 AND json_extract(data,'$.at')<?2 ORDER BY json_extract(data,'$.at') DESC LIMIT 3000").bind(from, to, S.me.name);
    return J({ list: (await q.all()).results.map(r => { const d = JSON.parse(r.data); delete d.items; return d; }), all });
  }
  const one1 = /^\/lc\/(LC[\w-]{6,40})$/.exec(p);
  if (one1 && m === "GET") { const o = await one("lc", one1[1]); if (!o) throw new E("Not found", 404); const d = JSON.parse(o.data); if (d.by !== S.me.name && !lcOffice(S)) throw new E("This check is not yours", 403); return J({ rec: d }); }
  /* approved samples: locked by QA management; a new photo is a new version, the old ones stay in the history */
  if (p === "/lcs" && m === "GET") { const L = (await db.prepare("SELECT data FROM y1_recs WHERE kind='lcs' ORDER BY json_extract(data,'$.at') DESC LIMIT 2000").all()).results.map(r => JSON.parse(r.data)); return J({ list: L, office: lcOffice(S) }); }
  if (p === "/lcs" && m === "POST") {
    if (!lcOffice(S)) throw new E("Only QA management can lock an approved sample", 403);
    const b = await req.json(), client = Tx(b.client, 80), style = Tx(b.style, 80), lt = Tx(b.lt, 20) || "care", photo = PH(b.photo); if (!client || !style || !photo) throw new E("Customer, style and the sample photo are needed");
    const key = (client + "|" + style + "|" + lt).toUpperCase().replace(/[^A-Z0-9|]+/g, " ").trim().slice(0, 160), o = await one("lcs", key), d = o ? JSON.parse(o.data) : { key, client, style, lt, vers: [] };
    const v = (d.vers.length ? Math.max(...d.vers.map(x => x.v)) : 0) + 1, read = b.read && typeof b.read === "object" ? JSON.stringify(b.read).slice(0, 60000) : "";
    d.vers.unshift({ v, photo, by: S.me.name, at: Date.now(), note: Tx(b.note, 300), read: read ? JSON.parse(read) : null, size: b.size && +b.size.l > 0 && +b.size.w > 0 ? { l: String(+b.size.l), w: String(+b.size.w), u: b.size.u === "cm" ? "cm" : "in" } : null }); d.vers = d.vers.slice(0, 30); d.cur = v; d.at = Date.now(); d.off = false;
    await put("lcs", key, S.me.name, d); return J({ ok: true, rec: d });
  }
  if (p === "/lcs/off" && m === "POST") { if (!lcOffice(S)) throw new E("Only QA management can do this", 403); const b = await req.json(), o = await one("lcs", Tx(b.key, 160)); if (!o) throw new E("Not found", 404); const d = JSON.parse(o.data); d.off = !!b.off; d.at = Date.now(); await put("lcs", d.key, o.own, d); return J({ ok: true, rec: d }); }
  throw new E("Not found", 404);
}
