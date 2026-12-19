// YQI file store: photos, PDF and Excel kept in Cloudflare D1 (free: 5 GB, 5 million reads a day)
// instead of 700 KB base64 pieces inside Firestore.
//   GET  /api/f?ws=..&id=..  -> the file. Needs a valid Firebase sign-in (checked here with Google's
//                               public keys, so it works even when Firebase's daily quota is used up).
//   PUT  /api/f?ws=..&id=..  -> store a file. Firestore decides: the caller must be able to read the
//                               file record ws/{ws}/blob/{id}, and it must say st:"d1p" and by: caller.
const PROJECT = "yqi-yunus", PART = 1500000, MAX = 10 * 1024 * 1024;
const JWKS = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
const J = (s, b) => new Response(JSON.stringify(b), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
let KEYS = null, KEYS_AT = 0;

function b64u(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
export async function signedIn(tok) {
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
async function record(ws, id, tok) {
  const u = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/ws/${encodeURIComponent(ws)}/blob/${id}`;
  const r = await fetch(u, { headers: { authorization: "Bearer " + tok } });
  if (!r.ok) return { code: r.status === 404 ? 404 : r.status === 429 ? 503 : 403 };
  const f = (await r.json()).fields || {}, s = (k) => (f[k] && (f[k].stringValue ?? f[k].integerValue)) || "";
  return { code: 200, st: s("st"), by: String(s("by")).toLowerCase(), mb: String(s("mb")).toLowerCase() };
}

export async function onRequest({ request, env }) {
  const url = new URL(request.url), ws = url.searchParams.get("ws") || "", id = url.searchParams.get("id") || "";
  if (!/^[0-9a-f]{32}$/.test(id) || !ws || ws.length > 80) return J(400, { error: "bad file id" });
  if (!env.DB) return J(503, { error: "file store not connected" });
  const tok = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const email = tok ? await signedIn(tok).catch(() => null) : null;
  if (!email) return J(401, { error: "sign in first" });

  if (request.method === "GET") {
    const m = await env.DB.prepare("SELECT ct FROM fmeta WHERE ws = ?1 AND id = ?2").bind(ws, id).first();
    if (!m) return J(404, { error: "file not in store" });
    const rows = (await env.DB.prepare("SELECT data FROM files WHERE ws = ?1 AND id = ?2 ORDER BY part").bind(ws, id).all()).results || [];
    if (!rows.length) return J(404, { error: "file not in store" });
    const parts = rows.map((r) => new Uint8Array(r.data)), out = new Uint8Array(parts.reduce((a, x) => a + x.length, 0));
    let o = 0; for (const x of parts) { out.set(x, o); o += x.length; }
    return new Response(out, { headers: { "content-type": m.ct || "application/octet-stream", "cache-control": "private, max-age=31536000, immutable" } });
  }
  if (request.method === "PUT") {
    const rec = await record(ws, id, tok);
    if (rec.code !== 200) return J(rec.code, { error: rec.code === 503 ? "Firebase is busy, try later" : "no access" });
    if (rec.st !== "d1p" || (rec.by !== email && rec.mb !== email)) return J(403, { error: "file record not ready" });
    const buf = new Uint8Array(await request.arrayBuffer());
    if (!buf.length || buf.length > MAX) return J(413, { error: "file too big" });
    const ct = (request.headers.get("x-file-type") || "application/octet-stream").slice(0, 120);
    const st = [env.DB.prepare("DELETE FROM files WHERE ws = ?1 AND id = ?2").bind(ws, id)];
    for (let i = 0, k = 0; i < buf.length; i += PART, k++) st.push(env.DB.prepare("INSERT INTO files (ws, id, part, data) VALUES (?1, ?2, ?3, ?4)").bind(ws, id, k, buf.subarray(i, i + PART)));
    st.push(env.DB.prepare("INSERT OR REPLACE INTO fmeta (ws, id, ct, size, by, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)").bind(ws, id, ct, buf.length, email, Date.now()));
    await env.DB.batch(st);
    return J(200, { ok: true, size: buf.length });
  }
  return J(405, { error: "method" });
}
