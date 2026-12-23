#!/usr/bin/env python3
"""Inspection Summary inside YQI itself, with no frame.

  python3 tools/insp_native.py      stg/insp.js (the page)  ->  stg/inspn.js (the part YQI mounts)

stg/insp.js stays the source of the Inspection Summary (edit it as before), then run this.
inspn.js gives window.YQ_INSP_MOUNT(host): the page is drawn in the host's own shadow root (its styles stay
inside), its scripts run in their own scope with a document that points at that root, so nothing mixes
with the rest of YQI (no clash of names, clicks, # links or styles)."""
import json, os, re, subprocess, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
src = os.path.join(ROOT, "stg", "insp.js")
js = subprocess.check_output(["node", "-e", "global.window={};eval(require('fs').readFileSync(process.argv[1],'utf8'));process.stdout.write(window.__INSPFULL)", src]).decode()
styles = re.findall(r"<style[^>]*>([\s\S]*?)</style>", re.sub(r"<script[\s\S]*?</script>", "", js))
scripts = re.findall(r"<script(?![^>]*src=)[^>]*>([\s\S]*?)</script>", js)
fonts = re.findall(r'<link href="(https://fonts\.googleapis\.com/[^"]+)" rel="stylesheet">', js)
b = js.index("<body"); b = js.index(">", b) + 1
body = re.sub(r"<script[\s\S]*?</script>", "", js[b:js.rindex("</body>")]).strip()
assert len(scripts) == 2, len(scripts)

def scope(css):
    out, i, n = [], 0, len(css)
    while i < n:
        j = css.find("{", i)
        if j < 0: out.append(css[i:]); break
        k = max(css.rfind("}", i, j), css.rfind(";", i, j))
        pre, sel = (css[i:k + 1], css[k + 1:j]) if k >= i else ("", css[i:j])
        if not sel.strip().startswith("@"):
            sel = re.sub(r"(^|[\s,>+~(])html(?=[\s,{.\[:>]|$)", r"\1.ihtml", sel)
            sel = re.sub(r"(^|[\s,>+~(])body(?=[\s,{.\[:>]|$)", r"\1.ibody", sel)
            sel = sel.replace(":root", ".ihtml")
        out.append(pre + sel + "{"); i = j + 1
    return "".join(out).replace("100vh", "var(--ivh,100vh)").replace("100dvh", "var(--ivh,100dvh)")

CSS = ".ihtml{min-height:100%;-webkit-text-size-adjust:100%}.ibody{min-height:var(--ivh,100%)}" + "".join(scope(s) for s in styles)
code = r"""(function(){
var CSS = %s, BODY = %s, S0 = %s, S1 = %s, FONTS = %s;
function run(code, win, doc){ return (new Function("window", "document", "self", "globalThis", "parent", "top", code))(win, doc, win, win, window, window); }
window.YQ_INSP_MOUNT = function(host){
  if(host.__insp) return host.__insp;
  FONTS.forEach(function(h, i){ if(document.getElementById("yqInspF" + i)) return; var l = document.createElement("link"); l.id = "yqInspF" + i; l.rel = "stylesheet"; l.href = h; document.head.appendChild(l); });
  host.classList.add("yqsr");
  var sr = host.shadowRoot || host.attachShadow({mode: "open"});
  sr.innerHTML = "<style>" + CSS + "</style><div class=\"ihtml\"><div class=\"ibody\">" + BODY + "</div></div>";
  var H = sr.querySelector(".ihtml"), B = sr.querySelector(".ibody"), ET = document.createElement("span"), own = {claude: 1, __go: 1, __rt: 1}, mine = {}, OWNEV = {hashchange: 1, popstate: 1};
  function fit(){ try{ H.style.setProperty("--ivh", host.clientHeight + "px"); }catch(e){} }
  fit(); try{ new ResizeObserver(fit).observe(host); }catch(e){ window.addEventListener("resize", fit); }
  var doc = new Proxy(document, {get: function(t, k){
    switch(k){
      case "getElementById": return function(i){ return sr.getElementById(i); };
      case "querySelector": return function(s){ return sr.querySelector(s); };
      case "querySelectorAll": return function(s){ return sr.querySelectorAll(s); };
      case "addEventListener": return function(a, f, o){ sr.addEventListener(a, f, o); };
      case "removeEventListener": return function(a, f, o){ sr.removeEventListener(a, f, o); };
      case "body": return B; case "head": return sr; case "documentElement": return H;
    }
    var v = t[k]; return typeof v === "function" ? v.bind(t) : v; }});
  var win = new Proxy(window, {
    get: function(t, k){
      if(k in mine) return mine[k];
      switch(k){
        case "document": return doc; case "window": case "self": case "globalThis": return win;
        case "addEventListener": return function(a, f, o){ (OWNEV[a] ? ET : t).addEventListener(a, f, o); };
        case "removeEventListener": return function(a, f, o){ (OWNEV[a] ? ET : t).removeEventListener(a, f, o); };
        case "dispatchEvent": return function(e){ return (OWNEV[e.type] ? ET : t).dispatchEvent(e); };
        case "scrollTo": return function(){ try{ host.scrollTo(0, 0); }catch(e){} };
      }
      var v = t[k]; return typeof v === "function" && !/^[A-Z]/.test(String(k)) ? v.bind(t) : v; },
    set: function(t, k, v){ if(own[k]) mine[k] = v; else t[k] = v; return true; },
    has: function(t, k){ return k in mine || k in t; }});
  try{ run(S0, win, doc); }catch(e){ try{ console.warn("insp s0", e); }catch(_){} }
  try{ run(S1, win, doc); }catch(e){ try{ console.warn("insp", e); }catch(_){} B.insertAdjacentHTML("afterbegin", "<p style=\"padding:24px;font:15px system-ui\">Inspection Summary could not start: " + String(e && e.message || e).replace(/</g, "&lt;") + "</p>"); }
  host.__insp = {root: sr};
  return host.__insp;
};
})();
""" % (json.dumps(CSS), json.dumps(body), json.dumps(scripts[0]), json.dumps(scripts[1]), json.dumps(fonts))
code = code.replace("</script", "<\\/script")
open(os.path.join(ROOT, "stg", "inspn.js"), "w", encoding="utf-8").write(code)
print("stg/inspn.js", len(code), "chars,", len(styles), "styles,", len(fonts), "font links")
