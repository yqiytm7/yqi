#!/usr/bin/env python3
"""YQI Inspections (QA app) inside YQI at /qa.

  python3 tools/qa_build.py [path/to/yqi-inspections/site]

Takes the QA app exactly as built in the yqi-inspections repo (site/) and writes:
  qa/                          the QA screens, served at /qa/ (paths moved from / to /qa/)
  functions/qa/api/[[path]].js the QA server (site/_worker.js) answering /qa/api/*, using the D1 binding QADB
  _headers                     the QA security headers for /qa/* (CSP hashes recomputed)
The QA database is the same one the standalone app uses (yqi-inspections-db), bound to yqi-app as QADB.
"""
import os, re, sys, json, shutil, hashlib, base64

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SRC = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "..", "yqi-inspections", "site"))
OUT = os.path.join(ROOT, "qa")
FN = os.path.join(ROOT, "functions", "qa", "api")
COPY = ["icon-192.png", "icon-512.png", "icon-l2-192.png", "icon-l2-512.png", "icon-l2-96.png", "icon-l2-app.png", "icon.svg",
        "lamp-leaf.webp", "lamp-tick.webp", "mark-dark.png", "mark-light.png"]

def must(s, a, b, n=None):
    c = s.count(a)
    if c == 0 or (n is not None and c != n): raise SystemExit("qa_build: expected %s × %r, found %d" % (n or "≥1", a[:80], c))
    return s.replace(a, b)

# ---------- front end: every own path from / to /qa/
h = open(os.path.join(SRC, "index.html"), encoding="utf-8").read()
h = re.sub(r"""(['"`(])/(api|sw\.js|manifest\.webmanifest|icon-|mark-|lamp-|developers|\?|#)""", r"\1/qa/\2", h)
h = must(h, "${location.origin}/#report-", "${location.origin}/qa/#report-", 1)
h = must(h, "${location.origin}/api/v1/", "${location.origin}/qa/api/v1/", 1)
h = must(h, "navigator.serviceWorker.register('/qa/sw.js')", "navigator.serviceWorker.register('/qa/sw.js',{scope:'/qa/'})", 1)
left = re.findall(r"""(?:['"`(]|origin\+)/(?!qa/)(?:api|sw\.js|manifest|icon-|mark-|lamp-|developers|\?r=|#join|\?vas)""", h)
if left: raise SystemExit("qa_build: paths still at / : %r" % left[:5])
os.makedirs(OUT, exist_ok=True)
open(os.path.join(OUT, "index.html"), "w", encoding="utf-8").write(h)

# service worker, manifest, developer page
sw = open(os.path.join(SRC, "sw.js"), encoding="utf-8").read()
sw = re.sub(r"""(['"])/(index\.html|manifest\.webmanifest|icon-|mark-|lamp-|api/)""", r"\1/qa/\2", sw)
sw = sw.replace("'/'", "'/qa/'").replace("u.pathname.startsWith('/api/')", "u.pathname.startsWith('/qa/api/')")
sw = sw.replace("const C='yqi-v", "const C='yqiqa-v")
if re.search(r"""['"]/(?!qa/)[a-z]""", sw): raise SystemExit("qa_build: sw.js still has / paths")
open(os.path.join(OUT, "sw.js"), "w", encoding="utf-8").write(sw)
m = json.load(open(os.path.join(SRC, "manifest.webmanifest"), encoding="utf-8"))
fix = lambda p: "/qa" + p if isinstance(p, str) and p.startswith("/") else p
m["id"] = "/qa/"; m["scope"] = "/qa/"; m["start_url"] = "/qa/"
for ic in m.get("icons", []): ic["src"] = fix(ic["src"])
for sc in m.get("shortcuts", []):
    sc["url"] = fix(sc["url"])
    for ic in sc.get("icons", []): ic["src"] = fix(ic["src"])
json.dump(m, open(os.path.join(OUT, "manifest.webmanifest"), "w", encoding="utf-8"), ensure_ascii=False)
d = open(os.path.join(SRC, "developers.html"), encoding="utf-8").read()
d = re.sub(r"""(['"`(])/(api|icon-|mark-)""", r"\1/qa/\2", d)
d = d.replace("location.origin+'/api", "location.origin+'/qa/api").replace("${location.origin}/api", "${location.origin}/qa/api")
open(os.path.join(OUT, "developers.html"), "w", encoding="utf-8").write(d)
for f in COPY: shutil.copy(os.path.join(SRC, f), os.path.join(OUT, f))

