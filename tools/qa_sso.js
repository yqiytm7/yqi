
// ---- YQI single sign-in (added by tools/qa_build.py): the YQI (Firebase) login opens the QA part. No QA password.
//   POST /api/sso   authorization: Bearer <Firebase ID token>   body { mob }
//   Finds the QA user by YQI e-mail (info.yqi, username or info.email). A YQI user without a QA account gets one,
//   with a QA role from his YQI access level. A YQI user without access in YQI gets no QA session.
const YQ_PROJECT = "yqi-yunus", YQ_OWNER = "yqi.ytm7@gmail.com", YQ_JWKS = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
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
  if (!r.ok) return null; const d = await r.json(), o = {}; for (const [k, x] of Object.entries(d.fields || {})) o[k] = yqFs(x); return o;
}
async function yqSso(db, req, ip) {
  await slow(db, "sso:" + ip, 120, 6e5);
  const tok = (req.headers.get("authorization") || "").replace(/^Bearer /, ""), fb = tok.length < 4000 && tok.split(".").length === 3 ? await yqFb(tok).catch(() => null) : null;
  if (!fb || !fb.email) throw new E("Please sign in to YQI again", 401);
  const b = await req.json().catch(() => ({})), em = fb.email, own = em === YQ_OWNER;
  const L = own ? null : await yqLevels(tok).catch(() => null);
  const lv = own ? "owner" : String(((L && L.m) || {})[em] || ""), du = (((L && L.du) || {})[em]) || [], cu = ((L && L.cu) || {})[em];
  const yrole = own ? "admin" : lv === "auth" || du.includes("lead") || du.includes("somos") ? "planner" : lv === "qc" ? "inspector" : lv && lv !== "guest" ? "yqview" : cu ? "customer" : "";
  if (!yrole) throw new E("You do not have access to QA inspections. Ask the YQI owner in People & access.", 403);
  let u = await db.prepare("SELECT * FROM y1_users WHERE lower(json_extract(info,'$.yqi'))=?1 OR username=?1 OR lower(json_extract(info,'$.email'))=?1 ORDER BY CASE WHEN lower(json_extract(info,'$.yqi'))=?1 THEN 0 WHEN username=?1 THEN 1 ELSE 2 END LIMIT 1").bind(em).first();
  if (!u) {
    const n0 = T(b.name || fb.name || em.split("@")[0]).replace(/\s+/g, " ") || em; let name = n0;
    if (await db.prepare("SELECT 1 k FROM y1_users WHERE lname=?").bind(lname(name)).first()) name = T(n0 + " · " + em.split("@")[0]);
    const info = { empid: "", unit: "", email: em, mobile: "", yqi: em }; if (yrole === "customer") info.brands = BR(cu);
    u = { id: "u" + rnd(8), username: em, name, role: yrole, active: 1, pending: 0, pw: await mkpw(rnd(24), 1), info: JSON.stringify(info) }; await addUser(db, u);
    u = await db.prepare("SELECT * FROM y1_users WHERE id=?").bind(u.id).first();
  } else if (u.pending) await db.prepare("UPDATE y1_users SET pending=0, active=1 WHERE id=?").bind(u.id).run(), u.pending = 0, u.active = 1;
  if (!u.active) throw new E("Your QA account is switched off. Ask the QA admin.", 403);
  // an account YQI made (username = YQI e-mail) takes the person's YQI name while it has no inspections under its old name
  const nm = T(b.name).replace(/\s+/g, " "), inf = JSON.parse(u.info || "{}");
  if (nm && u.username === em && inf.yqi === em && lname(nm) !== u.lname && !(await db.prepare("SELECT 1 k FROM y1_users WHERE lname=?").bind(lname(nm)).first()) && !(await db.prepare("SELECT 1 k FROM y1_recs WHERE own=? LIMIT 1").bind(u.name).first())) {
    await db.prepare("UPDATE y1_users SET name=?, lname=? WHERE id=?").bind(nm, lname(nm), u.id).run(); u = await db.prepare("SELECT * FROM y1_users WHERE id=?").bind(u.id).first(); }
  const R = await getRoles(db), mob = !!b.mob && u.role !== "customer" && !!(R[u.role] || {}).field;
  const s = await session(db, u, mob); return { token: s.token, me: s.me, mob };
}
// YQI reads QA inspections for its own screens (home, search, CAPA, repacking): a small list, same rights as /boot
async function yqIns(db, S) {
  const own = S.mob || S.u.role === "customer" || (S.role.scope !== "all" && S.u.role !== "admin");
  const q = own ? db.prepare("SELECT data FROM y1_recs WHERE kind='ins' AND own=?").bind(S.me.name) : db.prepare("SELECT data FROM y1_recs WHERE kind='ins'");
  const out = [];
  for (const r of (await q.all()).results) {
    let d; try { d = JSON.parse(r.data); } catch (e) { continue; }
    if (!d || d.deleted || d.status === "Draft" || d.dummy || /DUMMY/i.test(String(d.id || "") + String(d.po || ""))) continue;
    const it = Array.isArray(d.items) ? d.items : [], bc = d.bc || {};
    out.push({ id: d.id, no: d.no || d.id, type: d.type, form: d.form || "", status: d.status, result: d.result || "", client: d.client || "", po: d.po || "", style: d.style || "",
      ytm: String(bc.ytm || d.ytm || "").trim(), fac: d.fac || "", insp: d.inspector || "", date: d.date || "", done: +d.done || 0, upd: +d.upd || 0, line: d.line || "",
      qty: it.reduce((s, x) => s + (+x.qty || 0), 0) });
  }
  return { list: out, now: Date.now() };
}
// One-time copy of the separate QA app's data (QADB) into YQI's database (DB). Owner only (YQI sign-in).
//   POST /qa/api/yq/copy  { step: "schema" } · { step: "rows", table, offset } · { step: "count" } · { step: "split" }
const YQ_TABLES = ["y1_users", "y1_sessions", "y1_kv", "y1_recs", "y1_push", "y1_keys", "y1_apilog", "y1_hooklog", "y1_photos", "yq_repack", "yq_repack_file"];
async function yqCopy(req, env) {
  const out = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
  try {
    if (req.method !== "POST") return out({ error: "POST only" }, 405);
    const fb = await yqFb((req.headers.get("authorization") || "").replace(/^Bearer /, "")).catch(() => null);
    if (!fb || fb.email !== YQ_OWNER) return out({ error: "Only the YQI owner can do this" }, 403);
    const A = env.QADB, B = env.DB; if (!A || !B) return out({ error: "Both databases must be connected" }, 503);
    const b = await req.json().catch(() => ({}));
    if (b.step === "schema") {
      const r = (await A.prepare("SELECT type, name, sql FROM sqlite_master WHERE (name LIKE 'y1\\_%' ESCAPE '\\' OR name LIKE 'yq\\_%' ESCAPE '\\') AND sql IS NOT NULL ORDER BY CASE type WHEN 'table' THEN 0 ELSE 1 END").all()).results;
      const st = r.map(x => B.prepare(x.sql.replace(/^CREATE (TABLE|INDEX|UNIQUE INDEX) (?!IF NOT EXISTS)/i, "CREATE $1 IF NOT EXISTS ")));
      if (st.length) await B.batch(st); return out({ ok: true, made: r.map(x => x.name) });
    }
    if (b.step === "count") { const o = {}; for (const t of YQ_TABLES) { const n = async d => { try { return (await d.prepare("SELECT COUNT(*) n FROM " + t).first()).n; } catch (e) { return null; } }; o[t] = [await n(A), await n(B)]; } return out(o); }
    if (b.step === "rows") {
      const t = String(b.table || ""); if (!YQ_TABLES.includes(t)) return out({ error: "table?" }, 400);
      const big = t === "y1_photos" || t === "yq_repack_file", lim = big ? 8 : 200, off = Math.max(0, +b.offset || 0);
      const pk = (await A.prepare("SELECT name FROM pragma_table_info(?) WHERE pk>0 ORDER BY pk").bind(t).all()).results.map(x => x.name);
      const rows = (await A.prepare("SELECT * FROM " + t + (pk.length ? " ORDER BY " + pk.join(",") : "") + " LIMIT ? OFFSET ?").bind(lim, off).all()).results;
      if (rows.length) { const cols = Object.keys(rows[0]); await B.batch(rows.map(r => B.prepare("INSERT OR REPLACE INTO " + t + "(" + cols.join(",") + ") VALUES(" + cols.map(() => "?").join(",") + ")").bind(...cols.map(c => r[c] === undefined ? null : Array.isArray(r[c]) ? new Uint8Array(r[c]) : r[c])))); }
      return out({ ok: true, n: rows.length, next: rows.length === lim ? off + lim : null });
    }
    if (b.step === "split") { await B.prepare("INSERT OR REPLACE INTO y1_kv(k,v) VALUES('yq_split',?)").bind(JSON.stringify({ at: Date.now(), by: fb.email })).run(); YQ_SPLIT = true; return out({ ok: true }); }
    return out({ error: "step?" }, 400);
  } catch (e) { return out({ error: String(e && e.message || e) }, 500); }
}
