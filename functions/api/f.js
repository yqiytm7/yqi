// YQI file store: photos, PDF and Excel kept in Cloudflare D1 (free: 5 GB, 5 million reads a day)
// instead of 700 KB base64 pieces inside Firestore.
// Who may read or write a file is decided by Firestore itself: this function asks Firestore for the
// file's record (ws/{ws}/blob/{id}) with the caller's own Firebase token, so the same security rules apply.
//   GET  /api/f?ws=..&id=..   -> the file
//   PUT  /api/f?ws=..&id=..   -> store the file (the record must already say st:"d1p", by: caller)
const PROJECT = "yqi-yunus", PART = 1500000, MAX = 10 * 1024 * 1024;
const J = (s, b) => new Response(JSON.stringify(b), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });

function emailOf(tok) {
  try { const p = tok.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"); return String(JSON.parse(atob(p + "===".slice((p.length + 3) % 4))).email || "").toLowerCase(); } catch (e) { return ""; }
}
async function record(ws, id, tok) {
  const u = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/ws/${encodeURIComponent(ws)}/blob/${id}`;
  const r = await fetch(u, { headers: { authorization: "Bearer " + tok } });
  if (r.status === 404) return { code: 404 };
  if (!r.ok) return { code: r.status === 401 ? 401 : 403 };
  const f = (await r.json()).fields || {}, s = (k) => (f[k] && (f[k].stringValue ?? f[k].integerValue)) || "";
  return { code: 200, st: s("st"), by: String(s("by")).toLowerCase(), ct: s("ct") || "application/octet-stream" };
}

export async function onRequest({ request, env }) {
  const url = new URL(request.url), ws = url.searchParams.get("ws") || "", id = url.searchParams.get("id") || "";
  if (!/^[0-9a-f]{32}$/.test(id) || !ws || ws.length > 80) return J(400, { error: "bad file id" });
  if (!env.DB) return J(503, { error: "file store not connected" });
  const tok = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!tok) return J(401, { error: "sign in first" });
  const rec = await record(ws, id, tok);
  if (rec.code !== 200) return J(rec.code, { error: rec.code === 404 ? "file not found" : "no access" });

  if (request.method === "GET") {
    const q = await env.DB.prepare("SELECT data FROM files WHERE ws = ?1 AND id = ?2 ORDER BY part").bind(ws, id).all();
    const rows = q.results || [];
    if (!rows.length) return J(404, { error: "file not in store" });
    const parts = rows.map((r) => new Uint8Array(r.data)), n = parts.reduce((a, p) => a + p.length, 0), out = new Uint8Array(n);
    let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
    return new Response(out, { headers: { "content-type": rec.ct, "cache-control": "private, max-age=31536000, immutable" } });
  }
  if (request.method === "PUT") {
    if (rec.st !== "d1p" || rec.by !== emailOf(tok)) return J(403, { error: "file record not ready" });
    const buf = new Uint8Array(await request.arrayBuffer());
    if (!buf.length || buf.length > MAX) return J(413, { error: "file too big" });
    const st = [env.DB.prepare("DELETE FROM files WHERE ws = ?1 AND id = ?2").bind(ws, id)];
    for (let i = 0, k = 0; i < buf.length; i += PART, k++) st.push(env.DB.prepare("INSERT INTO files (ws, id, part, data) VALUES (?1, ?2, ?3, ?4)").bind(ws, id, k, buf.subarray(i, i + PART)));
    await env.DB.batch(st);
    return J(200, { ok: true, size: buf.length });
  }
  return J(405, { error: "method" });
}