# ---------- server: the QA worker answers /qa/api/* inside YQI's Pages Functions
w = open(os.path.join(SRC, "_worker.js"), encoding="utf-8").read()
w = must(w, "export default {", "const QAW = {", 1)
# YQI single sign-in: /api/sso, a view-only role for YQI viewers, and the YQI e-mail link on a QA account
w = must(w, '  if (at("GET", "/status")) return J({ setup: false, photos: "d1", now: Date.now() });\n',
         '  if (at("GET", "/status")) return J({ setup: false, photos: "d1", now: Date.now() });\n  if (at("POST", "/sso")) return J(await yqSso(db, req, ip));\n', 1)
w = must(w, "const ROLES0 = { admin:", 'const ROLES0 = { yqview: { name: "View only (YQI)", field: false, scope: "all", perms: P("view", { users: "none", config: "none", product: "none", accessories: "none", barcode: "none", repacking: "none", assign: "none" }) }, admin:', 1)
w = must(w, 'if (b.profile) { for (const k of ["empid", "unit", "email", "mobile"]) if (b.profile[k] != null) info[k] = T(b.profile[k]);',
         'if (b.profile) { for (const k of ["empid", "unit", "email", "mobile"]) if (b.profile[k] != null) info[k] = T(b.profile[k]); if (b.profile.yqi != null) { if (!adm) throw new E("Only an admin can link a YQI login", 403); info.yqi = uname(b.profile.yqi); kill(); }', 1)
w = must(w, '  if (at("GET", "/boot")) {', '  if (at("GET", "/yq/ins")) return J(await yqIns(db, S));\n  if (at("GET", "/boot")) {', 1)
w = must(w, "const r = await fetch(OLD, {", "const r = null && await fetch(OLD, {", 1)   # no link to the separate QA app
w += open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "qa_sso.js"), encoding="utf-8").read()
w += """
// ---- YQI: this server runs inside YQI at /qa/api/* with its database bound as QADB
// QA's data lives in YQI's own database (binding DB = yqi-data). Once, the data of the separate QA app
// (yqi-inspections-db, binding QADB) was copied in by /qa/api/yq/copy; after that the two are not connected.
let YQ_SPLIT = false;
export async function onRequest(ctx) {
  const { request, env } = ctx;
  const u = new URL(request.url);
  if (u.pathname === "/qa/api/yq/copy") return yqCopy(request, env);
  if (!YQ_SPLIT && env.DB) { try { YQ_SPLIT = !!(await env.DB.prepare("SELECT 1 k FROM y1_kv WHERE k='yq_split'").first()); } catch (e) {} }
  const db = YQ_SPLIT ? env.DB : env.QADB;
  if (!db) return new Response(JSON.stringify({ error: "QA database is not connected" }), { status: 503, headers: { "content-type": "application/json" } });
  u.pathname = u.pathname.replace(/^\\/qa\\/api\\//, "/api/");
  const req = new Request(u.toString(), request);
  return QAW.fetch(req, Object.assign({}, env, { DB: db }), ctx);
}
"""
os.makedirs(FN, exist_ok=True)
open(os.path.join(FN, "[[path]].js"), "w", encoding="utf-8").write("// YQI Inspections server, built by tools/qa_build.py from yqi-inspections/site/_worker.js — do not edit here.\n" + w)

# ---------- security headers for /qa (same as the standalone app; CSP hashes of the new inline scripts)
hdr = open(os.path.join(SRC, "_headers"), encoding="utf-8").read()
csp = re.search(r"Content-Security-Policy: (.*)", hdr).group(1)
hashes = ["'sha256-%s'" % base64.b64encode(hashlib.sha256(s.encode("utf-8")).digest()).decode() for s in re.findall(r"<script>([\s\S]*?)</script>", h)]
csp = re.sub(r"(script-src 'self') (?:'sha256-[^']+' ?)+", lambda mm: mm.group(1) + " " + " ".join(hashes) + " ", csp)
csp = csp.replace("manifest-src 'self'", "manifest-src 'self'")
block = ("/qa/*\n  X-Frame-Options: SAMEORIGIN\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n"
         "  Permissions-Policy: camera=(self), geolocation=(self), microphone=(), payment=()\n"
         "/qa/\n  Content-Security-Policy: %s\n/qa/index.html\n  Content-Security-Policy: %s\n" % (csp, csp))
hp = os.path.join(ROOT, "_headers"); old = open(hp, encoding="utf-8").read() if os.path.exists(hp) else ""
old = re.sub(r"# QA-START[\s\S]*?# QA-END\n", "", old)
open(hp, "w", encoding="utf-8").write(old + "# QA-START (tools/qa_build.py)\n" + block + "# QA-END\n")

# ---------- routes: Functions also run for /qa/api/*
rp = os.path.join(ROOT, "_routes.json"); r = json.load(open(rp))
if "/qa/api/*" not in r["include"]: r["include"].append("/qa/api/*"); json.dump(r, open(rp, "w"))
print("qa built from", SRC, "·", len(hashes), "inline scripts ·", round(len(h) / 1e6, 2), "MB")
