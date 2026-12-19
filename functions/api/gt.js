// Guide texts in other languages. POST {l} -> {m:{english: translated}} for anyone signed in. POST {l, put:{..}} only the owner.
import { signedIn } from "./f.js";
import { YQ_OWNER } from "../qa/api/[[path]].js";
const J = (s, b) => new Response(JSON.stringify(b), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
let READY = null;
const ready = (db) => READY || (READY = db.prepare("CREATE TABLE IF NOT EXISTS yq_gt (l TEXT NOT NULL, en TEXT NOT NULL, tr TEXT NOT NULL, at INTEGER, PRIMARY KEY(l, en))").run().catch((e) => { READY = null; throw e; }));
export async function onRequest({ request, env }) {
  try {
    if (!env.DB) return J(503, { error: "Database not connected" }); if (request.method !== "POST") return J(405, { error: "Not allowed" });
    const tok = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, ""), em = tok ? await signedIn(tok).catch(() => null) : null; if (!em) return J(401, { error: "Please sign in again" });
    const raw = await request.text(); if (raw.length > 200000) return J(413, { error: "Too much at once" }); const b = JSON.parse(raw) || {}, l = String(b.l || ""); if (!/^[a-zA-Z-]{2,8}$/.test(l)) return J(400, { error: "Not valid" }); await ready(env.DB);
    if (b.put) { if (em !== YQ_OWNER) return J(403, { error: "Only the owner" }); const L = Object.entries(b.put).filter(([k, v]) => k && typeof v === "string" && v.trim() && k.length < 600 && v.length < 1200).slice(0, 90); if (L.length) await env.DB.batch(L.map(([k, v]) => env.DB.prepare("INSERT OR REPLACE INTO yq_gt(l,en,tr,at) VALUES(?,?,?,?)").bind(l, k, v.trim(), Date.now()))); return J(200, { ok: true, n: L.length }); }
    const r = await env.DB.prepare("SELECT en,tr FROM yq_gt WHERE l=? LIMIT 2000").bind(l).all(); return J(200, { m: Object.fromEntries(r.results.map((x) => [x.en, x.tr])) });
  } catch (e) { if (e instanceof SyntaxError) return J(400, { error: "Not valid" }); console.log("gt", e && e.message); return J(503, { error: "Server is busy, try again" }); }
}
