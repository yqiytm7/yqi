// Who did what in YQI. One table in YQI's own database (D1, binding DB). The person always comes from the checked
// sign-in, never from what the page says. Used by /api/act (YQI) and by the QA inspection server's middleware.
const DAY = 864e5, SAME = 10 * 60e3;
let READY = null;
export const ready = (db) => READY || (READY = db.batch([
  "CREATE TABLE IF NOT EXISTS yq_act (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, first INTEGER, em TEXT NOT NULL, nm TEXT, op TEXT NOT NULL, sec TEXT NOT NULL, ref TEXT, txt TEXT, more TEXT, n INTEGER, dev TEXT)",
  "CREATE INDEX IF NOT EXISTS yq_act_at ON yq_act(at)",
  "CREATE INDEX IF NOT EXISTS yq_act_em ON yq_act(em, at)",
].map((q) => db.prepare(q))).catch((e) => { READY = null; throw e; }));
export const T = (v, n) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, n);
export const OPS = ["add", "change", "delete", "upload", "download", "access", "open"];
export const device = (h) => { h = String(h || ""); return /iPhone|iPad/.test(h) ? "iPhone or iPad" : /Android/.test(h) ? "Android phone" : /Windows/.test(h) ? "Windows computer" : /Mac OS/.test(h) ? "Mac" : /Linux/.test(h) ? "Linux computer" : ""; };
// the same thing changed again within 10 minutes stays one line
export async function add(db, rows) {
  await ready(db);
  for (const r of rows) {
    const old = ["change", "open"].includes(r.op) ? await db.prepare("SELECT id, more, txt FROM yq_act WHERE em=?1 AND op=?2 AND sec=?3 AND ref=?4 AND at>?5 ORDER BY id DESC LIMIT 1").bind(r.em, r.op, r.sec, r.ref, r.at - SAME).first() : null;
    if (old) {
      const L = String(old.more || "").split("\n").filter(Boolean); for (const x of String(r.more || "").split("\n").filter(Boolean)) if (L[L.length - 1] !== x) L.push(x);
      await db.prepare("UPDATE yq_act SET at=MAX(at,?2), n=n+?3, more=?4, txt=?5 WHERE id=?1").bind(old.id, r.at, r.n, L.slice(-40).join("\n").slice(0, 5000), r.txt || old.txt).run();
    } else await db.prepare("INSERT INTO yq_act(at,first,em,nm,op,sec,ref,txt,more,n,dev) VALUES(?1,?1,?2,?3,?4,?5,?6,?7,?8,?9,?10)").bind(r.at, r.em, r.nm, r.op, r.sec, r.ref, r.txt, r.more, r.n, r.dev).run();
  }
  if (Math.random() < 0.01) await db.prepare("DELETE FROM yq_act WHERE at<?").bind(Date.now() - 400 * DAY).run();
}
