#!/usr/bin/env python3
"""Floor map (the mill in 3D): builds stg/map3d.js from tools/map_src.
  python3 tools/map_mount.py
map.html + map.css + map.js (with metro.js, the Quality Metro around the mill, metro.css, photo.js, the realistic picture with its files in map3r/, and people.js, who is on the floor now) become one page in a string (window.YQMAP_SRC). YQI opens it in its own frame, so its styles never touch YQI: fmOpen in stg/app/02-home.js.
The 3D library (three.js 0.147, MIT) comes from cdn.jsdelivr.net, or unpkg.com when that host does not answer; the service worker keeps it.
The real floor layouts are NOT in this public repository: the owner loads them once from the map (ws/_all/homecfg/map in the database)."""
import glob, hashlib, json, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "map_src"))
R = lambda f: open(f, encoding="utf-8").read()
LIBS = ["build/three.min.js"] + ["examples/js/" + x for x in ("shaders/CopyShader.js", "shaders/LuminosityHighPassShader.js", "postprocessing/EffectComposer.js", "postprocessing/Pass.js", "postprocessing/RenderPass.js", "postprocessing/ShaderPass.js", "postprocessing/UnrealBloomPass.js")]
PHV = hashlib.sha256(b"".join(open(f, "rb").read() for f in sorted(glob.glob("../../map3r/*")))).hexdigest()[:10]  # the files of the realistic picture (map3r/, one folder for staging and live) get a new number when one changes
js = R("map.js").replace("/*@@METRO@@*/", R("metro.js")).replace("/*@@PHOTO@@*/", R("photo.js").replace("@@PHV@@", PHV)).replace("/*@@PEOPLE@@*/", R("people.js"))
assert "function metro3" in js and "function photoWorld" in js
boot = """(function(){var L=%s,H=['https://cdn.jsdelivr.net/npm/three@0.147.0/','https://unpkg.com/three@0.147.0/'],M=function(){
%s
};
var bad=function(){document.getElementById('ldg').textContent='The 3D map needs internet the first time. Check it and open the map again.';parent.__YQMAP.up()},all=function(h){var n=L.length,er=0;L.forEach(function(x){var s=document.createElement('script');s.src=H[h]+x;s.async=false;s.onload=function(){if(er||--n)return;try{M()}catch(e){console.error(e);document.getElementById('ldg').textContent='The map could not start: '+e.message;parent.__YQMAP.up(e)}};s.onerror=function(){if(er)return;er=1;h+1<H.length?all(h+1):bad()};document.head.appendChild(s)})};all(0)})();""" % (json.dumps(LIBS), js)
assert "</script" not in boot
page = R("map.html").replace("@@CSS@@", R("map.css") + R("metro.css")).replace("@@JS@@", boot)
out = "// built by tools/map_mount.py from tools/map_src: do not edit here\nwindow.YQMAP_SRC=" + json.dumps(page, ensure_ascii=True).replace("</", "<\\/") + ";\n"
open("../../stg/map3d.js", "w", encoding="utf-8").write(out); print("stg/map3d.js", len(out))
