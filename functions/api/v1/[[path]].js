// YQI API v1 — SAP / Oracle send orders, wastage and loading to YQI by themselves.
//   Program calls (header  apiKey: <key>):
//     GET  /api/v1/ping                 test the key
//     POST /api/v1/orders               { "orders":  [ ... ] }   one row per YTM line (design / size / set)
//     POST /api/v1/wastage              { "rows":    [ ... ] }   cutting meters and wastage meters per day
//     POST /api/v1/loading              { "loads":   [ ... ] }   container loads
//     GET  /api/v1/requests/{id}        what happened to a request you sent
//   YQI app calls (header  authorization: Bearer <Firebase sign-in>):
//     GET  /api/v1/admin/keys · POST /api/v1/admin/keys · POST /api/v1/admin/keys/{id}/off     (owner)
//     GET  /api/v1/admin/log                                                                    (owner)
//     GET  /api/v1/admin/inbox · POST /api/v1/admin/inbox/{id}                                  (owner / company e-mail)
// Data a program sends waits in Cloudflare D1 (the "inbox") until the YQI app puts it into the app's data,
// with the same rules as an Excel upload. Keys are kept only as a SHA-256 hash.
const PROJECT = "yqi-yunus", OWNER = "yqi.ytm7@gmail.com", MAXB = 900000;
const LIM = { orders: 3000, wastage: 20000, loading: 3000 };
const JWKS = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "apiKey, apikey, content-type, authorization", "access-control-allow-methods": "GET, POST, OPTIONS" };
const J = (s, b) => new Response(JSON.stringify(b, null, 1), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...CORS } });
const E = (s, code, message, extra) => J(s, { ok: false, error: { code, message, ...(extra || {}) } });
let KEYS = null, KEYS_AT = 0, READY = false;

function b64u(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
async function signedIn(tok) {
  const [h, p, s] = tok.split("."); if (!h || !p || !s) return null;
  const head = JSON.parse(new TextDecoder().decode(b64u(h))), pay = JSON.parse(new TextDecoder().decode(b64u(p)));
  if (!KEYS || Date.now() - KEYS_AT > 3600e3) { const r = await fetch(JWKS); if (!r.ok) return null; KEYS = (await r.json()).keys || []; KEYS_AT = Date.now(); }
  const jwk = KEYS.find((k) => k.kid === head.kid); if (!jwk) { KEYS = null; return null; }
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  if (!(await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64u(s), new TextEncoder().encode(h + "." + p)))) return null;
  const now = Date.now() / 1000;
  if (pay.exp < now || pay.aud !== PROJECT || pay.iss !== "https://securetoken.google.com/" + PROJECT || !pay.email_verified) return null;
  return String(pay.email || "").toLowerCase();
}
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const sha = async (t) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)));
const rid = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
async function ready(DB) {
  if (READY) return;
  await DB.batch([
    DB.prepare("CREATE TABLE IF NOT EXISTS apikeys (id TEXT PRIMARY KEY, name TEXT, prog TEXT, hash TEXT UNIQUE, pre TEXT, by TEXT, at INTEGER, last INTEGER, off INTEGER DEFAULT 0, uses INTEGER DEFAULT 0)"),
    DB.prepare("CREATE TABLE IF NOT EXISTS inbox (id TEXT PRIMARY KEY, kind TEXT, keyid TEXT, keyname TEXT, at INTEGER, n INTEGER, body TEXT, st TEXT, msg TEXT, done_at INTEGER, done_by TEXT)"),
    DB.prepare("CREATE INDEX IF NOT EXISTS inbox_st ON inbox (st, at)"),
  ]);
  READY = true;
}

