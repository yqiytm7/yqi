#!/usr/bin/env python3
"""Inspection Summary (and its classic presentation builder / Excel import) inside YQI itself, with no frame.

  python3 tools/insp_native.py

  tools/insp_src/insp.js     (the Inspection Summary page)          ->  stg/inspn.js     window.YQ_INSP_MOUNT(host)
  tools/insp_src/inspold.js  (classic summary: presentation, import) ->  stg/inspoldn.js  window.YQ_INSPOLD_MOUNT(host, {claude})

insp.js and inspold.js stay the sources (edit them as before), then run this (bump.py runs it too).
Each page is drawn in its host's own shadow root (its styles stay inside) and its scripts run in their own
scope with a document that points at that root, so nothing mixes with the rest of YQI: no clash of names,
clicks, # links, page address or styles. The classic builder opens inside the Inspection Summary the same way."""
import json, os, re, subprocess

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")


def page(path, var):
    js = subprocess.check_output(["node", "-e", "global.window={};eval(require('fs').readFileSync(process.argv[1],'utf8'));process.stdout.write(window[process.argv[2]])", path, var]).decode()
    noscript = re.sub(r"<script[\s\S]*?</script>", "", js)
    styles = re.findall(r"<style[^>]*>([\s\S]*?)</style>", noscript)
    scripts = re.findall(r"<script(?![^>]*src=)[^>]*>([\s\S]*?)</script>", js)
    fonts = re.findall(r'<link href="(https://fonts\.googleapis\.com/[^"]+)" rel="stylesheet">', js)
    b = noscript.index("<body"); b = noscript.index(">", b) + 1
    body = re.sub(r"<style[\s\S]*?</style>", "", noscript[b:noscript.rindex("</body>")]).strip()
    return styles, scripts, fonts, body


def scope(css):
    out, i, n = [], 0, len(css)
    while i < n:
        j = css.find("{", i)
        if j < 0: out.append(css[i:]); break
        k = max(css.rfind("}", i, j), css.rfind(";", i, j))
        pre, sel = (css[i:k + 1], css[k + 1:j]) if k >= i else ("", css[i:j])
        if not sel.strip().startswith("@"):
            sel = re.sub(r"(^|[\s,>+~(])html(?=[\s,{.\[:>)]|$)", r"\1.ihtml", sel)
            sel = re.sub(r"(^|[\s,>+~(])body(?=[\s,{.\[:>)]|$)", r"\1.ibody", sel)
            sel = sel.replace(":root", ".ihtml")
        out.append(pre + sel + "{"); i = j + 1
    return "".join(out).replace("100vh", "var(--ivh,100vh)").replace("100dvh", "var(--ivh,100dvh)")


def must(s, a, b):
    assert s.count(a) == 1, ("not found once", a[:90], s.count(a))
    return s.replace(a, b)


