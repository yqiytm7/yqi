/* YQI · Cutting report — Production (pre-cut / post-cut / wastage) linked live with Cutting QC (roll-wise defects).
   Opens from Inspections › Cutting. Data: Firestore "qi" (type "cutp" = production, "cutr" = QC, both cut2:1). Developed by Hamza Khan. */
(function(){
  "use strict";
  var NEWF = 0, A = null, UN = null, J = {}, ROLE = "", CUR = null, S = null, TAB = 0, Q = "", FLT = "open", B = null, O = null, DIRTY = {}, TM = {};
  function api(){ return A || (A = window.YQAPI_CUT || null); }
  function $(s){ return B ? B.querySelector(s) : null; }
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]; }); }
  function n(v){ return parseFloat(String(v == null ? "" : v).replace(/,/g, "")) || 0; }
  function f(x, d){ d = d == null ? 2 : d; return x ? (+x).toFixed(d) : "0"; }
  function pad(x){ return (x < 10 ? "0" : "") + x; }
  function ymd(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function now(){ return window.yqNow ? yqNow() : Date.now(); }
  function stamp(){ var d = new Date(now()); return pad(d.getDate()) + " " + "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")[d.getMonth()] + " " + pad(d.getHours()) + ":" + pad(d.getMinutes()); }
  function col(){ return api().fs().collection("qi"); }
  function me(){ return api().email(); }
  function myName(){ try{ return api().name() || me().split("@")[0]; }catch(e){ return me().split("@")[0]; } }
  function lead(){ try{ return !!api().lead(); }catch(e){ return false; } }

  // ---------- form definitions (same as the paper / HTML cutting report) ----------
  var HF = [["ytm", "YTM No"], ["sec", "Section / cutting table"], ["oq", "Order Qty (order book)", "number"], ["date", "Date", "date"], ["st", "Start Time", "time"], ["et", "End Time", "time"], ["cust", "Customer"], ["floor", "Floor"], ["fab", "Fabric Type"], ["ll", "Layer Length", "number"], ["pp", "Planned Pieces", "number"], ["pm", "Planned Meters", "number"], ["pat", "Pattern"], ["sb", "Spread By"]];
  var QF = [["date", "Date", "date"], ["qn", "QC Name"], ["emp", "EMP#"], ["shift", "Shift"], ["floor", "Floor"], ["ytm", "YTM #"], ["cust", "Customer"], ["rel", "Relaxation Time"], ["rh", "Range Height"], ["asz", "Article Size"]];
  var SG = [["prep", "Prepared By"], ["inc", "Incharge"], ["mgr", "Manager"], ["qcs", "QC Sign"], ["qch", "QC Head"]];
  var PRE = [["design", "Design Name"], ["ver", "Version / Color"], ["w", "Width", "number"], ["roll", "Roll No#"], ["rm", "Roll Meters (fabric received)", "number", 1], ["art", "Article"], ["d2", "Design"], ["v2", "Version / Color"], ["sz", "Size / Dimension"], ["oq", "Order Qty", "number", 1], ["qty", "Cut Qty (actual)", "number", 1], ["cut", "Cut Size (m)", "number"], ["m", "Meters", "calc", 1]];
  var POST = [["design", "Design Name"], ["ver", "Version / Color"], ["w", "Width", "number"], ["slip", "Roll Slip Meter", "number", 1], ["hand", "In-Hand Balance", "number", 1], ["av", "Available for Cut", "calc", 1], ["am", "Article Meters", "number", 1], ["ws", "Waste Meters", "calc", 1], ["pc", "Wastage %", "calc"], ["why", "Wastage Reason"]];
  var DEF = [["joint", "Joint"], ["hole", "Hole"], ["sp", "Short Pattern"], ["mp", "Mis-Print"], ["patta", "Patta"], ["stain", "Stain"], ["weave", "Weaving Defects"], ["bleed", "Color Bleed"], ["spot", "Color Spot"], ["bow", "Print Bowing"], ["lcr", "Listing (LCR)"], ["sw", "Short Width"], ["oth", "Others"], ["hid", "Hidden Mtrs"], ["op", "Cutting Operator"]];
  var QC = [["ob", "OB#"], ["w", "Width", "number"], ["gr", "Fabric Grade"], ["dc", "Design / Color"], ["art", "Article"], ["rn", "Roll Number"], ["rm", "Roll Mtrs", "number", 1], ["cm", "Consume Mtrs", "number", 1]].concat(DEF.map(function(d){ return [d[0], d[1], "number", 1]; })).concat([["ws", "Wastage Mtrs", "calc", 1], ["pc", "%", "calc"]]);
  var COLS = {pre: PRE, post: POST, qc: QC}, LIMIT = 5;
  var ST = {pre: ["Pre-cut in progress", "#9A6A00", "#FCE7BF"], wait: ["At next process", "#6941C6", "#ECE6FB"], post: ["Post-cut in progress", "#1F5FAF", "#DCE8F7"], closed: ["Closed", "#2a5216", "#DDF1C6"]};
  var QL = {pending: ["QC pending", "#9A6A00", "#FCE7BF"], "in": ["QC in progress", "#1F5FAF", "#DCE8F7"], done: ["QC done", "#2a5216", "#DDF1C6"]};
  function chip(s){ return '<span class="ctChip" style="color:' + s[1] + ';background:' + s[2] + '">' + esc(s[0]) + '</span>'; }

  // ---------- maths ----------
  function key(r){ return ((r.design || "") + "|" + (r.ver || "")).trim().toLowerCase(); }
  function autoArt(r){ return key(r) === "|" ? 0 : (S.p.pre || []).filter(function(p){ return key(p) === key(r); }).reduce(function(a, p){ return a + n(p.qty) * n(p.cut); }, 0); }
  function art(r){ return (r.am !== undefined && r.am !== "") ? n(r.am) : autoArt(r); }
  var CALC = {pre: {m: function(r){ return n(r.qty) * n(r.cut); }},
    post: {av: function(r){ return n(r.slip) - n(r.hand); }, ws: function(r){ return CALC.post.av(r) - art(r); }, pc: function(r){ var a = CALC.post.av(r); return a > 0 ? CALC.post.ws(r) / a * 100 : 0; }},
    qc: {ws: function(r){ return DEF.reduce(function(a, d){ return a + n(r[d[0]]); }, 0); }, pc: function(r){ return n(r.cm) > 0 ? CALC.qc.ws(r) / n(r.cm) * 100 : 0; }}};
  function rows(t){ return t === "qc" ? (S.q ? S.q.qc : []) : S.p[t] || []; }
  function val(t, r, k){ return CALC[t] && CALC[t][k] ? CALC[t][k](r) : n(r[k]); }
  function totals(){ var T = {}; ["pre", "post", "qc"].forEach(function(t){ COLS[t].forEach(function(c){ if(c[3]) T[t + ":" + c[0]] = rows(t).reduce(function(a, r){ return a + (c[0] === "am" && t === "post" ? art(r) : val(t, r, c[0])); }, 0); }); });
    T["post:pc"] = T["post:av"] > 0 ? T["post:ws"] / T["post:av"] * 100 : 0; T["qc:pc"] = T["qc:cm"] > 0 ? T["qc:ws"] / T["qc:cm"] * 100 : 0; return T; }

  // ---------- data ----------
  function listen(){ if(UN) return; try{ UN = col().where("cut2", "==", 1).onSnapshot(function(s){
      s.docChanges().forEach(function(c){ var d = c.doc.data(), id = c.doc.id, jid = d.type === "cutr" ? d.job : id; if(!jid) return; var j = J[jid] = J[jid] || {id: jid};
        if(c.type === "removed" || d.del){ if(d.type === "cutr") delete j.q; else delete j.p; if(!j.p && !j.q) delete J[jid]; return; }
        d._id = id; if(d.type === "cutr") j.q = d; else j.p = d; });
      var dmo = (function(){ try{ return localStorage.getItem("yqi_demo") === "1"; }catch(e){ return false; } })(); if(!dmo) Object.keys(J).forEach(function(k){ if(J[k].p && J[k].p.demo) delete J[k]; });
      if(!B || !document.body.contains(B)){ stop(); return; } synced(); }, function(e){ UN = null; if(B) B.querySelector(".ctSync").textContent = "Could not load · " + (api().err ? api().err(e) : e.message); }); }catch(e){} }
  function stop(){ if(UN){ try{ UN(); }catch(e){} UN = null; } }
  function synced(){ var s = B.querySelector(".ctSync"); if(s) s.textContent = "Live"; if(CUR && S){ var j = J[CUR]; if(!j || !j.p){ CUR = null; S = null; TAB = 0; draw(); return; }
      var mine = ROLE === "qc" ? "q" : "p", other = mine === "q" ? "p" : "q";
      if(!DIRTY[other] && j[other]) S[other] = clone(j[other]);
      if(!DIRTY[mine] && j[mine] && (!S[mine] || (j[mine].upd || 0) > (S[mine].upd || 0))) S[mine] = clone(j[mine]);
      var a = document.activeElement; if(TAB === 0 || !(a && B.contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) draw(); else recalc(); }
    else if(TAB === 0) draw(); }
  function clone(x){ return JSON.parse(JSON.stringify(x)); }
  function save(which){ DIRTY[which] = 1; var sv = B.querySelector(".ctSync"); if(sv) sv.textContent = "Saving…"; clearTimeout(TM[which]); TM[which] = setTimeout(function(){ flush(which); }, 800); }
  function flush(which){ var d = S && S[which]; if(!d || !d._id) return; d.upd = now(); var o = clone(d); delete o._id;
    if(which === "p"){ o.ytm = o.h.ytm || ""; o.cust = o.h.cust || ""; o.prog = o.h.pat || ""; o.date = o.h.date || o.date; o.floor = o.h.floor || ""; o.sec = o.h.sec || ""; o.lines = selLines(d); o.cutqty = (d.pre || []).reduce(function(a, r){ return a + n(r.qty); }, 0); o.qcDone = !!(S.q && S.q.qst === "done"); }
    else { var T = totals(); o.ytm = o.q.ytm || (S.p.h.ytm || ""); o.cust = o.q.cust || (S.p.h.cust || ""); o.date = o.q.date || o.date; o.calc = {cm: +f(T["qc:cm"]), ws: +f(T["qc:ws"]), pc: +f(T["qc:pc"])}; o.res = o.qst === "done" ? "Done" : ""; o.lot = Math.round(T["qc:cm"]); }
    col().doc(d._id).set(o).then(function(){ DIRTY[which] = 0; var sv = B && B.querySelector(".ctSync"); if(sv) sv.textContent = "Saved ✓"; }).catch(function(e){ var sv = B && B.querySelector(".ctSync"); if(sv) sv.textContent = "Not saved · " + (api().err ? api().err(e) : e.message); }); }
  function alertQA(k, t){ try{ if(window.YQCHAT && YQCHAT.alert) YQCHAT.alert("cut_" + k, t); }catch(e){} }

  // ---------- who may do what ----------
  function ownP(){ return !S.p.email || S.p.email === me() || lead(); }
  function ownQ(){ return !S.q || !S.q.email || S.q.email === me() || lead(); }
  // QC checks are done on the phone; a computer shows them
  function onPhone(){ try{ return !api().phone || api().phone(); }catch(e){ return true; } }
  function canEdit(t){ if(!S) return false; if(t === "qc") return onPhone() && ROLE === "qc" && !!S.q && S.q.qst !== "done" && ownQ(); if(ROLE !== "prod" || !ownP()) return false;
    var st = S.p.status; return t === "pre" ? st === "pre" : t === "post" ? st === "post" : st !== "closed"; }
  function canDel(){ try{ return !!api().canDel(); }catch(e){ return false; } }

  // ---------- styles ----------
  function css(){ if(document.getElementById("yqCutCss")) return; var s = document.createElement("style"); s.id = "yqCutCss"; s.textContent =
    ".ctW{--bg:#f4f7f1;--cd:#fff;--tx:#16230f;--mu:#5b6b52;--ln:#dfe7d6;--ac:#3d9a1f;--ac2:#2F5A1A;--hd:#eef5e8;--cl:#f1f8ea;--bad:#B3261E;--ok:#2a5216;max-width:1180px;margin:0 auto;padding:4px 4px 90px;color:var(--tx);font-variant-numeric:tabular-nums}" +
    "#yqSh.dk .ctW{--bg:#0f150d;--cd:#161f14;--tx:#e8f0e2;--mu:#9fb094;--ln:#2a3826;--ac:#7ccc4f;--ac2:#b6f36a;--hd:#1c2a18;--cl:#1a2717;--bad:#ff8a80;--ok:#9be07a}" +
    ".ctTop{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:4px 0 10px}.ctTop h2{margin:0;font-size:18px;flex:1 1 220px}.ctSync{font-size:11.5px;color:var(--mu)}" +
    ".ctTabs{display:flex;gap:4px;flex-wrap:wrap;border-bottom:1px solid var(--ln);margin-bottom:10px}.ctTabs button{border:0;background:none;padding:10px 12px;font:700 13px inherit;font-family:inherit;color:var(--mu);border-bottom:2px solid transparent;margin-bottom:-1px;cursor:pointer;min-height:44px}.ctTabs button.on{color:var(--tx);border-color:var(--ac)}.ctTabs button:disabled{opacity:.4;cursor:default}" +
    ".ctCard{background:var(--cd);border:1px solid var(--ln);border-radius:14px;padding:14px;margin:0 0 12px}.ctCard h3{margin:0 0 10px;font-size:12.5px;letter-spacing:.05em;text-transform:uppercase;color:var(--ac2)}" +
    ".ctG{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px}.ctG label{display:flex;flex-direction:column;gap:4px;font-size:11.5px;color:var(--mu);font-weight:600}" +
    ".ctW input,.ctW textarea,.ctW select{font:inherit;font-size:14px;color:var(--tx);background:var(--bg);border:1px solid var(--ln);border-radius:9px;padding:8px 9px;min-width:0;width:100%;box-sizing:border-box}.ctW input:focus,.ctW textarea:focus{outline:2px solid var(--ac);border-color:transparent}.ctW input:disabled,.ctW textarea:disabled{opacity:.65}" +
    ".ctTw{overflow-x:auto;border:1px solid var(--ln);border-radius:10px}.ctT{border-collapse:collapse;width:100%}.ctT th{font-size:11px;background:var(--hd);color:var(--ac2);padding:7px 5px;min-width:76px;text-align:left;position:sticky;top:0}.ctT td{border-top:1px solid var(--ln);padding:2px}.ctT td input{border:0;border-radius:0;background:transparent;padding:8px 6px;min-width:72px}" +
    ".ctT td.c{background:var(--cl);text-align:center;font-weight:700;min-width:72px;padding:6px}.ctT td.c.bad{color:var(--bad)}.ctT tfoot td{background:var(--hd);font-weight:800;text-align:center;color:var(--ac2);padding:7px 4px}.ctT td.sn{text-align:center;color:var(--mu);min-width:30px}.ctT .x{border:0;background:none;color:var(--bad);font-size:16px;cursor:pointer;min-width:36px;min-height:36px}" +
    ".ctB{display:inline-flex;align-items:center;gap:6px;min-height:42px;padding:0 14px;border-radius:10px;border:1px solid var(--ac);background:var(--ac);color:#fff;font:700 13.5px inherit;font-family:inherit;cursor:pointer;margin:8px 6px 0 0}#yqSh.dk .ctB{color:#0f150d}.ctB.o{background:transparent;color:var(--ac2)}.ctB.d{background:transparent;border-color:var(--bad);color:var(--bad)}.ctB:disabled{opacity:.4;cursor:not-allowed}" +
    ".ctH{font-size:12px;color:var(--mu);margin:8px 0 0;line-height:1.45}.ctChip{display:inline-block;font-size:11.5px;font-weight:700;padding:3px 9px;border-radius:99px;margin-right:4px}" +
    ".ctJob{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;border:1px solid var(--ln);border-radius:12px;padding:12px;margin-top:8px;background:var(--cd)}.ctJob b{font-size:15px}" +
    ".ctSteps{display:flex;gap:5px;flex-wrap:wrap;margin-bottom:6px}.ctSteps span{font-size:11.5px;padding:5px 10px;border-radius:99px;border:1px solid var(--ln);color:var(--mu)}.ctSteps .cur{background:var(--ac);border-color:var(--ac);color:#fff;font-weight:800}#yqSh.dk .ctSteps .cur{color:#0f150d}.ctSteps .dn{color:var(--ok);border-color:var(--ok)}" +
    ".ctK{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.ctK div{background:var(--bg);border:1px solid var(--ln);border-radius:11px;padding:10px 12px}.ctK b{display:block;font-size:21px}.ctK span{font-size:11.5px;color:var(--mu)}.ctK .ctBad{color:var(--bad)}.ctK .ctOk{color:var(--ok)}" +
    ".ctBar{display:flex;align-items:center;gap:8px;margin:6px 0;font-size:12.5px}.ctBar em{width:120px;font-style:normal;flex:none}.ctBar i{display:block;height:12px;background:var(--ac);border-radius:6px;min-width:2px}" +
    ".ctRole{display:inline-flex;padding:3px;border-radius:11px;border:1px solid var(--ln);background:var(--bg)}.ctRole button{border:0;background:none;min-height:38px;padding:0 14px;border-radius:9px;font:700 13px inherit;font-family:inherit;color:var(--mu);cursor:pointer}.ctRole button.on{background:var(--cd);color:var(--tx);box-shadow:0 1px 2px rgba(0,0,0,.12)}" +
    ".ctF{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px}.ctF input{flex:1 1 220px}.ctImg{max-width:100%;border-radius:10px;margin-top:8px;display:block}";
    document.head.appendChild(s); }

  // ---------- screens ----------
  function draw(){ if(!B) return; var T = ["Reports", "Production", "QC Cutting", "Summary"];
    B.innerHTML = '<div class="ctW"><div class="ctTop"><h2>✂️ Cutting report' + (S ? ' · ' + esc(S.p.no || "") + ' · YTM ' + esc(S.p.h.ytm || "—") + '<div class="ctH" style="margin:2px 0 0;font-weight:600">' + esc([S.p.h.floor, S.p.h.sec].filter(Boolean).join(" · ")) + '</div>' : '') + '</h2><span class="ctSync">Live</span>' +
      '<div class="ctRole" role="group" aria-label="My team"><button data-role="prod" class="' + (ROLE === "prod" ? "on" : "") + '">Production</button><button data-role="qc" class="' + (ROLE === "qc" ? "on" : "") + '">QC</button></div></div>' +
      '<div class="ctTabs">' + T.map(function(t, i){ return '<button data-tab="' + i + '" class="' + (TAB === i ? "on" : "") + '"' + (i && !S ? " disabled" : "") + '>' + t + '</button>'; }).join("") + '</div><div id="ctBody"></div></div>';
    var body = $("#ctBody"); if(TAB === 0) list(body); else if(TAB === 1) prod(body); else if(TAB === 2) qc(body); else summary(body);
    wire(); if(S) recalc(); }

  function list(el){ var q = Q.toLowerCase(), rk = {wait: 0, post: 1, pre: 2, closed: 3}, qk = {pending: 0, "in": 1, done: 2};
    var L = Object.keys(J).map(function(k){ return J[k]; }).filter(function(j){ return j.p && !j.p.del; }).filter(function(j){ var qs = j.q ? j.q.qst : "pending", open = ROLE === "qc" ? qs !== "done" : j.p.status !== "closed"; return (FLT === "all" || (FLT === "open" ? open : !open)) && ((j.p.h.ytm || "") + " " + (j.p.h.cust || "") + " " + (j.p.no || "")).toLowerCase().indexOf(q) >= 0; })
      .sort(function(a, b){ var r = ROLE === "qc" ? qk[a.q ? a.q.qst : "pending"] - qk[b.q ? b.q.qst : "pending"] : rk[a.p.status] - rk[b.p.status]; return r || (b.p.upd || 0) - (a.p.upd || 0); });
    el.innerHTML = '<div class="ctCard"><h3>Reports</h3>' + (ROLE === "prod" ? (NEWF ? '</div>' + newForm() + '<div class="ctCard">' : '<button class="ctB" data-act="new" style="margin-top:0">+ New cutting report</button>') : '<p class="ctH" style="margin:0">Production opens a report and writes the YTM — you get an alert here and in QA alerts. Tap a report to fill your QC checks.</p>') +
      '<div class="ctF"><input id="ctQ" placeholder="Search YTM, customer or report no" value="' + esc(Q) + '"><div class="ctRole">' + [["open", "Open"], ["done", "Closed"], ["all", "All"]].map(function(x){ return '<button data-flt="' + x[0] + '" class="' + (FLT === x[0] ? "on" : "") + '">' + x[1] + '</button>'; }).join("") + '</div></div>' +
      (L.length ? L.map(function(j){ var p = j.p, qs = j.q ? j.q.qst : "pending", lb = ROLE === "qc" ? (qs === "done" ? "View QC" : "▶ Open QC checks") : {pre: "Continue pre-cut", wait: "▶ Resume post-cut", post: "Continue post-cut", closed: "View"}[p.status];
        return '<div class="ctJob"><div><b>YTM ' + esc(p.h.ytm || "— not entered —") + '</b> <span class="ctH" style="margin:0">' + esc(p.no || "") + '</span><div style="margin-top:6px">' + chip(ST[p.status] || ST.pre) + chip(QL[qs]) + (j.q && j.q.calc && j.q.calc.cm ? '<span class="ctH">QC wastage ' + f(j.q.calc.ws) + ' of ' + f(j.q.calc.cm) + ' mtrs · ' + f(j.q.calc.pc) + '%</span>' : '') + '</div><div class="ctH"><b>' + esc([p.h.floor, p.h.sec].filter(Boolean).join(" · ") || "floor not set") + '</b> · ' + esc([p.h.cust, p.h.fab, p.h.date].filter(Boolean).join(" · ")) + ' · by ' + esc(p.name || p.email || "") + '</div></div><div><button class="ctB" style="margin:0" data-open="' + esc(j.id) + '"' + (ROLE === "prod" && p.status === "wait" ? ' data-resume="1"' : '') + '>' + lb + '</button></div></div>'; }).join("")
        : '<p class="ctH">No reports here yet.' + (ROLE === "prod" ? ' Tap “+ New cutting report”.' : '') + '</p>') +
      '<p class="ctH">Flow: Production writes pre-cut → “Send to next process” → lot comes back → “Resume post-cut” → close. QC fills roll-wise defects on the same report. Both teams see each other live.</p></div>' +
      '<div class="ctCard"><h3>Old quick check</h3><p class="ctH" style="margin:0 0 4px">Need the old “Cutting random” AQL panel check?</p><button class="ctB o" data-act="aql" style="margin-top:4px">Open cutting random (AQL)</button></div>'; }

  function fields(list, obj, dis){ return list.map(function(c){ var v = (obj[c[0]] == null ? "" : obj[c[0]]); return '<label>' + esc(c[1]) + '<input data-o="' + (obj === S.p.h ? "h" : obj === S.p.sg ? "sg" : "q") + '" data-k="' + c[0] + '" type="' + (c[2] || "text") + '"' + (c[2] === "number" ? ' inputmode="decimal"' : '') + ' value="' + esc(v) + '"' + (dis ? " disabled" : "") + '></label>'; }).join(""); }
  function table(t, dis){ var c = COLS[t], R = rows(t);
    return '<div class="ctTw"><table class="ctT"><thead><tr><th>#</th>' + c.map(function(x){ return '<th>' + esc(x[1]) + '</th>'; }).join("") + '<th></th></tr></thead><tbody>' +
      R.map(function(r, i){ return '<tr><td class="sn">' + (i + 1) + '</td>' + c.map(function(x){ return x[2] === "calc" ? '<td class="c" data-ct="' + t + '" data-i="' + i + '" data-c="' + x[0] + '"></td>' : '<td><input data-t="' + t + '" data-i="' + i + '" data-c="' + x[0] + '" type="' + (x[2] || "text") + '"' + (x[2] === "number" ? ' inputmode="decimal"' : '') + ' value="' + esc(r[x[0]] == null ? "" : r[x[0]]) + '"' + (x[0] === "am" ? ' placeholder="auto"' : '') + (dis ? " disabled" : "") + ' aria-label="' + esc(x[1]) + ' row ' + (i + 1) + '"></td>'; }).join("") + '<td class="sn">' + (dis ? '' : '<button class="x" data-del="' + t + ':' + i + '" aria-label="Remove row ' + (i + 1) + '">✕</button>') + '</td></tr>'; }).join("") +
      '</tbody><tfoot><tr><td>Σ</td>' + c.map(function(x){ return '<td data-tot="' + t + ':' + x[0] + '"></td>'; }).join("") + '<td></td></tr></tfoot></table></div>' + (dis ? '' : '<button class="ctB o" data-add="' + t + '">+ Add ' + (t === "qc" ? "roll" : "row") + '</button>'); }

  function prod(el){ var p = S.p, st = p.status, P = ROLE === "prod" && ownP(), o = ["pre", "wait", "post", "closed"], b = function(a, l, c){ return '<button class="ctB ' + (c || "") + '" data-act="' + a + '">' + l + '</button>'; };
    var bar = '<div class="ctSteps">' + o.map(function(k){ return '<span class="' + (k === st ? "cur" : o.indexOf(k) < o.indexOf(st) ? "dn" : "") + '">' + ST[k][0] + '</span>'; }).join("") + '</div>' + chip(QL[S.q ? S.q.qst : "pending"]) + '<button class="ctB o" data-act="rep" style="margin:0 0 0 6px;min-height:34px">📄 Report</button>' +
      (P ? (st === "pre" ? b("send", "Pre-cut done → send to next process") + b("closePre", "Pre-cut done → close (no post-cut)", "o") : st === "wait" ? b("resume", "▶ Resume post-cut") : st === "post" ? b("closePost", "Complete & close report") : b("reopen", "Re-open", "o")) : '<p class="ctH">' + (ROLE === "prod" ? "View only — made by " + esc(p.name || p.email) + "." : "View only — Production fills this part.") + '</p>');
    el.innerHTML = '<div class="ctCard">' + bar + '</div>' +
      '<div class="ctCard"><h3>Job details</h3><div class="ctG">' + fields(HF, p.h, !P || st === "closed") + '</div><p class="ctH" id="ctOm"></p></div>' +
      pick(!P || st !== "pre") + '<div class="ctCard"><h3>Pre-cutting information</h3>' + table("pre", !canEdit("pre")) + '<p class="ctH">Meters = Cut Qty × Cut Size (auto).</p></div>' +
      '<div class="ctCard"><h3>Post-cutting information</h3><p class="ctH" style="margin:0 0 8px">' + (st === "post" || !P ? "" : st === "closed" ? (p.mode === "pre" ? "Closed as pre-cut only — no post-cut." : "Report closed.") : st === "wait" ? "Waiting for the lot to come back — tap “Resume post-cut”." : "Post-cut opens after pre-cut is done and the lot is back on the floor.") + '</p>' + table("post", !canEdit("post")) + '<p class="ctH">Available = Roll Slip − In-Hand Balance · Article Meters fills itself from Pre-cutting (same design + color), or type your own · Waste = Available − Article Meters · Wastage % = Waste ÷ Available.</p></div>' +
      '<div class="ctCard" id="ctPhC"><h3>Cutting diagram <span style="color:var(--bad)">*</span></h3>' + (p.ph ? '' : '<p class="ctH" style="margin:0 0 8px;color:var(--bad)">Photo of the cutting diagram is required before the report can move on.</p>') + '<textarea id="ctDtx" rows="3" placeholder="Notes / marker details"' + (!P || st === "closed" ? " disabled" : "") + '>' + esc(p.dtx || "") + '</textarea>' + (!P || st === "closed" ? '' : '<label class="ctB o" style="width:auto">📷 ' + (p.ph ? "Change photo" : "Add photo") + '<input type="file" id="ctPh" accept="image/*" style="display:none"></label>') + (p.ph && P && st !== "closed" ? '<button class="ctB d" data-act="phx">Remove photo</button>' : '') + '<img id="ctImg" class="ctImg" alt="Cutting diagram" style="display:none"></div>' +
      '<div class="ctCard"><h3>Remarks &amp; sign-off</h3><textarea id="ctRem" rows="2" placeholder="Remarks"' + (!P || st === "closed" ? " disabled" : "") + '>' + esc(p.rem || "") + '</textarea><div class="ctG" style="margin-top:10px">' + fields(SG, p.sg, !P || st === "closed") + '</div></div>';
    if(p.ph && window.YQCHAT && YQCHAT.fileUrl) YQCHAT.fileUrl(p.ph).then(function(u){ var im = $("#ctImg"); if(im){ im.src = u; im.style.display = "block"; } }).catch(function(){}); }

  function qc(el){ var q = S.q, b = function(a, l, c){ return '<button class="ctB ' + (c || "") + '" data-act="' + a + '">' + l + '</button>'; };
    if(!q){ el.innerHTML = linesCard() + '<div class="ctCard"><h3>QC — Inline inspection &amp; range-wise cutting wastage</h3><p class="ctH" style="margin:0">' + (ROLE === "qc" ? "No QC checks on this report yet." : "QC has not started this report yet.") + '</p>' + (ROLE === "qc" ? b("qstart", "▶ Start QC checks") : '') + '</div>'; return; }
    var ed = canEdit("qc"), qs = q.qst || "pending";
    el.innerHTML = linesCard() + '<div class="ctCard"><div class="ctSteps">' + ["pending", "in", "done"].map(function(k){ return '<span class="' + (k === qs ? "cur" : "") + '">' + QL[k][0] + '</span>'; }).join("") + '</div><p class="ctH" style="margin:0">Production: ' + esc(ST[S.p.status][0]) + ' · QC by ' + esc(q.name || q.email || "") + '</p>' +
      (ROLE === "qc" && ownQ() ? (qs === "done" ? b("qreopen", "Re-open QC", "o") : b("qdone", "✔ QC complete — tell production")) : '') + '</div>' +
      '<div class="ctCard"><h3>QC details — Inline inspection &amp; range-wise cutting wastage</h3><div class="ctG">' + fields(QF, q.q, !ed) + '</div></div>' +
      '<div class="ctCard"><h3>Inspection log (all defects in meters)</h3>' + table("qc", !ed) + '<p class="ctH">Wastage Mtrs = sum of all defect columns · % = Wastage ÷ Consume Mtrs.</p><div class="ctK" id="ctQs" style="margin-top:10px"></div></div>'; }

  function summary(el){ el.innerHTML = linesCard() + '<div class="ctCard"><h3>Production summary</h3><div class="ctK" id="ctK1"></div></div><div class="ctCard"><h3>Quality summary</h3><div class="ctK" id="ctK2"></div></div><div class="ctCard"><h3>Defect breakdown (meters)</h3><div id="ctBars"></div></div><div class="ctCard"><h3>History</h3><div id="ctHist"></div></div>' +
      '<div class="ctCard"><button class="ctB" data-act="rep" style="margin-top:0">📄 View report / PDF</button><button class="ctB o" data-act="xls">⬇ Excel</button>' + (canDel() ? '<button class="ctB d" data-act="delj">Delete this report</button>' : '') + '</div>'; }

  function K(a, v, c){ return '<div><b class="' + (c === "bad" ? "ctBad" : c === "ok" ? "ctOk" : "") + '">' + esc(v) + '</b><span>' + esc(a) + '</span></div>'; }
  function recalc(){ if(!S || !B) return; var T = totals();
    B.querySelectorAll("td.c").forEach(function(e){ var t = e.dataset.ct, r = rows(t)[e.dataset.i], v = r ? CALC[t][e.dataset.c](r) : 0; e.textContent = r && Object.keys(r).length ? f(v) : ""; if(e.dataset.c === "ws" && t === "post") e.classList.toggle("bad", v > 0); if(e.dataset.c === "pc" && t === "qc") e.classList.toggle("bad", v > LIMIT); });
    B.querySelectorAll('input[data-c="am"]').forEach(function(e){ var r = S.p.post[e.dataset.i]; if(r) e.placeholder = f(autoArt(r)) + " auto"; });
    B.querySelectorAll("[data-tot]").forEach(function(e){ var v = T[e.dataset.tot]; e.textContent = v === undefined ? "" : f(v); });
    var h = S.p.h, pp = n(h.pp), qty = T["pre:qty"], oq = n(h.oq), pw = T["post:pc"], qw = T["qc:pc"];
    var k1 = $("#ctK1"); if(k1) k1.innerHTML = K("Order qty (book)", f(oq, 0)) + K("Cut vs order", f(qty - oq, 0), oq && qty < oq ? "bad" : "ok") + K("Planned pieces", f(pp, 0)) + K("Cut pieces", f(qty, 0), pp && qty >= pp ? "ok" : "") + K("Piece variance", f(qty - pp, 0), qty < pp ? "bad" : "ok") + K("Planned meters", f(n(h.pm))) + K("Roll meters", f(T["pre:rm"])) + K("Article meters", f(T["post:am"])) + K("Waste meters", f(T["post:ws"]), T["post:ws"] > 0 ? "bad" : "") + K("Wastage %", f(pw) + "%", pw > LIMIT ? "bad" : "ok");
    var k2 = $("#ctK2"); if(k2) k2.innerHTML = S.q ? K("Rolls inspected", String(S.q.qc.filter(function(r){ return r.rn || n(r.rm); }).length)) + K("Roll mtrs", f(T["qc:rm"])) + K("Consumed mtrs", f(T["qc:cm"])) + K("Total defect mtrs", f(T["qc:ws"]), T["qc:ws"] > 0 ? "bad" : "") + K("QC wastage %", f(qw) + "%", qw > LIMIT ? "bad" : "ok") : '<p class="ctH">QC has not started yet.</p>';
    var qs = $("#ctQs"); if(qs) qs.innerHTML = K("Consumed mtrs (checked)", f(T["qc:cm"])) + K("Total wastage mtrs", f(T["qc:ws"])) + K("Wastage %", f(qw) + "%", qw > LIMIT ? "bad" : "");
    var bars = $("#ctBars"); if(bars){ var D = DEF.map(function(d){ return [d[1], T["qc:" + d[0]] || 0]; }).filter(function(d){ return d[1] > 0; }).sort(function(a, b){ return b[1] - a[1]; }), mx = D.length ? D[0][1] : 1;
      bars.innerHTML = D.length ? D.map(function(d){ return '<div class="ctBar"><em>' + esc(d[0]) + '</em><i style="width:' + (d[1] / mx * 55) + '%"></i><span>' + f(d[1]) + '</span></div>'; }).join("") : '<p class="ctH">No defects entered yet.</p>'; }
    var hi = $("#ctHist"); if(hi) hi.innerHTML = (S.p.log || []).concat(S.q ? S.q.qlog || [] : []).map(function(l){ return '<div class="ctH"><b>' + esc(l.t || l[0]) + '</b> — ' + esc(l.m || l[1]) + '</div>'; }).join(""); }

  // ---------- actions ----------
  function log(m){ S.p.log = S.p.log || []; S.p.log.push({t: stamp(), m: m + " · " + myName()}); }
  function qlog(m){ S.q.qlog = S.q.qlog || []; S.q.qlog.push({t: stamp(), m: m + " · " + myName()}); }
  function selLines(p){ p = p || (S && S.p); if(!p) return []; var o = p.ol, L = [];
    if(o && o.lines && String(o.ytm) === String((p.h && p.h.ytm) || "").replace(/[^0-9]/g, "")) o.lines.forEach(function(l, i){ if(o.sel && o.sel[i]) L.push({d: l.d, set: l.set, s: l.s, q: +(o.off || [])[i] || 0}); });
    if(!L.length) (p.pre || []).forEach(function(r){ if(r.design || r.sz) L.push({d: r.design || "", set: r.ver || "", s: r.sz || "", q: n(r.qty) || n(r.oq)}); });
    var M = {}; (p.pre || []).forEach(function(r){ var k = [r.design, r.ver, r.sz].join("|").toLowerCase(); M[k] = (M[k] || 0) + n(r.qty); }); L.forEach(function(l){ var k = [l.d, l.set, l.s].join("|").toLowerCase(); if(M[k]) l.cut = M[k]; }); return L; }
  function linesCard(){ var L = selLines(); if(!L.length) return ""; var t = 0, c = 0; L.forEach(function(l){ t += l.q; c += l.cut || 0; });
    return '<div class="ctCard"><h3>Lines in this cutting · YTM ' + esc(S.p.h.ytm || "") + '</h3><div class="ctTw"><table class="ctT"><thead><tr><th>Design</th><th>Version / Color</th><th>Size</th><th>Qty for cutting</th><th>Cut qty</th></tr></thead><tbody>' + L.map(function(l){ return '<tr><td style="padding:8px 6px">' + esc(l.d) + '</td><td style="padding:8px 6px">' + esc(l.set) + '</td><td style="padding:8px 6px">' + esc(l.s) + '</td><td style="padding:8px 6px;text-align:center;font-weight:700">' + l.q + '</td><td style="padding:8px 6px;text-align:center;font-weight:700">' + (l.cut || "—") + '</td></tr>'; }).join("") + '</tbody><tfoot><tr><td colspan="3">Total · ' + esc(S.p.h.cust || "") + '</td><td>' + t + '</td><td>' + (c || "—") + '</td></tr></tfoot></table></div></div>'; }
  function newForm(){ var fl = ""; try{ fl = localStorage.getItem("yqi_cut_floor") || ""; }catch(e){} var F = []; try{ F = api().floors() || []; }catch(e){}
    return '<div class="ctCard" id="ctNew"><h3>New cutting report</h3><div class="ctG"><label>YTM No<input id="ctNY" inputmode="numeric" placeholder="e.g. 1134"></label><label>Cutting floor<select id="ctNF"><option value="">Choose floor</option>' + F.map(function(x){ return '<option' + (x === fl ? " selected" : "") + '>' + esc(x) + '</option>'; }).join("") + '</select></label><label>Section / cutting table<input id="ctNS" placeholder="e.g. Section B · Table 3"></label></div><p class="ctH" id="ctNM">The report gets its number from the floor, e.g. 7-3A-CUT-00001. Stitching, packing and QA open later only with this number.</p><button class="ctB" data-act="create">Create report</button><button class="ctB o" data-act="cancelnew">Cancel</button></div>'; }
  function newJob(ytm, floor, sec){ var d = new Date(now()), m = $("#ctNM"), pre = api().fl(floor) + "-CUT-"; if(m) m.textContent = "Getting the report number…";
    return col().where("nok", ">=", pre).where("nok", "<=", pre + "~").orderBy("nok", "desc").limit(1).get().then(function(sn){ var last = sn.docs.length ? +String(sn.docs[0].id).slice(pre.length) || 0 : 0;
      var mk = function(nn){ var no = pre + String(nn).padStart(5, "0"); return {no: no, p: {cut2: 1, type: "cutp", email: me(), name: myName(), no: no, nok: no, date: ymd(d), ytm: ytm, floor: floor, sec: sec || "", h: {date: ymd(d), ytm: ytm, floor: floor, sec: sec || ""}, sg: {}, pre: [{}, {}, {}], post: [{}, {}, {}], dtx: "", ph: "", rem: "", status: "pre", mode: "", log: [{t: stamp(), m: "Report " + no + " created · " + myName()}], at: now(), upd: now()}}; };
      var tryN = function(nn, left){ var x = mk(nn), ref = col().doc(x.no); return api().fs().runTransaction(function(tx){ return tx.get(ref).then(function(g){ if(g.exists) throw {taken: 1}; tx.set(ref, x.p); }); }).then(function(){ return x; }, function(e){ if(e && e.taken && left > 0) return tryN(nn + 1, left - 1); throw e; }); };
      return tryN(last + 1, 8); }).then(function(x){ var id = x.no, p = x.p; p._id = id; J[id] = {id: id, p: clone(p)}; J[id].p._id = id; CUR = id; S = {p: p, q: null}; TAB = 1; DIRTY = {}; draw(); lookup(ytm); alertQA("ytm_" + id, "✂️ Cutting " + id + " started · YTM " + ytm + " · QC checks needed · " + myName()); })
      .catch(function(e){ if(m) m.textContent = "Not created · " + (api().err ? api().err(e) : e.message); }); }
  function openJob(id, resume){ var j = J[id]; if(!j || !j.p) return; CUR = id; S = {p: clone(j.p), q: j.q ? clone(j.q) : null}; S.p._id = j.p._id; if(S.q) S.q._id = j.q._id; DIRTY = {};
    if(ROLE === "prod"){ if(resume && S.p.status === "wait" && ownP()){ S.p.status = "post"; log("Lot back on floor — post-cut resumed"); save("p"); } TAB = 1; }
    else { if(!S.q && S.p.status !== "closed" && onPhone()) startQC(); TAB = S.q ? 2 : 3; if(!onPhone()) try{ api().toast("QC checks are done on the phone"); }catch(e){} }
    draw(); }
  function startQC(){ if(!onPhone()){ try{ api().toast("QC checks are done on the phone"); }catch(e){} return; } var h = S.p.h; S.q = {cut2: 1, type: "cutr", job: CUR, no: (S.p.no || "") + "-QC", email: me(), name: myName(), date: ymd(new Date(now())), q: {date: ymd(new Date(now())), ytm: h.ytm || "", cust: h.cust || "", floor: h.floor || "", qn: myName()}, qc: [{}, {}, {}, {}, {}], qst: "in", qlog: [{t: stamp(), m: "QC started · " + myName()}], at: now(), upd: now(), _id: CUR + "_qc"};
    flush("q"); alertQA("qs_" + CUR, "✂️ Cutting QC started · YTM " + (h.ytm || "—") + " · " + myName()); }
  function act(a, el){
    if(a === "new"){ if(ROLE === "prod"){ NEWF = 1; draw(); var y0 = $("#ctNY"); if(y0) y0.focus(); } return; }
    if(a === "cancelnew"){ NEWF = 0; draw(); return; }
    if(a === "create"){ var yv = String(($("#ctNY") || {}).value || "").replace(/[^0-9]/g, ""), fv = ($("#ctNF") || {}).value || "", sv = String(($("#ctNS") || {}).value || "").trim(), mm = $("#ctNM"); if(!yv || !fv || !sv){ if(mm){ mm.textContent = "⚠ Write the YTM, choose the cutting floor and write the section / table."; mm.style.color = "var(--bad)"; } return; } try{ localStorage.setItem("yqi_cut_floor", fv); }catch(e){} el.disabled = true; NEWF = 0; newJob(yv, fv, sv); return; }
    if(a === "aql"){ try{ api().aql(O); }catch(e){} return; }
    if(a === "xls"){ xls(); return; }
    if(a === "rep"){ report(); return; }
    if(a === "delj"){ api().ask("", {title: "Delete this cutting report?", ok: "Delete", danger: 1}).then(function(y){ if(!y) return; var id = CUR; Promise.all([col().doc(id).delete(), S.q ? col().doc(S.q._id).delete() : null]).then(function(){ delete J[id]; CUR = null; S = null; TAB = 0; draw(); }).catch(function(e){ api().toast(api().err ? api().err(e) : "Not deleted"); }); }); return; }
    if(a === "usepick"){ if(ROLE === "prod" && ownP() && S.p.status === "pre"){ usePick(); draw(); } return; }
    if(a === "phx"){ S.p.ph = ""; save("p"); draw(); return; }
    if(ROLE === "qc"){
      if(a === "qstart"){ startQC(); draw(); return; }
      if(!S.q || !ownQ() || !onPhone()) return;
      if(a === "qdone"){ S.q.qst = "done"; qlog("QC completed"); var T = totals(); save("q"); alertQA("qd_" + CUR, "✅ Cutting QC done · " + (S.p.no || "") + " · YTM " + (S.p.h.ytm || "—") + " · wastage " + f(T["qc:ws"]) + " of " + f(T["qc:cm"]) + " mtrs (" + f(T["qc:pc"]) + "%)"); if(S.p.status === "closed"){ setTimeout(report, 900); return; } TAB = 0; draw(); return; }
      if(a === "qreopen"){ S.q.qst = "in"; qlog("QC re-opened"); save("q"); draw(); return; }
      return; }
    if(ROLE !== "prod" || !ownP()) return;
    if((a === "send" || a === "closePre" || a === "closePost") && !S.p.ph){ el.textContent = "⚠ Add the cutting diagram photo first"; var pc = B.querySelector("#ctPhC"); if(pc) pc.scrollIntoView({behavior: "smooth", block: "center"}); setTimeout(draw, 2600); return; }
    if((a === "send" || a === "closePre") && !String(S.p.h.ytm || "").trim()){ el.textContent = "⚠ Enter YTM No first"; var y = B.querySelector('[data-o="h"][data-k="ytm"]'); if(y) y.focus(); setTimeout(draw, 2500); return; }
    if(a === "send"){ S.p.status = "wait"; S.p.mode = "both"; log("Pre-cut completed → sent to next process"); alertQA("snd_" + CUR, "✂️ Pre-cut done · YTM " + S.p.h.ytm + " sent to next process"); }
    if(a === "closePre"){ S.p.status = "closed"; S.p.mode = "pre"; log("Pre-cut completed — report closed (no post-cut)"); }
    if(a === "resume"){ S.p.status = "post"; log("Lot back on floor — post-cut resumed"); alertQA("rs_" + CUR, "✂️ Post-cut started · YTM " + S.p.h.ytm); }
    if(a === "closePost"){ S.p.status = "closed"; var T2 = totals(); log("Post-cut completed — report closed · wastage " + f(T2["post:pc"]) + "%"); }
    if(a === "reopen"){ S.p.status = S.p.mode === "pre" ? "pre" : "post"; log("Report re-opened"); }
    save("p"); if(a === "closePost" || a === "closePre"){ if(S.q && S.q.qst === "done"){ setTimeout(report, 900); return; } } if(a === "resume" || a === "reopen") draw(); else { TAB = 0; draw(); } }
  function lookup(v){ var m = $("#ctOm"), y = String(v || "").replace(/\.0$/, "").replace(/[^0-9]/g, ""); if(!y) return;
    Promise.resolve(api().ol ? api().ol() : window.YQOL || {}).then(function(M){ var o = (M || {})[y], h = S.p.h; if(!m) return; if(!o){ m.textContent = "⚠ YTM " + y + " is not in the one-liner — fill the details by hand."; return; }
      if(o.cust && !h.cust) h.cust = o.cust; if(o.unit && !h.floor) h.floor = o.unit; h.oq = o.qty || h.oq; if(o.prog && !h.pat) h.pat = o.prog;
      var L = o.lines || []; S.p.ol = {ytm: y, lines: L.slice(0, 60).map(function(l){ return {d: l.d || "", set: l.set || "", s: l.s || "", q: +l.q || 0}; }), sel: L.slice(0, 60).map(function(){ return true; }), off: L.slice(0, 60).map(function(l){ return +l.q || 0; })};
      if(L.length && (S.p.pre || []).every(function(r){ return !r.design && !r.rm && !r.qty; })) usePick();
      save("p"); draw(); var m2 = $("#ctOm"); if(m2) m2.textContent = "✔ Filled from the one-liner: " + (o.cust || "") + " · " + L.length + " line(s) · order qty " + (o.qty || 0) + ". Now write actual fabric, cut qty and wastage."; }).catch(function(){}); }
  function usePick(){ var o = S.p.ol; if(!o) return; var keep = (S.p.pre || []).filter(function(r){ return r.rm || r.qty || r.cut || r.roll; }), k = function(r){ return [r.design, r.ver, r.sz].join("|").toLowerCase(); }, have = {}; keep.forEach(function(r){ have[k(r)] = 1; });
    o.lines.forEach(function(l, i){ if(!o.sel[i]) return; var r = {design: l.d, ver: l.set, sz: l.s, oq: o.off[i], d2: l.d, v2: l.set}; if(have[k(r)]){ keep.forEach(function(x){ if(k(x) === k(r)) x.oq = o.off[i]; }); return; } keep.push(r); });
    S.p.pre = keep.length ? keep : [{}]; var t = 0; o.lines.forEach(function(l, i){ if(o.sel[i]) t += +o.off[i] || 0; }); S.p.h.oq = t; save("p"); }
  function pick(dis){ var o = S.p.ol; if(!o || !o.lines || !o.lines.length || String(o.ytm) !== String(S.p.h.ytm || "").replace(/[^0-9]/g, "")) return "";
    var n = 0, t = 0; o.lines.forEach(function(l, i){ if(o.sel[i]){ n++; t += +o.off[i] || 0; } });
    return '<div class="ctCard"><h3>Order lines · one-liner YTM ' + esc(o.ytm) + '</h3><p class="ctH" style="margin:0 0 8px">Tick the designs / sizes going for cutting and change the qty if only part is cut. Then tap “Use selected lines”.</p><div class="ctTw"><table class="ctT"><thead><tr><th style="min-width:40px"><input type="checkbox" data-pka="1"' + (n === o.lines.length ? " checked" : "") + (dis ? " disabled" : "") + ' aria-label="Select all lines" style="width:18px;height:18px"></th><th>Design</th><th>Version / Color</th><th>Size</th><th>Order qty</th><th>Qty for cutting</th></tr></thead><tbody>' +
      o.lines.map(function(l, i){ var on = !!o.sel[i]; return '<tr style="' + (on ? '' : 'opacity:.45') + '"><td class="sn"><input type="checkbox" data-pks="' + i + '"' + (on ? " checked" : "") + (dis ? " disabled" : "") + ' aria-label="Select ' + esc(l.d + " " + l.s) + '" style="width:18px;height:18px"></td><td>' + esc(l.d) + '</td><td>' + esc(l.set) + '</td><td>' + esc(l.s) + '</td><td>' + l.q + '</td><td><input type="number" inputmode="numeric" data-pko="' + i + '" value="' + (+o.off[i] || 0) + '"' + (on && !dis ? '' : ' disabled') + ' aria-label="Qty for cutting"></td></tr>'; }).join("") +
      '</tbody><tfoot><tr><td></td><td colspan="4">' + n + ' of ' + o.lines.length + ' lines</td><td data-pkt="1">' + t + '</td></tr></tfoot></table></div>' + (dis ? '' : '<button class="ctB" data-act="usepick">Use selected lines in pre-cutting</button>') + '</div>'; }
  function rpHtml(){ var p = S.p, q = S.q, h = p.h || {}, T = totals(), L = selLines(), e = function(v){ return esc(v == null || v === "" ? "—" : String(v)); }, fin = p.status === "closed" && q && q.qst === "done";
    var tbl = function(cols, R, tot){ var C = cols.filter(function(c){ return c[2] !== "calc" || true; }); return '<div style="overflow-x:auto"><table class="gt"><tr>' + C.map(function(c){ return '<th>' + esc(c[1]) + '</th>'; }).join("") + '</tr>' + R.map(function(r){ return '<tr>' + C.map(function(c){ return '<td>' + c[3](r) + '</td>'; }).join("") + '</tr>'; }).join("") + (tot ? '<tr>' + C.map(function(c, i){ return '<td><b>' + (tot[i] == null ? "" : tot[i]) + '</b></td>'; }).join("") + '</tr>' : '') + '</table></div>'; };
    var full = function(r){ return Object.keys(r).some(function(k){ return r[k] !== "" && r[k] != null; }); };
    var pre = (p.pre || []).filter(full), post = (p.post || []).filter(full), rolls = q ? (q.qc || []).filter(full) : [];
    var H = '<div class="q2"><div class="hd"><div class="l"><span class="lg">YQI</span><div><b style="font:900 17px Inter,system-ui,sans-serif;letter-spacing:.5px">CUTTING REPORT</b><br><small style="color:#5d6d55">' + e(p.no) + ' · YTM ' + e(h.ytm) + ' · ' + e(h.cust) + '</small></div></div><div style="text-align:right"><small style="color:#5d6d55">' + e(ST[p.status] ? ST[p.status][0] : "") + ' · ' + e(q ? QL[q.qst || "pending"][0] : "QC pending") + '</small><br><span class="pill ' + (fin ? "ok" : "na") + '" style="font-size:15px;padding:5px 16px">' + (fin ? "FINAL" : "IN PROGRESS") + '</span></div></div>' +
      '<table class="kv"><tr><td class="k">Cutting floor</td><td>' + e(h.floor) + '</td><td class="k">Section / table</td><td>' + e(h.sec) + '</td></tr><tr><td class="k">YTM</td><td><b>' + e(h.ytm) + '</b></td><td class="k">Date</td><td>' + e(h.date) + (h.st || h.et ? ' · ' + e(h.st) + '–' + e(h.et) : '') + '</td></tr><tr><td class="k">Customer</td><td>' + e(h.cust) + '</td><td class="k">Program / pattern</td><td>' + e(h.pat) + '</td></tr><tr><td class="k">Fabric type</td><td>' + e(h.fab) + '</td><td class="k">Layer length</td><td>' + e(h.ll) + '</td></tr><tr><td class="k">Planned pieces</td><td>' + e(h.pp) + '</td><td class="k">Planned meters</td><td>' + e(h.pm) + '</td></tr><tr><td class="k">Spread by</td><td>' + e(h.sb) + '</td><td class="k">Order qty (book)</td><td>' + e(h.oq) + '</td></tr><tr><td class="k">Production</td><td>' + e(p.name || p.email) + '</td><td class="k">QC</td><td>' + e(q ? (q.q && q.q.qn) || q.name : "") + '</td></tr></table>';
    if(L.length) H += '<h2>LINES IN THIS CUTTING</h2>' + tbl([[0, "Design", 0, function(l){ return e(l.d); }], [0, "Version / colour", 0, function(l){ return e(l.set); }], [0, "Size", 0, function(l){ return e(l.s); }], [0, "Qty for cutting", 0, function(l){ return l.q; }], [0, "Cut qty", 0, function(l){ return l.cut || "—"; }]], L, ["Total", "", "", L.reduce(function(a, l){ return a + l.q; }, 0), L.reduce(function(a, l){ return a + (l.cut || 0); }, 0) || "—"]);
    var col = function(t, c){ return [0, c[1], 0, function(r){ return c[2] === "calc" ? f(val(t, r, c[0])) : c[0] === "am" && t === "post" ? f(art(r)) : e(r[c[0]]); }]; };
    if(pre.length) H += '<h2>PRE-CUTTING</h2>' + tbl(PRE.map(function(c){ return col("pre", c); }), pre, PRE.map(function(c, i){ return i === 0 ? "Total" : c[3] ? f(T["pre:" + c[0]]) : ""; }));
    if(post.length) H += '<h2>POST-CUTTING</h2>' + tbl(POST.map(function(c){ return col("post", c); }), post, POST.map(function(c, i){ return i === 0 ? "Total" : c[0] === "pc" ? f(T["post:pc"]) + "%" : c[3] ? f(T["post:" + c[0]]) : ""; }));
    var qty = T["pre:qty"], oq = n(h.oq), pp = n(h.pp);
    H += '<h2>PRODUCTION SUMMARY</h2><table class="kv"><tr><td class="k">Order qty (book)</td><td>' + f(oq, 0) + '</td><td class="k">Cut pieces</td><td><b>' + f(qty, 0) + '</b> (' + (qty - oq >= 0 ? "+" : "") + f(qty - oq, 0) + ' vs order)</td></tr><tr><td class="k">Planned pieces</td><td>' + f(pp, 0) + '</td><td class="k">Piece variance</td><td>' + f(qty - pp, 0) + '</td></tr><tr><td class="k">Roll meters</td><td>' + f(T["pre:rm"]) + '</td><td class="k">Article meters</td><td>' + f(T["post:am"]) + '</td></tr><tr><td class="k">Waste meters</td><td><b>' + f(T["post:ws"]) + '</b> of ' + f(T["post:av"]) + ' available</td><td class="k">Wastage %</td><td><b>' + f(T["post:pc"]) + '%</b></td></tr></table>';
    if(q){ var qq = q.q || {}; H += '<h2>CUTTING QC · INLINE INSPECTION &amp; RANGE-WISE WASTAGE</h2><table class="kv"><tr><td class="k">QC name</td><td>' + e(qq.qn) + ' · EMP ' + e(qq.emp) + '</td><td class="k">Shift</td><td>' + e(qq.shift) + '</td></tr><tr><td class="k">Floor</td><td>' + e(qq.floor) + '</td><td class="k">Date</td><td>' + e(qq.date) + '</td></tr><tr><td class="k">Relaxation time</td><td>' + e(qq.rel) + '</td><td class="k">Range height</td><td>' + e(qq.rh) + '</td></tr><tr><td class="k">Article size</td><td colspan="3">' + e(qq.asz) + '</td></tr></table>';
      var used = DEF.filter(function(d){ return rolls.some(function(r){ return n(r[d[0]]); }); });
      var qcols = [["ob", "OB#"], ["w", "Width"], ["gr", "Grade"], ["dc", "Design / colour"], ["art", "Article"], ["rn", "Roll no."], ["rm", "Roll mtrs"], ["cm", "Consume mtrs"]].concat(used).map(function(c){ return [0, c[1], 0, function(r){ return e(r[c[0]]); }]; }).concat([[0, "Wastage mtrs", 0, function(r){ return f(CALC.qc.ws(r)); }], [0, "%", 0, function(r){ return f(CALC.qc.pc(r)) + "%"; }]]);
      if(rolls.length) H += '<h2>INSPECTION LOG (METERS)</h2>' + tbl(qcols, rolls, ["Total", "", "", "", "", "", f(T["qc:rm"]), f(T["qc:cm"])].concat(used.map(function(d){ return f(T["qc:" + d[0]]); })).concat([f(T["qc:ws"]), f(T["qc:pc"]) + "%"]));
      H += '<table class="kv"><tr><td class="k">Consumed mtrs (checked)</td><td><b>' + f(T["qc:cm"]) + '</b></td><td class="k">Total wastage mtrs</td><td><b>' + f(T["qc:ws"]) + '</b></td></tr><tr><td class="k">Wastage %</td><td colspan="3"><b>' + f(T["qc:pc"]) + '%</b></td></tr></table>';
      var D = DEF.map(function(d){ return [d[1], T["qc:" + d[0]] || 0]; }).filter(function(d){ return d[1] > 0; }).sort(function(a, b){ return b[1] - a[1]; });
      if(D.length) H += '<h2>DEFECT BREAKDOWN</h2><table class="gt"><tr><th>Defect</th><th>Meters</th><th>% of consumed</th></tr>' + D.map(function(d){ return '<tr><td>' + esc(d[0]) + '</td><td>' + f(d[1]) + '</td><td>' + (T["qc:cm"] ? f(d[1] / T["qc:cm"] * 100) : "0") + '%</td></tr>'; }).join("") + '</table>'; }
    H += '<h2>CUTTING DIAGRAM</h2>' + (p.ph ? '<div class="ph"><figure><img id="ctRpImg" src="" alt="Cutting diagram" style="max-width:100%"></figure></div>' : '<p>—</p>') + (p.dtx ? '<p>' + esc(p.dtx) + '</p>' : '');
    H += '<h2>REMARKS &amp; SIGN-OFF</h2><table class="kv"><tr><td class="k">Remarks</td><td colspan="3">' + e(p.rem) + '</td></tr>' + [[SG[0], SG[1]], [SG[2], SG[3]], [SG[4]]].map(function(pr){ return '<tr>' + pr.map(function(c){ return '<td class="k">' + esc(c[1]) + '</td><td>' + e((p.sg || {})[c[0]]) + '</td>'; }).join("") + '</tr>'; }).join("") + '</table>';
    var hist = (p.log || []).concat(q ? q.qlog || [] : []); if(hist.length) H += '<h2>HISTORY</h2><table class="gt">' + hist.map(function(l){ return '<tr><td style="white-space:nowrap">' + esc(l.t || l[0]) + '</td><td>' + esc(l.m || l[1]) + '</td></tr>'; }).join("") + '</table>';
    return H + '</div>'; }
  function report(){ if(!S) return; var html = rpHtml(), back = function(){ draw(); }; var go = function(u){ var h2 = u ? html.replace('id="ctRpImg" src=""', 'id="ctRpImg" src="' + esc(u) + '"') : html; try{ api().report(O, h2, S.p, back); }catch(e){} };
    if(S.p.ph && window.YQCHAT && YQCHAT.fileUrl) YQCHAT.fileUrl(S.p.ph).then(go).catch(function(){ go(""); }); else go(""); }
  function photo(fl){ if(!fl || !window.YQCHAT || !YQCHAT.putFile) return; var sv = B.querySelector(".ctSync"); if(sv) sv.textContent = "Uploading photo…";
    var u = URL.createObjectURL(fl), im = new Image(); im.onload = function(){ var k = Math.min(1, 1400 / im.width), c = document.createElement("canvas"); c.width = im.width * k; c.height = im.height * k; c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
      c.toBlob(function(bl){ YQCHAT.putFile(new File([bl], "cut.jpg", {type: "image/jpeg"}), "cut_" + Date.now() + ".jpg").then(function(r){ S.p.ph = r.id; save("p"); draw(); }).catch(function(e){ if(sv) sv.textContent = "Photo not uploaded"; }); }, "image/jpeg", .75); }; im.src = u; }
  function xls(){ var p = S.p, q = S.q, T = totals(), R = [["Cutting report", p.no || ""], [], ["Job details"]];
    HF.forEach(function(c){ R.push([c[1], p.h[c[0]] || ""]); }); R.push([], ["Pre-cutting"], PRE.map(function(c){ return c[1]; }));
    p.pre.forEach(function(r){ R.push(PRE.map(function(c){ return c[2] === "calc" ? +f(val("pre", r, c[0])) : r[c[0]] || ""; })); });
    R.push([], ["Post-cutting"], POST.map(function(c){ return c[1]; })); p.post.forEach(function(r){ R.push(POST.map(function(c){ return c[2] === "calc" ? +f(val("post", r, c[0])) : c[0] === "am" ? +f(art(r)) : r[c[0]] || ""; })); });
    R.push(["Total waste meters", +f(T["post:ws"])], ["Wastage %", +f(T["post:pc"])]);
    if(q){ R.push([], ["QC details"]); QF.forEach(function(c){ R.push([c[1], q.q[c[0]] || ""]); }); R.push([], ["QC inspection log (meters)"], QC.map(function(c){ return c[1]; }));
      q.qc.forEach(function(r){ R.push(QC.map(function(c){ return c[2] === "calc" ? +f(val("qc", r, c[0])) : r[c[0]] || ""; })); }); R.push(["QC wastage mtrs", +f(T["qc:ws"])], ["QC wastage %", +f(T["qc:pc"])]); }
    R.push([], ["Remarks", p.rem || ""]); SG.forEach(function(c){ R.push([c[1], p.sg[c[0]] || ""]); });
    try{ api().aoa("YQI-cutting-" + (p.h.ytm || p.no), R, "Cutting report · YTM " + (p.h.ytm || "")); }catch(e){} }

  function wire(){
    B.querySelectorAll("[data-tab]").forEach(function(b){ b.onclick = function(){ TAB = +b.dataset.tab; draw(); }; });
    B.querySelectorAll("[data-role]").forEach(function(b){ b.onclick = function(){ ROLE = b.dataset.role; try{ localStorage.setItem("yqi_cut_role", ROLE); }catch(e){} if(S && ROLE === "qc" && TAB === 1) TAB = 2; if(S && ROLE === "prod" && TAB === 2) TAB = 1; draw(); }; });
    B.querySelectorAll("[data-flt]").forEach(function(b){ b.onclick = function(){ FLT = b.dataset.flt; draw(); }; });
    B.querySelectorAll("[data-open]").forEach(function(b){ b.onclick = function(){ openJob(b.dataset.open, b.dataset.resume); }; });
    B.querySelectorAll("[data-act]").forEach(function(b){ b.onclick = function(){ act(b.dataset.act, b); }; });
    B.querySelectorAll("[data-add]").forEach(function(b){ b.onclick = function(){ var t = b.dataset.add; if(!canEdit(t)) return; rows(t).push({}); save(t === "qc" ? "q" : "p"); draw(); }; });
    B.querySelectorAll("[data-del]").forEach(function(b){ b.onclick = function(){ var x = b.dataset.del.split(":"), t = x[0]; if(!canEdit(t)) return; var R = rows(t); R.splice(+x[1], 1); if(!R.length) R.push({}); save(t === "qc" ? "q" : "p"); draw(); }; });
    var q = $("#ctQ"); if(q) q.oninput = function(){ Q = q.value; var pos = q.selectionStart; draw(); var q2 = $("#ctQ"); if(q2){ q2.focus(); try{ q2.setSelectionRange(pos, pos); }catch(e){} } };
    B.querySelectorAll("input[data-o]").forEach(function(e){ e.oninput = function(){ var o = e.dataset.o, k = e.dataset.k, obj = o === "h" ? S.p.h : o === "sg" ? S.p.sg : S.q.q; obj[k] = e.value; recalc(); save(o === "q" ? "q" : "p"); };
      if(e.dataset.o === "h" && e.dataset.k === "ytm") e.onchange = function(){ var v = e.value.trim(); if(!v) return; if(S.p.status === "pre") lookup(v); alertQA("ytm_" + CUR + "_" + v, "✂️ Cutting started · YTM " + v + " · QC checks needed · " + myName()); }; });
    B.querySelectorAll("input[data-t]").forEach(function(e){ e.oninput = function(){ var r = rows(e.dataset.t)[e.dataset.i]; if(!r) return; r[e.dataset.c] = e.value; recalc(); save(e.dataset.t === "qc" ? "q" : "p"); }; });
    var d = $("#ctDtx"); if(d) d.oninput = function(){ S.p.dtx = d.value; save("p"); };
    var r = $("#ctRem"); if(r) r.oninput = function(){ S.p.rem = r.value; save("p"); };
    B.querySelectorAll("[data-pks],[data-pka],[data-pko]").forEach(function(e){ var h = function(ev){ var o = S.p.ol; if(!o) return; if(e.dataset.pka) o.sel = o.sel.map(function(){ return e.checked; }); else if(e.dataset.pks) o.sel[+e.dataset.pks] = e.checked; else { o.off[+e.dataset.pko] = Math.max(0, Math.round(+e.value || 0)); var tt = 0; o.lines.forEach(function(l, i){ if(o.sel[i]) tt += +o.off[i] || 0; }); var ft = B.querySelector("[data-pkt]"); if(ft) ft.textContent = tt; save("p"); return; } save("p"); draw(); }; if(e.dataset.pko){ e.oninput = h; e.onchange = h; } else e.onchange = h; });
    var ph = $("#ctPh"); if(ph) ph.onchange = function(){ photo(ph.files[0]); }; }

  // ---------- open ----------
  window.YQCUT = {open: function(o, id){ if(!api()) return; css(); O = o; B = o.querySelector("#yqRpB"); if(!B) return;
      try{ api().step(o, function(){ stop(); B = null; CUR = null; S = null; api().back(o); }); }catch(e){}
      if(!ROLE){ try{ ROLE = localStorage.getItem("yqi_cut_role") || ""; }catch(e){} if(!ROLE){ var dp = ""; try{ dp = (api().me() || {}).dept || ""; }catch(e){} ROLE = dp === "prod" ? "prod" : "qc"; } }
      CUR = null; S = null; TAB = 0; draw(); listen();
      if(id){ var tries = 0, t = setInterval(function(){ if(J[id] && J[id].p){ clearInterval(t); openJob(id); } else if(++tries > 40) clearInterval(t); }, 150); }
      try{ if(api().ol) api().ol(); }catch(e){} }};
})();
