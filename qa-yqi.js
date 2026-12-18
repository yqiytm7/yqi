/* YQI · QA forms (prototype). Question banks and workflows: the QA app's own code. */
(function(){ "use strict";
const TYPES={
 PFRI:{n:'Partial Final Random Inspection',wf:'PARTIAL FRI Home Textile — General Level I'},
 FRI:{n:'Final Random Inspection',wf:'FRI Home Textile — General Level I'},
 RFRI:{n:'Re-Final Inspection',wf:'FRI Home Textile — General Level I'},
 TPR:{n:'Internal TPR',wf:'PARTIAL FRI Home Textile — General Level I'},
 LVI:{n:'Load Verification Inspection',wf:'Load Verification'},
 SE:{n:'Sample Evaluation',wf:'Sample Evaluation'},
 PPM:{n:'Pre-Production Meeting',wf:'PPM Workflow V-2.0'},
 TR:{n:'1st Bulk Output - Trial Run',wf:'1st Bulk Output - Trial Run'},
 AC:{n:'Assembly Changeover',wf:'Assembly Changeover'},
 PTM:{n:'Product Transition Meeting',wf:'Product Transition Workflow V1.0'},
 FCAP:{n:'Failures CAP',wf:'Failures CAP'}
};
const MEETING=['PPM','PTM','FCAP'];
const SIGNL={PPM:[['insp','QA Manager'],['fac','Production'],['mkt','Marketing'],['pe','PE'],['ie','IE'],['pln','Planning']],PTM:[['insp','QA'],['fac','Product Development'],['mkt','Marketing / Merchandising'],['qms','QMS']],FCAP:[['insp','QA'],['fac','Responsible department']],SE:[['insp','QA Representative'],['fac','PD / Marketing Representative']],TR:[['insp','Inspection Executor QA'],['fac','Factory Representative'],['qc','QC Concern']],AC:[['insp','QA Inspector / DQA'],['fac','Production Representative'],['ie','IE Representative'],['mnt','Maintenance Chief / Technician'],['qc','Quality Control Representative']]};
const signL=t=>SIGNL[t]||[['insp','Inspection Executor'],['fac','Factory Representative']];

const STD_POM=[['Length',90,1],['Width',90,1],['Hem / Flap',4,.25],['Drop',15,.5]];

// question banks
const Q={
 checkin:['Is the factory prepared for this inspection?','Is 100% of the quantity produced and 100% packed? (FRI rule)'],
 docs:['Did the factory provide the PO / packing list?','Did the factory provide product specifications / tech pack?'],
 sample:['Did the factory provide an approved (sealed) sample?','Do production pieces match the first-piece stitching approval?','Do packed pieces match the first-piece packing approval?'],
 overview:['Front view as per approved sample','Back view as per approved sample','SPI as per approved sample / specs','Care / law / tracking label placement','Handfeel as per approved standard'],
 site:['Did the facility provide proper site conditions (light, table, ventilation)?','Was the inspection done at the factory (not a warehouse)?'],
 undue:['Did anyone from factory / agent / vendor try to influence the result?'],
 ppi:['Fabric lot approved (shade band / lab dip) and available?','All trims & accessories approved and in house?','Cutting plan and markers checked against specs?','Pre-production sample available and sealed?','Washing recipe & shrinkage finalised?'],
 dupro:['Production status at least 20% completed?','First piece approved and displayed on the line?','In-line QC checkpoints running on critical operations?','Machine settings correct (SPI, needle, folders)?'],
 lvdoc:['Packing list available?','Commercial invoice / PO available?','Booking / shipping instruction available?','Final inspection (FRI) passed for this shipment?'],
 lvc:['Outside: no dents, holes or rust','Inside walls and ceiling: no holes or light leaks (door-closed light test)','Floor dry, clean, no nails or splinters','No smell, moisture or pests','Doors, hinges and locking bars work properly','Undercarriage / chassis OK'],
 lvk:['Shipping marks correct on all cartons','No wet, damaged or crushed cartons','Random opened cartons: style / colour / size / qty match packing list','Cartons stacked correctly (labels out, heavy at bottom)'],
 lvp:['Empty container photo','25% loaded','50% loaded','75% loaded','100% loaded','Doors closed','Seal fixed on door (number visible)'],
 sedoc:['IOC, specs and customer documents given by Marketing / PD?','Internal pass testing report available?','Shade / handfeel / confection reference available?','Packing style reference available?','Sewing and packaging trims approved?','Approved and evaluation sample photographed in one frame?'],
 seev:['Packaging as per specs?','Measurements within tolerance (sheet attached)?','Print direction / pattern / handfeel / shade OK?','Workmanship OK (hem size and type, SPI, design direction, thread colour)?','Accessories OK (label, zipper, button pull test)?','Fabric free of defects (smell, stain, out-registration, listing)?','Fabric GSM as per spec?'],
 pmk:['PE-verified approved sample available?','Specs incl. carton fill rate available?','Trims approvals done?','Procurement go-ahead given?','Testing / certificates available?','PO qty matches IOC?','BOM available?','Shade band available?'],
 ppe:['Style bulletin with risk assessment ready?','Cutting method final?','Washing recipe final?','Cost final?','Cut size and consumption final?','Shrinkage final?'],
 pie:['Capacity planned?','Line layout ready?'],
 ppr:['Running on an existing floor (not a new floor)?','Processing / cutting / stitching / packing / washing challenges discussed?','Skilled operators available?'],
 ptg:['MCP done?','FMEA done?','OEKO-TEX valid?','VMRM risks reviewed?'],
 pcl:['Claim material protocol followed?','Claim material segregated?','Approved suppliers only?'],
 tr:['PPM risks validated?','Design direction OK?','Hem size OK?','Care label placement OK?','SPI OK?','Thread colour / flap / flange / elastic ratio OK?','Pair shade / size / pattern OK?','Machine-setting issues fixed?','Approved vs bulk photo taken?'],
 acold:['Line no., old YTM / customer, article, program and design recorded?'],
 acnew:['New YTM / customer, program and design recorded?','Approved SPI recorded?','Changeover manual record photographed?','First approved piece and CTQs available?','In-process checkpoints set?'],
 acline:['Workstation sequence as style bulletin?','Machines, guides and needles correct?','Operation-wise SPI and RPM checked?','Folders correct?','Old style material removed from the line?','Feed dog settings correct?'],
 acfp:['Design / stitching / dimensions OK?','Stitch type, SPI and seam OK?','Labels OK?','Functional test OK (zipper etc.)?','Filled product checks OK?'],
 ptm:['Business award recorded (when, how many cycles)?','Red seal sample available and inspected?','Washed? Shrinkage margin and embellishments agreed?','Risk assessment done (DFMEA, VOG / VOC / VMRM, MCP, PFD)?','Product testing plan agreed?','Product specs final?','Colour / design approvals (MCE swatches, lab dips, C shades)?','Aesthetics approved (handfeel, workmanship)?','Supplier validation (OEKO-TEX / GRS)?','Claim material plan agreed?'],
 fcap:['Complaint description and affected PO / YTM recorded?','Responsible department assigned?','Test reports uploaded (seam slippage, GSM, shrinkage / bowing)?','Root cause found?','Corrective action defined?','Preventive action defined?'],
 clc:['Container number and seal number recorded?','Container clean, dry, no holes or odour?','Carton count matches packing list?','Shipping marks on all cartons correct?','Loading photos at 25%, 50%, 75%, 100% taken?'],
 ss:['Sample matches approved tech pack?','Measurements within tolerance?','Colour / shade approved under D65 light?','Sample sealed with QA seal and tagged?'],
 comp:['Valid business licence and fire NOC displayed?','Emergency exits clear and marked?','First-aid boxes stocked?','No child labour; age records verified?','Working hours and wage records available?']
};

const wfS0=t=>{
 const tail=[['site','Site & integrity','site'],['sign','E-signature','sign'],['review','Review & submit','review']];
 if(t==='BC')return[['scan','Barcode scan','scan'],['review','Review & submit','review']];
 if(['FRI','PFRI','RFRI','TPR'].includes(t))return[['checkin','Check in','q',Q.checkin],['docs','Documents','q',Q.docs],['appr','Approved sample','q',Q.sample],['select','Sample selection','select'],['over','Product overview','over'],['pack','Packaging','def'],['work','Workmanship','def'],['meas','Measurements','meas'],['scan','Barcode scan','scan'],...tail];
 if(t==='LVI')return[['checkin','Check in','q',['Is the shipment ready for loading?']],['lvdoc','Documents','q',Q.lvdoc],['lvc','Container check','q',Q.lvc],['lvd','Container & seal data','lvd'],['lvk','Carton check','q',Q.lvk],['lvp','Loading photos','q',Q.lvp],...tail];
 if(t==='SE')return[['sedoc','Documentation','q',Q.sedoc],['seev','Evaluation','q',Q.seev],['sign','E-signature','sign'],['review','Review & submit','review']];
 if(t==='PPM')return[['pmk','Marketing','q',Q.pmk],['ppe','Product Engineering','q',Q.ppe],['pie','Industrial Engineering','q',Q.pie],['ppr','Production','q',Q.ppr],['ptg','Target specific','q',Q.ptg],['pcl','Claim material','q',Q.pcl],['sign','E-signature','sign'],['review','Review & submit','review']];
 if(t==='TR')return[['checkin','Check in','q',['Are the first bulk pieces ready for checking?']],['tr','Trial run checks','q',Q.tr],['meas','Dimensions','meas'],['sign','E-signature','sign'],['review','Review & submit','review']];
 if(t==='AC')return[['acold','Old article','q',Q.acold],['acnew','New article','q',Q.acnew],['acline','Line setup','q',Q.acline],['acfp','First piece','q',Q.acfp],['sign','E-signature','sign'],['review','Review & submit','review']];
 if(t==='PTM')return[['ptm','Transition stages','q',Q.ptm],['sign','E-signature','sign'],['review','Review & submit','review']];
 if(t==='FCAP')return[['fcap','Complaint & actions','q',Q.fcap],['sign','E-signature','sign'],['review','Review & submit','review']];
 return[['checkin','Check in','q',Q.checkin.slice(0,1)],...tail];
};
const LVF=[['cont','Container no.','text',1],['seal','Seal no.','text',1],['size','Container size','sel',1],['veh','Truck / vehicle no.','text',0],['plc','Cartons as per packing list','num',1],['cnt','Cartons counted','num',1],['dmg','Damaged / wet cartons','num',0],['t1','Loading start','time',0],['t2','Loading end','time',0]];


/* ---------- YQI · QA forms inside YQI (one login, one design). The QA question banks and workflows above are the QA app's own. ---------- */
var QA_YQI = {ppm2: "PPM", se: "SE", out1: "TR", ptm: "PTM", chg: "AC", pfri: "PFRI", fri: "FRI", reins: "RFRI", tpr: "TPR", fcap: "FCAP", ldv: "LVI", bc: "BC"};
TYPES.BC = {n: "Barcode check", wf: "Barcode scan"};
var API = "/qa/api", TOK = null;
function esc2(v){ return String(v == null ? "" : v).replace(/[&<>"']/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]; }); }
function tok(fresh){ if(TOK && !fresh) return Promise.resolve(TOK); try{ if(!fresh){ var t = sessionStorage.getItem("yqi_qa_tok"); if(t){ TOK = t; return Promise.resolve(t); } } }catch(e){}
  var u = window.firebase && firebase.auth && firebase.auth().currentUser; if(!u) return Promise.reject(new Error("Please log in to YQI first"));
  return u.getIdToken().then(function(id){ return fetch(API + "/yqi", {method: "POST", headers: {"content-type": "application/json"}, body: JSON.stringify({idToken: id})}); })
    .then(function(r){ return r.json().then(function(j){ if(!r.ok) throw new Error(j.error || "Could not open QA"); TOK = j.token; window.QAME = j.me; try{ sessionStorage.setItem("yqi_qa_tok", TOK); sessionStorage.setItem("yqi_qa_me", JSON.stringify(j.me)); }catch(e){} return TOK; }); }); }
function me(){ if(window.QAME) return window.QAME; try{ return window.QAME = JSON.parse(sessionStorage.getItem("yqi_qa_me") || "null"); }catch(e){ return null; } }
function api(path, opt, again){ opt = opt || {}; return tok().then(function(t){ return fetch(API + path, {method: opt.method || "GET", headers: {"content-type": "application/json", authorization: "Bearer " + t}, body: opt.body ? JSON.stringify(opt.body) : undefined}); })
  .then(function(r){ if(r.status === 401 && !again){ TOK = null; try{ sessionStorage.removeItem("yqi_qa_tok"); }catch(e){} return tok(true).then(function(){ return api(path, opt, 1); }); } return r.json().then(function(j){ if(!r.ok) throw new Error(j.error || "Server is busy, try again"); return j; }); }); }
function saveIns(x){ x.upd = Date.now(); return api("/rec/ins/" + encodeURIComponent(x.id), {method: "PUT", body: {data: x}}); }
function listIns(){ return api("/changes?since=0").then(function(j){ var R = j.recs || {}; return (R.ins || []).filter(function(i){ return !i.deleted; }); }); }
var rid = function(){ return Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase(); };
function today(){ var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
function steps(T){ var L = wfS0(T); return L.map(function(s){ if(s[2] === "site") return [s[0], s[1], "q", Q.site.concat(Q.undue)]; if(s[2] === "over") return [s[0], s[1], "q", Q.overview]; return s; }); }
function qKey(s, k){ return s[0] === "site" && k >= Q.site.length ? "undue" + (k - Q.site.length) : s[0] + k; }
function bad(k, a){ return k.indexOf("undue") === 0 ? a === "Y" : a === "N"; }
function qty(x){ return (x.items || []).reduce(function(a, i){ return a + (+i.avail || +i.qty || 0); }, 0); }
function judge(x){ var f = [], S = steps(x.type), A = x.data.ans || {};
  S.forEach(function(s){ if(s[2] === "q") s[3].forEach(function(q, k){ var key = qKey(s, k); if(bad(key, A[key])) f.push(s[1] + ": " + q); }); });
  var P = window.z14Plan ? z14Plan(qty(x) || 1, "II", "2.5") : null, ac = P ? P.ac : 0, cnt = function(a){ var c = {C: 0, M: 0, m: 0}; (a || []).forEach(function(d){ c[d.lvl] = (c[d.lvl] || 0) + (+d.qty || 0); }); return c; };
  ["pack", "work"].forEach(function(k){ var c = cnt(x.data.defs[k]); if(c.C > 0 || c.M > ac) f.push((k === "pack" ? "Packaging" : "Workmanship") + ": " + c.C + " critical, " + c.M + " major (accept " + ac + ")"); });
  var mo = 0; Object.keys(x.data.meas || {}).forEach(function(id){ (x.data.meas[id] || []).forEach(function(r){ (r.a || []).forEach(function(v){ if(v !== "" && v != null && Math.abs(+v - r.s) > r.t) mo++; }); }); }); if(mo) f.push("Measurements: " + mo + " out of tolerance");
  if(x.type === "LVI"){ var v = x.data.lv || {}; if((v.plc !== "" && v.plc != null && v.cnt !== "" && v.cnt != null && +v.plc !== +v.cnt) || +v.dmg > 0) f.push("Loading: carton count or damaged cartons"); }
  return {fails: f, res: MEETING.indexOf(x.type) >= 0 ? (f.length ? "Open points" : "Done") : (f.length ? "Fail" : "Pass")}; }
var CSS = ".qxW{max-width:860px;margin:0 auto;--g:#3d9a1f;--bg:#fff;--bd:#dfe7d6;--tx:#1c2a17;--mu:#6b7a60;--sf:#f4f8f0;font-family:Manrope,system-ui,sans-serif;color:var(--tx)}#yqSh.dk .qxW{--bg:#152214;--bd:#283a24;--tx:#eef5e8;--mu:#9db092;--sf:#1c2c1a}" +
  ".qxH{display:flex;justify-content:space-between;gap:10px;align-items:flex-end;flex-wrap:wrap;margin:2px 2px 10px}.qxH h2{margin:0;font:800 22px Manrope,system-ui,sans-serif;letter-spacing:-.3px}.qxH p{margin:3px 0 0;color:var(--mu);font-size:13px}" +
  ".qxBar{display:flex;gap:4px;margin:6px 0 12px;overflow-x:auto}.qxBar i{flex:1;min-width:18px;height:6px;border-radius:4px;background:var(--bd)}.qxBar i.d{background:var(--g)}.qxBar i.o{background:#8fd16a}" +
  ".qxC{background:var(--bg);border:1px solid var(--bd);border-radius:14px;padding:12px 14px;margin-bottom:10px}.qxC h3{margin:0 0 4px;font:800 15px Manrope,system-ui,sans-serif}.qxQ{font-size:14px;line-height:1.4;margin-bottom:8px}" +
  ".qxYN{display:flex;gap:6px}.qxYN button{flex:1;border:1px solid var(--bd);background:var(--sf);color:var(--tx);border-radius:10px;padding:9px 6px;font:800 13px Manrope,system-ui,sans-serif;cursor:pointer}.qxYN button.on.Y{background:#3fae1c;border-color:#3fae1c;color:#fff}.qxYN button.on.N{background:#e5484d;border-color:#e5484d;color:#fff}.qxYN button.on.NA{background:#8a978a;border-color:#8a978a;color:#fff}" +
  ".qxW input,.qxW select,.qxW textarea{width:100%;box-sizing:border-box;border:1px solid var(--bd);background:var(--bg);color:var(--tx);border-radius:10px;padding:9px 10px;font:600 14px Manrope,system-ui,sans-serif;margin-top:6px}.qxW label{display:block;font-size:12px;color:var(--mu);font-weight:700;margin-top:8px}" +
  ".qxG2{display:grid;grid-template-columns:1fr 1fr;gap:0 10px}@media(max-width:560px){.qxG2{grid-template-columns:1fr}}" +
  ".qxAct{display:flex;gap:8px;justify-content:space-between;margin:14px 0 30px}.qxAct button{border:1px solid var(--bd);background:var(--bg);color:var(--tx);border-radius:12px;padding:11px 16px;font:800 14px Manrope,system-ui,sans-serif;cursor:pointer}.qxAct button.p{background:var(--g);border-color:var(--g);color:#fff;flex:1}" +
  ".qxRow{display:flex;gap:6px;align-items:center;margin-top:6px}.qxRow>*{margin-top:0!important}.qxX{border:0;background:none;color:#e5484d;font-size:18px;cursor:pointer}.qxAdd{border:1px dashed var(--g);background:none;color:var(--g);border-radius:10px;padding:8px 12px;font:800 13px Manrope,system-ui,sans-serif;cursor:pointer;margin-top:8px}" +
  ".qxRes{font:800 26px Manrope,system-ui,sans-serif}.qxRes.Pass,.qxRes.Done{color:#3fae1c}.qxRes.Fail,.qxRes.Open{color:#e5484d}.qxF{color:#e5484d;font-size:13px;margin:3px 0}.qxM{font-size:12px;color:var(--mu)}" +
  ".qxT{width:100%;border-collapse:collapse;font-size:13px}.qxT td,.qxT th{border-bottom:1px solid var(--bd);padding:5px 4px;text-align:left}.qxT input{margin:0;padding:6px;font-size:13px}" +
  ".qxL{display:flex;justify-content:space-between;gap:8px;align-items:center;padding:9px 0;border-bottom:1px solid var(--bd);cursor:pointer}.qxL:last-child{border-bottom:0}.qxL b{font-size:14px}.qxPill{font:800 11px Manrope,system-ui,sans-serif;border-radius:20px;padding:3px 9px;color:#fff;white-space:nowrap}";
function css(){ if(document.getElementById("qxCss")) return; var s = document.createElement("style"); s.id = "qxCss"; s.textContent = CSS; document.head.appendChild(s); }
function body(o){ return o.querySelector("#yqRpB"); }
function msg(o, h){ var B = body(o); if(B) B.innerHTML = '<div class="qxW"><div class="qxC">' + h + '</div><div class="qxAct"><button id="qxBk">‹ Back</button></div></div>'; var b = document.getElementById("qxBk"); if(b) b.onclick = function(){ qiList(o); }; }

// start: who / what / which order
function start(o, T, pre){ css(); try{ sheetStep(o, function(){ qiPick(o); }); }catch(e){} var B = body(o); if(!B) return; pre = pre || {};
  B.innerHTML = '<div class="qxW"><div class="qxC"><div class="qxM">Opening ' + esc2(TYPES[T].n) + '…</div></div></div>';
  tok().then(function(){ var m = me() || {};
    B.innerHTML = '<div class="qxW"><div class="qxH"><div><h2>' + esc2(TYPES[T].n) + '</h2><p>' + esc2(TYPES[T].wf) + ' · ' + steps(T).length + ' steps</p></div></div>' +
      '<div class="qxC"><h3>Order</h3><div class="qxG2"><label>PO / YTM no.<input data-f="po" value="' + esc2(pre.ytm || pre.po || "") + '"></label><label>Customer<input data-f="client" value="' + esc2(pre.customer || pre.cust || "") + '"></label>' +
      '<label>Style / article<input data-f="style" value="' + esc2(pre.style || "") + '"></label><label>Unit / factory<input data-f="fac" value="' + esc2(pre.unit || pre.fac || "") + '"></label>' +
      '<label>Order / offered qty (pcs)<input data-f="qty" inputmode="numeric" value="' + esc2(pre.qty || "") + '"></label><label>Date<input data-f="date" type="date" value="' + today() + '"></label></div>' +
      '<div class="qxM" style="margin-top:8px">Inspector: <b>' + esc2(m.name || "") + '</b></div></div>' +
      '<div class="qxAct"><button id="qxBk">‹ Back</button><button class="p" id="qxGo">Start ' + esc2(T === "PPM" ? "meeting" : "inspection") + ' →</button></div></div>';
    document.getElementById("qxBk").onclick = function(){ qiPick(o); };
    document.getElementById("qxGo").onclick = function(){ var v = {}; B.querySelectorAll("[data-f]").forEach(function(e){ v[e.dataset.f] = e.value.trim(); });
      if(!v.po){ B.querySelector('[data-f="po"]').focus(); return; }
      var x = {id: "INS-" + String(new Date().getFullYear()).slice(2) + "-" + rid(), type: T, po: v.po, client: v.client, fac: v.fac, style: v.style, cat: "", wf: TYPES[T].wf, items: [{id: v.style || v.po, qty: +v.qty || 0, avail: +v.qty || 0}], date: v.date,
        status: "In progress", inspector: m.name, src: "yqi", data: {ans: {}, defs: {pack: [], work: []}, meas: {}, scans: [], photos: {}, pics: {}, notes: {}, sign: {}, remarks: "", lv: {}, t: {start: Date.now()}}, log: [["Started in YQI by " + m.name, today()]], created: Date.now()};
      this.disabled = true; this.textContent = "Saving…"; var btn = this;
      saveIns(x).then(function(){ run(o, x, 0); }).catch(function(e){ btn.disabled = false; btn.textContent = "Try again"; alert(e.message); }); };
  }).catch(function(e){ msg(o, '<h3>QA could not open</h3><div class="qxQ">' + esc2(e.message) + '</div>'); }); }

// one step at a time, YQI style
function run(o, x, n){ css(); var S = steps(x.type), s = S[n], B = body(o); if(!B || !s) return; try{ sheetStep(o, function(){ qiPick(o); }); }catch(e){} var D = x.data, h = "";
  if(s[2] === "q") s[3].forEach(function(q, k){ var key = qKey(s, k), a = D.ans[key] || ""; h += '<div class="qxC"><div class="qxQ"><b>' + (k + 1) + '.</b> ' + esc2(q) + '</div><div class="qxYN">' + [["Y", "Yes"], ["N", "No"], ["NA", "N/A"]].map(function(b){ return '<button data-a="' + key + '" data-v="' + b[0] + '" class="' + b[0] + (a === b[0] ? " on" : "") + '">' + b[1] + '</button>'; }).join("") + '</div>' +
    '<textarea data-n="' + key + '" rows="2" placeholder="' + (bad(key, a) ? "What is wrong? (required)" : "Remarks (optional)") + '">' + esc2(D.notes[key] || "") + '</textarea></div>'; });
  else if(s[2] === "sign") h += '<div class="qxC"><h3>Present and signing</h3><div class="qxM">Each person writes their own name to sign.</div>' + signL(x.type).map(function(r){ var v = D.sign[r[0]] || {}; return '<label>' + esc2(r[1]) + '<input data-sg="' + r[0] + '" value="' + esc2(v.name || (r[0] === "insp" ? x.inspector : "")) + '" placeholder="Full name"></label>'; }).join("") + '</div>';
  else if(s[2] === "def"){ var L = D.defs[s[0]] = D.defs[s[0]] || [], cats = window.QI_DEF ? Object.keys(QI_DEF) : [], opts = cats.map(function(c){ return '<optgroup label="' + esc2(c) + '">' + QI_DEF[c].map(function(d){ return '<option>' + esc2(d) + '</option>'; }).join("") + '</optgroup>'; }).join("");
    var P = window.z14Plan ? z14Plan(qty(x) || 1, "II", "2.5") : null;
    h += '<div class="qxC"><h3>' + esc2(s[1]) + ' defects</h3><div class="qxM">' + (P ? "Sample " + P.n + " pcs · accept " + P.ac + " major, 0 critical" : "") + '</div><div id="qxDL">' + L.map(function(d, i){ return '<div class="qxRow"><select data-dn="' + i + '"><option>' + esc2(d.name) + '</option>' + opts + '</select><select data-dl="' + i + '" style="max-width:110px">' + [["C", "Critical"], ["M", "Major"], ["m", "Minor"]].map(function(l){ return '<option value="' + l[0] + '"' + (d.lvl === l[0] ? " selected" : "") + '>' + l[1] + '</option>'; }).join("") + '</select><input data-dq="' + i + '" inputmode="numeric" style="max-width:70px" value="' + esc2(d.qty) + '"><button class="qxX" data-dx="' + i + '">×</button></div>'; }).join("") + '</div><button class="qxAdd" id="qxDA">+ Add defect</button></div>'; }
  else if(s[2] === "meas"){ var M = D.meas.all = D.meas.all || STD_POM.map(function(p){ return {n: p[0], s: p[1], t: p[2], a: ["", "", ""]}; });
    h += '<div class="qxC"><h3>' + esc2(s[1]) + '</h3><div class="qxM">Write the actual size of 3 pieces. Out of tolerance shows red.</div><table class="qxT"><tr><th>Point</th><th>Spec</th><th>±</th><th>1</th><th>2</th><th>3</th></tr>' + M.map(function(r, i){ return '<tr><td><input data-mn="' + i + '" value="' + esc2(r.n) + '"></td><td><input data-ms="' + i + '" inputmode="decimal" value="' + esc2(r.s) + '" style="width:60px"></td><td><input data-mt="' + i + '" inputmode="decimal" value="' + esc2(r.t) + '" style="width:50px"></td>' + r.a.map(function(v, j){ var out = v !== "" && Math.abs(+v - r.s) > r.t; return '<td><input data-ma="' + i + ':' + j + '" inputmode="decimal" value="' + esc2(v) + '" style="width:60px' + (out ? ';color:#e5484d;border-color:#e5484d' : '') + '"></td>'; }).join("") + '</tr>'; }).join("") + '</table><button class="qxAdd" id="qxMA">+ Add point</button></div>'; }
  else if(s[2] === "select"){ var P2 = window.z14Plan ? z14Plan(qty(x) || 1, "II", "2.5") : null; h += '<div class="qxC"><h3>Sample selection</h3><div class="qxQ">Lot: <b>' + qty(x).toLocaleString() + ' pcs</b>' + (P2 ? ' · Level II, AQL 2.5 → check <b>' + P2.n + ' pcs</b>, accept <b>' + P2.ac + '</b> major' : '') + '</div><label>Cartons in the lot<input data-sel="ctn" inputmode="numeric" value="' + esc2((D.sel || {}).ctn || "") + '"></label><label>Carton numbers opened<input data-sel="nos" value="' + esc2((D.sel || {}).nos || "") + '"></label></div>'; }
  else if(s[2] === "scan") h += '<div class="qxC"><h3>Barcode scan</h3><div class="qxM">Scan or type each barcode (UPC / EAN / carton).</div><div id="qxSL">' + D.scans.map(function(c, i){ return '<div class="qxRow"><input data-sc="' + i + '" value="' + esc2(c.code || c) + '"><button class="qxX" data-sx="' + i + '">×</button></div>'; }).join("") + '</div><button class="qxAdd" id="qxSA">+ Add barcode</button></div>';
  else if(s[2] === "lvd") h += '<div class="qxC"><h3>Container & seal data</h3><div class="qxG2">' + LVF.map(function(f){ return '<label>' + esc2(f[1]) + (f[3] ? " *" : "") + (f[2] === "sel" ? '<select data-lv="' + f[0] + '">' + ["", "20 ft", "40 ft", "40 ft HC", "45 ft"].map(function(z){ return '<option' + (D.lv[f[0]] === z ? " selected" : "") + '>' + z + '</option>'; }).join("") + '</select>' : '<input data-lv="' + f[0] + '" type="' + (f[2] === "num" ? "number" : f[2] === "time" ? "time" : "text") + '" value="' + esc2(D.lv[f[0]] || "") + '">') + '</label>'; }).join("") + '</div></div>';
  else if(s[2] === "review"){ var J = judge(x); h += '<div class="qxC"><div class="qxM">Result</div><div class="qxRes ' + J.res.split(" ")[0] + '">' + esc2(J.res) + '</div>' + (J.fails.length ? J.fails.map(function(f){ return '<div class="qxF">• ' + esc2(f) + '</div>'; }).join("") : '<div class="qxM">Nothing failed.</div>') + '</div>' +
    '<div class="qxC"><h3>Overall remarks</h3><textarea data-rm rows="3">' + esc2(D.remarks || "") + '</textarea></div>'; }
  B.innerHTML = '<div class="qxW"><div class="qxH"><div><h2>' + esc2(s[1]) + '</h2><p>' + esc2(TYPES[x.type].n) + ' · ' + esc2(x.po) + (x.client ? ' · ' + esc2(x.client) : '') + ' · step ' + (n + 1) + ' of ' + S.length + '</p></div></div>' +
    '<div class="qxBar">' + S.map(function(z, i){ return '<i class="' + (i < n ? "d" : i === n ? "o" : "") + '" title="' + esc2(z[1]) + '"></i>'; }).join("") + '</div>' + h +
    '<div class="qxAct"><button id="qxBk">‹ ' + (n ? "Back" : "Save & close") + '</button><button class="p" id="qxNx">' + (s[2] === "review" ? "Submit" : "Next →") + '</button></div></div>';
  var keep = function(){ B.querySelectorAll("[data-n]").forEach(function(e){ D.notes[e.dataset.n] = e.value; }); B.querySelectorAll("[data-sg]").forEach(function(e){ D.sign[e.dataset.sg] = {name: e.value.trim(), at: e.value.trim() ? Date.now() : 0}; });
    B.querySelectorAll("[data-dn]").forEach(function(e){ var d = D.defs[s[0]][+e.dataset.dn]; d.name = e.value; d.lvl = B.querySelector('[data-dl="' + e.dataset.dn + '"]').value; d.qty = +B.querySelector('[data-dq="' + e.dataset.dn + '"]').value || 0; d.code = d.name; d.item = "all"; });
    B.querySelectorAll("[data-mn]").forEach(function(e){ var i = +e.dataset.mn, r = D.meas.all[i]; r.n = e.value; r.s = +B.querySelector('[data-ms="' + i + '"]').value || 0; r.t = +B.querySelector('[data-mt="' + i + '"]').value || 0; });
    B.querySelectorAll("[data-ma]").forEach(function(e){ var p = e.dataset.ma.split(":"); D.meas.all[+p[0]].a[+p[1]] = e.value; });
    B.querySelectorAll("[data-sel]").forEach(function(e){ D.sel = D.sel || {}; D.sel[e.dataset.sel] = e.value; });
    B.querySelectorAll("[data-sc]").forEach(function(e){ D.scans[+e.dataset.sc] = {code: e.value.trim(), at: Date.now()}; });
    B.querySelectorAll("[data-lv]").forEach(function(e){ D.lv[e.dataset.lv] = e.value; }); var rm = B.querySelector("[data-rm]"); if(rm) D.remarks = rm.value; };
  B.querySelectorAll("[data-a]").forEach(function(b){ b.onclick = function(){ keep(); D.ans[b.dataset.a] = b.dataset.v; run(o, x, n); }; });
  var on = function(id, f){ var e = document.getElementById(id); if(e) e.onclick = function(){ keep(); f(); run(o, x, n); }; };
  on("qxDA", function(){ D.defs[s[0]].push({name: "", lvl: "M", qty: 1, uid: "d" + rid()}); }); on("qxMA", function(){ D.meas.all.push({n: "", s: 0, t: 0, a: ["", "", ""]}); }); on("qxSA", function(){ D.scans.push({code: ""}); });
  B.querySelectorAll("[data-dx]").forEach(function(b){ b.onclick = function(){ keep(); D.defs[s[0]].splice(+b.dataset.dx, 1); run(o, x, n); }; });
  B.querySelectorAll("[data-sx]").forEach(function(b){ b.onclick = function(){ keep(); D.scans.splice(+b.dataset.sx, 1); run(o, x, n); }; });
  B.querySelectorAll("[data-ma]").forEach(function(e){ e.onchange = function(){ keep(); run(o, x, n); }; });
  document.getElementById("qxBk").onclick = function(){ keep(); saveIns(x).catch(function(){}); if(n) run(o, x, n - 1); else qiPick(o); };
  document.getElementById("qxNx").onclick = function(){ keep(); var btn = this;
    if(s[2] === "q"){ var miss = s[3].map(function(q, k){ return qKey(s, k); }).filter(function(k){ return !D.ans[k]; }); if(miss.length){ alert("Answer all " + s[3].length + " points (" + miss.length + " left)."); return; }
      var nd = s[3].map(function(q, k){ return qKey(s, k); }).filter(function(k){ return bad(k, D.ans[k]) && !(D.notes[k] || "").trim(); }); if(nd.length){ alert("Write what is wrong for every point answered " + (nd[0].indexOf("undue") === 0 ? "Yes" : "No") + "."); return; } }
    if(s[2] === "sign" && !(D.sign.insp && D.sign.insp.name)){ alert("The " + signL(x.type)[0][1] + " must sign."); return; }
    if(s[2] === "lvd"){ var lm = LVF.filter(function(f){ return f[3] && !String(D.lv[f[0]] || "").trim(); }); if(lm.length){ alert(lm[0][1] + " is needed."); return; } }
    btn.disabled = true; btn.textContent = "Saving…";
    if(s[2] === "review"){ var J = judge(x); x.status = "Completed"; x.result = J.res === "Done" ? "Pass" : J.res === "Open points" ? "Fail" : J.res; x.done = Date.now(); D.t.end = Date.now(); x.log.push(["Submitted in YQI by " + x.inspector + " · " + J.res, today()]); }
    saveIns(x).then(function(){ if(s[2] === "review") done(o, x); else run(o, x, n + 1); }).catch(function(e){ if(s[2] === "review"){ x.status = "In progress"; delete x.result; } btn.disabled = false; btn.textContent = "Try again"; alert(e.message); }); }; }

function done(o, x){ var J = judge(x), B = body(o); B.innerHTML = '<div class="qxW"><div class="qxC" style="text-align:center;padding:24px"><div class="qxM">' + esc2(TYPES[x.type].n) + ' · ' + esc2(x.po) + '</div><div class="qxRes ' + J.res.split(" ")[0] + '" style="margin:8px 0">' + esc2(J.res) + '</div><div class="qxM">Saved. Report no. ' + esc2(x.id) + '</div></div><div class="qxAct"><button id="qxBk">‹ Inspections</button><button class="p" id="qxNw">Start another</button></div></div>';
  document.getElementById("qxBk").onclick = function(){ qiList(o); }; document.getElementById("qxNw").onclick = function(){ qiPick(o); }; }

// recent QA work, on top of "Start an inspection"
function recent(o){ var B = body(o); if(!B) return; var W = B.querySelector(".qpW"); var box = document.createElement("div"); box.className = "qxW"; box.innerHTML = '<div class="qxC" style="margin:0 0 12px"><h3>My QA forms</h3><div class="qxM">Loading…</div></div>'; B.insertBefore(box, W && W.parentNode === B ? W : B.firstChild); css();
  listIns().then(function(L){ var c = box.querySelector(".qxC"); L.sort(function(a, b){ return (b.upd || b.created || 0) - (a.upd || a.created || 0); });
    if(!L.length){ c.innerHTML = '<h3>My QA forms</h3><div class="qxM">None yet. Pick a QA form below (PP meeting, FRI, TPR, load verification…) and it saves here.</div>'; return; }
    c.innerHTML = '<h3>My QA forms</h3>' + L.slice(0, 8).map(function(i, j){ var col = i.status === "Completed" ? (i.result === "Pass" ? "#3fae1c" : "#e5484d") : "#d98a0b"; return '<div class="qxL" data-qi="' + j + '"><div><b>' + esc2((TYPES[i.type] || {n: i.type}).n) + '</b><div class="qxM">' + esc2(i.po || "") + (i.client ? " · " + esc2(i.client) : "") + " · " + esc2(i.date || "") + '</div></div><span class="qxPill" style="background:' + col + '">' + esc2(i.status === "Completed" ? (i.result || "Done") : "Continue") + '</span></div>'; }).join("");
    c.querySelectorAll("[data-qi]").forEach(function(e){ e.onclick = function(){ var i = L[+e.dataset.qi]; if(!i.data) return; ["ans", "notes", "sign", "lv", "meas", "t"].forEach(function(k){ i.data[k] = i.data[k] || {}; }); i.data.defs = i.data.defs || {pack: [], work: []}; i.data.scans = i.data.scans || []; i.log = i.log || [];
      if(i.status === "Completed") done(o, i); else run(o, i, 0); }; }); })
    .catch(function(e){ box.querySelector(".qxC").innerHTML = '<h3>My QA forms</h3><div class="qxM">' + esc2(e.message) + '</div>'; }); }

// New inspection: the QA forms take the place of YQI's older forms of the same kind; new kinds are added
try{ QI_TYPES.push(["tpr", "Internal TPR", "qa"], ["ptm", "Product transition meeting", "qa"], ["fcap", "Failures CAP", "qa"], ["bc", "Barcode check", "qa"]);
  Object.assign(QP_T, {ppm2: ["pre", "PP meeting", "Marketing, PE, IE, production · e-sign", "ppl"], se: ["pre", "Sample evaluation", "Documents and evaluation · e-sign", "eye"], out1: ["pre", "1st bulk output · trial run", "Trial run checks and dimensions", "star"],
    ptm: ["pre", "Product transition", "Transition stages · e-sign", "swap"], chg: ["qc", "Assembly changeover", "Old / new article, line setup, first piece", "redo"],
    pfri: ["qa", "Partial FRI", "Check-in to measurements, AQL", "list"], fri: ["qa", "FRI · final random", "Check-in to measurements, AQL", "shld"], reins: ["qa", "Re-final (RFRI)", "After a failed final", "redo"],
    tpr: ["qa", "Internal TPR", "Product readiness before the buyer", "srch"], fcap: ["qa", "Failures CAP", "Complaint, root cause, actions", "flag"], bc: ["mat", "Accessories · barcode inspection", "Scan UPC / EAN / carton labels, as in the QA app", "tag"],
    ldv: ["sh", "Load verification", "Container, seal, cartons, photos", "ctn"]});
  QP_G.forEach(function(g){ if(g[0] === "qa") g[3] = "QA forms: PFRI, FRI, RFRI, TPR and failures CAP"; if(g[0] === "mat") g[3] = "Fabric, trims and accessories barcode inspection"; if(g[0] === "pre") g[3] = "PP meeting, samples, trial run, transition"; });
}catch(e){}
var pick0 = qiPick; qiPick = function(o){ var r = pick0(o); try{ var rb = o.querySelector('[data-qt="reins"]'); if(rb){ rb.onclick = function(){ start(o, "RFRI", {}); }; var sb = rb.querySelector(".qpSB"); if(sb) sb.textContent = "After a failed final"; } recent(o); }catch(e){} return r; };
var form0 = qiForm; qiForm = function(o, x){ if(x && QA_YQI[x.type] && !x._id && !x.no && !x.reOfId){ return start(o, QA_YQI[x.type], x); } return form0.apply(this, arguments); };
window.YQQA = {start: start, list: listIns, map: QA_YQI};

})();