# the same small runtime in both files: a shadow root as the page, a document and window that point at it
CORE = r"""
function yqMountPage(host, P, opts){
  opts = opts || {};
  P.fonts.forEach(function(h){ var id = "yqPf" + h.length + h.slice(-12).replace(/\W/g, ""); if(document.getElementById(id)) return; var l = document.createElement("link"); l.id = id; l.rel = "stylesheet"; l.href = h; document.head.appendChild(l); });
  host.classList.add("yqsr");
  var sr = host.shadowRoot || host.attachShadow({mode: "open"});
  sr.innerHTML = "<style>" + P.css + "</style>" + (P.extraCss || "") + "<div class=\"ihtml\"><div class=\"ibody\">" + P.body + "</div></div>";
  var H = sr.querySelector(".ihtml"), B = sr.querySelector(".ibody"), ET = document.createElement("span"), own = {claude: 1, __go: 1, __rt: 1}, mine = {}, OWNEV = {hashchange: 1, popstate: 1};
  function fit(){ try{ H.style.setProperty("--ivh", host.clientHeight + "px"); }catch(e){} }
  fit(); try{ new ResizeObserver(fit).observe(host); }catch(e){ window.addEventListener("resize", fit); }
  var doc = new Proxy(document, {get: function(t, k){
    switch(k){
      case "getElementById": return function(i){ return sr.getElementById(i); };
      case "querySelector": return function(s){ return sr.querySelector(s); };
      case "querySelectorAll": return function(s){ return sr.querySelectorAll(s); };
      case "getElementsByClassName": return function(s){ return B.getElementsByClassName(s); };
      case "getElementsByTagName": return function(s){ return sr.querySelectorAll(s); };
      case "addEventListener": return function(a, f, o){ sr.addEventListener(a, f, o); };
      case "removeEventListener": return function(a, f, o){ sr.removeEventListener(a, f, o); };
      case "body": return B; case "head": return sr; case "documentElement": return H;
      case "activeElement": return sr.activeElement || document.body;
      case "readyState": return "complete";
    }
    var v = t[k]; return typeof v === "function" ? v.bind(t) : v; }});
  var loc = {hash: "", search: "", href: location.href, pathname: location.pathname, origin: location.origin, host: location.host, hostname: location.hostname, protocol: location.protocol, reload: function(){}, assign: function(){}, replace: function(){}};
  var win;
  function on(a, f, o){ (OWNEV[a] ? ET : window).addEventListener(a, f, o); }
  function off(a, f, o){ (OWNEV[a] ? ET : window).removeEventListener(a, f, o); }
  function fire(e){ return (OWNEV[e.type] ? ET : window).dispatchEvent(e); }
  win = new Proxy(window, {
    get: function(t, k){
      if(k in mine) return mine[k];
      switch(k){
        case "document": return doc; case "window": case "self": case "globalThis": return win; case "location": return loc;
        case "addEventListener": return on; case "removeEventListener": return off; case "dispatchEvent": return fire;
        case "scrollTo": case "scroll": return function(){ try{ host.scrollTo(0, 0); }catch(e){} };
      }
      var v = t[k]; return typeof v === "function" && !/^[A-Z]/.test(String(k)) ? v.bind(t) : v; },
    set: function(t, k, v){ if(own[k]) mine[k] = v; else t[k] = v; return true; },
    has: function(t, k){ return k in mine || k in t; }});
  var api = {root: sr, body: B, win: win, go: function(r){ try{ if(mine.__go) mine.__go(r); }catch(e){} }};
  try{ (new Function("window", "document", "self", "globalThis", "parent", "top", "location", "addEventListener", "removeEventListener", "dispatchEvent", "__opts", P.code))(win, doc, win, win, window, window, loc, on, off, fire, opts); }
  catch(e){ try{ console.warn("YQI page", e); }catch(_){} B.insertAdjacentHTML("afterbegin", "<p style=\"padding:24px;font:15px system-ui\">This page could not start: " + String(e && e.message || e).replace(/</g, "&lt;") + "</p>"); }
  host.__insp = api; return api;
}
"""


def build(src, var, out, glob, code_fix=None, extra_css="", after=""):
    styles, scripts, fonts, body = page(os.path.join(ROOT, "tools", "insp_src", src), var)
    css = ".ihtml{min-height:100%;-webkit-text-size-adjust:100%}.ibody{min-height:var(--ivh,100%)}" + "".join(scope(s) for s in styles)
    code = code_fix(scripts) if code_fix else ";\n".join(scripts)
    P = "{css: %s, extraCss: %s, body: %s, fonts: %s, code: %s}" % (json.dumps(css), json.dumps(extra_css), json.dumps(body), json.dumps(fonts), json.dumps(code))
    js = "(function(){\n" + CORE + "\nvar P = " + P + ";\nwindow." + glob + " = function(host, opts){ if(host.__insp) return host.__insp; var a = yqMountPage(host, P, opts); " + after + " return a; };\n})();\n"
    js = js.replace("</script", "<\\/script")
    open(os.path.join(ROOT, "stg", out), "w", encoding="utf-8").write(js)
    print("stg/" + out, len(js), "chars,", len(scripts), "scripts,", len(styles), "styles")


