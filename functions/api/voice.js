// YQI · Altron voice: turns Altron's spoken answer into the trained voice (private Hugging Face Space).
//   POST /api/voice   body: audio (wav)   header: authorization: Bearer <Firebase sign-in>
// Needs Cloudflare Pages variables: HF_TOKEN (secret, read access) and VOICE_URL (https://<user>-altron-voice.hf.space).
const PROJECT = "yqi-yunus";
const JWKS = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
let KEYS = null, KEYS_AT = 0;
const J = (s, b) => new Response(JSON.stringify(b), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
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

export async function onRequest({ request, env }) {
  if (request.method === "GET") return J(200, { ok: true, ready: !!(env.HF_TOKEN && env.VOICE_URL) });
  if (request.method !== "POST") return J(405, { error: "method" });
  const tok = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const email = tok ? await signedIn(tok).catch(() => null) : null;
  if (!email) return J(401, { error: "sign in first" });
  if (!env.HF_TOKEN || !env.VOICE_URL) return J(503, { error: "voice not set up" });
  const body = await request.arrayBuffer(); if (!body.byteLength || body.byteLength > 8e6) return J(400, { error: "audio size" });
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 28000);
  try {
    const r = await fetch(String(env.VOICE_URL).replace(/\/+$/, "") + "/convert", { method: "POST", body, headers: { authorization: "Bearer " + env.HF_TOKEN, "content-type": "application/octet-stream" }, signal: ctl.signal });
    if (!r.ok) return J(502, { error: "voice server " + r.status });
    return new Response(r.body, { headers: { "content-type": "audio/wav", "cache-control": "no-store", "x-seconds": r.headers.get("x-seconds") || "" } });
  } catch (e) { return J(504, { error: "voice server slow" }); } finally { clearTimeout(t); }
}
