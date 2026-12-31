#!/usr/bin/env python3
"""Floor map: makes the still pictures of the panel on Home and the places of its labels, from the same 3D mill (run tools/map_mount.py first).
  python3 tools/map_shot.py [low]
Writes stg/yqi-mill-winter.webp (December to February) and stg/yqi-mill-day.webp, and the label places FMXY in stg/app/02-home.js (then run tools/appjs.py build).
No numbers and no names are in the pictures. Needs Google Chrome and playwright; THREE_DIR = a folder with three.js 0.147 when the CDN cannot be reached."""
import io, json, os, re, sys
from PIL import Image
from playwright.sync_api import sync_playwright
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
W, H, LOWQ = 1980, 600, "low" in sys.argv; CAM = dict(th=.07, ph=1.07, d=178, x=16, y=0, z=8)
src = json.loads(re.search(r"YQMAP_SRC=(.*);\n$", open("stg/map3d.js", encoding="utf-8").read(), re.S).group(1).replace("<\\/", "</"))
def r(a, b):
    global src
    if src.count(a) != 1: raise SystemExit("%d times: %s" % (src.count(a), a[:70]))
    src = src.replace(a, b)
r("return{paint,focus,lf:", "window.__M={C,E1,cam,BL,X3,R3,B};return{paint,focus,lf:"); r("let snA=.62;", "let snA=1;"); r("const home=()=>{", "const home=()=>{Object.assign(E1,%s);Object.assign(C,E1);return;" % json.dumps(CAM)); r("const view=()=>{", "const view=()=>{cam.setViewOffset(vw,vh,0,0,vw,vh);cam.updateProjectionMatrix();return;")
home = open("stg/app/02-home.js", encoding="utf-8", newline="").read(); i = home.index("FMB = [") + 6; FMB = json.loads(home[i:home.index(";\n", i)].replace("FMS3", '["Cutting","Stitching","Packing"]'))
def spread(P, pw=1040, ph=315):
    """labels of the panel (in its size on a 1366 screen) move apart a little, so that none covers another, the title or the buttons"""
    wd = [82, 82, 92, 104, 108, 108, 100, 106, 106, 106, 106, 106, 106, 110, 104, 88, 68]; P0 = [(x * pw / 100, y * ph / 100) for x, y in P]; Q = [list(x) for x in P0]; box = [(11, 11, 259, 54), (880, 11, 1028, 37), (766, 273, 1028, 304)]
    for _ in range(500):
        for i in range(len(Q)):
            for j in range(i + 1, len(Q)):
                wx = (wd[i] + wd[j]) / 2 + 3 - abs(Q[i][0] - Q[j][0]); wy = 21 - abs(Q[i][1] - Q[j][1])
                if wx > 0 and wy > 0: k, w = (1, wy) if wy <= wx else (0, wx); d = 1 if Q[i][k] > Q[j][k] else -1; Q[i][k] += d * w * .26; Q[j][k] -= d * w * .26
            for a, b, c, d in box:
                if a - wd[i] / 2 - 4 < Q[i][0] < c + wd[i] / 2 + 4 and b - 12 < Q[i][1] < d + 12: Q[i][1] += (1 if b < 100 else -1) * 1.5
            Q[i] = [max(wd[i] / 2 + 4, min(pw - wd[i] / 2 - 4, Q[i][0] + (P0[i][0] - Q[i][0]) * .01)), max(14, min(ph - 14, Q[i][1] + (P0[i][1] - Q[i][1]) * .01))]
    return [[round(x / pw * 100, 1), round(y / ph * 100, 1)] for x, y in Q]
init = "window.__YQMAP={B:%s,pack:null,stat:()=>({n:0,p:0,f:0,s:0,c:0,m:0,mi:0,q:0,pp:null,o:null}),score:()=>null,owner:false,cust:'',go:{},data:()=>({R:[],O:[],H:[],K:[],P:{},st:20000,end:20400,at:1,un:[],unN:0,ol:''}),more:()=>new Promise(()=>{}),up(){window.__UP=1},close(){},again(){},ytm(){}};try{localStorage.setItem('yqfp_snow','%s')}catch(e){}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]); XY = None
    for name, snow in (("winter", 1), ("day", 0)):
        g = b.new_context(viewport={"width": W, "height": H}).new_page(); g.set_default_timeout(300000); g.on("pageerror", lambda e: print("error", str(e)[:300]))
        g.add_init_script(init % (json.dumps(FMB), snow))
        def rt(q):
            u = q.request.url
            if u.startswith("http://localhost/shot"): return q.fulfill(body=src, content_type="text/html; charset=utf-8")
            if "three@0.147.0/" in u and os.environ.get("THREE_DIR"): return q.fulfill(path=os.path.join(os.environ["THREE_DIR"], u.split("0.147.0/")[1]), content_type="text/javascript")
            return q.continue_() if "three@0.147.0/" in u or u.startswith("blob:") or u.startswith("data:") else q.abort()
        g.route("**/*", rt); g.goto("http://localhost/shot?" + ("low" if LOWQ else "hq")); g.wait_for_function("window.__M", timeout=120000)
        g.add_style_tag(content="body>*:not(#map),#map>*:not(#wd),#lab,#snw,canvas:not(#cv){display:none!important}#map,#wd{position:fixed!important;inset:0!important;border-radius:0!important}")
        g.wait_for_timeout(9000 if LOWQ else 30000); png = g.screenshot(type="png"); im = Image.open(io.BytesIO(png)).convert("RGB").point(lambda v: round(255 * (v / 255) ** .74))
        im.resize((1650, 500), Image.LANCZOS).save("stg/yqi-mill-%s.webp" % name, "WEBP", quality=80, method=6); print(name, os.path.getsize("stg/yqi-mill-%s.webp" % name) // 1024, "KB")
        XY = g.evaluate("(()=>{const M=window.__M;M.cam.updateMatrixWorld();return M.BL.map(b=>{const v=new M.X3.Vector3(b.px,b.n*3.1+2.2,b.pz).project(M.cam);return[+((v.x+1)*50).toFixed(1),+((1-v.y)*50).toFixed(1)]})})()"); g.close()
    b.close()
print(XY); XY = spread(XY); print(XY); new = re.sub(r"FMXY = \[.*?\], FMCSS", lambda m: "FMXY = " + json.dumps(XY, separators=(",", ":")) + ", FMCSS", home, count=1, flags=re.S); assert new != home or "FMXY = [[" in home
open("stg/app/02-home.js", "w", encoding="utf-8", newline="").write(new)