# ---- the Inspection Summary: its classic builder opens inside it, not in a frame ----
def insp_fix(sc):
    s1 = sc[1]
    a = s1.index("function loadOldDoc() {"); b = s1.index("function openOldBuilder(", a)
    s1 = s1[:a] + """function loadOldDoc() {
  if (parent.YQ_INSPOLD_MOUNT) return Promise.resolve();
  if (OB.loading) return OB.loading;
  OB.loading = new Promise(function (res, rej) { const sc = parent.document.createElement("script"); let v = ""; try { v = parent.YQI_VER || ""; } catch (e) {} const base = /staging/.test(parent.location.pathname) ? "stg/" : "";
    sc.src = base + "inspoldn.js?v=" + encodeURIComponent(v || Date.now()); sc.onload = function () { parent.YQ_INSPOLD_MOUNT ? res() : rej(new Error("not loaded")); }; sc.onerror = function () { OB.loading = null; rej(new Error("Could not load")); }; parent.document.head.appendChild(sc); });
  return OB.loading;
}
""" + s1[b:]
    s1 = must(s1, "if (!window.__INSPDOC) { toast(", "if (!parent.YQ_INSPOLD_MOUNT) { toast(")
    a = s1.index('    const f = document.createElement("iframe"); f.title = "Presentation builder";')
    b = s1.index("OB.frame = f;", a) + len("OB.frame = f;")
    s1 = s1[:a] + '''    const f = document.createElement("div"); f.style.cssText = "flex:1;min-height:0;width:100%;position:relative;overflow:auto;background:#fff";
    const cl = APP.on ? { use: function (n) { return parent.claude.use(n); } } : { use: function (n) { return Promise.resolve(n === "db" ? parent.__YQ_MOCKDB() : (parent.claude && parent.claude.use ? parent.claude.use(n) : null)); } };
    wrap.appendChild(f); document.body.appendChild(wrap); OB.frame = parent.YQ_INSPOLD_MOUNT(f, { claude: cl }); setTimeout(function () { try { obMode(OB.route, OB.full); } catch (e) {} }, 30);''' + s1[b:]
    s1 = must(s1, 'function obMode(route, full) { const w = OB.frame && OB.frame.contentWindow; if (!w) return; const h = w.document.getElementById("obhide"); if (h) h.disabled = !!full; if (w.__go) w.__go(route || "builder"); }',
                  'function obMode(route, full) { const w = OB.frame; if (!w) return; const h = w.root.getElementById("obhide"); if (h) h.disabled = !!full; w.go(route || "builder"); }')
    # YQI home (Upload "import", Monthly CEO report) opens the classic parts through this
    s1 += '\n;try{ parent.YQ_INSP_OLD = function(route, full){ openOldBuilder(route, full); }; }catch(e){}\n'
    return ";\n".join([sc[0], s1])


def old_fix(sc):
    # in the frame, a small script after <body> replaced window.claude; here the opener passes it in
    return ";\n".join([sc[0], "if(__opts && __opts.claude) window.claude = __opts.claude;"] + sc[1:])


OBHIDE = "<style id='obhide'>.app>aside,#menuBtn,#topImportS,.thpick,#modeBtn{display:none!important}.app{display:block!important}.app>main{margin-left:0!important;max-width:none!important}</style>"

if __name__ == "__main__":
    build("insp.js", "__INSPFULL", "inspn.js", "YQ_INSP_MOUNT", insp_fix)
    # YQI's customer picker in the classic side panel (it used to be put into the frame)
    build("inspold.js", "__INSPDOC", "inspoldn.js", "YQ_INSPOLD_MOUNT", old_fix, OBHIDE, "try{ if(window.yqClassicAddon) window.yqClassicAddon(a.win); }catch(e){}")