// ---------- checks: every row is checked here, so IT gets the row number and the field at once ----------
const S = (v) => (v == null ? "" : String(v)).trim();
const N = (v) => (v == null || v === "" ? null : typeof v === "number" ? v : isFinite(+String(v).replace(/,/g, "")) ? +String(v).replace(/,/g, "") : NaN);
function day(v) {
  const s = S(v); let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/^(\d{4})(\d{2})(\d{2})$/); if (m) return `${m[1]}-${m[2]}-${m[3]}`; // SAP DATS 20261216
  m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/); if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`; // 16.12.2026
  return null;
}
function check(kind, body) {
  const list = kind === "orders" ? body.orders : kind === "wastage" ? body.rows : body.loads, key = kind === "orders" ? "orders" : kind === "wastage" ? "rows" : "loads";
  if (!Array.isArray(list)) return { err: E(400, "missing_list", `Send JSON like { "${key}": [ ... ] }.`) };
  if (!list.length) return { err: E(400, "empty", `"${key}" is empty.`) };
  if (list.length > LIM[kind]) return { err: E(413, "too_many_rows", `At most ${LIM[kind]} rows in one request. Send the rest in more requests.`, { max: LIM[kind] }) };
  const bad = [], out = [];
  list.forEach((r, i) => {
    if (!r || typeof r !== "object") { bad.push({ row: i, field: "", problem: "row is not an object" }); return; }
    const miss = (f) => bad.push({ row: i, field: f, problem: "required" }), num = (f, v) => { const n = N(v); if (Number.isNaN(n)) bad.push({ row: i, field: f, problem: "must be a number" }); return n; };
    if (kind === "orders") {
      const ytm = S(r.ytm ?? r.contract_id); if (!ytm) miss("ytm");
      const q = num("quantity", r.quantity); if (q == null) miss("quantity");
      const o = { ytm, customer: S(r.customer), program: S(r.program), article: S(r.article), design: S(r.design), size: S(r.size), set: S(r.set), quantity: q || 0,
        cut: num("cut", r.cut) || 0, packed: num("packed", r.packed) || 0, exported: num("exported", r.exported) || 0, po: S(r.po), upc: S(r.upc), unit: S(r.unit),
        order_date: day(r.order_date), inspection_date: day(r.inspection_date), ship_date: day(r.ship_date), loading_date: day(r.loading_date), year: S(r.year) };
      ["order_date", "inspection_date", "ship_date", "loading_date"].forEach((f) => { if (S(r[f]) && !o[f]) bad.push({ row: i, field: f, problem: "date must be YYYY-MM-DD" }); });
      out.push(o);
    } else if (kind === "wastage") {
      const d = day(r.date); if (!d) S(r.date) ? bad.push({ row: i, field: "date", problem: "date must be YYYY-MM-DD" }) : miss("date");
      const ytm = S(r.ytm ?? r.contract_id); if (!ytm) miss("ytm");
      const m = num("meters", r.meters); if (m == null) miss("meters");
      const cat = S(r.category); if (!cat) miss("category");
      out.push({ date: d, customer: S(r.customer), unit: S(r.unit), program: S(r.program), article_group: S(r.article_group), defect: S(r.defect), wastage_type: S(r.wastage_type), category: cat, nature: S(r.nature).toUpperCase(), ytm, inout: S(r.inout), period: S(r.period), segment: S(r.segment), meters: m || 0 });
    } else {
      const d = day(r.date); if (!d) S(r.date) ? bad.push({ row: i, field: "date", problem: "date must be YYYY-MM-DD" }) : miss("date");
      const ytm = S(r.ytm); if (!ytm) miss("ytm");
      const cn = S(r.container_no); if (!cn) miss("container_no");
      out.push({ date: d, ytm, po: S(r.po), customer: S(r.customer), container_no: cn, seal_no: S(r.seal_no), cartons: num("cartons", r.cartons) || 0, pallets: S(r.pallets), cbm: S(r.cbm), vehicle: S(r.vehicle), gate_pass: S(r.gate_pass), in_time: S(r.in_time), out_time: S(r.out_time), form_e: S(r.form_e), loading_point: S(r.loading_point) });
    }
  });
  if (bad.length) return { err: E(422, "bad_rows", `${bad.length} problem(s). Nothing was saved. Fix and send again.`, { problems: bad.slice(0, 200) }) };
  return { rows: out };
}

export async function onRequest({ request, env, params }) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (!env.DB) return E(503, "store_off", "The YQI store is not connected.");
  const DB = env.DB; await ready(DB);
  const path = (params.path || []).join("/").replace(/\/+$/, ""), M = request.method;

  // ---------- the YQI app (Firebase sign-in) ----------
  if (path.startsWith("admin/")) {
    const tok = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const email = tok ? await signedIn(tok).catch(() => null) : null;
    if (!email) return E(401, "sign_in", "Sign in first.");
    const owner = email === OWNER, staff = owner || /@yunustextile\.com$/.test(email);
    if (path === "admin/keys" && M === "GET") { if (!owner) return E(403, "owner_only", "Only the owner."); const r = await DB.prepare("SELECT id, name, prog, pre, by, at, last, off, uses FROM apikeys ORDER BY at DESC").all(); return J(200, { ok: true, keys: r.results || [] }); }
    if (path === "admin/keys" && M === "POST") {
      if (!owner) return E(403, "owner_only", "Only the owner.");
      const b = await request.json().catch(() => ({})), name = S(b.name).slice(0, 60), prog = ["SAP", "Oracle", "Other"].includes(b.prog) ? b.prog : "Other";
      if (!name) return E(400, "name", "Give the key a name, e.g. SAP production.");
      const key = "yqi_" + rid(24), id = rid(8);
      await DB.prepare("INSERT INTO apikeys (id, name, prog, hash, pre, by, at, last, off, uses) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 0, 0, 0)").bind(id, name, prog, await sha(key), key.slice(0, 10), email, Date.now()).run();
      return J(200, { ok: true, id, key, note: "Shown once. Copy it now." });
    }
    let m = path.match(/^admin\/keys\/([0-9a-f]{16})\/(off|on)$/);
    if (m && M === "POST") { if (!owner) return E(403, "owner_only", "Only the owner."); await DB.prepare("UPDATE apikeys SET off = ?2 WHERE id = ?1").bind(m[1], m[2] === "off" ? 1 : 0).run(); return J(200, { ok: true }); }
    if (path === "admin/log" && M === "GET") { if (!owner) return E(403, "owner_only", "Only the owner."); const since = Date.now() - 30 * 864e5; const r = await DB.prepare("SELECT id, kind, keyname, at, n, st, msg, done_at, done_by FROM inbox WHERE at > ?1 ORDER BY at DESC LIMIT 200").bind(since).all(); return J(200, { ok: true, log: r.results || [] }); }
    if (path === "admin/inbox" && M === "GET") { if (!staff) return E(403, "staff_only", "Company sign-in only."); const r = await DB.prepare("SELECT id, kind, keyname, at, n, body FROM inbox WHERE st = 'new' ORDER BY at LIMIT 10").all(); return J(200, { ok: true, items: (r.results || []).map((x) => ({ ...x, body: JSON.parse(x.body) })) }); }
    m = path.match(/^admin\/inbox\/([0-9a-f]{24})$/);
    if (m && M === "POST") {
      if (!staff) return E(403, "staff_only", "Company sign-in only.");
      const b = await request.json().catch(() => ({})), st = b.st === "done" ? "done" : b.st === "err" ? "err" : b.st === "busy" ? "busy" : null; if (!st) return E(400, "st", "st must be done, err or busy.");
      if (st === "busy") { const r = await DB.prepare("UPDATE inbox SET st = 'busy', done_by = ?2, done_at = ?3 WHERE id = ?1 AND (st = 'new' OR (st = 'busy' AND done_at < ?4))").bind(m[1], email, Date.now(), Date.now() - 10 * 60e3).run(); return J(200, { ok: true, got: !!(r.meta && r.meta.changes) }); }
      await DB.prepare("UPDATE inbox SET st = ?2, msg = ?3, done_at = ?4, done_by = ?5, body = CASE WHEN ?2 = 'done' THEN '' ELSE body END WHERE id = ?1").bind(m[1], st, S(b.msg).slice(0, 500), Date.now(), email).run();
      return J(200, { ok: true });
    }
    return E(404, "not_found", "No such address.");
  }

  // ---------- programs (apiKey) ----------
  const key = request.headers.get("apikey") || request.headers.get("apiKey") || "";
  if (!key) return E(401, "no_key", "Send your key in the header apiKey.");
  const k = await DB.prepare("SELECT id, name, off FROM apikeys WHERE hash = ?1").bind(await sha(key)).first();
  if (!k) return E(401, "bad_key", "This key is not known to YQI.");
  if (k.off) return E(403, "key_off", "This key was turned off in YQI.");
  await DB.prepare("UPDATE apikeys SET last = ?2, uses = uses + 1 WHERE id = ?1").bind(k.id, Date.now()).run();

  if (path === "ping" && M === "GET") return J(200, { ok: true, key: k.name, time: new Date().toISOString(), message: "The key works." });
  let m = path.match(/^requests\/([0-9a-f]{24})$/);
  if (m && M === "GET") {
    const r = await DB.prepare("SELECT id, kind, at, n, st, msg, done_at FROM inbox WHERE id = ?1 AND keyid = ?2").bind(m[1], k.id).first();
    if (!r) return E(404, "not_found", "No request with this id for this key.");
    return J(200, { ok: true, request: { id: r.id, kind: r.kind, rows: r.n, received: new Date(r.at).toISOString(), status: r.st === "new" || r.st === "busy" ? "waiting" : r.st === "done" ? "saved" : "failed", message: r.msg || "", saved_at: r.done_at ? new Date(r.done_at).toISOString() : null } });
  }
  if (M === "POST" && (path === "orders" || path === "wastage" || path === "loading")) {
    const txt = await request.text(); if (txt.length > MAXB) return E(413, "too_big", `Request body is over ${MAXB} bytes. Send fewer rows in one request.`);
    let body; try { body = JSON.parse(txt); } catch (e) { return E(400, "bad_json", "The body is not valid JSON."); }
    const c = check(path, body || {}); if (c.err) return c.err;
    const id = rid(12);
    await DB.prepare("INSERT INTO inbox (id, kind, keyid, keyname, at, n, body, st, msg) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'new', '')").bind(id, path, k.id, k.name, Date.now(), c.rows.length, JSON.stringify(c.rows)).run();
    return J(202, { ok: true, request_id: id, rows: c.rows.length, status: "waiting", message: "Received. It shows in YQI as soon as YQI is open (it checks every 3 minutes). Check GET /api/v1/requests/" + id });
  }
  return E(404, "not_found", "No such address. See the Developer Portal.");
}
