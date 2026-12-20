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
    var s = document.createElement("style"); s.id = "jvCss"; s.textContent = CSS + BRAIN_CSS; document.head.appendChild(s);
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
  window.YQAI = function (sys, text) { return aiOnce(sys, text).then(function (d) { return d.text || ""; }); };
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
      '<button data-t="brain">Memory</button>' +
      '<button data-t="approve">Approvals</button>' +
      '<button data-t="settings">Settings</button>' +
      "</div>" +
      '<div id="jvBody"></div>' +
      '<div id="jvInputRow"><button class="mic" data-mic title="Speak">🎤</button><label class="ph" title="Photo">📷<input type="file" accept="image/*" aria-label="Photo" style="position:absolute;opacity:0;width:1px;height:1px"></label><input id="jvInput" placeholder="' + AN + ': ask or give a job…"><button data-send title="Send">➤</button></div>' +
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
    var sendPic = function (f) { var i = $("jvInput"), v = i ? i.value : ""; if (i) i.value = ""; TAB = "chat"; askPhoto(f, v); };
    o.querySelector(".ph input").onchange = function (e) { var f = e.target.files[0]; e.target.value = ""; if (f) sendPic(f); };
    o.addEventListener("paste", function (e) { var f = e.clipboardData && e.clipboardData.files && e.clipboardData.files[0]; if (f && /^image\//.test(f.type)) { e.preventDefault(); sendPic(f); } });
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
    else if (TAB === "brain") renderBrain(body);
    else if (TAB === "approve") renderApprovals(body);
    else renderSettings(body);
  }

  // ---------------------------------------------------------------- chat
  function renderChat(body) {
    body.innerHTML = HISTORY.map(function (m) {
      if (m.role === "sys") return '<div class="jvMsg sys">' + esc(m.text) + "</div>";
      if (m.role === "do") return PENDING_DO ? '<div class="jvCard"><b>Shall I do this?</b>' + PENDING_DO.steps.map(function (x) { return esc(x.t === "type" ? "✎ " + x.x + ": " + x.v : x.t === "tap" || !x.t ? "▸ " + x.x : x.t === "home" ? "▸ Home" : x.t === "back" ? "▸ Back" : x.t === "report" ? "📊 Report: " + [x.period, x.customer, x.from && x.from + "→" + (x.to || "")].filter(Boolean).join(" · ") : x.t === "msg" ? "✉ " + x.to + ": " + x.text : x.t === "remember" ? "🧠 Remember: " + (x.text || "") : x.t === "brief" ? "☀ Briefing" : x.t === "excel" ? "⬇ Excel: " + [x.what, x.customer, x.result, x.from && x.from + "→" + (x.to || "")].filter(Boolean).join(" · ") : x.t === "wait" ? "" : stepText(x)).replace(/\n/g, "<br>"); }).filter(Boolean).join("<br>") + '<div class="jvRow"><button class="ok" data-doyes>Yes, do it</button><button class="no" data-dono>No</button></div></div>' : "";
      if (m.file) return '<div class="jvMsg ai">' + esc(m.text) + '<br><a href="' + esc(m.file.url) + '" download="' + esc(m.file.name) + '" style="font-weight:700">⬇ Open / download</a></div>';
      return '<div class="jvMsg ' + (m.role === "user" ? "me" : "ai") + '">' + (m.img ? '<img alt="" src="' + esc(m.img) + '">' : "") + esc(m.text).replace(/\*\*([^*\n]+)\*\*/g, "<b>$1</b>").replace(/^\* /gm, "• ") + "</div>";
    }).join("") + (BUSY ? '<div class="jvMsg ai"><span class="jvDot"></span><span class="jvDot"></span><span class="jvDot"></span></div>' : "");
    body.scrollTop = body.scrollHeight;
    var y = body.querySelector("[data-doyes]"), n = body.querySelector("[data-dono]");
    if (y) y.onclick = doYes;
    if (n) n.onclick = doNo;
  }

  function sendText(byVoice, said) {
    if (byVoice !== true) VOICE_MODE = false;
    var inp = $("jvInput"), text = said != null ? String(said).trim() : (inp ? inp.value.trim() : "");
    if (!text || BUSY) return;
    if (inp && said == null) inp.value = "";
    if (PENDING_DO && /^(haan|han|ha|ji|jee|yes|ok|okay|kar do|karo|theek|ٹھیک|ہاں|جی|کر دو|کرو)(?=\s|$|[.!,،۔])/i.test(text)) { var P = PENDING_DO; PENDING_DO = null; HISTORY = HISTORY.filter(function (m) { return m.role !== "do"; }); HISTORY.push({ role: "user", text: text }); PENDING_DO = P; if (byVoice === true && (SETTINGS.vlock || MEET)) { HISTORY.push({ role: "model", text: "Meeting lock laga hai — Yes button dabayein." }); HISTORY.push({ role: "do" }); render(); return; } doYes(); return; }
    if (PENDING_DO && /^(nahi|nahin|no|mat|cancel|نہیں|مت)(?=\s|$|[.!,،۔])/i.test(text)) { PENDING_DO = null; HISTORY = HISTORY.filter(function (m) { return m.role !== "do"; }); HISTORY.push({ role: "user", text: text }); doNo(); return; }
    PENDING_DO = null; HISTORY = HISTORY.filter(function (m) { return m.role !== "do"; });
    HISTORY.push({ role: "user", text: text });
    if (TAB === "chat") render();
    if (TASK && TASK.wait === "ask" && taskBack("The user answers: " + text)) return;
    if (TASK && TASK.wait === "yes") taskBack("The user did not press Haan and said instead: " + text);
    SAID = byVoice === true;
    var quick = localSteps(text); // simple commands run at once, without the AI
    if (quick) { PLAN_TEXT = text; runSteps(quick, { voice: SAID }); return; }
    var need = needStep(text); if (need) { askStep(need, text); return; }
    ask(text);
  }

  // "tell me when ..." and "from now on do it like this" must really be kept, so the app recognises them itself.
  // The AI only fills in the details; a plain "theek hai" without anything saved cannot happen.
  function needStep(text) {
    var c = String(text || "").toLowerCase().replace(/\s+/g, " ");
    if (/(^| )(hatao|hata do|band karo|mat rakho|stop)( |$)/.test(c)) return "";
    if (/(^| )(to|tou|toh|tab|jab|jaise hi|foran)( \S+){0,4} (bata|khabar|alert|notify|inform|ittila)/.test(c) || /nazar (rakh|laga)/.test(c) || /(tell|alert|notify|inform) me (when|if|as soon)|let me know (when|if)/.test(c) || /(تو|جب)( \S+){0,4} (بتا|خبر|اطلاع)|نظر رکھ/.test(c)) return "watch";
    if (/(^| )(aise|is tarah|yun|yeh|ye|waise) (nahi|nahin|mat)( |$|,)/.test(c) || /(^| )(aage se|agli (dafa|baar|bar)|aa?inda|hamesha|yaad rakh\S*)( |$)/.test(c) || /(^| )(from now on|next time|always|not like (this|that))( |$)/.test(c) || /ایسے نہیں|آئندہ|ہمیشہ|اگلی دفعہ|یاد رکھ/.test(c)) return "learn";
    return "";
  }
  var STEP_SYS = {
    watch: 'A quality manager at a home-textile mill writes in Roman Urdu, Urdu or English. If he wants to be told LATER, when something happens in the inspection records, reply with ONE JSON object only: {"say":"short Roman Urdu name of it","src":"ext|int|capa","customer":"","ytm":"","floor":"","defect":"","result":"fail|pass|overdue|any","oql":0,"avg":false,"days":0,"once":false}. ext = external / buyer inspections (the normal choice), int = floor / internal inspections, capa = CAPA; overdue only for capa. oql = the % limit if he names one, else 0; avg true only for an average over days. once true only if he says one time. Put in only what he said, leave the rest empty. If he asks about now or the past, or about something else, reply {"none":true}.',
    learn: 'A quality manager corrects his assistant or says how it must work from now on, in Roman Urdu, Urdu or English. Reply with ONE JSON object only: {"rule":"one clear general rule in Roman Urdu, in his meaning, with any formula or word exactly as he gave it","replaces":"id of an older rule it changes, else empty"}. Reply {"none":true} if it is a question, a one-time order, a password, or a remark about a person. Never make a rule that changes recorded numbers or skips a confirmation.' };
  function askStep(need, text) {
    if (SAID && voiceLocked([{ t: need }])) { HISTORY.push({ role: "model", text: LOCK_MSG }); render(); if (SETTINGS.autoSpeak) speak(LOCK_MSG); return; }
    BUSY = true; render(); var last = HISTORY.filter(function (m) { return m.role === "model"; }).slice(-1)[0];
    aiOnce(STEP_SYS[need], text, need === "learn" ? "Assistant's last answer: " + String(last && last.text || "").slice(0, 600) + "\n\nOlder rules:\n" + ((SETTINGS.learned || []).map(function (x) { return x.id + ": " + x.rule; }).join("\n") || "(none)") : "Today: " + wDate(0)).then(function (d) {
      BUSY = false; var j = jsonIn(d.text); if (!j || j.none || (need === "learn" ? !j.rule : !j.src)) return ask(text);
      j.t = need; delete j.type; if (need === "watch" && !j.say) j.say = text.slice(0, 120);
      var more = need === "watch" ? [{ ext: "external inspections", "int": "floor inspections", capa: "CAPA" }[j.src] || "external inspections", j.customer, j.ytm && "YTM " + j.ytm, j.floor, j.defect, j.result !== "any" && j.result, +j.oql ? (j.avg ? "average " : "") + "OQL " + j.oql + "% se upar" : ""].filter(Boolean).join(" · ") : "";
      PLAN_TEXT = text; hold([j], 0, need === "watch" ? "Nazar rakhun? " + j.say + " (" + more + ")" : "Yeh aage ke liye yaad rakhun?\n" + j.rule);
    }).catch(function () { BUSY = false; ask(text); });
  }

  var SAID = false; // the last request was spoken
  function ask(text, opt) {
    opt = opt || {};
    BUSY = true; render(); stopSpeak();
    var geminiHistory = HISTORY.filter(function (m) { return m.role === "user" || m.role === "model"; }).slice(-10).map(function (m) {
      return { role: m.role === "user" ? "user" : "model", parts: [{ text: m.text }] };
    });
    buildCtx(text).catch(function () { return ""; }).then(function (ctx) {
      var en = /^[\x00-\x7F]*$/.test(text) && (text.match(/\b(the|is|are|was|were|what|which|who|how|many|did|does|right|reports?|waiting|please|tell|show|says?)\b/gi) || []).length >= 2;
      var cmp = /kaun sahi|who is right|kis ki baat|kaun theek|which one is right/i.test(text);
      var body = { text: text + (en ? "\n\n(Reply in English only.)" : "") + (cmp ? "\n\n(For 'who is right': first write each person's figure, then the recorded figure from the data, then name the person whose figure matches the record.)" : ""), history: geminiHistory.slice(0, -1), scope: { sessionId: SID }, ctx: (ctx || "") + "\n\n" + screenCtx(), sys: sysPrompt() };
      if (opt.webq) { body.web = true; body.webq = opt.webq; }
      return call("/assistantChat", body);
    }).then(function (d) {
      var t = String(d.text || "").trim();
      var w = /\[\[WEB:\s*([^\]]+)\]\]/i.exec(t);
      if (w && !opt.webq) { HISTORY.push({ role: "sys", text: "🌐 Looking on the internet…" }); render(); return ask(text, { webq: w[1].trim() }); }
      t = t.replace(/\[\[WEB:[^\]]*\]\]/gi, "").trim();
      var steps = null, di = t.indexOf("[[DO:");
      if (di >= 0) {
        var raw = t.slice(di + 5), a1 = raw.indexOf("["), a2 = raw.lastIndexOf("]");
        if (a1 >= 0 && a2 > a1) { for (var cut = a2; cut > a1 && !steps; cut = raw.lastIndexOf("]", cut - 1)) { try { steps = JSON.parse(raw.slice(a1, cut + 1)); if (!Array.isArray(steps)) steps = [steps]; } catch (e) { steps = null; } } }
        t = t.slice(0, di).trim();
      }
      if (!steps) { var cb = /```(?:json)?\s*(\[[\s\S]*?\])\s*```/.exec(t) || /(\[\s*\{\s*"t"\s*:[\s\S]*\])\s*$/.exec(t); if (cb) { try { var st2 = JSON.parse(cb[1]); if (Array.isArray(st2) && st2.length && st2[0] && st2[0].t) { steps = st2; t = t.replace(cb[0], "").trim(); } } catch (e) { } } }
      BUSY = false;
      if (steps && steps.length && SAID && voiceLocked(steps)) { steps = null; t = LOCK_MSG; }
      HISTORY.push({ role: "model", text: t || (steps ? "Ye kaam karun?" : "(jawab nahi mila)") });
      if (steps && steps.length) { if (SETTINGS.auto && !steps.some(riskOf)) { PLAN_TEXT = t; HISTORY.push({ role: "sys", text: "⚡ Auto mode: doing it…" }); setTimeout(function () { runSteps(steps, { voice: SAID }); }, 50); } else { PENDING_DO = { steps: steps, text: t }; PLAN_TEXT = t; HISTORY.push({ role: "do" }); } }
      render();
      if (d.pendingActions && d.pendingActions.length) {
        HISTORY.push({ role: "sys", text: d.pendingActions.length + " kaam approval ke liye bheje — Approvals tab dekhein." });
        refreshPending(); render();
      }
      saveChat(); if (SETTINGS.autoSpeak && t) speak(t);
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
    "Front page (Home): search box 'Search YTM, PO, inspection or CAPA number'; alerts bell; customer picker 'All customers'; period picker. Big cards: 'Inspections' (book/assign/report inline, final, PP meeting, fabric), 'Inspection Summary' (floor + external data, reports, PPT decks), 'CAPA tracker', 'Repacking' (repacks after inspection: done/due/late). 'Needs you' list on right (failed inspections, overdue CAPA, OQL over limit).",
    "Quick access tiles: 'Orders & specs' (customer workspaces and spec folders — every customer, Bedsure and Target included, opens the same way; Excel/PDF reader shows files exactly as made), 'Data & export' (every list as Excel), 'Add data' (upload Excel/CSV), 'One-liner' (one screen with two tabs: Orders = the YTM plan upload, Workload = customer load per week/month), 'Inspection vs loading' (custom date range), 'Upload center' (the 4 data files: external, internal + Inspectorio, one-liner, loading — shows how old each is), 'People', 'Lock app'. Inspections show only Quality Metro (the QA, QC and SOMS parts were removed). There is no Wastage screen, no Target Desk and no Bedsure desk any more.",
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
      "STEP RULES: {\"t\":\"scroll\",\"dir\":\"up|down|top|bottom\"} scrolls. For 'doosra / teesra / aakhri' add n to a tap: {\"t\":\"tap\",\"x\":\"Open\",\"n\":2}, n:-1 = last; x:\"row\" = rows of the list on screen. The app itself checks every step and stops for a Yes button before sending, submitting, approving, uploading or deleting. Never say a thing is done unless the result says 'Ho gaya'. If the result says it stopped, is not confirmed or needs the Yes button, say exactly that and do not call the steps again.",
      "MORE STEPS: {\"t\":\"watch\",\"say\":\"short name\",\"src\":\"ext|int|capa\",\"customer\":\"\",\"ytm\":\"\",\"floor\":\"\",\"defect\":\"\",\"result\":\"fail|pass|overdue|any\",\"oql\":2.5,\"avg\":false,\"days\":30,\"once\":false} when the user wants to be told later ('fail ho to batana', 'nazar rakhna'); ext = external / buyer inspections, int = floor inspections; oql = only above this % (leave out if not asked); avg:true = the customer's average over days. {\"t\":\"unwatch\",\"x\":\"words of its name\"} removes one, {\"t\":\"watches\"} lists them. {\"t\":\"task\",\"goal\":\"full goal with customer, period and what to deliver\"} for a job that needs several look-ups or a look at results in between; never for one simple question or one tap. {\"t\":\"meeting\",\"title\":\"\",\"names\":[\"\"]} starts writing down a meeting, {\"t\":\"meeting\",\"stop\":true} ends it with minutes.",
      "COUNTS: If you give a count of records, the list under it must have exactly that many lines, or say how many are left out. PROMISES: Never say you will remember something or tell the user later unless this same message carries the learn / watch step.",
      "LEARNING: When the user corrects how you work, calculate, name or word something ('aise nahi, aise', 'agli dafa…', 'hamesha…'), fix the answer now and add {\"t\":\"learn\",\"rule\":\"one clear general rule in the user's meaning\",\"replaces\":\"id of an older rule it changes, else empty\"}. Not for one-off facts, recorded numbers, passwords or personal remarks about people.",
      "MORNING BRIEFING / 'kya haal hai' / 'aaj ka status': answer from the data block in 3-4 short spoken sentences (yesterday, this month, OQL over limit, overdue CAPA).",
      "DATA (QC CHAIN): The data block also has every app report of the QC chain (cutting, changeovers, stitching inline, end-line, packing, QA final, load verification), their report numbers, results, floor/section, signatures and links, plus the one-liner for each YTM. The 'Looked up for this question' part is the exact record — trust it first. In voice mode call the yqi_data tool for any YTM, report number, stage, floor or AQL question before answering.",
      "YOU KNOW THE APP: You are part of YQI and already know every screen and every number in the data block (one-liner, workload, inspections, QC chain, CAPA). Never say 'main jaa kar dekhta hoon', 'let me check the screen', 'main app khol kar batata hoon' or ask the user to look themselves. Answer at once from the data block; in voice, call yqi_data silently and answer. Open a screen only when the user asks you to open or show something.",
      "WHERE DATA COMES FROM: One-liner = the weekly Order Book Excel (e.g. 'Order Book 3 Dec 2026.xlsx') uploaded on the One-liner screen — gives every YTM's customer, program, floor, qty, cut, packed, exported, planned inspection date and ship date; Orders, bookings, inspection forms and Workload read it. Workload = sets per week by planned inspection date from the one-liner. Inspection Summary / Quality Intelligence = internal and external inspections from WhatsApp messages (#INTERNAL / #EXTERNAL in the inspection groups, read every 5 min) and Excel uploads. QC chain reports = filled in the app by QC (cutting → load verification). CAPA = CAPA tracker. Everything is stored in Firebase (files in Cloudflare D1). There is no other database or backup copy.",
      "MEETING & FACT-CHECK: You are often used live in management meetings with several people talking (GM, SGM, managers, QA, production). Treat every question seriously and answer fast. When someone states a fact or asks 'kya yeh sahi hai / is this right / who is right', check it against the data first, then give the verdict in the first words: 'Ji, record ke mutabiq sahi hai — …' or 'Record thoda alag kehta hai — …', with the exact number, date and report number. Be respectful to everyone: never use words like 'ghalat', 'jhoot' or 'wrong' about what a person said — say 'record ke mutabiq …' and give the recorded figure. Cutting has two wastage figures: production wastage (post-cutting, waste ÷ available) and QC wastage (defect meters ÷ consumed meters) — say which one you mean. If the record doesn't have it, say clearly that it is not recorded in YQI and who/where to confirm. Never guess to please someone.",
      "INTRODUCTION: If asked to introduce yourself (apna taaruf / introduce yourself / who are you), say in 3 short spoken sentences: you are Altron, the quality partner inside YQI; you know every report of every YTM from cutting to container — wastage, inspections, AQL, signatures, CAPA — and can check any figure on the spot; you can open any report, make Excel and meeting reports, and give practical advice. Confident, warm, no boasting, no jokes.",
      "ADVICE: When asked for a suggestion (mashwara), give 1-2 concrete, practical steps that make the work easier on a Pakistani home-textile floor — who should do what, which check or report, by when, and the expected effect. Grounded in quality practice (AQL, root cause, line checks, shade, measurements). No lectures, no generic theory, no jokes, no flattery, no filler, nothing odd that people could laugh at. LANGUAGE: reply in the language of the latest question — an English question gets a fully English answer, a Roman-Urdu question gets Roman Urdu. Use 'record ke mutabiq / as per the record' only when checking a claim, not for every answer.",
      learnedText(),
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
  // ---- which steps need a "Haan" every time, also in Auto mode and live voice
  var RISKY = /(^|[^a-z])(send|submit|approve|reject|sign|sign ?out|log ?out|delete|remove|erase|discard|publish|release|upload|import|confirm|finali[sz]e|assign|revoke|block|unblock|replace|overwrite|close capa|reset (?:data|password)|bhej(?:o|do| do)?|hata(?:o| do)?|mita(?:o| do)?)(?![a-z])|بھیج|حذف|مٹا|ہٹا|منظور/i;
  var SAFE_LABEL = /^\W*(upload cent(?:er|re)|release notes?|sign in)\W*$/i;
  function riskyLabel(x) {
    x = String(x || "").replace(/\s+/g, " ").trim(); if (!x || SAFE_LABEL.test(x)) return false;
    return RISKY.test(x.length > 45 ? x.split(" ").slice(0, 3).join(" ") : x); // long text = a card, its title decides
  }
  function kind(s) { return s.t || s.type || "tap"; }
  function riskOf(s) { s = s || {}; var t = kind(s); return t === "msg" || t === "learn" || (t === "meeting" && !s.stop) || (t === "tap" && riskyLabel(s.x)); }
  function stepText(s) { var t = kind(s); return t === "msg" ? "✉ " + s.to + ": " + s.text : t === "learn" ? "🧠 Remember: " + (s.rule || s.text || "") : t === "meeting" ? "📝 Write the meeting: " + (s.title || "") : t === "watch" ? "👁 Watch: " + watchText(s) : t === "task" ? "⚙ " + (s.goal || "") : t === "report" || t === "excel" ? "⬇ " + [t, s.what, s.period, s.customer, s.result, s.from, s.to].filter(Boolean).join(" ") : t === "type" ? "✎ " + s.x + ": " + s.v : t === "tap" ? "▸ " + s.x + (s.n ? " (#" + (s.n < 0 ? "last" : s.n) + ")" : "") : t; }

  // ---- finding the button or field
  var ROWS = "[data-ord], .cpRow, tbody tr", ROW_WORD = /^(row|rows|report|reports|inspection|entry|record|order|line|)$/i;
  function shown(e) { if (e.closest && e.closest("#jvPanel, #jvVoice, #jvOrb")) return false; var r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(e).visibility !== "hidden"; }
  function labelOf(e, fields) { return String(fields ? (e.placeholder || e.getAttribute("aria-label") || e.name || "") : (e.getAttribute("aria-label") || e.innerText || e.title || "")).replace(/\s+/g, " ").trim(); }
  function inner(L) { return L.filter(function (c) { return !L.some(function (o) { return o !== c && c.e.contains(o.e); }); }); }
  // → { el, label, score } or { err, opts }
  function pick(x, fields, n) {
    x = String(x || "").toLowerCase().replace(/\s+/g, " ").trim(); n = +n || 0;
    var L = [], top = 0;
    if (n && !fields && ROW_WORD.test(x)) {
      document.querySelectorAll(ROWS).forEach(function (e) { if (shown(e)) L.push({ e: e, t: labelOf(e) }); });
      L = inner(L); top = 3;
    } else {
      if (!x) return { err: "none" };
      document.querySelectorAll(fields ? "input, textarea, select" : "button, a, [role=button], .tp, .cpM, .cpRow, [data-ord], label, li, [onclick]").forEach(function (e) {
        if (!shown(e)) return; var t = labelOf(e, fields), l = t.toLowerCase(); if (!l) return;
        var sc = l === x ? 3 : l.indexOf(x) === 0 ? 2 : l.indexOf(x) >= 0 ? 1 : 0; if (sc) { L.push({ e: e, t: t, sc: sc }); if (sc > top) top = sc; }
      });
      L = inner(L.filter(function (c) { return c.sc === top; }));
    }
    if (!L.length) return { err: "none" };
    var out = function (c) { return { el: c.e, label: c.t, score: top }; };
    if (n) { var i = n < 0 ? L.length + n : n - 1; return L[i] ? out(L[i]) : { err: "few", count: L.length }; }
    var names = {}; L.forEach(function (c) { names[c.t] = 1; }); names = Object.keys(names);
    if (!fields && L.length > 1 && ((top === 1 && names.length > 1) || L.some(function (c) { return riskyLabel(c.t); }))) return { err: "many", count: L.length, opts: names };
    return out(L.slice().sort(function (a, b) { return a.t.length - b.t.length; })[0]);
  }
  function findEl(x, fields) { var r = pick(x, fields); return r.el || null; }

  // ---- did anything really change?
  function docs() { var D = [document]; document.querySelectorAll("iframe").forEach(function (f) { try { if (f.contentDocument && f.contentDocument.body) D.push(f.contentDocument); } catch (e) { } }); return D; }
  function shot() {
    var txt = [], st = [];
    docs().forEach(function (d) {
      Array.prototype.forEach.call(d.body.children, function (e) { if (!/^jv(Panel|Voice|Orb)$/.test(e.id) && !/^(SCRIPT|STYLE)$/.test(e.tagName)) txt.push(e.innerText || ""); });
      d.querySelectorAll("button, a, input, select, textarea, [role=tab], [aria-expanded], dialog").forEach(function (e) {
        if (d === document && e.closest("#jvPanel, #jvVoice, #jvOrb")) return;
        st.push((typeof e.className === "string" ? e.className : "") + "|" + (e.type === "password" ? "" : e.value || "") + "|" + (e.checked ? 1 : 0) + (e.disabled ? "d" : "") + (e.open ? "o" : "") + (e.getAttribute("aria-expanded") || "") + (e.getAttribute("aria-selected") || ""));
      });
    });
    return location.href + "\n" + txt.join("\n").replace(/\b\d{1,2}:\d{2}(:\d{2})?( ?[ap]m)?\b/gi, "") + "\n" + st.join("\n"); // a running clock is not a change
  }
  function notes() { var L = []; docs().forEach(function (d) { d.querySelectorAll("[role=alert], [class*=toast], [id*=toast], [id*=Toast], [class*=error]").forEach(function (e) { var t = (e.innerText || "").replace(/\s+/g, " ").trim(); if (t && t.length < 220 && e.getBoundingClientRect().height > 1) L.push(t); }); }); return L; }
  var BAD = /\b(not (?:saved|sent|connected|done|allowed|found)|could ?n[o']t|failed to|error|invalid|required|missing|denied|try again)\b|nahi ho|nahi hua/i;
  // runs act(), then waits for the screen to change → { ok, err }
  function act(fn, ms) {
    var before = shot(), seen = notes(), said = "", old = window.alert, t0 = Date.now();
    window.alert = function (m) { said = String(m); return old.apply(window, arguments); };
    try { fn(); } catch (e) { said = "error: " + (e && e.message || e); }
    return (function look() {
      return sleep(250).then(function () {
        var ch = shot() !== before; if (!ch && !said && Date.now() - t0 < (ms || 3000)) return look();
        return sleep(450).then(function () {
          window.alert = old;
          var bad = said || notes().filter(function (n) { return seen.indexOf(n) < 0 && BAD.test(n); })[0] || "";
          return { ok: ch && !bad, err: bad };
        });
      });
    })();
  }

  // ---- the same send / submit twice
  var SENT = {}, AGAIN = new WeakSet(), RUNNING = false, CHOICE = null, REPEAT_MS = 120000;
  function sentKey(s) { var h = document.querySelector("h1, .hdT, .ycpH, .cpH"); return kind(s) === "msg" ? "msg|" + String(s.to).toLowerCase().trim() + "|" + String(s.text).trim() : "tap|" + String(s.x).toLowerCase().trim() + "|" + (s.n || "") + "|" + location.hash + "|" + (h ? h.textContent.trim().slice(0, 80) : ""); }

  function clearDo() { PENDING_DO = null; HISTORY = HISTORY.filter(function (m) { return m.role !== "do"; }); }
  function doYes() {
    var P = PENDING_DO, L = LIVE; clearDo(); if (!P) return;
    runSteps(P.steps, { ok: true }).then(function (msg) {
      if (L && LIVE === L && L.ws && L.ws.readyState === 1) L.ws.send(JSON.stringify({ realtimeInput: { text: "(The user pressed Haan. Result: " + msg + " Tell the user this in one short line.)" } }));
      if (!PENDING_DO) taskBack("The user pressed Haan. " + msg);
    });
  }
  function doNo() { clearDo(); HISTORY.push({ role: "model", text: "Theek hai, nahi karta." }); render(); taskBack("The user said NO to these steps. Do not try them again."); }
  // stop before step i and show the Haan / Nahi buttons
  function hold(steps, i, why) {
    clearDo(); PENDING_DO = { steps: steps.slice(i), text: why };
    HISTORY.push({ role: "model", text: why }); HISTORY.push({ role: "do" });
    if (!LIVE && !VOPEN && !OPEN) { TAB = "chat"; openPanel(); } else render();
    if (!LIVE && SETTINGS.autoSpeak) speak(why);
    return why + (LIVE ? " [NOT DONE YET: the user must press the Yes button on the screen]" : "");
  }

  // opt.ok = the user has just said yes to exactly these steps
  function runSteps(steps, opt) {
    opt = opt || {}; CHOICE = null;
    steps = (steps || []).filter(function (s) { return s && typeof s === "object"; });
    if (RUNNING) return Promise.resolve("Pehle wala kaam abhi chal raha hai — naya kaam shuru nahi kiya.");
    if (opt.voice && voiceLocked(steps)) { if (!LIVE) { say(LOCK_MSG); if (SETTINGS.autoSpeak) speak(LOCK_MSG); } return Promise.resolve(LOCK_MSG + " [NOT DONE]"); }
    if (!opt.ok && steps.some(riskOf)) return Promise.resolve(hold(steps, 0, "Yeh kaam aap ki haan ke baghair nahi karunga: " + steps.filter(riskOf).map(stepText).join("; ") + ". Karun?"));
    RUNNING = true;
    var vv = $("jvVoice"); if (vv && !vv.classList.contains("dock")) { vv.classList.remove("mini"); vv.classList.add("dock"); var sz = vv.querySelector("[data-vsz]"); if (sz) sz.textContent = "⤢"; }
    closePanel(); closeVoice(true);
    if (LIVE) LIVE.tool = true;
    var i = 0, fail = "", held = "", unsure = []; DONE = [];
    var stop = function (t) { fail = t; };
    var tap = function (s, at) {
      var tries = 0;
      return (function go() {
        var r = pick(s.x, 0, s.n);
        if (r.err === "none" && tries++ < 6) return sleep(500).then(go);
        if (r.err === "none") return stop("“" + s.x + "” screen par nahi mila");
        if (r.err === "few") return stop("yahan sirf " + r.count + " hain");
        if (r.err === "many") { CHOICE = { steps: steps.slice(at), count: r.count }; return stop("“" + s.x + "” " + r.count + " jagah hai" + (r.opts.length > 1 ? " (" + r.opts.slice(0, 4).map(function (o) { return o.slice(0, 40); }).join(", ") + ")" : "") + ". Kaunsa — pehla, doosra ya aakhri?"); }
        if (r.el.disabled || r.el.getAttribute("aria-disabled") === "true") return stop("“" + r.label.slice(0, 60) + "” button abhi band hai");
        if (riskyLabel(r.label) && !(opt.ok && riskyLabel(s.x))) { if (!s.n) s.x = r.label; else s.x = r.label, s.n = 0; held = hold(steps, at, "Yeh button “" + r.label.slice(0, 60) + "” hai. Dabaun?"); return; }
        var file = /⬇|download|excel|\bpdf\b|\bppt|print|export|copy/i.test(r.label), on = /(^|\s)(on|active|sel|selected)(\s|$)/.test(String(r.el.className)) || r.el.getAttribute("aria-selected") === "true";
        r.el.scrollIntoView({ block: "center" });
        return act(function () { r.el.click(); }, riskyLabel(r.label) ? 6000 : 3000).then(function (a) {
          if (a.err) return stop("“" + r.label.slice(0, 60) + "” dabaya, lekin app ne kaha: " + a.err);
          if (a.ok || on) return;
          if (file) return void unsure.push("“" + r.label.slice(0, 60) + "” daba diya — file utri ya nahi, Downloads mein dekh lein");
          stop("“" + r.label.slice(0, 60) + "” dabaya lekin screen par kuch nahi badla, is liye confirm nahi hua");
        });
      })();
    };
    var one = function (s, at) {
      var t = kind(s);
      if (riskOf(s) && !/^(learn|meeting)$/.test(t)) {
        var k = sentKey(s), ago = Date.now() - (SENT[k] || 0);
        if (ago < REPEAT_MS && !AGAIN.has(s)) { AGAIN.add(s); held = hold(steps, at, "Yeh kaam " + Math.max(1, Math.round(ago / 1000)) + " second pehle ho chuka hai: " + stepText(s) + ". Dobara karun?"); return; }
        if (t === "msg") SENT[k] = Date.now(); // noted before it runs: an unclear result must not be repeated by itself
      }
      if (t === "home") { var h = findEl("‹ home") || findEl("home"); return h ? act(function () { h.click(); }, 1500) : null; }
      if (t === "back") return act(function () { try { if (window.YQBACK && YQBACK.back) YQBACK.back(); else history.back(); } catch (e) { history.back(); } }, 2000).then(function (a) { if (!a.ok) stop(a.err || "wapas nahi gaya — screen wahi hai"); });
      if (t === "wait") return sleep(Math.min(5000, +s.ms || 800));
      if (t === "scroll") return scrollStep(s.dir).then(function (m) { if (!m) unsure.push(/^(up|top)$/.test(s.dir) ? "Page pehle se sab se upar hai" : "Page ka aakhir aa gaya"); });
      if (t === "excel") return makeExcel(s).then(function (r) { DONE.push(r); }, function (e) { stop("Excel nahi bani (" + (e && e.message || e) + ")"); });
      if (t === "report") return makeReport(s).then(function (r) { DONE.push(r); }, function (e) { stop("Report nahi bani (" + (e && e.message || e) + ")"); });
      if (t === "msg") return sendMsg(s).then(function (r) { DONE.push(r); }, function (e) { if (/nahi mila|log hain|load nahi/.test(e && e.message || "")) delete SENT[k]; stop("Message nahi gaya (" + (e && e.message || e) + ")"); });
      if (t === "remember") { remember(s.text || s.v || ""); DONE.push("yaad rakh liya"); return; }
      if (t === "learn") { var lr = learn(s); if (!lr) return stop("seekhne ki baat khali thi"); DONE.push("yaad rakh liya: " + lr); return; }
      if (t === "watch") return watchAdd(s).then(function (r) { DONE.push(r); }, function (e) { stop("Nazar nahi lagi (" + (e && e.message || e) + ")"); });
      if (t === "unwatch") { DONE.push(watchDel(s.x)); return; }
      if (t === "watches") { DONE.push((SETTINGS.watches || []).length ? "in par nazar hai: " + SETTINGS.watches.map(watchText).join("; ") : "abhi kisi cheez par nazar nahi"); return; }
      if (t === "task") { if (!s.goal) return stop("kaam khali tha"); DONE.push(taskStart(s.goal)); return; }
      if (t === "meeting") { if (s.stop) { if (!MEET) return stop("koi meeting nahi chal rahi"); meetEnd(); DONE.push("minutes ban rahe hain"); return; } DONE.push(meetStart(s)); return; }
      if (t === "brief") return briefing().then(function (b) { DONE.push("briefing"); HISTORY.push({ role: "model", text: b }); });
      if (t === "type") {
        var f = findEl(s.x, 1), v = String(s.v == null ? "" : s.v); if (!f) return stop("“" + s.x + "” khaana nahi mila");
        if (f.type === "password") return stop("password main nahi likhta");
        f.focus();
        if (f.tagName === "SELECT") { var o = Array.prototype.filter.call(f.options, function (q) { return q.text.trim().toLowerCase() === v.trim().toLowerCase() || q.value === v; })[0]; if (!o) return stop("“" + s.x + "” mein “" + v + "” nahi hai"); v = o.value; }
        f.value = v; f.dispatchEvent(new Event("input", { bubbles: true })); f.dispatchEvent(new Event("change", { bubbles: true }));
        return sleep(400).then(function () {
          var g = f.isConnected ? f : findEl(s.x, 1), z = function (q) { return String(q || "").replace(/[^\p{L}\p{N}]/gu, "").toLowerCase(); };
          if (g && z(g.value) !== z(v)) stop("“" + s.x + "” mein likha hua nahi ruka");
        });
      }
      if (t !== "tap") return stop("“" + t + "” kaam mujhe nahi aata");
      return tap(s, at);
    };
    var next = function () {
      if (i >= steps.length || fail || held) return Promise.resolve();
      var at = i++, s = steps[at], k = riskOf(s) && kind(s) === "tap" ? sentKey(s) : "", r;
      return Promise.resolve(one(s, at)).then(function () { if (k && !held && !CHOICE && !/nahi mila|abhi band/.test(fail)) SENT[k] = Date.now(); return next(); });
    };
    return next().catch(function (e) { fail = String(e && e.message || e); }).then(function () {
      RUNNING = false; if (LIVE) LIVE.tool = false;
      if (held) return held;
      var what = (PLAN_TEXT || "").replace(/^(theek hai|ji|ok|acha|achha)[\s,—-]*/i, "").replace(/\s*(karun|karoon|kar doon|kar dun)\s*\?\s*$/i, "").trim();
      var did = DONE.concat(unsure), msg = fail ? fail.charAt(0).toUpperCase() + fail.slice(1) + (/\?$/.test(fail) ? "" : ". Main wahin ruk gaya") + (did.length ? ". Is se pehle: " + did.join("; ") : "") + (/\?$/.test(fail) && !did.length ? "" : ".") : unsure.length ? did.join("; ") + "." : "Ho gaya" + (DONE.length ? " — " + DONE.join("; ") : "") + ".";
      HISTORY.push({ role: fail ? "sys" : "model", text: msg });
      saveChat();
      jobAdd((fail ? "✗ " : "") + (what ? what + " → " : "") + msg);
      try { if (window.YQNATIVE && YQNATIVE.notify) YQNATIVE.notify({ title: AN, body: msg, tag: "jarvis" }); else if (window.Notification && Notification.permission === "granted" && document.hidden) new Notification(AN, { body: msg }); } catch (e) { }
      if (LIVE) { renderVoice(); return msg; }
      if (CHOICE && !OPEN && !VOPEN) { TAB = "chat"; openPanel(); }
      if (SETTINGS.autoSpeak) speak(msg);
      return msg;
    });
  }
  function scrollStep(dir) {
    var up = /^(up|top)$/.test(dir), all = /^(top|bottom)$/.test(dir), e = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    while (e && e !== document.body && e !== document.documentElement && !(e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement;
    if (!e || e === document.body || e === document.documentElement) e = document.scrollingElement;
    var a = e.scrollTop; e.scrollTop = all ? (up ? 0 : e.scrollHeight) : a + (up ? -1 : 1) * e.clientHeight * 0.8;
    return sleep(350).then(function () { return Math.abs(e.scrollTop - a) > 2; });
  }

  // ---- simple commands, done without the AI (free and instant). Anything unclear returns null and goes to the AI.
  var ORD = [[/^(pehl[aeiy]+|pahl[aeiy]+|first|1st|پہل[ایے])$/, 1], [/^(d(?:oo|u)sr[aeiy]+|second|2nd|دوسر[ایے])$/, 2], [/^(t(?:ee|i)sr[aeiy]+|third|3rd|تیسر[ایے])$/, 3], [/^(chauth[aeiy]+|chouth[aeiy]+|fourth|4th|چوتھ[ایے])$/, 4], [/^(paanchv\S*|panchv\S*|fifth|5th|پانچو\S*)$/, 5], [/^(aakhri|akhri|akhiri|aakhiri|last|آخری)$/, -1]];
  var URDU = { "کیپا": "capa", "ہوم": "home", "چیٹ": "chat", "سیٹنگ": "settings", "سیٹنگز": "settings", "انسپیکشن": "inspections", "انسپکشن": "inspections", "سمری": "summary", "ری پیکنگ": "repacking", "رپورٹ": "report" };
  function ordOf(w) { for (var i = 0; i < ORD.length; i++) if (ORD[i][0].test(w)) return ORD[i][1]; return 0; }
  function localSteps(text) {
    var c = String(text || "").toLowerCase().replace(/[.!?,،۔؟]+/g, " ").replace(/\s+/g, " ").trim(); if (c.length > 60) return null;
    c = c.replace(new RegExp("^(?:hey |ok |okay )?" + wakeRe().source + " ", "i"), "").replace(/^(zara|please|bhai|ab|acha) /, "").replace(/ (please|zara|bhai)$/, "").trim();
    var go = "(?: (?:scroll )?(?:karo|kar do|kardo|jao|chalo|کرو|کر دو|جاؤ))?";
    if (new RegExp("^(?:scroll down|(?:neeche|niche|neechay|نیچے)(?: scroll)?)" + go + "$").test(c)) return [{ t: "scroll", dir: "down" }];
    if (new RegExp("^(?:scroll up|(?:upar|oopar|uper|اوپر)(?: scroll)?)" + go + "$").test(c)) return [{ t: "scroll", dir: "up" }];
    if (/^(?:sab se|bilkul) (?:neeche|niche|نیچے)( jao| karo)?$/.test(c)) return [{ t: "scroll", dir: "bottom" }];
    if (/^(?:sab se|bilkul) (?:upar|oopar|اوپر)( jao| karo)?$/.test(c)) return [{ t: "scroll", dir: "top" }];
    if (/^(?:wapas|wapis|back|peeche|واپس)(?: jao| chalo| karo| جاؤ)?$/.test(c)) return [{ t: "back" }];
    if (/^(?:home|ہوم)(?: page)?(?: par| pe| پر)?(?: jao| chalo| kholo| khol do| جاؤ| کھولو)?$/.test(c)) return [{ t: "home" }];
    var n = 0, w = c.split(" ");
    if (CHOICE && (n = ordOf(w[0])) && /^\S+(?: wal[aeiy]+)?(?: (?:kholo|khol do|dabao|daba do|karo))?$/.test(c)) { var S = CHOICE.steps.slice(); S[0] = Object.assign({}, S[0], { n: n }); return S; }
    var m = /^(.+?)(?: ko)? (?:kholo|khol do|khol dein|kholein|open karo|open kar do|کھولو|کھول دو|کھولیں)$/.exec(c) || /^open (?:the )?(.+)$/.exec(c);
    if (!m || /(^| )(aur|phir|and|then|mat|nahi|ya|اور|پھر|مت|نہیں)( |$)/.test(m[1])) return null;
    var x = m[1].trim(); w = x.split(" "); n = ordOf(w[0]);
    if (n) { x = w.slice(1).join(" ").replace(/^wal[aeiy]+ ?/, "").replace(/ ?wal[aeiy]+$/, "").trim(); x = URDU[x] || x; if (!ROW_WORD.test(x)) return null; x = "row"; }
    else x = URDU[x] || x;
    var r = pick(x, 0, n); if (n && r.err === "few") return [{ t: "tap", x: x, n: n }];
    if (!r.el || riskyLabel(r.label) || (!n && (r.score < 2 || r.label.length > 45))) return null;
    return [n ? { t: "tap", x: x, n: n } : { t: "tap", x: x }];
  }

  // =====================================================================================================
  // Altron brain: watches, long tasks, photos, learned rules, saved chat, meeting notes, meeting lock
  // =====================================================================================================
  function uid6() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function say(t, sys) { HISTORY.push({ role: sys ? "sys" : "model", text: t }); if (OPEN) render(); else renderVoice(); saveChat(); }
  function myDoc() { var u = firebase.auth().currentUser; return u ? firebase.firestore().collection("assistant_sessions").doc(u.uid) : null; }
  // one question to the AI, outside the chat → text
  function aiOnce(sys, text, ctx, parts) {
    return call("/assistantChat", { text: text, history: parts ? [{ role: "user", parts: parts }] : [], scope: { sessionId: SID }, ctx: ctx || "(none)", sys: sys }).then(function (d) { return d; });
  }
  function jsonIn(t) { t = String(t || ""); var a = t.indexOf("{"); for (var b = t.lastIndexOf("}"); a >= 0 && b > a; b = t.lastIndexOf("}", b - 1)) { try { return JSON.parse(t.slice(a, b + 1)); } catch (e) { } } return null; }

  // ---- chat is kept (last 40 messages, only for this user)
  var CHAT_T = 0, CHAT_READY = false, CHAT_LAST = "";
  function chatRows() { return HISTORY.filter(function (m) { return (m.role === "user" || m.role === "model") && m.text; }).slice(-40).map(function (m) { return { role: m.role, text: String(m.text).slice(0, 1500) }; }); }
  function saveChat() {
    if (!CHAT_READY || SETTINGS.keepChat === false) return; clearTimeout(CHAT_T);
    CHAT_T = setTimeout(function () { var R = chatRows(), s = JSON.stringify(R), d = myDoc(); if (!d || s === CHAT_LAST || R.length < 2) return; CHAT_LAST = s; d.set({ chat: R, at: Date.now() }, { merge: true }).catch(function () { }); }, 15000); // one write per pause, to spare the free quota
  }
  function loadChat() {
    var d = myDoc(); if (!d) return; d.get().then(function (x) {
      var v = x.exists && x.data() || {}; CHAT_READY = true;
      if (SETTINGS.keepChat !== false && v.chat && v.chat.length) { HISTORY = v.chat.map(function (m) { return { role: m.role, text: m.text, old: 1 }; }).concat([{ role: "sys", text: "— earlier chat —" }], HISTORY); if (OPEN) render(); }
    }).catch(function () { CHAT_READY = true; });
  }

  // ---- learned rules: kept only after the user says yes
  function learn(o) {
    var r = String(o.rule || o.text || "").replace(/\s+/g, " ").trim().slice(0, 300); if (!r) return "";
    SETTINGS.learned = (SETTINGS.learned || []).filter(function (x) { return x.rule.toLowerCase() !== r.toLowerCase() && x.id !== o.replaces; }).concat([{ id: uid6(), rule: r, at: Date.now() }]).slice(-40); saveSettings(); return r;
  }
  function learnedText() { var L = SETTINGS.learned || []; return L.length ? "RULES THIS USER TAUGHT YOU (follow them; they never remove the app's Yes button and never change recorded numbers):\n- " + L.map(function (x) { return x.rule + " (id " + x.id + ")"; }).join("\n- ") : ""; }

  // ---- watches: "tell me when …". Checked with the data already in the app, no AI call
  var lo = function (s) { return String(s == null ? "" : s).toLowerCase().trim(); };
  function wDate(off) { return new Date(Date.now() + 5 * 36e5 - (off || 0) * 864e5).toISOString().slice(0, 10); }
  function oqlOf(r) { return +r.sample ? 100 * (+r.major || 0) / +r.sample : 0; }
  function watchHits(w, D) {
    var has = function (v, q) { return !q || lo(v).indexOf(lo(q)) >= 0; }, T = wDate(0);
    if (w.src === "capa") return (D.capa || []).filter(function (x) {
      return x && has(x.customer, w.customer) && (!w.ytm || lo(x.ytm) === lo(w.ytm)) && has(x.issue, w.defect) && x.status !== "Closed" && (w.result !== "overdue" || (x.due && x.due < T));
    }).map(function (x) { return { id: "c" + (x._id || x.no) + (w.result === "overdue" ? "|od" : ""), text: "CAPA " + (x.no || "") + " (" + (x.customer || "") + ")" + (w.result === "overdue" ? " overdue hai, due " + x.due : " khuli hai") }; });
    var rows = (w.src === "int" ? D.int : D.ext) || [];
    rows = rows.filter(function (r) { return r && r.date && has(r.customer || (w.src === "int" ? r.product : ""), w.customer) && (!w.ytm || lo(r.ytm) === lo(w.ytm)) && has([r.floor, r.unit, r.bldg].join(" "), w.floor) && has([r.defects, (r.dlist || []).map(function (d) { return d.n; }).join(" ")].join(" "), w.defect); });
    if (w.avg) { // average over some days, told once a day per customer
      var from = wDate(+w.days || 30), g = {}; rows.filter(function (r) { return r.date >= from; }).forEach(function (r) { var k = r.customer || r.floor || "?", x = g[k] = g[k] || { s: 0, m: 0 }; x.s += +r.sample || 0; x.m += +r.major || 0; });
      return Object.keys(g).filter(function (k) { return g[k].s && 100 * g[k].m / g[k].s > +w.oql; }).map(function (k) { return { id: "a" + k + T, text: k + " ka OQL " + (Math.round(1000 * g[k].m / g[k].s) / 10) + "% ho gaya (" + (+w.days || 30) + " din, limit " + w.oql + "%)" }; });
    }
    return rows.filter(function (r) {
      if (r.date < wDate(45)) return false; var p = /^pass/i.test(String(r.result || ""));
      if (w.result === "fail" && (p || !r.result)) return false; if (w.result === "pass" && !p) return false;
      return !(+w.oql) || oqlOf(r) > +w.oql;
    }).map(function (r) { return { id: "r" + (r._id || [r.date, r.customer || r.floor, r.ytm, r.po, r.result].join("|")), text: [r.customer || r.product || "", r.floor || "", r.ytm ? "YTM " + r.ytm : "", r.po ? "PO " + r.po : ""].filter(Boolean).join(" ") + ": " + (r.result || "darj hui") + (+r.sample ? ", OQL " + Math.round(oqlOf(r) * 10) / 10 + "%" : "") + ", " + r.date }; });
  }
  function watchText(w) { return w.say || [w.src, w.customer, w.ytm && "YTM " + w.ytm, w.floor, w.result, w.defect, w.oql && "OQL > " + w.oql].filter(Boolean).join(" · "); }
  function watchAdd(o) {
    var w = { id: uid6(), at: Date.now(), say: String(o.say || "").slice(0, 160), src: /^(int|capa)$/.test(o.src) ? o.src : "ext", once: !!o.once, avg: !!o.avg, days: +o.days || 0, oql: +o.oql || 0 };
    ["customer", "ytm", "floor", "defect"].forEach(function (k) { if (o[k]) w[k] = String(o[k]).slice(0, 60); }); w.result = /^(fail|pass|overdue)$/.test(o.result) ? o.result : "any";
    if (w.avg && !w.oql) return Promise.reject(new Error("OQL ki limit batayein"));
    if ((SETTINGS.watches || []).length >= 20) return Promise.reject(new Error("20 se zyada nazar nahi rakh sakta, pehle koi hatayein"));
    return Promise.resolve(window.YQJDATA ? window.YQJDATA() : null).then(function (D) {
      if (!D) throw new Error("app ka data abhi load nahi");
      var H = watchHits(w, D); w.seen = H.map(function (h) { return h.id; }).slice(-400); // only what is new from now on
      SETTINGS.watches = (SETTINGS.watches || []).concat([w]); saveSettings();
      return "nazar lag gayi: " + watchText(w) + (H.length ? " (abhi aise " + H.length + " pehle se hain, ab naye par bataunga)" : "");
    });
  }
  function watchDel(x) { var L = SETTINGS.watches || [], q = lo(x), k = L.filter(function (w) { return w.id === x || (q && lo(watchText(w)).indexOf(q) >= 0); }); if (k.length !== 1) return k.length ? "is naam ki " + k.length + " nazar hain, Memory tab se hatayein" : "aisi koi nazar nahi lagi"; SETTINGS.watches = L.filter(function (w) { return w !== k[0]; }); saveSettings(); return "nazar hata di: " + watchText(k[0]); }
  function watchRun() {
    var L = SETTINGS.watches || []; if (!L.length || !window.YQJDATA) return Promise.resolve(0);
    return Promise.resolve(window.YQJFRESH ? window.YQJFRESH(L.some(function (w) { return w.src === "capa"; })) : null).then(function () { return window.YQJDATA(); }).then(function (D) {
      if (!D) return 0; var news = function (w) { return watchHits(w, D).filter(function (h) { return (w.seen || []).indexOf(h.id) < 0; }); };
      if (!L.some(function (w) { return news(w).length; })) return 0;
      // something new: read the saved list first, another device may have told it already
      var u = firebase.auth().currentUser; return firebase.firestore().collection("assistant_settings").doc(u.uid).get().then(function (d) { var v = d.exists && d.data().watches; if (v) SETTINGS.watches = v; }).catch(function () { }).then(function () {
        var n = 0; SETTINGS.watches = (SETTINGS.watches || []).filter(function (w) {
          var H = news(w); if (!H.length) return true; n++;
          w.seen = (w.seen || []).concat(H.map(function (h) { return h.id; })).slice(-400);
          var t = H.slice(0, 3).map(function (h) { return h.text; }).join(". ") + (H.length > 3 ? " — aur " + (H.length - 3) : ""); tell(t, true);
          try { if (window.YQCHAT && YQCHAT.pushMe) YQCHAT.pushMe(AN + " · " + watchText(w).slice(0, 60), t); } catch (e) { }
          return !w.once;
        });
        if (n) saveSettings(); return n;
      });
    }).catch(function () { return 0; });
  }

  // ---- long task: plan → do one thing → look at the result → next, until done
  var TASK = null, TASK_MAX = 10;
  var TASK_SYS = "You work through one job for a quality manager at a textile mill, one small move at a time. Answer with ONE JSON object and nothing else. Exactly one of:\n" +
    '{"say":"short Roman Urdu line on what you do now","read":{"what":"ytm|report|find|overview|aql|oneliner|workload|customer|qa|articles","value":"","customer":"","stage":"","floor":"","from":"YYYY-MM-DD","to":"YYYY-MM-DD","result":"fail|pass|open"}} to look up YQI records,\n' +
    '{"say":"...","steps":[...]} to act in the app (same steps as DOING THINGS IN THE APP, at most 5),\n{"ask":"one question in Roman Urdu"} only if you cannot go on without the user,\n{"done":"final answer in Roman Urdu: what was found, with numbers, report numbers and dates, what was done, what is left"}.\n' +
    "Read before you act. Use only numbers from the results. If the same read gave nothing, do not repeat it. The app stops for the user's Haan before anything is sent, submitted, approved, uploaded or deleted: if the result says it waits or was refused, respect it. Never say a step worked unless its result says 'Ho gaya'.";
  function taskUi() {
    var b = $("jvTask"); if (!TASK) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement("div"); b.id = "jvTask"; b.innerHTML = "<span></span><button>Stop</button>"; b.querySelector("button").onclick = function () { taskEnd("Kaam rok diya."); }; document.body.appendChild(b); }
    b.querySelector("span").textContent = "⚙ " + TASK.n + "/" + TASK_MAX + " · " + TASK.now;
  }
  function taskEnd(t) { var T = TASK; if (!T) return; TASK = null; taskUi(); say(t); jobAdd("⚙ " + T.goal.slice(0, 80) + " → " + t.slice(0, 300)); if (LIVE && LIVE.ws && LIVE.ws.readyState === 1) LIVE.ws.send(JSON.stringify({ realtimeInput: { text: "(Long job finished. Tell the user shortly: " + t.slice(0, 1500) + ")" } })); else if (SETTINGS.autoSpeak && (OPEN || VOPEN)) speak(t.slice(0, 600)); if (!OPEN && !VOPEN) tell("Kaam mukammal: " + t.slice(0, 160), false); }
  function taskStart(goal) { if (TASK) return "ek lamba kaam pehle se chal raha hai"; TASK = { goal: String(goal).slice(0, 600), n: 0, log: [], now: "shuru…", bad: 0 }; taskUi(); setTimeout(function () { taskNext(TASK); }, 300); return "lamba kaam shuru: " + TASK.goal.slice(0, 80); }
  function taskNote(T, what, res) { T.log.push("MOVE " + T.n + ": " + what + "\nRESULT: " + String(res).slice(0, 3500)); while (T.log.join("\n").length > 11000 && T.log.length > 1) T.log.shift(); }
  function taskNext(T) {
    if (!T || TASK !== T || T.wait) return;
    if (RUNNING) return void setTimeout(function () { taskNext(T); }, 600);
    if (T.n >= TASK_MAX) return taskEnd(TASK_MAX + " qadam ho gaye, yahan ruk raha hoon. Aakhri kaam: " + T.now);
    T.n++; taskUi();
    aiOnce(TASK_SYS + "\n\n" + sysPrompt(), "JOB: " + T.goal + "\nMove " + T.n + " of " + TASK_MAX + ". Reply with the JSON object only.", "Today: " + wDate(0) + "\n" + (T.log.join("\n\n") || "(no moves yet)") + "\n\n" + screenCtx().slice(0, 2500)).then(function (d) {
      if (TASK !== T) return; var j = jsonIn(d.text), next = function () { setTimeout(function () { taskNext(T); }, 400); };
      if (d.pendingActions && d.pendingActions.length) { refreshPending(); taskNote(T, "queued " + d.pendingActions.length + " record(s)", "waiting in the Approvals tab for a person"); }
      if (!j) { if (++T.bad > 2) return taskEnd(d.text && d.text.length > 20 ? d.text : "AI ka jawab samajh nahi aaya, kaam rok diya."); taskNote(T, "(bad reply)", "That was not one JSON object."); return next(); }
      T.now = String(j.say || "").slice(0, 90) || T.now; taskUi(); if (j.say) say("⚙ " + j.say, 1);
      if (j.done) return taskEnd(String(j.done));
      if (j.ask) { T.wait = "ask"; say(String(j.ask)); if (!LIVE && !VOPEN && !OPEN) { TAB = "chat"; openPanel(); } if (SETTINGS.autoSpeak && !LIVE) speak(String(j.ask)); return; }
      if (j.read) return yqiData(j.read).then(function (r) { taskNote(T, "read " + JSON.stringify(j.read), r); next(); });
      if (Array.isArray(j.steps) && j.steps.length) {
        var S = j.steps.filter(function (s) { return s && !/^(task|meeting|learn)$/.test(kind(s)); }).slice(0, 5); PLAN_TEXT = j.say || "";
        return runSteps(S, { task: 1 }).then(function (m) { if (TASK !== T) return; taskNote(T, "did " + JSON.stringify(S), m); if (PENDING_DO) T.wait = "yes"; else next(); });
      }
      taskNote(T, "(empty)", "Give read, steps, ask or done."); if (++T.bad > 2) return taskEnd("Kaam aage nahi barh saka, rok diya."); next();
    }).catch(function (e) { if (TASK !== T) return; if (++T.bad > 2) return taskEnd("Network ya AI ki limit ki wajah se kaam ruk gaya (" + String(e && e.message || e).slice(0, 80) + ")."); T.n--; setTimeout(function () { taskNext(T); }, 5000 * T.bad); });
  }
  function taskBack(res) { var T = TASK; if (!T || !T.wait) return false; T.wait = ""; taskNote(T, "user", res); setTimeout(function () { taskNext(T); }, 400); return true; }

  // ---- photo: shrink on the phone, then ask
  function photoPart(file) {
    return createImageBitmap(file, { imageOrientation: "from-image" }).catch(function () { return createImageBitmap(file); }).then(function (b) {
      var k = Math.min(1, 1280 / Math.max(b.width, b.height)), c = document.createElement("canvas"); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height);
      var big = c.toDataURL("image/jpeg", 0.82), q = 0.7; while (big.length > 700000 && q > 0.3) { big = c.toDataURL("image/jpeg", q); q -= 0.15; }
      var t = document.createElement("canvas"), z = 220 / Math.max(c.width, c.height); t.width = Math.round(c.width * z); t.height = Math.round(c.height * z); t.getContext("2d").drawImage(c, 0, 0, t.width, t.height);
      return { data: big.split(",")[1], thumb: t.toDataURL("image/jpeg", 0.7) };
    });
  }
  var PHOTO_SYS = "PHOTO CHECK: the user attached a picture (the first message). Look only at what is really visible. If you received no picture, reply with exactly NOPHOTO. If it shows a textile product, garment, label or carton, answer in Roman Urdu in this order: 1) defect ka naam aur jagah (or 'koi saaf defect nazar nahi aata'), 2) mashwara: Critical / Major / Minor and the reason in one line, 3) mumkin wajah, 4) abhi kya check karna chahiye. If it is blurred, dark or too far, say what photo to take instead of guessing. Never state a size in cm from a photo, never read text you cannot see clearly. End with: 'Aakhri faisla QC ka.' If the user asks something else about the picture, answer that.";
  function askPhoto(file, text) {
    if (!file || BUSY) return; if (!/^image\//.test(file.type)) return say("Yeh tasveer ki file nahi hai.", 1);
    photoPart(file).then(function (p) {
      text = String(text || "").trim() || "Is photo mein kya masla hai?"; HISTORY.push({ role: "user", text: text, img: p.thumb }); BUSY = true; render();
      return aiOnce(sysPrompt() + "\n\n" + PHOTO_SYS, text, "Question about the attached photo. " + learnedText(), [{ inlineData: { mimeType: "image/jpeg", data: p.data } }, { text: "(photo attached)" }]).then(function (d) {
        BUSY = false; var t = String(d.text || "").replace(/\[\[(DO|WEB):[\s\S]*$/, "").trim(); if (/NOPHOTO/.test(t) || !t) t = "Server ne tasveer aage nahi bheji, is liye main dekh nahi saka."; say(t); if (OPEN) render(); if (SETTINGS.autoSpeak) speak(t);
      });
    }).catch(function (e) { BUSY = false; say("Tasveer nahi dekh saka (" + String(e && e.message || e).slice(0, 80) + ").", 1); if (OPEN) render(); });
  }

  // ---- meeting: live notes with names, then minutes and tasks
  var MEET = null, MKEY = "yqi_jvmeet";
  function meetSave() { try { MEET ? localStorage.setItem(MKEY, JSON.stringify({ at: MEET.at, title: MEET.title, names: MEET.names, lines: MEET.lines, notes: MEET.notes, cut: MEET.cut })) : localStorage.removeItem(MKEY); } catch (e) { } }
  function clockOf(t) { return new Date(t).toLocaleTimeString("en-GB", { timeZone: "Asia/Karachi", hour: "2-digit", minute: "2-digit" }); }
  function meetStart(o) {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (MEET) return "meeting pehle se likhi ja rahi hai"; if (!SR) throw new Error("meeting likhna sirf Chrome (laptop / PC) par chalta hai");
    closeVoice(); wakeStop(); stopSpeak(); closePanel();
    MEET = { at: Date.now(), title: String(o.title || "Meeting").slice(0, 80), names: (Array.isArray(o.names) ? o.names : String(o.names || "").split(/[,،]/)).map(function (n) { return String(n).trim().slice(0, 24); }).filter(Boolean).slice(0, 12), who: "", lines: [], notes: [], cut: 0, live: "" };
    meetUi(); meetListen(); return "meeting likhna shuru: " + MEET.title;
  }
  function meetListen() {
    var M = MEET; if (!M || M.stop || SPEAKING) return; var SR = window.SpeechRecognition || window.webkitSpeechRecognition, r = M.rec = new SR();
    r.lang = SETTINGS.micLang || "ur-PK"; r.continuous = true; r.interimResults = true;
    r.onresult = function (e) {
      if (MEET !== M) return; M.err = 0; M.live = "";
      for (var i = e.resultIndex; i < e.results.length; i++) { var t = String(e.results[i][0].transcript || "").trim(); if (!e.results[i].isFinal) { M.live += t + " "; continue; } if (t) { M.lines.push({ t: Date.now(), w: M.who, x: t }); meetSave(); meetAsk(t); meetShort(); } }
      meetPaint();
    };
    r.onerror = function (e) { if (e && /not-allowed|service-not-allowed|audio-capture/.test(e.error)) { M.stop = 1; M.live = "Mic ki ijazat nahi mili"; meetPaint(); } else M.err = (M.err || 0) + 1; };
    r.onend = function () { if (MEET === M && !M.stop && M.rec === r) setTimeout(meetListen, Math.min(8000, 300 + 700 * (M.err || 0))); };
    try { r.start(); } catch (e) { }
  }
  // "Altron, tumhara kya khayal hai?" in the middle of the meeting: answers from the last part of the talk; never acts
  function meetAsk(t) {
    var M = MEET, m = wakeRe().exec(t); if (!m || M.busy) return; var q = (t.slice(0, m.index) + " " + t.slice(m.index + m[0].length)).replace(/\s+/g, " ").trim(); if (q.split(" ").length < 2) return; M.busy = 1; meetPaint();
    buildCtx(q).catch(function () { return ""; }).then(function (ctx) { return aiOnce(sysPrompt() + "\n\nMEETING: people are talking in a room and one of them just asked you. Answer in 1-3 spoken sentences. You can only answer here: no steps, no DO marker.", q, "Last part of the talk:\n" + M.lines.slice(-25).map(function (l) { return (l.w ? l.w + ": " : "") + l.x; }).join("\n").slice(-3500) + "\n\n" + String(ctx).slice(0, 11000)); }).then(function (d) {
      var a = String(d.text || "").replace(/\[\[(DO|WEB):[\s\S]*$/, "").trim(); M.busy = 0; if (!a || MEET !== M) return; M.lines.push({ t: Date.now(), w: AN, x: a }); meetSave(); meetPaint();
      try { M.rec.stop(); } catch (e) { } speak(a); var k = setInterval(function () { if (MEET !== M) return clearInterval(k); if (!SPEAKING) { clearInterval(k); meetListen(); } }, 500);
    }).catch(function () { M.busy = 0; meetPaint(); });
  }
  var MIN_SYS = "You write minutes of a meeting at a Pakistani home-textile mill from a speech-to-text transcript. Words can be misheard: when unsure, leave it out or add (?) — never invent. A name before ':' is the speaker; with no name the speaker is unknown, so never guess who said it. Write in Roman Urdu with English trade words.";
  function linesText(L) { return L.map(function (l) { return "[" + clockOf(l.t) + "] " + (l.w ? l.w + ": " : "") + l.x; }).join("\n"); }
  // long meetings: shorten older parts on the way, so nothing is cut off at the end
  function meetShort() {
    var M = MEET, part = M.lines.slice(M.cut); if (M.shorting || linesText(part).length < 9000) return Promise.resolve(); M.shorting = 1; var to = M.lines.length;
    return aiOnce(MIN_SYS, "Shorten this part into bullet notes. Keep every decision, number, date, name, question and task.", linesText(part).slice(0, 13000)).then(function (d) { M.shorting = 0; if (d.text) { M.notes.push(d.text); M.cut = to; if (MEET === M) meetSave(); } }).catch(function () { M.shorting = 0; });
  }
  function meetEnd() {
    var M = MEET; if (!M) return Promise.resolve(); M.stop = 1; try { M.rec.stop(); } catch (e) { } if (!M.lines.length) { MEET = null; meetSave(); meetUi(); say("Meeting mein koi baat nahi likhi gayi.", 1); return Promise.resolve(); }
    M.live = "Minutes bana raha hoon…"; M.busy = 1; meetPaint();
    return aiOnce(MIN_SYS + ' Reply with ONE JSON object only: {"summary":"3-5 lines","decisions":["..."],"actions":[{"who":"name or empty","what":"...","by":"date or empty"}],"questions":["open questions"]}. An action needs a clear task said in the meeting.', "Minutes for: " + M.title + (M.names.length ? ". Present: " + M.names.join(", ") : ""), (M.notes.join("\n") + "\n" + linesText(M.lines.slice(M.cut))).slice(-14000)).then(function (d) {
      var j = jsonIn(d.text); if (!j || !j.summary) throw new Error("minutes nahi ban sake"); var ar = function (x) { return Array.isArray(x) ? x : []; };
      var A = ar(j.actions).filter(function (a) { return a && a.what; }), t = "📝 " + M.title + " — " + new Date(M.at).toLocaleDateString("en-GB") + ", " + clockOf(M.at) + " se " + clockOf(Date.now()) + (M.names.length ? "\nMaujood: " + M.names.join(", ") : "") + "\n\n" + j.summary + (ar(j.decisions).length ? "\n\nFaislay:\n• " + j.decisions.join("\n• ") : "") + (A.length ? "\n\nKaam:\n• " + A.map(function (a) { return (a.who || "(naam nahi)") + ": " + a.what + (a.by ? " — " + a.by : ""); }).join("\n• ") : "") + (ar(j.questions).length ? "\n\nBaqi sawal:\n• " + j.questions.join("\n• ") : "");
      var full = t + "\n\n---- Poori baat (awaaz se likhi, ghalti ho sakti hai) ----\n" + linesText(M.lines), url = URL.createObjectURL(new Blob(["\ufeff" + full], { type: "text/plain;charset=utf-8" })), doc = myDoc();
      if (doc) doc.collection("messages").doc("meet-" + M.at).set({ kind: "meeting", title: M.title, at: M.at, text: t, full: full.slice(0, 300000) }).catch(function () { say("Minutes YQI mein save nahi hue, file abhi download kar lein.", 1); });
      MEET = null; meetSave(); meetUi(); TAB = "chat"; if (!OPEN) openPanel(); HISTORY.push({ role: "model", text: t, file: { url: url, name: M.title.replace(/[\\/:*?"<>|]/g, "-") + " minutes.txt" } }); render(); saveChat();
      var P = window.YQCHAT && YQCHAT.people ? YQCHAT.people() : {}, N = Object.keys(P).map(function (k) { return lo(P[k] && P[k].name); });
      var S = A.filter(function (a) { var q = lo(a.who); return q && N.some(function (n) { return n === q || n.split(/\s+/)[0] === q; }); }).map(function (a) { return { t: "msg", to: a.who, text: M.title + " (" + new Date(M.at).toLocaleDateString("en-GB") + ") mein aap ka kaam: " + a.what + (a.by ? ". Kab tak: " + a.by : "") }; });
      if (S.length) hold(S, 0, S.length + " logon ko un ke kaam YQI chat par bhej doon?");
    }).catch(function (e) { M.busy = 0; M.live = "Minutes nahi bane (" + String(e && e.message || e).slice(0, 60) + "). Baat mehfooz hai, dobara dabayein."; meetPaint(); });
  }
  function meetUi() {
    var b = $("jvMeet"); if (!MEET) { if (b) b.remove(); setTimeout(wakeStart, 1500); return; }
    if (!b) { b = document.createElement("div"); b.id = "jvMeet"; document.body.appendChild(b); }
    b.innerHTML = '<div class="h"><i></i><b></b><button data-e>Finish + minutes</button></div><div class="n"></div><div class="l"></div><div class="a"><input placeholder="Add a name" maxlength="24"><button data-a>+</button></div>';
    b.querySelector("b").textContent = MEET.title + " · writing"; b.querySelector("[data-e]").onclick = function () { if (!(MEET && MEET.busy)) meetEnd(); };
    var add = function () { var i = b.querySelector("input"), v = i.value.trim(); if (v && MEET.names.indexOf(v) < 0 && MEET.names.length < 12) { MEET.names.push(v); MEET.who = v; meetSave(); } i.value = ""; meetPaint(); };
    b.querySelector("[data-a]").onclick = add; b.querySelector("input").onkeydown = function (e) { if (e.key === "Enter") add(); }; meetPaint();
  }
  function meetPaint() {
    var b = $("jvMeet"), M = MEET; if (!b || !M) return; var n = b.querySelector(".n"); n.innerHTML = M.names.map(function (x, i) { return '<button data-i="' + i + '"' + (M.who === x ? ' class="on"' : "") + ">" + esc(x) + "</button>"; }).join("") || "<small>Add names, then press the name of the person who speaks</small>";
    n.querySelectorAll("button").forEach(function (k) { k.onclick = function () { var x = M.names[+k.getAttribute("data-i")]; M.who = M.who === x ? "" : x; meetPaint(); }; });
    var l = b.querySelector(".l"); l.innerHTML = M.lines.slice(-6).map(function (x) { return "<div>" + (x.w ? "<b>" + esc(x.w) + ":</b> " : "") + esc(x.x) + "</div>"; }).join("") + '<div class="v">' + esc(M.live || (M.busy ? "…" : "")) + "</div>"; l.scrollTop = l.scrollHeight;
  }
  function meetLeft() { // the page was closed in the middle of a meeting
    var v = null; try { v = JSON.parse(localStorage.getItem(MKEY) || "null"); } catch (e) { } if (!v || !v.lines || !v.lines.length || MEET) return;
    MEET = Object.assign({ who: "", live: "Pichli meeting adhoori thi. “Finish + minutes” dabayein.", stop: 1 }, v); meetUi();
  }

  // ---- meeting lock: by voice only answers, no work
  var VOICE_SAFE = /^(scroll|home|back|wait|excel|report|brief|watches)$/;
  function voiceLocked(steps) { return (SETTINGS.vlock || MEET) && steps.some(function (s) { return !VOICE_SAFE.test(kind(s)); }); }
  var LOCK_MSG = "Meeting lock laga hua hai — awaaz se sirf jawab deta hoon, kaam nahi karta. Settings se lock kholein ya likh kar kahein.";

  // ---- "Yaad" tab: what Altron watches and has learned, each with a remove button
  function renderBrain(body) {
    var row = function (t, s, k, id) { return '<div class="jvCard" style="display:flex;gap:10px;align-items:center"><div style="flex:1;min-width:0"><b style="overflow-wrap:anywhere">' + esc(t) + "</b>" + esc(s) + '</div><button class="no" style="flex:none;min-width:64px" data-k="' + k + '" data-id="' + esc(id) + '">Remove</button></div>'; }, none = function (t) { return '<div class="jvMsg sys">' + t + "</div>"; }, hd = function (t) { return '<div style="font:700 13px Manrope;margin:14px 2px 4px">' + t + "</div>"; }, d = function (t) { return new Date(t).toLocaleDateString("en-GB"); };
    var W = SETTINGS.watches || [], R = SETTINGS.learned || [], N = SETTINGS.notes || [];
    body.innerHTML = hd("Watches (" + W.length + ")") + (W.map(function (w) { return row(watchText(w), (w.once ? "one time · " : "") + "since " + d(w.at), "w", w.id); }).join("") || none("Say: “Tell me when a Bedsure inspection fails”")) +
      hd("Learned rules (" + R.length + ")") + (R.map(function (r) { return row(r.rule, d(r.at), "r", r.id); }).join("") || none("If an answer is not right, say the correct way. It asks first, then remembers.")) +
      hd("Remembered (" + N.length + ")") + (N.map(function (n) { return row(n, "", "n", n); }).join("") || none("Nothing yet.")) +
      hd("Meetings") + '<div id="jvMeets">' + none("…") + "</div>" + '<div class="jvCard"><div class="jvRow" style="margin:0"><button class="ok" data-meet>📝 Start a meeting</button><button class="no" data-clr>Delete old chat</button></div></div>';
    body.querySelectorAll("[data-k]").forEach(function (b) { b.onclick = function () { var k = b.getAttribute("data-k"), id = b.getAttribute("data-id"); if (k === "w") SETTINGS.watches = W.filter(function (w) { return w.id !== id; }); if (k === "r") SETTINGS.learned = R.filter(function (r) { return r.id !== id; }); if (k === "n") SETTINGS.notes = N.filter(function (n) { return n !== id; }); saveSettings(); render(); }; });
    body.querySelector("[data-meet]").onclick = function () { TAB = "chat"; hold([{ t: "meeting", title: "Meeting" }], 0, "Meeting ki baat likhun? Pehle sab ko bata dein ke likhi ja rahi hai."); };
    var c = body.querySelector("[data-clr]"); c.onclick = function () { if (c.textContent !== "Sure?") { c.textContent = "Sure?"; return; } HISTORY = []; CHAT_LAST = ""; clearTimeout(CHAT_T); var m = myDoc(); if (m) m.set({ chat: [], at: Date.now() }, { merge: true }).catch(function () { }); TAB = "chat"; render(); };
    var doc = myDoc(); if (doc) doc.collection("messages").orderBy("at", "desc").limit(10).get().then(function (q) {
      var e = $("jvMeets"); if (!e) return; var L = q.docs.map(function (x) { return x.data(); }).filter(function (x) { return x.kind === "meeting"; });
      e.innerHTML = L.map(function (m, i) { return '<div class="jvCard"><b>' + esc(m.title) + "</b>" + d(m.at) + '<div class="jvRow"><button class="ok" data-m="' + i + '">Open</button></div></div>'; }).join("") || none("No meeting yet.");
      e.querySelectorAll("[data-m]").forEach(function (b) { b.onclick = function () { var m = L[+b.getAttribute("data-m")]; HISTORY.push({ role: "sys", text: m.text }); HISTORY.push({ role: "model", text: "Poori baat ki file:", file: { url: URL.createObjectURL(new Blob(["\ufeff" + m.full], { type: "text/plain;charset=utf-8" })), name: m.title + " minutes.txt" } }); TAB = "chat"; render(); }; });
    }).catch(function () { var e = $("jvMeets"); if (e) e.innerHTML = none("Meetings could not be loaded."); });
  }
  var BRAIN_CSS = "#jvTask,#jvMeet{position:fixed;z-index:2147483645;background:#0d1f15;color:#e9f5ec;font:600 13px/1.45 Manrope,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.35);border:1px solid rgba(143,209,154,.3)}" +
    "#jvTask{left:50%;transform:translateX(-50%);top:calc(10px + env(safe-area-inset-top,0px));border-radius:24px;padding:6px 6px 6px 16px;display:flex;gap:12px;align-items:center;max-width:min(560px,calc(100vw - 20px));box-sizing:border-box}#jvTask span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
    "#jvTask button,#jvMeet button{border:0;border-radius:18px;min-height:36px;padding:0 14px;background:#4fb06c;color:#06140b;font:700 13px Manrope,sans-serif;cursor:pointer;flex:none}" +
    "#jvMeet{left:14px;bottom:calc(14px + env(safe-area-inset-bottom,0px));width:min(420px,calc(100vw - 28px));border-radius:18px;padding:12px;box-sizing:border-box}#jvMeet .h{display:flex;gap:10px;align-items:center}#jvMeet .h b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#jvMeet .h i{width:10px;height:10px;border-radius:50%;background:#ff5a4f;flex:none}" +
    "#jvMeet .n{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}#jvMeet .n button{background:rgba(255,255,255,.12);color:#e9f5ec}#jvMeet .n button.on{background:#4fb06c;color:#06140b}#jvMeet .l{max-height:150px;overflow:auto;font-weight:500;overflow-wrap:anywhere}#jvMeet .v{color:#9fb6a6}#jvMeet .a{display:flex;gap:8px;margin-top:10px}#jvMeet input{flex:1;min-width:0;border-radius:18px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#fff;padding:0 14px;font-size:16px}" +
    "@media(max-width:899px){body:has(#jvMeet) #jvOrb{display:none}}" +
    ".jvMsg img{display:block;max-width:200px;border-radius:10px;margin-bottom:6px}#jvInputRow label.ph{width:40px;height:40px;border-radius:50%;background:var(--acc,#3D6B22);display:flex;align-items:center;justify-content:center;font-size:17px;cursor:pointer;flex:none}#jvInputRow label.ph:focus-within{outline:2px solid #8fd19a}#jvInputRow input#jvInput{min-width:0}";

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
    var P = C.people() || {}, q = String(o.to || "").toLowerCase().trim(), best = null, same = [];
    Object.keys(P).forEach(function (k) { var p = P[k] || {}, n = String(p.name || "").toLowerCase(), e = String(p.email || "").toLowerCase(); var sc = e === q ? 3 : n === q ? 3 : n.split(/\s+/)[0] === q ? 2 : (n.indexOf(q) >= 0 || e.indexOf(q) >= 0) ? 1 : 0; if (sc && (!best || sc > best.sc)) { best = { sc: sc, k: k, n: p.name || p.email }; same = []; } if (sc && sc === best.sc) same.push((p.name || "") + (p.email ? " (" + p.email + ")" : "")); });
    if (!best) return Promise.reject(new Error("“" + o.to + "” chat mein nahi mila"));
    if (same.length > 1) return Promise.reject(new Error("“" + o.to + "” naam ke " + same.length + " log hain: " + same.slice(0, 4).join(", ") + ". Poora naam ya email batayein"));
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
    var K = window.YQALT_KB; if (K && K.v && SETTINGS.kbSeen !== K.v && K.changes && K.changes.length) { HISTORY.push({ role: "sys", text: "🧠 Learned the new release: " + K.changes[0].s }); SETTINGS.kbSeen = K.v; try { saveSettings(); } catch (e) { } }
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
  // ---- one-liner, workload, customers, CAPA — the whole app, not only the chain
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
    var p = w === "ytm" ? ytmBrief(a.ytm || a.value || "") : w === "report" ? reportBrief(a.no || a.value || "") : w === "find" ? qcFind(a) : w === "aql" ? Promise.resolve(aqlPlan(a)) : w === "oneliner" ? olSummary(Object.assign({ detail: 1 }, a)) : w === "workload" ? workload(a) : w === "customer" ? customerBrief(a.customer || a.value || "") : w === "articles" || w === "repeat" ? articleMix(a) : w === "snapshot" ? appSnapshot() : w === "qa" ? qaBrief(a) : qcOverview();
    return p.catch(function (e) { return "data error: " + (e && e.message || e); });
  }
  window.__altronData = yqiData;
  // QA inspections (booked and run inside YQI: FRI, PFRI, RFRI, barcode, label check …)
  function qaBrief(a) {
    if (!window.yqQAList) return Promise.resolve("QA inspections are not available for this user.");
    return window.yqQAList().then(function (L) {
      var c = String(a.customer || "").toLowerCase(), f = a.from || "", t = a.to || "", r = String(a.result || "").toLowerCase(), q = String(a.value || a.no || "").toLowerCase();
      L = (L || []).filter(function (x) { var d = x.date || ""; return (!c || String(x.client || "").toLowerCase().indexOf(c) >= 0) && (!f || d >= f) && (!t || d <= t) &&
        (!r || (r === "open" ? x.status !== "Completed" && x.status !== "Aborted" : String(x.result || "").toLowerCase() === r)) && (!q || [x.no, x.po, x.ytm, x.id].join(" ").toLowerCase().indexOf(q) >= 0); });
      var by = function (k) { var o = {}; L.forEach(function (x) { var v = x[k] || "—"; o[v] = (o[v] || 0) + 1; }); return Object.keys(o).map(function (v) { return v + " " + o[v]; }).join(", "); };
      return "QA INSPECTIONS in YQI (" + L.length + ")" + (c ? " · customer " + a.customer : "") + (f || t ? " · " + (f || "…") + " to " + (t || "…") : "") +
        "\nBy status: " + by("status") + "\nBy result: " + by("result") + "\nBy type: " + by("type") + "\nBy customer: " + by("client") + "\n" +
        L.slice().sort(function (x, y) { return (y.upd || y.done || 0) - (x.upd || x.done || 0); }).slice(0, 30).map(function (x) { return "- " + [x.no, x.type, x.client, x.po, x.status + (x.result ? " " + x.result : ""), x.date, x.insp, x.fac].filter(Boolean).join(" · "); }).join("\n");
    });
  }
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
    if (MEET) return;
    wakeStop();
    if (LISTENING) { if (nativeMic()) { try { YQNATIVE.stopListen(); } catch (e) { } } if (RECOG) RECOG.stop(); return; }
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (nativeMic()) {
      stopSpeak(); micUi(true);
      YQNATIVE.listen({ lang: SETTINGS.micLang || "ur-PK" }).then(function (r) {
        micUi(false); var t = r && r.text ? String(r.text).trim() : "";
        if (t) { VOICE_MODE = true; sendText(true, t); }
      }).catch(function (e) {
        micUi(false); if (/not implemented|unimplemented/i.test(String(e && e.message || e))) { NATIVE_BAD = true; if (!SR) { HISTORY.push({ role: "sys", text: "Update the YQI app to use the mic (Settings → app update)." }); render(); } else toggleMic(); }
      });
      return;
    }
    if (!SR) { HISTORY.push({ role: "sys", text: "The mic does not work in this browser. Use Chrome or update the YQI app." }); render(); return; }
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
  var BOSS = { ready: null, fail: 0, skip: 0 }, BOSS_NS = 32;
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
  // "My voices" (voice/altron-voice.js): a voice the user made. Runs in the browser, no server and no daily limit.
  var MYV = null, MYM = null, MYS = false;
  function myOn() { return !!(MYS && MYM && MYM.current() && MYM.here()); }
  function myVoice() { return MYV = MYV || import(new URL("voice/altron-voice.js?v=1", document.baseURI).href).then(function (m) { return Promise.resolve(m.setup({ doc: myDoc })).then(function () { MYM = m; m.supported().then(function (s) { MYS = s; }); return m; }); }).catch(function (e) { MYV = null; throw e; }); }
  function myTts(t) { var here = 0; try { here = localStorage.getItem("altron_voice_here") === "1"; } catch (e) { } if (!here) return Promise.reject(new Error("off")); return myVoice().then(function (m) { return m.speakText(t); }).then(function (b) { return { blob: b }; }); }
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
    // a voice the user made works without any server, so it also speaks when the online voices are off or failing
    var mine = 0, off = SETTINGS.natural === false || TTS_FAIL > 2; try { mine = localStorage.getItem("altron_voice_here") === "1"; } catch (e) { }
    if (off && !mine) return browser();
    var my = {}; AUDIO = my;
    var cut = text.search(/[.!?۔]\s/), parts = cut > 25 && cut < text.length - 20 ? [text.slice(0, cut + 1), text.slice(cut + 2)] : [text];
    var req = function (t) { var body = function (m) { return { model: m, voice: SETTINGS.gvoice || "Charon", text: "Read this aloud naturally, like a warm, friendly Pakistani colleague speaking Urdu in a calm conversational tone (not robotic, not too fast). English textile words stay English. Text: " + t }; }; return call("/tts", body(TTS_MODELS[0])).catch(function () { TTS_MODELS.push(TTS_MODELS.shift()); return call("/tts", body(TTS_MODELS[0])); }); };
    var reqs = parts.map(function (t) { return off ? myTts(t) : myTts(t).catch(function () { return bossTts(t); }).catch(function () { return bossDevice(t); }).catch(function () { return req(t); }); }), i = 0;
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
  function jobsHtml() { var L = jobsGet(); if (!L.length) return ""; return '<div class="jvMsg sys" style="text-align:left">' + AN + ' did or saw this</div>' + L.slice(0, 15).map(function (j) { return '<div class="jvCard jvAlert"><b>✓ ' + esc(new Date(j.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })) + "</b>" + esc(j.text) + "</div>"; }).join(""); }
  function renderAlerts(body) {
    var J = jobsGet(); if (J.some(function (j) { return !j.seen; })) { J.forEach(function (j) { j.seen = true; }); try { localStorage.setItem("yqi_jvjobs", JSON.stringify(J)); } catch (e) { } renderOrb(); }
    if (!ALERTS.length) { body.innerHTML = jobsHtml() + '<div class="jvMsg sys">No alerts. ' + AN + ' checks OQL, overdue CAPA and missing internal data every day.</div>'; return; }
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
  var APPROVING = {};
  function approve(id) {
    if (APPROVING[id]) return; APPROVING[id] = 1; // a double tap must not approve twice
    call("/assistantApprove", { pendingId: id }).then(function () { refreshPending(); })
      .catch(function (e) { delete APPROVING[id]; alert("Could not approve: " + (e && e.message || e)); });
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
      loadChat(); setTimeout(watchRun, 3000);
      setTimeout(function () { try { if (localStorage.getItem("altron_voice_here") === "1") myVoice().then(function (m) { m.warm(); }).catch(function () { }); } catch (e) { } }, 6000);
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
      '<div class="lbl">My voices</div><div id="jvMyV">Loading…</div>' +
      '<div class="lbl">Voice</div><div id="jvVoices">Loading voices…</div>' +
      '<div class="lbl">Speed (' + (SETTINGS.speakingRate || 1).toFixed(2) + "x)</div>" +
      '<input id="jvRate" type="range" min="0.5" max="2" step="0.05" value="' + (SETTINGS.speakingRate || 1) + '">' +
      '<div class="lbl">Pitch (' + (SETTINGS.pitch || 0) + ")</div>" +
      '<input id="jvPitch" type="range" min="-10" max="10" step="1" value="' + (SETTINGS.pitch || 0) + '">' +
      '<div class="lbl">Speak answers out loud</div>' +
      '<label style="display:flex;align-items:center;gap:8px"><input id="jvSpeak" type="checkbox"' + (SETTINGS.autoSpeak ? " checked" : "") + "> Read answers aloud</label>" +
      '<label style="display:flex;align-items:center;gap:8px;margin-top:8px"><input id="jvWake" type="checkbox"' + (wakeAllowed() ? " checked" : "") + '> "' + AN + '" wakes it up (while YQI is open)</label>' +
      '<label style="display:flex;align-items:center;gap:8px;margin-top:8px"><input id="jvWatch" type="checkbox"' + (SETTINGS.watch !== false ? " checked" : "") + '> Tell me about fails and overdue (notification + voice)</label>' +
      '<label style="display:flex;align-items:center;gap:8px;margin-top:8px"><input id="jvBrief" type="checkbox"' + (SETTINGS.brief !== false ? " checked" : "") + '> Morning briefing every day (in Alerts)</label>' +
      '<label style="display:flex;align-items:center;gap:8px;margin-top:8px"><input id="jvLock" type="checkbox"' + (SETTINGS.vlock ? " checked" : "") + '> 🔒 Meeting lock: by voice it only answers, no jobs</label>' +
      '<label style="display:flex;align-items:center;gap:8px;margin-top:8px"><input id="jvKeep" type="checkbox"' + (SETTINGS.keepChat !== false ? " checked" : "") + '> Remember the chat (last 40 messages)</label>' +
      '<label style="display:flex;align-items:center;gap:8px;margin-top:8px"><input id="jvAuto" type="checkbox"' + (SETTINGS.auto ? " checked" : "") + '> ⚡ Auto mode: do jobs without asking (still asks before send, submit, approve, upload, delete)</label>' +
      '<label style="display:flex;align-items:center;gap:8px;margin-top:8px"><input id="jvNat" type="checkbox"' + (SETTINGS.natural !== false ? " checked" : "") + "> Natural voice (online, Urdu)</label>" +
      '<label style="display:flex;align-items:center;gap:8px;margin-top:8px"><input id="jvBoss" type="checkbox"' + (SETTINGS.boss !== false ? " checked" : "") + '> Boss voice</label>' +
      '<div class="lbl">' + AN + ' voice</div><select id="jvGv">' + [["Charon", "Charon, man, clear"], ["Orus", "Orus, man, deep"], ["Puck", "Puck, man, lively"], ["Fenrir", "Fenrir, man, fast"], ["Kore", "Kore, woman, clear"], ["Aoede", "Aoede, woman, soft"]].map(function (v) { return '<option value="' + v[0] + '"' + ((SETTINGS.gvoice || "Charon") === v[0] ? " selected" : "") + ">" + v[1] + "</option>"; }).join("") + "</select>" +
      '<div class="lbl">Mic language</div><select id="jvMl">' + [["ur-PK", "Urdu"], ["en-US", "English"], ["hi-IN", "Hindi"]].map(function (v) { return '<option value="' + v[0] + '"' + ((SETTINGS.micLang || "ur-PK") === v[0] ? " selected" : "") + ">" + v[1] + "</option>"; }).join("") + "</select>" +
      '<div class="jvMsg sys" style="margin-top:14px;text-align:left">Voices listed here are your device\'s own free built-in voices (no card, no cloud cost) - the set varies by phone/browser. Urdu/Hindi voices, where installed, read Roman Urdu text phonetically rather than natively.</div>';

    myVoice().then(function (m) { var e = $("jvMyV"); if (e) return m.mount(e); }).catch(function () { var e = $("jvMyV"); if (e) e.textContent = "My voices could not load. Check the internet."; });
    body.querySelector("#jvLang").onchange = function (e) { SETTINGS.languageCode = e.target.value; SETTINGS.voiceURI = ""; saveSettings(); loadVoices(); };
    body.querySelector("#jvRate").oninput = function (e) { SETTINGS.speakingRate = +e.target.value; saveSettings(); };
    body.querySelector("#jvPitch").oninput = function (e) { SETTINGS.pitch = +e.target.value; saveSettings(); };
    body.querySelector("#jvSpeak").onchange = function (e) { SETTINGS.autoSpeak = !!e.target.checked; saveSettings(); };
    body.querySelector("#jvWake").onchange = function (e) { if (window.YQNATIVE) SETTINGS.wakePhone = !!e.target.checked; else SETTINGS.wake = !!e.target.checked; saveSettings(); if (SETTINGS.wake) setTimeout(wakeStart, 300); else wakeStop(); };
    body.querySelector("#jvWatch").onchange = function (e) { SETTINGS.watch = !!e.target.checked; saveSettings(); };
    body.querySelector("#jvBrief").onchange = function (e) { SETTINGS.brief = !!e.target.checked; saveSettings(); };
    body.querySelector("#jvNat").onchange = function (e) { SETTINGS.natural = !!e.target.checked; saveSettings(); };
    if (body.querySelector("#jvBoss")) body.querySelector("#jvBoss").onchange = function (e) { SETTINGS.boss = !!e.target.checked; BOSS.fail = 0; saveSettings(); };
    body.querySelector("#jvLock").onchange = function (e) { SETTINGS.vlock = !!e.target.checked; saveSettings(); };
    body.querySelector("#jvKeep").onchange = function (e) { SETTINGS.keepChat = !!e.target.checked; saveSettings(); };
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
    if (MEET || !wakeAllowed() || VOPEN || OPEN || LISTENING || SPEAKING || BUSY || document.hidden || WAKE || NWAKE) return;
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
  // the live call can only use Google's voices; with a voice of the user's own chosen, the talk goes the normal way and is spoken in that voice
  function liveOk() { return SETTINGS.live !== false && !myOn() && window.WebSocket && navigator.mediaDevices && navigator.mediaDevices.getUserMedia && (window.AudioContext || window.webkitAudioContext); }
  function b64FromI16(i16) { var u8 = new Uint8Array(i16.buffer), s = "", CH = 0x8000; for (var i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH)); return btoa(s); }
  var LIVE_TOOLS = [{ functionDeclarations: [
    { name: "app_action", description: "Do things inside the YQI app for the user: open screens, tap buttons, type, make Excel files, full reports, send chat messages, remember facts, read the briefing. Call ONLY after the user has agreed.", parameters: { type: "OBJECT", properties: { steps_json: { type: "STRING", description: "JSON array of steps, e.g. [{\"t\":\"tap\",\"x\":\"CAPA tracker\"}]. Step types: tap{x,n (2 = second, -1 = last)}, scroll{dir:up|down|top|bottom}, type{x,v}, home, back, wait{ms}, excel{what:ext|int|capa,customer,from,to,result:all|fail|pass|open|closed,floor}, report{period:today|yesterday|week|month|last month,customer,from,to}, msg{to,text}, remember{text}, brief, watch{say,src,customer,ytm,floor,defect,result,oql,avg,days,once}, unwatch{x}, watches, task{goal}, learn{rule}, meeting{title,names} or meeting{stop:true}." }, summary: { type: "STRING", description: "one short line: what will be done" } }, required: ["steps_json"] } },
    { name: "web_search", description: "Search the internet for current outside information (prices, rates, news, standards).", parameters: { type: "OBJECT", properties: { query: { type: "STRING", description: "short English search query" } }, required: ["query"] } },
    { name: "screen_info", description: "List the buttons and fields visible on the app screen right now (use after opening a new screen).", parameters: { type: "OBJECT", properties: {} } },
    { name: "yqi_data", description: "Exact YQI records. Use (silently, it is instant) before answering any question about QA inspections (what=qa), the one-liner (upload date, orders, planned inspections, late, ship), workload per week, a customer, a YTM, a report number, a QC stage, a floor, signatures, wash lots, what is stuck, or an AQL sample plan, and to check whether something someone said is true.", parameters: { type: "OBJECT", properties: { what: { type: "STRING", description: "ytm | report | find | overview | aql | oneliner | workload | customer | qa (QA inspections run in YQI: FRI, PFRI, RFRI, barcode, label check; use customer/from/to/result, value = inspection no / PO) | articles (repeat vs new articles, previous period, past problems of repeat articles; use customer/from/to)" }, ytm: { type: "STRING", description: "YTM number for what=ytm" }, no: { type: "STRING", description: "report number for what=report, e.g. DM-3-1-CUT-00010" }, stage: { type: "STRING", description: "for find: cutting, changeover, stitching inline, end-line, wash, packing, final, load verification" }, floor: { type: "STRING" }, customer: { type: "STRING" }, from: { type: "STRING", description: "YYYY-MM-DD" }, to: { type: "STRING", description: "YYYY-MM-DD" }, result: { type: "STRING", description: "fail | pass | open" }, pending_sign: { type: "BOOLEAN" }, lot: { type: "NUMBER", description: "for aql: lot / offered qty" }, level: { type: "STRING", description: "for aql: I, II, III, S-1..S-4" }, major: { type: "STRING", description: "major AQL, e.g. 2.5" }, minor: { type: "STRING", description: "minor AQL, e.g. 4.0" }, critical: { type: "STRING" }, cartons: { type: "NUMBER" } }, required: ["what"] } }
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
      if (LIVE !== L) return; liveStop(); HISTORY.push({ role: "sys", text: "Live voice did not start (" + why + "). Using the normal way." }); render();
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
      ws.onclose = function (e) { if (LIVE === L) { if (!L.ready) fail("band: " + e.code); else { liveStop(); if (VOPEN) { HISTORY.push({ role: "sys", text: "The talk time is over. Press the mic to start again." }); render(); } } } };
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
        L.heard = false; saveChat();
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
        if (fc.name === "app_action") {
          var steps = null; try { steps = JSON.parse(a.steps_json || "[]"); if (!Array.isArray(steps)) steps = [steps]; } catch (e) { return reply("steps_json was not valid JSON"); }
          PLAN_TEXT = a.summary || ""; renderVoice();
          return runSteps(steps, { voice: true }).then(function (msg) { reply(msg || "done"); }).catch(function (e) { reply("failed: " + (e && e.message || e)); });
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
    "#jvVoice .vdo{margin-top:16px;display:flex;flex-wrap:wrap;gap:10px}#jvVoice .vdo button{border:none;border-radius:22px;padding:10px 22px;font:700 14px Manrope;cursor:pointer}#jvVoice .vdo .ok{background:#4fb06c;color:#fff}#jvVoice .vdo .no{background:rgba(255,255,255,.12);color:#fff}" +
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
    if (MEET) { meetUi(); return; } if (VOPEN) return; VOPEN = true; loadSettings(); wakeStop();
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
      d.innerHTML = '<div style="flex:1 1 100%;font-size:13px;max-height:90px;overflow:auto">' + esc(PENDING_DO.steps.filter(riskOf).map(stepText).join(" · ") || PENDING_DO.steps.map(stepText).join(" · ")) + '</div><button class="ok" data-vy>Yes, do it</button><button class="no" data-vn>No</button>';
      d.querySelector("[data-vy]").onclick = doYes;
      d.querySelector("[data-vn]").onclick = doNo;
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
      injectCss(); buildOrb(); watchAlerts(); refreshPending(); loadSettings(); setTimeout(function () { if (window.YQNATIVE && !wakeAllowed()) { try { YQNATIVE.wakeStop(); } catch (e) { } } wakeStart(); }, 4000); setTimeout(watchData, 9000); setInterval(function () { watchData(); watchRun(); }, 5 * 60 * 1000); setTimeout(meetLeft, 2500); try { if (window.YQNATIVE && YQNATIVE.askNotify) YQNATIVE.askNotify(); else if (window.Notification && Notification.permission === "default") setTimeout(function () { Notification.requestPermission().catch(function () { }); }, 15000); } catch (e) { }
  }
})();
