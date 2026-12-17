// YQI · Altron voice: speaks Altron's answer in the boss's voice.
//   POST /api/voice   {"text": "..."}   header: authorization: Bearer <Firebase sign-in>   ->  audio/wav
// Voice cloning by OmniVoice (k2-fsa, free Hugging Face ZeroGPU Space) from a short reference clip kept in a PRIVATE
// Hugging Face repo. Uses the owner's HF_TOKEN (Cloudflare secret), so the free daily quota of that account is used.
// Same sentences come from Cloudflare's cache, so they cost nothing.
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

const SPACE = "https://k2-fsa-omnivoice.hf.space";
let REF = null, REF_AT = 0;
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
async function refPath(env, fresh) {
  if (REF && !fresh && Date.now() - REF_AT < 20 * 60e3) return REF;
  const H = { authorization: "Bearer " + env.HF_TOKEN };
  const r = await fetch("https://huggingface.co/" + (env.VOICE_REPO || "hamza122005/altron-voice-model") + "/resolve/main/ref.wav", { headers: H });
  if (!r.ok) throw new Error("reference clip " + r.status);
  const fd = new FormData(); fd.append("files", new Blob([await r.arrayBuffer()], { type: "audio/wav" }), "ref.wav");
  const u = await fetch(SPACE + "/gradio_api/upload", { method: "POST", body: fd, headers: H });
  if (!u.ok) throw new Error("upload " + u.status);
  REF = (await u.json())[0]; REF_AT = Date.now(); return REF;
}
async function synth(env, text, lang, fresh) {
  const H = { authorization: "Bearer " + env.HF_TOKEN }, ref = await refPath(env, fresh);
  const c = await fetch(SPACE + "/gradio_api/call/_clone_fn", { method: "POST", headers: { ...H, "content-type": "application/json" },
    body: JSON.stringify({ data: [text, lang, { path: ref, meta: { _type: "gradio.FileData" } }, "", "", 32, 2, true, 1, null, true, true] }) });
  if (!c.ok) throw new Error("call " + c.status);
  const ev = (await c.json()).event_id, s = await (await fetch(SPACE + "/gradio_api/call/_clone_fn/" + ev, { headers: H })).text();
  const lines = s.trim().split("\n"), last = lines[lines.length - 1].replace(/^data:\s*/, ""), kind = (s.match(/event:\s*(\w+)/g) || []).pop() || "";
  if (/error/.test(kind)) throw new Error("space error");
  const d = JSON.parse(last), url = d && d[0] && (d[0].url || (d[0].path && SPACE + "/gradio_api/file=" + d[0].path));
  if (!url) throw new Error("no audio");
  const a = await fetch(url, { headers: H }); if (!a.ok) throw new Error("audio " + a.status);
  return await a.arrayBuffer();
}
export async function onRequest({ request, env, waitUntil }) {
  if (request.method === "GET") return J(200, { ok: true, ready: !!env.HF_TOKEN });
  if (request.method !== "POST") return J(405, { error: "method" });
  const tok = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const email = tok ? await signedIn(tok).catch(() => null) : null;
  if (!email) return J(401, { error: "sign in first" });
  if (!env.HF_TOKEN) return J(503, { error: "voice not set up" });
  const b = await request.json().catch(() => ({}));
  // Browser voice files (boss voice made on the device, no daily limit): streamed from the private repo to signed-in users only.
  const MF = { hubert: "onnx/hubert_q8.onnx", rvc: "onnx/rvc.onnx", meta: "onnx/meta.json", s0: "samples/src.mp3", s1: "samples/boss_fp32.mp3", s2: "samples/boss_q8.mp3" };
  if (b.model) {
    const f = MF[b.model]; if (!f) return J(400, { error: "model" });
    const r = await fetch("https://huggingface.co/" + (env.VOICE_REPO || "hamza122005/altron-voice-model") + "/resolve/main/" + f, { headers: { authorization: "Bearer " + env.HF_TOKEN } });
    if (!r.ok) return J(502, { error: "model " + r.status });
    return new Response(r.body, { headers: { "content-type": b.model === "meta" ? "application/json" : /^s\d$/.test(b.model) ? "audio/mpeg" : "application/octet-stream", "cache-control": "no-store" } });
  }
  const text = String(b.text || "").replace(/\s+/g, " ").trim().slice(0, 600), lang = /^[A-Za-z ]{2,30}$/.test(b.lang || "") ? b.lang : "Urdu";
  if (!text) return J(400, { error: "text" });
  const key = new Request("https://yqi-voice.cache/" + hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(lang + "|" + text))));
  const cache = caches.default, hit = await cache.match(key);
  if (hit) return new Response(hit.body, { headers: { "content-type": "audio/wav", "x-cache": "hit" } });
  let audio;
  try { audio = await synth(env, text, lang, false); }
  catch (e) { try { audio = await synth(env, text, lang, true); } catch (e2) { return J(502, { error: String(e2.message || e2) }); } }
  const res = new Response(audio, { headers: { "content-type": "audio/wav", "cache-control": "public, max-age=2592000" } });
  try { waitUntil(cache.put(key, res.clone())); } catch (e) {}
  return new Response(audio, { headers: { "content-type": "audio/wav", "x-cache": "miss" } });
}
