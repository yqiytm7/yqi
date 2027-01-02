#!/usr/bin/env python3
"""QC inspection (floor checks): builds stg/qci.js from tools/qc_src.
  python3 tools/qc_mount.py
Two pages in one file, each opened in its own frame so its styles never touch YQI:
  app.html = phone app, QC does the checks      common.js + pack.js + co.js + cut.js + rep.js + pick.js + sec.js + at.js + perf.js + del.js + app_view.js + at_app.js + mine.js + app_main.js
  web.html = web, management only sees them     common.js + pack.js + co.js + cut.js + rep.js + pick.js + sec.js + at.js + perf.js + del.js + web_view.js + dash.js + old_data.js + old_view.js + web_main.js
How they are opened is in stg/app/09-wastage.js (qciOpen). The server is functions/api/qc.js; sections and saved signatures: functions/api/qs.js; who is where on the floor: functions/api/at.js."""
import base64, json, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "qc_src"))
R = lambda f: open(f, encoding="utf-8").read()
yun = "data:image/jpeg;base64," + base64.b64encode(open("yunus.jpg", "rb").read()).decode()
common = R("common.js") + "\n" + R("pack.js") + "\n" + R("co.js") + "\n" + R("cut.js") + "\n" + R("rep.js") + "\n" + R("pick.js") + "\n" + R("sec.js") + "\n" + R("at.js") + "\n" + R("perf.js") + "\n" + R("del.js")
def page(html, js):
    code = "\n".join(js).replace("@@YUNUS@@", yun); assert "</script" not in code
    return R(html).replace("@@WCSS@@", R("web.css")).replace("@@CSS@@", R("qc.css")).replace("@@ACSS@@", R("app.css")).replace("@@JS@@", code)
S = {"app": page("app.html", [common, R("app_view.js"), R("at_app.js"), R("mine.js"), R("app_main.js")]), "web": page("web.html", [common, R("web_view.js"), R("dash.js"), R("old_data.js"), R("old_view.js"), R("web_main.js")])}
out = "// built by tools/qc_mount.py from tools/qc_src: do not edit here\nwindow.YQQC_SRC=" + json.dumps(S, ensure_ascii=True).replace("</", "<\\/") + ";\n"
open("../../stg/qci.js", "w", encoding="utf-8").write(out); print("stg/qci.js", len(out))
