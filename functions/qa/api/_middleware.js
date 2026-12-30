// QA inspection: every saved change leaves one line in YQI's activity list (who, what, when).
// It only looks at what the QA server has already accepted. If writing the line fails, the person's work is not touched.
import { add, T, device } from "../../lib/act.js";
const KIND = { ins: "QA inspection", capa: "CAPA", po: "Orders", org: "Factories and labs", item: "Items", sty: "Styles", mat: "Materials", lab: "Lab tests", acc: "Accreditation", rpt: "QA reports", cfg: "QA setup" };
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((x) => x.toString(16).padStart(2, "0")).join("");
const dec = (s) => { try { return decodeURIComponent(s); } catch (e) { return s; } };
const REC = "SELECT " + ["no", "name", "type", "client", "po", "status", "result", "inspector", "date", "deleted"].map((k) => `json_extract(data,'$.${k}') ${k}`).join(", ") + " FROM y1_recs WHERE kind=?1 AND id=?2";
const USR = "SELECT username, name, role, active FROM y1_users WHERE id=?";
const s = (v) => v == null || typeof v === "object" ? "" : String(v);
const diff = (a, b, K) => K.filter(([k]) => s(a[k]) !== s(b[k])).map(([k, n]) => n + ": " + (T(a[k], 60) || "empty") + " → " + (T(b[k], 60) || "empty"));
const PLAIN = [
  [/^\/users$/, "POST", "access", "People", "New QA account"], [/^\/roles$/, "PUT", "access", "People", "QA roles and rights"],
  [/^\/invite$/, "POST", "access", "People", "Join link made"], [/^\/invite\/del$/, "POST", "access", "People", "Join link switched off"],
  [/^\/apikeys$/, "POST", "access", "Connections", "API key made"], [/^\/apikeys\//, "DELETE", "delete", "Connections", "API key removed"],
  [/^\/webhooks$/, "POST", "add", "Connections", "Webhook"], [/^\/webhooks\/[^/]+$/, "PUT", "change", "Connections", "Webhook switched"], [/^\/webhooks\//, "DELETE", "delete", "Connections", "Webhook"],
  [/^\/ol$/, "PUT", "upload", "One-liner", "One-liner inside QA inspection"], [/^\/bcm$/, "POST", "upload", "QA setup", "Barcode layouts"],
  [/^\/offer$/, "POST", "add", "QA inspection", "Lot offered for inspection"], [/^\/offer\//, "DELETE", "delete", "QA inspection", "Offer taken back"],
  [/^\/rel\//, "POST", "change", "QA inspection", "Release note"], [/^\/shadow$/, "POST", "add", "QA inspection", "Shadow audit"], [/^\/cmt$/, "POST", "add", "QA inspection", "Comment on a report"], [/^\/fix$/, "POST", "change", "QA inspection", "Finished report corrected"],
  [/^\/demo$/, "POST", "add", "QA setup", "Sample reports"], [/^\/demo$/, "DELETE", "delete", "QA setup", "Sample reports"],
  [/^\/repack\/rec\//, "PUT", "change", "Repacking", "Repacking report"], [/^\/repack\/rec\//, "DELETE", "delete", "Repacking", "Repacking report"], [/^\/password$/, "POST", "change", "People", "Own QA password"]];
export async function onRequest({ request, env, next, waitUntil }) {
  const m = request.method; if (m === "GET" || m === "OPTIONS" || !env.DB) return next();
  const p = new URL(request.url).pathname.replace(/^\/qa\/api/, ""), db = env.DB, rec = m === "PUT" && /^\/rec\/(\w+)\/(.+)$/.exec(p), usr = m === "PUT" && /^\/users\/([\w-]+)$/.exec(p), pl = PLAIN.find((x) => x[1] === m && x[0].test(p));
  if (!rec && !usr && !pl) return next();
  let old = null; try {
    if (rec) old = await db.prepare(REC).bind(rec[1], dec(rec[2])).first();
    if (usr) old = await db.prepare(USR).bind(usr[1]).first();
  } catch (e) {}
  const r = await next(); if (!r.ok) return r;
  const work = (async () => {
    const t = (request.headers.get("authorization") || "").replace(/^Bearer /, ""); if (!t) return;
    const u = await db.prepare("SELECT u.username, u.name, u.info FROM y1_sessions s JOIN y1_users u ON u.id=s.uid WHERE s.h=?").bind(await sha(t)).first(); if (!u) return;
    let inf = {}; try { inf = JSON.parse(u.info); } catch (e) {}
    const row = { at: Date.now(), em: T(inf.yqi || inf.email || u.username, 120).toLowerCase(), nm: T(u.name, 60), n: 1, more: "", ref: "", txt: "", dev: device(request.headers.get("user-agent")) };
    if (rec) {
      const id = dec(rec[2]), x = await db.prepare(REC).bind(rec[1], id).first(); if (!x) return; const o = old || {}, gone = x.deleted && !o.deleted;
      const ch = old ? diff(o, x, [["status", "Status"], ["type", "Type"], ["result", "Result"], ["inspector", "Inspector"], ["date", "Date"], ["client", "Customer"], ["name", "Name"]]) : [x.status && "Status: " + T(x.status, 40), x.inspector && "Inspector: " + T(x.inspector, 60)].filter(Boolean);
      Object.assign(row, { sec: KIND[rec[1]] || "QA inspection", op: gone ? "delete" : old ? "change" : "add", ref: T(id, 120), txt: [T(x.no || x.name || id, 80), x.po && x.po !== x.no && "PO " + T(x.po, 40), T(x.client, 40)].filter(Boolean).join(" · "), more: ch.join("\n") });
    } else if (usr) {
      const x = (await db.prepare(USR).bind(usr[1]).first()) || {}, o = old || {}; Object.assign(row, { sec: "People", op: "access", ref: usr[1], txt: T(x.name || x.username, 80) + " in QA inspection", more: diff({ ...o, active: o.active ? "on" : "off" }, { ...x, active: x.active ? "on" : "off" }, [["role", "Work"], ["active", "QA inspection"], ["name", "Name"]]).join("\n") || "Details, phone or password changed" });
    } else Object.assign(row, { op: pl[2], sec: pl[3], ref: T(p, 120), txt: pl[4] });
    await add(db, [row]);
  })().catch((e) => console.log("act", e && e.message));
  if (waitUntil) waitUntil(work); else await work; return r;
}
