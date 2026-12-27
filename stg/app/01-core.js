//@yqi-piece 0000
/* YQI company edition — login, customer workspaces, Firebase storage. Developed by Hamza Khan. */
(function(){
"use strict";

// ---------- Android app (YQI APK): native save, notifications, call audio ----------
(function(){ var C = window.Capacitor; if(!(C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.YqNative)) return;
  var N = C.Plugins.YqNative; window.YQNATIVE = N; document.documentElement.classList.add("yqNative");
  function Fake(t, o){ o = o || {}; N.notify({title: String(t || "YQI"), body: String(o.body || ""), tag: String(o.tag || "")}).catch(function(){}); }
  Fake.permission = "granted";
  Fake.requestPermission = function(cb){ return N.askNotify().catch(function(){}).then(function(){ if(cb) cb("granted"); return "granted"; }); };
  try{ window.Notification = Fake; }catch(e){}
  try{ if(window.ServiceWorkerRegistration) ServiceWorkerRegistration.prototype.showNotification = function(t, o){ Fake(t, o); return Promise.resolve(); }; }catch(e){}
  var rv = URL.revokeObjectURL.bind(URL); URL.revokeObjectURL = function(u){ setTimeout(function(){ rv(u); }, 60000); };
  function save(name, href){ fetch(href).then(function(r){ return r.blob(); }).then(function(b){ return new Promise(function(ok){ var fr = new FileReader(); fr.onload = function(){ ok([String(fr.result).split(",")[1] || "", b.type]); }; fr.readAsDataURL(b); }); })
    .then(function(x){ return N.saveFile({name: name || "file", data: x[0], mime: x[1] || "application/octet-stream"}); }).catch(function(e){ N.toast({text: "Could not save the file"}).catch(function(){}); }); }
  var oc = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function(){ var h = this.href || ""; if(this.hasAttribute("download") && /^(blob:|data:)/.test(h)){ save(this.getAttribute("download"), h); return; } return oc.apply(this, arguments); };
  // ---- push notifications (app closed) ----
  var PN = C.Plugins.PushNotifications;
  if(PN){ try{ PN.addListener("registration", function(t){ window.YQPUSHTOK = {t: t.value, k: "a"}; if(window.YQCHAT && window.YQCHAT.setToken) window.YQCHAT.setToken(t.value, "a"); });
    PN.addListener("pushNotificationActionPerformed", function(a){ var d = (a && a.notification && a.notification.data) || {}; if(d.kind === "qa"){ setTimeout(function(){ if(window.YQAPKHOME) window.YQAPKHOME(); }, 2500); return; } var go = function(){ if(window.YQCHAT && window.YQCHAT.openChat) window.YQCHAT.openChat(d.cid || ""); }; setTimeout(go, 2500); });
    setTimeout(function(){ PN.checkPermissions().then(function(p){ return p.receive === "granted" ? p : PN.requestPermissions(); }).then(function(p){ if(p.receive === "granted") PN.register(); }).catch(function(){}); }, 3000); }catch(e){} }
  // ---- one-tap app update (new APK from GitHub) ----
  function updBar(v, url){ if(document.getElementById("yqApkUpd")) return; var b = document.createElement("div"); b.id = "yqApkUpd";
    b.style.cssText = "position:fixed;left:12px;right:12px;bottom:14px;z-index:2147483600;background:#0e240e;color:#fff;border-radius:16px;padding:12px 14px;display:flex;align-items:center;gap:10px;font:600 14px Manrope,system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.35)";
    b.innerHTML = '<span style="flex:1">New YQI app version (' + v + ') is ready</span><button style="border:0;background:#7DB82E;color:#fff;font:700 14px inherit;font-family:inherit;border-radius:999px;padding:9px 16px">Update</button><button aria-label="Later" style="border:0;background:none;color:#cfe3b6;font-size:20px;padding:0 4px">×</button>';
    (document.body || document.documentElement).appendChild(b); var bt = b.querySelectorAll("button");
    bt[1].onclick = function(){ b.remove(); };
    bt[0].onclick = function(){ if(!N.update){ location.href = url; return; } bt[0].disabled = true; bt[0].textContent = "0%"; var l = N.addListener && N.addListener("updProgress", function(e){ bt[0].textContent = (e.p || 0) + "%"; });
      N.update({url: url}).then(function(){ bt[0].textContent = "Install"; bt[0].disabled = false; }).catch(function(e){ bt[0].disabled = false; bt[0].textContent = "Update"; var m = String(e && e.message || e); N.toast({text: /allow/.test(m) ? "Allow 'Install unknown apps' for YQI, then tap Update again" : "Download failed. Check internet and try again."}).catch(function(){}); }); }; }
  setTimeout(function(){ (N.info ? N.info() : Promise.resolve({code: 0})).then(function(inf){ window.YQAPP = inf; return fetch("https://api.github.com/repos/yqiytm7/yqi/releases/tags/app", {cache: "no-store"}).then(function(r){ return r.json(); }).then(function(rel){ var m = String(rel.name || "").match(/1\.0\.(\d+)/), a = (rel.assets || [])[0]; if(m && a && +m[1] > (inf.code || 0)) updBar("1.0." + m[1], a.browser_download_url); }); }).catch(function(){}); }, 4000);
  // ---- fingerprint lock ----
  var lockAt = 0;
  function bioLock(){ if(!N.bio || lsGetN("yqi_bio") !== "1" || document.getElementById("yqBioL")) return; var o = document.createElement("div"); o.id = "yqBioL";
    o.style.cssText = "position:fixed;inset:0;z-index:2147483646;background:#0e240e;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;color:#fff;font:600 15px Manrope,system-ui,sans-serif";
    o.innerHTML = '<div style="font-size:44px">🔒</div><div>YQI is locked</div><button style="border:0;background:#7DB82E;color:#fff;font:700 15px inherit;font-family:inherit;border-radius:999px;padding:12px 26px">Unlock</button>';
    (document.body || document.documentElement).appendChild(o); var go = function(){ N.bio().then(function(){ o.remove(); }).catch(function(){}); }; o.querySelector("button").onclick = go; setTimeout(go, 350); }
  function lsGetN(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  window.yqBioLock = bioLock;
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", bioLock); else bioLock();
  document.addEventListener("visibilitychange", function(){ if(document.hidden) lockAt = Date.now(); else if(lockAt && Date.now() - lockAt > 60000) bioLock(); });
  document.addEventListener("click", function(e){ var a = e.target && e.target.closest && e.target.closest("a[download]"); if(a && /^(blob:|data:)/.test(a.href || "")){ e.preventDefault(); e.stopPropagation(); save(a.getAttribute("download"), a.href); } }, true);
})();

// ---------- web push token (Chrome / installed web app) ----------
var VAPID = "BP7_Qec5FRLX0rIisqpYA4Cm-AAk3Jws6-VwcKtfJyLmOa24VWaoJ8Km_q5DJjwA7ZnW_JBFbL7O9_1-wHeVJwY";
function webPush(){ if(window.YQNATIVE || !("serviceWorker" in navigator) || !window.Notification || Notification.permission !== "granted" || !window.firebase) return;
  var go = function(){ navigator.serviceWorker.getRegistration().then(function(reg){ if(!reg) return; return firebase.messaging().getToken({vapidKey: VAPID, serviceWorkerRegistration: reg}).then(function(t){ if(t && window.YQCHAT && window.YQCHAT.setToken) window.YQCHAT.setToken(t, "w"); }); }).catch(function(){}); };
  if(firebase.messaging) return go(); loadJs("https://www.gstatic.com/firebasejs/" + FBV + "/firebase-messaging-compat.js").then(go).catch(function(){}); }

// ---------- Urdu / English ----------
(function(){ var lg = ""; try{ lg = localStorage.getItem("yqi_lang") || ""; }catch(e){} if(lg === "en") lg = ""; window.YQLANG = lg || "en";
  var host = location.hostname, setC = function(v){ var ex = v ? "" : ";expires=Thu, 01 Jan 1970 00:00:00 GMT"; try{ document.cookie = "googtrans=" + v + ";path=/" + ex; if(host.indexOf(".") > 0){ document.cookie = "googtrans=" + v + ";path=/;domain=" + host + ex; document.cookie = "googtrans=" + v + ";path=/;domain=." + host.split(".").slice(-2).join(".") + ex; } }catch(e){} };
  if(!lg){ if(/googtrans=/.test(document.cookie)) setC(""); return; } setC("/en/" + lg);
  window.yqGtCss = ".goog-te-banner-frame,.skiptranslate>iframe,iframe.skiptranslate,#goog-gt-tt,.goog-te-balloon-frame,.goog-tooltip,.VIpgJd-ZVi9od-ORHb-OEVmcd,.VIpgJd-ZVi9od-aZ2wEe-wOHMyf,.VIpgJd-yAWNEb-L7lbkb,#gtEl{display:none!important}body{top:0!important}.goog-text-highlight{background:none!important;box-shadow:none!important}";
  window.yqGtLoad = function(d, w){ try{ var st = d.createElement("style"); st.textContent = window.yqGtCss; d.head.appendChild(st); var el = d.createElement("div"); el.id = "gtEl"; d.body.appendChild(el); w.yqGtInit = function(){ try{ new w.google.translate.TranslateElement({pageLanguage: "en", autoDisplay: false}, "gtEl"); }catch(e){} }; var sc = d.createElement("script"); sc.src = "https://translate.google.com/translate_a/element.js?cb=yqGtInit"; sc.async = true; d.head.appendChild(sc); }catch(e){} };
  var go = function(){ window.yqGtLoad(document, window); };
  if(document.body) go(); else document.addEventListener("DOMContentLoaded", go); })();

// ---------- updates: apply right away when the app has just opened; check again when it comes back ----------
(function(){ var mark = function(){ window.__yqTouched = 1; window.__yqResume = 0; }; ["pointerdown", "keydown"].forEach(function(ev){ addEventListener(ev, mark, {capture: true}); });
  var hid = 0; document.addEventListener("visibilitychange", function(){ if(document.hidden){ hid = Date.now(); return; } if(hid && Date.now() - hid > 10 * 60000){ window.__yqTouched = 0; window.__yqResume = 1; setTimeout(function(){ window.__yqResume = 0; }, 20000); try{ fetch(location.pathname, {cache: "no-store"}).catch(function(){}); }catch(e){} } }); })();

// (the old "No internet" pill is gone: the status chip #yqNet says it, 25 Dec 2026)

// ---------- in-app dialog (replaces the browser's "yqiytm7.github.io says" boxes) ----------
window.yqAsk = function(msg, o){ o = o || {}; return new Promise(function(res){
  if(!document.getElementById("yqAskCss")){ var st = document.createElement("style"); st.id = "yqAskCss"; st.textContent = "#yqAsk{position:fixed;inset:0;z-index:2147483640;display:grid;place-items:center;background:rgba(6,19,10,.55);font-family:Manrope,Inter,system-ui,sans-serif;animation:yqAskF .15s}@keyframes yqAskF{from{opacity:0}}#yqAsk .bx{width:min(360px,calc(100% - 40px));background:#fff;color:#16230f;border-radius:20px;padding:22px 20px 14px;box-shadow:0 24px 60px rgba(0,0,0,.35);animation:yqAskP .2s cubic-bezier(.2,1.3,.4,1)}@keyframes yqAskP{from{transform:scale(.9);opacity:0}}#yqAsk h3{margin:0 0 6px;font-size:17px;font-weight:800}#yqAsk p{margin:0;font-size:15px;line-height:1.45;color:#3d4a36;white-space:pre-wrap}#yqAsk input,#yqAsk textarea{width:100%;box-sizing:border-box;margin-top:12px;border:1.5px solid #dbe6cf;background:#f8fbf4;border-radius:12px;padding:11px 12px;font:500 15px Manrope,system-ui,sans-serif;outline:0;color:#16230f}#yqAsk input:focus,#yqAsk textarea:focus{border-color:#5BA32A;background:#fff}#yqAsk .bt{display:flex;justify-content:flex-end;gap:8px;margin-top:18px}#yqAsk .bt button{border:0;border-radius:12px;padding:11px 18px;font:800 14.5px Manrope,system-ui,sans-serif;cursor:pointer;background:#eef3e8;color:#2F5A1A}#yqAsk .bt .ok{background:linear-gradient(135deg,#4c8a2a,#2F5A1A);color:#fff}#yqAsk .bt .ok.red{background:#e5484d}"; document.head.appendChild(st); }
  var old = document.getElementById("yqAsk"); if(old) old.remove();
  var d = document.createElement("div"); d.id = "yqAsk"; var inp = o.input != null;
  var e = function(t){ return String(t == null ? "" : t).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); };
  d.innerHTML = '<div class="bx">' + (o.title ? '<h3>' + e(o.title) + '</h3>' : '') + (msg ? '<p>' + e(msg) + '</p>' : '') + (inp ? (o.multi ? '<textarea rows="3"></textarea>' : '<input>') : '') + '<div class="bt">' + (o.alert ? '' : '<button class="no">' + e(o.cancel || "Cancel") + '</button>') + '<button class="ok' + (o.danger ? " red" : "") + '">' + e(o.ok || "OK") + '</button></div></div>';
  document.body.appendChild(d); var f = d.querySelector("input,textarea"); if(f){ f.value = o.input || ""; f.placeholder = o.placeholder || ""; setTimeout(function(){ f.focus(); try{ f.setSelectionRange(f.value.length, f.value.length); }catch(x){} }, 30); }
  var done = function(v){ d.remove(); window.removeEventListener("popstate", pop); res(v); };
  var pop = function(){ done(inp ? null : false); };
  d.querySelector(".ok").onclick = function(){ done(inp ? f.value : true); };
  var no = d.querySelector(".no"); if(no) no.onclick = function(){ done(inp ? null : false); };
  d.addEventListener("click", function(ev){ if(ev.target === d) done(inp ? null : (o.alert ? true : false)); });
  if(f && !o.multi) f.addEventListener("keydown", function(ev){ if(ev.key === "Enter") done(f.value); });
}); };
// ---------- phone back button: one step back inside the app instead of closing it ----------
window.YQBACK = (function(){
  var st = [], pend = [], purging = false, inBack = false;
  function push(fn, tag, key){ st.push({f: fn, t: tag || "", k: key || "", dead: false}); try{ history.pushState({yqb: st.length}, ""); }catch(e){} }
  window.addEventListener("popstate", function(){ var x = st.pop();
    if(purging){ if(st.length && st[st.length - 1].dead){ try{ history.back(); }catch(e){} } else purging = false; return; }
    if(!x) return; if(x.dead){ if(st.length) try{ history.back(); }catch(e){} return; }
    inBack = true; try{ x.f(); }catch(e){} inBack = false; });
  var g = function(){ if(!pend.length) return; var p = pend; pend = []; p.forEach(function(x){ push(x.f, x.t); }); };
  window.addEventListener("click", g, true); window.addEventListener("touchend", g, true);
  return {push: push, onGesture: function(fn, tag){ pend.push({f: fn, t: tag}); }, back: function(){ if(st.length){ try{ history.back(); }catch(e){} return true; } return false; },
    has: function(tag){ return st.some(function(x){ return x.t === tag && !x.dead; }); }, count: function(tag){ return st.filter(function(x){ return x.t === tag && !x.dead; }).length; },
    killTag: function(tag){ st.forEach(function(x){ if(x.t === tag) x.dead = true; }); }, purge: function(){ if(st.length && st[st.length - 1].dead && !purging){ purging = true; try{ history.back(); }catch(e){ purging = false; } } }, depth: function(){ return st.length; }, busy: function(){ return inBack; }, top: function(){ for(var i = st.length - 1; i >= 0; i--) if(!st[i].dead) return st[i]; return null; }};
})();
// ---------- files open inside YQI (no new tab or window): pictures, PDFs, videos, sound; other kinds offer Download ----------
window.yqOpenFile = function(src, name, type){
  name = String(name || "file"); var ext = (name.split(".").pop() || "").toLowerCase(), blob = null;
  var o = document.createElement("div"); o.id = "yqFV";
  o.innerHTML = '<style>#yqFV{position:fixed;inset:0;z-index:2147483000;background:rgba(8,14,11,.94);display:flex;flex-direction:column;font-family:Manrope,Inter,system-ui,sans-serif;color:#fff}#yqFV .fvb{display:flex;align-items:center;gap:10px;padding:10px 14px;padding-top:max(10px,env(safe-area-inset-top));background:#0c1a14;border-bottom:1px solid rgba(255,255,255,.1)}#yqFV .fvb b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14.5px}#yqFV .fvb button,#yqFV .fvb a{background:rgba(255,255,255,.1);color:#fff;border:1px solid rgba(255,255,255,.18);border-radius:10px;padding:7px 12px;font:700 13px inherit;cursor:pointer;text-decoration:none}#yqFV .fvc{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;align-items:center;gap:12px;padding:14px}#yqFV img.fvi{max-width:100%;max-height:100%;object-fit:contain;margin:auto;touch-action:pinch-zoom}#yqFV canvas{max-width:min(100%,1000px);height:auto;background:#fff;box-shadow:0 6px 24px rgba(0,0,0,.4)}#yqFV video{max-width:100%;max-height:100%;margin:auto}#yqFV .fvm{margin:auto;text-align:center;opacity:.85;font-size:14px;line-height:1.6}</style>' +
    '<div class="fvb"><button type="button" data-fvx aria-label="Back">‹ Back</button><b></b><a data-fvd>Download</a></div><div class="fvc"><div class="fvm">Opening…</div></div>';
  o.querySelector("b").textContent = name; document.body.appendChild(o);
  var C = o.querySelector(".fvc"), D = o.querySelector("[data-fvd]"), url = src, made = null;
  D.href = src; D.setAttribute("download", name);
  function close(){ try{ o.remove(); }catch(e){} if(made) setTimeout(function(){ try{ URL.revokeObjectURL(made); }catch(e){} }, 3000); }
  try{ if(window.YQBACK){ YQBACK.push(close, "fv"); o.querySelector("[data-fvx]").onclick = function(){ YQBACK.back(); }; } else o.querySelector("[data-fvx]").onclick = close; }catch(e){ o.querySelector("[data-fvx]").onclick = close; }
  function kind(t){ t = String(t || ""); if(/^image\//.test(t) || /^(png|jpe?g|gif|webp|bmp|svg|heic|avif)$/.test(ext)) return "img"; if(/pdf/.test(t) || ext === "pdf") return "pdf"; if(/^video\//.test(t) || /^(mp4|webm|mov|m4v)$/.test(ext)) return "vid"; if(/^audio\//.test(t) || /^(mp3|m4a|wav|ogg|aac|opus)$/.test(ext)) return "aud"; return ""; }
  function js(u){ return new Promise(function(res, rej){ var x = document.createElement("script"); x.src = u; x.onload = res; x.onerror = rej; document.head.appendChild(x); }); }
  function pdf(){ var P = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
    (window.pdfjsLib ? Promise.resolve() : js(P + "pdf.min.js")).then(function(){ pdfjsLib.GlobalWorkerOptions.workerSrc = P + "pdf.worker.min.js";
      return (blob ? blob.arrayBuffer().then(function(b){ return pdfjsLib.getDocument({data: b}).promise; }) : pdfjsLib.getDocument(url).promise); }).then(function(doc){ C.innerHTML = "";
      var w = Math.min(C.clientWidth - 28, 1000), n = 0; (function next(){ if(++n > doc.numPages || !o.isConnected) return; doc.getPage(n).then(function(pg){ var v = pg.getViewport({scale: 1}), k = w / v.width * Math.min(2, window.devicePixelRatio || 1), vp = pg.getViewport({scale: k}), cv = document.createElement("canvas"); cv.width = vp.width; cv.height = vp.height; cv.style.width = Math.round(vp.width / Math.min(2, window.devicePixelRatio || 1)) + "px"; C.appendChild(cv); return pg.render({canvasContext: cv.getContext("2d"), viewport: vp}).promise; }).then(next, next); })(); })
      .catch(function(){ C.innerHTML = '<div class="fvm">This PDF could not be shown here.<br>Press Download to keep it.</div>'; }); }
  function show(t){ var k = kind(t); C.innerHTML = "";
    if(k === "img"){ var im = document.createElement("img"); im.className = "fvi"; im.alt = name; im.src = url; C.appendChild(im); }
    else if(k === "pdf") pdf();
    else if(k === "vid" || k === "aud"){ var v = document.createElement(k === "vid" ? "video" : "audio"); v.controls = true; v.src = url; C.appendChild(v); }
    else C.innerHTML = '<div class="fvm">This kind of file opens in its own app.<br>Press Download to keep it and open it.</div>'; }
  if(type || kind("")) show(type || "");
  else fetch(src).then(function(r){ return r.blob(); }).then(function(b){ blob = b; made = URL.createObjectURL(b); url = made; D.href = made; show(b.type); }).catch(function(){ show(""); });
};
// old "yqUpdate" message from earlier app versions: ignored (it used to reload the page by itself)
// ======= 1) PASTE YOUR FIREBASE CONFIG HERE (Firebase console → Project settings → Your apps → Web app) =======
var FIREBASE_CONFIG = {
  apiKey: "AIzaSyDuYarXV14aENaqjRA-G3nKk_HgrFYgOho",
  authDomain: "yqi-yunus.firebaseapp.com",
  projectId: "yqi-yunus",
  storageBucket: "yqi-yunus.firebasestorage.app",
  messagingSenderId: "642259129647",
  appId: "1:642259129647:web:f6ec55d3f5bfffa648bdda"
};
// ===========================================================================================================
var FBV = "10.12.2", SDK = ["app", "auth", "firestore"].map(function(n){ return "https://www.gstatic.com/firebasejs/" + FBV + "/firebase-" + n + "-compat.js"; });
var OWNER_EMAIL = String(window.YQI_OWNER || "\u0000no-owner").toLowerCase(), LOGO_Q = '<img src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgLTM2IDEyNCA5OCIgd2lkdGg9IjYyMCIgaGVpZ2h0PSI0OTAiPjxnIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzI0NTAxQSIgc3Ryb2tlLXdpZHRoPSIxMSI+PHBhdGggZD0iTTggNiBMMjYgMjkgTDQ0IDYiLz48cGF0aCBkPSJNMjYgMjggTDI2IDUyIi8+PGNpcmNsZSBjeD0iNzUiIGN5PSIyOCIgcj0iMTYuNSIvPjxwYXRoIGQ9Ik0xMDcgNiBMMTA3IDUwIi8+PC9nPjxwYXRoIGQ9Ik03OSAzNCBMOTIgNTIiIHN0cm9rZT0iIzdEQjgyRSIgc3Ryb2tlLXdpZHRoPSI4IiBmaWxsPSJub25lIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSg4NyAtMzMpIHNjYWxlKDAuMzMzMzMzMzMzMzMzMzMzMykiPjxkZWZzPjxsaW5lYXJHcmFkaWVudCBpZD0iZzEiIHgxPSIwIiB5MT0iMSIgeDI9IjEiIHkyPSIwIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiM3REI4MkUiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNCOURDNEYiLz48L2xpbmVhckdyYWRpZW50PjxsaW5lYXJHcmFkaWVudCBpZD0iZzIiIHgxPSIwIiB5MT0iMSIgeDI9IjEiIHkyPSIwIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiM4Q0MzMzgiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNDNkUzNkEiLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz4KPHBhdGggZD0iTTMwIDExMCBDMTAgODIgMTQgMzggODggNCBDODAgNDIgNjIgNzQgMzQgMTAwIFoiIGZpbGw9InVybCgjZzEpIi8+CjxwYXRoIGQ9Ik0yNyA5OCBDMjAgNzIgMzIgNDIgNjYgMTgiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLW9wYWNpdHk9Ii44IiBzdHJva2Utd2lkdGg9IjMiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPgo8cGF0aCBkPSJNMzMgMTA2IEM1MiA3NiA3OCA1OCAxMDcgNTAgQzk4IDg0IDY4IDEwNCAzMyAxMDYgWiIgZmlsbD0idXJsKCNnMikiLz4KPHBhdGggZD0iTTQwIDEwMCBDNTggODQgNzYgNzIgOTggNjIiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLW9wYWNpdHk9Ii43IiBzdHJva2Utd2lkdGg9IjIuNCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PC9nPjwvc3ZnPg==" alt="YQI" class="yqlogo">';
window.YQ_LOGO_Q = LOGO_Q;
// the real YQI logo (leaf) as a URL, used wherever a logo box used to show only the letters "YQI"
var YQ_LOGO_URL = (LOGO_Q.match(/src="([^"]+)"/) || [])[1] || ""; window.YQ_LOGO_URL = YQ_LOGO_URL;
(function(){ try{ var st = document.createElement("style"); st.id = "yqLogoCss"; st.textContent = ".mtLogo,.yf-logo,#yqPin .lg,.q2 .hd .lg,.yqLogoBox{color:transparent!important;font-size:0!important;background:#fff url(" + YQ_LOGO_URL + ") center/82% no-repeat!important;border:1px solid rgba(127,140,120,.25)}"; document.head.appendChild(st); }catch(e){} })();
// seasonal logo: winter (1 Dec – 15 Feb) shows the winter YQI tile (falling snow, light shine) everywhere in the app's own screens,
// the intro and the front login page; printed reports and PDFs keep the normal logo (LOGO_Q0). Test or switch off on one device: localStorage yqSeason = "winter" | "off"
var LOGO_Q0 = LOGO_Q;
(function(){ try{
  var d = new Date(), m = d.getMonth(), dt = d.getDate(), ov = ""; try{ ov = localStorage.getItem("yqSeason") || ""; }catch(e){}
  var win = ov === "winter" || (ov !== "off" && (m === 11 || m === 0 || (m === 1 && dt <= 15)));
  window.YQ_SEASON = win ? "winter" : "";
  if(!win) return;
  // next to app.js wherever YQI is opened from (yqi-app.pages.dev, /staging, and the phone app's yqiytm7.github.io/yqi/)
  var src = "yqi-winter.webp"; try{ src = new URL("yqi-winter.webp", (document.currentScript && document.currentScript.src) || document.baseURI).href; }catch(e){}
  window.YQ_WIN_SRC = src;
  try{ var pl = document.createElement("link"); pl.rel = "preload"; pl.as = "image"; pl.href = src; document.head.appendChild(pl); }catch(e){}
  var SNOW = "background-image:radial-gradient(circle at 20% 30%,#fff 0 1.3px,transparent 1.8px),radial-gradient(circle at 70% 10%,#fff 0 1px,transparent 1.5px),radial-gradient(circle at 45% 65%,#fff 0 1.6px,transparent 2.1px),radial-gradient(circle at 85% 80%,#fff 0 1.1px,transparent 1.6px),radial-gradient(circle at 10% 90%,#fff 0 .9px,transparent 1.4px);";
  var NOPRINT = ".q2,.rph,.rpx,.dsr,.rep";
  var st = document.createElement("style"); st.id = "yqWinterCss";
  st.textContent = ".yqWin{position:relative;display:inline-block;width:40px;height:40px;border-radius:24%;overflow:hidden;vertical-align:middle;flex:0 0 auto;background:#e9f1f6 url(" + src + ") center/cover no-repeat;box-shadow:0 4px 12px -4px rgba(20,50,80,.45),inset 0 0 0 1px rgba(255,255,255,.6)}" +
    ".yqWin::before,.yqWin::after{content:'';position:absolute;inset:-100% 0 0 0;pointer-events:none;" + SNOW + "background-size:100% 50%;animation:yqSnow 6s linear infinite;opacity:.95}" +
    ".yqWin::after{background-size:70% 35%;animation-duration:9s;opacity:.7}" +
    ".yqWin i{position:absolute;inset:0;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.45) 50%,transparent 65%);transform:translateX(-120%);animation:yqShine 7s ease-in-out infinite;pointer-events:none}" +
    "@keyframes yqSnow{to{transform:translateY(50%)}}@keyframes yqShine{0%,72%{transform:translateX(-120%)}100%{transform:translateX(120%)}}" +
    "@media (prefers-reduced-motion:reduce){.yqWin::before,.yqWin::after,.yqWin i{animation:none}}" +
    "#yqHome .lp.q:has(.yqWin){padding:0!important;background:none!important;border:0!important;box-shadow:none!important}#yqHome .lp.q .yqWin{width:44px;height:44px}" +
    "#yqiGate .lgo:has(.yqWin){background:none!important;box-shadow:none!important;width:96px;height:96px}#yqiGate .lgo .yqWin{width:96px;height:96px}" +
    ".ld4Lg .yqWin{width:52px;height:52px}" +
    "img[src*='yqi-winter']{border-radius:22%!important;object-fit:cover;box-shadow:0 8px 22px -8px rgba(10,30,50,.5)}" +
    "#yqIntro img.yq[src*='yqi-winter']{border-radius:22%!important;max-width:min(230px,60vw)!important;aspect-ratio:1}" +
    "@media screen{.q2 .hd .lg{background:#e9f1f6 url(" + src + ") center/cover no-repeat!important;border-radius:24%!important;border:0!important;box-shadow:0 4px 12px -5px rgba(20,50,80,.45)}}" +
    ".mtLogo:not(.smLogo),.yf-logo,#yqPin .lg,.yqLogoBox{background:#e9f1f6 url(" + src + ") center/cover no-repeat!important;border-radius:24%!important}";
  document.head.appendChild(st);
  var W = '<span class="yqWin" role="img" aria-label="YQI"><i></i></span>';
  LOGO_Q = W; window.YQ_LOGO_Q = W;
  // anything drawn from an old copy (or the QA screen, chat and other parts) still holding the normal logo picture: swap it before the screen paints
  function fix(root){ try{
    var ls = root.querySelectorAll("img.yqlogo, img[src='icon-192.png'], img[src$='/icon-192.png']" + (root.host && root.host.classList.contains("yqsr") ? ", img.logo" : ""));
    for(var i = 0; i < ls.length; i++){ var im = ls[i]; if(im.closest && im.closest(NOPRINT)) continue;
      if(im.classList.contains("yqlogo")) im.outerHTML = W; else if((im.getAttribute("src") || "").indexOf("yqi-winter") < 0){ im.src = src; im.style.borderRadius = "24%"; im.style.objectFit = "cover"; im.style.padding = "0"; im.style.background = "none"; } }
    var hs = root.querySelectorAll(".yqa-host, .yqsr"); for(var j = 0; j < hs.length; j++) watch(hs[j].shadowRoot);
  }catch(e){} }
  var seen = []; function watch(r){ if(!r || seen.indexOf(r) >= 0) return; seen.push(r); fix(r); try{ new MutationObserver(function(){ fix(r); }).observe(r, { childList: true, subtree: true }); }catch(e){} }
  function start(){ watch(document.body); }
  if(document.body) start(); else document.addEventListener("DOMContentLoaded", start);
}catch(e){} })();
var CO_DOMAIN = "yunustextile.com"; function isCoEmail(e){ e = String(e || "").toLowerCase(); return e.slice(-CO_DOMAIN.length - 1) === "@" + CO_DOMAIN; } function allowedEmail(e){ e = String(e || "").toLowerCase(); return e === OWNER_EMAIL || isCoEmail(e) || /@gmail\.com$/.test(e); }
var EARLY = false, LEAF = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFsAAACACAYAAABkzxV1AAAqL0lEQVR42u19Z5RcV5Xut8+591ZO3VXVuVs5S5YlYUmWbdnY4wAOYJN5DxjgwQwwMMODBwzwMMHwZgYY3gNmYIABjA0GjxPBGGdsI8uWZMlWzurc1am6K9e995z9flS11Iq2pG5JDmetWlpL1VW36qt999nh298BXuErldoS7Ol/+u5MceeHz/ZnMV7pYCeTNb7ndj13mVW2ZjHnf08U6D5bn0XgFb8aMsKb2zZQ2DC/Pb32C8wsXgN78paqidTaA+nN6Bt59n9k3Beueg3syVsUMJq7gv4YutN/kYPpfd9iTp33GtiTgTSRYxfN/yd0RBWcbvTm/jx3oLj3Q6+BPVl+hDy9AGkIxv6+9egZ3nID8+C818CehOUL+sJSSgIIQmqki5ua0s7OT74G9iQsU1pTDWkaYIY0LKRGNuNA36ZrmLn+NbAnPJlwDGaCEBbKTg4uu+gd2djQnX/yA6+BPcHLccp+Zg2AAXJgWEDB7aDeoS3vYk5HX7VgMzOVuW9RpnRgwjYwV9t+zQ6YXZAQAGuU7BRy9vZ5Q86O97wqwRZCYl/ut8m9+9Y+NjrS+y1mpomJRrSXWYGhIGDCcQSkZAxldmCov/taZg69qsAe4fa/2tp324Pbdz2wwXazwu8LflUIwRPy3rkDM5QcgQkLpCUIBEYAJZVBf2n9ZXl38yWvCrCZB6/YkbrnJy/s+tEft+2/+6+iwabEzGlL318bWbiGmSfCLUXzpaGrcuU0iAwIIhABQOWmGSl2GulC78eY2fuKrfoxc1137olPbui88yO92UeDw8MHMKfpandWy9XvCJjz7pmo6xTc/Zdkyx1zS24OBiRIKKBaiyISGC10Yjiz+7Lm8JI2ADtf9mDz/v1emjq1dAjo9un7B++9rTuzZsX+1DNQKGJa3dW6qebqb8fM190zkdfOOL3zCm4XSGpo14Bgd3wyDzLKSBf2eIaLu2qZU0Gg4BId+qwvPzcS90Wq1uwbKqz7zPr2Xz+zft9PVnSmn4Sji5hedxHmt137zeboxZ8BeCLvnkhqdMO70vleGAQQ6ap96YMPk0zkyrswnOn6IJDMA1Psl7VlU6g+VebeBQfSd/2we2jNhQdSz0F68tCOQiI0Da2JSx+stS74agWAiVsFteWvR3NdCxkFgB0oVpBkHfTXAOC4Looqh5Fc3/moQ5CIsi/bDZKZjXT5+Q8eGHz4ka0dd164N/UQyJuD1hphcxrmNVzX0xZa/h4iyk3wdWMHBtb/3UDmBbB2US65AAscuecqKBTdAoqqb3He3b76ZeuzmTmWV9s+srXj3o8N5Dck8+VuGJ4gHFfDRzWY0XT5YGtixTuJ6lMTfe3e7Np37O9bM63kDgLwwpB+SEkQElBKHbI2KaDJwWipHSP5vvMA/P5lZ9nMnOwaffTWjQdu/dr+9OP1OTUESAPQLqAYTbUXcWv9FZ+0aPYTE33trNN+RXvq8W9m7Z0ALJBwIaQGQx0GdOWDAg5r2Egjk+u7nJmtl5VlMxfa9g7c/av29MMre4a2wPCaYGgIAFpbmNt2EZqiK34ZwIw7JiFuX7G3/9Gf92Wf8sMsgLR5wj3XIAmXJIrlLHLFgdkAagD0vSwsm7nnpu29d967O/X7ld2ja6E8BdhOHuyWwY6BiGcumsOrf9sUWPl5InIm+G4Kdaaf+fqBoT82FpwUXE1gUi+SyzMMknBQQNbtbsxiTfRlYdklbr9+d+qxH+5N/a42qzphWBZsV0AAYO3Ab01FW/KSvbHQzI8R+TsnGGhv5+CDP9vT9+BlPZlNIOkFYIDoxCEzaw1DmIDUGC2083N7H1HnPNhlbn/rjq7H/nNP333BMnWDwYAjYYIAEgAH0BBdMTy/6do3E9VMNNCBgcJfvr+z/4839ufXQVpWxRmzAyh54hdLBisBKQRcSlPMal0GYPc560bKvP8dO7oe+dmevnuCRbcHxLKaEhPAAkRFNNdexC11l3yZqGbzRAOdyv35+zt673lvz+gawFCHxdEns6SU8HlqP8DMnnMGbGYWY+XPsrvjA/v7H/7Z7t57/QXVCSVsKObKW7OEZo14ZB6aay75Xb3/gu9NMNDxnszDP9vSed972wefBPltuKdRvFKuQqmYaQPgPYcseyQMQJR5z4L9qT/fsr3jLo8r+2EYHhCZEAbATJCC4JMhxLyLHm6qWfoZquTLEwZ059D9P9nX9+BbekfXQpgC7FowjZMzSkZlE2UArnZQVsNxID/tnAGbKDYClNr29Dx5747e++uKPAilAc0MSQJKq0rtQSm0hFfpmfWv/5yXmnacyrW+9KUvCebfHOZ4i9w+bffAr3+7K3Xf9fsHH4cwNKABgwXYdU4SbAEmFwyCYhvayEaBkUXnzAbJnJ6yve/ue/YP/WF6zu0GCRPjg1nBFggaidBCJKNL/i1iLnnuVD/gzTffbKXTaQ+AUWYO9hfWvWfzgTu+0juypjZvD8C0/NAoTxggtlNGJfM6B8Bmzi48kH7y9j39Dy4cLu4CGQYkDBAfsiitXIQ8STTVrHpsSuKNHyciPg1GUwlAiTm16sDIXd/Y0/XExcOl56FlFsowQWyAeAKbw24ZNhSfA2ATerPrP9s+8NDCkeIuWJYPShM0OwBLyEqKCBMWGiIXlGrCC758OkBXfXNTX/mZd2/s+M0nU5kn6gYyu0CGH4b0guCAUQCdVgTL1ehFAGCwdlGJGc8y2KO8/ZptB+55S+fw05AGgxVVUnAwNCSIXGil0BBbhtbYhXcl/Uv/fJpAN3YM/ulfOzKPv7V3eB0UBuH1WXAUQysGQeL0O8JjYNNBV8hgfVbBZu5Z9nznb3+5r+9Bi8wyMC4UJRawpABrGyFfE2KBxX+pj6747Ok0AhzuvXRb/60/6Rx8dNpQficAF0L4UKkTTVp9H2e94cvM4b0D67+3L3V/1JUDAFlHWYd2S5Bsota/BNOaL/0GUaDrVD/UUGHjp7f03H7XjtSvpvXmt4AMARJe2I6AOzlGd4Sln6V0nZlFqvjY3+/o/tMFeTcF0+MFq7HWUvUXIwNKjyLom4mW5NL/DGDamlN0G8G+3AP/9Fz7zz80lN1sKJmBKSWgGSQ0pOGCGaAJrZ+NuQ8NQMAkLzyw6KyAXcT+iztTz//vVHYThaMWHNsGQVRqHwdtoQwp/GiMXVxIRM7/KRGlT6Vf2JW5/z/2px55WyqzAUQMaBMEFwwGK55gkMeDrQ922y0ZcQFrzxkHm5k9u/p++cWuwadkMMxwXRtK6ar/pHF/56IpehEaYitu8VPTUydfLeyes3Pojh+09z+4eiD7AkhWUn2wBGAB5J4RnyqlAa+ntg9Idp1xnz3irPvb/sKzl+fKPXBsCdc2wAwIoQ/zcSZFkQgt3lYXWP7zL33pS+JkLWt71/137em9b/VAYQPIFABklQTpAuTgTC3DkPB5ansB5M8o2Myc7B3c/ImewU1gWYQgDSEZQggAAkoTiBywdtAQWo6m6LKHAAzffPPNJxFxdF66seN7D2/v/s2M0VI7AA9YmQDTKVfuTtqJGAKKCUwO3LLBA0MHbgZQOqNupC/7xPv7RtZN0cKGZUagVHksowMzQwoJVoBPJJGIzX824l34YyIqnkQouXpr3/2/6ck+nGCRASBBXK1DH9wP6Ewws0CCQEzwyDiVdXbn6SZiJ2XZzAONnf3r/m6wsAmKCa7mI258hgRDah9q/Yt1Q3LBl4hoy0uuP/Dgit0Da3+xq/uhxHC+A1Xy3aSGXcddWkFCg7SFmsBMZ9WCG8UZDf2e2XVrYrCwrlGhAEYcChUG6LhfA1o78FtxNNct2BjBeY++9FqHwNauu/6lc+jRlgLthZYeQAGCcHYWawgCCBaCVsMBD+YNnbGkhnmoxfBZd2Scbmj2Q1AJFkwIFgcfYAILQsi70K6vnfMBIrJf2i2buqkzdc+ze/vuu2DU3geChMGAID6MEnYml2IFEh74PLWIhOrXAUifMbBT+R3vzasDczTr6tO6umGNs04BmCKMpsSijgDO3/tSG7I9o1vftXf4wdc5yFiCDEDLqudg4Cwm0a4NhL1tSERb10yWvz4KbGYO96e3vLd74DnQCTYngkQ8sEAlIjP/kUi8JNrYiL3u83tSD9/YlX8OmpwzFm28aGwNEwZ7EfPN6Y+Ys39/xmojLra9bii7ZYat8pXZk6MyLYChYZAPifC8rTXW0vuOZZVbtmyxxo9olLlj4e6Oxz9+YPhhlMEgss6yNY8HQCAYqEVtpPUBIn/7GQN79+DWd444++GRBIZz0H9qYjgkwMKAqwtIxqajMTxvI4BjZhytsdbw2Hszc3xjx50/7BxdGzYNDR9rgN1x9Qh99pAmF6xtRH3n23WRRbdN5lBWPp9vFIf+I9+cyfVdly9nIKQ4IoIAmEtgFGEIHww0dNcEl3z7eP4t3BQeJCLFzLH24T/cPTjywkqHB0BgiLM+WTKubq0N+MwEktHZDxlofGyyrjic3XLhwPD2Hxz85lm18/pRe0fS5dLRtqYZlpSA68InGpEIz7mbyPPCi10k7Wz4eCq75uLR/A5oLkEpQCmNiZiVOXUzEwAxQBqsLTTVXIyG6JzvEk1OAYZAsJ3Up0cLe984dquLoUzn4oLdBUgNV6sjbgMBVgRDehDxz3AbohfsYmbzxdpZXf0bP3yg72lIkyDICym9ADGEOLuWzcxgzfBZUYT9U/8jYMyZNKvWrH0j+QMtJdVjj33tyMBw+3W5/CgEEww6HA0mwBEKRAHEgzP2Bc1pvxJCnLBC1J1d+77O4acaHBqGgoCCAw0FJgmtz6ZhE4gYwvVhSvj1PDu56vsvNU84lTXi7l2ZKhxYKLyuRwCAg22zSm4qwbBBJI+6zYkIBELQk0TQ17AVQPpErqDE/bM6+p/9+0x5NwwzDCLzHIo+NKCAhtr5aK1b/k2geftkXi+X23dTttBjCmGmBDPLfKFwfba4T4JKVbDpqPBIaEbAakDY1/KDF2M27Us9+sF0aX2chQ3FAlrb50xcDa3hpTY017y+LxFc8f2Jpi0f4UqnDI7ufku+1AVJ1l4BwMiXR5aW1BBIcGX69VhGqAV8ZjxbG5iz+zhvLJnZm8ttqe8afmpO3u2Aq0xodgGhzmrwoXmsg64g2YuWmlXp5vgF7wUwqUpog4VnzhvIbKuxvARAdggA3oFCxyyHXAh4AG2DjqgKMRT8nhgivsa/AN4TBf6UtXu+TCJzXdkpQhJBMFdYrWfLkBnQQoPhQrvA9OQlmN2w+gc+antwsiKQivGNzurLbP56Rm8zpAwiGmwJCCCTLJaHEso9kfVp+H1xhION7cdzIUSkACT7Mtvfnkrvh4A8B3wGw5BemJIhSaExtgqNiYu/G/Yv+cpkX7mv+OyNI4XN83L5DAQF4fEGnxdA+ryyPeTTfHxes1IuDBGBz9f66Inu1+HSXz48VN4SUVQ+R3w0gbUDVSZEvHPRGr/0Vw2Byz9FLzaOcJrL5syqVP+OT/cMPAPDJECFYBmxDjFY7J1uqxGJg7MndLTTYwm4/mJENjx//NtGe9L5PVcPZnZBCDmu48JneiYeYAPMBjQYrluCX9ajpfaybTNqV/7vyQzzxlgC3QOP39zev7ZGCxuAi6AvNhC0mjcI180kIAo45L7oCJAEDOFH2JsYAsInqPCVmvuH22eBCzCqvLmzAbhhUGWWRhBcVYJFCcxoeIOeWX/Vp4jq9kwy0J7hwtPf3j/w8BUZtQcOGxBkwW8G91mIbjM0OG47hRMShIgETNOvABzXsQ/kNr2xYPcHNFElHT5LYbXSCgoFmMzwyyjaYldk25KX3eJB84OTDHRoqLzuH3Z0PfT+nvQzEJYLVhY8RgQhX30RABvK1rNsJ39CF0sk4feFy8er8jGz2J++98qi7oWCglYMQ8izFH1U0nFiD5L+5eW2huXvjlpzfzeZvz4zG32lp366v/9PN+0begzSBMAGDAl4RRy1kakMgI1iuUAM9zjNAq4OQkgIMk9UD/WMZrunFuwBCC0nibl0PKkjAVYaSjOkJJgmYJcFkpHzMbv+su80BC7+3SRbdE1H7ref2939+E19o2sgLBfa9VZ5VmWYIuIGPLW3AdCGo1yHBeFo/jcBVFUMY/FilTp/NtffyLBBSkIIAQ11hvq1DEmyUptmF4IlYt5pmNHwxo0N4au+M8HACgByLOss8f65e9J3/6hz4IlVvem1EEZlcyapAUi4joFIsDkXkPPuJiJlCDr9EC1b3rK66IyEFTHIoDOcfXOFDicBIh+CsgUz62/Y2xK+6i1E1DcJbARi5uCoeubjO3ru+1TX8FOx4UwHLH8lU2VFY9EZ/J44ooG2rWOkH+OlF9yPD2LO7ZyrjaxwXQce0wIrfcY2SCIGswvWHhiiHnXhVTtnJK59H4AOZhYTOaFGRLbLvW87MPjYP3QPr13RP/oCHMrB8nlRdjWYFcxqP4VZIxZtRCjU+tRYXG8wQxKo2o45Mr4W1fyxhJKdMY/346RLHexyFqQ0hADUpCKtK+5NWxVPJzSIDbDjwdSW1f0zm1d8iCiwNp3eH41Gp+Qmou/GzIaLPW/oGl5/0+Pbv3Nj3t4fzBY7YFgAKwHX1TCEgKsVpOGFVjZMCTgF8UKtf+4vDt4W0pCKSBzDEg9Zs4aNfGk4cLxhzKHRbmiUYAoTrBla63Esp0moLLGstjhdCOGAy160JS/jqXUrvxumpU8AQCw2deR0i7HMqiZV2LR6a9/tnxjKbF49WtqLTLkPgAYZlTATJEHQAGsYgg7SPwwKw+epXeuh2q3jiJumiyrfmo7rF104bq4G6Asf6/nRXDdY2JDChNYMZgUiY/J61GxgLON1bRNTkxdhev3l/xIzl9wyERlgxt1ySTbf8eHNHd+f0Z3ZPjvr7kZJDwEwIYVzcHq5cqPzYYQapV0ACibVY0rysnbglnFyG0QZ8SLAMBRcnbdcuHMBbD3yeUcNaxIOHEdDSgkhgclrMzIgyhVShbIQ886zm6NX/7jOf+HnT4Vgw8wBAD6Frqv70zuu29TzwwWj+d55meJOlNweMGVRtgmG6YOjHeAgDe/ozJg1Q7MDQS4CVmOpNbL8vsOzW+H7s4S8gU4wW0KkUXYLSGeHIkdvGgZC3qYZGbcfIA2lBEjSJHTEx1p0Ao62IeCiLrQYbfEr72irvfyjJ+OaCRKau5aPllOXHRj93XUD2Z3J4fT+No2cmXF64LhFgFSlV6oNmNICa8AgjGOHHeN3JVER1qUg4uGZzwHBw8oDhs8bywpYJxzkISK4qgjHzcxlZlktp1Y/uICEFXJdG0JQ5YvQREcj46ccFIiAqGcqpiQu2TU7ft3XXirQzNzQNfrU9els51vX7P3ZhXl3ny+TS0FTDo6bBbMGSas6VXFoHzuYM7B4kf1WQbk2amvmozEx+wkiOmz02PCYHlvKILMNOt6eRiRgqxGU3eGrAHwVwOh4GFxXsdYazBJSisrwPU8eq8hLSbRGrxmaFl/5biLv7hf7oWxuf10qs/mGTZ3ffs9AfmvLSKEXJTcDLUrwCAOCDQjyAMTQp2ElggCL/Aibc+2Ed/ZRkkyGafkcU/iZ+fhgAwKOm0OhNOADYB5p/6ZpwtAmHFvDdV2w0JOk9cVgJTG14RJnWuMl/9OiGeuZ09GKcMGRX1xC6ZF37xtZ87b17b+8ajC/3pPOdsMgBTDDMCw4ygOlHZAQkMIASQeO4lM3FCYEPY1IRGc8CySPEkYwfIjviRit+T7eEgLyAFsA2YeBRUwQpJEt97WUcSABYPBQ4cdBsZTbJSkMm7NVfz2RVT9GWbmQACySqA9eVJjXdMM3fHLurZXno/bR7iK3ePfwE594fO93bhjKbYqVnT4oXYZhWiBtYky43BBcGVlhB4odEJ8oJjv2Hc9aVKJcocCqhJC3CT5f0xePdCHVDDKyI+CJ9xvSE1LIHztTJEBpG7YatRyVXwJg+3gwPJ5I0XF8IMpWwmCmCevTMAimQZDQqAstwMz6K+7zyXnfGos8iKgwXoNkqPz0Rzd13vqpzvTjwVFnJ4gkCF5IYVXYz9AA8bhaDx38ynySn5pZg+FAKQViCYOCSITnpOq9K3YeL9cvh8KNe4y0OV25x595dbmIojuIbDG9CMDt45+PRJqpnO4ACQ3NAtA0YV0xQRJKAQFPM9oSVz/dFF71mWPN7uR425W7B+68pWtozbL+/CY4agSaLRBMyEms9gpJlSCEfYh45yAeWnwHjiNVJ4jIJiF/ptXxf1hmDSYHZZ1BrpSecqTdRgJ1kNJT4c8dNo56+tGH1go+WYNpDVfumxa75p3HUk0byG/4m90dj96/s+f2ZV2jj8KlAoSIwJAGDENN5oFDAJsAmxAUQjQ85YX60MqvHi/eFwAQi+DJiKe5LCSBpQ0+YmCpMpnoRcFNI53dvUCzPizervVMHYHjR0nZ0NAwDeu0gHbZgqMdMFxI7cXU6JWYk7zko0fyp5k52ZV54NsvdPz6uzt675GZUhc8VhCkBQAbh2pQ40dIeCJ5fLC1AgioDdWhNb7ifiIaOiE/24/LnZrAVJtdE9D6qC4LM4HIhGYbtj0yq4z2pvHP+4z4XskhLWDCEAJaq9OwFkBKB1ICpPxoiC3VbfUXfMHA7D8doYrZurv/zt/u6vnTPwxkNxrSKgMw4Dp8KHJhwgQdm3A8chUMQ4CYUOOflw75l/70pZDh00Gr8RG/FatEHkec4kcQYG2AyEXR7jOyo53XjX/ea0x9Jhps6DfJD+KKks6pfwEN7ZRgwkLMPw9T6q74Qzy4/JZDtyaBuffSHam77tvVc9/y3vRTYDFcqUeYFjTjjHaJ4Gokw+chHl74tQhFdr0o2ETkxMLN6z0iCkGA0oePS5OQlQkxdmHrUZRU/6wj9yevFdpsCh+gNU42FqkMslb+FUKAICB0AC3xpX0J/yVfHT8ywqwbt/c+/qM9ffcuHiltAURFikVrAaUZhhSTT6VnVNUhFCQkIt4Fz7eGr/zRSx7ziIVm3G9Rq4JQcI2jNyuPKSBZoKwL6MruaGY+xCkjItewap/1WjGwwah0PE/iC4iqRVd5QswGmmouUVMbVnwxYAXWjVn1CO+/emv/bf+1qfO2GSN2B6THAxIeMJlQrKDhTmo7jgBYgkAaICGhWKEhtAgNkcVffyki5wfBttDUkayZlmLXB3lEKqm1A0flAbhwVAblYm45kL1w/N8kwq1dQbMRTtHFyar+aO1W1HGEC1YSTbGlaIov+79BWvTjQxZdnNoz8Jd/bx/8w0qXU/D7DWiNM+o2KnJ0ApYHkELBJ+tQF171fFPkogdOdoBpJB5qeigWaAKxOjqpcTVse4xIkolkSluvHv8nNd4lD4S9LaOSLdBJWpeABWlYsEw/JGowNXb5xrbIxf90cPaFC20H0g/85kDqgSnpwk6YlkSppGCX3Urh/gwuBwxHlaBtDxKBJdm22MV/R0SZkwKbiHTQV/ewTyZL2rUrRJvqlxUkYZo+mGYArmKkc93oGd41bbwrAdDlN2vW+azwSTdplDYqfte1UF8zb7AluewfgeDAGBW5a+TJW9oHHls2lNsOZhNaGdDKgGmaIHHmTJu50p3RrBHzT8fUuuX3+v1tT57SaF5QLr6r1rd0h2H4DnMFmhUUXGi4IOkix31I26nVAGLj/XZD7cxHfFY9Dk0Hjz3oxCM+0oFSZdT6pmBm/MrHLTHlASJiAmGw8MS127v/9O7eka0QQsEgBqAghD64sU6+jFblIQRBsIOg2YjW2lU9rdFr//F0xqlLdYlpj4S8M6G1rIqs4JgdiZIz2FBwtx92TJRHNmwMe6az64iTrOSV4RUNaIqtSDdG5v+r1oORirTdtpu6h7f8eiC7CcIoQQjryKIjzuwRtRqmMFEXurQ8vXHVB4mo65TBJiKO+FtuiwUXgmBV+2xHgy0kUHY7MTC6c9UR8fYjiei0x0KBmkrB56X2b12B+shS1NUsvYWobg1RzShzobVn+Pmv7ht4wCNkDo7jQAoviORZ43q7LqGp5lK0JS78dy/N+ePJHjR3lAlamLInEqy/3RKBSpeNKoWWw19EyBdTGMocmD3+QAYicqPh5ocDVgNTVZyQcYyiFGkIMiojJVrDayWRrJ3/5xrPeT8+dBrHho/1DD89N+v0QhqVH75sO5j8iWA67OFqgKlS4/abiVJdaOXPG0JLv1X522z8ZAAXx0gwcnGz5it1/jlQXILL7lEpL2tGqZRB0c5cY6N7/vjnkr5L7w/JWX0Eq0o9qbJaj7gzAANgG0Iz4tGFiMeW/JiIRgGgXO5b1D2w6QOp7HPQZMJWLshgCIOhWJ0xsIkEpEVglBCQ9ZiZvHbbrOSb3jemWUgUHjiZJvMxnWsi/IZUbWj+cx7pgwRVdJvGfxxJEKZE3ukVI4Xdbzri5VsaEnOe9Yl6CGgQH92PVC5BcRlELjxmDaYkVm6Iy9kPVaMPsye74Xup/BM1mkbhtfygszTFwMwgVUZA1mBa8rLehU1v/tCEyxYR0WhDYu4fE6GFkNoHQ9pH6lMCUiBT6kQ623nZ+GlfIlIx76zvh71TqjOH6qgqolK6Gk34EPEu4oi36a+JKAUAObX9Q+3pNRcPFXbBtQ24bvGM++bxKjs+asKU6Jt7FjW/8e1EiQ3Mp/7LHzdsqPFO/0PEO3MILKrkxUO3F6uKgJWrRzBa6JsLZA5TUo94566rDc/sAJsQxtGUbmlU+nUSYSTCC9fGrKX7xkawO1IbP9mffQ6m5YMgf1XKevLiOxJcrVJWvpshvDCkgAZDiBhm1F25e8GUa95ONP1J5kz8ICdvIsEmqn86Hp51ZyTYAEcdvmmAJVgThHAxmu+MD5d2H3lSaDYZm/uk16yvnBNzDOkS5QpEfG1orJ19HxHlAWCwtP664dLGaWV3CKxERd6OJvesOaUUmHVFlhouXOThOA6CxlTMqXtT38Kmt3/MoulPVX304Hgax4SKKLZFX/edRGhp2jLk4TwSqaFJw9VAptSJruEXrmDm5GGuJJD4acgzld3S0WLipCXINVHjm12I+6Y9WrVqf+/I1r/pG1l/ojb/xFs2WxBCwOuVkJJQtEuIhxdiyZR3bF7cfN21RPEHz4hiJVFiZ3N8yZ3xyBzocVEAk4IiBpNASfWiXBq6/sjClBezX4gF2vo8Mnj0+2qJoC+KeGT6w0D8OQAYLG/4+HDhufOKdh50BmcohZCQUsJxCOViELOjb9NLpv63f2+NXnc9UeOGMyrpHPcvujXhW7LdIi9Y23C5QggWTBBSgEmhoPd5hwobpxzx0nwiOHutT9ZWJS/G+XxyEPZNRW1o5oMVEZhCSzq74z2p9B5o6VYToomZNCOhQEKBiaGJoUEgyZBG5awzpUsglmgMLcHC5rdset2MG6+v913xESI6cMb1s03UPNsYWfbLmHcGhHBQObbcgACBNUMIE0O5/RjM7L9wfHZHRIWaQMs9IV9TtX4xjlBPAn6rxQ6a9esBwMXA7K6BTXOULEAIEzSRY33sAbSvsq9x5dQP5QBwBTwygERwGWbE3zk8p+Ed/3J+69++2WvO+4Nm9+zoZxORwzzy/UTw/LeOFHctEhJQWlR1niog5kojGMp3X1/W+y+wqPXZsdf6rJq1IX9LsTe30VcRC6jAaBphhMPJLqB2FwC0pza9ecTeRS6PwqQaKJ2fMHp3pevkwiAXQhswTC88MomIZzaiweY9dbULn454F37LQ8HncS6cTk0UTWeddX/IOfsW7U+tgRlU0O6hDjpZDvLc7kmN7L0QwLPj0qOhULC52xz2z3B09mAca8kgAp7Ys9XjUBrX7vvW2wvuCDRLMJcmlkdPGqwVfFYdas0FCPia9sbj07dGfdN+ETLm3E9EBWY2RkbaY9FoW/qcOOk0aCR/nIwsfWPP6M5Fjh6GFAStNBTbkEIikz2AYd+Om5j5e+PUDkajnsYNYV/9jMFcPwzhB9iC14rAawX3EJHuz6x7/1BhW5R1paI2Nib40p1HxdUwBBiAYUpA21COgmAfwlYd6hMLETRnPpoMt/0kHrzofiI6jBvYhz5PUHqsc+bcdaK2fQPlZ785xb3g1m0H7gcsBZCAJAukJWzOI1dKrShi10oAT46FgLa791mPiL9NQJDWqnJCHXywzFCWmc3d/Xe/teQOybFRCZwU0GM1FgEpFUAabrkMci3EgnMQ9cwpNcRmP5yITv910Fp83/H6hA3UkJ8szexTPjolbr3uN/lAz42D4d1vGirshpQagjxwFYPhIF3cYQxldn2UmZ8aK9CYctp9BkX/Xopgi6sKcBXB0H74ZSwFjMzvz2ydXbKHQVJVCZny5Cp7pKG4BO04sCiAhH8OaoOL0RRfdG9DcPFXgMTmydQVmaSjUzp8ANy2yKrPDo60L8na/a1MI9CqABIWGIy8046h3P4VzWFIAGNfMBWLtox2jZgtsiqv7zWCsBDq6MxumFpEh4epWLVncdLSGRXeqQW/2YSm0Ip8a3LZHYnIgv8y0PD4ZEtdTOJBbi1qLNFprZv35ebwMrAjoVGZZpWwoLVG7+CexlG15X+Ne2ExLBs2hry1cGFDSAN2GUUg0FzKdX8gm+2BoOpQ0jGY/QwNpcqVqQASIEFQrCAMDe3a8FIYs5JXY8n0D/1++cz3XdAYvfKDJjU+cK4BfZI++5BOR8J7xR3DwYE3pgtbb8w4nVUWpwHWZTjUafYNb18yJqVBRGpg5OmtpggCRNBaw9FFE8itKNiDq2w3j8O7E3zU/IuUJgAFrV0QESxDQNsCicBSNNcuX99Wd8HtQTn3Z0dufC9bsI8AvsDc9a1sseOGXP/90qEcDCMIBqNQ6kam0H5lhttXh6n1zwDgsfxrpAgBkGB24FJGZNXQrOH83rCLPAgnkqIjCDLB5AIa0K4Xfk6iJbmsMKVhxddqPZd8l4hywCvkBKZjKZ0BTetaai/+59rAIgiqjBKT9oPIQKa8J5TJ7XnX2N+HfLP7WJkjYAHNCiTLnC+n4zm7R2gqH0NUcXzmyFC6AM2Vs3Bqg7N5Uds71i+c8q6Vce/qb7xcgD5lyx4d7Yyk06owZcqFX5yR7L3c7UtfMFzaCRYeaEkYKW3H8OjeCwXJagHLUwr648VU2RsFiiiW0zKd3zq/UCrAFIHDKD1U7XG62oY2JEiYYKXhpwY0hy91ZjZe9M81/gv/6aXQvV4RYEejrcOHrLzvE0Ol/b/ID3XPcLmEYskFDIXhzN65Q4VNH4z5Fv4YAEvDYIBAguDoUXQPbzAV52FIrmi9Vi1ZM8DKC9MSKLkFuEqhPjIT05JXb2uOX/jpAGb96XRqyi87N3JEk2Ftc3LJN+rCy2AXHHgtC8wGhopbZH9m84eq3WclqycJCQi4KKI/uxXacKDo8IYwEUGLPDTn4RE+NPgXq/l17/nF7Pjbrw7S7PuB7ihepmtC+LX13tff3hy/4OFETSvYtWEIH0puGn3pnfOAgcUAHGkY+iDbnQCSBUhpQmujOkxULb+yhpAGBMfQELrMed3sD/y6tfYNHz003tGXeVWDTUTlqZEr/6YxsrrPFH4IrQECRtW2QHdu3YcB2MQeRRCVlEVXOvasFQS5INKVQSUWFfkMZWFK8krMb37zV2q9F/53ALlD11rmvKrBrlYG9zbWLv18Y3Q5HKcIUAmF8iAG0u3XAGh0HK7UTelwqSnmigKNyzlYUsEvI5gav4ZnNlz5udrAsu8QkZ7MEzZelmBXkp2LfhEPLr0nHp0F5RqwnRzSuW2tefv5j2pdiitdqjQfcAzFMqUg3SBawqvL50+77iM11rL/83IK6yYtGjlxo6H0uWz5wPyRXGaWS70YHN2B1Oi2G1hm6rQuA7Aq7FOtx3VvBAR8SIYXF+Y0XvtdHy38AV6By5h4pqd353B5y9cLxZH/7M53CMcqYlv/4y2K0xWNGWYQM5TrwjA8FY0nF2hOLMbchjf8WzSw+LN4ha5JmfaJWfNva6xd8uuwtQDEZWRLO1Ao98AwJbQiODbDMAQMy4HmEgJGHepDq59J+C/7Z7yClzFJk6+KOfO1dHbg2sLwQMim4QrVVwsYhgTIgDQcuI6C4DBm1l81NDt57XuIaOCVDPYkzrGFdk1ruOAHtYH5zK5ZUS8QHihWUKzgKA2lCTWBBZyIzP8kvcgM4Wtgn9i63Vr/sq+01a7YGfbUA6joOtmK4bKGDcCwvGiuWdadDF90H14FS0zuWATl2upWfqGxdmVOlz1QThkmmTClgoSDmG8OkrFZtwHIvAb2BCyTptxVX7vy68noEpCuSOIa5AFpAQstdq13ztOvlKTlrIMNAM2BS/5jWt3KA34zBtZFELuQ2kTYig0AsQ68SpZxhq4z3JxY8oVMLvPdTLHTkCSU3wojGZp1N4Dn8dqa+JW3e5ePFDtmMHNd9SEzmV0J7u72vxq+//8H7LdjaI/hCGcAAAAASUVORK5CYII=";
var WS = null, WSNAME = "", ROLE = "", EMAIL = "", OWNER = false, FS = null, AUTH = null, LSK = "yqi_ws", CLIST = [], HASALL = false;

// ---------- small helpers ----------
function $(id){ return document.getElementById(id); }
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]; }); }
function lsGet(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
function lsSet(k, v){ try{ localStorage.setItem(k, v); }catch(e){} }
function ssGet(k){ try{ return sessionStorage.getItem(k); }catch(e){ return null; } }
// ---------- theme (follows the phone: auto / light / dark, one setting for the whole app) ----------
function yqTheme(){ var t = lsGet("yqa_theme"); return t === "light" || t === "dark" ? t : "auto"; }
function yqDarkNow(){ var t = yqTheme(); if(t !== "auto") return t === "dark"; try{ return matchMedia("(prefers-color-scheme: dark)").matches; }catch(e){ return false; } }
window.yqDarkNow = yqDarkNow;
function yqThemeApply(){ var dk = yqDarkNow();
  try{ document.documentElement.classList.toggle("yqdk", dk); ["yqHome", "yqCP", "yqSh", "yqYC", "yqCD"].forEach(function(id){ var e = document.getElementById(id); if(e) e.classList.toggle("dk", dk); }); }catch(e){}
  try{ if(FRONTEL) FRONTEL.classList.toggle("lt", !dk); }catch(e){}
  try{ var wv = document.getElementById("yqWst"); if(wv){ wv.classList.toggle("lt", !dk); if(window.__wstRedraw) window.__wstRedraw(); } }catch(e){}
  try{ if(typeof TH !== "undefined" && typeof applyTh === "function"){ TH = yqTheme(); applyTh(); } }catch(e){}
  try{ if(window.YQCHAT && YQCHAT.setDark) YQCHAT.setDark(dk); }catch(e){} }
// told once at the start too: the QA part looks at this mark (it stayed light on a dark phone before)
// the page itself stays "light" for the browser: on a dark Windows it painted the text of boxes white on our white boxes. Dark pages of YQI say so themselves
try{ document.documentElement.classList.toggle("yqdk", yqDarkNow()); document.documentElement.style.colorScheme = "light"; }catch(e){}
try{ matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function(){ if(yqTheme() === "auto") yqThemeApply(); }); }catch(e){}
// ---------- readable text in both themes: a last check on every screen. Text whose colour is too close to the colour behind it gets its own darker (light theme) or lighter (dark theme) shade of the same colour ----------
(function(){
  var MARK = "data-yqcg", busy = false, queue = [], timer = 0, roots = [];
  function rgb(s){ var m = s && s.match(/rgba?\(([^)]+)\)/); if(!m) return null; var p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; }
  function lin(v){ v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function lum(c){ return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]); }
  function ratio(a, b){ var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function mix(t, b){ var a = t[3] + b[3] * (1 - t[3]); if(a <= 0) return b; return [0, 1, 2].map(function(i){ return (t[i] * t[3] + b[i] * b[3] * (1 - t[3])) / a; }).concat([a]); }
  function up(e){ return e.parentElement || (e.parentNode && e.parentNode.host) || null; }
  function hsl(c){ var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0, d = mx - mn;
    if(d){ s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; } return [h, s, l]; }
  function fromHsl(h, s, l){ function f(p, q, t){ if(t < 0) t += 1; if(t > 1) t -= 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }
    if(!s) return [l * 255, l * 255, l * 255]; var q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; return [f(p, q, h + 1 / 3) * 255, f(p, q, h) * 255, f(p, q, h - 1 / 3) * 255]; }
  // the colour actually behind an element (null when a picture is behind it)
  function behind(el){ var lay = [];
    for(var e = el; e && e.nodeType === 1; e = up(e)){ var s = getComputedStyle(e), im = s.backgroundImage;
      if(im && im !== "none"){ if(/url\(/.test(im) || /color\(|lab\(|lch\(|oklch|color-mix/.test(im)) return null;
        var g = (im.match(/rgba?\([^)]+\)/g) || []).map(rgb).filter(Boolean); if(g.length){ var av = [0, 1, 2].map(function(i){ return g.reduce(function(t, c){ return t + c[i]; }, 0) / g.length; }).concat([Math.max.apply(null, g.map(function(c){ return c[3]; }))]); lay.push(av); if(av[3] >= .95) break; } }
      var c = rgb(s.backgroundColor); if(!c && s.backgroundColor && s.backgroundColor !== "transparent") return null; if(c && c[3] > 0){ lay.push(c); if(c[3] >= .95) break; } }
    var bg = [255, 255, 255, 1]; for(var i = lay.length - 1; i >= 0; i--) bg = mix(lay[i], bg); return bg; }
  function faded(el){ var o = 1; for(var e = el; e && e.nodeType === 1; e = up(e)) o *= +getComputedStyle(e).opacity; return o < .6; }
  function fix(el){ var s = getComputedStyle(el); if(s.visibility === "hidden" || s.display === "none") return;
    var fg = rgb(s.color); if(!fg || fg[3] < .05) return; var bg = behind(el); if(!bg) return; fg = mix(fg, bg);
    var fs = parseFloat(s.fontSize) || 14, need = (fs >= 18 || (fs >= 14 && +s.fontWeight >= 600)) ? 3 : 3.6;
    if(ratio(fg, bg) >= need || faded(el)) return;
    var dk = lum(bg) < .3, h = hsl(fg), l = h[2], c = fg, n = 0;
    while(ratio(c, bg) < 4.6 && n++ < 40){ l = dk ? Math.min(.97, l + .025) : Math.max(.05, l - .025); c = fromHsl(h[0], Math.min(h[1], dk ? .7 : .85), l); if(l <= .05 || l >= .97) break; }
    if(ratio(c, bg) < 4.5) c = dk ? [236, 242, 233] : [22, 32, 18];
    if(!el.hasAttribute(MARK)) el.setAttribute(MARK, el.style.getPropertyValue("color") + "|" + el.style.getPropertyPriority("color"));
    el.style.setProperty("color", "rgb(" + c.slice(0, 3).map(Math.round).join(",") + ")", "important"); }
  function hasText(el){ for(var n = el.firstChild; n; n = n.nextSibling) if(n.nodeType === 3 && /[^\s\u200b]/.test(n.nodeValue) && /[A-Za-z0-9\u0600-\u06FF\u0900-\u097F#%:×✕›‹+\-.,]/.test(n.nodeValue)) return true; return false; }
  function scan(root){ var list = [];
    if(root.nodeType === 1 && hasText(root)) list.push(root);
    var all = root.querySelectorAll ? root.querySelectorAll("*") : [];
    for(var i = 0; i < all.length && list.length < 1500; i++){ var e = all[i]; if(e.shadowRoot) watch(e.shadowRoot); if(/^(SCRIPT|STYLE|OPTION|NOSCRIPT|TEXTAREA|CANVAS|svg)$/i.test(e.tagName)) continue; if(hasText(e) || /^(INPUT|SELECT)$/.test(e.tagName)) list.push(e); }
    if(root.shadowRoot) watch(root.shadowRoot);
    for(var j = 0; j < list.length; j++){ var r = list[j].getBoundingClientRect(); if(r.width < 1 || r.height < 1) continue; try{ fix(list[j]); }catch(x){} } }
  function run(){ timer = 0; busy = true; var q = queue; queue = []; var seen = [];
    q.forEach(function(n){ if(!n.isConnected) return; for(var k = 0; k < seen.length; k++) if(seen[k] === n || seen[k].contains && seen[k].contains(n)) return; seen.push(n); });
    seen.forEach(scan); busy = false; }
  function later(n){ queue.push(n); if(!timer) timer = setTimeout(function(){ (window.requestIdleCallback || setTimeout)(run, {timeout: 600}); }, 250); }
  function watch(root){ if(roots.indexOf(root) >= 0) return; roots.push(root);
    new MutationObserver(function(ms){ if(busy) return; for(var i = 0; i < ms.length; i++){ var m = ms[i];
      if(m.type === "childList"){ for(var j = 0; j < m.addedNodes.length; j++){ var a = m.addedNodes[j]; if(a.nodeType === 1) later(a); else if(a.nodeType === 3 && a.parentElement) later(a.parentElement); } }
      else if(m.type === "attributes" && m.target.nodeType === 1 && m.target !== document.documentElement) later(m.target);
      else if(m.type === "characterData" && m.target.parentElement) later(m.target.parentElement); } })
      .observe(root, {childList: true, subtree: true, attributes: true, attributeFilter: ["class", "data-theme"], characterData: true}); later(root.host || root.documentElement || root); }
  // theme changed: take every earlier shade off, then look again with the new colours
  function redo(){ roots.forEach(function(r){ (r.querySelectorAll ? r.querySelectorAll("[" + MARK + "]") : []).forEach(function(e){ var o = (e.getAttribute(MARK) || "|").split("|"); busy = true; if(o[0]) e.style.setProperty("color", o[0], o[1] || ""); else e.style.removeProperty("color"); e.removeAttribute(MARK); busy = false; }); later(r.host || r.documentElement || r); }); }
  window.yqContrastRedo = function(){ setTimeout(redo, 60); };
  try{ var oas = Element.prototype.attachShadow; Element.prototype.attachShadow = function(o){ var r = oas.apply(this, arguments); try{ if(o && o.mode === "open") setTimeout(function(){ watch(r); }, 0); }catch(x){} return r; }; }catch(e){}
  function start(){ if(roots.indexOf(document) >= 0) return; watch(document); }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  try{ matchMedia("(prefers-color-scheme: dark)").addEventListener("change", window.yqContrastRedo); }catch(e){}
  var lastDk = document.documentElement.classList.contains("yqdk"); try{ new MutationObserver(function(){ var d = document.documentElement.classList.contains("yqdk"); if(d !== lastDk){ lastDk = d; window.yqContrastRedo(); } }).observe(document.documentElement, {attributes: true, attributeFilter: ["class"]}); }catch(e){}
})();
function yqThemeName(){ return {auto: "Auto (phone)", light: "Light", dark: "Dark"}[yqTheme()]; }
// ---------- languages (Google translates the page; English is the base) ----------
var YQLANGS = [["en", "English", "English"], ["ur", "Urdu", "اردو"], ["zh-CN", "Chinese", "中文"], ["hi", "Hindi", "हिन्दी"], ["ar", "Arabic", "العربية"], ["es", "Spanish", "Español"], ["pt", "Portuguese", "Português"], ["bn", "Bengali", "বাংলা"], ["id", "Indonesian", "Bahasa Indonesia"], ["ru", "Russian", "Русский"], ["fr", "French", "Français"], ["de", "German", "Deutsch"], ["tr", "Turkish", "Türkçe"], ["ja", "Japanese", "日本語"], ["ko", "Korean", "한국어"], ["it", "Italian", "Italiano"], ["vi", "Vietnamese", "Tiếng Việt"], ["fa", "Persian", "فارسی"], ["th", "Thai", "ไทย"], ["ms", "Malay", "Bahasa Melayu"]];
function yqLangName(){ var c = window.YQLANG || "en", l = YQLANGS.filter(function(x){ return x[0] === c; })[0]; return l ? l[1] : "English"; }
function langPick(){ var cur = window.YQLANG || "en", o = yqSheet("Language", '<div class="ycpSub" style="margin-bottom:8px">YQI is written in English. Pick another language and the whole app is translated for you.</div><div class="lgG">' + YQLANGS.map(function(l){ return '<button class="lgB' + (l[0] === cur ? " on" : "") + '" data-lg="' + l[0] + '"><b>' + esc(l[2]) + '</b><small>' + esc(l[1]) + '</small></button>'; }).join("") + '</div>');
  if(!$("yqLgCss")){ var s = document.createElement("style"); s.id = "yqLgCss"; s.textContent = "#yqSh .lgG{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}#yqSh .lgB{text-align:left;border:1px solid #d8e2d0;background:#fff;border-radius:12px;padding:10px 12px;cursor:pointer;font:inherit;color:inherit}#yqSh .lgB b{display:block;font-size:15px}#yqSh .lgB small{color:#6b7a60}#yqSh .lgB.on{border-color:#2f7a14;background:#eef7e6}#yqSh.dk .lgB{background:#172515;border-color:#2c3f28}#yqSh.dk .lgB.on{background:#21391a;border-color:#7dbb4a}"; document.head.appendChild(s); }
  o.querySelectorAll("[data-lg]").forEach(function(b){ b.onclick = function(){ var c = b.dataset.lg; lsSet("yqi_lang", c === "en" ? "en" : c); location.reload(); }; }); }
//@yqi-piece 0002
// ---------- styles + screens ----------
var css = document.createElement("style");
css.textContent = "#yqiGate.lowz{z-index:2147481000}body.yqapp:not(.onland) #ycFab{bottom:calc(78px + env(safe-area-inset-bottom))}#yqiGate{position:fixed;inset:0;z-index:2147483000;background:linear-gradient(160deg,#0C1A14,#1d3a1f);display:flex;align-items:center;justify-content:center;padding:16px;font:14px Manrope,system-ui,-apple-system,Segoe UI,sans-serif;color:#1d2a17}" +
  "#yqiGate .bx{background:#fff;border-radius:16px;max-width:420px;width:100%;padding:22px 20px;box-shadow:0 20px 60px rgba(0,0,0,.35);max-height:92vh;overflow:auto}" +
  "#yqiGate h1{font-size:19px;margin:0 0 2px;color:#2F5A1A}#yqiGate .sub{color:#6b7a60;font-size:12.5px;margin-bottom:14px}#yqiGate label{display:block;font-size:12px;color:#5b6b50;margin:10px 0 3px;font-weight:700}" +
  "#yqiGate input,#yqiGate select,#yqiGate textarea{width:100%;box-sizing:border-box;border:1px solid #cfdcc2;border-radius:9px;padding:10px;font:inherit}#yqiGate button{border:0;border-radius:9px;padding:10px 14px;font:700 14px inherit;cursor:pointer;background:#3D6B22;color:#fff;margin-top:12px}" +
  "#yqiGate button.g{background:#eef4e6;color:#2F5A1A}#yqiGate .row{display:flex;gap:8px;flex-wrap:wrap}#yqiGate .msg{margin-top:10px;font-size:13px;min-height:18px}#yqiGate .msg.bad{color:#b3261e}#yqiGate .msg.ok{color:#2F5A1A}" +
  "#yqiGate .ws{display:block;width:100%;text-align:left;background:#f4f8ee;color:#1d2a17;border:1px solid #cfdcc2}#yqiGate .foot{margin-top:16px;font-size:11.5px;color:#8a967f;text-align:center}" +
  "#yqiGate table{width:100%;border-collapse:collapse;font-size:12.5px;margin-top:6px}#yqiGate td{border-bottom:1px solid #edf1e7;padding:6px 4px;vertical-align:middle}#yqiGate td select{padding:5px}#yqiGate .x{background:#fbe9e7;color:#b3261e;padding:5px 9px;margin:0;font-size:12px}" +
  "#yqiPill{position:fixed;right:8px;top:3px;padding:3px 10px!important;font-size:11px!important;z-index:2147482000;background:rgba(12,26,20,.92);color:#fff;border-radius:999px;padding:6px 10px;font:700 12px Manrope,system-ui,sans-serif;display:flex;gap:8px;align-items:center;box-shadow:0 4px 14px rgba(0,0,0,.25)}" +
  "#yqiPill a{color:#CBEA7A;cursor:pointer;text-decoration:none}#yqiPill span{opacity:.85;font-weight:600}" +
  "#yqiGate:not(.ld){background:repeating-linear-gradient(45deg,rgba(255,255,255,.03) 0 2px,transparent 2px 9px),repeating-linear-gradient(-45deg,rgba(255,255,255,.03) 0 2px,transparent 2px 9px),radial-gradient(700px 420px at 50% 0%,#2f6a20,transparent 70%),linear-gradient(160deg,#173a14,#06130a 75%);overflow:hidden}" +
  "#yqiGate .bx{position:relative;z-index:2;border-radius:22px;padding:26px 22px 18px;box-shadow:0 30px 80px rgba(0,0,0,.45),0 0 0 1px rgba(255,255,255,.6) inset;animation:yqUp .7s cubic-bezier(.2,1.2,.4,1) both}@keyframes yqUp{from{opacity:0;transform:translateY(40px) scale(.96)}to{opacity:1;transform:none}}" +
  "#yqiGate .lgh{display:flex;flex-direction:column;align-items:center;margin:-2px 0 10px;text-align:center}#yqiGate .lgo{width:76px;height:76px;border-radius:50%;background:linear-gradient(#fff,#ecf5e2);display:grid;place-items:center;box-shadow:0 10px 26px rgba(47,90,26,.25),0 0 0 6px #f1f7ea;animation:yqPop .8s .15s cubic-bezier(.2,1.5,.4,1) both}#yqiGate .lgo img,#yqiGate .lgo svg{width:54px;height:auto}" +
  "@keyframes yqPop{from{opacity:0;transform:scale(.4) rotate(-20deg)}to{opacity:1;transform:none}}#yqiGate .lgh h1{font:800 21px Manrope,system-ui,sans-serif;margin:12px 0 2px;color:#1c3d14;letter-spacing:-.3px}#yqiGate .lgh .sub{margin:0 0 4px}" +
  "#yqiGate .lg label{margin-top:12px}#yqiGate .lg .fld{position:relative}#yqiGate .lg .fld input{padding:12px 12px 12px 40px;border-radius:12px;border:1.5px solid #dbe6cf;background:#f8fbf4;transition:border-color .2s,box-shadow .2s,background .2s}#yqiGate .lg .fld input:focus{outline:0;border-color:#5BA32A;background:#fff;box-shadow:0 0 0 4px rgba(91,163,42,.15)}" +
  "#yqiGate .lg .fld>i{position:absolute;left:13px;top:50%;transform:translateY(-50%);font-style:normal;font-size:15px;opacity:.6}#yqiGate .lg .eye{position:absolute;right:6px;top:50%;transform:translateY(-50%);margin:0;padding:6px 9px;background:transparent;color:#5b6b50;font-size:12px}" +
  "#yqiGate .lg .row{flex-direction:column;gap:0}#yqiGate .lg #yqIn{width:100%;padding:13px;border-radius:12px;font-size:15px;background:linear-gradient(135deg,#4c8a2a,#2F5A1A);box-shadow:0 10px 22px rgba(47,90,26,.3);transition:transform .15s}#yqiGate .lg #yqIn:active{transform:scale(.98)}" +
  "#yqiGate .lg .r2{display:flex;justify-content:space-between;gap:8px;margin-top:4px}#yqiGate .lg .r2 button{background:transparent;color:#2F5A1A;padding:8px 2px;margin-top:6px;font-size:13px;text-decoration:underline;text-underline-offset:3px}" +
  "#yqiGate .fl{position:absolute;z-index:1;width:22px;opacity:.5;pointer-events:none;animation:yqFall linear infinite}#yqiGate img.fl,#yqHome .hlv img{background:none!important;border:0!important;border-radius:0!important;height:auto!important;max-height:none!important;padding:0!important;box-shadow:none!important;object-fit:contain!important}@keyframes yqFall{0%{transform:translateY(-12vh) rotate(0)}100%{transform:translateY(112vh) rotate(260deg)}}" +
  "#yqiGate .bx .foot b{color:#2F5A1A}" +
  "#yqiGate.ld{background:#f3f6ee;flex-direction:column;gap:14px}#yqiGate .sp{width:34px;height:34px;border-radius:50%;border:3px solid #d6e6c3;border-top-color:#3D6B22;animation:yqsp .8s linear infinite}.leaf{width:34px;height:auto;display:block;animation:yqleaf 1.3s ease-in-out infinite;transform-origin:50% 50%;filter:drop-shadow(0 4px 6px rgba(60,110,20,.25))}@keyframes yqleaf{0%{transform:perspective(300px) rotateY(0)}100%{transform:perspective(300px) rotateY(360deg)}}#yqiGate .lt{font:700 14px Manrope,system-ui,sans-serif;color:#3D6B22}@keyframes yqsp{to{transform:rotate(360deg)}}" +
  ".stu-card.up{display:none!important}";
document.head.appendChild(css);
var gate = document.createElement("div"); gate.id = "yqiGate";
function showGate(html){ if(EARLY && /^<h1>(YQI<\/h1>|Loading…<\/h1>|Opening all|Opening All)/.test(html)) return; if(!gate.parentNode) (document.body || document.documentElement).appendChild(gate); gate.style.display = "flex";
  var lm = /^<h1>(YQI<\/h1>|Loading…<\/h1>|Opening[^<]*<\/h1>)/.exec(html);
  if(lm){ gate.className = "ld"; gate.innerHTML = '<img class="leaf" src="' + LEAF + '" alt=""><div class="lt">' + (/^Opening/.test(lm[1]) ? esc(lm[1].replace(/<\/h1>$/, "")) : "Loading…") + '</div><div id="yqMsg" class="msg" style="max-width:420px;text-align:center"></div>'; return; }
  gate.className = ""; gate.innerHTML = '<div class="bx">' + html + '<div class="foot">YQI · Yunus Quality Intelligence · Developed by Hamza Khan</div></div>'; }

// ---------- opening intro: department leaves turn into names; "QUALITY" turns into the leaf on the I ----------
var YQ_WHITE = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgLTM2IDEyNCA5OCIgd2lkdGg9IjYyMCIgaGVpZ2h0PSI0OTAiPjxnIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSIxMSI+PHBhdGggZD0iTTggNiBMMjYgMjkgTDQ0IDYiLz48cGF0aCBkPSJNMjYgMjggTDI2IDUyIi8+PGNpcmNsZSBjeD0iNzUiIGN5PSIyOCIgcj0iMTYuNSIvPjxwYXRoIGQ9Ik0xMDcgNiBMMTA3IDUwIi8+PC9nPjxwYXRoIGQ9Ik03OSAzNCBMOTIgNTIiIHN0cm9rZT0iIzdEQjgyRSIgc3Ryb2tlLXdpZHRoPSI4IiBmaWxsPSJub25lIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48L3N2Zz4=", YQ_QLEAF = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDggMTEyIiB3aWR0aD0iNDMyIiBoZWlnaHQ9IjQ0OCI+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMCAwKSBzY2FsZSgxKSI+PGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJxMSIgeDE9IjAiIHkxPSIxIiB4Mj0iMSIgeTI9IjAiPjxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iIzdEQjgyRSIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iI0I5REM0RiIvPjwvbGluZWFyR3JhZGllbnQ+PGxpbmVhckdyYWRpZW50IGlkPSJxMiIgeDE9IjAiIHkxPSIxIiB4Mj0iMSIgeTI9IjAiPjxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iIzhDQzMzOCIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iI0M2RTM2QSIvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZzPgo8cGF0aCBkPSJNMzAgMTEwIEMxMCA4MiAxNCAzOCA4OCA0IEM4MCA0MiA2MiA3NCAzNCAxMDAgWiIgZmlsbD0idXJsKCNxMSkiLz4KPHBhdGggZD0iTTI3IDk4IEMyMCA3MiAzMiA0MiA2NiAxOCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utb3BhY2l0eT0iLjgiIHN0cm9rZS13aWR0aD0iMyIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+CjxwYXRoIGQ9Ik0zMyAxMDYgQzUyIDc2IDc4IDU4IDEwNyA1MCBDOTggODQgNjggMTA0IDMzIDEwNiBaIiBmaWxsPSJ1cmwoI3EyKSIvPgo8cGF0aCBkPSJNNDAgMTAwIEM1OCA4NCA3NiA3MiA5OCA2MiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utb3BhY2l0eT0iLjciIHN0cm9rZS13aWR0aD0iMi40IiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48L2c+PC9zdmc+";
var YQ_WHITE0 = YQ_WHITE; if(window.YQ_SEASON === "winter" && window.YQ_WIN_SRC) YQ_WHITE = window.YQ_WIN_SRC;
var DEPTS = ["Marketing", "Merchandising", "Planning", "Purchase", "Procurement", "Spinning", "Weaving", "Dyeing", "Printing", "Processing", "Stitching", "Packing", "IE", "PE", "HR", "Finance", "Logistics"];
function yqIntro(){
  if(ssGet("yqi_intro") || /[?&](buyer|nointro)=/.test(location.search)) return;
  ssSet("yqi_intro", "1");
  var st = document.createElement("style");
  st.textContent = "#yqIntro{position:fixed;inset:0;z-index:2147483600;overflow:hidden;background:repeating-linear-gradient(45deg,rgba(255,255,255,.035) 0 2px,transparent 2px 9px),repeating-linear-gradient(-45deg,rgba(255,255,255,.035) 0 2px,transparent 2px 9px),#0e240e;transition:opacity .6s ease;font-family:Manrope,Inter,system-ui,sans-serif}" +
    "#yqIntro canvas{position:absolute;inset:0;width:100%;height:100%;z-index:2}#yqIntro .yqW{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;align-items:center;pointer-events:none;z-index:1}" +
    "#yqIntro .yq{display:block;height:auto!important;max-width:none!important;background:none!important;border-radius:0!important;opacity:0;transform:translateY(26px) scale(.85);transition:opacity 1s ease,transform 1.2s cubic-bezier(.2,1.3,.4,1)}#yqIntro .yq.on{opacity:1;transform:none}" +
    "#yqIntro .yqTt{margin-top:22px;color:#cfe8b0;font:700 12.5px Manrope,Inter,sans-serif;letter-spacing:3px;white-space:nowrap}#yqIntro .yqTt span{display:inline-block;opacity:0;transform:translateY(8px);transition:all .45s ease}#yqIntro .yqTt span.on{opacity:1;transform:none}" +
    "#yqIntro .yqBr{width:150px;height:2px;border-radius:2px;background:rgba(255,255,255,.12);margin-top:30px;overflow:hidden}#yqIntro .yqBr i{display:block;height:100%;width:0;background:linear-gradient(90deg,#7ac943,#c9f26b);transition:width 8.6s cubic-bezier(.3,.6,.4,1)}" +
    "#yqIntro .yqCr{position:absolute;z-index:3;left:0;right:0;bottom:26px;text-align:center;color:rgba(255,255,255,.6);font:500 11.5px Manrope,Inter,sans-serif;opacity:0;transition:opacity .8s}#yqIntro .yqCr b{color:#b6e36a}#yqIntro .yqCr.on{opacity:1}" +
    "#yqIntro .yqSk{position:absolute;z-index:3;right:14px;top:14px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.06);color:rgba(255,255,255,.75);border-radius:999px;padding:5px 12px;font:700 11px Manrope,sans-serif;cursor:pointer}";
  var WIN = window.YQ_SEASON === "winter" && window.YQ_WIN_SRC;
  // winter: starts as the normal green intro, turns half winter after about 2 seconds, then full winter, then the logo becomes the winter logo
  if(WIN) st.textContent += "#yqIntro .yqWbg{position:absolute;inset:0;z-index:0;opacity:0;transition:opacity 1.6s ease;background:radial-gradient(120% 80% at 50% 38%,#3d6f8f 0%,#1d3f58 55%,#0c2233 100%)}#yqIntro.w1 .yqWbg{opacity:.6}#yqIntro.w2 .yqWbg{opacity:1}" +
    "#yqIntro .yqFr{position:absolute;inset:0;z-index:2;pointer-events:none;box-shadow:inset 0 0 0 0 rgba(225,242,255,0);transition:box-shadow 1.6s ease}#yqIntro.w1 .yqFr{box-shadow:inset 0 0 90px 10px rgba(225,242,255,.28)}#yqIntro.w2 .yqFr{box-shadow:inset 0 0 140px 34px rgba(225,242,255,.6)}" +
    "#yqIntro .yqGd{position:absolute;left:-15%;right:-15%;bottom:-30px;height:21vh;z-index:2;border-radius:50% 50% 0 0/60% 60% 0 0;background:linear-gradient(#ffffff,#d9e7f1);box-shadow:0 -10px 40px rgba(255,255,255,.35);transform:translateY(110%);transition:transform 1.8s cubic-bezier(.2,.8,.3,1)}#yqIntro.w1 .yqGd{transform:translateY(55%)}#yqIntro.w2 .yqGd{transform:none}" +
    "#yqIntro.w2 .yqCr{color:#36566b}#yqIntro.w2 .yqCr b{color:#1f6a2c}#yqIntro .yqTt{transition:color 1.4s}#yqIntro.w2 .yqTt{color:#e6f4ff}#yqIntro.w2 .yqBr i{background:linear-gradient(90deg,#bfe3ff,#ffffff)}" +
    "#yqIntro .yqLw{position:relative;display:block}#yqIntro .yqWl{position:absolute;left:50%;top:46%;width:68%;aspect-ratio:1;height:auto;border-radius:22%;object-fit:cover;opacity:0;transform:translate(-50%,-50%) scale(.55) rotate(-6deg);transition:opacity .9s ease,transform 1.1s cubic-bezier(.2,1.4,.4,1);box-shadow:0 18px 40px -12px rgba(0,20,40,.7),0 0 0 3px rgba(255,255,255,.55)}" +
    "#yqIntro.w3 .yqWl{opacity:1;transform:translate(-50%,-50%) scale(1) rotate(0)}#yqIntro .yq{transition:opacity .7s ease,transform 1.2s cubic-bezier(.2,1.3,.4,1)!important}#yqIntro.w3 .yq.on{opacity:0;transform:scale(.8)}";
  document.head.appendChild(st);
  var d = document.createElement("div"); d.id = "yqIntro";
  var T = "YUNUS QUALITY INTELLIGENCE";
  d.innerHTML = (WIN ? '<div class="yqWbg"></div>' : '') + '<canvas></canvas>' + (WIN ? '<div class="yqFr"></div><div class="yqGd"></div>' : '') + '<div class="yqW"><div class="yqLw"><img class="yq on" src="' + YQ_WHITE0 + '" alt="YQI">' + (WIN ? '<img class="yqWl" src="' + WIN + '" alt="">' : '') + '</div><div class="yqTt">' + T.split("").map(function(c){ return "<span>" + (c === " " ? "&nbsp;" : c) + "</span>"; }).join("") + '</div><div class="yqBr"><i></i></div></div><div class="yqCr">Developed by <b>Hamza Khan</b></div><button class="yqSk">Skip</button>';
  (document.body || document.documentElement).appendChild(d);
  var cv = d.querySelector("canvas"), cx = cv.getContext("2d"), W, H, R = Math.min(window.devicePixelRatio || 1, 2), yq = d.querySelector(".yq");
  function rs(){ W = innerWidth; H = innerHeight; cv.width = W * R; cv.height = H * R; cx.setTransform(R, 0, 0, R, 0, 0); yq.style.width = Math.min(320, W * .74) + "px"; }
  rs(); addEventListener("resize", rs);
  var img = new Image(); img.src = YQ_QLEAF;
  var sd = 11; function rnd(){ sd = (sd * 16807) % 2147483647; return sd / 2147483647; }
  var lv = DEPTS.map(function(n, i){ return {n: n, x: .1 + ((i * .37) % 1) * .8, d: .2 + i * .19 + rnd() * .12, sp: 3.8 + rnd() * 1.0, s: 24 + rnd() * 10, sw: 14 + rnd() * 22, ph: rnd() * 6.3, r0: (rnd() - .5) * 1.4, vr: (rnd() - .5) * 2}; });
  var TD = new Date().toDateString(), FAST = lsGet("yqi_introd") === TD; lsSet("yqi_introd", TD); if(FAST) lv.forEach(function(o){ o.d *= .22; o.sp *= .5; });
  var QD = FAST ? .15 : 1.6, QL = FAST ? 1.3 : 3.6, t0 = performance.now(), done = false, landed = false;
  var T1 = FAST ? .45 : 2, T2 = FAST ? 1 : 3.6, T3 = QD + QL + (FAST ? .15 : .7), wl = false, ph = 0;
  var fl = []; if(WIN) for(var fi = 0; fi < 170; fi++) fl.push({x: rnd(), y: rnd(), r: .8 + rnd() * 2.6, v: .05 + rnd() * .12, dr: rnd() * 6.3, a: .45 + rnd() * .5});
  function snow(t){ var k = .5 * sm((t - T1) / 1.4) + .5 * sm((t - T2) / 1.4); if(k <= 0) return; var n = Math.floor(fl.length * k); cx.save(); cx.fillStyle = "#fff";
    for(var i = 0; i < n; i++){ var f = fl[i], y = ((f.y + t * f.v * (1 + f.r * .25)) % 1.05) * H - 10, x = (f.x * W + Math.sin(t * .9 + f.dr) * 18 * f.r) % W; cx.globalAlpha = f.a * Math.min(1, k * 1.5); cx.beginPath(); cx.arc(x, y, f.r, 0, 6.283); cx.fill(); } cx.restore(); }
  function cl(x){ return Math.max(0, Math.min(1, x)); } function ease(x){ x = cl(x); return 1 - Math.pow(1 - x, 3); } function sm(x){ x = cl(x); return x * x * (3 - 2 * x); }
  function leaf(x, y, w, rot, a, glow){ if(!img.naturalWidth || a <= 0) return; var h = w * img.naturalHeight / img.naturalWidth; cx.save(); cx.globalAlpha = a; cx.translate(x, y); cx.rotate(rot);
    if(glow){ cx.shadowColor = "rgba(200,250,120," + Math.min(1, glow) + ")"; cx.shadowBlur = 30 * glow + 4; } cx.drawImage(img, -w / 2, -h / 2, w, h); cx.restore(); }
  function word(x, y, txt, a, sz, col, glow, sc){ if(a <= 0) return; cx.save(); cx.globalAlpha = a; cx.translate(x, y); cx.scale(sc || 1, sc || 1); cx.font = "800 " + sz + "px Manrope,Inter,system-ui,sans-serif"; cx.textAlign = "center"; cx.textBaseline = "middle";
    cx.shadowColor = glow || "rgba(0,0,0,.5)"; cx.shadowBlur = glow ? 18 : 6; cx.fillStyle = col; cx.fillText(txt, 0, 0); cx.restore(); }
  function target(){ var b = yq.getBoundingClientRect(), k = b.width / 124; return {x: b.left + 105 * k, y: b.top + (36 - 14.3) * k, w: 36 * k}; }
  var tts = d.querySelectorAll(".yqTt span");
  setTimeout(function(){ yq.classList.add("on"); d.querySelector(".yqBr i").style.width = "100%"; }, 200);
  function frame(now){ if(done) return; var t = (now - t0) / 1000; cx.clearRect(0, 0, W, H);
    if(WIN){ if(ph < 1 && t >= T1){ ph = 1; d.classList.add("w1"); } if(ph < 2 && t >= T2){ ph = 2; d.classList.add("w2"); } if(ph < 3 && t >= T3){ ph = 3; wl = true; d.classList.add("w3"); } }
    lv.forEach(function(o){ var k = (t - o.d) / o.sp; if(k < 0 || k > 1) return; var y = -30 + k * (H * .9), x = o.x * W + Math.sin(t * 1.1 + o.ph) * o.sw * (1 - k * .6);
      var m = sm((k - .3) / .25), fade = 1 - sm((y - H * .5) / (H * .28)), fin = cl(k / .08);
      leaf(x, y, o.s * (1 - .55 * m), o.r0 + Math.sin(t * 1.6 + o.ph) * .45 + o.vr * k, (1 - m) * .9 * fin, 0);
      word(x, y, o.n, m * fade, 14, "#eefbe0", "rgba(160,230,90,.55)", .7 + .3 * m); });
    var tg = target();
    if(t >= QD){ var u = cl((t - QD) / QL), e = sm(u), sx = W * .5, sy = -20;
      var x = sx + (tg.x - sx) * e + Math.sin(u * 5) * 26 * (1 - e), y = sy + (tg.y - sy) * ease(u);
      var m = sm((u - .45) / .35), gl = 0, sc = 1;
      if(u >= 1){ if(!landed){ landed = true; tts.forEach(function(el, i){ setTimeout(function(){ el.classList.add("on"); }, i * 45); }); setTimeout(function(){ var c = d.querySelector(".yqCr"); if(c) c.classList.add("on"); }, 900); }
        var lt = t - QD - QL; gl = .45 + .45 * Math.sin(lt * 3.2); sc = 1 + .08 * Math.exp(-lt * 5) * Math.sin(lt * 20);
        var rr = 18 + lt * 60, ra = wl ? 0 : Math.max(0, .55 - lt * .35); if(ra > 0){ cx.strokeStyle = "rgba(201,242,107," + ra + ")"; cx.lineWidth = 2; cx.beginPath(); cx.arc(tg.x, tg.y, rr, 0, 6.283); cx.stroke(); } }
      word(x, y, "QUALITY", 1 - m, 22, "#c9f26b", "rgba(201,242,107,.8)", 1 - .5 * m);
      if(!wl) leaf(x, y, tg.w * (.4 + .6 * m) * sc, (1 - m) * .9 * Math.sin(u * 7), m, u >= 1 ? gl : .5 * m); }
    if(WIN) snow(t);
    requestAnimationFrame(frame); }
  requestAnimationFrame(frame);
  function close(){ if(done) return; d.style.opacity = "0"; setTimeout(function(){ done = true; d.remove(); st.remove(); }, 650); }
  d.querySelector(".yqSk").onclick = close;
  setTimeout(close, FAST ? 2700 : 9400);
}

// ---------- activity form: live camera in the installed app ----------
function yqIsApp(){ try{ return !!window.YQNATIVE || matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || navigator.standalone === true; }catch(e){ return false; } }
function yqStamp(file){ return new Promise(function(res){ try{ var u = URL.createObjectURL(file), im = new Image(); im.onload = function(){ var M = 1600, w = im.naturalWidth, h = im.naturalHeight, r = Math.min(1, M / Math.max(w, h)); w = Math.round(w * r); h = Math.round(h * r);
  var c = document.createElement("canvas"); c.width = w; c.height = h; var x = c.getContext("2d"); x.drawImage(im, 0, 0, w, h);
  var d = new Date(), pad = function(n){ return (n < 10 ? "0" : "") + n; }, txt = "YQI · " + pad(d.getDate()) + "-" + pad(d.getMonth() + 1) + "-" + d.getFullYear() + " " + pad(d.getHours()) + ":" + pad(d.getMinutes()) + " · live camera";
  var fs = Math.max(14, Math.round(w / 40)); x.font = "700 " + fs + "px sans-serif"; var tw = x.measureText(txt).width; x.fillStyle = "rgba(0,0,0,.55)"; x.fillRect(w - tw - fs * 1.4, h - fs * 2, tw + fs * 1.4, fs * 2); x.fillStyle = "#fff"; x.textBaseline = "middle"; x.fillText(txt, w - tw - fs * .7, h - fs);
  URL.revokeObjectURL(u); c.toBlob(function(b){ if(!b) return res(file); res(new File([b], "camera_" + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "_" + pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds()) + ".jpg", {type: "image/jpeg", lastModified: d.getTime()})); }, "image/jpeg", .86); };
  im.onerror = function(){ URL.revokeObjectURL(u); res(file); }; im.src = u; }catch(e){ res(file); } }); }
function yqCamEnhance(){ var f = document.getElementById("f_files"); if(!f || f.getAttribute("data-cam")) return; f.setAttribute("data-cam", "1"); if(!yqIsApp()) return;
  f.setAttribute("accept", ".pdf,.csv,.xlsx,.xls"); var lb = document.querySelector('label[for="f_files"]'); if(lb) lb.textContent = "PHOTOS (LIVE CAMERA) AND FILES";
  var w = document.createElement("div"); w.className = "yqcam"; w.innerHTML = '<button type="button" class="yqcamb">📷 Take photo</button><span class="yqcamn">Photos only from the camera · Excel/PDF from files</span><div class="yqcamt"></div>';
  f.parentNode.insertBefore(w, f); var inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*"; inp.setAttribute("capture", "environment"); inp.style.display = "none"; w.appendChild(inp);
  w.querySelector(".yqcamb").onclick = function(){ inp.value = ""; inp.click(); };
  inp.onchange = function(){ var nf = inp.files && inp.files[0]; if(!nf) return; yqStamp(nf).then(function(ph){ try{ var dt = new DataTransfer(); for(var i = 0; i < f.files.length; i++) dt.items.add(f.files[i]); dt.items.add(ph); f.files = dt.files; }catch(e){} paint(); }); };
  function paint(){ var t = w.querySelector(".yqcamt"); if(!t) return; var h = ""; for(var i = 0; i < f.files.length; i++){ var x = f.files[i]; if(/^image\//.test(x.type)) h += '<span class="ph" data-i="' + i + '"><img src="' + URL.createObjectURL(x) + '" alt=""><b>×</b></span>'; } t.innerHTML = h;
    t.querySelectorAll(".ph b").forEach(function(b){ b.onclick = function(){ var k = +b.parentNode.getAttribute("data-i"), dt = new DataTransfer(); for(var i = 0; i < f.files.length; i++) if(i !== k) dt.items.add(f.files[i]); f.files = dt.files; paint(); }; }); }
  var last = -1; setInterval(function(){ if(!document.body.contains(f)) return; if(f.files.length !== last){ last = f.files.length; paint(); } }, 700); }
(function(){ var st = document.createElement("style"); st.textContent = ".yqcam{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;margin:2px 0 10px}.yqcamb{border:0;border-radius:12px;padding:12px 16px;font:800 14px Manrope,system-ui,sans-serif;color:#fff;background:linear-gradient(135deg,#4c8a2a,#2F5A1A);box-shadow:0 6px 16px rgba(47,90,26,.3);cursor:pointer}.yqcamn{font-size:12px;color:#6b7a60}.yqcamt{display:flex;flex-wrap:wrap;gap:8px;width:100%}.yqcamt .ph{position:relative;width:64px;height:64px;border-radius:10px;overflow:hidden;box-shadow:0 2px 6px rgba(0,0,0,.2)}.yqcamt .ph img{width:100%;height:100%;object-fit:cover}.yqcamt .ph b{position:absolute;top:2px;right:2px;width:20px;height:20px;border-radius:50%;background:rgba(0,0,0,.6);color:#fff;font:700 13px/20px sans-serif;text-align:center;cursor:pointer}";
  (document.head || document.documentElement).appendChild(st);
  try{ new MutationObserver(function(){ yqCamEnhance(); }).observe(document.documentElement, {childList: true, subtree: true}); }catch(e){ setInterval(yqCamEnhance, 800); } })();
/* 23 Dec 2026 · Camera for every photo field on Android phones and in the YQI phone app: the phone's picker there often has no camera, so tapping a photo field asks Take photo or Choose file. PC and iPhone unchanged. */
(function(){
  var andr = /Android/i.test(navigator.userAgent), pass = false, tmp = null;
  function want(inp){ if(pass || !inp || inp.tagName !== "INPUT" || inp.type !== "file" || inp.disabled || inp.hasAttribute("capture") || inp.hasAttribute("data-nosnap") || /^yc/.test(inp.id || "")) return false;
    if(!(window.YQNATIVE || andr)) return false; var a = (inp.getAttribute("accept") || "").toLowerCase(); return !a || a.indexOf("image") >= 0; }
  function put(inp, f){ try{ var dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files; }catch(e){ return; } inp.dispatchEvent(new Event("input", {bubbles: true})); inp.dispatchEvent(new Event("change", {bubbles: true})); }
  function close(){ var w = document.getElementById("yqSnapS"); if(w) w.remove(); }
  function sheet(inp){ close(); var w = document.createElement("div"); w.id = "yqSnapS";
    w.innerHTML = '<div class="yqsnb"><b>Add photo</b><button type="button" class="yqsn1" data-k="cam">📷 Take photo</button><button type="button" class="yqsn2" data-k="file">🖼 Choose file</button><button type="button" class="yqsn3" data-k="x">Cancel</button></div>';
    w.addEventListener("click", function(e){ var b = e.target.closest ? e.target.closest("button") : null, k = b ? b.getAttribute("data-k") : (e.target === w ? "x" : ""); if(!k) return; close();
      if(k === "cam"){ if(tmp) tmp.remove(); var c = tmp = document.createElement("input"); c.type = "file"; c.accept = "image/*"; c.setAttribute("capture", "environment"); c.style.display = "none";
        c.addEventListener("change", function(ev){ ev.stopPropagation(); var f = c.files && c.files[0]; c.remove(); tmp = null; if(f) put(inp, f); }); (document.querySelector("dialog[open]") || document.body).appendChild(c); pass = true; try{ c.click(); }finally{ pass = false; } }
      else if(k === "file"){ pass = true; try{ inp.click(); }finally{ pass = false; } } });
    (document.querySelector("dialog[open]") || document.body).appendChild(w); }
  document.addEventListener("click", function(e){ if(pass) return; var t = e.target, inp = null; if(!t || !t.tagName) return;
    if(t.tagName === "INPUT") inp = t; else { var lb = t.closest ? t.closest("label") : null; if(lb) inp = lb.control || lb.querySelector('input[type="file"]'); }
    if(!want(inp)) return; e.preventDefault(); e.stopPropagation(); sheet(inp); }, true);
  var st = document.createElement("style"); st.textContent = "#yqSnapS{position:fixed;inset:0;z-index:2147483000;background:rgba(10,20,8,.45);display:flex;align-items:flex-end;justify-content:center}#yqSnapS .yqsnb{width:100%;max-width:480px;background:#fff;border-radius:18px 18px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:10px;font-family:Manrope,system-ui,sans-serif;box-shadow:0 -8px 28px rgba(0,0,0,.2)}#yqSnapS b{font-size:15px;color:#1d2a17;text-align:center}#yqSnapS button{min-height:50px;border-radius:12px;font:800 15px Manrope,system-ui,sans-serif;cursor:pointer}#yqSnapS .yqsn1{border:0;color:#fff;background:linear-gradient(135deg,#4c8a2a,#2F5A1A)}#yqSnapS .yqsn2{border:1.5px solid #2F5A1A;color:#2F5A1A;background:#fff}#yqSnapS .yqsn3{border:0;background:transparent;color:#6b7a60}html.yqdk #yqSnapS .yqsnb{background:#16201a}html.yqdk #yqSnapS b{color:#e8f0e0}html.yqdk #yqSnapS .yqsn2{background:transparent;color:#CBEA7A;border-color:#CBEA7A}";
  (document.head || document.documentElement).appendChild(st);
})();
//@yqi-piece 0004
// ---------- Create account: 3 short steps, then email check, then the owner gives access ----------
var SUDEPTS = ["QA", "QC", "DQA", "Production / SOMOS", "IE", "PE", "Merchandising", "Planning", "Lab", "Stitching", "Cutting", "Packing", "Management", "Other"];
var SUCSS = "#yqiGate .bx.su{max-width:540px;width:100%;max-height:calc(100vh - 32px);max-height:calc(100dvh - 32px);overflow:auto}" +
  "#yqiGate .su .su-back{background:none;color:#2F5A1A;padding:4px 0;margin:0 0 6px;font-size:13px}#yqiGate .su h1{font:800 22px Manrope,system-ui,sans-serif;color:#1c3d14;margin:4px 0 2px;letter-spacing:-.3px}#yqiGate .su .sub{color:#5b6b50;margin:0 0 12px}" +
  "#yqiGate .su .su-stp{display:flex;gap:6px;margin:6px 0 16px}#yqiGate .su .su-stp div{flex:1;text-align:center;font:700 11.5px Manrope,system-ui,sans-serif;color:#8a9880}#yqiGate .su .su-stp i{display:block;height:5px;border-radius:3px;background:#e2ead9;margin-bottom:5px}#yqiGate .su .su-stp .su-on{color:#2F5A1A}#yqiGate .su .su-stp .su-on i{background:linear-gradient(90deg,#5BA32A,#2F5A1A)}#yqiGate .su .su-stp .su-dn i{background:#9fcf86}" +
  "#yqiGate .su .su-kinds{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}#yqiGate .su .su-kind{margin:0;background:#f8fbf4;border:1.5px solid #dbe6cf;color:#1d2a17;border-radius:14px;padding:12px 8px;text-align:center;font:700 13px Manrope,system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;gap:6px}#yqiGate .su .su-kind small{font-weight:500;font-size:11px;color:#6b7a60}#yqiGate .su .su-kind svg{width:26px;height:26px;stroke:#2F5A1A;fill:none;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}#yqiGate .su .su-kind.su-on{border-color:#5BA32A;background:#eef7e6;box-shadow:0 0 0 4px rgba(91,163,42,.13)}" +
  "#yqiGate .su .su-g2{display:grid;grid-template-columns:1fr 1fr;gap:0 10px}#yqiGate .su .fld input,#yqiGate .su select{width:100%;box-sizing:border-box;padding:12px 12px 12px 40px;border-radius:12px;border:1.5px solid #dbe6cf;background:#f8fbf4;font:inherit;color:#1d2a17}#yqiGate .su select{padding-left:12px;appearance:auto}#yqiGate .su .fld input:focus,#yqiGate .su select:focus{outline:0;border-color:#5BA32A;background:#fff;box-shadow:0 0 0 4px rgba(91,163,42,.15)}#yqiGate .su .fld input.su-bad{border-color:#c8372d;background:#fff6f5}" +
  "#yqiGate .su .fld{position:relative}#yqiGate .su .fld>i{position:absolute;left:13px;top:50%;transform:translateY(-50%);font-style:normal;font-size:15px;opacity:.6;pointer-events:none}#yqiGate .su label{margin-top:12px}" +
  "#yqiGate .su .su-hint{font-size:11.5px;color:#7a8a70;margin-top:4px}#yqiGate .su .su-pw{height:6px;border-radius:3px;background:#e2ead9;margin-top:8px;overflow:hidden}#yqiGate .su .su-pw i{display:block;height:100%;width:0;transition:width .3s,background .3s}#yqiGate .su .su-rules{display:grid;grid-template-columns:1fr 1fr;gap:3px 10px;margin-top:8px;font-size:12px;color:#8a9880}#yqiGate .su .su-rules .su-ok{color:#2f7a14}" +
  "#yqiGate .su .su-agree{display:flex;gap:9px;align-items:flex-start;margin:14px 0 2px;font-size:12.5px;color:#4c5a45;font-weight:500}#yqiGate .su .su-agree input{width:18px;height:18px;margin:1px 0 0;accent-color:#3D6B22;flex:none}" +
  "#yqiGate .su .su-nav{display:flex;gap:10px;margin-top:16px}#yqiGate .su .su-nav button{flex:1;margin:0;padding:13px;border-radius:12px;font-size:15px}#yqiGate .su .su-nav .su-p{background:linear-gradient(135deg,#4c8a2a,#2F5A1A);box-shadow:0 10px 22px rgba(47,90,26,.3)}#yqiGate .su .su-sum{background:#f5f9f0;border:1px solid #e0e9d6;border-radius:12px;padding:10px 12px;font-size:12.5px;color:#3b4a33;margin-top:12px;line-height:1.6}" +
  "#yqiGate .lg .su-new{display:flex;align-items:center;gap:10px;margin:16px 0 0;color:#8a9880;font-size:12px}#yqiGate .lg .su-new:before,#yqiGate .lg .su-new:after{content:'';flex:1;height:1px;background:#e2ead9}#yqiGate .lg #yqUp{width:100%;margin-top:10px;padding:12px;border-radius:12px;background:#fff;color:#2F5A1A;border:1.5px solid #5BA32A;font-size:14.5px;text-decoration:none}" +
  "#yqiGate .su-vfy .su-tl{display:flex;flex-direction:column;gap:0;margin:14px 0 4px}#yqiGate .su-vfy .su-tl div{display:flex;gap:12px;align-items:flex-start;padding:0 0 14px;position:relative}#yqiGate .su-vfy .su-tl div:not(:last-child):after{content:'';position:absolute;left:13px;top:28px;bottom:2px;width:2px;background:#e2ead9}#yqiGate .su-vfy .su-tl b{width:28px;height:28px;flex:none;border-radius:50%;display:grid;place-items:center;background:#e2ead9;color:#6b7a60;font-size:13px}#yqiGate .su-vfy .su-tl .su-dn b{background:#2f7a14;color:#fff}#yqiGate .su-vfy .su-tl .su-on b{background:#fff;color:#2F5A1A;box-shadow:0 0 0 2px #5BA32A}#yqiGate .su-vfy .su-tl span{padding-top:4px;font-size:13px;color:#3b4a33}#yqiGate .su-vfy .su-tl small{display:block;color:#7a8a70;font-size:12px}" +
  "@media(max-width:480px){#yqiGate .su .su-g2{grid-template-columns:1fr}#yqiGate .su .su-kinds{gap:6px}#yqiGate .su .su-kind{padding:10px 4px;font-size:12px}#yqiGate .su .su-rules{grid-template-columns:1fr}}";
function suCss(){ if(document.getElementById("yqSuCss")) return; var s = document.createElement("style"); s.id = "yqSuCss"; s.textContent = SUCSS; document.head.appendChild(s); }
function suPw(p){ var r = [p.length >= 8, /[a-z]/i.test(p), /\d/.test(p), /[^a-z0-9]/i.test(p) || p.length >= 12], n = r.filter(Boolean).length; return {r: r, n: n}; }
function signupScreen(seed){ suCss(); var v = seed || {kind: "staff", email: lsGet("yqi_em") || ""}, step = v.__s || 0;
  var K = [["staff", "Yunus Textile staff", "Employee", '<path d="M4 21V8l8-5 8 5v13"/><path d="M9 21v-6h6v6"/>'], ["cust", "Customer / buyer", "Brand or buyer", '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'], ["agency", "Inspection agency", "3rd-party QA", '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M8 11l2 2 4-4"/>']];
  var stp = ["About you", "Your work", "Password"].map(function(t, i){ return '<div class="' + (i === step ? "su-on" : i < step ? "su-dn" : "") + '"><i></i>' + (i + 1) + ' · ' + t + '</div>'; }).join("");
  var f = function(id, lbl, ic, type, val, ph, ext){ return '<label for="' + id + '">' + lbl + '</label><div class="fld"><i>' + ic + '</i><input id="' + id + '" type="' + (type || "text") + '" value="' + esc(val || "") + '" placeholder="' + esc(ph || "") + '"' + (ext || "") + '></div>'; };
  var h = '<div class="su"><button class="su-back" id="suBk" type="button">‹ ' + (step ? "Back" : "Sign in") + '</button><h1>Create your YQI account</h1><div class="sub">Takes one minute. The YQI owner then gives you access.</div><div class="su-stp">' + stp + '</div>';
  if(step === 0) h += '<label>I am</label><div class="su-kinds">' + K.map(function(k){ return '<button type="button" class="su-kind' + (v.kind === k[0] ? " su-on" : "") + '" data-k="' + k[0] + '"><svg viewBox="0 0 24 24">' + k[3] + '</svg>' + k[1] + '<small>' + k[2] + '</small></button>'; }).join("") + '</div>' +
    f("suNm", "Full name", "👤", "text", v.name, "e.g. Hamza Khan", ' autocomplete="name"') +
    f("suEm", "Email", "✉", "email", v.email, v.kind === "staff" ? "name@yunustextile.com or Gmail" : "your Gmail address", ' autocomplete="email"') + '<div class="su-hint">Use your @' + CO_DOMAIN + ' email or a Gmail address. We send a link to it to confirm it is yours.</div>' +
    f("suPh", "Mobile (WhatsApp) · optional", "📱", "tel", v.phone, "+92 3xx xxxxxxx", ' autocomplete="tel" inputmode="tel"');
  else if(step === 1){ h += v.kind === "staff" ? '<div class="su-g2"><div>' + f("suEc", "Employee number · optional", "🪪", "text", v.emp, "e.g. YT-10432") + '</div><div><label for="suDp">Department</label><select id="suDp"><option value="">Choose…</option>' + SUDEPTS.map(function(d){ return '<option' + (d === v.dept ? " selected" : "") + '>' + esc(d) + '</option>'; }).join("") + '</select></div></div>' +
      '<div class="su-g2"><div>' + f("suDs", "Designation", "💼", "text", v.desig, "e.g. QA Executive") + '</div><div>' + f("suUt", "Unit / floor · optional", "🏭", "text", v.unit, "e.g. Unit 2 · Floor 1") + '</div></div>'
    : f("suCo", v.kind === "cust" ? "Company / brand" : "Agency name", "🏢", "text", v.co, v.kind === "cust" ? "e.g. Bedsure" : "e.g. QIMA, Intertek") + f("suDs", "Designation · optional", "💼", "text", v.desig, "e.g. QA Manager");
    h += f("suUn", "Username (for chat and @mentions)", "@", "text", v.uname || suUname(v.name), "e.g. hamza_khan", ' autocapitalize="off" autocomplete="off"') + '<div class="su-hint">3–20 letters, numbers or _ only.</div>'; }
  else h += f("suPw", "Password", "🔒", "password", "", "At least 8 characters", ' autocomplete="new-password"') + '<div class="su-pw"><i id="suBar"></i></div><div class="su-rules" id="suRl"><span>✓ 8 or more characters</span><span>✓ A letter</span><span>✓ A number</span><span>✓ A symbol, or 12+ characters</span></div>' +
    f("suPw2", "Confirm password", "🔒", "password", "", "Type it again", ' autocomplete="new-password"') +
    '<div class="su-sum"><b>' + esc(v.name || "") + '</b> · ' + esc(v.email || "") + '<br>' + esc(v.kind === "staff" ? [v.desig, v.dept, v.unit].filter(Boolean).join(" · ") : [v.desig, v.co].filter(Boolean).join(" · ")) + (v.emp ? ' · Emp ' + esc(v.emp) : '') + (v.phone ? ' · ' + esc(v.phone) : '') + '</div>' +
    '<label class="su-agree"><input type="checkbox" id="suAg"' + (v.ag ? " checked" : "") + '><span>I will use YQI and its data only for Yunus Textile work, and I will keep my password private.</span></label>';
  h += '<div class="su-nav">' + (step ? '<button class="g" id="suPv" type="button">Back</button>' : '') + '<button class="su-p" id="suNx" type="button">' + (step === 2 ? "Create account" : "Continue") + '</button></div><div id="yqMsg" class="msg"></div></div>';
  showGate(h); var bx = gate.querySelector(".bx"); if(bx) bx.classList.add("su");
  var grab = function(){ var g = function(id){ var e = $(id); return e ? e.value.trim() : null; }, x;
    if((x = g("suNm")) !== null) v.name = x; if((x = g("suEm")) !== null) v.email = x.toLowerCase(); if((x = g("suPh")) !== null) v.phone = x; if((x = g("suEc")) !== null) v.emp = x.toUpperCase().replace(/\s+/g, ""); if((x = g("suDp")) !== null) v.dept = x; if((x = g("suDs")) !== null) v.desig = x; if((x = g("suUt")) !== null) v.unit = x; if((x = g("suCo")) !== null) v.co = x; if((x = g("suUn")) !== null) v.uname = x.toLowerCase().replace(/^@/, ""); if($("suAg")) v.ag = $("suAg").checked; };
  var badF = function(id, t){ var e = $(id); if(e){ e.classList.add("su-bad"); e.focus(); e.addEventListener("input", function(){ e.classList.remove("su-bad"); msg(""); }, {once: true}); } msg(t, 1); return true; };
  var check = function(){ if(step === 0){ if(v.name.length < 3 || v.name.split(/\s+/).length < 2) return badF("suNm", "Write your full name (first and last)."); if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) return badF("suEm", "This email address is not valid."); if(!allowedEmail(v.email) && v.kind === "staff") return badF("suEm", "Staff accounts use an @" + CO_DOMAIN + " or Gmail address."); if(!allowedEmail(v.email)) return badF("suEm", "Use a Gmail address. Company emails other than @" + CO_DOMAIN + " cannot sign in yet."); if(v.phone && v.phone.replace(/\D/g, "").length < 10) return badF("suPh", "Write the full mobile number with the country code, e.g. +92 300 1234567, or leave it empty."); }
    if(step === 1){ if(v.kind === "staff"){ if(v.emp && !/^[A-Z0-9-]{3,20}$/.test(v.emp)) return badF("suEc", "Employee number: 3–20 letters, numbers or -."); if(!v.dept){ msg("Choose your department.", 1); $("suDp").focus(); return true; } } else if(v.co.length < 2) return badF("suCo", "Write the company name."); if(v.kind === "staff" && v.dept !== "Management" && v.desig.length < 2) return badF("suDs", "Write your designation."); if(!/^[a-z0-9_]{3,20}$/.test(v.uname)) return badF("suUn", "Username: 3–20 letters, numbers or _ only."); }
    if(step === 2){ var p = $("suPw").value; if(suPw(p).n < 3 || p.length < 8) return badF("suPw", "Choose a stronger password: 8+ characters with a letter and a number."); if(p !== $("suPw2").value) return badF("suPw2", "The two passwords are not the same."); if(!v.ag){ msg("Tick the box to agree before creating the account.", 1); return true; } }
    return false; };
  gate.querySelectorAll("[data-k]").forEach(function(b){ b.onclick = function(){ grab(); v.kind = b.dataset.k; v.__s = 0; signupScreen(v); }; });
  if($("suNm")) $("suNm").oninput = function(){ if(!v.__unT) v.uname = suUname(this.value); };
  if($("suUn")) $("suUn").oninput = function(){ v.__unT = 1; };
  if($("suPw")){ var pp = $("suPw"), paintPw = function(){ var s = suPw(pp.value), c = ["#e2ead9", "#c8372d", "#d99a0b", "#7dbb4a", "#2f7a14"][s.n]; $("suBar").style.width = (s.n * 25) + "%"; $("suBar").style.background = c; $("suRl").querySelectorAll("span").forEach(function(e, i){ e.className = s.r[i] ? "su-ok" : ""; }); }; pp.oninput = paintPw; paintPw(); }
  $("suBk").onclick = function(){ grab(); if(step){ v.__s = step - 1; signupScreen(v); } else loginScreen(); };
  if($("suPv")) $("suPv").onclick = function(){ grab(); v.__s = step - 1; signupScreen(v); };
  gate.querySelectorAll(".su input").forEach(function(e){ e.onkeydown = function(ev){ if(ev.key === "Enter") $("suNx").click(); }; });
  $("suNx").onclick = function(){ grab(); if(check()) return; if(step < 2){ v.__s = step + 1; signupScreen(v); return; }
    var bt = this, p = $("suPw").value; bt.disabled = true; msg("Creating your account…"); lsSet("yqi_em", v.email);
    var pend = {email: v.email, kind: v.kind, name: v.name, phone: v.phone, emp: v.emp || "", dept: v.kind === "staff" ? v.dept : (v.kind === "cust" ? "Customer" : "Inspection agency"), desig: v.desig, unit: v.unit || "", co: v.co || "", uname: v.uname, at: Date.now()};
    lsSet("yqi_su", JSON.stringify(pend));
    AUTH.createUserWithEmailAndPassword(v.email, p).then(function(c){ return (c.user.updateProfile ? c.user.updateProfile({displayName: v.name}).catch(function(){}) : Promise.resolve()).then(function(){ return c.user.sendEmailVerification(); }); })
      .catch(function(e){ bt.disabled = false; lsSet("yqi_su", ""); if(e && e.code === "auth/email-already-in-use"){ msg("This email already has an account. Go back and sign in, or use Forgot password.", 1); return; } msg(errTxt(e), 1); }); };
  if(step === 0 && !v.name && $("suNm")) setTimeout(function(){ try{ $("suNm").focus(); }catch(e){} }, 50); }
function suUname(n){ return String(n || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 20); }
// after the email is confirmed: save the profile (chat name, username, department, employee number) and tell the owner
function suApply(u){ var p = null; try{ p = JSON.parse(lsGet("yqi_su") || "null"); }catch(e){} if(!p || String(p.email) !== String(u.email || "").toLowerCase()) return; lsSet("yqi_su", "");
  var me = u.uid, ppl = FS.collection("people").doc(me), un = p.uname, emp = p.emp;
  var claim = !un ? Promise.resolve("") : FS.collection("unames").doc(un).get().then(function(d){ if(d.exists && d.data().uid !== me) return ""; return FS.collection("unames").doc(un).set({uid: me}).then(function(){ return un; }); }).catch(function(){ return ""; });
  claim.then(function(okUn){ var d = {uid: me, email: p.email, name: p.name, dept: p.dept, unit: p.unit || p.co || "", about: p.desig || "", phone: p.phone, kind: p.kind, co: p.co || "", made: Date.now(), at: Date.now()}; if(okUn) d.uname = okUn; return ppl.set(d, {merge: true}); })
    .then(function(){ if(!emp) return; var ref = FS.collection("ecodes").doc(emp); return ref.get().then(function(d){ if(d.exists && d.data().uid !== me){ FS.collection("ecdup").add({code: emp, uid: me, email: p.email, name: p.name, at: Date.now()}).catch(function(){}); return; } return (d.exists ? Promise.resolve() : ref.set({uid: me, email: p.email, at: Date.now()})).then(function(){ return ppl.set({emp: {code: emp, at: Date.now()}}, {merge: true}); }); }); })
    .catch(function(){});
  var tries = 0; (function tell(){ if(window.YQCHAT && YQCHAT.dmSend && YQCHAT.people && Object.keys(YQCHAT.people()).length){ YQCHAT.dmSend(OWNER_EMAIL, "🆕 New YQI account\n" + p.name + " · " + p.email + "\n" + [p.desig, p.dept, p.unit, p.co].filter(Boolean).join(" · ") + (p.emp ? "\nEmployee no. " + p.emp : "") + "\nPhone: " + p.phone + "\nGive access: Settings → People & access").catch(function(){}); return; } if(++tries < 40) setTimeout(tell, 1500); })(); }

function loginScreen(note){
  suCss(); showGate('<div class="lg"><div class="lgh"><div class="lgo">' + LOGO_Q + '</div><h1>Welcome to YQI</h1><div class="sub">Yunus Quality Intelligence · sign in with your company or Gmail email</div></div>' +
    '<label>Email</label><div class="fld"><i>✉</i><input id="yqE" type="email" autocomplete="username" placeholder="name@yunustextile.com or Gmail" value="' + esc(lsGet("yqi_em") || "") + '"></div><label>Password</label><div class="fld"><i>🔒</i><input id="yqP" type="password" autocomplete="current-password" placeholder="Your password"><button type="button" class="eye" id="yqEye">Show</button></div>' +
    '<div class="row"><button id="yqIn">Sign in</button><div class="r2"><span></span><button class="g" id="yqFg">Forgot password?</button></div></div>' + (window.YQNATIVE ? '' : '<button class="g" id="yqGg" type="button" style="width:100%;margin-top:10px;display:flex;align-items:center;justify-content:center;gap:8px;background:#fff;color:#1f1f1f;border:1px solid #dadce0"><svg viewBox="0 0 48 48" width="18" height="18"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.7 13.2l7.8 6C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.8c-.5-1.5-.8-3.1-.8-4.8s.3-3.3.8-4.8l-7.8-6C1 16.5 0 20.1 0 24s1 7.5 2.7 10.8l7.8-6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.8 6C6.6 42.6 14.6 48 24 48z"/></svg>Sign in with Google</button>') + '<div class="su-new">New to YQI?</div><button class="g" id="yqUp" type="button">Create an account</button>' + (window.YQNATIVE ? '' : '<button class="g" id="yqQrIn" style="width:100%;margin-top:10px;display:flex;align-items:center;justify-content:center;gap:8px"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/></svg>Log in with your phone (scan QR)</button>') + '<div id="yqMsg" class="msg"></div></div>');
  if($("yqQrIn")) $("yqQrIn").onclick = qrLoginView;
  try{ for(var fi = 0; fi < 9; fi++){ var fl = document.createElement("img"); fl.className = "fl"; fl.src = LEAF; fl.alt = ""; fl.style.left = (5 + fi * 11 + (fi % 3) * 2) + "%"; fl.style.width = (14 + (fi * 7) % 14) + "px"; fl.style.animationDuration = (9 + (fi * 5) % 8) + "s"; fl.style.animationDelay = (-(fi * 1.7)) + "s"; gate.appendChild(fl); } }catch(e){}
  $("yqEye").onclick = function(){ var p = $("yqP"), sh = p.type === "password"; p.type = sh ? "text" : "password"; this.textContent = sh ? "Hide" : "Show"; };
  if(note) msg(note.t, note.bad);
  var E = function(){ return $("yqE").value.trim().toLowerCase(); }, Pw = function(){ return $("yqP").value; };
  $("yqP").onkeydown = function(e){ if(e.key === "Enter") $("yqIn").click(); };
  var bad = function(){ if(allowedEmail(E())) return false; msg("Only @" + CO_DOMAIN + " or Gmail emails can use YQI.", 1); return true; };
  $("yqIn").onclick = function(){ if(bad()) return; lsSet("yqi_em", E()); msg("Signing in…"); AUTH.signInWithEmailAndPassword(E(), Pw()).catch(function(e){ msg(errTxt(e), 1); }); };
  $("yqUp").onclick = function(){ signupScreen({kind: "staff", email: E()}); };
  // Google sign-in (popup; falls back to redirect when the browser blocks popups). Same email rule as password login.
  if($("yqGg")) $("yqGg").onclick = function(){ var pv = new firebase.auth.GoogleAuthProvider(); pv.setCustomParameters({prompt: "select_account"}); msg("Opening Google…");
    var chk = function(c){ var em = String(c && c.user && c.user.email || "").toLowerCase(); if(em && !allowedEmail(em)){ AUTH.signOut(); msg("Only @" + CO_DOMAIN + " or Gmail accounts can use YQI.", 1); return; } if(em) lsSet("yqi_em", em); };
    AUTH.signInWithPopup(pv).then(chk).catch(function(e){ var c = e && e.code || ""; if(/popup-blocked|operation-not-supported|web-storage/.test(c)) return AUTH.signInWithRedirect(pv); if(/popup-closed|cancelled-popup/.test(c)){ msg(""); return; } if(/operation-not-allowed/.test(c)){ msg("Google sign-in is not switched on yet. Use email and password for now.", 1); return; } if(/unauthorized-domain/.test(c)){ msg("Google sign-in is not allowed on this web address yet. Use email and password.", 1); return; } if(/account-exists-with-different-credential/.test(c)){ msg("This email already signs in with a password. Use email and password.", 1); return; } msg(errTxt(e), 1); }); };
  $("yqFg").onclick = function(){ if(!E()){ msg("Type your email first.", 1); return; } AUTH.sendPasswordResetEmail(E()).then(function(){ msg("Password reset link sent to " + E() + "."); }).catch(function(e){ msg(errTxt(e), 1); }); };
}
function verifyScreen(u){
  suCss(); var nm = ""; try{ var sp = JSON.parse(lsGet("yqi_su") || "null"); if(sp && sp.email === String(u.email).toLowerCase()) nm = sp.name.split(" ")[0]; }catch(e){}
  showGate('<div class="su-vfy"><div class="lgh" style="display:flex;flex-direction:column;align-items:center;text-align:center"><div class="lgo">' + LOGO_Q + '</div><h1>' + (nm ? "Almost done, " + esc(nm) : "Check your email") + '</h1><div class="sub">We sent a link to <b>' + esc(u.email) + '</b>. Open it to confirm this email is yours. Check Spam too.</div></div>' +
    '<div class="su-tl"><div class="su-dn"><b>✓</b><span>Account created<small>' + esc(u.email) + '</small></span></div><div class="su-on"><b>2</b><span>Confirm your email<small>Open the link, then press the button below</small></span></div><div><b>3</b><span>Get access<small>The YQI owner sets what you can see. You can chat meanwhile.</small></span></div></div>' +
    '<div class="row" style="flex-direction:column;gap:0"><button id="yqV" style="width:100%;padding:13px;border-radius:12px;font-size:15px;background:linear-gradient(135deg,#4c8a2a,#2F5A1A)">I have confirmed my email</button><div style="display:flex;justify-content:space-between"><button class="g" id="yqR" style="background:none;text-decoration:underline">Send link again</button><button class="g" id="yqO" style="background:none;text-decoration:underline">Sign out</button></div></div><div id="yqMsg" class="msg"></div></div>');
  $("yqV").onclick = function(){ u.reload().then(function(){ if(AUTH.currentUser.emailVerified){ return AUTH.currentUser.getIdToken(true).then(function(){ afterLogin(AUTH.currentUser); }); } msg("Not confirmed yet. Open the link in the email first.", 1); }); };
  $("yqR").onclick = function(){ u.sendEmailVerification().then(function(){ msg("Link sent again."); }).catch(function(e){ msg(errTxt(e), 1); }); };
  $("yqO").onclick = function(){ AUTH.signOut(); };
}

// ---------- workspaces ----------
var EDITORS = [], ISED = false;
var LOCKS = [];
// Access levels: guest = chat only · qc = orders, specs, approvals · qa = whole app (view) · auth = can change data
var LEVELS = {m: {}, mg: [], cu: {}, rj: {}, cw: {}, du: {}, rl: {}, hx: {}}, LV = "", FLAGS = {};
function lvOf(e){ e = String(e || "").toLowerCase(); if(!e) return "guest"; if(e === OWNER_EMAIL) return "auth"; if(EDITORS.indexOf(e) >= 0) return "auth"; var v = LEVELS.m[e]; if(v) return v; if(LOCKS.indexOf(e) >= 0) return "qa"; if(isCoEmail(e)) return "qc"; return "guest"; }
window.yqLvOf = function(e){ return lvOf(e); };
// role titles on top of the access level (same rights as QA: whole app, no changes)
var ROLEN = {am: "Assistant Manager", dm: "Deputy Manager", mgr: "Manager", srm: "Sr Manager", dgm: "DGM", gm: "GM", sgm: "SGM", head: "Head"};
var RANK = {am: 1, dm: 2, mgr: 3, head: 3, srm: 4, dgm: 5, gm: 6, sgm: 7}, DESIG = ["guest", "qc", "qa", "am", "dm", "mgr", "srm", "dgm", "gm", "sgm", "auth"];
var MGD = ["am", "dm", "mgr", "head", "srm", "dgm", "gm", "sgm"], AK = [["mgmt", "Management"], ["view", "View only"], ["insp", "Inspections only"], ["bc", "Barcode scanning only"], ["qa", "QA (phone app, web own reports)"], ["qc", "QC (phone app only)"], ["guest", "Guest, chat only"]];
function rankOf(e){ e = String(e || EMAIL).toLowerCase(); if(e === OWNER_EMAIL || lvOf(e) === "auth") return 9; return RANK[roleOf(e)] || 0; }
function isMgrUp(e){ return rankOf(e) >= 3; }
function roleOf(e){ e = String(e || "").toLowerCase(); return (LEVELS.rl || {})[e] || ""; }
function lvName(e){ e = String(e || EMAIL).toLowerCase(); if(e === OWNER_EMAIL) return "Owner · full access"; var r = roleOf(e), l = lvOf(e); return (r ? (ROLEN[r] || LVN[r] || r) : LVN[l] || l) + (l === "auth" ? " · can change data" : l === "qa" ? " · view only" : ""); }
// modules the owner switched off for one person (People & access → Custom)
var MODS = [["qi", "Inspections"], ["is", "Inspection Summary"], ["ca", "CAPA tracker"], ["rp", "Repacking"], ["dash", "Dashboard"], ["ws", "Orders & specs"], ["dx", "Data & export"], ["ol", "One-liner"], ["up", "Add data"], ["scan", "Scan"], ["ppl", "People list"]];
// standard QA (QA, no designation): on the web only Inspections, view only, own inspections and reports (22 Dec 2026). The owner can open more in People → What this person can open
function yqStdQa(e){ e = String(e || EMAIL).toLowerCase(); return !!e && e !== OWNER_EMAIL && !(LEVELS.cu || {})[e] && lvOf(e) === "qa" && !roleOf(e); }
function hxOf(e){ e = String(e || EMAIL).toLowerCase(); var hx = LEVELS.hx || {}; if(Object.prototype.hasOwnProperty.call(hx, e)) return hx[e] || []; return yqStdQa(e) ? MODS.map(function(m){ return m[0]; }).filter(function(x){ return x !== "qi"; }) : []; }
function modOff(k, e){ e = String(e || EMAIL).toLowerCase(); if(e === OWNER_EMAIL) return false; return hxOf(e).indexOf(k) >= 0; }
function modMsg(n){ yqAsk("The owner has not given you access to " + n + ". Ask in People & access.", {title: "No access", alert: 1}); }
function hasDuty(d, e){ e = e || EMAIL; return ((LEVELS.du || {})[e] || []).indexOf(d) >= 0; }
function canBook(){ return OWNER || ISED || hasDuty("somos") || hasDuty("lead"); }
function isLead(){ return OWNER || ISED || hasDuty("lead"); }
function lockOk(){ return OWNER || ISED || LV === "qa" || LV === "auth"; }
function lockMsg(what){ yqAsk("Only the owner, editors and people the owner allows can open this. Ask Hamza Khan for access.", {title: "🔒 " + what + " is locked", alert: 1}); }
/* 24 Dec 2026: when the server's daily read limit is used up, the access list cannot be read and everyone looked like "no access".
   The last access list this device read is kept, and without it the person's work in QA inspection (same access, kept by the server) is used.
   While the list could not be read nothing in People can be saved (a save would write the whole list from an empty copy). */
function lvKeep(){ if(window.YQVAON) return null; try{ var full = EMAIL === OWNER_EMAIL || EDITORS.indexOf(EMAIL) >= 0, L = LEVELS, mine = function(o){ var r = {}; if(o && o[EMAIL] != null) r[EMAIL] = o[EMAIL]; return r; };
  // the owner and editors keep the whole list (People needs it); everyone else keeps only their own line
  if(!full) L = {m: mine(L.m), mg: (L.mg || []).indexOf(EMAIL) >= 0 ? [EMAIL] : [], cu: mine(L.cu), rj: {}, cw: mine(L.cw), du: mine(L.du), rl: mine(L.rl), hx: mine(L.hx)};
  localStorage.setItem("yqi_lvc", JSON.stringify({e: EMAIL, L: L, ed: full ? EDITORS : EDITORS.filter(function(x){ return x === EMAIL; }), lk: full ? LOCKS : LOCKS.filter(function(x){ return x === EMAIL; }), at: Date.now()})); }catch(e){} return null; }
function lvFallback(){ var c = null; try{ c = JSON.parse(localStorage.getItem("yqi_lvc") || "null"); }catch(e){}
  if(c && c.e === EMAIL && c.L && c.L.m){ LEVELS = c.L; EDITORS = c.ed || []; LOCKS = c.lk || []; return null; }
  if(EMAIL === OWNER_EMAIL || typeof yqTok !== "function" || window.YQVAON) return null;
  var mob = typeof qaPhone === "function" ? qaPhone() : false;
  return yqTok().then(function(t){ return fetch("/qa/api/sso", {method: "POST", headers: {authorization: "Bearer " + t, "content-type": "application/json"}, body: JSON.stringify({mob: mob})}); })
    .then(function(r){ return r.ok ? r.json() : null; }).then(function(j){ if(!j || !j.me) return;
      var r = j.me.role, m = Object.assign({}, LEVELS.m), rl = Object.assign({}, LEVELS.rl || {});
      if(r === "planner" || r === "admin"){ m[EMAIL] = "auth"; if(EDITORS.indexOf(EMAIL) < 0) EDITORS = EDITORS.concat([EMAIL]); }
      else if(r === "inspector") m[EMAIL] = "qa";
      else if(r === "barcode"){ m[EMAIL] = "qa"; rl[EMAIL] = "bc"; }
      else if(r === "yqview"){ m[EMAIL] = "qa"; rl[EMAIL] = "view"; }
      else return;
      LEVELS = Object.assign({}, LEVELS, {m: m, rl: rl});
      try{ localStorage.setItem("yqa_tok", JSON.stringify({e: EMAIL, t: j.token, mob: !!j.mob, pm: mob, uid: j.me.id})); }catch(e){} })
    .catch(function(){}); }
function loadEditors(){ var M = FS.collection("meta");
  return Promise.all([M.doc("locks").get().then(function(d){ LOCKS = ((d.exists && d.data().emails) || []).map(function(x){ return String(x).toLowerCase(); }); }).catch(function(){}),
    M.doc("editors").get().then(function(d){ EDITORS = ((d.exists && d.data().emails) || []).map(function(x){ return String(x).toLowerCase(); }); }).catch(function(){ EDITORS = []; }),
    M.doc("levels").get().then(function(d){ var x = d.exists ? d.data() : {}; LEVELS = {m: x.m || {}, mg: x.mg || [], cu: x.cu || {}, rj: x.rj || {}, cw: x.cw || {}, du: x.du || {}, rl: x.rl || {}, hx: x.hx || {}}; window.YQLVFAIL = 0; window.YQLVRO = d.metadata && d.metadata.fromCache ? 1 : 0; }).catch(function(){ window.YQLVFAIL = 1; window.YQLVRO = 1; }),
    M.doc("flags").get().then(function(d){ FLAGS = d.exists ? d.data() : {}; }).catch(function(){})])
  .then(function(){ return window.YQLVFAIL ? lvFallback() : lvKeep(); })
  .then(function(){ OWNER = EMAIL === OWNER_EMAIL; ISED = OWNER || EDITORS.indexOf(EMAIL) >= 0; LV = lvOf(EMAIL); window.YQLV = LV; try{ window.__RO = !ISED; }catch(e){} try{ if(window.YQCHAT && YQCHAT.refresh) YQCHAT.refresh(); }catch(e){} try{ frAccess(); }catch(e){} homeSoon(); }); }
function listMyWs(){
  OWNER = EMAIL === OWNER_EMAIL;
  return loadEditors().then(function(){ return listWs2(OWNER ? "owner" : ISED ? "editor" : "viewer"); });
}
function listWs2(role){
  return FS.collection("ws").get().then(function(q){ return {list: q.docs.map(function(d){ var x = d.data(); return {id: d.id, name: x.name || d.id, role: role}; })}; }).catch(function(){
    return FS.collection("users").doc(EMAIL).get().then(function(u){
      var ids = u.exists && u.data().ws || [];
      return Promise.all(ids.map(function(id){ return FS.collection("ws").doc(id).get().then(function(d){ if(!d.exists) return null; var x = d.data(); return {id: id, name: x.name || id, role: role}; }).catch(function(){ return null; }); })).then(function(a){ return {list: a.filter(Boolean)}; });
    }).catch(function(){ return {list: []}; });
  });
}
function afterLogin(u){
  EMAIL = String(u.email || "").toLowerCase();
  // 25 Dec 2026: the owner looking at YQI as one team (Settings > View as a team): the screens follow that person's access, nothing is saved
  var va = yqVa(); if(va){ if(EMAIL !== OWNER_EMAIL){ yqVaClear(); va = null; } else { window.YQVAON = 1; yqVaUi(); if(va.fl) return yqVaFloor(); EMAIL = va.e; } }
  OWNER = EMAIL === OWNER_EMAIL; if(OWNER) yqVaAfter();
  if(!allowedEmail(EMAIL) && !u.__cuOk){ lsSet("yqi_lc", ""); var go = function(){ loginScreen({t: "Only @" + CO_DOMAIN + " or Gmail emails can use YQI. " + EMAIL + " is not allowed.", bad: 1}); };
    FS.collection("meta").doc("levels").get().then(function(d){ if(d.exists && (d.data().cu || {})[EMAIL]){ u.__cuOk = 1; afterLogin(u); } else throw 0; }).catch(function(){ AUTH.signOut().then(go, go); }); return; }
  showGate('<h1>Loading…</h1><div class="sub">' + esc(EMAIL) + '</div><div id="yqMsg" class="msg"></div>'); try{ suApply(u); }catch(e){}
  try{ if(window.YQCHAT) window.YQCHAT.start({fs: FS, auth: AUTH, user: u, email: va ? OWNER_EMAIL : EMAIL}); }catch(e){}
  setTimeout(webPush, 7000); window.yqWebPush = webPush;
  try{ var rpid = (location.search.match(/[?&]rp=([A-Za-z0-9]{10,40})/) || [])[1]; if(rpid){ history.replaceState(null, "", location.pathname); setTimeout(function(){ if(LV !== "guest") rpOpenId(rpid); }, 2500); } }catch(e){}
  try{ var qsid = (location.search.match(/[?&]qrlink=([A-Za-z0-9]{24,64})/) || [])[1]; if(qsid){ history.replaceState(null, "", location.pathname); setTimeout(function(){ qrApprove(qsid); }, 1500); } }catch(e){}
  try{ setTimeout(function(){ try{ if(window.YQJOINCLAIM) YQJOINCLAIM(); if(EMAIL === OWNER_EMAIL && typeof yqJoinGrant === "function"){ yqJoinGrant(); setInterval(yqJoinGrant, 18e4); } }catch(e){} }, 9000); }catch(e){}
  if(window.YQAPKGO && window.YQAPKGO(u)) return;
  try{ if(window.yqApkBootOff) yqApkBootOff(); }catch(e){}
  var lc = null; try{ lc = JSON.parse(lsGet("yqi_lc") || "null"); }catch(e){}
  // the access list is read once (the cached path and the fresh list both wait on the same read)
  var ed = loadEditors(), fresh = ed.then(function(){ OWNER = EMAIL === OWNER_EMAIL; return listWs2(OWNER ? "owner" : ISED ? "editor" : "viewer"); }).then(function(r){ if(!r.first && (LV === "qa" || LV === "auth") && !window.YQVAON) lsSet("yqi_lc", JSON.stringify({v: 2, lv: LV, email: EMAIL, owner: OWNER, list: r.list, at: Date.now()})); return r; });
  var lp = (lc && lc.v === 2 && (lc.lv === "qa" || lc.lv === "auth") && lc.email === EMAIL && lc.list && lc.list.length && Date.now() - lc.at < 6 * 3600e3) ? ed.then(function(){ OWNER = EMAIL === OWNER_EMAIL; var rl = OWNER ? "owner" : ISED ? "editor" : "viewer"; return {list: lc.list.map(function(w){ return Object.assign({}, w, {role: rl}); }), cached: 1}; }) : fresh;
  lp.then(function(r){
    if(r.first) return firstSetup();
    if(!OWNER && LV === "guest") return guestScreen(u);
    if(!OWNER && typeof yqJoinWait === "function" && yqJoinWait()) return guestScreen(u);
    if(!OWNER && typeof yqPhoneOnly === "function" && yqPhoneOnly()) return yqPhoneScreen(u);
    if(!OWNER && LV === "qc") return qcHome(r.list, u);
    try{ document.body.classList.add("yqfu"); if(!$("yqFuCss")){ var fu = document.createElement("style"); fu.id = "yqFuCss"; fu.textContent = "body.yqfu #ycFab{display:none!important}"; document.head.appendChild(fu); } }catch(e){}
    setTimeout(repackRemind, 6000);
    var list = r.list, want = lsGet(LSK), pick = list.filter(function(w){ return w.id === want; })[0];
    // 24 Dec 2026: the customer list could not be read (Firebase's daily read limit): a person with access still opens YQI
    if(!list.length && !OWNER && LV !== "guest") list = (lc && lc.email === EMAIL && lc.list && lc.list.length) ? lc.list : [{id: "_all", name: "All customers", role: ISED ? "editor" : "viewer"}];
    if(!list.length){
      if(OWNER) return adminScreen();
      return showGate('<h1>No access yet</h1><div class="sub">Your account <b>' + esc(EMAIL) + '</b> is ready, but it is not added yet. Ask the YQI owner (' + esc(OWNER_EMAIL) + ') to add this email. You will then see all customers (view only).</div><div class="row"><button id="yqRe">Check again</button><button class="g" id="yqO">Sign out</button></div>'), $("yqRe").onclick = function(){ afterLogin(u); }, $("yqO").onclick = function(){ AUTH.signOut(); };
    }
    CLIST = list.filter(function(w){ return w.id !== "_all"; });
    var allW = list.filter(function(w){ return w.id === "_all"; })[0];
    if(!allW) allW = {id: "_all", name: "All customers", role: OWNER ? "owner" : "viewer"};
    HASALL = !!allW;
    if(allW){ var cur = ssGet("yqi_cur"), cp = list.filter(function(w){ return w.id === cur && w.id !== "_all"; })[0]; return openWs(cp || {id: "_all", name: "All customers", role: allW.role}); }
    if(pick) return openWs(pick);
    if(list.length === 1 && !OWNER) return openWs(list[0]);
    chooseWs(list);
  }).catch(function(e){ showGate('<h1>Could not load</h1><div class="sub">' + esc(errTxt(e)) + '</div><div class="row"><button id="yqRe">Try again</button><button class="g" id="yqO">Sign out</button></div>'); $("yqRe").onclick = function(){ afterLogin(u); }; $("yqO").onclick = function(){ AUTH.signOut(); }; });
}
function lvWatch(){ var was = LV; try{ FS.collection("meta").doc("levels").onSnapshot(function(d){ var x = d.exists ? d.data() : {}; if(!(d.metadata && d.metadata.fromCache)){ window.YQLVFAIL = 0; window.YQLVRO = 0; } LEVELS = {m: x.m || {}, mg: x.mg || [], cu: x.cu || {}, rj: x.rj || {}, cw: x.cw || {}, du: x.du || {}, rl: x.rl || {}, hx: x.hx || {}}; if(lvOf(EMAIL) !== was){ lsSet("yqi_lc", ""); location.reload(); return; } try{ frAccess(); }catch(e){} }, function(){}); }catch(e){} }
function guestScreen(u){ try{ if(window.yqApkBootOff) yqApkBootOff(); }catch(e){} try{ if(HOMEON) showHome(false); }catch(e){} lvWatch();
  FS.collection("people").doc(u.uid).get().then(function(d){ return d.exists ? d.data() : null; }).catch(function(){ return null; }).then(function(me){
    var e = (me && me.emp) || {}, rj = LEVELS.rj && LEVELS.rj[EMAIL] && LEVELS.rj[EMAIL] >= (e.at || 0);
    var st = (e.code || e.f) && !rj ? '<div class="sub" style="background:#fff6dc;color:#7a5600;border-radius:10px;padding:10px 12px">Your employee card is sent. Waiting for approval — this page opens by itself when it is approved.</div>' : rj ? '<div class="sub" style="background:#fde8e8;color:#9b1c1c;border-radius:10px;padding:10px 12px">Your employee card was not approved. Check your card photo and send it again.</div>' : '';
    var cu = LEVELS.cu && LEVELS.cu[EMAIL];
    if(cu) showGate('<h1>Welcome to YQI</h1><div class="sub"><b>' + esc(EMAIL) + '</b><br><b>' + esc(cu) + '</b> · Yunus Textile</div><button class="ws" id="yqBr" style="text-align:left">' + (logoUrl(cu) ? '<img src="' + esc(logoUrl(cu)) + '" alt="" style="width:22px;height:22px;border-radius:6px;vertical-align:-5px;margin-right:8px;object-fit:contain;background:#fff">' : '') + '<b>' + esc(cu) + ' · external inspections</b> <small style="color:#6b7a60">· results, pass %, defects</small></button>' + ((LEVELS.cw || {})[EMAIL] ? '<button class="ws" id="yqBo" style="text-align:left"><b>' + esc(cu) + ' · orders, specs, shipping plans</b> <small style="color:#6b7a60">· view only</small></button>' : '') + '<div class="row"><button id="yqGc">Open chat</button><button class="g" id="yqGe">My profile</button></div><div class="row"><button class="g" id="yqO">Sign out</button></div>');
    else showGate('<h1>Welcome to YQI</h1><div class="sub"><b>' + esc(EMAIL) + '</b><br>This is a <b>Guest</b> account: chat, calls and meetings.</div><div class="sub">Work at Yunus Textile? Add your employee card in your profile. After approval you get company data.</div>' + st +
      '<div class="row"><button class="g" id="yqGc">Open chat</button><button class="g" id="yqGe">' + (e.code || e.f ? "My employee card" : "Add employee card") + '</button></div><div class="row"><button class="g" id="yqO">Sign out</button></div>');
    gate.classList.add("lowz"); if($("yqBr")) $("yqBr").onclick = function(){ custResults(cu); }; if($("yqBo")) $("yqBo").onclick = function(){ CUSTMODE = true; openWs({id: LEVELS.cw[EMAIL], name: cu, role: "viewer"}); }; $("yqGc").onclick = function(){ if(window.YQCHAT) YQCHAT.openChat(); }; $("yqGe").onclick = function(){ if(window.YQCHAT) YQCHAT.openProfile(); }; $("yqO").onclick = function(){ AUTH.signOut(); };
  }); }
function qcHome(list, u){ try{ if(HOMEON) showHome(false); }catch(e){} lvWatch();
  var cs = (list || []).filter(function(w){ return w.id !== "_all"; }).sort(function(a, b){ return String(a.name).localeCompare(String(b.name)); });
  showGate('<h1>YQI · QC</h1><div class="sub">' + esc(EMAIL) + '<br><b>QC</b> · orders, specs and approvals</div>' + (cs.length ? cs.map(function(w, i){ return '<button class="ws" data-i="' + i + '">' + (logoUrl(w.name) ? '<img src="' + esc(logoUrl(w.name)) + '" alt="" style="width:22px;height:22px;border-radius:6px;vertical-align:-5px;margin-right:8px;object-fit:contain;background:#fff">' : '') + '<b>' + esc(w.name) + '</b> <small style="color:#6b7a60">· orders, specs, approvals</small></button>'; }).join("") : '<div class="sub">No customers yet.</div>') +
    '<div class="row"><button id="yqQi2">Inspections</button><button class="g" id="yqGc">Chat</button><button class="g" id="yqPp">Yunus Textile people</button><button class="g" id="yqO">Sign out</button></div>');
  gate.classList.add("lowz");
  gate.querySelectorAll(".ws").forEach(function(b){ b.onclick = function(){ var w = cs[+b.dataset.i]; openWs({id: w.id, name: w.name, role: "viewer"}); }; });
  $("yqGc").onclick = function(){ if(window.YQCHAT) YQCHAT.openChat(); }; $("yqPp").onclick = function(){ if(window.YQCHAT) YQCHAT.openStaff(); }; $("yqQi2").onclick = function(){ qiView(); }; $("yqO").onclick = function(){ AUTH.signOut(); }; }
function qcApp(){ if(OWNER || !(LV === "qc" || CUSTMODE)) return; document.body.classList.add("yqqc"); if(CUSTMODE) document.body.classList.add("yqcu");
  try{ if(!YQBACK.has("ws")) YQBACK.onGesture(function(){ ssSet("yqi_cur", ""); lsSet(LSK, ""); location.reload(); }, "ws"); }catch(e){}
  if(!$("yqQcCss")){ var st = document.createElement("style"); st.id = "yqQcCss"; st.textContent = 'body.yqqc .nav [data-t="home"],body.yqqc .nav [data-t="report"],body.yqqc [data-v=insp]{display:none!important}body.yqcu label.btn.full{display:none!important}body.yqcu .nav [data-t=activity]{display:none!important}'; document.head.appendChild(st); }
  var n = 0, t = setInterval(function(){ n++; if(n > 60) return clearInterval(t); var b = document.querySelector('[data-v="bed"]');
    if(b && document.body.classList.contains("onland")){ b.click(); return; }
    var o = document.querySelector('.nav [data-a="tab"][data-t="orders"]'), h = document.querySelector('.nav [data-a="tab"][data-t="home"].on, .nav [data-a="tab"][data-t="report"].on');
    if(o && h){ o.click(); } if(o && !h && !document.body.classList.contains("onland")) clearInterval(t); }, 250); }
function chooseWs(list){
  showGate('<h1>Choose customer</h1><div class="sub">' + esc(EMAIL) + '</div>' + list.map(function(w, i){ return '<button class="ws" data-i="' + i + '"><b>' + esc(w.name) + '</b> <small style="color:#6b7a60">· ' + esc(w.role) + '</small></button>'; }).join("") +
    '<div class="row">' + (OWNER ? '<button class="g" id="yqAd">Admin: customers &amp; people</button>' : '') + '<button class="g" id="yqO">Sign out</button></div>');
  gate.querySelectorAll(".ws").forEach(function(b){ b.onclick = function(){ openWs(list[+b.dataset.i]); }; });
  if($("yqAd")) $("yqAd").onclick = adminScreen; $("yqO").onclick = function(){ AUTH.signOut(); };
}
function firstSetup(){
  showGate('<h1>First-time setup</h1><div class="sub">No owner is set yet. If you are the person who manages YQI for the company, make <b>' + esc(EMAIL) + '</b> the owner. The owner creates customers (Bedsure, Walmart…) and adds people.</div><div class="row"><button id="yqOw">Make me the owner</button><button class="g" id="yqO">Sign out</button></div><div id="yqMsg" class="msg"></div>');
  $("yqOw").onclick = function(){ FS.collection("meta").doc("owners").set({emails: [EMAIL]}).then(function(){ OWNER = true; adminScreen(); }).catch(function(e){ msg(errTxt(e), 1); }); };
  $("yqO").onclick = function(){ AUTH.signOut(); };
}

//@yqi-piece 0006
// ---------- the claude.* replacement the app talks to ----------
var CUSTMODE = false, CUSTOK = ["seed", "cfg", "orders", "items", "specdata", "ext", "shadeov", "shdyn", "slotcfg"];
function emptyCol(){ var no = function(){ return Promise.reject(Object.assign(new Error("Not shared with customers."), {code: "permission-denied"})); }, none = function(i){ return {id: i, exists: false, data: function(){ return undefined; }, metadata: {fromCache: false}}; };
  var d = function(i){ i = i || "x"; return {id: i, get: function(){ return Promise.resolve(none(i)); }, onSnapshot: function(cb){ setTimeout(function(){ cb(none(i)); }, 0); return function(){}; }, set: no, update: no, "delete": no}; };
  return {doc: d, add: no, get: function(){ return Promise.resolve({docs: [], metadata: {fromCache: false}}); }, onSnapshot: function(cb){ setTimeout(function(){ cb({docs: [], metadata: {fromCache: false}, docChanges: function(){ return []; }}); }, 0); return function(){}; }}; }
var ISQSX = null, PACKED = {};
function makeDb(){
  var root = FS.collection("ws").doc(WS);
  function col(c){ c = String(c); if(CUSTMODE && CUSTOK.indexOf(c) < 0) return emptyCol(); return (/^is_/.test(c) && ISROOT ? ISROOT : root).collection(c); }
  function ds(s){ return {id: s.id, exists: s.exists, data: function(){ var d = s.data(); return d ? dec(d) : d; }, metadata: s.metadata || {fromCache: false}}; }
  function qs(q){ var docs = q.docs.map(ds); return {docs: docs, empty: !docs.length, size: docs.length, metadata: q.metadata || {fromCache: false}, forEach: function(f){ docs.forEach(f); }}; }
  // big history is kept as a few "pack" documents (one read each); here they are opened back into single records
  // new packs (__ids) keep each record's own id and store it as saved (decoded on read); a later single
  // document with the same id is an edit and is laid over the packed copy
  function qsx(q){ var real = [], pk = [], dead = {}, have = {};
    q.docs.forEach(function(s){ var d = s.data() || {}; if(Array.isArray(d.__pack)) pk.push([s.id, d.__pack, d.__ids]); else if(d.__del) dead[s.id] = 1; else { real.push(ds(s)); have[s.id] = real.length - 1; } });
    var inpk = {}; pk.sort(function(a, b){ return a[0] < b[0] ? -1 : 1; });
    pk.forEach(function(p){ p[1].forEach(function(x, i){ var id = p[2] ? p[2][i] : p[0] + "_" + i, v = p[2] ? dec(x) : x; if(p[2]) PACKED[id] = 1; if(dead[id]) return;
      if(inpk[id] != null && have[id] == null){ real[inpk[id]] = fakeDoc(id, Object.assign({}, real[inpk[id]].data(), v)); return; }
      if(have[id] != null){ var sd = real[have[id]].data(); real[have[id]] = fakeDoc(id, Object.assign({}, v, sd)); return; }
      inpk[id] = real.length; real.push(fakeDoc(id, v)); }); });
    return {docs: real, empty: !real.length, size: real.length, metadata: q.metadata || {fromCache: false}, forEach: function(f){ real.forEach(f); }}; }
  ISQSX = qsx;
  function isPk(r){ return /^pk[A-Z]\d+_\d+$/.test(r.id); }
  function viewOnly(){ return Promise.reject(Object.assign(new Error("View only — ask the owner for edit access."), {code: "permission-denied"})); }
  function doc(r){
    return {id: r.id,
      set: function(d){ window.__yqMine = Date.now(); return ROLE === "viewer" ? viewOnly() : r.set(enc(d)); },
      update: function(d){ window.__yqMine = Date.now(); if(ROLE === "viewer") return viewOnly(); var e = enc(d); return r.set(e, {mergeFields: Object.keys(e).map(function(k){ return new firebase.firestore.FieldPath(k); })}); },
      "delete": function(){ window.__yqMine = Date.now(); return ROLE === "viewer" ? viewOnly() : (isPk(r) || PACKED[r.id]) ? r.set({__del: 1}) : r.delete(); },
      get: function(){ return r.get().then(ds); },
      onSnapshot: function(cb, er){ return r.onSnapshot(function(s){ cb(ds(s)); }, er || function(){}); }};
  }
  return {
    collection: function(c){ var cr = col(c); return {id: String(c), doc: function(i){ return doc(i ? cr.doc(String(i)) : cr.doc()); },
      add: function(d){ window.__yqMine = Date.now(); if(ROLE === "viewer") return viewOnly(); return cr.add(enc(d)).then(function(r){ return doc(r); }); },
      get: function(){ return cr.get().then(/^is_/.test(String(c)) ? qsx : qs); },
      onSnapshot: function(cb, er){ var L = {c: String(c), cb: cb, q: null};
        if(/^is_/.test(L.c)){ ISL.push(L); return hubSub(L.c, cr, function(q){ L.q = qsx(q); noteCust(L.c, L.q); cb(isFilter(L.c, L.q)); homeSoon(q); }, er); }
        return cr.onSnapshot(function(q){ L.q = qs(q); cb(L.q); }, er || function(){}); }}; },
    doc: function(p){ var a = String(p).split("/"); return doc(col(a[0]).doc(a[1])); }
  };
}
// one live connection per Inspection Summary collection, shared by the front page and the app (each document is read once)
var HUB = {};
function hubSub(c, ref, fn, er){
  var H = HUB[c] = HUB[c] || {fns: [], last: null, un: null};
  H.fns.push(fn);
  if(H.last) setTimeout(function(){ if(H.fns.indexOf(fn) >= 0) fn(H.last); }, 0);
  if(!H.un) H.un = ref.onSnapshot(function(q){ H.last = q; H.fns.slice().forEach(function(f){ try{ f(q); }catch(e){} }); }, er || function(){});
  return function(){ var i = H.fns.indexOf(fn); if(i >= 0) H.fns.splice(i, 1); };
}
// ---------- Firebase reads: join many small Inspection Summary records into a few "pack" documents ----------
// Each app open re-reads every document of these lists; 848 single records = 848 reads, 1 pack = 1 read.
// Owner only, once a day, when a list has 150+ single records. Packs are written first, singles deleted after,
// so a stop half way only leaves a copy that the reader already merges by id.
var PACK_MAX = 700000;
// ---------- customer names: the same buyer is written in different ways in different files ----------
var CALIAS = {targetstores: "Target", ikeatradinghongkongltd: "IKEA", ikea: "IKEA", carrefourimportsas: "Carrefour", bedsheinternationalco: "Bedsure", bedshe: "Bedsure", schoucompanyas: "Schou JYSK", schoujysk: "Schou JYSK", jysk: "Schou JYSK", walmartstoresinc: "Walmart", sainsburysasialtd: "Sainsbury's", homeretailgroupplc: "Argos", jcpenneypurchasingcorp: "JC Penney", jcpenney: "JC Penney", livecomfortablyllc: "Live Comfortably", atctextiletradingcoltd: "ATC", jayfrancoandsonsinc: "Jay Franco", turnerbianca: "Turner Bianca", eleclerc: "E.Leclerc", leclerc: "E.Leclerc", yunususafmk: "Yunus USA", atc: "ATC", gli: "GLI", glidreamtex: "Dreamtex", dreamtex: "Dreamtex", jla: "JLA Home", jlahome: "JLA Home", revman: "Revman", revmanindustries: "Revman", revmaninternationalinc: "Revman", holtex: "Holtex", holtexdelafronterasderldecv: "Holtex", tradelinks: "Tradelinks", tradelinksinternational: "Tradelinks", stc: "STC", jlyhome: "JLA Home", sainsbury: "Sainsbury's", sainsburys: "Sainsbury's", thewarehousegroup: "The Warehouse Group"};
var CREG = {};
function ckey(n){ return String(n || "").toLowerCase().replace(/[^a-z0-9]/g, ""); }
// Target has no customer workspace page any more: every way in opens the Target Desk (data stays in Firebase as it is)
var CCM = {}, CCL = null, CCA = null, CCN = 0;
function canonC(n){ if(CCL !== CLIST || CCA !== CALIAS || CCN > 20000){ CCM = {}; CCL = CLIST; CCA = CALIAS; CCN = 0; } var key = typeof n === "string" ? n : String(n == null ? "" : n); var hit = CCM[key]; if(hit !== undefined) return hit; var r = canonC0(n); CCM[key] = r; CCN++; return r; }
function canonC0(n){ var k = ckey(n); if(CALIAS[k]) return CALIAS[k]; var w = (CLIST || []).filter(function(x){ return ckey(x.name) === k; })[0]; if(w) return w.name; var t = String(n || "").trim(); if(!k) return t; if(!CREG[k] || (CREG[k] === CREG[k].toLowerCase() && t !== t.toLowerCase())) CREG[k] = t; return CREG[k]; }

//@yqi-piece 0009
// ---------- activity: who did what (kept on YQI's own server, /api/act; chat is never written there) ----------
var ACQ = {}, ACT = null, ACT0 = 0, ACTOK = "", ACBUSY = 0;
var ACSEC = {is_ext: "External inspections", is_fri: "External inspections", is_int: "Internal inspections", is_settings: "Inspection Summary", is_load: "Loading", capa: "CAPA", tgt: "Target", amzcat: "Amazon catalogue", custTheme: "Customer look", specs: "Specs", insp: "Shipment results", shadeov: "Shade", shdyn: "Shade", pldraft: "Packing list", orders: "Orders", items: "Items", specdata: "Specs", ext: "External inspections", "int": "Internal inspections", slotcfg: "Slots", activities: "T&A", homecfg: "Home page", qi: "Inspections", ol: "One-liner", repack: "Repacking", fnsku: "Amazon labels", cust: "Customer login", org: "Teams", pub: "Buyer links", seed: "Customer workspace", cfg: "Customer workspace"};
var ACLB = {st: "Status", status: "Status", res: "Result", result: "Result", asgName: "Inspector", asg: "Inspector email", cust: "Customer", customer: "Customer", ytm: "YTM", po: "PO", qty: "Quantity", plan: "Plan date", date: "Date", due: "Due date", design: "Design", issue: "Issue", remarks: "Remarks", name: "Name", prog: "Program"};
function acNm(k){ return ACLB[k] || String(k).replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ").replace(/^./, function(c){ return c.toUpperCase(); }); }
// which part of the app a database path belongs to; null = not an activity (chat, photos, helpers, counters)
function acWhere(path){ var w = path.split("/"), c = w[0], id = w[1] || "", ws = "";
  if(c === "ws"){ if(w.length === 2) return {sec: "Customers", ref: id, name: 1}; ws = id === "_all" ? "" : id; c = w[2]; id = w[3] || ""; if(w.length > 4 || /^(audit|errs|blob|blobc|is_bk|is_health|is_extday|wst|tcodes)$/.test(c)) return null; if(c === "seed" && id !== "PROGS") return ws ? {sec: "Customer workspace", ref: ws + "/" + id, ws: ws, plain: ws + " · " + id.toLowerCase()} : null; if(c === "seed") return {sec: "Customers", ref: ws + "/PROGS", plain: "Programs of " + ws}; return {sec: ACSEC[c] || acNm(c), ref: ws + "/" + id, ws: ws}; }
  if(c === "meta") return id === "flags" ? {sec: "People", ref: id, plain: "Repacking reminders"} : id === "altron" ? {sec: "People", ref: id, op: "access", plain: "People who can use Altron"} : id === "owners" ? {sec: "People", ref: id, op: "access", plain: "Owner"} : null;
  if(w.length !== 2 || !/^(qi|ol|repack|fnsku|cust|org|pub)$/.test(c)) return null;
  if(c === "ol" && id.charAt(0) === "_") return id === "_wash" ? {sec: "One-liner", ref: id, plain: "Wash setting"} : null; if(c === "pub") return {sec: ACSEC.pub, ref: id, only: "delete", plain: "Buyer link removed"}; return {sec: ACSEC[c], ref: id}; }
function acVal(v){ return v == null || v === "" ? "empty" : typeof v === "boolean" ? (v ? "yes" : "no") : String(v).replace(/\s+/g, " ").slice(0, 60); }
function acDiff(a, b, all){ var L = []; Object.keys(b || {}).concat(all ? Object.keys(a || {}).filter(function(k){ return !(k in b); }) : []).forEach(function(k){ if(/^_|^(pg|at|at2|upd|by|mb|ts|seq|email|sig|sigs|sg|photos?|log|hist|startBy|startAt|okAt|okBy)$/.test(k)) return; var x = a[k], y = b[k]; if(y && typeof y === "object" && (typeof y.isEqual === "function" || y._delegate)){ L.push(acNm(k) + " changed"); return; } var ox = x && typeof x === "object", oy = y && typeof y === "object"; if(ox || oy){ if(JSON.stringify(x) !== JSON.stringify(y)) L.push(acNm(k) + " changed"); return; } if(acVal(x) !== acVal(y)) L.push(String(x || "").length > 300 || String(y || "").length > 300 ? acNm(k) + " changed" : acNm(k) + ": " + acVal(x) + " → " + acVal(y)); }); return L.slice(0, 12); }
function acTitle(W, d){ d = d || {}; if(W.plain) return W.plain; var t = [d.no, d.ytm ? "YTM " + d.ytm : "", d.po ? "PO " + d.po : "", d.customer || d.cust || d.c || "", d.name || d.design || ""].filter(function(x){ return x && typeof x !== "object"; }).map(function(x){ return String(x).slice(0, 50); }); if(!t.length && W.ref) t.push(String(W.ref).split("/").pop().slice(0, 40)); if(W.ws) t.push(W.ws); return t.filter(function(x, i){ return t.indexOf(x) === i; }).join(" · "); }
// one line; many records written together (an upload) become one line with a count
window.yqAct = function(op, sec, txt, more, ref, n){ try{ if(!EMAIL || !sec) return; var now = Date.now(), k = op + "|" + sec, g = ACQ[k] || (ACQ[k] = {op: op, sec: sec, at: now, n: 0, L: []}); g.at = now; g.n += n || 1; var i = ref && g.L.filter(function(x){ return x.ref === ref; })[0]; if(i){ i.n += n || 1; i.txt = txt || i.txt; i.more = i.more.concat(more || []); } else if(g.L.length < 12) g.L.push({txt: txt || "", more: more || [], ref: ref || "", n: n || 1});
    if(!ACT0) ACT0 = now; clearTimeout(ACT); ACT = setTimeout(acFlush, now - ACT0 > 12000 ? 0 : 2500); }catch(e){} };
function acTake(){ var out = []; ACT0 = 0; Object.keys(ACQ).forEach(function(k){ var g = ACQ[k]; if(g.L.length > 6 || g.n > g.L.reduce(function(s, x){ return s + x.n; }, 0)) out.push({at: g.at, op: g.op, sec: g.sec, ref: "many", txt: g.n.toLocaleString("en-US") + " records", more: g.L.slice(0, 8).map(function(x){ return x.txt; }).filter(Boolean).concat(g.n > 8 ? ["and more"] : []), n: g.n}); else g.L.forEach(function(x){ out.push({at: g.at, op: g.op, sec: g.sec, ref: x.ref, txt: x.txt, more: x.more, n: x.n}); }); }); ACQ = {}; return out; }
// lines that could not be sent (no internet) wait on this device
function acKeep(L){ try{ var o = JSON.parse(lsGet("yqi_actq") || "[]"); o.push({e: EMAIL, L: L}); lsSet("yqi_actq", JSON.stringify(o.slice(-60))); }catch(e){} }
function acPost(b, keep){ return yqTok().then(function(t){ ACTOK = t; return fetch("/api/act", {method: "POST", keepalive: !!keep, headers: {authorization: "Bearer " + t, "content-type": "application/json"}, body: JSON.stringify(b)}); }).then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){ if(!r.ok){ var e = new Error(j.error || "The activity list is not reachable (" + r.status + ")"); e.code = r.status; throw e; } return j; }); }); }
function acName(){ return String((typeof window.YQMENAME === "function" && window.YQMENAME()) || (window.YQME && YQME.name) || String(EMAIL || "").split("@")[0]); }
function acFlush(){ clearTimeout(ACT); var L = acTake(); if(L.length) acKeep(L); if(ACBUSY) return; var o = []; try{ o = JSON.parse(lsGet("yqi_actq") || "[]"); }catch(e){} var i = -1; o.some(function(x, k){ if(x.e === EMAIL){ i = k; return true; } return false; }); if(i < 0 || navigator.onLine === false) return; ACBUSY = 1; var one = JSON.stringify(o[i]);
  var done = function(drop){ ACBUSY = 0; if(!drop) return; try{ var c = JSON.parse(lsGet("yqi_actq") || "[]"), j = c.map(function(x){ return JSON.stringify(x); }).indexOf(one); if(j >= 0) c.splice(j, 1); lsSet("yqi_actq", JSON.stringify(c)); }catch(e){} setTimeout(acFlush, 50); };
  acPost({name: acName(), items: o[i].L}).then(function(){ done(1); }, function(e){ done(e.code === 400 || e.code === 413); }); }
// the page closes: what is waiting goes onto this device, and is sent now if there is still time
window.addEventListener("pagehide", function(){ var L = acTake(); if(!L.length) return; clearTimeout(ACT); if(ACTOK && navigator.onLine !== false){ try{ fetch("/api/act", {method: "POST", keepalive: true, headers: {authorization: "Bearer " + ACTOK, "content-type": "application/json"}, body: JSON.stringify({name: acName(), items: L})}).catch(function(){ acKeep(L); }); return; }catch(e){} } acKeep(L); });
addEventListener("online", function(){ setTimeout(acFlush, 3000); }); setInterval(acFlush, 60000);
// opened the app: once a day on each device
setTimeout(function acOpen(){ if(!EMAIL || !AUTH || !AUTH.currentUser) return setTimeout(acOpen, 15000); var k = EMAIL + "|" + new Date().toDateString(); if(lsGet("yqi_actd") === k) return; lsSet("yqi_actd", k); yqAct("open", "Sign in", "Opened YQI", [], "open"); }, 9000);
// the sign-in as a token; waits a little when the page is still signing in
function yqTok(){ var bad = function(){ return new Error("Please sign in to YQI again"); }; if(!AUTH) return Promise.reject(bad()); if(AUTH.currentUser) return AUTH.currentUser.getIdToken();
  return new Promise(function(ok, no){ var off = null, t = setTimeout(function(){ if(off) off(); no(bad()); }, 12000); off = AUTH.onAuthStateChanged(function(u){ if(!u) return; clearTimeout(t); setTimeout(function(){ if(off) off(); }, 0); u.getIdToken().then(ok, no); }); }); }
/* 24 Dec 2026 · work goes on when the internet or YQI's server (Firebase) is down.
   Reads: when the server refuses (daily limit used up) or cannot be reached, the copy kept on this device is used.
   Saves: they are kept on this device by Firebase itself and go up by themselves when the server is back; the screen does not wait for them.
   A bar at the top says what is going on and how many changes wait on this device. */
var YQNET = {down: "", pend: 0, at: 0, okT: 0, probe: 0};
function yqNetSoft(e){ var c = e && e.code; return c === "resource-exhausted" || c === "unavailable" || c === "deadline-exceeded" || (navigator.onLine === false); }
function yqNetReset(){ try{ var now = new Date(), la = new Date(now.toLocaleString("en-US", {timeZone: "America/Los_Angeles"})), off = now - la, m = new Date(la); m.setHours(24, 0, 0, 0); return new Date(m.getTime() + off); }catch(e){ return null; } }
function yqNetDown(e){ var c = e && e.code; YQNET.down = navigator.onLine === false ? "offline" : c === "resource-exhausted" ? "limit" : "server"; YQNET.at = Date.now(); yqNetPaint();
  if(!YQNET.probe) YQNET.probe = setInterval(function(){ if(!YQNET.down){ clearInterval(YQNET.probe); YQNET.probe = 0; return; } if(navigator.onLine === false) return;
    yqNetCheck(1); }, 30000); }
// asks YQI's server directly (one small read) whether it answers: 429 = its daily limit is used up
function yqNetCheck(force){ if(!force && Date.now() - (YQNET.chk || 0) < 60000) return; YQNET.chk = Date.now(); if(navigator.onLine === false) return yqNetDown({code: ""});
  var u = AUTH && AUTH.currentUser; if(!u) return;
  u.getIdToken().then(function(t){ return fetch("https://firestore.googleapis.com/v1/projects/" + FIREBASE_CONFIG.projectId + "/databases/(default)/documents/meta/flags?mask.fieldPaths=at", {headers: {authorization: "Bearer " + t}, cache: "no-store"}); })
    .then(function(r){ if(r.status === 429) yqNetDown({code: "resource-exhausted"}); else if(r.status >= 500) yqNetDown({code: "unavailable"}); else { yqNetUp(); yqNetPaint(); } }, function(){ yqNetDown({code: navigator.onLine === false ? "" : "unavailable"}); }); }
function yqNetUp(){ if(!YQNET.down) return; YQNET.down = ""; YQNET.okT = Date.now(); yqNetPaint(); }
function yqNetPaint(){ try{ var b = document.getElementById("yqNet");
    if(!b){ var st = document.createElement("style"); st.textContent = "#yqNet{position:fixed;left:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px));z-index:2147483000;max-width:min(340px,calc(100vw - 20px));display:none;gap:7px;align-items:center;padding:6px 10px;border-radius:999px;font:600 12.5px/1.35 Inter,Manrope,system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.22);background:#3a2a06;color:#fff3d6;border:1px solid #8a5a00;cursor:pointer;opacity:.94}#yqNet.ok{background:#12301f;color:#dff1e5;border-color:#1d7a50}#yqNet.snd{background:#1f2f3f;color:#dbe9f7;border-color:#3d6a96}#yqNet b{font-weight:800}#yqNet i{font-style:normal;flex:none;font-size:14px}#yqNet span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#yqNet.big{border-radius:14px;align-items:flex-start}#yqNet.big span{white-space:normal}#yqNet.mini span{display:none}#yqNet button{flex:none;background:none;border:0;color:inherit;font:700 15px/1 sans-serif;cursor:pointer;padding:0 0 0 4px;opacity:.8}#yqNet.mini button{display:none}"; document.head.appendChild(st); yqBotCss();
      b = document.createElement("div"); b.id = "yqNet"; b.setAttribute("role", "status"); document.body.appendChild(b);
      b.addEventListener("click", function(e){ if(e.target.tagName === "BUTTON"){ YQNET.hid = YQNET.key; b.style.display = "none"; return; } YQNET.big = !YQNET.big || b.classList.contains("mini"); YQNET.mini = 0; clearTimeout(YQNET.miniT); yqNetPaint(); }); }
    var n = YQNET.pend, w = n ? " <b>" + n + (n === 1 ? " change waits" : " changes wait") + " on this " + (window.YQPERSIST ? "device" : "window") + ".</b>" : "", t = "", s = "", k = "";
    // without the device copy (Offline copy off, or the browser refused it) saves wait only in this window: a reload loses them
    var ps = window.YQPERSIST, sv = ps ? "saved on this device" : "keep YQI open", keep = " <b>Keep YQI open.</b> Changes wait in this window and are lost if you close or reload it before the server is back.";
    if(YQNET.down === "offline"){ k = "off"; s = "No internet · " + sv; t = "<b>No internet.</b>" + (ps ? " Keep working: what you save stays on this device and goes to YQI by itself when the internet is back." : keep) + w; }
    else if(YQNET.down === "limit"){ var r = yqNetReset(), h = r ? r.toLocaleTimeString("en-US", {hour: "numeric", minute: "2-digit"}) : ""; k = "lim"; s = "YQI's daily limit used · " + sv; t = "<b>YQI's server has used its free limit for today</b>" + (h ? " and opens again around " + h : "") + "." + (ps ? " Keep working: what you save stays on this device and goes up by itself then." : keep) + " Lists show the copy on this device." + w; }
    else if(YQNET.down === "server"){ k = "srv"; s = "YQI's server not reachable · " + sv; t = "<b>YQI's server cannot be reached just now.</b>" + (ps ? " Keep working: what you save stays on this device and goes up by itself when it is back." : keep) + w; }
    else if(n && YQNET.slow){ k = "snd"; s = "Sending " + n + (n === 1 ? " change" : " changes") + "…"; t = "Sending " + n + (n === 1 ? " change" : " changes") + " saved on this device. The internet is slow; it goes up by itself."; }
    else if(YQNET.okT && Date.now() - YQNET.okT < 5000){ k = "ok"; s = "All saved to YQI"; t = "<b>YQI's server is back.</b> Everything saved on this device has gone up."; }
    if(!t || YQNET.hid === k){ b.style.display = "none"; if(!t) YQNET.hid = ""; return; }
    if(YQNET.key !== k){ YQNET.key = k; YQNET.big = 0; YQNET.mini = 0; clearTimeout(YQNET.miniT); if(k !== "ok") YQNET.miniT = setTimeout(function(){ YQNET.mini = 1; YQNET.big = 0; yqNetPaint(); }, 6000); }
    b.className = (k === "ok" ? "ok" : k === "snd" ? "snd" : "") + (YQNET.big ? " big" : YQNET.mini ? " mini" : "");
    b.title = String(t).replace(/<[^>]+>/g, "");
    b.innerHTML = "<i>" + (k === "ok" ? "✓" : k === "snd" ? "⇡" : "⚠") + (YQNET.mini && n ? " " + n : "") + "</i><span>" + (YQNET.big ? t : s + (n && k !== "snd" ? " · " + n + " waiting" : "")) + "</span><button type='button' aria-label='Hide'>×</button>"; b.style.display = "flex";
    if(k === "ok"){ clearTimeout(YQNET.hideT); YQNET.hideT = setTimeout(yqNetPaint, 5100); }
  }catch(e){} }
function yqNetHook(){ try{ var F = firebase.firestore, D = F.DocumentReference.prototype, Q = F.Query.prototype, C = F.CollectionReference.prototype, B = F.WriteBatch && F.WriteBatch.prototype; if(D.__yqN) return; D.__yqN = 1;
  // reads: the server first (as before); if it refuses or cannot be reached, this device's copy
  var rd = function(P){ var g = P.get; if(P === D) YQNET.g0 = g; P.get = function(o){ var self = this; if(o && o.source) return g.call(self, o);
      return g.call(self).then(function(r){ if(r && r.metadata){ if(!r.metadata.fromCache){ if(YQNET.down === "limit") yqNetCheck(); else yqNetUp(); } else if(!YQNET.down) yqNetCheck(); } return r; }, function(e){ if(!yqNetSoft(e)) throw e; yqNetDown(e); return g.call(self, {source: "cache"}).catch(function(){ throw e; }); }); }; };
  rd(D); rd(Q); if(Object.prototype.hasOwnProperty.call(C, "get")) rd(C);
  // saves: Firebase keeps them on this device and sends them when it can; the screen goes on after a moment
  var wr = function(p){ YQNET.pend++; if(YQNET.down || YQNET.slow) yqNetPaint(); var fin = 0, local = 0;
    p.then(function(){ fin = 1; YQNET.pend = Math.max(0, YQNET.pend - 1); if(!YQNET.pend) YQNET.slow = 0; if(YQNET.down !== "limit") yqNetUp(); yqNetPaint(); },
      function(e){ fin = 1; YQNET.pend = Math.max(0, YQNET.pend - 1); if(!YQNET.pend) YQNET.slow = 0; if(e && e.code === "resource-exhausted") yqNetDown(e); yqNetPaint(); if(local) try{ yqAsk("A change made while YQI's server was away could not be saved: " + ((e && e.message) || e) + "\nPlease do it again.", {title: "Not saved", alert: 1}); }catch(x){} });
    var wait = YQNET.down || navigator.onLine === false ? 600 : 8000;
    return Promise.race([p, new Promise(function(ok){ setTimeout(function(){ if(!fin){ local = 1; YQNET.slow = 1; if(navigator.onLine === false) yqNetDown({code: ""}); else { yqNetPaint(); yqNetCheck(1); } } ok(); }, wait); })]); };
  ["set", "update", "delete"].forEach(function(m){ var o = D[m]; D[m] = function(){ return wr(o.apply(this, arguments)); }; });
  C.add = function(d){ var ref = this.doc(); return D.set.call(ref, d).then(function(){ return ref; }); };
  if(B){ var oc = B.commit; B.commit = function(){ return wr(oc.apply(this, arguments)); }; }
  addEventListener("offline", function(){ yqNetDown({code: ""}); });
  addEventListener("online", function(){ if(YQNET.down === "offline"){ YQNET.down = "server"; yqNetPaint(); yqNetCheck(1); } });
  if(navigator.onLine === false) setTimeout(function(){ yqNetDown({code: ""}); }, 1500);
  // one check a little after sign-in, so the bar shows even when the lists come from this device's copy without an error
  AUTH.onAuthStateChanged(function(u){ if(u) setTimeout(function(){ yqNetCheck(1); }, 4000); });
}catch(e){ try{ console.warn("yqNet", e); }catch(_){} } }
function auditHook(){ try{ var P = firebase.firestore.DocumentReference.prototype, C = firebase.firestore.CollectionReference.prototype, B = firebase.firestore.WriteBatch && firebase.firestore.WriteBatch.prototype; if(P.__yqA) return; P.__yqA = 1; var recent = [];
  var warn = function(op, path, d){ if(/\/is_int\//.test(path) && (op === "set" || op === "add") && d && typeof d === "object" && d.date && !d.customer){ clearTimeout(window.__yqNcT); window.__yqNc = (window.__yqNc || 0) + 1; window.__yqNcT = setTimeout(function(){ var n = window.__yqNc; window.__yqNc = 0; if(!sessionStorage.getItem("yqNcWarn")){ try{ sessionStorage.setItem("yqNcWarn", "1"); }catch(e){} yqAsk(n + " floor (internal) records were saved without a Customer. They count in the overall internal pass, but not when you pick a customer on the home page. Add a Customer column to the floor sheet before uploading.", {title: "Floor sheet has no Customer column", alert: 1}); } }, 2500); } };
  var put = function(op, W, d, old, merge){ if(W.only && W.only !== op) return; var n = d && Array.isArray(d.__pack) ? d.__pack.length : 1, o = op === "delete" ? "delete" : op === "add" || (old == null && op === "set" && !merge) ? "add" : "change", m = o === "change" && old && d ? acDiff(old, d, op === "set" && !merge) : []; if(o === "change" && old && d && !m.length) return;
    yqAct(W.op || o, W.sec, acTitle(W, Object.assign({}, old || {}, o === "delete" ? {} : d || {})), m, W.ref, n); };
  // the line is written when the save is accepted (or still waiting for internet after 3 seconds); a refused save leaves none
  var after = function(r, f){ var z = 0, go = function(){ if(!z){ z = 1; try{ f(); }catch(e){} } }, t = setTimeout(go, 3000); if(r && r.then) r.then(function(){ clearTimeout(t); go(); }, function(){ clearTimeout(t); z = 1; }); };
  ["set", "update", "delete"].forEach(function(m){ var o = P[m]; P[m] = function(d, opt){ var W = null, was = null, now = Date.now(); try{ warn(m, this.path, d); W = acWhere(this.path); if(W && !(W.only && W.only !== m)){ recent = recent.filter(function(t){ return now - t < 3000; }); recent.push(now); if(recent.length <= 15) was = this.get({source: "cache"}).then(function(s){ return s.exists ? s.data() : null; }, function(){ return undefined; }); } else W = null; }catch(e){ W = null; } var r = o.apply(this, arguments); if(W) try{ after(r, function(){ Promise.resolve(was || undefined).then(function(x){ put(m, W, typeof d === "object" ? d : null, x, opt && opt.merge); }); }); }catch(e){} return r; }; });
  var oa = C.add; C.add = function(d){ var W = null; try{ warn("add", this.path + "/new", d); W = acWhere(this.path + "/new"); }catch(e){} var r = oa.apply(this, arguments); if(W) after(r, function(){ put("add", W, d, null); }); return r; };
  if(B){ ["set", "update", "delete"].forEach(function(m){ var o = B[m]; B[m] = function(ref, d){ try{ var W = ref && acWhere(ref.path); if(W) (this.__yq || (this.__yq = [])).push([m, W, d]); }catch(e){} return o.apply(this, arguments); }; }); var oc = B.commit; B.commit = function(){ var L = this.__yq || [], r = oc.apply(this, arguments); this.__yq = []; if(L.length) after(r, function(){ L.forEach(function(x){ put(x[0] === "set" ? "update" : x[0], x[1], x[2], undefined); }); }); return r; }; }
  // files people save from the app (Excel, PDF, pictures); chat files are not listed
  var A = HTMLAnchorElement.prototype, ck = A.click; A.click = function(){ try{ if(this.download && !this.dataset.chat) yqAct("download", "Files", String(this.download).slice(0, 120), [], String(this.download)); }catch(e){} return ck.apply(this, arguments); };
}catch(e){} }
// who may see it: the owner, and the people the owner switched on in People
function actCan(){ return OWNER || hasDuty("log"); }
// the list as it was kept before 20 December 2026 (inside Firebase)
function auditView(){ var o = yqSheet("Activity before 20 December 2026", '<div class="ycpSub">The older list. It kept only some changes.</div><div id="yqAuL">Loading…</div>');
  FS.collection("ws").doc("_all").collection("audit").orderBy("at", "desc").limit(80).get().then(function(q){ var h = q.docs.map(function(d){ var x = d.data(); return '<div class="auR"><div class="auH"><b>' + esc(x.by) + '</b><span>' + new Date(x.at).toLocaleString("en-GB") + ' · ' + (x.n || 0) + ' change' + (x.n > 1 ? "s" : "") + '</span></div>' + (x.items || []).slice(0, 12).map(function(i){ var w = i.p.split("/"), CN = {insp: "Floor inspection", is_ext: "External inspection", is_int: "Internal inspection", shadeov: "Shade", capa: "CAPA", activities: "Activity", ext: "External", "int": "Internal"}; return '<div class="auI"><i class="' + i.op + '">' + ({add: "added", set: "saved", update: "changed", "delete": "deleted"}[i.op] || i.op) + '</i> ' + esc(CN[w[1]] || w[1] || (w[0] === "_all" ? "Inspection Summary" : w[0])) + (w[0] && w[0] !== "_all" && w[1] ? ' <small>(' + esc(w[0]) + ')</small>' : '') + (i.customer ? ' · ' + esc(i.customer) : '') + (i.ytm ? ' · YTM ' + esc(i.ytm) : '') + (i.result ? ' · ' + esc(i.result) : '') + (i.f && i.op === "update" ? ' <small>(' + esc(i.f) + ')</small>' : '') + '</div>'; }).join("") + ((x.items || []).length > 12 ? '<div class="auI"><small>+' + (x.items.length - 12) + ' more</small></div>' : '') + '</div>'; }).join("");
    o.querySelector("#yqAuL").innerHTML = h || '<div class="ycpSub">No changes recorded yet.</div>'; }).catch(function(e){ o.querySelector("#yqAuL").textContent = errTxt(e); }); }

// ---------- simple full-screen sheet used by CAPA, log, roles ----------
var SHCSS = "#yqSh{position:fixed;inset:0;z-index:2147483300;background:#f4f7f1;color:#16230f;display:flex;flex-direction:column;font-family:Manrope,system-ui,sans-serif}#yqSh .ycpBar{flex:none;display:flex;align-items:center;gap:10px;padding:12px 14px calc(12px);padding-top:max(12px,env(safe-area-inset-top));background:linear-gradient(135deg,#123a10,#1f5a17);color:#fff}#yqSh .ycpBar b{font-size:18px}#yqSh .ycpLg{display:flex;align-items:center;height:22px;flex:none}#yqSh .ycpLg img,#yqSh .ycpLg svg{height:22px;width:auto;display:block;filter:brightness(0) invert(1)}#yqSh .ycpX{border:0;background:rgba(255,255,255,.12);color:#fff;width:38px;height:38px;border-radius:50%;font-size:26px;line-height:1;cursor:pointer}#yqSh .ycpBody{flex:1;overflow:auto;padding:14px 14px 40px;max-width:820px;width:100%;margin:0 auto;box-sizing:border-box}@media(min-width:1100px){#yqSh .ycpBody{max-width:1180px;padding:22px 32px 50px}}@media(min-width:1500px){#yqSh .ycpBody{max-width:1360px}}#yqSh .ycpSub{font-size:13px;color:#55644b;margin:0 0 10px}#yqSh.dk .ycpSub{color:#a9bba0}" +
 "#yqSh .caTop{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px}#yqSh .caTop button{border:1.5px solid #d3dfc8;background:#fff;border-radius:999px;padding:7px 13px;font-weight:600;font-size:13.5px;font-family:inherit;font-family:inherit;color:#33452a;cursor:pointer}#yqSh .caTop button b{margin-left:4px}#yqSh .caTop button.on{background:#2f6b1c;border-color:#2f6b1c;color:#fff}#yqSh .caTop button.rd b{color:#c8373d}#yqSh .caTop button.rd.on{background:#c8373d;border-color:#c8373d}#yqSh .caTop button.rd.on b{color:#fff}" +
 "#yqSh .caAct{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 12px}#yqSh .caNew{border:0;background:#2f7d16;color:#fff;border-radius:12px;padding:11px 18px;font:700 14.5px inherit;font-family:inherit;cursor:pointer}#yqSh .caGh{border:1.5px solid #cfdcc3;background:#fff;color:#2f5a1a;border-radius:12px;padding:10px 16px;font:600 14px inherit;font-family:inherit;cursor:pointer}#yqSh .caGh.rd{color:#c8373d;border-color:#efc5c5}" +
 "#yqSh .caR{display:block;width:100%;text-align:left;border:0;background:#fff;border-radius:14px;padding:12px 14px;margin-bottom:8px;box-shadow:0 1px 3px rgba(0,0,0,.07);font-family:inherit;color:inherit;cursor:pointer}#yqSh .caR1{display:flex;gap:8px;align-items:flex-start;justify-content:space-between}#yqSh .caR1 b{font-size:15px}#yqSh .caR2{font-size:12.5px;color:#6b7a63;margin-top:3px}#yqSh .caR3{font-size:13px;margin-top:5px;color:#33452a}" +
 "#yqSh .st{flex:none;font-size:11.5px;font-weight:700;border-radius:999px;padding:3px 9px;background:#fff3d6;color:#8a6200}#yqSh .st.Inprogress{background:#e3effa;color:#1f5f99}#yqSh .st.Closed{background:#e2f2d8;color:#2f7d1f}#yqSh .st.ov{background:#fde3e3;color:#b52a2a}" +
 "#yqSh .caF label{display:block;font-size:12.5px;font-weight:700;color:#4d5e44;margin:10px 0 0}#yqSh .caF input,#yqSh .caF select,#yqSh .caF textarea{display:block;width:100%;box-sizing:border-box;margin-top:5px;border:1.5px solid #d5dfcc;border-radius:12px;padding:10px 12px;font:15px inherit;font-family:inherit;background:#fff;color:inherit}#yqSh .caG{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:0 10px}" +
 "#yqSh .caPre{white-space:pre-wrap;background:#fff;border-radius:14px;padding:14px;font:14px/1.5 Manrope,system-ui,sans-serif;box-shadow:0 1px 3px rgba(0,0,0,.07)}#yqSh .auR{background:#fff;border-radius:12px;padding:10px 12px;margin-bottom:8px}#yqSh .auH{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:13px}#yqSh .auH span{color:#6b7a63}#yqSh .auI{font-size:13px;padding:2px 0}#yqSh .auI i{font-style:normal;font-weight:700;font-size:11px;border-radius:6px;padding:1px 6px;background:#eaf3df;color:#3d7a1f}#yqSh .auI i.delete{background:#fde3e3;color:#b52a2a}#yqSh .auI i.update{background:#e3effa;color:#1f5f99}" +
 "#yqSh.dk{background:#0f1a0e;color:#e5efdc}#yqSh.dk .caR,#yqSh.dk .auR,#yqSh.dk .caPre,#yqSh.dk .caTop button,#yqSh.dk .caGh,#yqSh.dk .caF input,#yqSh.dk .caF select,#yqSh.dk .caF textarea{background:#1a2918;color:#e5efdc;border-color:#2c4029}";
// a form that redraws keeps the box you are typing in (no jump, the keyboard stays open)
function yqFocKey(root){ try{ var a = document.activeElement; if(!a || !root || !root.contains(a) || !/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || /^(file|checkbox|radio|button|submit)$/i.test(a.type || "")) return null;
  var at = [].slice.call(a.attributes).filter(function(x){ return /^data-/.test(x.name) || x.name === "id" || x.name === "name"; }).map(function(x){ return "[" + x.name + '="' + String(x.value).replace(/["\\]/g, "\\$&") + '"]'; }).join(""); if(!at) return null;
  var s0 = null, e0 = null; try{ s0 = a.selectionStart; e0 = a.selectionEnd; }catch(e){} return {q: a.tagName.toLowerCase() + at, s: s0, e: e0}; }catch(e){ return null; } }
function yqFocBack(root, k){ if(!k || !root) return; try{ var n = root.querySelector(k.q); if(!n || n === document.activeElement) return; n.focus({preventScroll: true}); if(k.s != null) try{ n.setSelectionRange(k.s, k.e); }catch(e){} }catch(e){} }
function yqSheet(title, body, wide){ try{ var sm = $("yqSm"); if(sm && sm.classList.contains("on")){ if(sm.__close) sm.__close(); else sm.classList.remove("on"); } }catch(e){} var o = document.getElementById("yqSh"); if(!document.getElementById("yqShCss")){ var st = document.createElement("style"); st.id = "yqShCss"; st.textContent = SHCSS; document.head.appendChild(st); } if(o) o.remove(); o = document.createElement("div"); o.id = "yqSh"; if(yqDarkNow()) o.className = "dk";
  o.innerHTML = '<div class="ycpBar"><button class="ycpX" aria-label="Back">‹</button><span class="ycpLg">' + LOGO_Q + '</span><b>' + esc(title) + '</b></div><div class="ycpBody">' + body + '</div>'; document.body.appendChild(o);
  var close = function(){ o.remove(); }; o.querySelector(".ycpX").onclick = function(){ if(window.YQBACK) YQBACK.back(); else close(); }; if(window.YQBACK) YQBACK.push(function(){ if(document.getElementById("yqSh") === o){ close(); return true; } return false; }); return o; }

//@yqi-piece 0029
// ---------- Offline: what you save without internet stays on this phone and uploads by itself ----------
var OBK = "yqi_outbox", OBRUN = 0;
function obGet(){ try{ return JSON.parse(localStorage.getItem(OBK) || "[]") || []; }catch(e){ return []; } }
function obSet(L){ try{ localStorage.setItem(OBK, JSON.stringify(L)); }catch(e){} obPaint(); }
window.yqObFile = function(id, ct){ var L = obGet(); L.push({t: "f", id: id, ct: ct || "", at: Date.now()}); obSet(L); };
function obDoc(path, data, merge){ var L = obGet().filter(function(x){ return !(x.t === "d" && x.p === path && !merge && !x.m); }); L.push({t: "d", p: path, d: data, m: merge ? 1 : 0, at: Date.now()}); obSet(L); }
// save a document now, or keep it on this phone when there is no internet (plain data only)
window.yqSave = function(ref, data, merge){ var path = ref.path, w = null;
  try{ w = merge ? ref.set(data, {merge: true}) : ref.set(data); w.catch(function(){}); }catch(e){ w = null; }
  // with the device copy on (YQPERSIST) Firebase already keeps the save and sends it later: a second copy in the outbox would write it twice
  if(!w){ obDoc(path, data, merge); return Promise.resolve({off: 1}); }
  if(navigator.onLine === false){ if(!window.YQPERSIST) obDoc(path, data, merge); return Promise.resolve({off: 1}); }
  return Promise.race([w.then(function(){ return {}; }), new Promise(function(r){ setTimeout(function(){ r(null); }, 10000); })]).then(function(r){ if(r) return r; if(!window.YQPERSIST) obDoc(path, data, merge); return {off: 1}; }); };
function obFlush(){ if(OBRUN || navigator.onLine === false || !FS || !AUTH || !AUTH.currentUser) return; var L = obGet(); if(!L.length) return obPaint(); OBRUN = 1; obPaint(); var it = L[0];
  var p = it.t === "f" ? (window.YQCHAT && YQCHAT.fileFlush ? YQCHAT.fileFlush(it.id, it.ct) : Promise.reject(new Error("chat not ready"))) : (it.m ? FS.doc(it.p).set(it.d, {merge: true}) : FS.doc(it.p).set(it.d));
  Promise.race([p, new Promise(function(r, j){ setTimeout(function(){ j(new Error("slow")); }, 30000); })]).then(function(){ obSet(obGet().filter(function(x){ return !(x.t === it.t && x.at === it.at && (x.id || x.p) === (it.id || it.p)); })); OBRUN = 0; setTimeout(obFlush, 50); })
    .catch(function(e){ OBRUN = 0; var L2 = obGet(); if(L2[0] && L2[0].at === it.at){ L2[0].tries = (L2[0].tries || 0) + 1; if(L2[0].tries > 30 || (e && e.code === "permission-denied")){ L2.shift(); } obSet(L2); } obPaint(); }); }
// the bottom-left notices sit above the phone's bottom bar (front page rail, customer page menu)
function yqBotCss(){ if(document.getElementById("yqBotCss")) return; var st = document.createElement("style"); st.id = "yqBotCss"; st.textContent = "@media(max-width:899px){body.yqapp #yqNet{bottom:calc(74px + env(safe-area-inset-bottom,0px))!important}body.yqapp #yqOb{bottom:calc(116px + env(safe-area-inset-bottom,0px))!important}}@media(max-width:760px){body.yqfr #yqNet{bottom:calc(74px + env(safe-area-inset-bottom,0px))!important}body.yqfr #yqOb{bottom:calc(116px + env(safe-area-inset-bottom,0px))!important}}"; document.head.appendChild(st); }
function obPaint(){ var n = obGet().length, off = navigator.onLine === false, b = document.getElementById("yqOb");
  if(!n){ if(b) b.remove(); return; } // "No internet" itself is said by the status chip (#yqNet); this badge only counts what waits here
  yqBotCss(); if(!b){ b = document.createElement("div"); b.id = "yqOb"; b.style.cssText = "position:fixed;left:10px;bottom:calc(52px + env(safe-area-inset-bottom,0px));z-index:2147483640;display:flex;align-items:center;gap:8px;padding:9px 13px;border-radius:14px;font:700 12.5px Inter,Manrope,system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.25);max-width:calc(100vw - 24px)"; document.body.appendChild(b); b.onclick = function(){ obFlush(); }; }
  b.style.background = off ? "#3a2a08" : "#10260F"; b.style.color = off ? "#ffd27a" : "#A6DD5E";
  b.textContent = off ? "📴 " + n + " saved on this phone · goes up when the internet is back" : "⏫ Uploading " + n + " saved item" + (n > 1 ? "s" : "") + "…"; }
addEventListener("online", function(){ obPaint(); setTimeout(obFlush, 1500); }); addEventListener("offline", obPaint);
setInterval(obFlush, 30000); setTimeout(function(){ obPaint(); obFlush(); }, 6000);

// ---------- App errors: sent to the server, the owner sees them on Home ----------
var ERRSENT = {}, ERRN = 0, ERRS = null;
window.yqErrSend = function(){ if(!AUTH || !AUTH.currentUser || navigator.onLine === false) return; var q = window.__yqErrQ || [];
  while(q.length){ var e = q.shift(), k = e.m + "|" + e.f + "|" + e.l; if(ERRSENT[k] || ERRN >= 8) continue; ERRSENT[k] = 1; ERRN++;
    (function(e){ AUTH.currentUser.getIdToken().then(function(t){ return fetch(PUSHSRV, {method: "POST", body: JSON.stringify({op: "err", idToken: t, e: e, v: window.YQI_VER || "", ua: String(navigator.userAgent || "").slice(0, 160), p: (location.pathname + location.hash).slice(0, 80)})}); }).catch(function(){}); })(e); } };
setInterval(function(){ try{ yqErrSend(); }catch(e){} }, 15000);
setTimeout(function errTick(){ if(OWNER && FS) errLoad().then(function(){ try{ if(typeof frUpdate === "function") frUpdate(); }catch(e){} }); setTimeout(errTick, 5 * 60000); }, 9000);
function errDay(d){ var x = new Date(Date.now() - (d || 0) * 864e5 + 5 * 3600e3); return x.toISOString().slice(0, 10); }
function errLoad(){ if(!OWNER || !FS) return Promise.resolve(null); return FS.collection("ws").doc("_all").collection("errs").where("day", ">=", errDay(6)).get().then(function(q){ ERRS = q.docs.map(function(d){ var x = d.data(); x._id = d.id; return x; }).sort(function(a, b){ return (b.last || 0) - (a.last || 0); }); return ERRS; }).catch(function(){ return null; }); }
function errView(){ var o = yqSheet("App errors · last 7 days", '<div id="yqErB">Loading…</div>', 1); errLoad().then(function(L){ var b = o.querySelector("#yqErB"); if(!L || !L.length){ b.innerHTML = '<div class="ycpSub">No errors. 👍</div>'; return; }
  b.innerHTML = '<div class="ycpSub" style="margin-bottom:10px">Send me (Claude) a screenshot of this list and I will fix them.</div>' + L.map(function(e){ return '<div class="q2" style="padding:12px;margin-bottom:8px"><div style="display:flex;justify-content:space-between;gap:8px"><b style="font-size:13.5px;word-break:break-word">' + esc(e.m || "") + '</b><span style="flex:none;font-weight:800;color:#b3261e">×' + (e.n || 1) + '</span></div><div class="small" style="margin-top:4px">' + esc([e.day, e.f ? e.f + ":" + e.l : "", e.p, e.email, "v " + (e.v || "")].filter(Boolean).join(" · ")) + '</div></div>'; }).join(""); }); }
//@yqi-piece 0031
// ---------- free file storage: photos/PDF/Excel kept inside Firestore in 700 KB pieces ----------
var BLOBP = {}, BLOBU = {}, CHUNK = 700000, MAXRAW = 9 * 1024 * 1024;
function wsRoot(){ return FS.collection("ws").doc(WS); }
function b64ToBytes(s){ var bin = atob(s), a = new Uint8Array(bin.length); for(var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; }
function bytesToB64(u){ var s = "", k = 0x8000; for(var i = 0; i < u.length; i += k) s += String.fromCharCode.apply(null, u.subarray(i, i + k)); return btoa(s); }
function hex32(){ var a = new Uint8Array(16); crypto.getRandomValues(a); return Array.prototype.map.call(a, function(x){ return ("0" + x.toString(16)).slice(-2); }).join(""); }
var BCACHE = null; try{ if(window.caches) BCACHE = caches.open("yqi-files-v1").catch(function(){ return null; }); }catch(e){}
function cKey(id){ return location.origin + "/__yqi_file/" + WS + "/" + id; }
function getBlob(id){
  if(BLOBP[id]) return BLOBP[id];
  var r = wsRoot();
  BLOBP[id] = (BCACHE ? BCACHE.then(function(c){ return c ? c.match(cKey(id)) : null; }).catch(function(){ return null; }) : Promise.resolve(null)).then(function(hit){
    if(hit) return hit.blob();
    // D1 first: no Firebase read at all (works even when Firebase's daily limit is used up)
    return d1Get(id).catch(function(){ return fetchBlob(r, id); }).then(function(b){ if(BCACHE) BCACHE.then(function(c){ if(c) c.put(cKey(id), new Response(b, {headers: {"content-type": b.type}})).catch(function(){}); }); return b; });
  });
  BLOBP[id].catch(function(){ delete BLOBP[id]; });
  return BLOBP[id];
}
// files saved after Dec 2026 live in Cloudflare D1 (/api/f); older ones are still read from Firestore pieces
function d1Url(id){ return "/api/f?ws=" + encodeURIComponent(WS) + "&id=" + id; }
function d1Get(id, ct){ return yqTok().then(function(t){ return fetch(d1Url(id), {headers: {authorization: "Bearer " + t}}); }).then(function(x){ if(!x.ok) throw new Error("file store " + x.status); var t = ct || x.headers.get("content-type") || "application/octet-stream"; return x.arrayBuffer().then(function(b){ return new Blob([b], {type: t}); }); }); }
function d1Put(id, blob){ return yqTok().then(function(t){ return fetch(d1Url(id), {method: "PUT", headers: {authorization: "Bearer " + t, "content-type": "application/octet-stream", "x-file-type": blob.type || "application/octet-stream"}, body: blob}); }).then(function(x){ if(!x.ok) throw new Error("file store " + x.status); return x.json(); }); }
// copy an old Firestore file into D1 (owner/editors only, quietly, once)
function d1Move(id, b){ if(!(OWNER || ROLE === "editor") || !b || !b.size) return; var d = wsRoot().collection("blob").doc(id); d.set({st: "d1p", mb: EMAIL}, {merge: true}).then(function(){ return d1Put(id, b); }).then(function(){ return d.set({st: "d1"}, {merge: true}); }).catch(function(){}); }
function fetchBlob(r, id){
  return r.collection("blob").doc(id).get().then(function(d){
    if(!d.exists) throw new Error("This file is not in the company storage yet.");
    var m = d.data(), ps = [];
    if(m.st === "d1") return d1Get(id, m.ct).catch(function(e){ if(m.n) return oldBlob(r, id, m); throw e; });
    return oldBlob(r, id, m).then(function(b){ d1Move(id, b); return b; });
  });
}
function oldBlob(r, id, m){
  var ps = [];
  {
    for(var i = 0; i < (m.n || 1); i++) ps.push(r.collection("blobc").doc(id + "_" + i).get());
    return Promise.all(ps).then(function(a){ return new Blob([b64ToBytes(a.map(function(x){ return x.exists ? x.data().d : ""; }).join(""))], {type: m.ct || "application/octet-stream"}); });
  }
}
// load pictures only when they come on screen, 4 at a time
var LQ = [], LRUN = 0, IO = null;
function lqPump(){ while(LRUN < 8 && LQ.length){ var j = LQ.shift(); LRUN++; blobUrl(j.id).then(function(u){ j.im.src = u; }, function(){ j.im.alt = j.im.alt || "file missing"; }).then(function(){ LRUN--; lqPump(); }); } }
function lqAdd(im, id){ if(BLOBU[id]){ im.src = BLOBU[id]; return; } LQ.push({im: im, id: id}); lqPump(); }
function lazyImg(im, id){
  if(BLOBU[id]){ im.src = BLOBU[id]; return; }
  var W = im.ownerDocument.defaultView;
  if(!W.IntersectionObserver){ lqAdd(im, id); return; }
  if(!W.__yqIO) W.__yqIO = new W.IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ W.__yqIO.unobserve(e.target); var t = e.target; if(t.__yb) lqAdd(t, t.__yb); } }); }, {rootMargin: "400px"});
  W.__yqIO.observe(im);
}
function blobUrl(id){ return BLOBU[id] ? Promise.resolve(BLOBU[id]) : getBlob(id).then(function(b){ return BLOBU[id] || (BLOBU[id] = URL.createObjectURL(b)); }); }
function blobId(s){ var m = /^(?:https?:\/\/[^\/]+)?\/_blob\/([0-9a-f]{32})/.exec(String(s || "")); return m ? m[1] : null; }
function shrinkImg(b){
  if(!/^image\/(jpeg|png|webp)$/.test(b.type || "") || b.size < 350000 || !window.createImageBitmap) return Promise.resolve(b);
  return createImageBitmap(b).then(function(bm){
    function go(max, q){ var sc = Math.min(1, max / Math.max(bm.width, bm.height)), c = document.createElement("canvas"); c.width = Math.round(bm.width * sc); c.height = Math.round(bm.height * sc); var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(bm, 0, 0, c.width, c.height); return new Promise(function(res){ c.toBlob(res, "image/jpeg", q); }); }
    return go(1800, .78).then(function(o){ return o && o.size > 900000 ? go(1400, .66) : o; }).then(function(o){ return o && o.size < b.size ? o : b; });
  }).catch(function(){ return b; });
}
function makeAssets(){
  return {
    upload: function(b){
      if(ROLE === "viewer") return Promise.reject(Object.assign(new Error("View only — ask the owner for edit access."), {code: "not_granted"}));
      return shrinkImg(b).then(function(x){ return x.arrayBuffer().then(function(buf){
        if(buf.byteLength > MAXRAW) throw Object.assign(new Error("File is too big for the free company version (max 9 MB)."), {code: "too_large"});
        var id = hex32(), r = wsRoot(), ct = x.type || b.type || "application/octet-stream", meta = r.collection("blob").doc(id);
        var done = function(){ BLOBP[id] = Promise.resolve(x); return {id: id, url: "/_blob/" + id, sizeBytes: buf.byteLength, contentType: ct}; };
        // 1st choice: Cloudflare D1 (does not use Firebase's daily limit or 1 GB space)
        var oldWay = function(){ var s = bytesToB64(new Uint8Array(buf)), n = Math.max(1, Math.ceil(s.length / CHUNK)), ps = [];
          for(var i = 0; i < n; i++) ps.push(r.collection("blobc").doc(id + "_" + i).set({d: s.slice(i * CHUNK, (i + 1) * CHUNK)}));
          return Promise.all(ps).then(function(){ return meta.set({ct: ct, size: buf.byteLength, n: n, at: Date.now(), by: EMAIL}); }).then(done); };
        return meta.set({ct: ct, size: buf.byteLength, n: 0, at: Date.now(), by: EMAIL, st: "d1p"})
          .then(function(){ return d1Put(id, new Blob([buf], {type: ct})); })
          .then(function(){ return meta.set({st: "d1"}, {merge: true}); }).then(done)
          .catch(function(){ return oldWay(); });
      }); });
    },
    list: function(){ return wsRoot().collection("blob").get().then(function(q){ var used = 0, a = q.docs.map(function(d){ var m = d.data(); used += m.size || 0; return {id: d.id, url: "/_blob/" + d.id, contentType: m.ct, sizeBytes: m.size}; }); return {assets: a, usage: {bytes: used}}; }); },
    "delete": function(id){ var r = wsRoot(); return r.collection("blob").doc(id).get().then(function(d){ var n = d.exists ? (d.data().st === "d1" && !d.data().n ? 0 : d.data().n || 1) : 0, ps = []; for(var i = 0; i < n; i++) ps.push(r.collection("blobc").doc(id + "_" + i).delete()); return Promise.all(ps).then(function(){ return r.collection("blob").doc(id).delete(); }); }); }
  };
}
// make <img src="/_blob/..."> and fetch("/_blob/...") work from the company storage (main page and the Inspection Summary frame)
function hookWin(w){
  if(!w || w.__yqiHooked) return; try{ w.__yqiHooked = true; }catch(e){ return; }
  var of = w.fetch;
  if(of) w.fetch = function(u, o){ var id = blobId(typeof u === "string" ? u : u && u.url); if(id) return getBlob(id).then(function(b){ return new Response(b, {status: 200, headers: {"content-type": b.type}}); }, function(){ return new Response("", {status: 404}); }); return of.apply(this, arguments); };
  function fix(root){
    try{
      (root.querySelectorAll ? root.querySelectorAll("img[src*='/_blob/'],source[src*='/_blob/'],video[src*='/_blob/']") : []).forEach(function(im){
        var id = blobId(im.getAttribute("src")); if(!id) return; im.__yb = id; im.setAttribute("data-u", "/_blob/" + id);
        if(BLOBU[id]){ im.src = BLOBU[id]; return; } im.removeAttribute("src");
        if(im.tagName === "IMG") lazyImg(im, id); else blobUrl(id).then(function(u){ im.src = u; }).catch(function(){});
      });
    }catch(e){}
  }
  var mo = new w.MutationObserver(function(list){ list.forEach(function(m){ if(m.type === "attributes") fix(m.target.parentNode || w.document); else m.addedNodes.forEach(function(n){ if(n.nodeType === 1){ fix(n.parentNode || n); } }); }); });
  function start(){ fix(w.document); mo.observe(w.document.documentElement, {subtree: true, childList: true, attributes: true, attributeFilter: ["src"]}); }
  if(w.document.readyState === "loading") w.document.addEventListener("DOMContentLoaded", start); else start();
}
var DBX = null; function makeDbOnce(){ return DBX || (DBX = makeDb()); }
function installClaude(){
  var DBO = makeDbOnce(), ASO = makeAssets(), DLO = {save: function(o){ try{ saveBlob(o.filename || "download", o.data); return Promise.resolve(); }catch(e){ return Promise.reject(e); } }};
  window.claude = {use: function(n){ if(n === "db") return Promise.resolve(DBO); if(n === "downloads") return Promise.resolve(DLO); if(n === "assets") return Promise.resolve(ASO); return Promise.resolve(null); }};
  window.__yqiBlobs = {getBlob: getBlob, blobUrl: blobUrl};
  hookWin(window);
}

// ---------- open a workspace and start the app ----------
function openWs(w){
  if(w && w.id === "_all" && FS && !lockOk() && HOMEON) return lockMsg("Inspection Summary");
  try{ performance.mark("yq-openws"); }catch(e){}
  WS = w.id; WSNAME = w.name; ROLE = w.role; lsSet(LSK, WS); ssSet("yqi_cur", WS);
  if(WS !== "_all"){ EARLY = false; if(HOMEON) showHome(false); if(HASALL) try{ YQBACK.onGesture(function(){ lsSet(LSK, "_all"); ssSet("yqi_cur", ""); showGate('<h1>Opening all customers…</h1>'); location.reload(); }, "ws"); }catch(e){} }
  showGate('<h1>Opening ' + esc(WSNAME) + '…</h1><div class="sub">' + esc(EMAIL) + '</div><div id="yqMsg" class="msg"></div>');
  Promise.all([FS.collection("ws").doc(WS).collection("seed").get(), pickIsRoot()]).then(function(a){
    var sd = {}; a[0].docs.forEach(function(d){ sd[d.id] = dec(d.data().v); });
    window.__SEED = sd; window.__YQI_WS = {id: WS, name: WSNAME, role: ROLE, email: EMAIL, logo: WS === "_all" ? "" : logoUrl(WSNAME)};
  }).then(function(){ try{ performance.mark("yq-run"); }catch(e){} installClaude(); hideGate(); pill(); try{ pingWatch(); }catch(e){} startCustUi(); if(WS === "_all"){ startHome(); } else { document.body.classList.add("yqapp"); runApp(); goDirect(); qcApp(); } }).catch(function(e){ msg(errTxt(e), 1); });
}
function pill(){
  var p = document.createElement("div"); p.id = "yqiPill";
  if(WS === "_all" && HASALL) return;
  var go = function(){ if(WS === "_all"){ if(YQBACK.has("is")) YQBACK.back(); else showHome(true); return; } try{ YQBACK.killTag("ws"); }catch(e){} lsSet(LSK, HASALL ? "_all" : ""); ssSet("yqi_cur", ""); location.reload(); };
  // customer pages: the way back lives in the left menu (no small floating button)
  if(WS !== "_all"){ var lbl = HASALL ? ["‹ YQI Home", "‹ YQI"] : ["‹ Switch customer", "‹ Switch"], qd = 0, put = function(){ qd = 0; var n = document.querySelector(".nav"); if(!n || n.querySelector(".yqAllB")) return; var b = document.createElement("button"); b.type = "button"; b.className = "xl yqAllB"; b.innerHTML = '<span class="xf">' + lbl[0] + '</span><span class="xs">' + lbl[1] + '</span>'; b.onclick = function(e){ e.preventDefault(); e.stopPropagation(); go(); }; var gh = n.querySelector('[data-a="gohome"]'); if(gh) n.insertBefore(b, gh); else n.appendChild(b); };
    var st2 = document.createElement("style"); st2.textContent = ".nav .yqAllB{color:#a6dd5e!important;font-weight:800!important}.nav .yqAllB:hover{background:rgba(166,221,94,.12)!important}@media(max-width:899px){.nav .yqAllB{order:-1;flex:none!important;padding:0 8px!important}.nav [data-a=gohome]{display:none!important}body.yqapp #tlf{bottom:calc(74px + env(safe-area-inset-bottom,0px))!important}}"; document.head.appendChild(st2);
    put(); new MutationObserver(function(){ if(!qd){ qd = 1; requestAnimationFrame(put); } }).observe(document.body, {childList: true, subtree: true}); return; }
  p.innerHTML = '<a id="yqSw">‹ ' + (HASALL ? "Home" : "Switch customer") + '</a>';
  document.body.appendChild(p);
  $("yqSw").onclick = function(){ if(WS === "_all"){ if(YQBACK.has("is")) YQBACK.back(); else showHome(true); return; } try{ YQBACK.killTag("ws"); }catch(e){} lsSet(LSK, HASALL ? "_all" : ""); ssSet("yqi_cur", ""); location.reload(); };

}
var started = false;
function runApp(){
  if(started) return; started = true;
  if(!ISED){ try{ document.body.classList.add("yqro"); var st = document.createElement("style"); st.textContent = "body.yqro [data-a=del],body.yqro [data-a=save],body.yqro [data-a=rpass],body.yqro [data-a=rundo],body.yqro [data-a=cfgsave],body.yqro [data-a=xssave],body.yqro [data-a=xsdel],body.yqro [data-a=sprs],body.yqro [data-a=sprm],body.yqro [data-a=slrm],body.yqro [data-a=slrestore],body.yqro [data-a=sladd],body.yqro [data-a=shrm],body.yqro [data-a=shrestore],body.yqro [data-a=sfsave],body.yqro [data-a=ptrm],body.yqro [data-a=ordseed],body.yqro [data-a=ordsave],body.yqro [data-a=ordnew],body.yqro [data-a=oesave],body.yqro [data-a=oedit],body.yqro [data-a=obulksave],body.yqro [data-a=lnkadd],body.yqro [data-a=lastundo],body.yqro [data-a=pldel],body.yqro [data-a=plsub],body.yqro input[type=file]{display:none!important}"; document.head.appendChild(st); }catch(e){} }
  var list = [].slice.call(document.querySelectorAll('script[type="text/yqi"]'));
  var li = 0; (function next(){ if(li >= list.length){ try{ window.dispatchEvent(new Event("resize")); }catch(e){} setTimeout(function(){ window.__yqIsOpening = 0; }, 1500); return; }
    var s = list[li++], n = document.createElement("script"), u = s.getAttribute("data-src");
    if(u){ n.src = u; n.async = false; n.onload = next; n.onerror = function(){ showGate('<h1>No internet?</h1><div class="sub">Part of YQI could not load.</div><button onclick="location.reload()">Try again</button>'); }; s.parentNode.replaceChild(n, s); }
    else { n.text = s.text; s.parentNode.replaceChild(n, s); next(); } })();
}

// ---------- boot ----------
function boot(){
  try{ yqIntro(); }catch(e){ try{ console.warn("intro", e); }catch(_){} }
  var BT = (location.search.match(/[?&]buyer=([a-z0-9]{10,40})/) || [])[1]; if(BT){ buyerBoot(BT); return; }
  if(/PASTE_/.test(FIREBASE_CONFIG.apiKey + FIREBASE_CONFIG.projectId)){
    showGate('<h1>Setup needed</h1><div class="sub">This file does not have the Firebase settings yet. Open the file in a text editor, find <b>FIREBASE_CONFIG</b> near the top, and paste the values from Firebase console → Project settings → Your apps.</div>'); return;
  }
  showGate('<h1>YQI</h1><div class="sub">Starting…</div>');
  // coming back to the front page in the same tab: show the saved copy at once, live data follows
  try{ var lc0 = JSON.parse(lsGet("yqi_lc") || "null"), cur0 = ssGet("yqi_cur");
    if(lc0 && lc0.v === 2 && (lc0.lv === "qa" || lc0.lv === "auth") && lc0.email && (!cur0 || cur0 === "_all") && lsGet("yqi_admin") !== "1" && !yqVa()){
      EMAIL = lc0.email; OWNER = EMAIL === OWNER_EMAIL; CLIST = lc0.list.filter(function(w){ return w.id !== "_all"; }); HASALL = true;
      // the access list this device read last time, so hidden modules stay hidden until the live list is read
      try{ var lv0 = JSON.parse(lsGet("yqi_lvc") || "null"); if(lv0 && lv0.e === EMAIL && lv0.L && lv0.L.m){ LEVELS = Object.assign({m: {}, mg: [], cu: {}, rj: {}, cw: {}, du: {}, rl: {}, hx: {}}, lv0.L); EDITORS = lv0.ed || []; LOCKS = lv0.lk || []; ISED = OWNER || EDITORS.indexOf(EMAIL) >= 0; LV = lvOf(EMAIL); } }catch(e){}
      var fc0 = null; try{ fc0 = JSON.parse(lsGet("yqi_frc") || "null"); }catch(e){}
      if(fc0 && fc0.email === EMAIL && FRONT){ EARLY = true; hideGate(); showHome(true); }
      hcLoad().then(function(o){ if(!o || started || (WS && WS !== "_all")) return; EARLY = true; if(gate.style.display !== "none" && /<h1>(YQI|Loading…|Opening)/.test(gate.innerHTML)) hideGate(); showHome(true); }); }
  }catch(e){ try{ console.warn("YQI early start", e); }catch(_){} }
  try{ if(!lsGet("yqi_cc2") && window.indexedDB){ indexedDB.deleteDatabase("firestore/[DEFAULT]/" + FIREBASE_CONFIG.projectId + "/main"); lsSet("yqi_cc2", "1"); } }catch(e){}
  Promise.all(SDK.slice(0, 1).map(loadJs)).then(function(){ return Promise.all(SDK.slice(1).map(loadJs)); }).then(function(){
    firebase.initializeApp(FIREBASE_CONFIG);
    AUTH = firebase.auth(); FS = firebase.firestore(); auditHook(); yqNetHook(); try{ yqVaHook(); }catch(e){}
    try{ FS.settings({ignoreUndefinedProperties: true, merge: true}); }catch(e){}
    // device copy of the database is ON by default (Firebase free plan: re-opening YQI reads only what changed, not every record again).
    // capped at 60 MB so it cannot grow big with photos; a user can still turn it off in the menu (yqi_off = "0").
    if(/[?&]offline=1/.test(location.search) || window.YQNATIVE || lsGet("yqi_off") !== "0"){ try{ FS.settings({ignoreUndefinedProperties: true, merge: true, cacheSizeBytes: 60 * 1048576}); }catch(e){} try{ FS.enablePersistence({synchronizeTabs: true}).then(function(){ window.YQPERSIST = 1; try{ yqNetPaint(); }catch(e){} }).catch(function(){}); }catch(e){} }
    AUTH.onAuthStateChanged(function(u){
      if(started){ if(!u) location.reload(); return; }
      if(!u){ lsSet("yqi_lc", ""); try{ localStorage.removeItem("yqi_frc"); }catch(e){} try{ if(window.yqApkBootOff) yqApkBootOff(); }catch(e){} return loginScreen(); }
      if(!u.emailVerified) return verifyScreen(u);
      if(lsGet("yqi_admin") === "1"){ lsSet("yqi_admin", ""); EMAIL = String(u.email).toLowerCase(); return listMyWs().then(function(){ OWNER ? adminScreen() : afterLogin(u); }); }
      afterLogin(u); setTimeout(function(){ yqPwTempCheck(u); }, 2500); setTimeout(function(){ try{ if(window.yqApiPull) window.yqApiPull(true); }catch(e){} }, 9000);
    });
  }).catch(function(e){ showGate('<h1>No internet?</h1><div class="sub">' + esc(e.message) + '</div><button onclick="location.reload()">Try again</button>'); });
}
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
setTimeout(function(){ try{ needXlsx().catch(function(){}); }catch(e){} }, 3000);
// a newer YQI was published: every open screen checks version.json and shows an alert with a Refresh button
(function(){ var V = "20261227-135053", base = location.pathname.replace(/[^\/]*$/, ""), shown = "", snooze = 0;
  // the page's own version = the newest of V and the ?v= stamp index.html put on app.js (a release that only changed other files still stamps index.html and version.json together)
  try{ [].slice.call(document.querySelectorAll('script[src*="app.js?v="]')).forEach(function(sc){ var m = /[?&]v=(\d{8}-\d{6})/.exec(sc.getAttribute("src") || ""); if(m && m[1] > V) V = m[1]; }); }catch(e){}
  // just refreshed to a version: never ask again for that same version on this device (no endless Refresh loop)
  var DONE = ""; try{ var mnc = /[?&]nc=([^&#]+)/.exec(location.search); if(mnc){ DONE = decodeURIComponent(mnc[1]); localStorage.setItem("yqi_upd_done", DONE); } else DONE = localStorage.getItem("yqi_upd_done") || ""; }catch(e){}
  window.YQI_VER = V;
  try{ if(/[?&]nc=/.test(location.search)) history.replaceState(history.state, "", location.pathname + location.hash); }catch(e){}
  function refresh(nv){ var go = function(){ location.replace(base + "?nc=" + encodeURIComponent(nv || Date.now())); };
    var jobs = []; try{ if(window.caches) jobs.push(caches.keys().then(function(ks){ return Promise.all(ks.filter(function(k){ return /^yqi-page-/.test(k); }).map(function(k){ return caches.delete(k); })); })); }catch(e){}
    try{ if(navigator.serviceWorker) jobs.push(navigator.serviceWorker.getRegistration().then(function(r){ return r && r.update(); })); }catch(e){}
    Promise.race([Promise.all(jobs), new Promise(function(r){ setTimeout(r, 2500); })]).then(go, go); }
  function show(nv){ if(document.getElementById("yqUpd") || Date.now() < snooze) return; if(window.__yqBusy){ setTimeout(function(){ show(nv); }, 5000); return; } shown = nv;
    if(!document.getElementById("yqUpdCss")){ var st = document.createElement("style"); st.id = "yqUpdCss"; st.textContent = "@keyframes yqUpIn{from{transform:translate(-50%,-140%);opacity:0}to{transform:translate(-50%,0);opacity:1}}@keyframes yqUpGlow{0%,100%{box-shadow:0 18px 50px rgba(0,0,0,.45),0 0 0 0 rgba(182,243,106,.45)}50%{box-shadow:0 18px 50px rgba(0,0,0,.45),0 0 0 10px rgba(182,243,106,0)}}@keyframes yqUpSpin{to{transform:rotate(360deg)}}#yqUpd{position:fixed;left:50%;top:calc(14px + env(safe-area-inset-top,0px));transform:translate(-50%,0);z-index:2147483646;width:min(560px,calc(100vw - 24px));display:flex;align-items:center;gap:14px;padding:14px 14px 14px 16px;border-radius:20px;background:linear-gradient(135deg,rgba(24,40,16,.97),rgba(10,18,9,.97));color:#eef5ea;border:1px solid rgba(182,243,106,.45);font:500 13.5px/1.35 Inter,Manrope,system-ui,sans-serif;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);animation:yqUpIn .5s cubic-bezier(.2,.9,.3,1.2),yqUpGlow 2.4s ease-in-out .6s infinite}#yqUpd .ic{flex:none;width:42px;height:42px;border-radius:14px;display:grid;place-items:center;background:linear-gradient(135deg,#d7ff9e,#7fcf3a);color:#10240a;font-size:22px;font-weight:900}#yqUpd .ic i{display:block;font-style:normal;animation:yqUpSpin 3s linear infinite}#yqUpd .tx{flex:1;min-width:0}#yqUpd .tx b{display:block;font:800 15px Inter Tight,Inter,system-ui,sans-serif;margin-bottom:2px}#yqUpd .tx span{color:#a9b8a2;font-size:12.5px}#yqUpd .go{flex:none;border:0;border-radius:12px;padding:11px 16px;background:linear-gradient(135deg,#d7ff9e,#8fd14f);color:#10240a;font:800 14px Inter,system-ui,sans-serif;cursor:pointer}#yqUpd .go:disabled{opacity:.7}#yqUpd .x{flex:none;border:0;background:none;color:#8e9c88;font:700 20px system-ui;cursor:pointer;padding:4px 6px}@media(max-width:520px){#yqUpd{flex-wrap:wrap}#yqUpd .tx{flex:1 1 calc(100% - 100px)}#yqUpd .go{flex:1 1 100%;order:5}}"; document.head.appendChild(st); }
    var b = document.createElement("div"); b.id = "yqUpd"; b.setAttribute("role", "alert"); b.innerHTML = '<div class="ic"><i>↻</i></div><div class="tx"><b>New version of YQI is ready</b><span>Tap Refresh to get the latest features. Your saved data stays as it is.</span></div><button class="x" aria-label="Later">×</button><button class="go">Refresh now</button>'; document.body.appendChild(b);
    b.querySelector(".go").onclick = function(){ this.disabled = true; this.textContent = "Updating…"; refresh(nv); };
    b.querySelector(".x").onclick = function(){ snooze = Date.now() + 10 * 60e3; b.remove(); }; }
  function check(){ if(V.indexOf("__") === 0 && !window.__yqVerTest) return; if(/staging/.test(location.pathname) && !window.__yqVerTest) return; try{ fetch(base + "version.json?t=" + Date.now(), {cache: "no-store"}).then(function(r){ return r.ok ? r.json() : null; }).then(function(j){ if(j && j.v && j.v !== (window.__yqVerTest || V) && (window.__yqVerTest || (!(j.v <= V) && j.v !== DONE))) show(j.v); }).catch(function(){}); }catch(e){} }
  window.yqVerCheck = check; setTimeout(check, 3000); setInterval(check, 90000);
  document.addEventListener("visibilitychange", function(){ if(!document.hidden) check(); }); window.addEventListener("focus", check); window.addEventListener("online", check);
  try{ if(navigator.serviceWorker) navigator.serviceWorker.addEventListener("message", function(e){ if(e.data && e.data.yqiUpdate) check(); }); }catch(e){}
})();
})();

;(function(){ try{ var go = function(){ try{ if(!window.YQLV || localStorage.getItem("yqiFloor") || /^(qa|qc)$/.test(window.YQLV || "") || (navigator.connection && navigator.connection.saveData)) return; }catch(e){} [].slice.call(document.querySelectorAll('script[type="text/yqi"][data-src]')).forEach(function(s){ try{ fetch(s.getAttribute("data-src")).catch(function(){}); }catch(e){} }); };
  var t = function(){ if(window.requestIdleCallback) requestIdleCallback(go, {timeout: 4000}); else go(); }; if(document.readyState === "complete") setTimeout(t, 3500); else addEventListener("load", function(){ setTimeout(t, 3500); }); }catch(e){} })();

// ----- Screen size: on a computer everything is drawn a bit smaller so more fits on the screen (Settings › Screen size) -----
function yqZoomLvl(){ var v = ""; try{ v = localStorage.getItem("yqi_zoom") || ""; }catch(e){} return v === "normal" || v === "small" ? v : "compact"; }
function yqZoomName(){ return {compact: "Medium", small: "Small", normal: "Large"}[yqZoomLvl()]; } // same names as Settings › Look
function yqZoomF(){ if(Math.min(screen.width || 9999, window.outerWidth || 9999) < 900) return 1; return {compact: .85, small: .75, normal: 1}[yqZoomLvl()]; }
function yqZoomApply(){ var z = yqZoomF(), set = function(d){ try{ if(d && d.documentElement && d.documentElement.style.zoom !== String(z)) d.documentElement.style.zoom = z === 1 ? "" : String(z); d.documentElement.style.setProperty("--yqz", String(z)); d.documentElement.classList.toggle("yqzm", z !== 1);
    if(!d.getElementById("yqZmCss")){ var st = d.createElement("style"); st.id = "yqZmCss"; st.textContent = "html.yqzm #app.insp{height:calc(100dvh / var(--yqz,1))!important}html.yqzm #yqFront .yf-rail{height:calc(100vh / var(--yqz,1))!important;max-height:none!important}html.yqzm #yqWst.tgx .tgsd{height:calc(100vh / var(--yqz,1))!important}html.yqzm .pcR{max-height:calc((100vh - 120px) / var(--yqz,1))!important}html.yqzm #yqHome .smenu{max-height:calc((100vh - 80px) / var(--yqz,1))!important}html.yqzm #yqiGate .bx.su{max-height:calc((100dvh - 32px) / var(--yqz,1))!important}html.yqzm #yqFront .yf-side{max-height:none}"; d.head.appendChild(st); } }catch(e){} };
  set(document); } // pages inside frames scale with the main page, so they are not zoomed again
window.yqZoomApply = yqZoomApply; try{ yqZoomApply(); window.addEventListener("resize", yqZoomApply); }catch(e){}

// ----- Computer: every screen uses the full width (no empty side bands); printable reports keep their paper size -----
(function(){ try{ if(document.getElementById("yqFitPc")) return; var st = document.createElement("style"); st.id = "yqFitPc";
  st.textContent = "@media (min-width:1000px){html body #yqSh .ycpBody,html body #yqSh .ycpBody:has(> #yqRpB .ilW.pcOn),html body #yqSh .ycpBody:has(> #yqRpB){max-width:none!important;padding:16px 22px 40px!important}html body #yqHome .hw{max-width:none!important;padding:14px 22px 60px!important}html body #yqCD .cw{max-width:none!important;padding:0 22px 50px!important}html body #yqWst .wm,html body #yqWst.tgx .wm,html body #yqWst.tgy .wm{max-width:none!important;padding:18px 22px 40px!important;margin:0!important}html body .qpW,html body .tbW,html body .ilW,html body .rqW,html body .qlW,html body #yqSh .qlW,html body .ctW,html body #yqBuy .w,html body .ilW.pcOn{max-width:none!important}html body #yqWst .wcmp .wct{max-width:none!important}html body .ivX,html body #yqSh #yqRpB > .ivX,html body #yqSh #yqRpB > .trW,html body #yqSh #yqRpB > div:not(.rrBar):not(.dsr):not(.paW){max-width:none!important}html body #yqYC .p{width:100%!important}}input[type=date]::-webkit-calendar-picker-indicator{opacity:1!important;display:block!important;cursor:pointer}@media (min-width:1000px){#app.insp>.devby{display:none!important}}";
  (document.head || document.documentElement).appendChild(st); }catch(e){} })();
// ----- Temporary password set by the owner: on the first login the user keeps it or chooses a new one -----
function yqPwTempCheck(u){ try{ if(!u || !window.firebase) return; var ref = firebase.firestore().collection("people").doc(u.uid);
  ref.get().then(function(d){ if(!d.exists || !d.data().pwTemp) return;
    yqAsk("Your password was set by the owner. Keep this password, or choose your own now?", {title: "Your password", ok: "Choose my own", cancel: "Keep this one"}).then(function(ch){
      if(!ch) return ref.set({pwTemp: false}, {merge: true});
      var ask = function(){ return yqAsk("New password (at least 6 characters)", {title: "Choose your password", input: "", ok: "Save"}).then(function(np){ if(np == null || np === false) return ref.set({pwTemp: false}, {merge: true}); np = String(np); if(np.length < 6){ return yqAsk("Too short — use at least 6 characters.", {title: "Password", alert: 1}).then(ask); }
        return u.updatePassword(np).then(function(){ return ref.set({pwTemp: false}, {merge: true}); }).then(function(){ yqAsk("Saved. Use this password from now on.", {title: "Password changed", alert: 1}); }).catch(function(e){ yqAsk("Could not change it: " + (e && e.message || e) + " — sign out and in again with the temporary password, then try.", {title: "Not changed", alert: 1}); }); }); };
      return ask(); }); }).catch(function(){}); }catch(e){} }
// ----- Owner: give a user a temporary password (set by the YQI admin job within about 5 minutes) -----
window.yqTempPw = function(who){ var me = firebase.auth().currentUser; if(!me) return;
  (who ? Promise.resolve(who) : yqAsk("Email of the person (exactly as they log in)", {title: "Temporary password", input: "", ok: "Next"})).then(function(em){ em = String(em || "").trim().toLowerCase(); if(!em || em === "false") return; if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return yqAsk("That is not an email address.", {title: "Temporary password", alert: 1});
    return yqAsk("Temporary password for " + em + " (at least 6 characters). Tell it to them yourself; on their next login the app asks them to keep it or choose their own.", {title: "Temporary password", input: "", ok: "Set password"}).then(function(pw){ pw = String(pw || ""); if(!pw || pw === "false") return; if(pw.length < 6) return yqAsk("Too short — use at least 6 characters.", {title: "Temporary password", alert: 1});
      return firebase.firestore().collection("people").doc(me.uid).collection("pwReq").add({email: em, pw: pw, st: "new", at: Date.now()}).then(function(ref){
        yqAsk("Done. The password is set for " + em + " within about 5 minutes. You will get a message here when it is ready.", {title: "Temporary password", alert: 1});
        var un = ref.onSnapshot(function(d){ var x = d.data() || {}; if(x.st === "done"){ un(); yqAsk("Ready: " + em + " can now log in with the temporary password.", {title: "Temporary password", alert: 1}); } else if(x.st === "err"){ un(); yqAsk("Could not set it for " + em + ": " + (x.err || "error"), {title: "Temporary password", alert: 1}); } }); }); }); }).catch(function(e){ yqAsk(String(e && e.message || e), {title: "Temporary password", alert: 1}); }); };
