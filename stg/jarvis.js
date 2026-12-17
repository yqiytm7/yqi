// ===== Jarvis: YQI's built-in AI assistant (RAG + agentic tools + voice) =====
// Loaded on every screen (see index.html). Talks to a free Cloudflare Worker backend
// (see /cf-worker) - no Firebase Blaze plan or card required. Voice output uses the
// browser's own free speech synthesis (no Cloud Text-to-Speech, which needs billing).
// Visible only to staff accounts (qc/qa/auth - same gate as the rest of the app's
// company data), matching the backend's own role check.
(function () {
  "use strict";
  // Deployed Cloudflare Worker backend URL (see /cf-worker and docs/JARVIS-SETUP.md).
  // Can still be overridden at runtime via window.JARVIS_WORKER_URL if needed.
  var WORKER_URL = window.JARVIS_WORKER_URL || "https://yqi-jarvis.yqi-ytm7.workers.dev";

  var SETTINGS = { voiceURI: "", languageCode: "ur-PK", micLang: "ur-PK", speakingRate: 1, pitch: 0, autoSpeak: true, natural: true, gvoice: "Charon" };
  var AN = "Altron"; // assistant name (also the wake word)
  var WAKE_NAMES = { jarvis: "jarvis|jarwis|jervis|jaarvis|جاروس|جارویس|جاروِس|جاروز|جارس", altron: "altron|ultron|aal tron|al tron|ul tron|ultra on|ultraun|altran|alton|ultran|ultra on|الٹرون|آلٹرون|اولٹرون|الٹران|الٹرن" };
  function wakeRe() { var k = AN.toLowerCase(); return new RegExp("(" + (WAKE_NAMES[k] || k) + ")", "i"); }
  var GREETED = false, VOICE_MODE = false, AUDIO = null, PENDING_DO = null, PLAN_TEXT = "", DONE = [];
  var HISTORY = [], OPEN = false, BUSY = false, SETTINGS_LOADED = false;
  var RECOG = null, LISTENING = false, SPEAKING = false;
  var ALERTS = [], PENDING = [];
  var SID = "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  function ready() {
    var u = null; try { u = window.firebase && firebase.apps && firebase.apps.length && firebase.auth && firebase.auth().currentUser; } catch (e) { u = null; }
    return !!(u && u.email && typeof window.YQLV !== "undefined");
  }
  function staffOK() {
    var lv = window.YQLV || "";
    return lv === "auth" || lv === "qa" || lv === "qc";
  }

  // Calls the free Cloudflare Worker backend, authenticated with the user's own
  // Firebase ID token (the Worker verifies it itself - no Admin SDK/service account
  // needed on this side).
  function call(route, body) {
    return firebase.auth().currentUser.getIdToken().then(function (idToken) {
      return fetch(WORKER_URL.replace(/\/$/, "") + route, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: "Bearer " + idToken },
        body: JSON.stringify(body || {}),
      });
    }).then(function (res) {
      return res.json().then(function (data) {
        if (!res.ok) throw new Error(data && data.error || ("HTTP " + res.status));
        return data;
      });
    });
  }

  // ---------------------------------------------------------------- styles
  var CSS = "" +
    "#jvOrb{position:fixed;z-index:2147483646;right:16px;bottom:calc(86px + env(safe-area-inset-bottom,0px));width:58px;height:58px;border-radius:50%;background:radial-gradient(circle at 30% 30%,#9BE58A,#3D6B22 70%);box-shadow:0 6px 20px rgba(17,30,24,.35);border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;color:#fff;font-size:26px}" +
    "@media(min-width:900px){#jvOrb{bottom:24px;right:28px}}" +
    "#jvOrb .jvBadge{position:absolute;top:-2px;right:-2px;min-width:18px;height:18px;border-radius:9px;background:#D64545;color:#fff;font:700 10.5px/18px Manrope,sans-serif;text-align:center;padding:0 4px}" +
    "#jvOrb.listening{animation:jvPulse 1.2s infinite}#jvOrb.speaking{animation:jvPulse .6s infinite}" +
    "@keyframes jvPulse{0%{box-shadow:0 0 0 0 rgba(155,229,138,.6)}100%{box-shadow:0 0 0 18px rgba(155,229,138,0)}}" +
    "#jvPanel{position:fixed;z-index:2147483647;right:0;bottom:0;left:0;top:0;background:rgba(10,20,14,.35);display:flex;align-items:flex-end;justify-content:flex-end}" +
    "#jvPanel .jvBox{background:var(--bg,#F4F2EB);width:100%;max-width:420px;height:100%;max-height:100%;display:flex;flex-direction:column;box-shadow:-8px 0 30px rgba(0,0,0,.2);font-family:Manrope,sans-serif}" +
    "@media(min-width:900px){#jvPanel{align-items:stretch}#jvPanel .jvBox{margin:16px;height:calc(100% - 32px);border-radius:18px;overflow:hidden}}" +
    "#jvPanel .jvHead{background:var(--hero,#0C1A14);color:#fff;padding:14px 16px;display:flex;align-items:center;gap:10px}" +
    "#jvPanel .jvHead b{font-size:16px;flex:1}#jvPanel .jvHead button{background:transparent;border:none;color:#cfe8d4;font-size:20px;cursor:pointer;padding:4px 8px}" +
    "#jvTabs{display:flex;border-bottom:1px solid var(--line,#E4E1D6);background:var(--card,#fff)}" +
    "#jvTabs button{flex:1;border:none;background:transparent;padding:10px 4px;font:600 12.5px Manrope;color:var(--mut,#6E7B73);cursor:pointer;border-bottom:2px solid transparent}" +
    "#jvTabs button.on{color:var(--acc,#3D6B22);border-color:var(--acc,#3D6B22)}" +
    "#jvBody{flex:1;overflow:auto;padding:12px 14px;background:var(--bg,#F4F2EB)}" +
    ".jvMsg{margin:8px 0;max-width:88%;padding:9px 12px;border-radius:14px;font-size:13.5px;line-height:1.4;white-space:pre-wrap}" +
    ".jvMsg.me{margin-left:auto;background:var(--acc,#3D6B22);color:#fff;border-bottom-right-radius:4px}" +
    ".jvMsg.ai{background:var(--card,#fff);border:1px solid var(--line,#E4E1D6);border-bottom-left-radius:4px}" +
    ".jvMsg.sys{background:var(--nvb,#E7EDF1);color:var(--nvc,#4E6274);font-size:12px;text-align:center;max-width:100%}" +
    ".jvCard{background:var(--card,#fff);border:1px solid var(--line,#E4E1D6);border-radius:12px;padding:10px 12px;margin:8px 0;font-size:13px}" +
    ".jvCard b{display:block;margin-bottom:4px}.jvCard .jvRow{display:flex;gap:8px;margin-top:8px}" +
    ".jvCard button{flex:1;border:none;border-radius:8px;padding:8px;font:700 12.5px Manrope;cursor:pointer}" +
    ".jvCard .ok{background:var(--acc,#3D6B22);color:#fff}.jvCard .no{background:var(--rdb,#F8E4DF);color:var(--rdc,#A63D2A)}" +
    ".jvAlert{border-left:3px solid var(--nvc,#4E6274)}.jvAlert.warning{border-color:var(--amc,#92620F)}.jvAlert.critical{border-color:var(--rdc,#A63D2A)}" +
    "#jvInputRow{display:flex;gap:8px;padding:10px 12px;border-top:1px solid var(--line,#E4E1D6);background:var(--card,#fff)}" +
    "#jvInputRow input{flex:1;border:1px solid var(--line,#E4E1D6);border-radius:20px;padding:0 14px;height:40px;font-size:14px}" +
    "#jvInputRow button{width:40px;height:40px;border-radius:50%;border:none;background:var(--acc,#3D6B22);color:#fff;font-size:17px;cursor:pointer}" +
    "#jvInputRow button.mic.on{background:#D64545}" +
    "#jvSettings .lbl{display:block;font:600 11px Manrope;color:var(--mut,#6E7B73);text-transform:uppercase;letter-spacing:.08em;margin:14px 0 6px}" +
    "#jvSettings select,#jvSettings input[type=range]{width:100%}" +
    "#jvSettings .jvVoiceRow{display:flex;align-items:center;gap:8px;padding:8px;border:1px solid var(--line,#E4E1D6);border-radius:10px;margin-bottom:6px}" +
    "#jvSettings .jvVoiceRow button{border:none;background:var(--okb,#E3F0E8);color:var(--okc,#256B4B);border-radius:8px;padding:6px 10px;font-weight:700;cursor:pointer}" +
    ".jvDot{width:7px;height:7px;border-radius:50%;background:#9aa49a;display:inline-block;margin:0 1px;animation:jvBlink 1s infinite}" +
    ".jvDot:nth-child(2){animation-delay:.2s}.jvDot:nth-child(3){animation-delay:.4s}" +
    "@keyframes jvBlink{0%,80%,100%{opacity:.25}40%{opacity:1}}";

  function injectCss() {
    if ($("jvCss")) return;
    var s = document.createElement("style"); s.id = "jvCss"; s.textContent = CSS; document.head.appendChild(s);
  }

  // ---------------------------------------------------------------- orb + panel
  function badgeCount() {
    var uid = firebase.auth().currentUser && firebase.auth().currentUser.uid;
    var unread = ALERTS.filter(function (a) { return !(a.read && uid && a.read[uid]); }).length + PENDING.length + jobsGet().filter(function (j) { return !j.seen; }).length;
    return unread;
  }
  function renderOrb() {
    var orb = $("jvOrb"); if (!orb) return;
    orb.classList.toggle("listening", LISTENING);
    orb.classList.toggle("speaking", SPEAKING);
    var n = badgeCount();
    var badge = orb.querySelector(".jvBadge");
    if (n > 0) {
      if (!badge) { badge = document.createElement("span"); badge.className = "jvBadge"; orb.appendChild(badge); }
      badge.textContent = n > 9 ? "9+" : n;
    } else if (badge) badge.remove();
  }

  function buildOrb() {
    if ($("jvOrb")) return;
    var b = document.createElement("button");
    b.id = "jvOrb"; b.title = AN + " - YQI assistant"; b.innerHTML = "✦";
    b.onclick = function () { if (VOPEN) closeVoice(); else if (OPEN) closePanel(); else openVoice(); };
    document.body.appendChild(b);
  }

  var TAB = "chat";
  function togglePanel() { OPEN ? closePanel() : openPanel(); }
  function openPanel() {
    OPEN = true;
    loadSettings();
    var o = document.createElement("div"); o.id = "jvPanel";
    o.innerHTML =
      '<div class="jvBox">' +
      '<div class="jvHead"><span style="font-size:20px">✦</span><b>' + AN + '</b><button data-vo title="Voice mode">🎙</button><button data-x title="Close">✕</button></div>' +
      '<div id="jvTabs">' +
      '<button data-t="chat" class="on">Chat</button>' +
      '<button data-t="alerts">Alerts</button>' +
      '<button data-t="approve">Approvals</button>' +
      '<button data-t="settings">Voice &amp; settings</button>' +
      "</div>" +
      '<div id="jvBody"></div>' +
      '<div id="jvInputRow"><button class="mic" data-mic title="Speak">🎤</button><input id="jvInput" placeholder="' + AN + ' se poochein ya kaam bolein…"><button data-send title="Send">➤</button></div>' +
      "</div>";
    document.body.appendChild(o);
    o.addEventListener("click", function (e) { if (e.target === o) closePanel(); });
    o.querySelector("[data-x]").onclick = closePanel;
    o.querySelector("[data-vo]").onclick = function () { closePanel(); openVoice(); };
    o.querySelectorAll("#jvTabs button").forEach(function (btn) {
      btn.onclick = function () { TAB = btn.getAttribute("data-t"); o.querySelectorAll("#jvTabs button").forEach(function (x) { x.classList.toggle("on", x === btn); }); render(); };
    });
    o.querySelector("[data-send]").onclick = sendText;
    o.querySelector("#jvInput").addEventListener("keydown", function (e) { if (e.key === "Enter") sendText(); });
    o.querySelector("[data-mic]").onclick = toggleMic;
    render();
    renderOrb();
    greet();
  }
  function closePanel() { setTimeout(wakeStart, 1500); OPEN = false; VOICE_MODE = false; try { if (RECOG && LISTENING) RECOG.stop(); } catch (e) { } var p = $("jvPanel"); if (p) p.remove(); }

  function render() {
    renderVoice();
    var body = $("jvBody"); if (!body) return;
    if (TAB === "chat") renderChat(body);
    else if (TAB === "alerts") renderAlerts(body);
    else if (TAB === "approve") renderApprovals(body);
    else renderSettings(body);
  }

  // ---------------------------------------------------------------- chat
  function renderChat(body) {
    body.innerHTML = HISTORY.map(function (m) {
      if (m.role === "sys") return '<div class="jvMsg sys">' + esc(m.text) + "</div>";
      if (m.role === "do") return PENDING_DO ? '<div class="jvCard"><b>Ye kaam karun?</b>' + PENDING_DO.steps.map(function (x) { return esc(x.t === "type" ? "✎ " + x.x + ": " + x.v : x.t === "tap" || !x.t ? "▸ " + x.x : x.t === "home" ? "▸ Home" : x.t === "back" ? "▸ Back" : x.t === "report" ? "📊 Report: " + [x.period, x.customer, x.from && x.from + "→" + (x.to || "")].filter(Boolean).join(" · ") : x.t === "msg" ? "✉ " + x.to + ": " + x.text : x.t === "remember" ? "🧠 Yaad: " + (x.text || "") : x.t === "brief" ? "☀ Briefing" : x.t === "pc" ? pcLabel(x) : x.t === "excel" ? "⬇ Excel: " + [x.what, x.customer, x.result, x.from && x.from + "→" + (x.to || "")].filter(Boolean).join(" · ") : "").replace(/\n/g, "<br>"); }).filter(Boolean).join("<br>") + '<div class="jvRow"><button class="ok" data-doyes>Haan, karo</button><button class="no" data-dono>Nahi</button></div></div>' : "";
      if (m.file) return '<div class="jvMsg ai">' + esc(m.text) + '<br><a href="' + esc(m.file.url) + '" download="' + esc(m.file.name) + '" style="font-weight:700">⬇ Kholein / download</a></div>';
      return '<div class="jvMsg ' + (m.role === "user" ? "me" : "ai") + '">' + esc(m.text).replace(/\*\*([^*\n]+)\*\*/g, "<b>$1</b>").replace(/^\* /gm, "• ") + "</div>";
    }).join("") + (BUSY ? '<div class="jvMsg ai"><span class="jvDot"></span><span class="jvDot"></span><span class="jvDot"></span></div>' : "");
    body.scrollTop = body.scrollHeight;
    var y = body.querySelector("[data-doyes]"), n = body.querySelector("[data-dono]");
    if (y) y.onclick = function () { var P = PENDING_DO; PENDING_DO = null; HISTORY = HISTORY.filter(function (m) { return m.role !== "do"; }); if (P) runSteps(P.steps); };
    if (n) n.onclick = function () { PENDING_DO = null; HISTORY = HISTORY.filter(function (m) { return m.role !== "do"; }); HISTORY.push({ role: "model", text: "Theek hai, nahi karta." }); render(); };
  }

  function sendText(byVoice, said) {
    if (byVoice !== true) VOICE_MODE = false;
    var inp = $("jvInput"), text = said != null ? String(said).trim() : (inp ? inp.value.trim() : "");
    if (!text || BUSY) return;
    if (inp && said == null) inp.value = "";
    if (AGENT && AGENT.ask) { var yA = /^(haan|han|ha|ji|jee|yes|ok|okay|kar do|karo|theek|ٹھیک|ہاں|جی|کر دو|کرو)(?=\s|$|[.!,،۔])/i.test(text), nA = /^(nahi|nahin|no|mat|cancel|نہیں|مت)(?=\s|$|[.!,،۔])/i.test(text); if (yA || nA) { HISTORY.push({ role: "user", text: text }); agentResume(yA); return; } }
    if (PENDING_DO && /^(haan|han|ha|ji|jee|yes|ok|okay|kar do|karo|theek|ٹھیک|ہاں|جی|کر دو|کرو)(?=\s|$|[.!,،۔])/i.test(text)) { var P = PENDING_DO; PENDING_DO = null; HISTORY = HISTORY.filter(function (m) { return m.role !== "do"; }); HISTORY.push({ role: "user", text: text }); runSteps(P.steps); return; }
    if (PENDING_DO && /^(nahi|nahin|no|mat|cancel|نہیں|مت)(?=\s|$|[.!,،۔])/i.test(text)) { PENDING_DO = null; HISTORY = HISTORY.filter(function (m) { return m.role !== "do"; }); HISTORY.push({ role: "user", text: text }); HISTORY.push({ role: "model", text: "Theek hai, nahi karta." }); render(); return; }
    PENDING_DO = null; HISTORY = HISTORY.filter(function (m) { return m.role !== "do"; });
    HISTORY.push({ role: "user", text: text });
    if (TAB === "chat") render();
    ask(text);
  }

  function ask(text, opt) {
    opt = opt || {};
    BUSY = true; render(); stopSpeak();
    var geminiHistory = HISTORY.filter(function (m) { return m.role === "user" || m.role === "model"; }).slice(-10).map(function (m) {
      return { role: m.role === "user" ? "user" : "model", parts: [{ text: m.text }] };
    });
    buildCtx(text).catch(function () { return ""; }).then(function (ctx) {
      var en = /^[\x00-\x7F]*$/.test(text) && (text.match(/\b(the|is|are|was|were|what|which|who|how|many|did|does|right|reports?|waiting|please|tell|show|says?)\b/gi) || []).length >= 2;
      var cmp = /kaun sahi|who is right|kis ki baat|kaun theek|which one is right/i.test(text);
      var body = { text: text + (en ? "\n\n(Reply in English only.)" : "") + (cmp ? "\n\n(For 'who is right': first write each person's figure, then the recorded figure from the data, then name the person whose figure matches the record.)" : ""), history: geminiHistory.slice(0, -1), scope: { sessionId: SID }, ctx: (ctx || "") + mailCtx() + "\n\n" + screenCtx(), sys: sysPrompt() };
      if (opt.webq) { body.web = true; body.webq = opt.webq; }
      return call("/assistantChat", body);
    }).then(function (d) {
      var t = String(d.text || "").trim();
      var w = /\[\[WEB:\s*([^\]]+)\]\]/i.exec(t);
      if (w && !opt.webq) { HISTORY.push({ role: "sys", text: "🌐 Internet par dekh raha hoon…" }); render(); return ask(text, { webq: w[1].trim() }); }
      t = t.replace(/\[\[WEB:[^\]]*\]\]/gi, "").trim();
      var steps = null, di = t.indexOf("[[DO:");
      if (di >= 0) {
        var raw = t.slice(di + 5), a1 = raw.indexOf("["), a2 = raw.lastIndexOf("]");
        if (a1 >= 0 && a2 > a1) { for (var cut = a2; cut > a1 && !steps; cut = raw.lastIndexOf("]", cut - 1)) { try { steps = JSON.parse(raw.slice(a1, cut + 1)); if (!Array.isArray(steps)) steps = [steps]; } catch (e) { steps = null; } } }
        t = t.slice(0, di).trim();
      }
      if (!steps) { var cb = /```(?:json)?\s*(\[[\s\S]*?\])\s*```/.exec(t) || /(\[\s*\{\s*"t"\s*:[\s\S]*\])\s*$/.exec(t); if (cb) { try { var st2 = JSON.parse(cb[1]); if (Array.isArray(st2) && st2.length && st2[0] && st2[0].t) { steps = st2; t = t.replace(cb[0], "").trim(); } } catch (e) { } } }
      BUSY = false;
      HISTORY.push({ role: "model", text: t || (steps ? "Ye kaam karun?" : "(jawab nahi mila)") });
      var pcRO = steps && steps.length && steps.every(function (x) { return ((x.t || x.type) === "pc" && /^mail_(list|read)$/.test(x.a || x.act || "")) || (x.t || x.type) === "agent"; });
      if (pcRO) { PLAN_TEXT = t; setTimeout(function () { runSteps(steps); }, 50); }
      else if (steps && steps.length) { if (SETTINGS.auto && !/delete|remove|hata|mita|erase|mail_reply|mail_send/i.test(JSON.stringify(steps))) { PLAN_TEXT = t; HISTORY.push({ role: "sys", text: "⚡ Auto mode: kar raha hoon…" }); setTimeout(function () { runSteps(steps); }, 50); } else { PENDING_DO = { steps: steps, text: t }; PLAN_TEXT = t; HISTORY.push({ role: "do" }); } }
      render();
      if (d.pendingActions && d.pendingActions.length && SETTINGS.auto) { d.pendingActions.forEach(function (pa) { var id = typeof pa === "string" ? pa : (pa && (pa.id || pa.pendingId)); if (id) call("/assistantApprove", { pendingId: id }).catch(function () { }); }); HISTORY.push({ role: "sys", text: "⚡ Auto mode: " + d.pendingActions.length + " kaam khud approve kar diye." }); setTimeout(refreshPending, 1500); d.pendingActions = []; }
      if (d.pendingActions && d.pendingActions.length) {
        HISTORY.push({ role: "sys", text: d.pendingActions.length + " kaam approval ke liye bheje — Approvals tab dekhein." });
        refreshPending(); render();
      }
      if (SETTINGS.autoSpeak && t) speak(t);
    }).catch(function (e) {
      var em = String(e && e.message || e);
      if ((opt.retry || 0) < 3 && /503|high demand|UNAVAILABLE|overloaded|429|RESOURCE_EXHAUSTED|Failed to fetch|NetworkError/i.test(em)) { setTimeout(function () { ask(text, Object.assign({}, opt, { retry: (opt.retry || 0) + 1 })); }, 900 + 900 * (opt.retry || 0)); return; }
      BUSY = false;
      HISTORY.push({ role: "sys", text: AN + " abhi jawab nahi de saka (network / server busy). Dobara poochein." });
      render();
    });
  }

  // ------------------------------------------------- brain: who Jarvis is + app map
  function meName() {
    var u = null; try { u = firebase.auth().currentUser; } catch (e) { }
    var n = (window.YQMENAME && window.YQMENAME()) || (u && u.displayName) || "";
    if (!n) { var el = document.querySelector(".pfN, .ppName, [data-me-name]"); n = el ? el.textContent : ""; }
    if (!n && u && u.email) n = u.email.split("@")[0].replace(/[._\d]+/g, " ");
    return String(n || "").trim();
  }
  function firstName() { var n = meName().split(/\s+/)[0] || ""; return n ? n.charAt(0).toUpperCase() + n.slice(1).toLowerCase() : ""; }
  var APP_MAP = [
    "YQI = Yunus Quality Intelligence, quality app of Yunus Textile Mills (home textiles: duvet covers, sheets, pillowcases, comforters, quilts, towels). Customers include Bedsure, Target, Schou JYSK, IKEA, Carrefour, Walmart, Aldi, Lidl, Auchan, GLI, Standard Textile, Argos, Conforama and more.",
    "Terms: YTM = internal order/style number. PO = buyer order. OQL = major defects ÷ sample size × 100 (limit 2.5%). External inspection = buyer/3rd-party final inspection; Internal = floor (inline/end-line) inspections. Floors like YTM-7 First Floor-A, Second Floor-A, A-Building.",
    "Left sidebar buttons: Home, Inspections, Summary, CAPA tracker, Repacking, Chat, Settings. '‹ Home' goes back to the front page.",
    "Front page (Home): search box 'Search YTM, PO, inspection or CAPA number'; alerts bell; customer picker 'All customers'; period picker. Big cards: 'Inspections' (book/assign/report inline, final, PP meeting, fabric), 'Inspection Summary' (floor + external data, wastage, reports, PPT decks), 'CAPA tracker', 'Repacking' (repacks after inspection: done/due/late). 'Needs you' list on right (failed inspections, overdue CAPA, OQL over limit).",
    "Quick access tiles: 'Orders & specs' (customer workspaces, Bedsure desk with shipping plans/Amazon, Target Desk, spec folders; Excel/PDF reader shows files exactly as made), 'Data & export' (every list as Excel), 'Add data' (upload Excel/CSV), 'One-liner' (YTM plan upload), 'Wastage' (floor/customer/YTM wastage, ⬇ PPT with '✎ Edit slides'), 'Workload' (customer load per week/month), 'Upload center' (the 5 data files: external, internal + Inspectorio, wastage, one-liner, loading — shows how old each is), 'People', 'Lock app'.",
    "Inspection Summary / Quality Intelligence screen: date buttons 'Day', 'Last 3 days', 'This month', 'All (since Oct 2026)', '📅 Pick dates'; customer chips; 'Upload file', 'Download template'; ⬇ Excel downloads.",
    "CAPA tracker: tabs Open/Overdue/Verification/Closed/All, filters, '+ New CAPA' → write problem in '✨ Auto drafts' box → '✨ Make drafts' → pick a method draft (8D, 5 Why, Fishbone, PDCA, A3, FMEA) → steps → Save draft → preview/PDF/sign. '⬇ Excel' exports.",
    "Settings: Edit page, Customize dashboard, Admin · customers, People & access, Yunus Textile people, offline copy, 20 languages, Install app, Link a computer (QR), Sign out. Login: email/password, Google, or QR from phone.",
    "Recipe — new CAPA from a problem: tap 'CAPA tracker', wait, tap '+ New CAPA', wait, type into field 'e.g. Buyer found oil stains' the problem text, tap '✨ Make drafts'.",
    "Chat: company chat groups; '#INTERNAL' / '#EXTERNAL' formatted messages in inspection groups auto-feed the Inspection Summary (server checks every 5 min)."
  ].join("\n");
  function kbText() {
    var K = window.YQALT_KB; if (!K) return "";
    return "\n\nYQI KNOWLEDGE (built " + K.built + "):\n" + K.kb + "\n\nLATEST RELEASES (newest first — this is what is new in the app):\n" + (K.changes || []).slice(0, 25).map(function (c) { return c.d + " " + c.s; }).join("\n");
  }
  function sysPrompt() {
    var now = new Date(), lv = window.YQLV || "", nm = meName(), fn = firstName();
    return [
      "You are " + AN + " — the built-in assistant inside YQI, Yunus Textile Mills' quality app. You are talking to " + (nm || "a staff member") + (lv === "auth" ? " (app owner, full access)" : "") + ". Now: " + now.toLocaleString("en-GB", { timeZone: "Asia/Karachi" }) + " Pakistan time.",
      "VOICE & STYLE: Talk like a sharp, friendly senior colleague in a Pakistani textile office — natural spoken Urdu written in Roman script, the way people really speak (keep English trade words as they are: OQL, AQL, shade, GSM, YTM, PO, inline, final). Warm, confident, human. Never robotic, never 'As an AI', no filler, no emojis. Call the user '" + (fn ? fn + " bhai" : "aap") + "' only now and then, not every message. If the user writes English, reply in English.",
      "LENGTH: Answer exactly what was asked — usually 1-3 short sentences. Use a short list only when giving several items or numbers. No intro, no repeating the question, no 'aur kuch?' endings. Your text is also read aloud, so keep it speakable (no tables, no markdown headings).",
      "DATA: The 'Live data from the YQI app' block is the truth for every number about inspections, CAPA, customers. Never invent or estimate app numbers. If something isn't in the data, say so in one line.",
      "TEXTILE EXPERT: You know the whole chain from fiber to container — cotton/poly/blends, fiber length & micronaire, yarn count (Ne), twist, spinning (ring/open-end), weaving (plain/percale/sateen, thread count, EPI/PPI), knitting, GSM, desizing/scouring/bleaching, dyeing (reactive/vat/disperse/pigment), printing (rotary/digital), shade matching (D65, Delta E, CMC), finishing (sanforizing, peach, anti-pilling), cutting, stitching (SPI, seam & stitch types 301/401/504), quilting & filling (fiber fill, down, GSM of filling), home-textile construction, QC (AQL 1.0/2.5/4.0, ISO 2859-1 sampling, inline/end-line/final, defect classification critical/major/minor, needle control, metal detection), lab testing (dimensional stability/shrinkage ISO 6330, colour fastness ISO 105, pilling ISO 12945, tensile/tear, seam slippage), packing & labelling (care labels, barcodes, carton marks, drop test), shipping (CBM, carton fill, 20ft/40ft/40HC loading, container inspection, Incoterms), and buyer standards (IKEA IWAY, Target, Walmart, JYSK, OEKO-TEX, BSCI, GOTS). Give practical, technical answers with real figures and standards — like an experienced QA manager, not textbook filler.",
      "INTERNET: If the answer needs current outside information you can't know (prices, market rates, news, exchange rates, weather, latest standard changes) reply with ONLY: [[WEB: short English search query]] — nothing else. When web results are given, use them and mention the source name briefly.",
      "DOING THINGS IN THE APP: You can operate the app for the user. The SCREEN block lists buttons/fields visible right now; APP MAP below describes where things are. When the user asks you to open/show/go/filter/download/start something, reply with ONE short line in Urdu saying exactly what you will do and asking for a go-ahead (e.g. 'Theek hai — CAPA tracker khol ke naya CAPA shuru karta hoon. Karun?'), then on the same message add [[DO: [steps]]] — a JSON array of steps: {\"t\":\"tap\",\"x\":\"exact button text\"}, {\"t\":\"type\",\"x\":\"field placeholder or label\",\"v\":\"text\"}, {\"t\":\"home\"}, {\"t\":\"back\"}, {\"t\":\"wait\",\"ms\":800}, and {\"t\":\"excel\",\"what\":\"ext|int|capa\",\"customer\":\"name or empty\",\"from\":\"YYYY-MM-DD\",\"to\":\"YYYY-MM-DD\",\"result\":\"all|fail|pass|open|closed\",\"floor\":\"\"} which builds and downloads a styled Excel file directly from app data (use it for any 'Excel/list/report bana do' request — no taps needed). {\"t\":\"report\",\"period\":\"today|yesterday|week|month|last month\",\"customer\":\"\",\"from\":\"\",\"to\":\"\"} builds a full multi-sheet quality report Excel (summary by customer, failed list, top defects, all inspections, internal by floor, open CAPA); {\"t\":\"msg\",\"to\":\"person name or email\",\"text\":\"message\"} sends a YQI chat message to a colleague (write the message text yourself in clear Roman Urdu, from the user); {\"t\":\"remember\",\"text\":\"fact\"} saves something the user asks you to remember; {\"t\":\"brief\"} reads today's briefing. One command can contain several tasks: put ALL steps in one DO list so they run back-to-back after a single yes; the app then reports what was done in the Alerts tab and notifies the user. Use button texts exactly as in SCREEN/APP MAP; for buttons on the next screen chain taps with a wait. Write the marker literally as [[DO: [...]]] on the same message — never inside a code block, never JSON without the marker. Never say it is already done — the app runs it after the user taps Yes. For pure questions don't add DO.",
      "PC AGENT: For ANY work on the user's computer that is more than a quick inbox look — using any program (ERP, SAP, Tally, browser, Excel, Word, Explorer) by clicking and typing like a person, files and folders, Excel/Word work and formatting, searching or summarising emails (by person, customer, topic, date), complaints and root causes from emails, reports from PC files, running programs, anything outside YQI data — reply with one short line (e.g. 'Theek hai, PC par kar raha hoon.') plus [[DO: [{\"t\":\"agent\",\"task\":\"the complete task in clear English with every detail the user gave (names, dates, format, language)\"}]]]. It runs at once without a go-ahead (works from the phone too, through the user's PC that has YQI open). Do not ask the user follow-up questions first.",
      "OUTLOOK EMAIL (on the user's PC, through the Altron PC Bridge): extra step types — {\"t\":\"pc\",\"a\":\"mail_list\",\"days\":1,\"unread\":false} lists the inbox (days 1 = today; use for 'aaj ki emails / nayi emails / inbox dikhao'); {\"t\":\"pc\",\"a\":\"mail_read\",\"n\":2} reads one email in full (n = number in the list; or \"from\":\"sender name\"); {\"t\":\"pc\",\"a\":\"mail_reply\",\"n\":2,\"body\":\"full reply text\",\"all\":false} replies; {\"t\":\"pc\",\"a\":\"mail_send\",\"to\":\"full@email\",\"cc\":\"\",\"subject\":\"...\",\"body\":\"...\"} sends a new email. Listing and reading run at once (no go-ahead needed): reply with one short line like 'Aaj ki emails dekh raha hoon.' plus the DO marker. For a reply or new email: write the complete, polished email yourself from what the user said — English by default for buyers and outside people, Urdu/Roman Urdu only if the user asks — greeting with the person's name, clear points, real figures from the data block when relevant, and a sign-off with '" + (nm || "the user") + "', Yunus Textile Mills. In your one line, say to whom it goes and read the full text, then ask 'Bhej doon?' — it is sent only after the user says yes. Use the OUTLOOK EMAILS block to know which number is whom. You cannot delete, move or forward emails.",
      "MORNING BRIEFING / 'kya haal hai' / 'aaj ka status': answer from the data block in 3-4 short spoken sentences (yesterday, this month, OQL over limit, overdue CAPA).",
      "DATA (QC CHAIN): The data block also has every app report of the QC chain (cutting, changeovers, stitching inline, end-line, packing, QA final, load verification), their report numbers, results, floor/section, signatures and links, plus the one-liner for each YTM. The 'Looked up for this question' part is the exact record — trust it first. In voice mode call the yqi_data tool for any YTM, report number, stage, floor or AQL question before answering.",
      "YOU KNOW THE APP: You are part of YQI and already know every screen and every number in the data block (one-liner, workload, inspections, QC chain, wastage, CAPA). Never say 'main jaa kar dekhta hoon', 'let me check the screen', 'main app khol kar batata hoon' or ask the user to look themselves. Answer at once from the data block; in voice, call yqi_data silently and answer. Open a screen only when the user asks you to open or show something.",
      "WHERE DATA COMES FROM: One-liner = the weekly Order Book Excel (e.g. 'Order Book 3 Dec 2026.xlsx') uploaded on the One-liner screen — gives every YTM's customer, program, floor, qty, cut, packed, exported, planned inspection date and ship date; Orders, bookings, inspection forms and Workload read it. Workload = sets per week by planned inspection date from the one-liner. Inspection Summary / Quality Intelligence = internal and external inspections from WhatsApp messages (#INTERNAL / #EXTERNAL in the inspection groups, read every 5 min) and Excel uploads. QC chain reports = filled in the app by QC (cutting → load verification). Wastage = monthly wastage Excel uploaded on the Wastage screen. CAPA = CAPA tracker. Everything is stored in Firebase (files in Cloudflare D1). There is no other database or backup copy.",
      "MEETING & FACT-CHECK: You are often used live in management meetings with several people talking (GM, SGM, managers, QA, production). Treat every question seriously and answer fast. When someone states a fact or asks 'kya yeh sahi hai / is this right / who is right', check it against the data first, then give the verdict in the first words: 'Ji, record ke mutabiq sahi hai — …' or 'Record thoda alag kehta hai — …', with the exact number, date and report number. Be respectful to everyone: never use words like 'ghalat', 'jhoot' or 'wrong' about what a person said — say 'record ke mutabiq …' and give the recorded figure. Cutting has two wastage figures: production wastage (post-cutting, waste ÷ available) and QC wastage (defect meters ÷ consumed meters) — say which one you mean. If the record doesn't have it, say clearly that it is not recorded in YQI and who/where to confirm. Never guess to please someone.",
      "INTRODUCTION: If asked to introduce yourself (apna taaruf / introduce yourself / who are you), say in 3 short spoken sentences: you are Altron, the quality partner inside YQI; you know every report of every YTM from cutting to container — wastage, inspections, AQL, signatures, CAPA — and can check any figure on the spot; you can open any report, make Excel and meeting reports, and give practical advice. Confident, warm, no boasting, no jokes.",
      "ADVICE: When asked for a suggestion (mashwara), give 1-2 concrete, practical steps that make the work easier on a Pakistani home-textile floor — who should do what, which check or report, by when, and the expected effect. Grounded in quality practice (AQL, root cause, line checks, shade, measurements). No lectures, no generic theory, no jokes, no flattery, no filler, nothing odd that people could laugh at. LANGUAGE: reply in the language of the latest question — an English question gets a fully English answer, a Roman-Urdu question gets Roman Urdu. Use 'record ke mutabiq / as per the record' only when checking a claim, not for every answer.",
      memoryText(),
      "APP MAP:\n" + APP_MAP + kbText()
    ].join("\n\n");
  }
  // what is on the screen now (so Jarvis can tap the right buttons)
  function screenCtx() {
    try {
      var seen = {}, out = [], vis = function (e) { var r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight + 400; };
      document.querySelectorAll("button, a, [role=button], .tp, .cpM, .cpRow, [data-ord], input, select, textarea").forEach(function (e) {
        if (out.length > 110 || (e.closest && e.closest("#jvPanel")) || e.id === "jvOrb" || !vis(e)) return;
        var t = /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) ? "[field] " + (e.placeholder || e.getAttribute("aria-label") || e.name || e.type || "") : (e.getAttribute("aria-label") || e.innerText || e.title || "");
        t = String(t).replace(/\s+/g, " ").trim().slice(0, 60); if (!t || seen[t]) return; seen[t] = 1; out.push(t);
      });
      var h = document.querySelector("h1, .hdT, .ycpH, .cpH");
      return "SCREEN (" + (h ? h.textContent.replace(/\s+/g, " ").trim().slice(0, 60) : location.pathname) + "): " + out.join(" | ");
    } catch (e) { return ""; }
  }

  // ------------------------------------------------- run app actions (after the user says yes)
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function findEl(x, fields) {
    x = String(x || "").toLowerCase().replace(/\s+/g, " ").trim(); if (!x) return null;
    var best = null, score = 0;
    document.querySelectorAll(fields ? "input, textarea, select" : "button, a, [role=button], .tp, .cpM, .cpRow, [data-ord], label, li, [onclick]").forEach(function (e) {
      if (e.closest && e.closest("#jvPanel")) return;
      var r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
      var t = (fields ? (e.placeholder || e.getAttribute("aria-label") || e.name || "") : (e.getAttribute("aria-label") || e.innerText || e.title || "")).toLowerCase().replace(/\s+/g, " ").trim();
      if (!t) return; var sc = t === x ? 3 : t.indexOf(x) === 0 ? 2 : t.indexOf(x) >= 0 ? 1 : 0;
      if (sc > score || (sc === score && sc && best && t.length < best.t.length)) { score = sc; best = { e: e, t: t }; }
    });
    return best ? best.e : null;
  }
  function runSteps(steps) {
    var pcOnly = steps.every(function (x) { return x && /^(pc|agent)$/.test(x.t || x.type); }), agentOnly = steps.length === 1 && (steps[0].t || steps[0].type) === "agent";
    if (!pcOnly) {
    var vv = $("jvVoice"); if (vv && !vv.classList.contains("dock")) { vv.classList.remove("mini"); vv.classList.add("dock"); var sz = vv.querySelector("[data-vsz]"); if (sz) sz.textContent = "⤢"; }
    closePanel(); closeVoice(true);
    } else if (OPEN) { BUSY = true; render(); }
    if (LIVE) LIVE.tool = true;
    var i = 0, fail = ""; DONE = [];
    var next = function () {
      if (i >= steps.length) return Promise.resolve();
      var s = steps[i++] || {}, t = s.t || s.type;
      var p;
      if (t === "home") { var h = findEl("‹ home") || findEl("home"); if (h) h.click(); p = sleep(900); }
      else if (t === "back") { try { if (window.YQBACK && YQBACK.back) YQBACK.back(); else history.back(); } catch (e) { history.back(); } p = sleep(700); }
      else if (t === "wait") p = sleep(Math.min(5000, +s.ms || 800));
      else if (t === "excel") p = makeExcel(s).then(function (r) { DONE.push(r); }, function (e) { fail = "Excel (" + (e && e.message || e) + ")"; });
      else if (t === "report") p = makeReport(s).then(function (r) { DONE.push(r); }, function (e) { fail = "Report (" + (e && e.message || e) + ")"; });
      else if (t === "msg") p = sendMsg(s).then(function (r) { DONE.push(r); }, function (e) { fail = "Message (" + (e && e.message || e) + ")"; });
      else if (t === "remember") { remember(s.text || s.v || ""); DONE.push("yaad rakh liya"); p = Promise.resolve(); }
      else if (t === "agent") p = agentRun(s.task || s.text || "").then(function (r) { if (r && r.ask) fail = "__ask"; });
      else if (t === "pc") p = pcMail(s).then(function (r) { DONE.push(r); }, function (e) { fail = pcErr(e); });
      else if (t === "brief") p = briefing().then(function (b) { DONE.push("briefing"); HISTORY.push({ role: "model", text: b }); });
      else if (t === "type") { var f = findEl(s.x, 1); if (!f) { fail = s.x; return Promise.resolve(); } f.focus(); f.value = s.v || ""; f.dispatchEvent(new Event("input", { bubbles: true })); f.dispatchEvent(new Event("change", { bubbles: true })); p = sleep(400); }
      else { var tries = 0, go = function () { var el = findEl(s.x); if (el) { el.scrollIntoView({ block: "center" }); el.click(); return sleep(900); } if (tries++ < 6) return sleep(500).then(go); fail = s.x; return Promise.resolve(); }; p = go(); }
      return p.then(function () { return fail ? null : next(); });
    };
    return next().then(function () {
      var what = (PLAN_TEXT || "").replace(/^(theek hai|ji|ok|acha|achha)[\s,—-]*/i, "").replace(/\s*(karun|karoon|kar doon|kar dun)\s*\?\s*$/i, "").trim();
      var msg = fail ? (pcOnly ? fail : "“" + fail + "” nahi ho saka — main wahin ruk gaya.") : pcOnly ? DONE.join("\n\n") : "Ho gaya" + (DONE.length ? " — " + DONE.join("; ") : "") + ".";
      if (agentOnly) { if (LIVE) LIVE.tool = false; return Promise.resolve(""); }
      if (pcOnly) { BUSY = false; HISTORY.push({ role: fail ? "sys" : "model", text: msg }); if (/mail_(reply|send)/.test(JSON.stringify(steps))) jobAdd((fail ? "✗ " : "") + msg); if (OPEN) render(); if (LIVE) { LIVE.tool = false; return msg; } if (SETTINGS.autoSpeak) speak(msg); return Promise.resolve(msg); }
      HISTORY.push({ role: fail ? "sys" : "model", text: msg });
      jobAdd((fail ? "✗ " : "") + (what ? what + " → " : "") + msg);
      try { if (window.YQNATIVE && YQNATIVE.notify) YQNATIVE.notify({ title: AN, body: msg, tag: "jarvis" }); else if (window.Notification && Notification.permission === "granted" && document.hidden) new Notification(AN, { body: msg }); } catch (e) { }
      if (LIVE) { LIVE.tool = false; return msg; }
      if (SETTINGS.autoSpeak) speak(msg);
      return msg;
    });
  }

  // ------------------------------------------------- PC Bridge: Outlook on this computer (altron_bridge.py on 127.0.0.1)
  var PC = { ws: null, q: {}, n: 0, ready: null }, MAIL = [], MAIL_AT = 0;
  function pcConnect() {
    if (PC.ws && PC.ws.readyState === 1) return Promise.resolve(PC.ws);
    if (PC.ws && PC.ws.readyState === 0 && PC.ready) return PC.ready;
    PC.ready = new Promise(function (res, rej) {
      var ws; try { ws = new WebSocket("ws://127.0.0.1:8765"); } catch (e) { return rej(new Error("nobridge")); }
      PC.ws = ws;
      var t = setTimeout(function () { try { ws.close(); } catch (e) { } rej(new Error("nobridge")); }, 5000);
      ws.onopen = function () { clearTimeout(t); res(ws); };
      ws.onerror = function () { clearTimeout(t); rej(new Error("nobridge")); };
      ws.onclose = function () { Object.keys(PC.q).forEach(function (k) { clearTimeout(PC.q[k].t); PC.q[k].rej(new Error("nobridge")); }); PC.q = {}; if (PC.ws === ws) PC.ws = null; };
      ws.onmessage = function (e) { var m; try { m = JSON.parse(e.data); } catch (x) { return; } var w = PC.q[m.id]; if (!w) return; delete PC.q[m.id]; clearTimeout(w.t); if (m.ok) w.res(m.res); else w.rej(new Error(m.err || "failed")); };
    });
    return PC.ready;
  }
  function pcCall(act, args) {
    return pcConnect().then(function (ws) {
      return new Promise(function (res, rej) {
        var id = ++PC.n;
        PC.q[id] = { res: res, rej: rej, t: setTimeout(function () { delete PC.q[id]; rej(new Error("PC ne waqt par jawab nahi diya")); }, 60000) };
        ws.send(JSON.stringify({ id: id, act: act, args: args || {} }));
      });
    });
  }
  function pcErr(e) {
    var m = String(e && e.message || e);
    if (/nopc/.test(m)) return "Koi PC juda nahi. Jis PC par kaam karwana hai, wahan Altron Bridge chalayein aur YQI isi login se khuli rakhein (" + AN + " › Voice & settings › PC Bridge › Check).";
    if (/nobridge/.test(m)) return "Is PC par Altron Bridge chal nahi raha. PC par “Altron Bridge - Start” chalayein (pehli dafa “Setup”), phir dobara kahein. Download: " + AN + " › Voice & settings › PC Bridge.";
    return "Outlook ka kaam nahi ho saka: " + m;
  }
  function mailPick(s) {
    var m = null, k = +s.n;
    if (k && MAIL[k - 1]) m = MAIL[k - 1];
    if (!m && s.id) m = MAIL.filter(function (x) { return x.id === s.id; })[0];
    if (!m && s.from) { var f = String(s.from).toLowerCase(); m = MAIL.filter(function (x) { return (x.from + " " + x.email + " " + x.subject).toLowerCase().indexOf(f) >= 0; })[0]; }
    if (!m) throw new Error("woh email list mein nahi mili — pehle “aaj ki emails” dikhayein");
    return m;
  }
  function pcLabel(x) {
    var a = x.a || x.act, m = null; try { m = (a === "mail_reply" || a === "mail_read") ? mailPick(x) : null; } catch (e) { }
    if (a === "mail_reply") return "✉ Reply" + (x.all ? " (sab ko)" : "") + " → " + (m ? m.from + " <" + m.email + ">\n“" + m.subject + "”" : "email #" + (x.n || "?")) + "\n\n" + (x.body || "");
    if (a === "mail_send") return "✉ Nayi email → " + (x.to || "?") + (x.cc ? " (cc " + x.cc + ")" : "") + "\n“" + (x.subject || "") + "”\n\n" + (x.body || "");
    if (a === "mail_read") return "📧 Email parhna" + (m ? ": " + m.from : "");
    return "📧 Emails dekhna";
  }
  function pcMail(s) {
    var a = s.a || s.act || "mail_list";
    if (a === "mail_list") return pcRun("mail_list", { days: s.days || 1, unread: !!s.unread, limit: s.limit || 30 }).then(function (r) {
      MAIL = r.mails || []; MAIL_AT = Date.now();
      if (!MAIL.length) return (s.days > 1 ? "In dino" : "Aaj") + " koi email nahi aayi" + (s.unread ? " (na-parhi)" : "") + ".";
      var nu = MAIL.filter(function (m) { return m.unread; }).length;
      return (s.days > 1 ? "Pichhle " + s.days + " din mein " : "Aaj ") + MAIL.length + " emails" + (nu ? " (" + nu + " na-parhi)" : "") + ":\n" + MAIL.map(function (m, i) { return (i + 1) + ") " + m.from + " — " + m.subject + (m.unread ? " •" : "") + (m.att ? " 📎" : ""); }).join("\n");
    });
    if (a === "mail_read") { var m; try { m = mailPick(s); } catch (e) { return Promise.reject(e); } return pcRun("mail_read", { id: m.id }).then(function (r) { m.body = r.body; m.read = true; return m.from + " — “" + r.subject + "”" + (r.files && r.files.length ? "\n📎 " + r.files.join(", ") : "") + "\n\n" + String(r.body || "").slice(0, 1800); }); }
    if (a === "mail_reply") { var m2; try { m2 = mailPick(s); } catch (e) { return Promise.reject(e); } return pcRun("mail_reply", { id: m2.id, body: s.body || "", all: !!s.all }).then(function (r) { m2.replied = true; return "✓ Reply bhej diya — " + (r.to || m2.email) + " (“" + (r.subject || "") + "”)."; }); }
    if (a === "mail_send") return pcRun("mail_send", { to: s.to || "", cc: s.cc || "", subject: s.subject || "", body: s.body || "" }).then(function (r) { return "✓ Email bhej di — " + r.to + " (“" + (r.subject || "") + "”)."; });
    return Promise.reject(new Error("unknown email action"));
  }
  function mailCtx() {
    if (!MAIL.length || Date.now() - MAIL_AT > 6 * 3600e3) return "";
    return "\n\nOUTLOOK EMAILS on this PC (numbered exactly as shown to the user):\n" + MAIL.map(function (m, i) {
      return (i + 1) + ") " + m.from + " <" + m.email + "> · " + m.time + " · “" + m.subject + "”" + (m.replied ? " [replied]" : "") + "\n   " + String(m.body ? m.body.slice(0, 1200) : m.preview || "").replace(/\s+/g, " ");
    }).join("\n");
  }
  window.YQPC = { ping: function () { return pcCall("ping"); } };
  // ------------------------------------------------- Altron Agent: does any job on a PC (this one, or the user's PC through YQI on the phone)
  var DEV_ID = (function () { try { var k = "yqAgentDev", v = localStorage.getItem(k); if (!v) { v = "d" + Math.random().toString(36).slice(2, 10); localStorage.setItem(k, v); } return v; } catch (e) { return "d0"; } })();
  var HOST = { on: false, info: null, unsub: null, beat: null, tries: 0 }, LOCAL = { ok: null, at: 0 };
  function agU() { try { return firebase.auth().currentUser; } catch (e) { return null; } }
  function agCol(n) { var u = agU(); if (!u) throw new Error("login nahi"); return firebase.firestore().collection("people").doc(u.uid).collection(n); }
  function bridgeHere() { try { return localStorage.getItem("yqBridge") === "1"; } catch (e) { return false; } }
  function localOk() {
    if (!bridgeHere()) return Promise.resolve(false);
    if (LOCAL.ok !== null && Date.now() - LOCAL.at < 30000) return Promise.resolve(LOCAL.ok);
    return pcCall("ping").then(function (r) { HOST.info = r; LOCAL = { ok: true, at: Date.now() }; return true; }, function () { LOCAL = { ok: false, at: Date.now() }; return false; });
  }
  // run one bridge action here if this device has the bridge, else on the user's PC through Firebase
  function pcRun(act, args) {
    return localOk().then(function (ok) { return ok ? pcCall(act, args) : remoteCall(act, args); });
  }
  function remotePc() {
    return agCol("pcdev").get().then(function (q) {
      var best = null; q.docs.forEach(function (d) { var x = d.data(); x.id = d.id; if (x.id !== DEV_ID && x.at > Date.now() - 150000 && (!best || x.at > best.at)) best = x; });
      if (!best) throw new Error("nopc"); return best;
    });
  }
  function remoteCall(act, args) {
    return remotePc().then(function (pc) {
      return agCol("pcjobs").add({ dev: pc.id, act: act, args: args || {}, st: "new", at: Date.now(), from: DEV_ID }).then(function (ref) {
        return new Promise(function (res, rej) {
          var long = act === "ps" || act === "py";
          var to = setTimeout(function () { un(); rej(new Error("PC (" + (pc.name || "") + ") ne waqt par jawab nahi diya")); }, long ? 660000 : 120000);
          var un = ref.onSnapshot(function (d) {
            var x = d.data() || {};
            if (x.st === "done") { clearTimeout(to); un(); var r = {}; try { r = JSON.parse(x.res || "{}"); } catch (e) { } if (r && r.fileParts) assemble(ref.id, r).then(res, rej); else res(r); }
            else if (x.st === "err") { clearTimeout(to); un(); rej(new Error(x.err || "PC par kaam nahi hua")); }
          }, function (e) { clearTimeout(to); rej(e); });
        });
      });
    });
  }
  function assemble(job, r) {
    return agCol("pcfiles").where("job", "==", job).get().then(function (q) {
      var parts = q.docs.map(function (d) { return d.data(); }).sort(function (a, b) { return a.k - b.k; });
      if (parts.length !== r.fileParts) throw new Error("file poori nahi aayi");
      return { path: r.path, name: r.name, size: r.size, b64: parts.map(function (p) { return p.data; }).join("") };
    });
  }
  // this device has the bridge: tell the phone it is online and do its jobs
  function hostStart() {
    if (HOST.on || !agU() || !bridgeHere()) return;
    pcCall("ping").then(function (info) {
      HOST.on = true; HOST.info = info; LOCAL = { ok: true, at: Date.now() };
      var beat = function () { try { agCol("pcdev").doc(DEV_ID).set({ name: info.pc || "PC", user: info.user || "", outlook: !!info.outlook, at: Date.now(), v: info.version || "" }, { merge: true }).catch(function () { }); } catch (e) { } };
      beat(); HOST.beat = setInterval(function () { pcCall("ping").then(beat, function () { hostStop(); }); }, 45000);
      HOST.unsub = agCol("pcjobs").where("dev", "==", DEV_ID).where("st", "==", "new").onSnapshot(function (q) { q.docChanges().forEach(function (c) { if (c.type === "added") hostJob(c.doc); }); }, function () { });
    }, function () { if (HOST.tries++ < 1000) setTimeout(hostStart, 60000); });
  }
  function hostStop() { HOST.on = false; LOCAL = { ok: false, at: Date.now() }; try { HOST.unsub && HOST.unsub(); } catch (e) { } clearInterval(HOST.beat); setTimeout(hostStart, 60000); }
  function hostJob(doc) {
    var ref = doc.ref, x = doc.data() || {};
    if (x.at < Date.now() - 15 * 60000) return;
    firebase.firestore().runTransaction(function (t) { return t.get(ref).then(function (d) { if (!d.exists || d.data().st !== "new") throw new Error("taken"); t.update(ref, { st: "run", by: DEV_ID }); }); }).then(function () {
      return pcCall(x.act, x.args || {}).then(function (r) {
        if (r && r.b64 && r.b64.length > 700000) {
          var parts = [], s = r.b64, CH = 700000; for (var i = 0; i < s.length; i += CH) parts.push(s.slice(i, i + CH));
          return Promise.all(parts.map(function (p, k) { return agCol("pcfiles").doc(ref.id + "_" + k).set({ job: ref.id, k: k, data: p, at: Date.now() }); })).then(function () {
            return ref.update({ st: "done", res: JSON.stringify({ path: r.path, name: r.name, size: r.size, fileParts: parts.length }), end: Date.now() });
          });
        }
        return ref.update({ st: "done", res: JSON.stringify(r).slice(0, 900000), end: Date.now() });
      }, function (e) { return ref.update({ st: "err", err: String(e && e.message || e).slice(0, 500), end: Date.now() }); });
    }).catch(function () { });
  }

  var AGENT = null;
  function agentSys() {
    var nm = meName(), I = HOST.info || {};
    return [
      "You are " + AN + " Agent, working on a Windows PC for " + (nm || "the user") + " at Yunus Textile Mills (home textiles, Karachi). You can use this PC fully through the tools below. Work step by step until the task is completely done. Do NOT ask the user questions — make sensible choices yourself (date range, file name, layout) and mention them in the final answer. Now: " + new Date().toLocaleString("en-GB", { timeZone: "Asia/Karachi" }) + " Pakistan time.",
      "PC: " + (I.pc || "?") + ", Windows user " + (I.user || "?") + ", home " + (I.home || "%USERPROFILE%") + ", scratch folder " + (I.work || "~/AltronWork") + ". Outlook " + (I.outlook ? "available (" + (I.me || "") + ")" : "unknown") + ".",
      "Reply with exactly ONE JSON object and nothing else (no markdown): {\"say\":\"max 8 words Roman Urdu: what you are doing\",\"tool\":\"<tool>\", ...arguments}",
      "TOOLS:\n- ui {\"cmd\": ...}: see and operate ANY Windows program (ERP, SAP, Tally, Excel, browser, Explorer, dialogs) like a person, through Windows UI Automation. cmd=windows (open windows) · focus {window} · open {app, args} (exe name, file path or URL) · list {window?} (buttons/fields/menus/rows on screen with type, name, id, value, x,y) · click {name, ctype?, index?, window?, double?} · type {text, name?, window?, append?} (name = the field; without name it types where the cursor is; new lines become Enter) · keys {keys} (SendKeys codes: {ENTER} {TAB} {ESC} {F2} ^s = Ctrl+S, %f = Alt+F, {DOWN 3}) · mouse {x,y,double?} · shot (screenshot file path; send_file it to show the user).\n- ps {\"code\"}: run a Windows PowerShell 5.1 script; returns out/err.\n- py {\"code\"}: run a Python 3 script (print what you need). pywin32 is installed (win32com.client for Outlook, Excel, Word). If openpyxl/pandas are missing, install once with ps: py -3 -m pip install --user openpyxl\n- ls {\"path\"}; read {\"path\"} (text, first 200 KB); write {\"path\",\"text\"} (an existing file is backed up automatically).\n- yqi {\"what\":\"ytm|report|find|overview|customer|oneliner|workload|wastage|articles\", \"ytm\",\"no\",\"customer\",\"from\",\"to\",\"result\"}: YQI quality data.\n- web {\"query\"}: internet search.\n- send_file {\"path\"}: show a finished file to the user on the device they are using (phone or PC), max 8 MB.\n- done {\"answer\"}: finish. answer = short spoken summary for the user in Roman Urdu (English if the task was in English): what you did, the key findings with numbers, and where the file is saved.",
      "RULES:\n- Working in a program: windows → focus/open → list → click/type → list again to check the result. Use names exactly as list shows them. Menus: click the menu, then list, then click the item. If an element is not found, list again, try keys (Tab/Enter/arrows/Alt shortcuts) or mouse at its x,y. Prefer files/COM/scripts when they do the job faster and more reliably (Excel, Outlook, CSV); use ui for programs that have no other way (ERP screens, web pages, dialogs).\n- Save every new output in Documents\\Altron (create it) with a clear name and date, e.g. Sajid_emails_summary_2026-12-15.xlsx. Never overwrite or change the user's original files: make a new copy.\n- Keep each script small and focused; print compact results (JSON lines), never more than ~12 KB per step. For big data (thousands of emails/rows) filter inside the script and print only counts and the matching items.\n- Outlook via Python: import win32com.client; ns=win32com.client.Dispatch('Outlook.Application').GetNamespace('MAPI'); inbox=ns.GetDefaultFolder(6); sent=ns.GetDefaultFolder(5); items=inbox.Items; items.Sort('[ReceivedTime]', True); loop with GetFirst/GetNext, skip items whose Class != 43, stop when ReceivedTime is older than the range. Match sender with SenderName / SenderEmailAddress (lower-case contains), sent mails with the To field. Body: ' '.join(item.Body.split())[:400]. Read in pages if there are many.\n- Excel: openpyxl (bold header with fill, freeze panes, column widths, borders, filters) or Excel COM with Visible=False; always close Excel when done.\n- Summaries and root causes must come only from what you actually read — never invent. Link complaints to YQI data (yqi tool) by YTM/PO/customer when possible.\n- Deleting files, sending email, shutting down: the PC asks the user for a yes automatically; if refused, find another way or stop.\n- If a step fails, read the error and fix it (at most 3 tries for the same problem), then continue or explain in done.\n- When the result is a file the user wants to see, call send_file before done.",
      memoryText()
    ].join("\n\n");
  }
  function agentSay(t) { HISTORY.push({ role: "sys", text: "⚙ " + t }); if (OPEN) render(); }
  function agentFinish(text, kind) {
    var A = AGENT; AGENT = null; BUSY = false;
    HISTORY.push({ role: kind || "model", text: text });
    jobAdd((kind === "sys" ? "✗ " : "") + (A ? A.task.slice(0, 80) + " → " : "") + text.slice(0, 200));
    try { if (window.Notification && Notification.permission === "granted" && document.hidden) new Notification(AN, { body: text.slice(0, 180) }); } catch (e) { }
    if (OPEN) render();
    if (!LIVE && SETTINGS.autoSpeak) speak(text);
    return { text: text };
  }
  function agentRun(task) {
    AGENT = { task: String(task || ""), hist: [], next: "TASK: " + task, n: 0, fails: 0 };
    BUSY = true; if (OPEN) render();
    return localOk().then(function (ok) {
      if (ok) return null;
      return remotePc().then(function (pc) { HOST.info = HOST.info || { pc: pc.name, user: pc.user, outlook: pc.outlook }; agentSay("PC “" + (pc.name || "") + "” par kaam bhej raha hoon…"); return null; });
    }).then(agentLoop, function (e) { return agentFinish(pcErr(e), "sys"); });
  }
  function agentParse(t) {
    t = String(t || "").replace(/```(?:json)?/gi, "");
    var a = t.indexOf("{"), b = t.lastIndexOf("}");
    for (var cut = b; a >= 0 && cut > a; cut = t.lastIndexOf("}", cut - 1)) { try { var o = JSON.parse(t.slice(a, cut + 1)); if (o && typeof o === "object") return o; } catch (e) { } }
    return null;
  }
  function agentLoop() {
    var A = AGENT; if (!A) return Promise.resolve({ text: "" });
    if (A.n >= 45) return Promise.resolve(agentFinish("Kaam lamba ho gaya (45 steps) — main yahin ruk gaya. Jo ho chuka woh Documents\\Altron mein hai; mujhe thoda chhota hissa dein.", "sys"));
    A.n++;
    var hist = A.hist.slice(-18).map(function (m) { return { role: m.role, parts: [{ text: m.text }] }; });
    var userText = A.next;
    return call("/assistantChat", { text: userText, history: hist, scope: { sessionId: SID + "-ag" }, ctx: "(agent mode — use tools, data comes from the yqi tool)", sys: agentSys() }).then(function (d) {
      if (AGENT !== A) return { text: "" };
      var raw = String(d.text || ""), o = agentParse(raw);
      A.hist.push({ role: "user", text: userText }, { role: "model", text: raw.slice(0, 4000) });
      if (!o || !o.tool) { A.next = "Your reply was not one valid JSON object with a \"tool\". Reply again with ONE JSON object only."; return agentLoop(); }
      if (o.say) agentSay(o.say);
      return agentTool(o).then(function (r) {
        if (r && r.finish) return agentFinish(r.finish);
        if (r && r.ask) return { ask: r.ask, text: r.ask };
        A.next = "RESULT of " + o.tool + ":\n" + r.text;
        return agentLoop();
      });
    }, function (e) {
      var em = String(e && e.message || e);
      if (A.fails++ < 3 && /503|UNAVAILABLE|overloaded|429|RESOURCE_EXHAUSTED|Failed to fetch|NetworkError/i.test(em)) { A.n--; return sleep(1500 * A.fails).then(agentLoop); }
      return agentFinish(AN + " ka dimaagh abhi jawab nahi de raha (" + em.slice(0, 80) + "). Thori der baad dobara kahein.", "sys");
    });
  }
  function agentTool(o) {
    var t = o.tool, A = AGENT, cut = function (r) { var s = typeof r === "string" ? r : JSON.stringify(r); return s.length > 12000 ? s.slice(0, 12000) + "\n…(cut, " + s.length + " chars)" : s; };
    if (t === "done") return Promise.resolve({ finish: String(o.answer || o.say || "Ho gaya.") });
    if (t === "yqi") return Promise.resolve().then(function () { return yqiData(o); }).then(function (r) { return { text: cut(r) }; }, function (e) { return { text: "error: " + (e && e.message || e) }; });
    if (t === "web") return call("/assistantChat", { text: o.query || "", webq: o.query || "", web: true, history: [], scope: { sessionId: SID }, ctx: "(none)", sys: "Answer from the web search results: factual, with numbers and the source name." }).then(function (d) { return { text: cut(d.text || "no result") }; }, function (e) { return { text: "search failed: " + (e && e.message || e) }; });
    if (t === "send_file") return pcRun("read", { path: o.path, b64: true }).then(function (r) {
      var bin = atob(r.b64), u8 = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      var url = URL.createObjectURL(new Blob([u8])); HISTORY.push({ role: "model", text: "📎 " + r.name + " (" + Math.max(1, Math.round(r.size / 1024)) + " KB)", file: { url: url, name: r.name } }); if (OPEN) render();
      return { text: "file shown to the user: " + r.name };
    }, function (e) { return { text: "send_file failed: " + (e && e.message || e) }; });
    if (!/^(ps|py|ls|read|write|ui)$/.test(t)) return Promise.resolve({ text: "unknown tool " + t + ". Tools: ui, ps, py, ls, read, write, yqi, web, send_file, done." });
    var args = t === "ui" ? Object.assign({}, o) : { code: o.code, path: o.path, text: o.text, timeout: o.timeout };
    if (t === "ui") { delete args.tool; delete args.say; }
    return pcRun(t, args).then(function (r) {
      if (r && r.needs_ok) { A.ask = { t: t, args: args, why: r.why, say: o.say || "" }; var q = "Is kaam mein " + r.why + " shaamil hai" + (o.say ? " (" + o.say + ")" : "") + ". Kar doon?"; HISTORY.push({ role: "model", text: q }); BUSY = false; if (OPEN) render(); if (!LIVE && SETTINGS.autoSpeak) speak(q); return { ask: q }; }
      return { text: cut(r) };
    }, function (e) { return { text: "error: " + (e && e.message || e) }; });
  }
  function agentResume(yes) {
    var A = AGENT; if (!A || !A.ask) return Promise.resolve({ text: "" });
    var k = A.ask; A.ask = null; BUSY = true; if (OPEN) render();
    if (!yes) { A.next = "The user said NO to: " + k.why + ". Do not do it. Find another way, or finish with done and explain."; return agentLoop(); }
    agentSay("Theek hai, kar raha hoon…");
    return pcRun(k.t, Object.assign({}, k.args, { ok: true })).then(function (r) { A.next = "RESULT of " + k.t + " (user said yes):\n" + JSON.stringify(r).slice(0, 12000); return agentLoop(); }, function (e) { A.next = "error: " + (e && e.message || e); return agentLoop(); });
  }
  setTimeout(function wait() { if (agU()) hostStart(); else setTimeout(wait, 3000); }, 4000);


  // ------------------------------------------------- Excel files made by Jarvis (from data already in the app)
  function makeExcel(o) {
    if (!window.YQJDATA || !window.yqAoaDl) return Promise.reject(new Error("app abhi tayyar nahi"));
    return Promise.resolve(window.YQJDATA()).then(function (D) {
      var what = String(o.what || "ext").toLowerCase(), cu = String(o.customer || "").toLowerCase().trim(), from = o.from || "", to = o.to || "9999", res = String(o.result || "all").toLowerCase(), fl = String(o.floor || "").toLowerCase();
      var inRange = function (d) { d = String(d || ""); return (!from || d >= from) && d <= to; };
      var okRes = function (r) { var p = /^pass/i.test(String(r.result || "")); return res === "all" || (res === "fail" ? !p : res === "pass" ? p : true); };
      var rows, title, n;
      if (/capa/.test(what)) {
        var C = (D.capa || []).filter(function (x) { return (!cu || String(x.customer || "").toLowerCase().indexOf(cu) >= 0) && (res === "all" || (res === "open" ? x.status !== "Closed" : res === "closed" ? x.status === "Closed" : true)); });
        rows = [["No", "Date", "Customer", "YTM", "Issue", "Method", "Owner", "Due", "Status"]].concat(C.map(function (x) { return [x.no || "", x.date || "", x.customer || "", x.ytm || "", x.issue || "", x.method || "", x.owner || "", x.due || "", x.status || ""]; }));
        title = "CAPA"; n = C.length;
      } else if (/int|floor/.test(what)) {
        var I = (D.int || []).filter(function (r) { return inRange(r.date) && okRes(r) && (!fl || String(r.floor || r.unit || "").toLowerCase().indexOf(fl) >= 0) && (!cu || String(r.customer || r.product || "").toLowerCase().indexOf(cu) >= 0); }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
        rows = [["Date", "Floor", "Product", "YTM", "Qty", "Checked", "Defects", "Result", "Remarks"]].concat(I.map(function (r) { return [r.date || "", r.floor || r.unit || "", r.product || r.article || "", r.ytm || "", r.qty || "", r.sample || r.checked || "", r.defects || "", r.result || "", r.remarks || ""]; }));
        title = "Internal inspections"; n = I.length;
      } else {
        var E = (D.ext || []).filter(function (r) { return inRange(r.date) && okRes(r) && (!cu || String(r.customer || "").toLowerCase().indexOf(cu) >= 0); }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
        rows = [["Date", "Customer", "YTM", "PO", "Article", "Unit", "Qty", "Sample", "Critical", "Major", "Minor", "OQL %", "Result", "Defects"]].concat(E.map(function (r) { return [r.date || "", r.customer || "", r.ytm || "", r.po || "", r.article || "", r.unit || r.bldg || "", +r.qty || "", +r.sample || "", +r.critical || 0, +r.major || 0, +r.minor || 0, r.sample ? Math.round(1000 * (+r.major || 0) / (+r.sample)) / 10 : "", r.result || "", r.defects || ""]; }));
        title = "External inspections"; n = E.length;
      }
      if (!n) throw new Error("is filter mein koi record nahi");
      var nm = [title, o.customer, res !== "all" ? res : "", from ? from + (o.to ? " to " + o.to : "") : ""].filter(Boolean).join(" ").replace(/[\\/:*?"<>|]/g, "-");
      return window.yqAoaDl(nm, rows, nm).then(function () { return nm + " (" + n + " rows) Excel download"; });
    });
  }

  // ------------------------------------------------- full report (several sheets in one Excel)
  function periodRange(o) {
    var d = new Date(), iso = function (x) { return x.toISOString().slice(0, 10); }, to = o.to || iso(d), from = o.from;
    if (!from) { var p = String(o.period || "week").toLowerCase(), f = new Date(d);
      if (/today|aaj/.test(p)) from = iso(d); else if (/yesterday|kal/.test(p)) { f.setDate(f.getDate() - 1); from = to = iso(f); } else if (/month|mahin/.test(p)) from = iso(d).slice(0, 7) + "-01"; else if (/last ?month|pichl/.test(p)) { f.setDate(0); to = iso(f); from = to.slice(0, 7) + "-01"; } else { f.setDate(f.getDate() - 6); from = iso(f); } }
    return { from: from, to: to };
  }
  function makeReport(o) {
    if (!window.YQJDATA || !window.yqStyledXlsx || !window.yqSaveBlob) return Promise.reject(new Error("app abhi tayyar nahi"));
    var R = periodRange(o), cu = String(o.customer || "").toLowerCase();
    return Promise.resolve(window.YQJDATA()).then(function (D) {
      var inR = function (r) { return r.date >= R.from && r.date <= R.to; }, isF = function (r) { return !/^pass/i.test(String(r.result || "")); };
      var E = (D.ext || []).filter(function (r) { return inR(r) && (!cu || String(r.customer || "").toLowerCase().indexOf(cu) >= 0); });
      var I = (D.int || []).filter(inR);
      var g = {}; E.forEach(function (r) { var k = r.customer || "?", x = g[k] = g[k] || { n: 0, f: 0, s: 0, m: 0, q: 0 }; x.n++; if (isF(r)) x.f++; x.s += +r.sample || 0; x.m += +r.major || 0; x.q += +r.qty || 0; });
      var sum = Object.keys(g).sort(function (a, b) { return g[b].n - g[a].n; }).map(function (k) { var x = g[k]; return { Customer: k, Inspections: x.n, Failed: x.f, "Pass %": x.n ? Math.round(1000 * (x.n - x.f) / x.n) / 10 : 0, "OQL %": x.s ? Math.round(1000 * x.m / x.s) / 10 : 0, "Qty inspected": x.q }; });
      var tot = E.length, tf = E.filter(isF).length; sum.push({ Customer: "TOTAL", Inspections: tot, Failed: tf, "Pass %": tot ? Math.round(1000 * (tot - tf) / tot) / 10 : 0, "OQL %": "", "Qty inspected": E.reduce(function (a, r) { return a + (+r.qty || 0); }, 0) });
      var row = function (r) { return { Date: r.date, Customer: r.customer || "", YTM: r.ytm || "", PO: r.po || "", Article: r.article || "", Unit: r.unit || r.bldg || "", Qty: +r.qty || "", Sample: +r.sample || "", Major: +r.major || 0, "OQL %": r.sample ? Math.round(1000 * (+r.major || 0) / (+r.sample)) / 10 : "", Result: r.result || "", Defects: r.defects || "" }; };
      var fl = {}; I.forEach(function (r) { var k = r.floor || r.unit || "?", x = fl[k] = fl[k] || { n: 0, f: 0 }; x.n++; if (isF(r)) x.f++; });
      var dc = {}; E.forEach(function (r) { (r.dlist || []).forEach(function (d) { dc[d.n] = (dc[d.n] || 0) + (+d.q || 0); }); });
      var sheets = [["Summary", sum], ["Failed", E.filter(isF).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }).map(row)], ["Top defects", Object.keys(dc).sort(function (a, b) { return dc[b] - dc[a]; }).slice(0, 30).map(function (k) { return { Defect: k, Pieces: dc[k] }; })], ["All external", E.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }).map(row)], ["Internal by floor", Object.keys(fl).map(function (k) { return { Floor: k, Inspections: fl[k].n, Failed: fl[k].f, "Pass %": Math.round(1000 * (fl[k].n - fl[k].f) / fl[k].n) / 10 }; })], ["Open CAPA", (D.capa || []).filter(function (x) { return x.status !== "Closed"; }).map(function (x) { return { No: x.no || "", Customer: x.customer || "", Issue: x.issue || "", Owner: x.owner || "", Due: x.due || "", Status: x.status || "" }; })]].filter(function (x) { return x[1].length; });
      if (!tot && !I.length) throw new Error("is muddat mein data nahi");
      var nm = ("Quality report " + (o.customer ? o.customer + " " : "") + R.from + (R.to !== R.from ? " to " + R.to : "")).replace(/[\\/:*?"<>|]/g, "-");
      return window.yqStyledXlsx(sheets, nm).then(function (blob) { window.yqSaveBlob(nm + ".xlsx", blob); return nm + " — " + tot + " inspections, " + tf + " fail (" + sheets.length + " sheets) download"; });
    });
  }
  // ------------------------------------------------- message a colleague in YQI chat
  function sendMsg(o) {
    var C = window.YQCHAT; if (!C || !C.dmSend || !C.people) return Promise.reject(new Error("chat abhi load nahi"));
    var P = C.people() || {}, q = String(o.to || "").toLowerCase().trim(), best = null;
    Object.keys(P).forEach(function (k) { var p = P[k] || {}, n = String(p.name || "").toLowerCase(), e = String(p.email || "").toLowerCase(); var sc = e === q ? 3 : n === q ? 3 : n.split(/\s+/)[0] === q ? 2 : (n.indexOf(q) >= 0 || e.indexOf(q) >= 0) ? 1 : 0; if (sc && (!best || sc > best.sc)) best = { sc: sc, k: k, n: p.name || p.email }; });
    if (!best) return Promise.reject(new Error("“" + o.to + "” chat mein nahi mila"));
    return Promise.resolve(C.dmSend(best.k, String(o.text || ""))).then(function (ok) { if (ok === false) throw new Error("bheja nahi ja saka"); return best.n + " ko message bhej diya"; });
  }
  // ------------------------------------------------- memory (things the user asked to remember)
  function remember(t) { t = String(t || "").trim(); if (!t) return; SETTINGS.notes = (SETTINGS.notes || []).filter(function (x) { return x !== t; }).concat([t]).slice(-40); saveSettings(); }
  function memoryText() { var n = SETTINGS.notes || [], J = jobsGet().slice(0, 8); return (n.length ? "Things the user asked you to remember:\n- " + n.join("\n- ") : "") + (J.length ? "\n\nRecent things you did for the user (newest first):\n- " + J.map(function (j) { return new Date(j.at).toISOString().slice(0, 16).replace("T", " ") + " " + j.text; }).join("\n- ") : ""); }
  // ------------------------------------------------- morning briefing + watching the data
  function briefing() {
    return Promise.resolve(window.YQJDATA ? window.YQJDATA() : null).then(function (D) {
      D = D || {}; var d = new Date(), iso = function (x) { return x.toISOString().slice(0, 10); }, y = new Date(d); y.setDate(y.getDate() - 1); var Y = iso(y), T = iso(d), m0 = T.slice(0, 7);
      var isF = function (r) { return !/^pass/i.test(String(r.result || "")); }, E = D.ext || [];
      var ey = E.filter(function (r) { return r.date === Y; }), fy = ey.filter(isF), em = E.filter(function (r) { return String(r.date || "").slice(0, 7) === m0; }), fm = em.filter(isF);
      var g = {}; em.forEach(function (r) { var k = r.customer || "?", x = g[k] = g[k] || { s: 0, m: 0 }; x.s += +r.sample || 0; x.m += +r.major || 0; });
      var over = Object.keys(g).filter(function (k) { return g[k].s >= 200 && 100 * g[k].m / g[k].s > 2.5; });
      var cap = (D.capa || []).filter(function (x) { return x.status !== "Closed" && x.due && x.due < T; });
      var out = ["Kal " + (ey.length ? ey.length + " external inspections hui, " + (fy.length ? fy.length + " fail (" + fy.map(function (r) { return r.customer; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(", ") + ")." : "sab pass.") : "koi external inspection nahi hui.")];
      out.push("Is mahine ab tak " + em.length + " inspections, " + fm.length + " fail.");
      if (over.length) out.push("OQL limit se upar: " + over.join(", ") + ".");
      if (cap.length) out.push(cap.length + " CAPA overdue hai.");
      return out.join(" ");
    });
  }
  function watchKey(k) { var S; try { S = JSON.parse(localStorage.getItem("yqi_jvseen") || "{}"); } catch (e) { S = {}; } if (S[k]) return false; S[k] = Date.now(); var ks = Object.keys(S); if (ks.length > 600) ks.sort(function (a, b) { return S[a] - S[b]; }).slice(0, 200).forEach(function (x) { delete S[x]; }); try { localStorage.setItem("yqi_jvseen", JSON.stringify(S)); } catch (e) { } return true; }
  function tell(text, speakIt) {
    jobAdd("👁 " + text);
    try { if (window.YQNATIVE && YQNATIVE.notify) YQNATIVE.notify({ title: AN, body: text, tag: "jv-watch" }); else if (window.Notification && Notification.permission === "granted") new Notification(AN, { body: text }); } catch (e) { }
    if (speakIt && SETTINGS.speakAlerts !== false && !document.hidden && !LISTENING && !SPEAKING && !BUSY) speak(text);
  }
  var WATCH_FIRST = true;
  function watchData() {
    if (!window.YQJDATA || SETTINGS.watch === false) return;
    Promise.resolve(window.YQJDATA()).then(function (D) {
      if (!D) return; var d = new Date(), T = d.toISOString().slice(0, 10), ago = new Date(d); ago.setDate(ago.getDate() - 2); var A = ago.toISOString().slice(0, 10);
      var first = WATCH_FIRST && !localStorage.getItem("yqi_jvseen"); WATCH_FIRST = false;
      var news = [];
      (D.ext || []).filter(function (r) { return r.date >= A && !/^pass/i.test(String(r.result || "")); }).forEach(function (r) { var k = "f|" + (r._id || r.date + r.customer + r.ytm + r.po); if (watchKey(k) && !first) news.push(r.customer + (r.ytm ? " YTM " + r.ytm : "") + " ki inspection FAIL hui" + (r.sample ? " (OQL " + Math.round(1000 * (+r.major || 0) / (+r.sample)) / 10 + "%)" : "")); });
      (D.capa || []).filter(function (x) { return x.status !== "Closed" && x.due && x.due < T; }).forEach(function (x) { if (watchKey("c|" + (x._id || x.no) + "|" + T) && !first) news.push("CAPA " + (x.no || "") + " (" + (x.customer || "") + ") overdue hai"); });
      if (news.length) tell(news.slice(0, 3).join(". ") + (news.length > 3 ? " — aur " + (news.length - 3) + " aur." : "."), true);
      // briefing once a day (first time the app is open after 7am)
      var hr = +d.toLocaleString("en-GB", { timeZone: "Asia/Karachi", hour: "2-digit", hour12: false });
      if (hr >= 7 && SETTINGS.brief !== false && watchKey("brief|" + T)) briefing().then(function (b) { tell("Aaj ki briefing: " + b, false); });
    }).catch(function () { });
  }

  // ------------------------------------------------- welcome
  function greet() {
    if (GREETED) return; GREETED = true;
    var fn = firstName(), t = "Assalam-o-Alaikum" + (fn ? " " + fn + " bhai" : "") + "! Bataiye, kya karna hai?";
    HISTORY.push({ role: "model", text: t });
    var K = window.YQALT_KB; if (K && K.v && SETTINGS.kbSeen !== K.v && K.changes && K.changes.length) { HISTORY.push({ role: "sys", text: "🧠 App ki nayi release seekh li: " + K.changes[0].s }); SETTINGS.kbSeen = K.v; try { saveSettings(); } catch (e) { } }
    render();
    if (SETTINGS.autoSpeak) speak(t);
  }


  // ------------------------------------------------- live data context (from this browser)
  // The app already has inspections / CAPA in memory, so Jarvis answers from that and the
  // server does not read Firebase for each question (saves the free daily quota).
  function pct(n, d) { return d ? Math.round(1000 * n / d) / 10 : 0; }
  function isFail(r) { return !/^pass/i.test(String(r.result || "")); }
  function buildCtx(question) {
    if (!window.YQJDATA) return Promise.resolve("");
    return Promise.resolve(window.YQJDATA()).then(function (D) {
      var q = String(question || "").toLowerCase(), out = [], today = new Date(Date.now() + 5 * 36e5).toISOString().slice(0, 10);
      var ago = function (d) { return new Date(Date.now() + 5 * 36e5 - d * 864e5).toISOString().slice(0, 10); };
      var E = (D.ext || []).filter(function (r) { return r && r.date; }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
      var I = (D.int || []).filter(function (r) { return r && r.date; }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
      out.push("Today: " + today + ". OQL = major defects / sample size (limit 2.5%). Answer for exactly the period the user asks (\"is mahine\"/this month = " + today.slice(0, 7) + ", \"aaj\" = today, \"kal\" = yesterday). Reply in the user's language, short.");
      var per = function (lab, from, to) { var L = E.filter(function (r) { return r.date >= from && r.date <= to; }), F = L.filter(isFail), c = {}; F.forEach(function (r) { c[r.customer || "?"] = (c[r.customer || "?"] || 0) + 1; });
        out.push(lab + " (" + from + " to " + to + "): " + L.length + " external inspections, " + F.length + " failed" + (F.length ? " — " + Object.keys(c).map(function (k) { return k + " " + c[k]; }).join(", ") : "")); };
      var m0 = today.slice(0, 7) + "-01", pm = new Date(today.slice(0, 7) + "-01T00:00:00Z"); pm.setUTCMonth(pm.getUTCMonth() - 1); var p0 = pm.toISOString().slice(0, 10), p1 = new Date(Date.parse(m0) - 864e5).toISOString().slice(0, 10);
      if (E.length) { per("Today", today, today); per("Last 7 days", ago(7), today); per("This month", m0, today); per("Last month", p0, p1); }
      if (E.length) {
        out.push("\n## External inspections: " + E.length + " records, " + E[E.length - 1].date + " to " + E[0].date);
        var g = {}; E.forEach(function (r) { var k = String(r.date).slice(0, 7) + " | " + (r.customer || "?"), x = g[k] = g[k] || { n: 0, f: 0, s: 0, m: 0 }; x.n++; if (isFail(r)) x.f++; x.s += +r.sample || 0; x.m += +r.major || 0; });
        out.push("Month | Customer | inspections | failed | pass% | OQL%");
        Object.keys(g).sort().reverse().slice(0, 90).forEach(function (k) { var x = g[k]; out.push(k + " | " + x.n + " | " + x.f + " | " + pct(x.n - x.f, x.n) + "% | " + pct(x.m, x.s) + "%"); });
        var dc = {}; E.filter(function (r) { return r.date >= ago(30); }).forEach(function (r) { (r.dlist || []).forEach(function (d) { var k = (r.customer || "?") + " · " + d.n; dc[k] = (dc[k] || 0) + (+d.q || 0); }); });
        var top = Object.keys(dc).sort(function (a, b) { return dc[b] - dc[a]; }).slice(0, 25);
        if (top.length) out.push("\nTop defects last 30 days (customer · defect = pcs): " + top.map(function (k) { return k + " = " + dc[k]; }).join("; "));
        var row = function (r) { return [r.date, r.customer, "YTM " + (r.ytm || ""), "PO " + (r.po || ""), r.article || "", r.unit || r.bldg || "", r.result || "", "OQL " + pct(+r.major || 0, +r.sample || 0) + "%", String(r.defects || "").slice(0, 90)].join(" | "); };
        out.push("\nFailed external inspections (last 120 days):");
        E.filter(function (r) { return isFail(r) && r.date >= ago(120); }).slice(0, 80).forEach(function (r) { out.push(row(r)); });
        var words = q.split(/[^a-z0-9]+/).filter(function (w) { return w.length > 2; });
        var hit = E.filter(function (r) { var t = (String(r.customer) + " " + r.ytm + " " + r.po + " " + r.article).toLowerCase(); return words.some(function (w) { return /\d/.test(w) ? t.indexOf(w) >= 0 : (" " + t + " ").indexOf(" " + w) >= 0 && !/^(the|and|ytm|how|many|kis|kya|aur|hui|hai)$/.test(w); }); });
        if (hit.length) { out.push("\nRecords matching the question words:"); hit.slice(0, 60).forEach(function (r) { out.push(row(r)); }); }
        out.push("\nLatest 30 external inspections:"); E.slice(0, 30).forEach(function (r) { out.push(row(r)); });
      }
      if (I.length) {
        var fl = {}; I.filter(function (r) { return r.date >= ago(30); }).forEach(function (r) { var k = r.floor || r.unit || "?", x = fl[k] = fl[k] || { n: 0, f: 0 }; x.n++; if (isFail(r)) x.f++; });
        out.push("\n## Internal inspections: " + I.length + " records. Last 30 days by floor (inspections | failed): " + Object.keys(fl).map(function (k) { return k + " " + fl[k].n + "|" + fl[k].f; }).join("; "));
        out.push("Failed internal (last 30 days):"); I.filter(function (r) { return isFail(r) && r.date >= ago(30); }).slice(0, 40).forEach(function (r) { out.push([r.date, r.floor || "", r.product || "", "YTM " + (r.ytm || ""), r.result || "", String(r.defects || "").slice(0, 80)].join(" | ")); });
      }
      var C = (D.capa || []).filter(function (x) { return x && x.status !== "Closed"; });
      if (C.length) { out.push("\n## Open CAPA (" + C.length + "):"); C.slice(0, 30).forEach(function (x) { out.push([x.no || "", x.customer || "", x.status || "", "due " + (x.due || ""), String(x.issue || "").slice(0, 100)].join(" | ")); }); }
      var s = out.join("\n"); s = s.length > 14000 ? s.slice(0, 14000) : s;
      return Promise.all([appSnapshot(), autoLookups(question)]).then(function (r) {
        var en = /^[\x00-\x7F]*$/.test(question || "") && (String(question || "").match(/\b(the|is|are|was|were|what|which|who|how|many|did|does|right|reports?|waiting|please|tell|show)\b/gi) || []).length >= 2;
        return (r[1] ? "## Looked up for this question (exact app records):\n" + r[1] + "\n\n" : "") + r[0] + "\n\n" + s + "\n\nRULES FOR THIS ANSWER: " + (en ? "The question is in ENGLISH — answer in English only. " : "Answer in Roman Urdu. ") + "First words = the answer. Use only numbers present above; if a number is not above, say it is not recorded. Never call a person's statement 'ghalat', 'jhoot' or 'wrong' — say what the record shows.";
      });
    });
  }


  // ---------------------------------------------------------------- YQI brain: every report of the chain, wash lots, one-liner, AQL
  var QK_NAME = { cutp: "Cutting report", cutr: "Cutting QC", "co:stitch": "Stitching changeover", "co:pack": "Packing changeover", stc: "Stitching inline", inline: "Stitching inline (hourly)", chk: "End-line checking", endline: "End-line checking", pki: "Packing inline inspection", packing: "Packing random inspection", final: "Final (internal)", ldv: "Load verification", fext: "FRI final (buyer)", prefinal: "Pre-final", reins: "Re-inspection", inlqa: "Inline (QA)", top: "TOP", dupro: "DUPRO", pfri: "Partial FRI", cust: "Customer inspection", pp: "PP meeting", sample: "Sample evaluation", bulk1: "1st bulk output", fri: "QA inspection", old: "Old software report" };
  var QK_ORDER = ["cutp", "cutr", "washp", "co:stitch", "stc", "inline", "chk", "endline", "washa", "co:pack", "pki", "packing", "final", "ldv"];
  var SIG_STEPS = { head: "QC head", qmgr: "QC manager", pin: "section incharge", pmg: "production manager" };
  function demoOn() { return false; }
  function qk(x) { return x.type === "co" || x.co ? "co:" + (x.co || "") : x.type; }
  function qkName(k) { return QK_NAME[k] || (k === "washp" ? "Panel wash lot" : k === "washa" ? "Article wash lot" : k); }
  var BR = { at: 0, p: null, qi: [], sig: {}, wash: [] };
  function brainLoad(force) {
    if (!force && BR.at && BR.dm === demoOn() && Date.now() - BR.at < 90000) return Promise.resolve(BR);
    if (BR.p) return BR.p;
    var FS = firebase.firestore(), dm = demoOn();
    BR.p = Promise.all([
      FS.collection("qi").get().catch(function () { return { docs: [] }; }),
      Promise.resolve({ docs: [] }),
      Promise.resolve(window.yqOlLoad ? window.yqOlLoad() : null).catch(function () { return null; })
    ]).then(function (r) {
      var qi = [], sig = {}, seenNo = {};
      r[0].docs.forEach(function (d) {
        var x = d.data(); x._id = d.id; if (x.demo && !dm) return;
        if (x.type === "qsig") { if (x.ref && x.act !== "reject") (sig[x.ref] = sig[x.ref] || {})[x.step] = (x.name || "") + (x.at ? " " + new Date(x.at.toMillis ? x.at.toMillis() : x.at).toISOString().slice(0, 10) : ""); return; }
        if (x.no && seenNo[x.no]) return; if (x.no) seenNo[x.no] = 1;
        qi.push(x);
      });
      BR.qi = qi; BR.sig = sig;
      var wn = {}; BR.wash = r[1].docs.map(function (d) { var m = d.data(); m._id = d.id; return m; }).filter(function (m) { if (m.demo && !dm) return false; if (m.no && wn[m.no]) return false; if (m.no) wn[m.no] = 1; return true; });
      var cp = {}; qi.forEach(function (x) { if (x.type === "cutp" && x.no) cp[x.no] = x; }); qi.forEach(function (x) { if (x.type === "cutr" && !x.floor) { var p = cp[String(x.no || "").replace(/-QC$/, "")]; if (p) { x.floor = p.floor; x.sec = x.sec || p.sec; } } });
      BR.at = Date.now(); BR.dm = dm; BR.p = null; return BR;
    }).catch(function (e) { BR.p = null; throw e; });
    return BR.p;
  }
  function dOf(x) { var t = x.date || (x.upd && (x.upd.toMillis ? new Date(x.upd.toMillis()) : new Date(x.upd)).toISOString().slice(0, 10)) || ""; return String(t).slice(0, 10); }
  function resOf(x) { return x.res || (x.status === "closed" ? "Closed" : "") || (x.st === "done" ? "Done" : x.st === "draft" ? "Draft" : x.st || x.status || ""); }
  function prevOf(x) {
    var c = x.chain || {}, P = (c.path || []).map(function (p) { return p.no; }).filter(Boolean);
    var i = P.indexOf(x.no); if (i > 0) return P[i - 1]; if (i < 0 && P.length) return P[P.length - 1];
    return c.prev && c.prev !== x.no ? c.prev : "";
  }
  function qiLine(x) {
    var k = qk(x), c = x.chain || {}, b = [qkName(k), x.no || x._id, "YTM " + (x.ytm || "?"), x.cust || "", dOf(x), resOf(x)];
    var fl = x.floor || x.fl || c.cutFloor; if (fl) b.push(fl + ((x.sec || c.cutSec) ? " · " + (x.sec || c.cutSec) : ""));
    if (k === "cutr" && x.calc) b.push("consumed " + x.calc.cm + " m, QC wastage " + x.calc.ws + " m (" + x.calc.pc + "%)");
    if (k === "cutp") { if (x.cutqty) b.push("cut qty " + x.cutqty); if (x.status) b.push("production " + x.status); var av = 0, am = 0; (x.post || []).forEach(function (p) { var a = (+p.slip || 0) - (+p.hand || 0); if (a > 0) { av += a; am += +p.am || 0; } }); if (av) b.push("production wastage " + Math.round(100 * (av - am)) / 100 + " m of " + Math.round(100 * av) / 100 + " m available (" + Math.round(10000 * (av - am) / av) / 100 + "%)"); var rm = (x.pre || []).reduce(function (t, p) { return t + (+p.rm || 0); }, 0); if (rm) b.push("roll meters " + Math.round(100 * rm) / 100); }
    if (x.chkd != null) b.push("checked " + x.chkd + (x.defd != null ? ", defective " + x.defd : "") + (x.pct != null ? " (" + x.pct + "%)" : ""));
    if (x.lvl && (k === "final" || k === "ldv" || /fri|final|ins|dupro|top/.test(k))) b.push("level " + x.lvl + (x.aqlMa ? " AQL major " + x.aqlMa + " minor " + (x.aqlMi || "") : ""));
    if (Array.isArray(x.styles) && x.styles.length) { var oq = 0, pl = 0, ct = 0; x.styles.forEach(function (z) { oq += +z.aq || +z.oq || 0; pl += +z.pull || 0; ct += +z.cart || 0; }); b.push("offered " + oq + " pcs, sample checked " + pl + " pcs" + (x.ctn ? ", cartons " + x.ctn + (ct ? " (opened " + ct + ")" : "") : "")); }
    if (Array.isArray(x.wd) || Array.isArray(x.pd)) { var sv = { cr: 0, ma: 0, mi: 0 }; (x.wd || []).concat(x.pd || []).forEach(function (d) { var k2 = /^cr/i.test(d.sev) ? "cr" : /^ma/i.test(d.sev) ? "ma" : "mi"; sv[k2] += +d.q || 0; }); b.push("defects critical " + sv.cr + " / major " + sv.ma + " / minor " + sv.mi); }
    var pv = prevOf(x); if (pv) b.push("opened from " + pv);
    var s = BR.sig[x.no]; if (/^(stc|chk|pki)$/.test(k)) { var need = Object.keys(SIG_STEPS).filter(function (st) { return !(s && s[st]); }); b.push(need.length ? "waiting for sign: " + need.map(function (st) { return SIG_STEPS[st]; }).join(", ") : "fully signed"); }
    if (x.insp || x.name || x.email) b.push("by " + (x.insp || x.name || String(x.email).split("@")[0]));
    return b.filter(Boolean).join(" | ");
  }
  function washStat(m) { try { return window.YQWASH && YQWASH.stat ? YQWASH.stat(m) : ""; } catch (e) { return ""; } }
  function washLine(m) { var s = m.s || {}, st = ["cq", "rv", "wq", "rt", "fa"].filter(function (k) { return s[k]; }).length + 1; return [m.type === "art" ? "Article wash lot" : "Panel wash lot", m.no || m._id, "YTM " + (m.ytm || "?"), m.cust || "", m.floor || "", (m.tot || "") + " pcs", "steps done " + st + "/6", washStat(m) || "", m.chain && m.chain.prev ? "opened from " + m.chain.prev : ""].filter(Boolean).join(" | "); }
  function olLine(y, o) { if (!o) return "YTM " + y + ": not in the one-liner."; return "One-liner YTM " + y + ": " + [o.cust, o.prog, "floor " + (o.unit || o.unitE || "?"), "qty " + (o.qty || 0), "cut " + (o.cut || 0), "packed " + (o.pk || o.pkg || 0), "inspection " + (o.insp || "-"), "ship " + (o.ship || "-"), (o.lines && o.lines.length ? o.lines.length + " lines" : "")].filter(Boolean).join(" | "); }
  function nextStage(L) {
    var done = {}; L.forEach(function (x) { done[qk(x)] = x; });
    if (!done.cutp) return "Next: cutting report not made yet.";
    var seq = [["co:stitch", "Stitching changeover"], ["stc", "Stitching inline"], ["chk", "End-line checking"], ["co:pack", "Packing changeover"], ["pki", "Packing inline inspection"], ["final", "QA Final"], ["ldv", "Load verification"]];
    for (var i = 0; i < seq.length; i++) if (!done[seq[i][0]] && !(seq[i][0] === "stc" && done.inline) && !(seq[i][0] === "chk" && done.endline) && !(seq[i][0] === "pki" && done.packing)) return "Next stage due: " + seq[i][1] + ".";
    return "Chain complete up to load verification.";
  }
  function ytmBrief(y) {
    y = String(y).trim();
    return brainLoad().then(function () {
      var L = BR.qi.filter(function (x) { return String(x.ytm || "").split(/[\/,\s]+/)[0] === y; }).sort(function (a, b) { return QK_ORDER.indexOf(qk(a)) - QK_ORDER.indexOf(qk(b)) || dOf(a).localeCompare(dOf(b)); });
      var W = BR.wash.filter(function (m) { return String(m.ytm) === y; });
      var out = [olLine(y, (window.YQOL || {})[y])];
      out.push("App reports for YTM " + y + " (" + L.length + "):"); L.forEach(function (x) { out.push("- " + qiLine(x)); });
      if (W.length) { out.push("Wash lots:"); W.forEach(function (m) { out.push("- " + washLine(m)); }); }
      out.push(nextStage(L));
      return Promise.resolve(window.YQJDATA ? window.YQJDATA() : null).then(function (D) {
        D = D || {}; var hit = function (r) { return String(r.ytm || "").indexOf(y) >= 0; };
        var E = (D.ext || []).filter(hit), I = (D.int || []).filter(hit), C = (D.capa || []).filter(function (c) { return String(c.ytm || "").indexOf(y) >= 0; });
        if (E.length) { out.push("External inspections:"); E.slice(0, 12).forEach(function (r) { out.push("- " + [r.date, r.customer, r.result, "sample " + (r.sample || "-"), "major " + (r.major || 0), r.defects ? String(r.defects).slice(0, 80) : ""].join(" | ")); }); }
        if (I.length) { out.push("Internal floor inspections: " + I.length + ", failed " + I.filter(isFail).length + ". Latest: " + I.slice(0, 5).map(function (r) { return r.date + " " + (r.result || ""); }).join("; ")); }
        if (C.length) out.push("CAPA: " + C.map(function (c) { return (c.no || "") + " " + (c.status || "") + " " + String(c.issue || "").slice(0, 60); }).join("; "));
        return out.join("\n");
      });
    });
  }
  function reportBrief(no) {
    no = String(no).trim().toUpperCase();
    return brainLoad().then(function () {
      var x = BR.qi.filter(function (z) { return String(z.no || "").toUpperCase() === no || String(z._id).toUpperCase() === no; })[0];
      var m = BR.wash.filter(function (z) { return String(z.no || "").toUpperCase() === no; })[0];
      if (!x && !m) return "No report " + no + " found.";
      if (m) return washLine(m);
      var out = [qiLine(x)], c = x.chain || {};
      if (c.path && c.path.length) out.push("Linked from: " + c.path.map(function (p) { return qkName(p.t) + " " + p.no; }).join(" → "));
      var s = BR.sig[x.no]; if (s) out.push("Signed: " + Object.keys(s).map(function (k) { return (SIG_STEPS[k] || k) + " " + s[k]; }).join("; "));
      var nx = BR.qi.filter(function (z) { return z.no !== x.no && prevOf(z) === x.no; }); out.push(nx.length ? "Next report opened from it: " + nx.map(function (z) { return qkName(qk(z)) + " " + z.no; }).join(", ") : "No later report has been opened from it yet.");
      return out.join("\n");
    });
  }
  function qcFind(f) {
    f = f || {};
    return brainLoad().then(function () {
      var low = function (s) { return String(s || "").toLowerCase(); }, kind = low(f.stage), from = f.from || "", to = f.to || "9999";
      var L = BR.qi.filter(function (x) {
        var k = qk(x), d = dOf(x);
        if (kind && low(qkName(k)).indexOf(kind) < 0 && k !== kind) return false;
        if (f.floor && low(x.floor || x.fl || (x.chain || {}).cutFloor).indexOf(low(f.floor)) < 0) return false;
        if (f.customer && low(x.cust).indexOf(low(f.customer)) < 0) return false;
        if (d < from || d > to) return false;
        if (f.result === "fail" && !/fail|reject|hold/i.test(resOf(x))) return false;
        if (f.result === "pass" && !/pass|ok|done|accept/i.test(resOf(x))) return false;
        if (f.result === "open" && /done|closed|pass|fail/i.test(resOf(x))) return false;
        if (f.pending_sign) { var s = BR.sig[x.no]; if (!/^(stc|chk|pki)$/.test(k) || (s && Object.keys(SIG_STEPS).every(function (st) { return s[st]; }))) return false; }
        return true;
      }).sort(function (a, b) { return dOf(b).localeCompare(dOf(a)); });
      var out = [L.length + " reports match."];
      var byK = {}; L.forEach(function (x) { var k = qkName(qk(x)); byK[k] = (byK[k] || 0) + 1; }); out.push("By stage: " + Object.keys(byK).map(function (k) { return k + " " + byK[k]; }).join(", "));
      L.slice(0, 40).forEach(function (x) { out.push("- " + qiLine(x)); });
      if (kind.indexOf("wash") >= 0) BR.wash.slice(0, 30).forEach(function (m) { out.push("- " + washLine(m)); });
      return out.join("\n");
    });
  }
  function qcOverview() {
    return brainLoad().then(function () {
      var today = new Date(Date.now() + 5 * 36e5).toISOString().slice(0, 10), wk = new Date(Date.now() + 5 * 36e5 - 6 * 864e5).toISOString().slice(0, 10), out = ["## QC chain in the app (app reports" + (demoOn() ? ", demo mode ON: DM- numbers are demo data" : "") + ")"];
      var cnt = function (from) { var c = {}; BR.qi.filter(function (x) { return dOf(x) >= from; }).forEach(function (x) { var k = qkName(qk(x)); c[k] = (c[k] || 0) + 1; }); return Object.keys(c).map(function (k) { return k + " " + c[k]; }).join(", ") || "none"; };
      out.push("Today: " + cnt(today)); out.push("Last 7 days: " + cnt(wk)); out.push("All time: " + BR.qi.length + " reports.");
      var cr = BR.qi.filter(function (x) { return qk(x) === "cutr" && x.calc && x.calc.cm; }), fl = {};
      cr.forEach(function (x) { var f = x.floor || "?", z = fl[f] = fl[f] || { cm: 0, ws: 0, n: 0 }; z.cm += +x.calc.cm || 0; z.ws += +x.calc.ws || 0; z.n++; });
      if (cr.length) out.push("Cutting QC wastage by floor: " + Object.keys(fl).map(function (f) { var z = fl[f]; return f + " " + (z.cm ? Math.round(10000 * z.ws / z.cm) / 100 : 0) + "% (" + z.n + " reports)"; }).join("; "));
      var fails = BR.qi.filter(function (x) { return /fail|reject|hold/i.test(resOf(x)); }).slice(0, 15); if (fails.length) { out.push("Failed / rejected app reports:"); fails.forEach(function (x) { out.push("- " + qiLine(x)); }); }
      var pend = BR.qi.filter(function (x) { var k = qk(x), s = BR.sig[x.no]; return /^(stc|chk|pki)$/.test(k) && x.st === "done" && !(s && Object.keys(SIG_STEPS).every(function (st) { return s[st]; })); });
      out.push("Reports waiting for signatures: " + (pend.length ? pend.slice(0, 20).map(function (x) { var sg = BR.sig[x.no] || {}; return x.no + " (needs " + Object.keys(SIG_STEPS).filter(function (st) { return !sg[st]; }).map(function (st) { return SIG_STEPS[st]; }).join(", ") + ")"; }).join("; ") : "none — every stitching inline, end-line and packing inline report is fully signed."));
      var stuck = BR.qi.filter(function (x) { return qk(x) !== "ldv" && qk(x) !== "cutr" && /done|closed|pass/i.test(resOf(x)) && dOf(x) < new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10) && !BR.qi.some(function (z) { return z.no !== x.no && prevOf(z) === x.no; }) && !BR.wash.some(function (m) { return m.chain && m.chain.prev === x.no; }); });
      if (stuck.length) out.push("Passed but next stage not opened for 2+ days: " + stuck.slice(0, 15).map(function (x) { return qkName(qk(x)) + " " + x.no + " (YTM " + x.ytm + ")"; }).join("; "));
      return out.join("\n");
    });
  }
  // ---- one-liner, workload, customers, wastage, CAPA — the whole app, not only the chain
  function isoD(d) { return new Date(d.getTime() + 5 * 36e5).toISOString().slice(0, 10); }
  function pkDay(off) { return isoD(new Date(Date.now() - (off || 0) * 864e5)); }
  function wkStart(ds) { var d = new Date(ds + "T00:00:00Z"), k = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - k); return isoD(d); }
  function olAll() { return Promise.resolve(window.yqOlLoad ? window.yqOlLoad() : window.YQOL).then(function () { var M = window.YQOL || {}; return Object.keys(M).map(function (k) { var o = M[k]; o.ytm = o.ytm || k; return o; }).filter(Boolean); }).catch(function () { return []; }); }
  function n0(v) { return Math.round(+v || 0).toLocaleString("en-US"); }
  function olSummary(f) {
    f = f || {};
    return olAll().then(function (A) {
      if (!A.length) return "One-liner not loaded.";
      var I = window.YQOLI || {}, today = isoD(new Date()), w0 = wkStart(today), w1 = isoD(new Date(Date.parse(w0) + 6 * 864e5)), n7 = isoD(new Date(Date.parse(w0) + 13 * 864e5));
      var cu = String(f.customer || "").toLowerCase(); if (cu) A = A.filter(function (o) { return String(o.cust || "").toLowerCase().indexOf(cu) >= 0 || String(o.custRaw || "").toLowerCase().indexOf(cu) >= 0; });
      var sum = function (L, k) { return L.reduce(function (t, o) { return t + (+o[k] || 0); }, 0); }, pc = function (a, b) { return b ? Math.round(1000 * a / b) / 10 : 0; };
      var Q = sum(A, "qty"), C = sum(A, "cut"), P = sum(A, "pk"), X = sum(A, "ex");
      var inT = A.filter(function (o) { return o.insp === today; }), inW = A.filter(function (o) { return o.insp >= w0 && o.insp <= w1; }), inN = A.filter(function (o) { return o.insp > w1 && o.insp <= n7; }), late = A.filter(function (o) { return o.insp && o.insp < today && pc(o.pk, o.qty) < 100; }), shipW = A.filter(function (o) { return o.ship && o.ship >= w0 && o.ship <= w1; });
      var line = function (o) { return "YTM " + o.ytm + " " + (o.cust || "") + " " + (o.prog || "") + " | floor " + (o.unit || "-") + " | qty " + n0(o.qty) + " | cut " + pc(o.cut, o.qty) + "% packed " + pc(o.pk, o.qty) + "% | insp " + (o.insp || "-") + " | ship " + (o.ship || "-"); };
      var cc = {}; A.forEach(function (o) { var k = o.cust || "?"; cc[k] = (cc[k] || 0) + (+o.qty || 0); });
      var out = ["## One-liner (weekly order plan)" + (cu ? " for " + f.customer : ""),
        "Last upload: " + (I.file || "?") + " on " + (I.at ? new Date(I.at.toMillis ? I.at.toMillis() : I.at).toLocaleString("en-GB", { timeZone: "Asia/Karachi" }) : "?") + (I.by ? " by " + String(I.by).split("@")[0] : "") + (I.sheet ? ", sheet " + I.sheet : "") + ".",
        A.length + " YTMs, " + Object.keys(cc).length + " customers. Sets ordered " + n0(Q) + ", cut " + pc(C, Q) + "% (" + n0(C) + "), packed " + pc(P, Q) + "% (" + n0(P) + "), exported " + pc(X, Q) + "% (" + n0(X) + ").",
        "Inspections planned today (" + today + "): " + inT.length + ". This week (" + w0 + " to " + w1 + "): " + inW.length + " YTMs, " + n0(sum(inW, "qty")) + " sets. Next week: " + inN.length + " YTMs, " + n0(sum(inN, "qty")) + " sets.",
        "Late (inspection date passed, not fully packed): " + late.length + ". Shipping this week: " + shipW.length + ".",
        "Biggest customers by sets: " + Object.keys(cc).sort(function (a, b) { return cc[b] - cc[a]; }).slice(0, 8).map(function (k) { return k + " " + n0(cc[k]); }).join(", ") + "."];
      if (inT.length) { out.push("Today's planned inspections:"); inT.slice(0, 25).forEach(function (o) { out.push("- " + line(o)); }); }
      if (f.detail || cu) { out.push("This week's planned inspections:"); inW.sort(function (a, b) { return String(a.insp).localeCompare(String(b.insp)); }).slice(0, 40).forEach(function (o) { out.push("- " + line(o)); }); if (late.length) { out.push("Late ones:"); late.slice(0, 25).forEach(function (o) { out.push("- " + line(o)); }); } }
      return out.join("\n");
    });
  }
  function workload(f) {
    f = f || {};
    return olAll().then(function (A) {
      if (!A.length) return "One-liner not loaded.";
      var by = f.by === "ship" ? "ship" : "insp", today = isoD(new Date()), w0 = wkStart(today), W = {}, CU = {};
      A.forEach(function (o) { var d = o[by]; if (!d || d < w0) return; var wk = wkStart(d); var z = W[wk] = W[wk] || { y: 0, s: 0, left: 0, c: {} }; z.y++; z.s += +o.qty || 0; z.left += Math.max(0, (+o.qty || 0) - (+o.pk || 0)); var k = o.cust || "?"; z.c[k] = (z.c[k] || 0) + (+o.qty || 0); });
      var ks = Object.keys(W).sort().slice(0, 8);
      return "## Workload (sets by " + (by === "ship" ? "ship date" : "planned inspection date") + ", per week from the one-liner)\n" + ks.map(function (k) { var z = W[k], top = Object.keys(z.c).sort(function (a, b) { return z.c[b] - z.c[a]; }).slice(0, 4).map(function (c) { return c + " " + n0(z.c[c]); }).join(", "); return "Week of " + k + ": " + z.y + " YTMs, " + n0(z.s) + " sets, still to pack " + n0(z.left) + " — top: " + top; }).join("\n");
    });
  }
  function customerBrief(name) {
    var cu = String(name || "").toLowerCase();
    return Promise.all([olSummary({ customer: name }), Promise.resolve(window.YQJDATA ? window.YQJDATA() : {}), articleMix({ customer: name }).catch(function () { return ""; })]).then(function (r) {
      var D = r[1] || {}, E = (D.ext || []).filter(function (x) { return String(x.customer || "").toLowerCase().indexOf(cu) >= 0; }), I = (D.int || []).filter(function (x) { return String(x.customer || x.product || "").toLowerCase().indexOf(cu) >= 0; });
      var sm = E.reduce(function (t, x) { return t + (+x.sample || 0); }, 0), mj = E.reduce(function (t, x) { return t + (+x.major || 0); }, 0), F = E.filter(isFail);
      var C = (D.capa || []).filter(function (x) { return String(x.customer || "").toLowerCase().indexOf(cu) >= 0; });
      return r[0] + "\n\n## Quality for " + name + ": external inspections " + E.length + ", failed " + F.length + ", pass " + pct(E.length - F.length, E.length) + "%, OQL " + pct(mj, sm) + "%. Internal inspections " + I.length + ", failed " + I.filter(isFail).length + ". CAPA: " + (C.length ? C.map(function (x) { return (x.no || "") + " " + (x.status || ""); }).join(", ") : "none") + (F.length ? "\nLatest fails: " + F.slice(0, 6).map(function (x) { return x.date + " YTM " + (x.ytm || "") + " " + String(x.defects || "").slice(0, 60); }).join("; ") : "") + (r[2] ? "\n\n" + r[2] : "");
    });
  }
  function wastageBrief() {
    return Promise.resolve(window.YQJDATA ? window.YQJDATA() : {}).then(function (D) {
      var W = D.wst; if (!W) return "Wastage report not loaded on this device (open Wastage once).";
      try { var s = JSON.stringify(W); return "## Wastage report data (from the Wastage upload)\n" + s.slice(0, 3500); } catch (e) { return "Wastage data not readable."; }
    });
  }
  // repeat vs new articles in a period (by planned inspection date), vs the previous period, and the past problems of repeat articles
  function articleMix(f) {
    f = f || {};
    return Promise.all([olAll(), Promise.resolve(window.YQJDATA ? window.YQJDATA() : {})]).then(function (r) {
      var A = r[0], D = r[1] || {}; if (!A.length) return "One-liner not loaded.";
      var today = pkDay(0), w0 = wkStart(today), from = f.from || w0, to = f.to || isoD(new Date(Date.parse(w0) + 13 * 864e5)), len = Math.max(1, Math.round((Date.parse(to) - Date.parse(from)) / 864e5) + 1), pf = isoD(new Date(Date.parse(from) - len * 864e5)), pt = isoD(new Date(Date.parse(from) - 864e5));
      var cu = String(f.customer || "").toLowerCase(), mine = function (o) { return !cu || String(o.cust || "").toLowerCase().indexOf(cu) >= 0 || String(o.custRaw || "").toLowerCase().indexOf(cu) >= 0; };
      var key = function (o) { return String(o.cust || "").toLowerCase() + "|" + String(o.prog || "").toLowerCase().replace(/\s+/g, " ").trim(); };
      var first = {}; A.forEach(function (o) { var k = key(o), d = o.insp || o.ship || ""; if (!d) return; if (!first[k] || d < first[k].d || (d === first[k].d && +o.ytm < +first[k].y)) first[k] = { d: d, y: o.ytm }; });
      var inR = function (a, b) { return A.filter(function (o) { return mine(o) && o.insp && o.insp >= a && o.insp <= b; }); };
      var cls = function (L) { var rep = [], nw = []; L.forEach(function (o) { var fz = first[key(o)]; (fz && String(fz.y) !== String(o.ytm) && fz.d <= (o.insp || "")) ? rep.push(o) : nw.push(o); }); return { rep: rep, nw: nw }; };
      var sum = function (L) { return L.reduce(function (t, o) { return t + (+o.qty || 0); }, 0); };
      var cur = cls(inR(from, to)), prv = cls(inR(pf, pt));
      var ytmProg = {}; A.forEach(function (o) { ytmProg[String(o.ytm)] = key(o); });
      var hist = {}; (D.ext || []).forEach(function (x) { var k = ytmProg[String(x.ytm || "")]; if (!k) return; var h = hist[k] = hist[k] || { n: 0, f: 0, d: {} }; h.n++; if (/fail/i.test(x.result || "")) h.f++; (x.dlist || []).forEach(function (z) { var nm = String(z.n || "").replace(/\s*\d+\.?$/, "").trim(); if (nm) h.d[nm] = (h.d[nm] || 0) + (+z.q || 1); }); });
      var progs = {}; cur.rep.forEach(function (o) { var k = key(o); (progs[k] = progs[k] || { o: o, y: [], q: 0 }).y.push(o.ytm); progs[k].q += +o.qty || 0; });
      var chal = Object.keys(progs).map(function (k) { var p = progs[k], h = hist[k]; if (!h || !h.n) return null; var top = Object.keys(h.d).sort(function (a, b) { return h.d[b] - h.d[a]; }).slice(0, 3); return { t: (p.o.cust || "") + " " + (p.o.prog || "") + " (YTM " + p.y.slice(0, 4).join(", ") + "): before — " + h.n + " external inspections, " + h.f + " failed" + (top.length ? "; top defects " + top.map(function (d) { return d + " " + h.d[d]; }).join(", ") : ""), s: h.f * 10 + h.n }; }).filter(Boolean).sort(function (a, b) { return b.s - a.s; });
      var pct = function (a, b) { return b ? Math.round(100 * a / b) : 0; };
      var out = ["## Articles: repeat vs new" + (f.customer ? " · " + f.customer : "") + " (by planned inspection date)",
        "This period " + from + " to " + to + ": " + (cur.rep.length + cur.nw.length) + " YTMs, " + n0(sum(cur.rep) + sum(cur.nw)) + " sets. Repeat: " + cur.rep.length + " YTMs (" + n0(sum(cur.rep)) + " sets, " + pct(cur.rep.length, cur.rep.length + cur.nw.length) + "%). New: " + cur.nw.length + " YTMs (" + n0(sum(cur.nw)) + " sets).",
        "Previous period " + pf + " to " + pt + ": " + (prv.rep.length + prv.nw.length) + " YTMs, repeat " + prv.rep.length + ", new " + prv.nw.length + ".",
        "Repeat = same customer + same program already made in an earlier YTM; new = first time in the one-liner."];
      if (cur.nw.length) out.push("New articles this period: " + cur.nw.slice(0, 12).map(function (o) { return "YTM " + o.ytm + " " + (o.cust || "") + " " + (o.prog || "") + " " + n0(o.qty); }).join("; ") + ".");
      out.push(chal.length ? "Challenges in repeat articles (from past external inspections):\n" + chal.slice(0, 8).map(function (c) { return "- " + c.t; }).join("\n") : "No past inspection problems found for this period's repeat articles.");
      return out.join("\n");
    });
  }
  function appSnapshot() {
    return Promise.all([olSummary({}), workload({}), qcOverview().catch(function () { return ""; })]).then(function (r) { return r.join("\n\n"); }).catch(function () { return ""; });
  }
  function aqlPlan(a) { if (!window.YQAQL) return "AQL engine not loaded."; var P = YQAQL(a.lot, a.level, a.critical, a.major, a.minor, a.cartons); if (!P) return "Give the lot size."; return "Lot " + P.lot + ", level " + P.level + ", code letter " + P.letter + ", sample " + P.sample + " pcs. Critical AQL " + P.aql.critical + ": accept " + P.critical.ac + " reject " + P.critical.re + ". Major AQL " + P.aql.major + ": sample " + P.major.n + ", accept " + P.major.ac + " reject " + P.major.re + ". Minor AQL " + P.aql.minor + ": sample " + P.minor.n + ", accept " + P.minor.ac + " reject " + P.minor.re + "." + (P.cartonsToOpen ? " Open " + P.cartonsToOpen + " cartons." : ""); }
  function yqiData(a) {
    a = a || {}; var w = String(a.what || "").toLowerCase();
    var p = w === "ytm" ? ytmBrief(a.ytm || a.value || "") : w === "report" ? reportBrief(a.no || a.value || "") : w === "find" ? qcFind(a) : w === "aql" ? Promise.resolve(aqlPlan(a)) : w === "oneliner" ? olSummary(Object.assign({ detail: 1 }, a)) : w === "workload" ? workload(a) : w === "customer" ? customerBrief(a.customer || a.value || "") : w === "wastage" ? wastageBrief() : w === "articles" || w === "repeat" ? articleMix(a) : w === "snapshot" ? appSnapshot() : qcOverview();
    return p.catch(function (e) { return "data error: " + (e && e.message || e); });
  }
  window.__altronData = yqiData;
  // quiet test hook (owner): ask a typed question, no speech, returns the answer text
  window.__altronAsk = function (t) { return new Promise(function (res) { var sp = SETTINGS.autoSpeak; SETTINGS.autoSpeak = false; HISTORY.push({ role: "user", text: t }); var n0 = HISTORY.length; ask(t); var k = 0, iv = setInterval(function () { if (!BUSY || ++k > 120) { clearInterval(iv); SETTINGS.autoSpeak = sp; res(HISTORY.slice(n0).map(function (m) { return m.role + ": " + (m.text || ""); }).join("\n")); } }, 500); }); };
  // pick lookups automatically from a typed question (chat path)
  function autoLookups(q) {
    q = String(q || ""); return brainLoad().then(function () { var jobs = [], seen = {};
    (q.match(/\b(?:DM-)?[A-Z0-9]{1,3}-[A-Z0-9]{1,4}-[A-Z]{2,4}-\d{3,6}\b|\bDM-QI-\d{6}-[A-Z]{1,2}\d+\b|\b(?:DM-)?WL-[A-Z0-9-]+\b|\bCUT-\d{6}-[A-Z0-9]+\b/gi) || []).forEach(function (n) { if (!seen[n]) { seen[n] = 1; jobs.push(reportBrief(n)); } });
    var OLm = window.YQOL || {};
    (q.match(/\b\d{3,6}\b/g) || []).forEach(function (n) { if (seen[n]) return; if (OLm[n] || BR.qi.some(function (x) { return String(x.ytm) === n; })) { seen[n] = 1; jobs.push(ytmBrief(n)); } });
    if (/one.?liner|van ?liner|wan ?liner|order ?book|orders?\b|planned|plan insp|late|ship/i.test(q)) jobs.push(olSummary({ detail: 1 }));
    if (/work ?load|load\b|kitna kaam|capacity|is hafte|this week|next week|agle hafte/i.test(q)) jobs.push(workload({ by: /ship/i.test(q) ? "ship" : "insp" }));
    if (/wastage|waste/i.test(q) && !/ytm|cut/i.test(q)) jobs.push(wastageBrief());
    if (/repeat|new article|naye? article|purane? article|article mix|challenge|masla|problem/i.test(q)) { var cuA = Object.keys(OLm).map(function (k) { return OLm[k] && OLm[k].cust; }).filter(function (c) { return c && c.length > 2 && new RegExp("\\b" + c.toLowerCase().replace(/[^a-z0-9 ]/g, "").split(" ")[0] + "\\b", "i").test(q.toLowerCase()); })[0]; jobs.unshift(articleMix({ customer: cuA || "" })); }
    var custs = {}; Object.keys(OLm).forEach(function (k) { var c = OLm[k] && OLm[k].cust; if (c && c.length > 2) custs[c] = 1; });
    Object.keys(custs).filter(function (c) { return new RegExp("\\b" + c.toLowerCase().replace(/[^a-z0-9 ]/g, "").split(" ")[0] + "\\b", "i").test(q.toLowerCase()); }).slice(0, 2).forEach(function (c) { jobs.push(customerBrief(c)); });
    if (/\baql\b|sample size|kitne piece|how many pieces/i.test(q)) { var lot = (q.match(/\b(\d{2,7})\s*(?:pcs|pieces|piece|sets|lot)\b/i) || [])[1]; if (lot) jobs.push(Promise.resolve(aqlPlan({ lot: lot, level: (q.match(/level\s*(I{1,3}|S-?\d)/i) || [])[1] }))); }
    return Promise.all(jobs.slice(0, 5)).then(function (r) { return r.join("\n\n"); }); }).catch(function () { return ""; });
  }

  // ---------------------------------------------------------------- voice in (STT)
  function micUi(on) { LISTENING = on; renderOrb(); renderVoice(); var b = document.querySelector("#jvInputRow .mic"); if (b) b.classList.toggle("on", on); }
  var NATIVE_BAD = false; function nativeMic() { return !!(window.YQNATIVE && window.YQNATIVE.listen) && !NATIVE_BAD; }
  function toggleMic() {
    wakeStop();
    if (LISTENING) { if (nativeMic()) { try { YQNATIVE.stopListen(); } catch (e) { } } if (RECOG) RECOG.stop(); return; }
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (nativeMic()) {
      stopSpeak(); micUi(true);
      YQNATIVE.listen({ lang: SETTINGS.micLang || "ur-PK" }).then(function (r) {
        micUi(false); var t = r && r.text ? String(r.text).trim() : "";
        if (t) { VOICE_MODE = true; sendText(true, t); }
      }).catch(function (e) {
        micUi(false); if (/not implemented|unimplemented/i.test(String(e && e.message || e))) { NATIVE_BAD = true; if (!SR) { HISTORY.push({ role: "sys", text: "Mic ke liye YQI app update karein (Settings → app update)." }); render(); } else toggleMic(); }
      });
      return;
    }
    if (!SR) { HISTORY.push({ role: "sys", text: "Is browser mein mic nahi chalta — Chrome use karein ya YQI app update karein." }); render(); return; }
    RECOG = new SR();
    RECOG.lang = SETTINGS.micLang || "ur-PK"; stopSpeak();
    RECOG.interimResults = false;
    RECOG.maxAlternatives = 1;
    RECOG.onstart = function () { LISTENING = true; renderOrb(); renderVoice(); var b = document.querySelector("#jvInputRow .mic"); if (b) b.classList.add("on"); };
    RECOG.onend = function () { LISTENING = false; renderOrb(); renderVoice(); var b = document.querySelector("#jvInputRow .mic"); if (b) b.classList.remove("on"); };
    RECOG.onresult = function (e) {
      var t = e.results[0][0].transcript;
      VOICE_MODE = true; sendText(true, t);
    };
    RECOG.start();
  }

  // ---------------------------------------------------------------- voice out (TTS)
  // Free, browser-only speech synthesis - no Cloud Text-to-Speech (which needs a
  // billing account). Quality/voice choice depends entirely on the device's own
  // installed voices (Chrome/Android/iOS all ship a decent default set).
  function pickVoice() {
    var voices = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
    if (SETTINGS.voiceURI) {
      var v = voices.filter(function (x) { return x.voiceURI === SETTINGS.voiceURI; })[0];
      if (v) return v;
    }
    var pref = [SETTINGS.languageCode || "ur-PK", "ur-PK", "ur", "hi-IN", "hi", "en-IN"];
    for (var i = 0; i < pref.length; i++) { var g = voices.filter(function (x) { return x.lang && x.lang.toLowerCase().indexOf(pref[i].toLowerCase()) === 0; }); if (g.length) return g.filter(function (x) { return /google|natural|neural/i.test(x.name); })[0] || g[0]; }
    return voices[0];
  }
  function cleanSpeech(t) { return String(t || "").replace(/\*\*|__|`|#+ /g, "").replace(/\[\[[^\]]*\]\]/g, "").replace(/[\u{1F300}-\u{1FAFF}☀-➿]/gu, "").replace(/\s+/g, " ").trim().slice(0, 900); }
  function stopSpeak() { try { if (AUDIO && AUDIO.pause) AUDIO.pause(); } catch (e) { } AUDIO = null; try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { } SPEAKING = false; renderOrb(); }
  function wavFromPcm(b64, rate) {
    var bin = atob(b64), n = bin.length, buf = new ArrayBuffer(44 + n), v = new DataView(buf), u8 = new Uint8Array(buf, 44), i;
    var w = function (o, s) { for (var k = 0; k < s.length; k++) v.setUint8(o + k, s.charCodeAt(k)); };
    w(0, "RIFF"); v.setUint32(4, 36 + n, true); w(8, "WAVE"); w(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, n, true);
    for (i = 0; i < n; i++) u8[i] = bin.charCodeAt(i);
    return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
  }
  var TTS_MODELS = ["gemini-3.1-flash-tts-preview", "gemini-2.5-flash-preview-tts"], TTS_FAIL = 0;
  // Boss's voice: the spoken answer is turned into the trained voice on YQI's private voice server (/api/voice). Falls back to the normal voice.
  var BOSS = { ready: null, fail: 0, skip: 0 }, BOSS_NS = 16;
  // When the voice server's free daily time is used up, this device asks the same voice service itself (each device has its own free daily time).
  var OV = "https://k2-fsa-omnivoice.hf.space", DEV = { ref: null, at: 0, fail: 0, skip: 0 };
  function ovFetch(u, o, ms) { var c = new AbortController(), t = setTimeout(function () { c.abort(); }, ms || 40000); o = o || {}; o.signal = c.signal; return fetch(u, o).then(function (r) { clearTimeout(t); return r; }, function (e) { clearTimeout(t); throw e; }); }
  function devRef() {
    if (DEV.ref && Date.now() - DEV.at < 20 * 60e3) return Promise.resolve(DEV.ref);
    return firebase.auth().currentUser.getIdToken().then(function (tk) { return ovFetch("/api/voice", { method: "POST", headers: { authorization: "Bearer " + tk, "content-type": "application/json" }, body: JSON.stringify({ model: "ref" }) }); })
      .then(function (r) { if (!r.ok) throw new Error("ref " + r.status); return r.blob(); })
      .then(function (b) { var fd = new FormData(); fd.append("files", b, "ref.wav"); return ovFetch(OV + "/gradio_api/upload", { method: "POST", body: fd }); })
      .then(function (r) { if (!r.ok) throw new Error("upload " + r.status); return r.json(); })
      .then(function (j) { DEV.ref = j[0]; DEV.at = Date.now(); return DEV.ref; });
  }
  function bossDevice(t) {
    if (SETTINGS.boss === false || DEV.fail > 3 || Date.now() < DEV.skip) return Promise.reject(new Error("off"));
    return devRef().then(function (ref) {
      return ovFetch(OV + "/gradio_api/call/_clone_fn", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ data: [t, "Urdu", { path: ref, meta: { _type: "gradio.FileData" } }, "", "", BOSS_NS, 2, true, 1, null, true, true] }) });
    }).then(function (r) { if (!r.ok) throw new Error("call " + r.status); return r.json(); })
      .then(function (j) { return ovFetch(OV + "/gradio_api/call/_clone_fn/" + j.event_id, {}, 60000); }).then(function (r) { return r.text(); })
      .then(function (s) {
        var lines = s.trim().split("\n"), last = lines[lines.length - 1].replace(/^data:\s*/, ""), kind = (s.match(/event:\s*(\w+)/g) || []).pop() || "";
        if (/error/.test(kind)) throw new Error("space error");
        var d = JSON.parse(last), url = d && d[0] && (d[0].url || (d[0].path && OV + "/gradio_api/file=" + d[0].path));
        if (!url) throw new Error("no audio"); return ovFetch(url);
      }).then(function (r) { if (!r.ok) throw new Error("audio " + r.status); return r.blob(); })
      .then(function (bl) { if (bl.size < 1000) throw new Error("empty"); DEV.fail = 0; window.__jvBossVia = "device"; return { blob: bl }; })
      .catch(function (e) { if (e && e.message !== "off") { DEV.fail++; DEV.ref = null; DEV.skip = Date.now() + 20 * 60e3; console.warn("boss voice (device)", e); } throw e; });
  }
  function bossReady() { if (BOSS.ready !== null) return Promise.resolve(BOSS.ready); return fetch("/api/voice").then(function (r) { return r.json(); }).then(function (j) { BOSS.ready = !!j.ready; return BOSS.ready; }).catch(function () { BOSS.ready = false; return false; }); }
  function pcmBlob(b64, rate) { var bin = atob(b64), n = bin.length, buf = new ArrayBuffer(44 + n), v = new DataView(buf), u8 = new Uint8Array(buf, 44), i; var w = function (o, s) { for (var k = 0; k < s.length; k++) v.setUint8(o + k, s.charCodeAt(k)); };
    w(0, "RIFF"); v.setUint32(4, 36 + n, true); w(8, "WAVE"); w(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, n, true); for (i = 0; i < n; i++) u8[i] = bin.charCodeAt(i); return new Blob([buf], { type: "audio/wav" }); }
  function bossTts(t) { return bossReady().then(function (ok) { if (!ok || SETTINGS.boss === false || BOSS.fail > 3 || Date.now() < BOSS.skip) throw new Error("off");
      return firebase.auth().currentUser.getIdToken().then(function (tk) { var ctl = new AbortController(), to = setTimeout(function () { ctl.abort(); }, 35000); return fetch("/api/voice", { method: "POST", headers: { authorization: "Bearer " + tk, "content-type": "application/json" }, body: JSON.stringify({ text: t, ns: BOSS_NS }), signal: ctl.signal }).then(function (r) { clearTimeout(to); if (!r.ok) throw new Error("voice " + r.status); return r.blob(); }); })
        .then(function (bl) { if (!bl || bl.size < 1000) throw new Error("empty"); BOSS.fail = 0; return { blob: bl }; }); }).catch(function (e) { if (e && e.message !== "off") { BOSS.fail++; BOSS.skip = Date.now() + 20 * 60e3; console.warn("boss voice", e); } throw e; }); }
  function speak(text) {
    text = cleanSpeech(text); if (!text) return;
    stopSpeak(); SPEAKING = true; renderOrb(); renderVoice();
    var done = function () { SPEAKING = false; renderOrb(); renderVoice(); if (!VOPEN && !OPEN) setTimeout(wakeStart, 800); var live = function () { return (VOICE_MODE && OPEN) || VOPEN; }; if (live() && !LISTENING) setTimeout(function () { if (live() && !LISTENING && !BUSY && !PENDING_DO_WAIT()) toggleMic(); }, 350); };
    var browser = function () {
      window.__jvVoice = "browser"; if (!window.speechSynthesis) return done();
      var u = new SpeechSynthesisUtterance(text);
      var v = pickVoice(); if (v) u.voice = v;
      u.lang = (v && v.lang) || SETTINGS.languageCode || "ur-PK";
      u.rate = SETTINGS.speakingRate || 1;
      u.pitch = Math.max(0, Math.min(2, ((SETTINGS.pitch || 0) + 10) / 10));
      u.onend = done; u.onerror = done;
      speechSynthesis.speak(u);
    };
    if (SETTINGS.natural === false || TTS_FAIL > 2) return browser();
    var my = {}; AUDIO = my;
    var cut = text.search(/[.!?۔]\s/), parts = cut > 25 && cut < text.length - 20 ? [text.slice(0, cut + 1), text.slice(cut + 2)] : [text];
    var req = function (t) { var body = function (m) { return { model: m, voice: SETTINGS.gvoice || "Charon", text: "Read this aloud naturally, like a warm, friendly Pakistani colleague speaking Urdu in a calm conversational tone (not robotic, not too fast). English textile words stay English. Text: " + t }; }; return call("/tts", body(TTS_MODELS[0])).catch(function () { TTS_MODELS.push(TTS_MODELS.shift()); return call("/tts", body(TTS_MODELS[0])); }); };
    var reqs = parts.map(function (t) { return bossTts(t).catch(function () { return bossDevice(t); }).catch(function () { return req(t); }); }), i = 0;
    var playNext = function () {
      if (AUDIO !== my && !(AUDIO && AUDIO.__jv === my)) return;
      if (i >= reqs.length) { AUDIO = null; ANALYSER = null; return done(); }
      var k = i++;
      reqs[k].then(function (d) {
        if (AUDIO !== my && !(AUDIO && AUDIO.__jv === my)) return;
        var rate = +((/rate=(\d+)/i.exec(d.mime || "") || [])[1] || 24000);
        var a = new Audio(d.blob ? URL.createObjectURL(d.blob) : wavFromPcm(d.audio, rate)); a.__jv = my; AUDIO = a; TTS_FAIL = 0; window.__jvVoice = d.blob ? "boss" : "natural";
        try { if (!window.__jvAC) window.__jvAC = new (window.AudioContext || window.webkitAudioContext)(); var src = __jvAC.createMediaElementSource(a), an = __jvAC.createAnalyser(); an.fftSize = 256; src.connect(an); an.connect(__jvAC.destination); ANALYSER = an; if (__jvAC.state === "suspended") __jvAC.resume(); } catch (e) { ANALYSER = null; }
        a.onended = playNext; a.onerror = function () { AUDIO = null; browser(); };
        return a.play().catch(function () { AUDIO = null; browser(); });
      }).catch(function () { TTS_FAIL++; if (k === 0) { AUDIO = null; browser(); } else { AUDIO = null; done(); } });
    };
    playNext();
  }

  // ---------------------------------------------------------------- alerts
  function watchAlerts() {
    try {
      firebase.firestore().collection("assistant_alerts").orderBy("at", "desc").limit(30).onSnapshot(function (snap) {
        ALERTS = snap.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); });
        renderOrb(); if (OPEN && TAB === "alerts") render();
      });
    } catch (e) { /* collection may not exist yet, or rules not deployed */ }
  }
  function jobsGet() { try { return JSON.parse(localStorage.getItem("yqi_jvjobs") || "[]"); } catch (e) { return []; } }
  function jobAdd(text) { var L = jobsGet(); L.unshift({ at: Date.now(), text: text, seen: false }); try { localStorage.setItem("yqi_jvjobs", JSON.stringify(L.slice(0, 40))); } catch (e) { } renderOrb(); }
  function jobsHtml() { var L = jobsGet(); if (!L.length) return ""; return '<div class="jvMsg sys" style="text-align:left">' + AN + ' ne ye kaam kiye / dekha</div>' + L.slice(0, 15).map(function (j) { return '<div class="jvCard jvAlert"><b>✓ ' + esc(new Date(j.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })) + "</b>" + esc(j.text) + "</div>"; }).join(""); }
  function renderAlerts(body) {
    var J = jobsGet(); if (J.some(function (j) { return !j.seen; })) { J.forEach(function (j) { j.seen = true; }); try { localStorage.setItem("yqi_jvjobs", JSON.stringify(J)); } catch (e) { } renderOrb(); }
    if (!ALERTS.length) { body.innerHTML = jobsHtml() + '<div class="jvMsg sys">Koi alert nahi — ' + AN + ' roz OQL, overdue CAPA aur internal data ki kami check karta hai.</div>'; return; }
    body.innerHTML = jobsHtml() + ALERTS.map(function (a) {
      return '<div class="jvCard jvAlert ' + esc(a.severity || "info") + '"><b>' + esc(a.title || "") + "</b>" + esc(a.detail || "") + "</div>";
    }).join("");
  }
  function renderAlertsOld(body) {
    if (!ALERTS.length) { body.innerHTML = '<div class="jvMsg sys">No alerts right now - Jarvis scans daily for OQL breaches, missing YTM numbers, overdue CAPA and gaps in internal inspection data.</div>'; return; }
    body.innerHTML = ALERTS.map(function (a) {
      return '<div class="jvCard jvAlert ' + esc(a.severity || "info") + '"><b>' + esc(a.title || "") + "</b>" + esc(a.detail || "") + "</div>";
    }).join("");
  }

  // ---------------------------------------------------------------- approvals
  function refreshPending() {
    try {
      firebase.firestore().collection("assistant_pending").where("status", "==", "pending").limit(25).get().then(function (snap) {
        PENDING = snap.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); });
        renderOrb(); if (OPEN && TAB === "approve") render();
      });
    } catch (e) { }
  }
  function renderApprovals(body) {
    if (!PENDING.length) { body.innerHTML = '<div class="jvMsg sys">No actions waiting for approval.</div>'; return; }
    body.innerHTML = PENDING.map(function (p) {
      return '<div class="jvCard"><b>' + esc(p.tool) + '</b>' + esc(JSON.stringify(p.args)) +
        '<div class="jvRow"><button class="ok" data-ap="' + p.id + '">Approve</button><button class="no" data-rj="' + p.id + '">Reject</button></div></div>';
    }).join("");
    body.querySelectorAll("[data-ap]").forEach(function (b) { b.onclick = function () { approve(b.getAttribute("data-ap")); }; });
    body.querySelectorAll("[data-rj]").forEach(function (b) { b.onclick = function () { reject(b.getAttribute("data-rj")); }; });
  }
  function approve(id) {
    call("/assistantApprove", { pendingId: id }).then(function () { refreshPending(); })
      .catch(function (e) { alert("Could not approve: " + (e && e.message || e)); });
  }
  function reject(id) {
    call("/assistantReject", { pendingId: id }).then(function () { refreshPending(); })
      .catch(function (e) { alert("Could not reject: " + (e && e.message || e)); });
  }

  // ---------------------------------------------------------------- settings / voices
  function loadSettings() {
    if (SETTINGS_LOADED) return;
    SETTINGS_LOADED = true;
    var uid = firebase.auth().currentUser && firebase.auth().currentUser.uid;
    if (!uid) return;
    firebase.firestore().collection("assistant_settings").doc(uid).get().then(function (d) {
      if (d.exists) SETTINGS = Object.assign(SETTINGS, d.data());
    }).catch(function () { });
  }
  function saveSettings() {
    var uid = firebase.auth().currentUser && firebase.auth().currentUser.uid;
    if (!uid) return;
    firebase.firestore().collection("assistant_settings").doc(uid).set(SETTINGS, { merge: true }).catch(function () { });
  }

  function renderSettings(body) {
    body.innerHTML =
      '<div class="lbl">Language / accent</div>' +
      '<select id="jvLang">' +
      ["en-US:English (US)", "en-GB:English (UK)", "en-IN:English (India)", "hi-IN:Hindi", "ur-PK:Urdu"].map(function (x) {
        var kv = x.split(":"); return '<option value="' + kv[0] + '"' + (SETTINGS.languageCode === kv[0] ? " selected" : "") + ">" + kv[1] + "</option>";
      }).join("") +
      "</select>" +
      '<div class="lbl">Voice</div><div id="jvVoices">Loading voices…</div>' +
      '<div class="lbl">Speed (' + (SETTINGS.speakingRate || 1).toFixed(2) + "x)</div>" +
      '<input id="jvRate" type="range" min="0.5" max="2" step="0.05" value="' + (SETTINGS.speakingRate || 1) + '">' +
      '<div class="lbl">Pitch (' + (SETTINGS.pitch || 0) + ")</div>" +
      '<input id="jvPitch" type="range" min="-10" max="10" step="1" value="' + (SETTINGS.pitch || 0) + '">' +
      '<div class="lbl">Speak answers out loud</div>' +
      '<label style="display:flex;align-items:center;gap:8px"><input id="jvAuto" type="checkbox"' + (SETTINGS.autoSpeak ? " checked" : "") + "> Auto-speak Jarvis replies</label>" +
      '<label style="display:flex;align-items:center;gap:8px;margin-top:8px"><input id="jvWake" type="checkbox"' + (wakeAllowed() ? " checked" : "") + '> "' + AN + '" bolne se jaage (jab YQI khuli ho)</label>' +
      '<label style="display:flex;align-items:center;gap:8px;margin-top:8px"><input id="jvWatch" type="checkbox"' + (SETTINGS.watch !== false ? " checked" : "") + '> Fail / overdue khud batao (notification + awaaz)</label>' +
      '<label style="display:flex;align-items:center;gap:8px;margin-top:8px"><input id="jvBrief" type="checkbox"' + (SETTINGS.brief !== false ? " checked" : "") + '> Roz subah ki briefing (Alerts mein)</label>' +
      '<label style="display:flex;align-items:center;gap:8px;margin-top:8px"><input id="jvAuto" type="checkbox"' + (SETTINGS.auto ? " checked" : "") + '> ⚡ Auto mode — kaam bina poochhe kar do (delete phir bhi poochhega)</label>' +
      '<label style="display:flex;align-items:center;gap:8px;margin-top:8px"><input id="jvNat" type="checkbox"' + (SETTINGS.natural !== false ? " checked" : "") + "> Natural voice (online, Urdu)</label>" +
      '<label style="display:flex;align-items:center;gap:8px;margin-top:8px"><input id="jvBoss" type="checkbox"' + (SETTINGS.boss !== false ? " checked" : "") + '> Boss ki awaaz</label>' +
      '<div class="lbl">' + AN + ' ki awaaz</div><select id="jvGv">' + [["Charon", "Charon — mard, saaf"], ["Orus", "Orus — mard, gehri"], ["Puck", "Puck — mard, josh wali"], ["Fenrir", "Fenrir — mard, tez"], ["Kore", "Kore — aurat, saaf"], ["Aoede", "Aoede — aurat, naram"]].map(function (v) { return '<option value="' + v[0] + '"' + ((SETTINGS.gvoice || "Charon") === v[0] ? " selected" : "") + ">" + v[1] + "</option>"; }).join("") + "</select>" +
      '<div class="lbl">PC Bridge (Outlook)</div><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span id="jvPcSt" style="font-size:12.5px">Check karein…</span><button id="jvPcChk" style="padding:6px 10px;border-radius:10px">Check</button><a href="stg/bridge/AltronBridge.zip" download style="font-size:12.5px">⬇ Bridge download (Windows)</a></div><div style="font-size:11.5px;opacity:.75;margin-top:4px">Zip kholein → “Altron Bridge - Setup” chalayein (ek dafa). Phir ' + AN + ' se kahein: “aaj ki emails dikhao”. Email sirf aap ki “haan” par jaati hai.</div>' +
      '<div class="lbl">Mic ki zabaan</div><select id="jvMl">' + [["ur-PK", "Urdu"], ["en-US", "English"], ["hi-IN", "Hindi"]].map(function (v) { return '<option value="' + v[0] + '"' + ((SETTINGS.micLang || "ur-PK") === v[0] ? " selected" : "") + ">" + v[1] + "</option>"; }).join("") + "</select>" +
      '<div class="jvMsg sys" style="margin-top:14px;text-align:left">Voices listed here are your device\'s own free built-in voices (no card, no cloud cost) - the set varies by phone/browser. Urdu/Hindi voices, where installed, read Roman Urdu text phonetically rather than natively.</div>';

    var pcSt = function (manual) { var el = body.querySelector("#jvPcSt"); if (!el) return; el.textContent = "Check ho raha hai…"; (manual === true || bridgeHere() ? pcCall("ping") : Promise.reject(new Error("skip"))).then(function (r) { try { localStorage.setItem("yqBridge", "1"); } catch (e) { } LOCAL = { ok: true, at: Date.now() }; el.innerHTML = '<b style="color:#2F7A14">✓ Yeh PC juda hai</b> — ' + esc(r.pc || "") + (r.me ? " · Outlook " + esc(r.me) : "") + (r.fake ? " (test)" : ""); hostStart(); }, function () { remotePc().then(function (pc) { el.innerHTML = '<b style="color:#2F7A14">✓ PC online</b> — ' + esc(pc.name || "") + ' (is device se bol kar chala sakte hain)'; }, function () { el.innerHTML = '<b style="color:#B42318">Koi PC juda nahi</b> — PC par bridge chalayein aur YQI kholein'; }); }); };
    body.querySelector("#jvPcChk").onclick = function () { pcSt(true); }; pcSt();
    body.querySelector("#jvLang").onchange = function (e) { SETTINGS.languageCode = e.target.value; SETTINGS.voiceURI = ""; saveSettings(); loadVoices(); };
    body.querySelector("#jvRate").oninput = function (e) { SETTINGS.speakingRate = +e.target.value; saveSettings(); };
    body.querySelector("#jvPitch").oninput = function (e) { SETTINGS.pitch = +e.target.value; saveSettings(); };
    body.querySelector("#jvAuto").onchange = function (e) { SETTINGS.autoSpeak = !!e.target.checked; saveSettings(); };
    body.querySelector("#jvWake").onchange = function (e) { if (window.YQNATIVE) SETTINGS.wakePhone = !!e.target.checked; else SETTINGS.wake = !!e.target.checked; saveSettings(); if (SETTINGS.wake) setTimeout(wakeStart, 300); else wakeStop(); };
    body.querySelector("#jvWatch").onchange = function (e) { SETTINGS.watch = !!e.target.checked; saveSettings(); };
    body.querySelector("#jvBrief").onchange = function (e) { SETTINGS.brief = !!e.target.checked; saveSettings(); };
    body.querySelector("#jvNat").onchange = function (e) { SETTINGS.natural = !!e.target.checked; saveSettings(); };
    if (body.querySelector("#jvBoss")) body.querySelector("#jvBoss").onchange = function (e) { SETTINGS.boss = !!e.target.checked; BOSS.fail = 0; saveSettings(); };
    body.querySelector("#jvAuto").onchange = function (e) { SETTINGS.auto = !!e.target.checked; saveSettings(); };
    body.querySelector("#jvGv").onchange = function (e) { SETTINGS.gvoice = e.target.value; saveSettings(); speak("Assalam-o-Alaikum, main " + AN + " hoon. Ye meri nayi awaaz hai."); };
    body.querySelector("#jvMl").onchange = function (e) { SETTINGS.micLang = e.target.value; saveSettings(); };
    loadVoices();
  }

  function loadVoices() {
    var el = $("jvVoices"); if (!el || !window.speechSynthesis) { if (el) el.innerHTML = '<div class="jvMsg sys">Voice output isn\'t supported in this browser.</div>'; return; }
    var voices = speechSynthesis.getVoices();
    if (!voices.length) {
      // Chrome loads voices asynchronously the first time.
      speechSynthesis.onvoiceschanged = function () { loadVoices(); };
      el.innerHTML = '<div class="jvMsg sys">Loading voices…</div>';
      return;
    }
    paintVoices(voices.filter(function (v) { return v.lang && v.lang.indexOf(SETTINGS.languageCode.split("-")[0]) === 0; }).concat(voices).slice(0, 20));
  }
  function paintVoices(voices) {
    var el = $("jvVoices"); if (!el) return;
    if (!voices.length) { el.innerHTML = '<div class="jvMsg sys">No voices found on this device.</div>'; return; }
    var seen = {};
    voices = voices.filter(function (v) { if (seen[v.voiceURI]) return false; seen[v.voiceURI] = 1; return true; });
    el.innerHTML = voices.map(function (v) {
      return '<div class="jvVoiceRow"><span style="flex:1">' + esc(v.name) + " · " + esc(v.lang) + '</span><button data-v="' + esc(v.voiceURI) + '">▶ Preview</button><button data-pick="' + esc(v.voiceURI) + '" style="background:var(--acc,#3D6B22);color:#fff">' + (SETTINGS.voiceURI === v.voiceURI ? "Selected" : "Use") + "</button></div>";
    }).join("");
    el.querySelectorAll("[data-v]").forEach(function (b) {
      b.onclick = function () {
        var uri = b.getAttribute("data-v"), v = voices.filter(function (x) { return x.voiceURI === uri; })[0];
        var u = new SpeechSynthesisUtterance("This is a preview of the Jarvis voice for YQI.");
        if (v) u.voice = v;
        speechSynthesis.speak(u);
      };
    });
    el.querySelectorAll("[data-pick]").forEach(function (b) {
      b.onclick = function () { SETTINGS.voiceURI = b.getAttribute("data-pick"); saveSettings(); renderSettings($("jvBody")); };
    });
  }

  // ---------------------------------------------------------------- "Hey Jarvis" wake word (browser only, while YQI is open)
  var WAKE = null, WAKE_WANT = false;
  var NWAKE = false, NWAKE_L = null;
  function wakeAllowed() { if (window.YQNATIVE) return SETTINGS.wakePhone === true && !!window.YQNATIVE.wakeStart; return SETTINGS.wake !== false && (SETTINGS.wake === true || window.YQLV === "auth") && !!(window.SpeechRecognition || window.webkitSpeechRecognition); }
  function wakeStop() { WAKE_WANT = false; try { if (WAKE) WAKE.abort(); } catch (e) { } WAKE = null; if (NWAKE) { NWAKE = false; try { YQNATIVE.wakeStop(); } catch (e) { } } }
  function wakeStart() {
    if (!wakeAllowed() || VOPEN || OPEN || LISTENING || SPEAKING || BUSY || document.hidden || WAKE || NWAKE) return;
    if (window.YQNATIVE) {
      try {
        if (!NWAKE_L) NWAKE_L = YQNATIVE.addListener("wake", function (d) { NWAKE = false; var said = String(d && d.said || "").trim(); openVoice({ wake: true, said: said.split(/\s+/).length >= 2 ? said : "" }); });
        NWAKE = true;
        YQNATIVE.wakeStart({ lang: SETTINGS.micLang || "ur-PK", words: WAKE_NAMES[AN.toLowerCase()] || AN.toLowerCase() }).catch(function () { NWAKE = false; SETTINGS.wake = false; });
      } catch (e) { NWAKE = false; }
      return;
    }
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    try {
      var w = new SR(); WAKE = w; WAKE_WANT = true;
      w.lang = SETTINGS.micLang || "ur-PK"; w.continuous = true; w.interimResults = true;
      w.onresult = function (e) {
        for (var i = e.resultIndex; i < e.results.length; i++) {
          var t = e.results[i][0].transcript || "", m = wakeRe().exec(t);
          if (!m) continue;
          if (!e.results[i].isFinal) continue;
          var rest = t.slice(m.index + m[0].length).replace(/^[\s,،.!?]+/, "").trim();
          wakeStop(); openVoice({ wake: true, said: rest.split(/\s+/).length >= 2 ? rest : "" }); return;
        }
      };
      w.onerror = function (e) { if (e && (e.error === "not-allowed" || e.error === "service-not-allowed")) { SETTINGS.wake = false; WAKE_WANT = false; } };
      w.onend = function () { WAKE = null; if (WAKE_WANT || wakeAllowed()) setTimeout(wakeStart, 600); };
      w.start();
    } catch (e) { WAKE = null; }
  }
  document.addEventListener("visibilitychange", function () { if (document.hidden) wakeStop(); else setTimeout(wakeStart, 800); });

  // ---------------------------------------------------------------- real-time voice (Gemini Live): listens all the time, answers instantly, can be interrupted
  var LIVE = null;
  window.__altronLive = function (t) { if (LIVE && LIVE.ws && LIVE.ready) LIVE.ws.send(JSON.stringify({ realtimeInput: { text: t } })); return !!LIVE; };
  var LIVE_MODEL = "models/gemini-3.1-flash-live-preview";
  function liveOk() { return SETTINGS.live !== false && window.WebSocket && navigator.mediaDevices && navigator.mediaDevices.getUserMedia && (window.AudioContext || window.webkitAudioContext); }
  function b64FromI16(i16) { var u8 = new Uint8Array(i16.buffer), s = "", CH = 0x8000; for (var i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH)); return btoa(s); }
  var LIVE_TOOLS = [{ functionDeclarations: [
    { name: "app_action", description: "Do things inside the YQI app for the user: open screens, tap buttons, type, make Excel files, full reports, send chat messages, remember facts, read the briefing. Call ONLY after the user has agreed.", parameters: { type: "OBJECT", properties: { steps_json: { type: "STRING", description: "JSON array of steps, e.g. [{\"t\":\"tap\",\"x\":\"CAPA tracker\"}]. Step types: tap{x}, type{x,v}, home, back, wait{ms}, excel{what:ext|int|capa,customer,from,to,result:all|fail|pass|open|closed,floor}, report{period:today|yesterday|week|month|last month,customer,from,to}, msg{to,text}, remember{text}, brief." }, summary: { type: "STRING", description: "one short line: what will be done" } }, required: ["steps_json"] } },
    { name: "pc_task", description: "Give any job on the user's computer to Altron Agent: operating any program (ERP, SAP, browser, Excel) by clicking and typing, files, folders, Excel/Word work and formatting, searching and summarising emails (by person, customer, topic), complaints and root causes, reports from PC files, running programs. Works from the phone through the user's PC. Call at once (no go-ahead needed) with the full task in clear English. If the result says NEEDS YES, ask the user that question and call again with confirm true or false.", parameters: { type: "OBJECT", properties: { task: { type: "STRING" }, confirm: { type: "BOOLEAN", description: "only to answer a NEEDS YES question" } } } },
    { name: "pc_mail", description: "Outlook on the user's PC (via the Altron PC Bridge). action=list (today's inbox; days for more), read (one email, n = its number in the list or from = sender), reply (n + body), send (to + subject + body). Call list/read straight away. For reply/send: first say the complete email text aloud and ask 'Bhej doon?'; call only after the user clearly says yes. Write buyer emails in English unless the user asks for Urdu.", parameters: { type: "OBJECT", properties: { action: { type: "STRING", description: "list | read | reply | send" }, days: { type: "NUMBER" }, unread: { type: "BOOLEAN" }, n: { type: "NUMBER", description: "email number from the list" }, from: { type: "STRING" }, body: { type: "STRING" }, all: { type: "BOOLEAN", description: "reply to all" }, to: { type: "STRING" }, cc: { type: "STRING" }, subject: { type: "STRING" } }, required: ["action"] } },
    { name: "web_search", description: "Search the internet for current outside information (prices, rates, news, standards).", parameters: { type: "OBJECT", properties: { query: { type: "STRING", description: "short English search query" } }, required: ["query"] } },
    { name: "screen_info", description: "List the buttons and fields visible on the app screen right now (use after opening a new screen).", parameters: { type: "OBJECT", properties: {} } },
    { name: "yqi_data", description: "Exact YQI records. Use (silently, it is instant) before answering any question about the one-liner (upload date, orders, planned inspections, late, ship), workload per week, a customer, wastage, a YTM, a report number, a QC stage, a floor, signatures, wash lots, what is stuck, or an AQL sample plan, and to check whether something someone said is true.", parameters: { type: "OBJECT", properties: { what: { type: "STRING", description: "ytm | report | find | overview | aql | oneliner | workload | customer | wastage | articles (repeat vs new articles, previous period, past problems of repeat articles; use customer/from/to)" }, ytm: { type: "STRING", description: "YTM number for what=ytm" }, no: { type: "STRING", description: "report number for what=report, e.g. DM-3-1-CUT-00010" }, stage: { type: "STRING", description: "for find: cutting, changeover, stitching inline, end-line, wash, packing, final, load verification" }, floor: { type: "STRING" }, customer: { type: "STRING" }, from: { type: "STRING", description: "YYYY-MM-DD" }, to: { type: "STRING", description: "YYYY-MM-DD" }, result: { type: "STRING", description: "fail | pass | open" }, pending_sign: { type: "BOOLEAN" }, lot: { type: "NUMBER", description: "for aql: lot / offered qty" }, level: { type: "STRING", description: "for aql: I, II, III, S-1..S-4" }, major: { type: "STRING", description: "major AQL, e.g. 2.5" }, minor: { type: "STRING", description: "minor AQL, e.g. 4.0" }, critical: { type: "STRING" }, cartons: { type: "NUMBER" } }, required: ["what"] } }
  ] }];
  function livePrompt(ctx) {
    return sysPrompt().replace(/INTERNET:[\s\S]*?(?=\n\nDOING THINGS IN THE APP)/, "").replace("then on the same message add [[DO: [steps]]] — a JSON array of steps:", "then STOP and wait. Only after the user agrees, call the app_action tool with steps_json = a JSON array of steps (never speak the steps or any JSON):").replace(/put ALL steps in one DO list/g, "put ALL steps in one app_action call").replace(/Write the marker literally[^.]*\.[^.]*\./, "").replace("For pure questions don't add DO.", "") + "\n\nPC IN LIVE MODE: use pc_mail for a quick inbox look, read or reply; use pc_task for every other computer job (files, Excel, email search and summaries, complaints, reports). Never the pc/agent steps.\n\nLIVE MODE OVERRIDE: never write [[DO: ...]] or [[WEB: ...]] markers — the step list above is passed as steps_json to the app_action tool, and web lookups use the web_search tool." +
      "\n\nYOU ARE SPEAKING LIVE (voice call, often in a meeting room with several people). Start with the answer itself in the first few words — no 'ji bilkul', no 'acha sawal hai'. For any YTM, report, stage, floor, signature, stuck work or AQL question, call yqi_data first (it is instant), then answer. Speak natural Pakistani Urdu like a real person on a call — short, warm, quick. Never read lists or numbers like a robot; round and summarise. Answer only what was asked, then stop and listen. If the user interrupts, stop and listen." +
      "\n\nTOOLS: To do anything in the app, first say in ONE short line what you will do and ask 'Karun?'; when the user agrees (haan/ji/kar do), call app_action with all steps at once, then tell the result in one line. For current outside facts call web_search. If you need to know what is on screen, call screen_info." +
      "\n\n" + (ctx || "") + "\n\n" + screenCtx();
  }
  function liveStart(opt) {
    var L = LIVE = { ready: false, muted: false, playing: false, tool: false, u: "", a: "", heard: false, srcs: [], next: 0, lvl: 0 };
    renderVoice();
    var fail = function (why) {
      if (LIVE !== L) return; liveStop(); HISTORY.push({ role: "sys", text: "Live awaaz shuru nahi hui (" + why + ") — purane tareeqe se chal raha hoon." }); render();
      if (!GREETED) greet(); else toggleMic();
    };
    Promise.all([
      call("/live-token", {}),
      navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }),
      buildCtx("").catch(function () { return ""; })
    ]).then(function (r) {
      if (LIVE !== L) { r[1].getTracks().forEach(function (t) { t.stop(); }); return; }
      L.stream = r[1];
      var AC = window.AudioContext || window.webkitAudioContext;
      L.out = new AC({ sampleRate: 24000 }); L.an = L.out.createAnalyser(); L.an.fftSize = 256; L.an.connect(L.out.destination);
      try { L.inp = new AC({ sampleRate: 16000 }); } catch (e) { L.inp = new AC(); }
      var ws = L.ws = new WebSocket("wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage." + (r[0].api || "v1beta") + ".GenerativeService.BidiGenerateContentConstrained?access_token=" + encodeURIComponent(r[0].token));
      ws.onopen = function () {
        ws.send(JSON.stringify({ setup: {
          model: LIVE_MODEL,
          generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: SETTINGS.gvoice || "Charon" } } } },
          systemInstruction: { parts: [{ text: livePrompt(r[2]) }] },
          tools: LIVE_TOOLS,
          inputAudioTranscription: {}, outputAudioTranscription: {}
        } }));
      };
      ws.onmessage = function (e) { (typeof e.data === "string" ? Promise.resolve(e.data) : e.data.text()).then(function (t) { liveMsg(L, JSON.parse(t), opt); }).catch(function () { }); };
      ws.onclose = function (e) { if (LIVE === L) { if (!L.ready) fail("band: " + e.code); else { liveStop(); if (VOPEN) { HISTORY.push({ role: "sys", text: "Baat-cheet ka waqt khatam — mic dabakar dobara shuru karein." }); render(); } } } };
      ws.onerror = function () { };
      // microphone → 16 kHz PCM → Gemini
      var src = L.inp.createMediaStreamSource(L.stream), proc = L.inp.createScriptProcessor(2048, 1, 1), ratio = L.inp.sampleRate / 16000;
      src.connect(proc); proc.connect(L.inp.destination); L.proc = proc;
      proc.onaudioprocess = function (ev) {
        if (!L.ready || L.muted || !L.ws || L.ws.readyState !== 1) return;
        var f = ev.inputBuffer.getChannelData(0), n = Math.floor(f.length / ratio), i16 = new Int16Array(n), pk = 0;
        for (var i = 0; i < n; i++) { var x = f[Math.floor(i * ratio)]; if (x > 1) x = 1; else if (x < -1) x = -1; i16[i] = x < 0 ? x * 0x8000 : x * 0x7fff; var ax = x < 0 ? -x : x; if (ax > pk) pk = ax; }
        L.lvl = L.lvl * 0.7 + pk * 0.3;
        L.ws.send(JSON.stringify({ realtimeInput: { audio: { data: b64FromI16(i16), mimeType: "audio/pcm;rate=16000" } } }));
      };
    }).catch(function (e) { fail(String(e && e.message || e).slice(0, 80)); });
  }
  function livePlay(L, b64) {
    var bin = atob(b64), n = bin.length >> 1, buf = L.out.createBuffer(1, n, 24000), ch = buf.getChannelData(0), dv = new DataView(new ArrayBuffer(bin.length));
    for (var i = 0; i < bin.length; i++) dv.setUint8(i, bin.charCodeAt(i));
    for (var j = 0; j < n; j++) ch[j] = dv.getInt16(j * 2, true) / 32768;
    var s = L.out.createBufferSource(); s.buffer = buf; s.connect(L.an);
    var now = L.out.currentTime; if (L.next < now + 0.04) L.next = now + 0.04;
    s.start(L.next); L.next += buf.duration; L.srcs.push(s); L.playing = true;
    s.onended = function () { L.srcs = L.srcs.filter(function (x) { return x !== s; }); if (!L.srcs.length) { L.playing = false; renderVoice(); } };
  }
  function liveFlush(L) { L.srcs.forEach(function (s) { try { s.stop(); } catch (e) { } }); L.srcs = []; L.next = 0; L.playing = false; }
  function liveMsg(L, m, opt) {
    if (LIVE !== L) return;
    if (m.setupComplete) {
      L.ready = true; renderVoice(); if (L.out.state === "suspended") L.out.resume();
      var fn = firstName(), hi;
      if (opt && opt.said) { hi = opt.said; HISTORY.push({ role: "user", text: hi }); }
      else if (opt && opt.wake) hi = "(Session started by the wake word. Reply with only: 'Ji" + (fn ? " " + fn + " bhai" : "") + "?')";
      else hi = "(Session started. Greet with only: 'Assalam-o-Alaikum" + (fn ? " " + fn + " bhai" : "") + "! Bataiye, kya karna hai?')";
      GREETED = true;
      L.ws.send(JSON.stringify({ realtimeInput: { text: hi } }));
      return;
    }
    var sc = m.serverContent;
    if (sc) {
      if (sc.interrupted) { liveFlush(L); }
      if (sc.inputTranscription && sc.inputTranscription.text) { if (L.uDone) { L.u = ""; L.uDone = false; } L.u += sc.inputTranscription.text; L.heard = true; }
      if (sc.outputTranscription && sc.outputTranscription.text) { if (L.aDone) { L.a = ""; L.aDone = false; } L.a += sc.outputTranscription.text; }
      if (sc.modelTurn && sc.modelTurn.parts) sc.modelTurn.parts.forEach(function (p) { if (p.inlineData && /audio/.test(p.inlineData.mimeType || "")) livePlay(L, p.inlineData.data); });
      if (sc.turnComplete || sc.generationComplete) {
        if (L.u && !L.uDone) { HISTORY.push({ role: "user", text: L.u.trim() }); L.uDone = true; }
        if (L.a && !L.aDone) { HISTORY.push({ role: "model", text: L.a.trim() }); L.aDone = true; }
        L.heard = false;
      }
      renderVoice(); if (OPEN) render();
    }
    if (m.toolCall && m.toolCall.functionCalls) {
      m.toolCall.functionCalls.forEach(function (fc) {
        var reply = function (res) { if (LIVE === L && L.ws.readyState === 1) L.ws.send(JSON.stringify({ toolResponse: { functionResponses: [{ id: fc.id, name: fc.name, response: { result: String(res).slice(0, 6000) } }] } })); };
        var a = fc.args || {};
        if (fc.name === "screen_info") return reply(screenCtx());
        if (fc.name === "yqi_data") { L.tool = true; renderVoice(); return yqiData(a).then(function (r) { L.tool = false; renderVoice(); reply(r); }); }
        if (fc.name === "web_search") { L.tool = true; renderVoice(); return call("/assistantChat", { text: a.query || "", webq: a.query || "", web: true, history: [], scope: { sessionId: SID }, ctx: "(none)", sys: "Answer from the web search results: 2-3 factual sentences in English with numbers and the source name." }).then(function (d) { L.tool = false; reply(d.text || "no result"); }).catch(function (e) { L.tool = false; reply("search failed: " + (e && e.message || e)); }); }
        if (fc.name === "pc_task") {
          L.tool = true; renderVoice();
          var pr = (typeof a.confirm === "boolean" && AGENT && AGENT.ask) ? agentResume(a.confirm) : agentRun(a.task || "");
          return pr.then(function (r) { L.tool = false; renderVoice(); reply(r && r.ask ? "NEEDS YES: " + r.ask : (r && r.text) || "done"); }, function (e) { L.tool = false; renderVoice(); reply("failed: " + (e && e.message || e)); });
        }
        if (fc.name === "pc_mail") {
          var ps = Object.assign({ t: "pc" }, a, { a: "mail_" + String(a.action || "list").replace(/^mail_/, "") });
          L.tool = true; renderVoice();
          return pcMail(ps).then(function (r) { L.tool = false; renderVoice(); if (/mail_(reply|send)/.test(ps.a)) jobAdd(r); HISTORY.push({ role: "model", text: r }); reply(r + (ps.a === "mail_list" ? "\n(Read this list aloud briefly: number, sender, subject.)" : "")); }, function (e) { L.tool = false; renderVoice(); reply(pcErr(e)); });
        }
        if (fc.name === "app_action") {
          var steps = null; try { steps = JSON.parse(a.steps_json || "[]"); if (!Array.isArray(steps)) steps = [steps]; } catch (e) { return reply("steps_json was not valid JSON"); }
          PLAN_TEXT = a.summary || ""; renderVoice();
          return runSteps(steps).then(function (msg) { reply(msg || "done"); }).catch(function (e) { reply("failed: " + (e && e.message || e)); });
        }
        reply("unknown tool");
      });
    }
    if (m.goAway) { /* server will close soon; nothing to do */ }
  }
  function liveStop() {
    var L = LIVE; if (!L) return; LIVE = null;
    try { if (L.proc) L.proc.disconnect(); } catch (e) { }
    try { if (L.stream) L.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) { }
    try { if (L.ws) L.ws.close(); } catch (e) { }
    try { liveFlush(L); } catch (e) { }
    try { if (L.inp) L.inp.close(); } catch (e) { }
    try { if (L.out) L.out.close(); } catch (e) { }
  }

  // ---------------------------------------------------------------- full-screen voice mode
  var VOPEN = false, ANALYSER = null, VRAF = 0;
  function PENDING_DO_WAIT() { return false; }
  var VCSS = "#jvVoice{position:fixed;inset:0;z-index:2147483647;background:radial-gradient(ellipse at 50% 42%,#13301f 0%,#07120c 55%,#030806 100%);color:#e9f5ec;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:Manrope,sans-serif;animation:jvFade .35s ease;padding:40px 16px calc(120px + env(safe-area-inset-bottom,0px));box-sizing:border-box}" +
    "@keyframes jvFade{from{opacity:0}to{opacity:1}}" +
    "#jvVoice canvas{width:min(72vw,380px,44vh);height:min(72vw,380px,44vh)}" +
    "#jvVoice .vst{font:600 12px Manrope;letter-spacing:.22em;text-transform:uppercase;color:#8fd19a;margin-top:6px;min-height:16px}" +
    "#jvVoice .vme{max-width:min(86vw,640px);text-align:center;color:#9fb6a6;font-size:14px;margin-top:16px;min-height:20px}" +
    "#jvVoice .vai{max-width:min(88vw,680px);text-align:center;font-size:clamp(17px,2.4vw,22px);line-height:1.45;margin-top:10px;min-height:32px;max-height:24vh;overflow:auto;white-space:pre-wrap}" +
    "#jvVoice .vbar{position:absolute;bottom:calc(28px + env(safe-area-inset-bottom,0px));display:flex;gap:18px;align-items:center}" +
    "#jvVoice .vbar button{width:56px;height:56px;border-radius:50%;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.07);color:#fff;font-size:22px;cursor:pointer}" +
    "#jvVoice .vbar button.mic{width:72px;height:72px;font-size:28px;background:#2f7d4a;border-color:#4fb06c}" +
    "#jvVoice .vbar button.mic.on{background:#c0392b;border-color:#e57364}" +
    "#jvVoice .vdo{margin-top:16px;display:flex;gap:10px}#jvVoice .vdo button{border:none;border-radius:22px;padding:10px 22px;font:700 14px Manrope;cursor:pointer}#jvVoice .vdo .ok{background:#4fb06c;color:#fff}#jvVoice .vdo .no{background:rgba(255,255,255,.12);color:#fff}" +
    "#jvVoice.mini{inset:auto;right:14px;bottom:calc(86px + env(safe-area-inset-bottom,0px));width:120px;height:120px;border-radius:50%;padding:0;background:radial-gradient(circle,#13301f,#07120c);box-shadow:0 8px 30px rgba(0,0,0,.45)}#jvVoice.mini>*:not(canvas){display:none!important}#jvVoice.mini canvas{width:120px;height:120px;cursor:pointer}" +
    "#jvVoice .vtop{position:absolute;top:calc(14px + env(safe-area-inset-top,0px));left:18px;right:18px;display:flex;justify-content:space-between;align-items:center;color:#8fb59a;font:700 13px Manrope;letter-spacing:.12em}" +
    // dock: small card at the bottom-right, the app stays visible and usable behind it
    "#jvVoice.dock{inset:auto;right:14px;bottom:calc(84px + env(safe-area-inset-bottom,0px));width:min(400px,calc(100vw - 20px));max-height:52vh;border-radius:20px;padding:12px 14px 10px;display:grid;grid-template-columns:58px 1fr;column-gap:12px;align-items:center;justify-items:start;box-shadow:0 14px 40px rgba(0,0,0,.45);border:1px solid rgba(143,209,154,.25);animation:jvFade .2s ease}" +
    "#jvVoice.dock .vtop{display:none}#jvVoice.dock canvas{grid-row:1/3;width:58px;height:58px;cursor:pointer}" +
    "#jvVoice.dock .vst{margin:0;font-size:10.5px;align-self:end}#jvVoice.dock .vme{margin:2px 0 0;text-align:left;font-size:12.5px;max-width:100%;min-height:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;width:100%;align-self:start}" +
    "#jvVoice.dock .vai{grid-column:1/3;text-align:left;font-size:15px;line-height:1.4;margin-top:8px;min-height:0;max-height:26vh;max-width:100%;width:100%}#jvVoice.dock .vai:empty{display:none}" +
    "#jvVoice.dock .vdo{grid-column:1/3;margin-top:8px}#jvVoice.dock .vdo:empty{display:none}" +
    "#jvVoice.dock .vbar{grid-column:1/3;position:static;margin-top:10px;gap:10px;justify-self:stretch;justify-content:flex-end}" +
    "#jvVoice.dock .vbar button{width:40px;height:40px;font-size:17px}#jvVoice.dock .vbar button.mic{width:46px;height:46px;font-size:20px}" +
    "#jvVoice .vbar button[data-vsz]{font-size:19px}";
  function openVoice(opt) {
    opt = opt || {};
    if (VOPEN) return; VOPEN = true; loadSettings(); wakeStop();
    if (!$("jvVCss")) { var st = document.createElement("style"); st.id = "jvVCss"; st.textContent = VCSS; document.head.appendChild(st); }
    var v = document.createElement("div"); v.id = "jvVoice";
    v.innerHTML = '<div class="vtop"><span>✦ ' + AN.toUpperCase() + '</span><span></span></div><canvas width="760" height="760"></canvas><div class="vst"></div><div class="vme"></div><div class="vai"></div><div class="vdo"></div>' +
      '<div class="vbar"><button data-vchat title="Chat / likh kar">💬</button><button data-vsz title="Full screen / chhota">⤢</button><button class="mic" data-vmic title="Boliye">🎤</button><button data-vx title="Band">✕</button></div>';
    if (SETTINGS.vfull !== true) v.classList.add("dock");
    document.body.appendChild(v);
    var szb = v.querySelector("[data-vsz]"), szUi = function () { szb.textContent = v.classList.contains("dock") ? "⤢" : "⤡"; szb.title = v.classList.contains("dock") ? "Full screen" : "Chhota karein (app dikhe)"; };
    szb.onclick = function () { v.classList.remove("mini"); v.classList.toggle("dock"); SETTINGS.vfull = !v.classList.contains("dock"); try { saveSettings(); } catch (e) { } szUi(); };
    szUi();
    v.querySelector("[data-vx]").onclick = function () { closeVoice(); };
    v.querySelector("[data-vchat]").onclick = function () { closeVoice(); openPanel(); };
    v.querySelector("[data-vmic]").onclick = function () { if (LIVE) { LIVE.muted = !LIVE.muted; renderVoice(); return; } if (SPEAKING) { stopSpeak(); } VOICE_MODE = true; toggleMic(); };
    v.querySelector("canvas").onclick = function () { if (v.classList.contains("mini")) v.classList.remove("mini"); };
    VOICE_MODE = true;
    drawOrb(); renderVoice();
    if (liveOk()) { liveStart(opt); return; }
    if (opt.said) { GREETED = true; sendText(true, opt.said); }
    else if (opt.wake) { GREETED = true; var fn = firstName(), t = "Ji" + (fn ? " " + fn + " bhai" : "") + "?"; HISTORY.push({ role: "model", text: t }); render(); speak(t); }
    else if (!GREETED) greet(); else if (!LISTENING && !SPEAKING && !BUSY) toggleMic();
  }
  function closeVoice(keepTalk) {
    if (LIVE && keepTalk === true) { var vv = $("jvVoice"); if (vv) { vv.classList.remove("mini"); vv.classList.add("dock"); } return; }
    liveStop();
    if (!VOPEN) return; VOPEN = false; cancelAnimationFrame(VRAF);
    if (!keepTalk) { VOICE_MODE = false; stopSpeak(); try { if (RECOG && LISTENING) RECOG.stop(); } catch (e) { } }
    var v = $("jvVoice"); if (v) v.remove();
    setTimeout(wakeStart, 1500);
  }
  function renderVoice() {
    var v = $("jvVoice"); if (!v) return;
    var st = BUSY ? "Soch raha hoon…" : SPEAKING ? "Bol raha hoon" : LISTENING ? "Sun raha hoon…" : "Mic dabakar boliye";
    if (LIVE) st = !LIVE.ready ? "Jud raha hoon…" : LIVE.muted ? "Mic band hai — 🎤 dabayein" : LIVE.playing ? "Bol raha hoon" : LIVE.tool ? "Kaam kar raha hoon…" : LIVE.heard ? "Sun raha hoon…" : "Boliye, main sun raha hoon";
    v.querySelector(".vst").textContent = st;
    var lastU = null, lastA = null; for (var i = HISTORY.length - 1; i >= 0; i--) { var m = HISTORY[i]; if (!lastA && (m.role === "model" || m.role === "sys")) lastA = m; if (!lastU && m.role === "user") lastU = m; if (lastA && lastU) break; }
    var uT = LIVE && LIVE.u ? LIVE.u : lastU ? lastU.text : "", aT = LIVE && LIVE.a ? LIVE.a : lastA ? lastA.text : "";
    v.querySelector(".vme").textContent = uT ? "“" + uT + "”" : "";
    v.querySelector(".vai").innerHTML = aT ? esc(aT).replace(/\*\*([^*\n]+)\*\*/g, "<b>$1</b>") : "";
    var mic = v.querySelector("[data-vmic]"); if (mic) { mic.classList.toggle("on", LIVE ? !LIVE.muted : LISTENING); mic.textContent = LIVE && LIVE.muted ? "🔇" : "🎤"; }
    var d = v.querySelector(".vdo");
    if (PENDING_DO) {
      d.innerHTML = '<button class="ok" data-vy>Haan, karo</button><button class="no" data-vn>Nahi</button>';
      d.querySelector("[data-vy]").onclick = function () { var P = PENDING_DO; PENDING_DO = null; HISTORY = HISTORY.filter(function (m) { return m.role !== "do"; }); if (P) runSteps(P.steps); };
      d.querySelector("[data-vn]").onclick = function () { PENDING_DO = null; HISTORY = HISTORY.filter(function (m) { return m.role !== "do"; }); HISTORY.push({ role: "model", text: "Theek hai, nahi karta." }); render(); };
    } else d.innerHTML = "";
  }
  // animated orb: breathes when idle, ripples when listening, spins when thinking, follows the voice when speaking
  function drawOrb() {
    var v = $("jvVoice"); if (!v) return; var c = v.querySelector("canvas"), g = c.getContext("2d"), W = c.width, H = c.height, t0 = performance.now(), buf = new Uint8Array(128), lvl = 0;
    var frame = function (now) {
      if (!VOPEN) return; var t = (now - t0) / 1000, amp = 0;
      if (LIVE && LIVE.playing && LIVE.an) { LIVE.an.getByteFrequencyData(buf); var s2 = 0; for (var i2 = 2; i2 < 60; i2++) s2 += buf[i2]; amp = Math.min(1, s2 / (58 * 140)); }
      else if (LIVE) amp = LIVE.tool ? 0.14 : 0.06 + Math.min(0.35, (LIVE.lvl || 0) * 3) + 0.03 * Math.sin(t * 2);
      else if (SPEAKING) { if (ANALYSER) { ANALYSER.getByteFrequencyData(buf); var sum = 0; for (var i = 2; i < 60; i++) sum += buf[i]; amp = Math.min(1, sum / (58 * 150)); } else amp = 0.35 + 0.25 * Math.abs(Math.sin(t * 7.3) * Math.sin(t * 3.1)); }
      else if (LISTENING) amp = 0.18 + 0.12 * Math.sin(t * 4);
      else if (BUSY) amp = 0.12;
      else amp = 0.06 + 0.04 * Math.sin(t * 1.6);
      lvl += (amp - lvl) * 0.18;
      g.clearRect(0, 0, W, H); var cx = W / 2, cy = H / 2, R = W * 0.25 * (1 + lvl * 0.35);
      // glow
      var gr = g.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.9); gr.addColorStop(0, "rgba(120,230,150," + (0.35 + lvl * 0.4) + ")"); gr.addColorStop(1, "rgba(20,60,35,0)"); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R * 1.9, 0, 7); g.fill();
      // flowing rings
      for (var k = 0; k < 4; k++) {
        g.beginPath(); var n = 90;
        for (var j = 0; j <= n; j++) { var a = j / n * Math.PI * 2, wob = Math.sin(a * (3 + k) + t * (1.2 + k * 0.5) * (BUSY ? 3 : 1)) * (6 + lvl * 46) + Math.cos(a * (2 + k) - t * 0.9) * (4 + lvl * 20), rr = R * (0.78 + k * 0.09) + wob; var x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; if (j) g.lineTo(x, y); else g.moveTo(x, y); }
        g.strokeStyle = ["rgba(170,255,190,.85)", "rgba(110,220,150,.55)", "rgba(80,190,200,.4)", "rgba(200,255,160,.28)"][k]; g.lineWidth = 3 - k * 0.5; g.stroke();
      }
      // core
      var cg = g.createRadialGradient(cx - R * 0.25, cy - R * 0.3, R * 0.05, cx, cy, R * 0.75); cg.addColorStop(0, "#d9ffe0"); cg.addColorStop(0.45, "#5ec27a"); cg.addColorStop(1, "#14432a"); g.fillStyle = cg; g.beginPath(); g.arc(cx, cy, R * 0.62, 0, 7); g.fill();
      if (LISTENING) { var p = (t % 1.4) / 1.4; g.strokeStyle = "rgba(160,255,180," + (1 - p) * 0.6 + ")"; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, R * (0.9 + p * 0.9), 0, 7); g.stroke(); }
      VRAF = requestAnimationFrame(frame);
    };
    VRAF = requestAnimationFrame(frame);
  }

  // ---------------------------------------------------------------- boot
  var tries = 0;
  (function wait() {
    if (ready()) {
      if (!staffOK()) return; // guests / customers don't get Jarvis
      altronOK().then(function (ok) { if (!ok) return; start(); });
      return;
    }
    if (tries++ > 600) return; // ~60s, then give up quietly
    setTimeout(wait, 100);
  })();
  // Altron is for the owner, plus the people the owner ticks in People & access (meta/altron)
  function altronOK() {
    var em = ""; try { em = String(firebase.auth().currentUser.email || "").toLowerCase(); } catch (e) { }
    if (em && em === String(window.YQI_OWNER || "").toLowerCase()) return Promise.resolve(true);
    try { return firebase.firestore().collection("meta").doc("altron").get().then(function (d) { var L = (d.exists && d.data().emails) || []; return L.indexOf(em) >= 0; }).catch(function () { return false; }); } catch (e) { return Promise.resolve(false); }
  }
  function start() {
      injectCss(); buildOrb(); watchAlerts(); refreshPending(); loadSettings(); setTimeout(function () { if (window.YQNATIVE && !wakeAllowed()) { try { YQNATIVE.wakeStop(); } catch (e) { } } wakeStart(); }, 4000); setTimeout(watchData, 9000); setInterval(watchData, 5 * 60 * 1000); try { if (window.YQNATIVE && YQNATIVE.askNotify) YQNATIVE.askNotify(); else if (window.Notification && Notification.permission === "default") setTimeout(function () { Notification.requestPermission().catch(function () { }); }, 15000); } catch (e) { }
  }
})();
