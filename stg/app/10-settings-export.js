//@yqi-piece 0001
// ---------- Data & export: every list in the app, one place, Excel or CSV ----------
var XLSXURL = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js", XLSXP = null;
function needXlsx(){ if(window.XLSX) return Promise.resolve(window.XLSX); if(!XLSXP) XLSXP = loadJs(XLSXURL).then(function(){ return window.XLSX; }, function(e){ XLSXP = null; throw e; }); return XLSXP; }
window.yqNeedXlsx = needXlsx;
// Every Excel file YQI generates carries this same branded cover sheet, so any download — on this device or shared onward — is recognizably a YQI report.
function xlBook(X, sheets, title){
  var wb = X.utils.book_new(), now = new Date(), when = dmy(ymd(now)) + " " + ("0" + now.getHours()).slice(-2) + ":" + ("0" + now.getMinutes()).slice(-2);
  var cover = [["YQI — Yunus Quality Intelligence"], ["Quality Assurance Management System"], [], ["Report", title || "Export"], ["Generated", when], ["Developed by", "Hamza Khan"], [], ["Sheet", "Rows"]]
    .concat(sheets.map(function(sh){ return [sh[0], (sh[1] || []).length]; }));
  var cw = X.utils.aoa_to_sheet(cover);
  cw["!cols"] = [{wch: 30}, {wch: 36}];
  cw["!merges"] = [{s: {r: 0, c: 0}, e: {r: 0, c: 1}}, {s: {r: 1, c: 0}, e: {r: 1, c: 1}}];
  X.utils.book_append_sheet(wb, cw, "YQI");
  sheets.forEach(function(sh){ X.utils.book_append_sheet(wb, X.utils.json_to_sheet(sh[1].length ? sh[1] : [{Note: "No rows"}]), sh[0].slice(0, 31)); });
  return wb;
}
var EXJSURL = "https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js", EXJP = null, YQLOGO64 = null;
function needExcelJs(){ if(window.ExcelJS) return Promise.resolve(window.ExcelJS); if(!EXJP) EXJP = loadJs(EXJSURL).then(function(){ return window.ExcelJS; }, function(e){ EXJP = null; throw e; }); return EXJP; }
function yqLogo64(){ if(YQLOGO64 !== null) return Promise.resolve(YQLOGO64); return fetch("icon-192.png").then(function(r){ if(!r.ok) throw 0; return r.blob(); }).then(function(b){ return new Promise(function(res){ var f = new FileReader(); f.onload = function(){ res(String(f.result)); }; f.onerror = function(){ res(""); }; f.readAsDataURL(b); }); }).then(function(d){ YQLOGO64 = d || ""; return YQLOGO64; }, function(){ YQLOGO64 = ""; return ""; }); }
// Branded YQI Excel: logo header, summary line, green headers, wrapped text, coloured results, frozen header, filter, footer.
function dxThumb(id){ if(!window.YQCHAT || !YQCHAT.fileUrl) return Promise.resolve(null); return YQCHAT.fileUrl(id).then(function(u){ return fetch(u).then(function(r){ return r.blob(); }); }).then(function(b){ if(!b || !/^image\//.test(b.type)) return null; return new Promise(function(res){ var im = new Image(), u = URL.createObjectURL(b); im.onload = function(){ var m = 220, sc = Math.min(1, m / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.width * sc)); c.height = Math.max(1, Math.round(im.height * sc)); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL("image/jpeg", 0.8)); }; im.onerror = function(){ URL.revokeObjectURL(u); res(null); }; im.src = u; }); }).catch(function(){ return null; }); }
function yqStyledXlsx(sheets, title){ var ids = []; sheets.forEach(function(sh){ (sh[1] || []).forEach(function(r){ Object.keys(r || {}).forEach(function(k){ var v = r[k]; if(v && v.__img) v.__img.slice(0, 3).forEach(function(id){ if(ids.indexOf(id) < 0 && ids.length < 400) ids.push(id); }); }); }); });
  var TH = {}, thP = ids.reduce(function(p, id, i){ return i % 6 === 0 ? p.then(function(){ return Promise.all(ids.slice(i, i + 6).map(function(x){ return dxThumb(x).then(function(d){ TH[x] = d; }); })); }) : p; }, Promise.resolve());
  return Promise.all([needExcelJs(), yqLogo64(), thP]).then(function(a){ var EX = a[0], logo = a[1], wb = new EX.Workbook(), now = new Date(), IMG = {};
  wb.creator = "YQI · Hamza Khan"; wb.created = now;
  var when = dmy(ymd(now)) + " " + ("0" + now.getHours()).slice(-2) + ":" + ("0" + now.getMinutes()).slice(-2), who = ""; try{ who = EMAIL || ""; }catch(e){}
  var lid = logo ? wb.addImage({base64: logo, extension: "png"}) : null, used = {};
  var G = "FF0E240E", G2 = "FF3B6D11", LG = "FFEAF3DE", ZB = "FFF7FBF2", TX = "FF173404", LIME = "FFB6F36A", RD = "FFA32D2D", RDB = "FFFCEBEB", OK = "FF27500A", AM = "FF854F0B", AMB = "FFFAEEDA";
  var fill = function(c){ return {type: "pattern", pattern: "solid", fgColor: {argb: c}}; };
  var cls = function(v){ v = String(v == null ? "" : v); if(!v) return ""; if(/re[\s\-_.]*insp|re-?pass/i.test(v) && !/fail|reject/i.test(v)) return "re"; if(/fail|reject|overdue|abort|await|late/i.test(v)) return "bad"; if(/pass|clean|closed|done|^ok$|approved/i.test(v)) return "ok"; return ""; };
  var sname = function(n){ var b = String(n || "Sheet").replace(/[\\\/\?\*\[\]:]/g, " ").slice(0, 28) || "Sheet", x = b, i = 2; while(used[x.toLowerCase()]) x = b.slice(0, 25) + " " + (i++); used[x.toLowerCase()] = 1; return x; };
  function add(name, rows, sub){ rows = rows || []; var cols = []; rows.forEach(function(r){ Object.keys(r || {}).forEach(function(k){ if(cols.indexOf(k) < 0) cols.push(k); }); });
    cols = cols.filter(function(c){ return rows.some(function(r){ return r[c] !== "" && r[c] != null; }); }); if(!cols.length){ cols = ["Note"]; rows = [{Note: "No rows"}]; }
    var nC = Math.max(cols.length, 6), ws = wb.addWorksheet(sname(name), {views: [{state: "frozen", ySplit: 5, showGridLines: false}], properties: {tabColor: {argb: G2}}, pageSetup: {orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0}});
    var rc = cols.filter(function(c){ return /^(result|status|res)$/i.test(c); })[0] || cols.filter(function(c){ return /result|status/i.test(c); })[0];
    var r1 = ws.getRow(1); r1.height = 36; var tc = lid != null ? 2 : 1; if(lid != null){ ws.mergeCells(1, 1, 2, 1); ws.getCell(1, 1).fill = fill(G); } ws.mergeCells(1, tc, 1, nC); var c1 = ws.getCell(1, tc); c1.value = "YQI  ·  " + name; c1.font = {name: "Calibri", size: 16, bold: true, color: {argb: "FFFFFFFF"}}; c1.alignment = {vertical: "middle", indent: 1}; c1.fill = fill(G);
    ws.mergeCells(2, tc, 2, nC); var c2 = ws.getCell(2, tc); c2.value = "Yunus Quality Intelligence · Yunus Textile Mills" + (sub ? "  ·  " + sub : "") + "  ·  Downloaded " + when + (who ? " by " + who : ""); c2.font = {size: 10, color: {argb: LIME}}; c2.alignment = {vertical: "middle", indent: 1}; c2.fill = fill(G); ws.getRow(2).height = 18;
    if(lid != null) ws.addImage(lid, {tl: {col: 0.12, row: 0.15}, ext: {width: 46, height: 46}, editAs: "oneCell"});
    var kp = "Rows  " + rows.length.toLocaleString("en-US"); if(rc){ var po = 0, fa = 0, re = 0; rows.forEach(function(r){ var k = cls(r[rc]); if(k === "ok") po++; else if(k === "bad") fa++; else if(k === "re") re++; }); var dn = po + fa + re; kp += "     ·     Passed  " + po.toLocaleString("en-US") + (re ? "     ·     Re-inspection  " + re : "") + "     ·     Failed  " + fa.toLocaleString("en-US") + (dn ? "     ·     Pass  " + (Math.round(po / dn * 1000) / 10) + "%" : ""); }
    ws.mergeCells(3, 1, 3, nC); var c3 = ws.getCell(3, 1); c3.value = kp; c3.font = {size: 12, bold: true, color: {argb: TX}}; c3.fill = fill(LG); c3.alignment = {vertical: "middle", indent: 1}; ws.getRow(3).height = 24; c3.border = {bottom: {style: "medium", color: {argb: G2}}};
    ws.getRow(4).height = 6;
    var hr = ws.getRow(5); hr.height = 30; cols.forEach(function(c, i){ var h = hr.getCell(i + 1); h.value = c; h.font = {bold: true, color: {argb: "FFFFFFFF"}, size: 11}; h.fill = fill(G2); h.alignment = {vertical: "middle", wrapText: true}; h.border = {right: {style: "thin", color: {argb: "FF639922"}}}; });
    var W = cols.map(function(c){ return Math.max(8, Math.min(18, String(c).length + 2)); });
    rows.forEach(function(r, ri){ var row = ws.getRow(6 + ri), z = ri % 2 === 1; cols.forEach(function(c, i){ var v = r[c], cell = row.getCell(i + 1);
        if(v && v.__img){ var got = 0; v.__img.slice(0, 3).forEach(function(id, j){ var d = TH[id]; if(!d) return; if(IMG[id] == null) IMG[id] = wb.addImage({base64: d, extension: "jpeg"}); ws.addImage(IMG[id], {tl: {col: i + 0.05 + got * 0.33, row: 5 + ri + 0.08}, ext: {width: 64, height: 64}, editAs: "oneCell"}); got++; }); if(got){ row.height = Math.max(row.height || 0, 54); if(W[i] < 30) W[i] = 30; v = v.__img.length > 3 ? "+" + (v.__img.length - 3) + " more" : ""; } else v = v.__n.join(", "); }
        if(v != null && v !== "") cell.value = v; var L = String(v == null ? "" : v).length; if(L + 2 > W[i]) W[i] = Math.min(55, L + 2);
        cell.alignment = {vertical: "top", wrapText: true}; cell.font = {size: 10.5, color: {argb: TX}}; cell.border = {bottom: {style: "thin", color: {argb: LG}}}; if(z) cell.fill = fill(ZB);
        if(c === rc || /result|status/i.test(c)){ var k = cls(v); if(k === "bad"){ cell.fill = fill(RDB); cell.font = {size: 10.5, bold: true, color: {argb: RD}}; } else if(k === "ok"){ cell.fill = fill(LG); cell.font = {size: 10.5, bold: true, color: {argb: OK}}; } else if(k === "re"){ cell.fill = fill(AMB); cell.font = {size: 10.5, bold: true, color: {argb: AM}}; } } }); });
    if(lid != null) W[0] = Math.max(W[0], 10); W.forEach(function(w, i){ ws.getColumn(i + 1).width = w; }); for(var e = cols.length; e < nC; e++) ws.getColumn(e + 1).width = 12;
    ws.autoFilter = {from: {row: 5, column: 1}, to: {row: 5, column: cols.length}};
    var fr = 6 + rows.length + 1; ws.mergeCells(fr, 1, fr, nC); var cf = ws.getCell(fr, 1); cf.value = "YQI · Yunus Quality Intelligence · Developed by Hamza Khan"; cf.font = {italic: true, size: 9, color: {argb: G2}}; cf.fill = fill(ZB);
    return rc; }
  if(sheets.length > 1) add("Contents", sheets.map(function(sh){ return {Sheet: sh[0], Rows: (sh[1] || []).length}; }), title || "");
  sheets.forEach(function(sh){ var rc = add(sh[0], sh[1], title && sheets.length === 1 ? "" : "");
    if(sheets.length === 1 && rc){ var F = (sh[1] || []).filter(function(r){ var k = cls(r[rc]); return k === "bad" || k === "re"; }); if(F.length) add(sh[0] + " · Fails", F, "Only failed / re-inspected rows"); } });
  return wb.xlsx.writeBuffer().then(function(buf){ return new Blob([buf], {type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}); }); }); }
window.yqStyledXlsx = yqStyledXlsx;
// every list download in YQI: one branded Excel (same look as Data & export); plain CSV only if Excel cannot be built
function yqAoaDl(fname, rows, title){ rows = rows || []; var H = rows[0] || [], body = rows.slice(1).map(function(r){ var o = {}; H.forEach(function(h, i){ var v = r[i]; o[h] = v == null ? "" : v; }); return o; });
  var csv = function(){ var q = function(v){ v = v == null ? "" : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }; saveBlob(fname + ".csv", new Blob(["\ufeff" + rows.map(function(r){ return r.map(q).join(","); }).join("\n")], {type: "text/csv"})); };
  try{ window.yqToast && yqToast("Preparing Excel…"); }catch(e){}
  return yqStyledXlsx([[title || fname, body]], title || fname).then(function(b){ saveBlob(fname + ".xlsx", b); }).catch(function(){ csv(); }); }
window.yqAoaDl = yqAoaDl;
window.yqOlGet = function(){ return olLoad(); }; window.yqCanonC = function(n){ try{ return canonC(n); }catch(e){ return String(n || ""); } }; window.yqOlCanUp = function(){ return olCanUp(); }; window.yqOlUp = function(fn){ olUpload(fn); };
// Clean, human columns for every download: readable headings, no internal codes, JSON turned into text, times into dates, photos kept as pictures.
var DXLAB = {date: "Date", idate: "Inspection date", rdate: "Repacking date", customer: "Customer", cust: "Customer", unit: "Unit", bldg: "Building / floor", floor: "Floor", factory: "Factory", ytm: "YTM", po: "PO", article: "Article", product: "Product", productCat: "Product category", design: "Design", type: "Inspection type", dqa: "DQA", qty: "Order qty", oq: "Order qty", ofq: "Offered qty", cartons: "Cartons opened", sample: "Sample size", critical: "Critical", major: "Major", minor: "Minor", oql: "OQL %", result: "Result", res: "Result", st: "Status", status: "Status", dlist: "Defects", defects: "Defects", inspector: "Inspector", remarks: "Remarks", remark: "Remarks", note: "Notes", allowed: "Allowed defects", found: "Defects found", nInsp: "Inspections", n_insp: "Inspections", resp: "Responsible", notes: "Notes", pl: "Packing list photos", upd: "Updated on", updated: "Updated on", updBy: "Updated by", ev: "Repacking photo", all: "All cartons photo", photos: "Photos", photo: "Photo", done: "Completed on", closed: "Closed on", due: "Due date", email: "Submitted by", by: "Entered by", at: "Entered on", what: "What changed", who: "Changed by", act: "Action", col: "Section", doc: "Record", name: "Name", n: "Name", lines: "Lines"};
var DXHIDE = /^(_.*|id|gid|src|file|ts|bsl|count|uid|wid|ws|v|ver|rev|hash|key|k|pk.*|seq|idx|sig|tok|token|draft|tmp|cache|ver\d*)$/i;
var DXORD = ["date", "idate", "rdate", "customer", "cust", "unit", "factory", "bldg", "floor", "type", "dqa", "ytm", "po", "article", "product", "productCat", "design", "qty", "oq", "ofq", "cartons", "sample", "critical", "major", "minor", "oql", "result", "res", "st", "status", "dlist", "defects", "inspector", "remarks", "pl", "ev", "all", "done", "email", "by", "at"];
function dxIsFiles(v){ return Array.isArray(v) && v.length && v.every(function(f){ return f && typeof f === "object" && f.id && (f.name || f.ct || f.type); }); }
function dxWhen(t){ var d = new Date(t); if(isNaN(d)) return String(t); return dmy(ymd(d)) + " " + ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); }
function dxNice(k, v){ if(v == null || v === "") return "";
  if(dxIsFiles(v)) return {__img: v.map(function(f){ return f.id; }), __n: v.map(function(f){ return f.name || "photo"; })};
  if(typeof v === "string"){ if(/^data:image/.test(v)) return "[image]"; if(/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(v)) return dxWhen(v); return v.length > 30000 ? v.slice(0, 30000) : v; }
  if(typeof v === "number"){ if(v > 1e12 && v < 4e12) return dxWhen(v); if(/^oql$/i.test(k) && v > 0 && v < 1) return Math.round(v * 10000) / 100; return v; }
  if(typeof v === "boolean") return v ? "Yes" : "No";
  if(Array.isArray(v)){ if(!v.length) return ""; return v.map(function(x){ if(x == null) return ""; if(typeof x !== "object") return String(x); var nm = x.n || x.name || x.t || x.title || x.d || x.label || "", q = x.q != null ? x.q : x.qty != null ? x.qty : x.count; if(nm) return nm + (q != null && q !== "" ? " " + q : "") + (x.sev ? " (" + ({cr: "critical", ma: "major", mi: "minor"}[x.sev] || x.sev) + ")" : ""); return Object.keys(x).filter(function(z){ return !DXHIDE.test(z) && x[z] !== "" && x[z] != null && typeof x[z] !== "object"; }).map(function(z){ return (DXLAB[z] || z) + ": " + x[z]; }).join(", "); }).filter(Boolean).join(", "); }
  if(typeof v === "object"){ if(v.toDate) try{ return dxWhen(v.toDate()); }catch(e){} if(v.seconds) return dxWhen(v.seconds * 1000); return Object.keys(v).filter(function(z){ return !DXHIDE.test(z) && v[z] !== "" && v[z] != null; }).map(function(z){ var y = v[z]; return (DXLAB[z] || z) + ": " + (typeof y === "object" ? dxNice(z, y) : y); }).join(", "); }
  return String(v); }
function dxHead(k){ return DXLAB[k] || String(k).replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_\-]+/g, " ").replace(/^./, function(c){ return c.toUpperCase(); }); }
function dxFlat(L, cols){ L = L || []; if(cols) return L.map(function(x){ var o = {}; cols.forEach(function(c){ var v = typeof c[1] === "function" ? c[1](x) : x[c[1]]; o[c[0]] = dxNice(typeof c[1] === "string" ? c[1] : c[0], v); }); return o; });
  var keys = []; L.forEach(function(x){ Object.keys(x || {}).forEach(function(k){ if(!DXHIDE.test(k) && keys.indexOf(k) < 0) keys.push(k); }); });
  keys.sort(function(a, b){ var ia = DXORD.indexOf(a), ib = DXORD.indexOf(b); return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib); });
  if(keys.indexOf("dlist") >= 0 && keys.indexOf("defects") >= 0) keys.splice(keys.indexOf("defects"), 1);
  var hk = {}; keys.forEach(function(k){ var h = dxHead(k), n = h, i = 2; while(hk[n]) n = h + " " + (i++); hk[n] = 1; hk["@" + k] = n; });
  return L.map(function(x){ var o = {}; keys.forEach(function(k){ var v = x[k]; if(k === "dlist" && (!v || !v.length) && x.defects) v = x.defects; o[hk["@" + k]] = dxNice(k, v); }); return o; }); }
function dxCsv(rows){ if(!rows.length) return "\ufeffNote\r\nNo rows"; var k = Object.keys(rows[0]); rows.forEach(function(r){ Object.keys(r).forEach(function(c){ if(k.indexOf(c) < 0) k.push(c); }); }); var q = function(v){ if(v && v.__img) v = v.__n.join(" | "); v = v == null ? "" : String(v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }; return "﻿" + [k.map(q).join(",")].concat(rows.map(function(r){ return k.map(function(c){ return q(r[c]); }).join(","); })).join("\r\n"); }
var DXSETS = [
  {id: "ext", n: "External inspections", d: "Buyer inspections from the WhatsApp import and Excel upload (Inspection Summary)", get: function(){ return Promise.resolve(dxFlat(isRows("is_ext"))); }},
  {id: "int", n: "Internal inspections", d: "Floor / line inspections (Inspection Summary)", get: function(){ return Promise.resolve(dxFlat(isRows("is_int"))); }},
  {id: "ship", n: "Customer shipment results", d: "Every article and lot result in each customer's workspace", get: function(){ return Promise.resolve(dxFlat(HDATA, [["Customer", "cust"], ["Date", "date"], ["Shipping plan", "p"], ["Article", "n"], ["Colour", "c"], ["Size", "z"], ["Lot", "l"], ["Qty", "q"], ["Result", "s"]])); }},
  {id: "qi", n: "Inspections (app)", d: "Every inspection booked or done in the Inspections module", get: function(){ return qiLoad().then(function(L){ return dxFlat(L, [["Number", function(x){ return x.no || ""; }], ["Type", function(x){ return qiName(x.type); }], ["Status", function(x){ return x.st || "done"; }], ["Result", "res"], ["Customer", "cust"], ["YTM", "ytm"], ["PO", "po"], ["Program / design", "design"], ["Factory", "factory"], ["Line", "line"], ["Order qty", "oq"], ["Lot qty", "lot"], ["Date", function(x){ return x.date || x.plan || ""; }], ["Time", "time"], ["Inspector", function(x){ return x.insp || x.asgName || ""; }], ["Booked by", "bookedBy"], ["Assigned to", "asg"], ["Assigned by", "asgBy"], ["AQL major", "aqlMa"], ["AQL minor", "aqlMi"], ["Critical defects", function(x){ return (x.defects || []).filter(function(d){ return d.sev === "cr"; }).reduce(function(s, d){ return s + (+d.q || 0); }, 0); }], ["Major defects", function(x){ return (x.defects || []).filter(function(d){ return d.sev === "ma"; }).reduce(function(s, d){ return s + (+d.q || 0); }, 0); }], ["Minor defects", function(x){ return (x.defects || []).filter(function(d){ return d.sev === "mi"; }).reduce(function(s, d){ return s + (+d.q || 0); }, 0); }], ["Defects", function(x){ return (x.defects || []).filter(function(d){ return d.n; }).map(function(d){ return d.n + " (" + (d.sev || "") + " " + (d.q || 0) + ")"; }).join("; "); }], ["Notes", function(x){ return x.note || x.bnote || ""; }], ["Created by", "email"], ["Created", function(x){ return x.at ? new Date(x.at).toISOString().slice(0, 16).replace("T", " ") : ""; }]]); }); }},
  {id: "ol", n: "One-liner (weekly plan)", d: "Last uploaded one-liner, one row per YTM, design and size", get: function(){ return olLoad(true).then(function(M){ var R = []; Object.keys(M).forEach(function(y){ var o = M[y]; (o.lines && o.lines.length ? o.lines : [{}]).forEach(function(l){ R.push({YTM: y, Customer: o.cust, Program: o.prog, Design: l.d || "", Size: l.s || "", Set: l.set || "", Qty: l.q || "", Cut: l.cut || "", Packed: l.pk || "", Exported: l.ex || "", Unit: o.unit, "PO": (o.po || []).join(", "), "Inspection date": o.insp, "Shipping end": o.ship, "Loading date": o.load, "Packaging acc.": o.pkg, "Stitching acc.": o.sacc, "Stitching type": [o.stype, o.ssub].filter(Boolean).join(" · ")}); }); }); return R; }); }},
  {id: "capa", n: "CAPA", d: "Every CAPA with method, root cause, action, owner and status", lock: 1, get: function(){ return capaLoad().then(function(L){ return dxFlat(L, [["Number", "no"], ["Method", function(x){ return (CPM[x.method] || CPM.basic).n; }], ["Date", "date"], ["Customer", "customer"], ["YTM / PO", "ytm"], ["Source", "source"], ["Ref", "ref"], ["Problem", "issue"], ["Root cause", function(x){ return x.sRoot || cpAuto(x).r || x.root || ""; }], ["Action", function(x){ return x.sAction || cpAuto(x).a || x.action || ""; }], ["Result", function(x){ return x.sResult || cpAuto(x).z || ""; }], ["Owner", "owner"], ["Dept", "dept"], ["Due", "due"], ["Status", function(x){ return cpOver(x) ? "Overdue" : x.status || "Open"; }], ["Closed", "closed"], ["Signed", function(x){ return (x.signers || []).map(function(s, i){ return (s.role || "") + ": " + ((x.sg || {})[String(i)] ? "signed" : "-"); }).join("; "); }]]); }); }},
  {id: "rp", n: "Repacking", d: "Repacking reports after inspection", get: function(){ return rpLoad().then(function(L){ return dxFlat(L); }); }},
  {id: "ppl", n: "People & access", d: "Who has which access level and duty", own: 1, get: function(){ var m = LEVELS.m || {}, du = LEVELS.du || {}, cu = LEVELS.cu || {}, E = []; Object.keys(m).concat(Object.keys(du), Object.keys(cu)).forEach(function(e){ if(E.indexOf(e) < 0) E.push(e); }); return Promise.resolve(E.map(function(e){ return {Email: e, Level: m[e] || "", Duties: (du[e] || []).join(", "), Customer: cu[e] || "", Gold: (LEVELS.mg || []).indexOf(e) >= 0 ? "yes" : ""}; })); }},
  {id: "aud", n: "Activity", d: "Who did what, the last 1,000 lines", own: 1, get: function(){ var R = [], nx = function(a){ return acPost({get: a}).then(function(j){ R = R.concat(j.rows); var z = j.rows[j.rows.length - 1]; return j.more && R.length < 1000 ? nx({at: z.at, id: z.id}) : R.map(function(x){ return {"Date & time": dxWhen(x.at), Person: x.nm || "", Email: x.em, Action: (ACOP[x.op] || [x.op])[0], Area: x.sec, What: x.txt || "", Details: (x.more || "").split("\n").join("; "), Times: x.n, Device: x.dev || ""}; }); }); }; return nx({}); }}];
window.yqDxRows = function(id){ var x = dxSets().filter(function(y){ return y.id === id; })[0]; return x ? x.get() : Promise.resolve([]); };
function dxSets(){ return DXSETS.filter(function(s){ return (!s.own || OWNER) && (!s.lock || lockOk()); }); }
// 22 Dec 2026: Data & export in a new look (same lists, same files)
var DXGRP = [["Inspections", ["ext", "int", "ship", "qi"]], ["Orders and planning", ["ol"]], ["Quality actions", ["capa", "rp"]], ["People and activity", ["ppl", "aud"]]], DXIC = {ext: "ext", int: "int", ship: "ship", qi: "app", ol: "ol", capa: "capa", rp: "box", ppl: "ppl", aud: "act"};
function dataExport(){ if(!lockOk()) return lockMsg("Data & export"); try{ window.yqUxCss && yqUxCss(); }catch(e){} var I = window.yqUxI || function(){ return ""; };
  var o = yqSheet("Data & export", '<div class="ux" id="yqDxB"></div>', 1);
  var S = dxSets(), b = o.querySelector("#yqDxB"), cache = {}, rows = {}, tab = "all", qv = "";
  var grp = DXGRP.map(function(g){ return [g[0], S.filter(function(s){ return g[1].indexOf(s.id) >= 0; })]; }).filter(function(g){ return g[1].length; });
  var rest = S.filter(function(s){ return !DXGRP.some(function(g){ return g[1].indexOf(s.id) >= 0; }); }); if(rest.length) grp.push(["Other", rest]);
  var when = function(){ var d = new Date(); return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); }, at = when();
  b.innerHTML = '<section class="uxHero"><div class="uxHt"><div class="uxEy"><i></i>Live data</div><h2>Every YQI list, ready for Excel</h2><p>All YQI data is kept online in one database (Google Firebase). Download any list as a branded Excel or a plain CSV to make your own summary, pivot or dashboard. Download again to get the newest numbers.</p></div>' +
    '<div class="uxKs" style="flex-direction:column;align-items:stretch"><div class="uxKs"><div class="uxK"><b class="l">' + S.length + '</b><small>lists</small></div><div class="uxK"><b id="yqDxTot">…</b><small>rows in all</small></div><div class="uxK"><b>' + at + '</b><small>read at</small></div></div><button class="uxCta" id="yqDxAll" type="button">' + I("dl") + '<span>Download everything · one Excel</span></button></div></section>' +
    '<div class="uxTool"><label class="uxQ">' + I("srch") + '<input id="yqDxQ" type="search" placeholder="Find a list…" autocomplete="off" aria-label="Find a list"></label><div class="uxTabs" id="yqDxT"><button type="button" data-t="all" class="on">All</button>' + grp.map(function(g, i){ return '<button type="button" data-t="' + i + '">' + esc(g[0]) + '</button>'; }).join("") + '</div></div>' +
    '<div id="yqDxL"></div><div class="uxNote">' + I("ok") + '<span>Every Excel carries the YQI cover, green headers, filters and coloured results. A single list also gets a "Fails" sheet with only the failed and re-inspected rows.</span></div>';
  var Lw = b.querySelector("#yqDxL");
  var card = function(s){ var r = rows[s.id], rc = r == null ? '<span class="uxRows ld" data-c="' + s.id + '">…</span>' : r < 0 ? '<span class="uxRows no" data-c="' + s.id + '">Not loaded</span>' : '<span class="uxRows" data-c="' + s.id + '">' + r.toLocaleString("en-US") + ' rows</span>';
    return '<article class="uxDx" data-id="' + s.id + '"><div class="uxIc">' + I(DXIC[s.id] || "file") + '</div><div class="uxCt"><b>' + esc(s.n) + '</b><small>' + esc(s.d) + '</small></div>' + rc + '<div class="uxX"><button type="button" class="uxB" data-x="' + s.id + '">' + I("dl") + 'Excel</button><button type="button" class="uxB s" data-v="' + s.id + '">CSV</button></div></article>'; };
  var paint = function(){ var q = qv.toLowerCase(), h = grp.map(function(g, gi){ if(tab !== "all" && String(gi) !== tab) return ""; var L = g[1].filter(function(s){ return !q || (s.n + " " + s.d).toLowerCase().indexOf(q) >= 0; }); if(!L.length) return "";
      var n = L.reduce(function(t, s){ return t + (rows[s.id] > 0 ? rows[s.id] : 0); }, 0); return '<section class="uxSec"><div class="uxSecH"><b>' + esc(g[0]) + '</b><span>' + L.length + (L.length === 1 ? ' list' : ' lists') + (n ? ' · ' + n.toLocaleString("en-US") + ' rows' : '') + '</span></div><div class="uxG" style="grid-template-columns:1fr">' + L.map(card).join("") + '</div></section>'; }).join("");
    Lw.innerHTML = h || '<div class="uxEmpty">No list matches “' + esc(qv) + '”.</div>'; wire(); };
  var get = function(s){ return cache[s.id] ? Promise.resolve(cache[s.id]) : s.get().then(function(r){ cache[s.id] = r || []; return cache[s.id]; }); };
  var tot = function(){ var t = 0, all = 1; S.forEach(function(s){ if(rows[s.id] == null) all = 0; else if(rows[s.id] > 0) t += rows[s.id]; }); var e = b.querySelector("#yqDxTot"); if(e) e.textContent = (all ? "" : "") + t.toLocaleString("en-US") + (all ? "" : "+"); };
  S.forEach(function(s){ get(s).then(function(r){ rows[s.id] = r.length; }).catch(function(){ rows[s.id] = -1; }).then(function(){ var e = Lw.querySelector('[data-c="' + s.id + '"]'); if(e){ e.className = "uxRows" + (rows[s.id] < 0 ? " no" : ""); e.textContent = rows[s.id] < 0 ? "Not loaded" : rows[s.id].toLocaleString("en-US") + " rows"; } tot(); }); });
  var stamp = function(){ return ymd(new Date()); }, xl = function(sheets, name){ return yqStyledXlsx(sheets, name.replace(/\.xlsx$/i, "")).then(function(bl){ saveBlob(name, bl); }, function(e){ try{ console.warn("styled xlsx failed", e); }catch(x){} return needXlsx().then(function(X){ var wb = xlBook(X, sheets, name.replace(/\.xlsx$/i, "")); var a = X.write(wb, {type: "array", bookType: "xlsx"}); saveBlob(name, new Blob([a], {type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"})); }); }); };
  var err = function(e){ yqAsk(errTxt(e), {title: "Could not download", alert: 1}); };
  var busy = function(x, on, lbl){ x.disabled = on; if(on){ x.__h = x.innerHTML; x.innerHTML = '<span class="uxSp"></span>' + (lbl || "Preparing…"); } else if(x.__h){ x.innerHTML = x.__h; } };
  function wire(){
    Lw.querySelectorAll("[data-x]").forEach(function(x){ x.onclick = function(){ var s = S.filter(function(y){ return y.id === x.dataset.x; })[0]; busy(x, true); get(s).then(function(r){ return xl([[s.n, r]], "YQI " + s.n + " " + stamp() + ".xlsx"); }).catch(err).then(function(){ busy(x, false); }); }; });
    Lw.querySelectorAll("[data-v]").forEach(function(x){ x.onclick = function(){ var s = S.filter(function(y){ return y.id === x.dataset.v; })[0]; get(s).then(function(r){ saveBlob("YQI " + s.n + " " + stamp() + ".csv", new Blob([dxCsv(r)], {type: "text/csv"})); }).catch(err); }; }); }
  b.querySelector("#yqDxQ").oninput = function(){ qv = this.value.trim(); paint(); };
  b.querySelectorAll("#yqDxT button").forEach(function(t){ t.onclick = function(){ tab = t.dataset.t; b.querySelectorAll("#yqDxT button").forEach(function(z){ z.classList.toggle("on", z === t); }); paint(); }; });
  $("yqDxAll").onclick = function(){ var bt = this; busy(bt, true, "Preparing one Excel…"); Promise.all(S.map(function(s){ return get(s).then(function(r){ return [s.n, r]; }, function(){ return [s.n, []]; }); })).then(function(sh){ return xl(sh, "YQI all data " + stamp() + ".xlsx"); }).catch(err).then(function(){ busy(bt, false); }); };
  paint(); }

function ssSet(k, v){ try{ sessionStorage.setItem(k, v); }catch(e){} }
function slug(n){ return String(n || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "ws"; }
function loadJs(u){ return new Promise(function(res, rej){ var s = document.createElement("script"); s.src = u; s.onload = res; s.onerror = function(){ rej(new Error("Could not load " + u)); }; document.head.appendChild(s); }); }
// Firestore cannot store arrays inside arrays or undefined values: encode on write, decode on read.
function enc(v, inArr){
  if(Array.isArray(v)){ var a = v.map(function(x){ return enc(x, true); }); return inArr ? {__na: a} : a; }
  if(v && typeof v === "object" && !(v instanceof Date)){ var o = {}; Object.keys(v).forEach(function(k){ if(v[k] !== undefined && typeof v[k] !== "function") o[k] = enc(v[k], false); }); return o; }
  if(typeof v === "number" && !isFinite(v)) return null;
  return v;
}
function dec(v){
  if(Array.isArray(v)) return v.map(dec);
  if(v && typeof v === "object" && !(v instanceof Date)){ var ks = Object.keys(v); if(ks.length === 1 && ks[0] === "__na") return dec(v.__na); var o = {}; ks.forEach(function(k){ o[k] = dec(v[k]); }); return o; }
  return v;
}

//@yqi-piece 0005
// ---------- owner admin ----------
function adminScreen(selId){
  loadEditors().then(function(){ return FS.collection("ws").get(); }).then(function(q){
    var L = q.docs.map(function(d){ return {id: d.id, x: d.data()}; }), cur = L.filter(function(w){ return w.id === selId; })[0] || L[0];
    var h = '<h1>Admin</h1><div class="sub">Customers and programs. People, access and employee-card approvals are in <b>People &amp; access</b>.</div>';
    h += '<label>New customer</label><div class="row" style="flex-wrap:nowrap"><input id="yqNw" placeholder="e.g. Walmart"><button id="yqNb" style="margin-top:0">Add</button></div>';
    if(L.length){
      h += '<label>Customer</label><select id="yqSel">' + L.map(function(w){ return '<option value="' + esc(w.id) + '"' + (cur && w.id === cur.id ? " selected" : "") + '>' + esc(w.x.name || w.id) + '</option>'; }).join("") + '</select>';
      h += '<label>People & access</label><div class="row" style="margin-top:4px"><button id="yqPa">People & access · approvals</button></div><div class="sub" style="margin:4px 0 0"><b>Guest</b>: chat, calls, meetings. <b>QC</b>: orders, specs, approvals. <b>QA</b>: whole app, no changes. <b>Authorised</b>: can change data. Approve employee cards there.</div>';
      h += '<div class="row"><button class="g" id="yqAud">Activity log · who changed what</button></div>';
      h += '<label>Programs of this customer (one per line)</label><textarea id="yqPg" rows="4" placeholder="Solid&#10;Waffle&#10;Pillowcase"></textarea><button class="g" id="yqPs">Save programs</button>';
      h += '<label>Load data into this customer</label><div class="sub" style="margin:0">Use the file from <b>Export all data</b> (home page of the Claude version of YQI).</div><input id="yqIf" type="file" accept=".json,application/json"><div class="row"><button class="g" id="yqEx">Download backup of this customer</button></div>';
      h += '<div class="row"><button id="yqGo">Open ' + esc(cur.x.name || cur.id) + '</button><button class="g" id="yqO">Sign out</button></div>';
    } else h += '<div class="row"><button class="g" id="yqO">Sign out</button></div>';
    h += '<div id="yqMsg" class="msg"></div>';
    showGate(h);
    $("yqO").onclick = function(){ AUTH.signOut(); };
    $("yqNb").onclick = function(){
      var n = $("yqNw").value.trim(); if(!n){ msg("Type a customer name.", 1); return; }
      var id = slug(n); if(L.some(function(w){ return w.id === id; })){ msg("This customer already exists.", 1); return; }
      FS.collection("ws").doc(id).set({name: n, members: {}, created: Date.now(), by: EMAIL}).then(function(){ return FS.collection("ws").doc(id).collection("seed").doc("PROGS").set({v: ["General"]}); }).then(function(){ adminScreen(id); }).catch(function(e){ msg(errTxt(e), 1); });
    };
    if(!cur) return;
    var wref = FS.collection("ws").doc(cur.id);
    $("yqSel").onchange = function(){ adminScreen(this.value); };
    wref.collection("seed").doc("PROGS").get().then(function(d){ var v = d.exists ? dec(d.data().v) : []; $("yqPg").value = (v || []).join("\n"); }).catch(function(){});
    $("yqPs").onclick = function(){ var v = $("yqPg").value.split("\n").map(function(x){ return x.trim(); }).filter(Boolean); if(!v.length) v = ["General"]; wref.collection("seed").doc("PROGS").set({v: v}).then(function(){ msg("Programs saved (" + v.length + ")."); }).catch(function(e){ msg(errTxt(e), 1); }); };
    gate.querySelectorAll("[data-r]").forEach(function(s){ s.onchange = function(){ var u = {}; u["members"] = Object.assign({}, cur.x.members); u.members[s.dataset.r] = s.value; wref.update(u).then(function(){ msg("Saved."); }).catch(function(e){ msg(errTxt(e), 1); }); }; });
    $("yqPa").onclick = peopleAdmin;
    $("yqAud").onclick = function(){ stOpen("act"); };
    $("yqIf").onchange = function(){ var f = this.files && this.files[0]; if(f) importFile(f, cur); };
    $("yqEx").onclick = function(){ backupWs(cur); };
    $("yqGo").onclick = function(){ openWs({id: cur.id, name: cur.x.name || cur.id, role: "owner"}); };
  }).catch(function(e){ showGate('<h1>Admin</h1><div class="sub">' + esc(errTxt(e)) + '</div><button id="yqO">Sign out</button>'); $("yqO").onclick = function(){ AUTH.signOut(); }; });
}
function importFile(f, cur){
  msg("Reading file…");
  f.text().then(function(t){
    var j = JSON.parse(t); if(!j || j.yqi !== "export") throw new Error("This is not a YQI export file.");
    var wref = FS.collection("ws").doc(cur.id), jobs = [];
    Object.keys(j.seed || {}).forEach(function(k){ var v = j.seed[k]; if(v == null) return; if(k === "PROGS" && (!Array.isArray(v) || !v.length)) return; jobs.push([wref.collection("seed").doc(k), {v: v}]); });
    Object.keys(j.data || {}).forEach(function(c){ Object.keys(j.data[c] || {}).forEach(function(id){ jobs.push([wref.collection(c).doc(id), j.data[c][id]]); }); });
    return yqAsk("Load " + jobs.length + " records into " + (cur.x.name || cur.id) + "? Records with the same id are replaced.", {title: "Load records", ok: "Load"}).then(function(y){ if(!y){ msg(""); return; }
    var done = 0, bad = 0, i = 0;
    function next(){
      if(i >= jobs.length){ msg("Done: " + done + " records loaded" + (bad ? ", " + bad + " failed (too big or not allowed)" : "") + "."); return; }
      var part = jobs.slice(i, i + 20); i += 20;
      return Promise.all(part.map(function(x){ return x[0].set(enc(x[1])).then(function(){ done++; }).catch(function(e){ bad++; if(window.console) console.warn("YQI import", x[0].path, e); }); })).then(function(){ msg("Loading… " + done + " / " + jobs.length); return next(); });
    }
    return next(); });
  }).catch(function(e){ msg(errTxt(e), 1); });
}
function readCol(wref, c){ return wref.collection(c).get().then(function(q){ var o = {}; q.docs.forEach(function(d){ o[d.id] = dec(d.data()); }); return o; }).catch(function(){ return {}; }); }
var COLS = ["activities", "amz", "cfg", "cuts", "ext", "insp", "items", "notes", "orders", "shadeov", "shdyn", "slotcfg", "specdata", "uplan", "is_ext", "is_int", "is_hist", "is_actions", "is_imports", "is_settings"];
function backupWs(cur){
  msg("Collecting…"); var wref = FS.collection("ws").doc(cur.id), data = {}, seed = {};
  Promise.all(COLS.map(function(c){ return readCol(wref, c).then(function(o){ data[c] = o; }); }).concat([readCol(wref, "seed").then(function(o){ Object.keys(o).forEach(function(k){ seed[k] = o[k].v; }); })])).then(function(){
    saveBlob("YQI-" + cur.id + "-backup-" + new Date().toISOString().slice(0, 10) + ".json", new Blob([JSON.stringify({yqi: "export", v: 1, app: "YQI - Yunus Quality Intelligence", developedBy: "Hamza Khan", at: new Date().toISOString(), seed: seed, data: data})], {type: "application/json"}));
    msg("Backup downloaded.");
  });
}
function saveBlob(name, data){
  var b = data instanceof Blob ? data : new Blob([data], {type: /\.html?$/i.test(name) ? "text/html" : "application/octet-stream"});
  var u = URL.createObjectURL(b), a = document.createElement("a"); a.href = u; a.download = name; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(u); a.remove(); }, 4000);
}

//@yqi-piece 0011
// ---------- People & access (owner): approvals, levels, management, customers, inspection groups ----------
var LVN = {guest: "Guest", qc: "QC", qa: "QA", am: "Assistant Manager", dm: "Deputy Manager", mgr: "Manager", srm: "Sr Manager", dgm: "DGM", gm: "GM", sgm: "SGM", head: "Head", auth: "Authorised", view: "View only", insp: "Inspections only", bc: "Barcode only"};
window.yqIsMgr = function(){ try{ return OWNER || ISED || isMgrUp(EMAIL); }catch(e){ return true; } };
window.yqRank = function(){ try{ return rankOf(EMAIL); }catch(e){ return 0; } };
//@yqi-piece 0028
// ---------- link a computer: QR on the computer, phone approves (like WhatsApp Web) ----------
var PUSHSRV = "https://yqi-push.yqi-ytm7.workers.dev";
function rndSid(){ var a = new Uint8Array(24), c = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", o = ""; crypto.getRandomValues(a); for(var i = 0; i < a.length; i++) o += c[a[i] % c.length]; return o + Date.now().toString(36).replace(/[^a-z0-9]/gi, ""); }
var QRT = null;
function qrLoginView(){ clearInterval(QRT); var sid = rndSid(), url = "https://yqi-app.pages.dev/?qrlink=" + sid, t0 = Date.now();
  showGate('<div class="lg"><div class="lgh"><div class="lgo">' + LOGO_Q + '</div><h1>Log in with your phone</h1><div class="sub">1. Open YQI on your phone (app or browser, already logged in)<br>2. Settings → <b>Link a computer (QR)</b><br>3. Point the phone at this code</div></div><div id="yqQrBox" style="display:grid;place-items:center;margin:14px auto;width:232px;height:232px;background:#fff;border-radius:16px;padding:12px;box-sizing:border-box;box-shadow:0 6px 20px rgba(0,0,0,.12)">Loading…</div><div class="sub" id="yqQrSt" style="text-align:center">Waiting for your phone…</div><div class="row"><button class="g" id="yqQrBack">Back to email login</button></div><div id="yqMsg" class="msg"></div></div>');
  $("yqQrBack").onclick = function(){ clearInterval(QRT); loginScreen(); };
  loadJs("https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js").then(function(){ var b = $("yqQrBox"); if(!b) return; b.innerHTML = ""; new QRCode(b, {text: url, width: 208, height: 208, colorDark: "#0e240e", colorLight: "#ffffff", correctLevel: QRCode.CorrectLevel.M}); }).catch(function(){ var b = $("yqQrBox"); if(b) b.textContent = "Could not load the QR code. Check internet."; });
  QRT = setInterval(function(){ if(!$("yqQrBox")){ clearInterval(QRT); return; } if(Date.now() - t0 > 115000){ clearInterval(QRT); return qrLoginView(); }
    fetch(PUSHSRV, {method: "POST", body: JSON.stringify({op: "qrpoll", sid: sid})}).then(function(r){ return r.json(); }).then(function(j){ if(j && j.token){ clearInterval(QRT); var st = $("yqQrSt"); if(st) st.textContent = "Phone approved — logging in…"; AUTH.signInWithCustomToken(j.token).catch(function(e){ msg(errTxt(e), 1); }); } else if(j && j.expired){ clearInterval(QRT); qrLoginView(); } }).catch(function(){}); }, 2000); }
function qrApprove(sid){ if(!/^[A-Za-z0-9]{24,64}$/.test(sid || "")) return yqAsk("This is not a YQI login code.", {title: "Wrong QR code", alert: 1});
  return yqAsk("The computer will open YQI as " + EMAIL + ". Only do this on a computer you trust.", {title: "Log in on this computer?", ok: "Log in"}).then(function(y){ if(!y) return;
    return AUTH.currentUser.getIdToken().then(function(idt){ return fetch(PUSHSRV, {method: "POST", body: JSON.stringify({op: "qrok", sid: sid, idToken: idt})}); }).then(function(r){ return r.json(); }).then(function(j){ yqAsk(j && j.ok ? "YQI is opening on the computer now." : "Could not link. Show a new QR code on the computer and try again.", {title: j && j.ok ? "Computer linked ✓" : "Not linked", alert: 1}); }).catch(function(){ yqAsk("Check internet and try again.", {title: "Not linked", alert: 1}); }); }); }
function qrSid(text){ var m = String(text || "").match(/[?&]qrlink=([A-Za-z0-9]{24,64})/); return m ? m[1] : (/^[A-Za-z0-9]{24,64}$/.test(text) ? text : ""); }
window.yqQrScan = function(){ var o = document.createElement("div"); o.id = "yqScan"; o.style.cssText = "position:fixed;inset:0;z-index:2147483600;background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font:600 15px Manrope,system-ui,sans-serif";
  o.innerHTML = '<video playsinline muted autoplay disablepictureinpicture poster="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" style="background:#000;width:100%;height:100%;object-fit:cover;position:absolute;inset:0"></video><div style="position:relative;width:240px;height:240px;border:3px solid #a6dd5e;border-radius:22px;box-shadow:0 0 0 2000px rgba(0,0,0,.45)"></div><div style="position:relative;margin-top:22px;text-align:center;padding:0 24px">Point at the QR code on the computer screen<br><small style="opacity:.75;font-weight:500">yqi-app.pages.dev → Log in with your phone</small></div><button style="position:absolute;top:max(18px,env(safe-area-inset-top));right:16px;border:0;background:rgba(255,255,255,.16);color:#fff;width:42px;height:42px;border-radius:50%;font-size:22px">×</button>';
  document.body.appendChild(o); var v = o.querySelector("video"), stream = null, done = false, cv = document.createElement("canvas"), cx = cv.getContext("2d", {willReadFrequently: true}), det = null;
  var stop = function(){ done = true; try{ stream && stream.getTracks().forEach(function(t){ t.stop(); }); }catch(e){} o.remove(); };
  o.querySelector("button").onclick = stop;
  var found = function(txt){ var sid = qrSid(txt); if(!sid) return false; stop(); qrApprove(sid); return true; };
  try{ if(window.BarcodeDetector) det = new BarcodeDetector({formats: ["qr_code"]}); }catch(e){ det = null; }
  var jsqr = det ? Promise.resolve() : loadJs("https://cdnjs.cloudflare.com/ajax/libs/jsQR/1.4.0/jsQR.min.js");
  navigator.mediaDevices.getUserMedia({video: {facingMode: "environment", width: {ideal: 1280}}, audio: false}).then(function(s){ stream = s; v.srcObject = s; return v.play(); }).then(function(){ return jsqr; }).then(function(){
    var tick = function(){ if(done) return; if(v.videoWidth){
        if(det){ det.detect(v).then(function(r){ if(!(r && r[0] && found(r[0].rawValue))) setTimeout(tick, 250); }).catch(function(){ setTimeout(tick, 400); }); return; }
        var w = 480, h = Math.round(v.videoHeight * w / v.videoWidth); cv.width = w; cv.height = h; cx.drawImage(v, 0, 0, w, h); var img = cx.getImageData(0, 0, w, h), r = window.jsQR && jsQR(img.data, w, h, {inversionAttempts: "dontInvert"}); if(r && found(r.data)) return; }
      setTimeout(tick, 250); }; tick(); }).catch(function(){ stop(); yqAsk("Allow the camera for YQI and try again.", {title: "Camera not available", alert: 1}); }); };

function bindHome(){
  var h = $("yqHome"); if(!h) return; tipInit();
  h.querySelectorAll("[data-per]").forEach(function(b){ b.onclick = function(){ var pp = HPER; if(b.dataset.per !== pp) try{ YQBACK.push(function(){ if(HOMEON){ HPER = pp; lsSet("yqi_hper4", HPER); renderHome(); } }, "hp"); }catch(e){} HPER = b.dataset.per; if(HPER === "day") HDAY = ""; lsSet("yqi_hper4", HPER); HPLAN = ""; renderHome(); }; });
  if($("yqDay")) $("yqDay").onchange = function(){ if(!this.value) return; HDAY = this.value; HPER = "day"; renderHome(); };
  var rng = function(){ HFROM = $("yqFr").value; HTO = $("yqTo").value; ssSet("yqi_hf", HFROM); ssSet("yqi_ht", HTO); if(HFROM || HTO){ HPER = "rng"; renderHome(); } };
  if($("yqFr")) $("yqFr").onchange = rng; if($("yqTo")) $("yqTo").onchange = rng;
  h.querySelectorAll("tr.cl").forEach(function(r){ r.onclick = function(){ var c = r.dataset.c, p = r.dataset.p;
    if(c && !p){ setHC(c); return; }
    if(c && p && !HCUST && HFILT !== "all" && !HFILT){ HCUST = c; ssSet("yqi_hcust", c); }
    if(p){ HPLAN = HPLAN === p ? "" : p; renderHome(); var pd = $("yqPD"); if(pd) pd.scrollIntoView({behavior: "smooth", block: "start"}); } }; });
  h.querySelectorAll("[data-filt],[data-go]").forEach(function(el){ var f = el.dataset.filt || el.dataset.go; if(!f) return; el.onclick = function(){ HFILT = f; HPLAN = ""; renderHome(); toList(); }; });
  h.querySelectorAll("g[data-day]").forEach(function(g){ g.onclick = function(){ if(g.dataset.wk === "1"){ var a = new Date(g.dataset.day + "T00:00:00"), b = new Date(a); b.setDate(b.getDate() + 6); HFROM = g.dataset.day; HTO = ymd(b); HPER = "rng"; } else { HDAY = g.dataset.day; HPER = "day"; } HFILT = "all"; HPLAN = ""; renderHome(); toList(); }; });
  if($("yqClrF")) $("yqClrF").onclick = function(){ HFILT = ""; renderHome(); };
  var cs = $("yqCs"); if(cs) cs.onchange = function(){ setHC(cs.value); };
  var ctr = document.querySelectorAll("#yqHome .ctab tr.cl"); if(ctr.length > 12 && !HALLC){ for(var ci = 12; ci < ctr.length; ci++) ctr[ci].style.display = "none"; var mb = document.createElement("button"); mb.className = "morec"; mb.textContent = "Show all " + ctr.length + " customers ▾"; mb.onclick = function(){ HALLC = true; renderHome(); }; $("yqList").appendChild(mb); }
  else if(ctr.length > 12){ var lb = document.createElement("button"); lb.className = "morec"; lb.textContent = "Show top 12 ▴"; lb.onclick = function(){ HALLC = false; renderHome(); }; $("yqList").appendChild(lb); }
  document.querySelectorAll("[data-mrep]").forEach(function(b){ b.onclick = function(e){ e.stopPropagation(); if(!lockOk()) return lockMsg("Monthly CEO report"); monthReport(b.dataset.mrep, b.dataset.dl === "1"); }; });
  if($("yqShr")) $("yqShr").onclick = function(){ buyerShare(HCUST); };
  var ck2 = $("yqCpk"); if(ck2) ck2.onclick = function(e){ e.stopPropagation(); custPick(ck2); };
  if($("yqFull")) $("yqFull").onclick = function(){ if(cdUse(HCUST)){ cdView(HCUST); return; } openCustName(HCUST); };
  var ti = $("yqTi"); if(ti) ti.onclick = function(){ openIS(); }; if($("yqFh")) $("yqFh").onclick = function(){ frShow(true); };
  if($("yqRp")) $("yqRp").onclick = function(){ repackView(); }; if($("yqQi")) $("yqQi").onclick = function(){ qiView(); }; if($("yqPa2")) $("yqPa2").onclick = peopleAdmin; if($("yqPp2")) $("yqPp2").onclick = function(){ if(window.YQCHAT) YQCHAT.openStaff(); };
  if($("yqCa")) $("yqCa").onclick = capaView; if($("yqDr")) $("yqDr").onclick = shareDaily;
  if($("yqEd")) $("yqEd").onclick = function(){ editOn(); };
  if($("yqDash")) $("yqDash").onclick = function(){ dashCustomize(); };
  if($("yqIns")) $("yqIns").onclick = function(){ var p = INSTP; if(!p) return; p.prompt(); (p.userChoice || Promise.resolve()).then(function(){ INSTP = null; renderHome(); }); };
  if($("yqAm2")) $("yqAm2").onclick = function(){ lsSet(LSK, ""); lsSet("yqi_lc", ""); lsSet("yqi_admin", "1"); location.reload(); };
  if($("yqBio")) $("yqBio").onclick = function(){ var on = lsGet("yqi_bio") !== "1", b = this; if(!on){ lsSet("yqi_bio", ""); b.textContent = "Fingerprint lock"; return; }
    window.YQNATIVE.bio().then(function(){ lsSet("yqi_bio", "1"); b.textContent = "✓ Fingerprint lock"; yqAsk("YQI will ask for your fingerprint (or phone lock) when it opens, and after 1 minute in the background.", {title: "Fingerprint lock is on", alert: 1}); }).catch(function(e){ if(/none/.test(String(e && e.message || e))) yqAsk("Set a fingerprint or screen lock in your phone settings first.", {title: "No fingerprint on this phone", alert: 1}); }); };
  if($("yqOff")) $("yqOff").onclick = function(){ var on = lsGet("yqi_off") === "0"; yqAsk(on ? "YQI will keep the data you open on this device, so you can still see it without internet. It refreshes when you are online." : "YQI will stop keeping data on this device.", {title: on ? "Turn on offline copy?" : "Turn off offline copy?", ok: on ? "Turn on" : "Turn off"}).then(function(y){ if(!y) return; lsSet("yqi_off", on ? "1" : "0"); location.reload(); }); };
  if($("yqSet")) $("yqSet").onclick = function(e){ e.stopPropagation(); if(1) return stOpen(); var m = $("yqSm"); m.classList.toggle("on"); if(m.classList.contains("on")){ var r = this.getBoundingClientRect(); m.style.top = (r.bottom + 8) + "px"; m.style.right = Math.max(8, innerWidth - r.right) + "px"; var off = function(ev){ if(!m.contains(ev.target)){ m.classList.remove("on"); document.removeEventListener("click", off, true); } }; setTimeout(function(){ document.addEventListener("click", off, true); }, 0); } };
  if($("yqPickD")) $("yqPickD").onclick = function(){ var c = $("yqCdt"); c.classList.toggle("open"); this.classList.toggle("on", c.classList.contains("open")); };
  if($("yqTpw")) $("yqTpw").onclick = function(){ if(window.yqTempPw) window.yqTempPw(); };
  if($("yqApiK")) $("yqApiK").onclick = function(){ if(window.yqApiKeys) window.yqApiKeys(); };
  if($("yqQrL")) $("yqQrL").onclick = function(){ if(window.yqQrScan) window.yqQrScan(); };
  if($("yqLg")) $("yqLg").onclick = function(){ var m = $("yqSm"); if(m && m.__close) m.__close(); else if(m) m.classList.remove("on"); langPick(); };
  if($("yqZm")) $("yqZm").onclick = function(){ var n = {compact: "small", small: "normal", normal: "compact"}[yqZoomLvl()]; lsSet("yqi_zoom", n); yqZoomApply(); var sp = this.querySelector("span"); if(sp) sp.textContent = "Screen size: " + yqZoomName(); };
  if($("yqDk")) $("yqDk").onclick = function(){ var n = {auto: "light", light: "dark", dark: "auto"}[yqTheme()]; lsSet("yqa_theme", n === "auto" ? "" : n); h.classList.add("dkt"); yqThemeApply(); this.lastChild.textContent = "Theme: " + yqThemeName(); setTimeout(function(){ h.classList.remove("dkt"); }, 600); };
  if($("yqSo2")) $("yqSo2").onclick = function(){ lsSet(LSK, ""); ssSet("yqi_cur", ""); lsSet("yqi_lc", ""); var go = function(){ location.reload(); }; if(AUTH) AUTH.signOut().then(go, go); else go(); };
  if($("yqWpE")) $("yqWpE").onclick = function(){ custWipe("ext"); }; if($("yqWpI")) $("yqWpI").onclick = function(){ custWipe("int"); };
}
// ----- one customer's data: remove all external or all internal records (a backup file is saved first) -----
async function custWipe(kind){ var X = HCUST; if(!X) return; if(!(OWNER || ISED)) return yqAsk("Only people with edit access can remove data.", {title: "View only", alert: 1});
  var K = canonC(X), w = CLIST.filter(function(c){ return canonC(c.name) === K; })[0], plan = [], back = {customer: X, kind: kind, at: new Date().toISOString(), by: EMAIL, data: {}};
  var isCol = function(c){ return ISROOT ? ISROOT.collection(c) : null; };
  HMSG = 'Counting ' + esc(X) + ' data…'; renderHome();
  try{
    if(kind === "ext"){ var E = (isRows("is_ext") || []).filter(function(x){ return canonC(x.customer) === K; }); if(E.length && isCol("is_ext")) plan.push({lbl: "external inspection records (Inspection Summary)", n: E.length, pack: 1, col: isCol("is_ext"), rows: E});
      if(w){ var wr = FS.collection("ws").doc(w.id); for(var c of ["insp", "ext"]){ var q = await wr.collection(c).get(); if(q.size) plan.push({lbl: c === "insp" ? "uploaded inspection files on the customer page" : "external records on the customer page", n: q.size, ids: q.docs.map(function(d){ return d.id; }), col: wr.collection(c), rows: q.docs.map(function(d){ return Object.assign({_id: d.id}, d.data()); })}); }
        var sd = await wr.collection("seed").doc("ROWS").get(), sv = sd.exists ? (dec(sd.data().v) || []) : []; if(sv.length) plan.push({lbl: "rows in the starting article list", n: sv.length, seed: wr.collection("seed").doc("ROWS"), rows: sd.data()}); } }
    else { var I = (isRows("is_int") || []).filter(function(x){ return canonC(x.customer) === K; }); if(I.length && isCol("is_int")) plan.push({lbl: "internal (floor) inspection records", n: I.length, pack: 1, col: isCol("is_int"), rows: I}); }
  }catch(e){ HMSG = ""; renderHome(); return yqAsk(errTxt(e), {title: "Could not count the data", alert: 1}); }
  HMSG = ""; renderHome(); var nm = kind === "ext" ? "external" : "internal";
  if(!plan.length) return yqAsk("There is no " + nm + " data for " + X + ".", {title: "Nothing to remove", alert: 1});
  var v = await yqAsk("This removes for " + X + ":\n" + plan.map(function(p){ return "• " + p.n.toLocaleString() + " " + p.lbl; }).join("\n") + "\n\nA backup file is saved on this device first. Then upload the correct file again.\n\nType the customer name to confirm:", {title: "Remove all " + nm + " data of " + X + "?", input: "", placeholder: X, ok: "Remove", danger: 1});
  if(v == null) return; if(String(v).trim().toLowerCase() !== X.toLowerCase()) return yqAsk("The name did not match, nothing was removed.", {title: "Not removed", alert: 1});
  plan.forEach(function(p, i){ back.data[i + ":" + p.lbl] = p.rows; });
  try{ saveBlob("YQI-" + X.replace(/[^A-Za-z0-9]+/g, "-") + "-" + nm + "-backup-" + ymd(new Date()) + ".json", new Blob([JSON.stringify(back)], {type: "application/json"})); }catch(e){}
  window.__yqBusy = 1; window.__yqMine = Date.now(); var done = 0, all = plan.reduce(function(s, p){ return s + p.n; }, 0), tick = function(){ window.__yqMine = Date.now(); HMSG = 'Removing ' + esc(X) + ' ' + nm + ' data… ' + done.toLocaleString() + ' / ' + all.toLocaleString(); renderHome(); };
  try{ for(var p of plan){
      // Inspection Summary: uploaded records live inside "pack" documents (many rows in one document); those documents are written again without this customer's rows
      if(p.pack){ var pq = await p.col.get(); for(const d of pq.docs){ const x = d.data() || {}; if(x.__del) continue;
          if(Array.isArray(x.__pack)){ const keep = [], kid = []; x.__pack.forEach(function(r, i){ var v = x.__ids ? dec(r) : r; if(canonC(v && v.customer) !== K){ keep.push(r); if(x.__ids) kid.push(x.__ids[i]); } });
            if(keep.length === x.__pack.length) continue; const gone = x.__pack.length - keep.length;
            if(!keep.length) await d.ref.delete(); else { const nd = Object.assign({}, x, {__pack: keep}); if(x.__ids) nd.__ids = kid; await d.ref.set(nd); }
            done = Math.min(all, done + gone); tick(); }
          else if(canonC((dec(x) || {}).customer) === K){ await d.ref.delete(); done = Math.min(all, done + 1); tick(); } }
        continue; }
      if(p.ids){ for(var i = 0; i < p.ids.length; i += 400){ var part = p.ids.slice(i, i + 400); if(FS.batch){ var bt = FS.batch(); part.forEach(function(id){ bt.delete(p.col.doc(id)); }); await bt.commit(); } else await Promise.all(part.map(function(id){ return p.col.doc(id).delete(); })); done += part.length; tick(); } }
      else if(p.seed){ await p.seed.set({v: []}); done += p.n; tick(); }
      else if(p.days){ for(var d of p.days){ var raw = JSON.parse(JSON.stringify(d.raw)); d.ks.forEach(function(k){ delete raw.cust[k]; }); await d.ref.set(raw); done++; } tick(); } }
    window.__yqBusy = 0; HMSG = '<span class="hok">✓ Removed ' + all.toLocaleString() + ' ' + nm + ' records of ' + esc(X) + '. Backup saved. Upload the correct file now.</span>'; HDATA = null; loadHomeTry(0); renderHome(); try{ if(window.yqDataPing) yqDataPing(kind === "ext" ? "is_ext" : "is_int", X + " " + nm + " data removed", ""); }catch(e){} }
  catch(e){ window.__yqBusy = 0; HMSG = ""; renderHome(); yqAsk(errTxt(e) + "\n" + done + " of " + all + " were removed. The backup file has everything.", {title: "Stopped", alert: 1}); } }


// Jarvis reads the data already loaded in this browser (no extra Firebase reads)
var YQJX = {}; function yqjFetch(c){ if(YQJX[c]) return YQJX[c]; var RT = ISROOT || (FS ? FS.collection("ws").doc("_all") : null); if(!RT || !RT.collection) return Promise.resolve([]);
  YQJX[c] = Promise.resolve(RT.collection(c).get()).then(function(q){ var out = {}, dead = {}; (q.docs || []).forEach(function(s){ var d = (s.data && s.data()) || {}; if(Array.isArray(d.__pack)){ d.__pack.forEach(function(x, i){ var id = d.__ids ? d.__ids[i] : s.id + "_" + i, v; try{ v = d.__ids ? dec(x) : x; }catch(e){ v = x; } if(v && typeof v === "object" && !out[id]) out[id] = Object.assign({_id: id}, v); }); } else if(d.__del) dead[s.id] = 1; else { var v2; try{ v2 = dec(d); }catch(e){ v2 = d; } out[s.id] = Object.assign({}, out[s.id] || {}, v2, {_id: s.id}); } }); return Object.keys(out).filter(function(k){ return !dead[k]; }).map(function(k){ return out[k]; }); }).catch(function(){ YQJX[c] = null; return []; }); return YQJX[c]; }
// Altron's watches need today's records: the live lists are always new, but the CAPA list and a list read once are read again (at most every 15 minutes)
var YQJT = 0; window.YQJFRESH = function(capa){ if(Date.now() - YQJT < 15 * 60000) return Promise.resolve(); YQJT = Date.now(); YQJX = {}; return capa && FS ? capaLoad().catch(function(){}) : Promise.resolve(); };
window.YQJDATA = function(){ var g = function(c){ try{ return isRows(c) || []; }catch(e){ return []; } }, D = {ext: g("is_ext"), int: g("is_int"), capa: CAPA || []};
  if(!D.ext.length || !D.int.length){ return Promise.all([D.ext.length ? D.ext : yqjFetch("is_ext"), D.int.length ? D.int : yqjFetch("is_int")]).then(function(r){ D.ext = r[0] || []; D.int = r[1] || []; return window.YQJDATA2(D); }); } return window.YQJDATA2(D); };
window.YQJDATA2 = function(D){ if(CAPA || !FS) return Promise.resolve(D); return Promise.race([capaLoad().then(function(L){ D.capa = L || []; return D; }), new Promise(function(r){ setTimeout(function(){ r(D); }, 2500); })]).catch(function(){ return D; }); };
// ---------- Settings: one page for what works in the whole app. QA inspection keeps only its own things (forms, steps, questions, lists) in its Setup ----------
// key, name, one line, who (1 = everyone), pages [key, name, words for the search, QA page shown here]
var ST_SEC = [["me", "My YQI", "Theme, language, this device", 1, "me", [["look", "Look", "theme dark light screen size language"], ["dev", "This device", "offline copy install link computer qr fingerprint phone"]]],
  ["people", "People", "Everyone, access, floor users and join links", 0, "ppl", [["all", "People", "access approve employee card duty password qa user role phone customer login"], ["users", "Floor sign-ins", "floor production user name password computer offer inspection sample room accessories inspection users acc label check barcode"], ["roles", "Access roles", "permission rights role access who can do what matrix"], ["join", "Join links", "invite link new person inspection barcode full view"], ["acc", "Accreditation", "inspector training test", "#acc"], ["grp", "Groups", "inspection group altron repacking reminder"], ["view", "View as a team", "view as see as team department preview qc qa somos management floor accessories user screens"]]],
  ["dep", "Deputation", "Who works under whom, and their customers", 0, "dep", [["all", "Deputation", "deputation chart hod dgm senior manager dqa customer manager account list excel under"], ["ppa", "Pre-production alerts", "new program one time pp meeting sample evaluation assembly changeover trial run notification reminder escalation reporting line obaid"]]],
  ["act", "Activity", "Who did what, newest first", 2, "act", [["all", "Activity", "activity log history who changed edited deleted uploaded downloaded last change track"]]],
  ["cust", "Customers", "Customers, programs, factories", 0, "cust", [["list", "Customers", "admin program add backup"], ["org", "Factories and labs", "organization supplier retailer lab", "#orgs"]]],
  ["rules", "Rules", "Numbers, dates, automation", 0, "rules", [["base", "Rules", "case number aql table", "#config-rules"], ["exp", "Late and expired", "expiry days late", "#config-exp"], ["auto", "Automation", "risk assign share capa automatic", "#config-auto"], ["form", "Report formulas", "defective rate analytics", "#config-arules"], ["ta", "T&A dates", "milestone time and action", "#config-tforms"], ["tar", "T&A rules", "due soon", "#config-trules"]]],
  ["conn", "Connections", "SAP, Oracle and other programs", 0, "conn", [["api", "API keys", "sap oracle key orders loading"], ["hook", "Webhooks", "send tell another program", "#config-hooks"]]],
  ["page", "Home page", "Dashboard tiles and words", 0, "page", [["home", "Home page", "edit page customize dashboard tiles words logo color font"]]]];
// stays inside QA inspection: the search still finds it
var ST_QA = [["Customer programs", "aql checklist report color brand", "#config-progs"], ["Forms", "booking form inspection types", "#config-iforms"], ["Workflows", "steps aql sample", "#config-wf"], ["Questions", "questionnaire checklist", "#config-qs"], ["Critical points", "must never fail", "#cqp"], ["Data lists", "defects products brands floors lines shift reason codes", "#config-ds"], ["Guide", "help how to", "#guide"], ["Sample reports", "dummy", "#config-dummy"]];
var STI = {dep: '<rect x="8.500" y="3.500" width="7" height="5" rx="1.500"/><rect x="3" y="15.500" width="7" height="5" rx="1.500"/><rect x="14" y="15.500" width="7" height="5" rx="1.500"/><path d="M12 8.500V12M6.500 15.500V12h11v3.500"/>', act: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>', me: '<rect x="3.500" y="5" width="17" height="11" rx="2"/><path d="M9 20h6M12 16v4"/>', ppl: '<circle cx="9" cy="8" r="3.500"/><path d="M3 20c0-3.500 2.700-6 6-6s6 2.500 6 6M16 5a3.500 3.500 0 0 1 0 6.500M18 14.500c2 .8 3 2.800 3 5.500"/>', cust: '<path d="M4 20V8l8-4 8 4v12M9 20v-6h6v6"/>', rules: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', conn: '<path d="M9 15l6-6M8 11l-2 2a3.500 3.500 0 0 0 5 5l2-2M16 13l2-2a3.500 3.500 0 0 0-5-5l-2 2"/>', page: '<rect x="4" y="4" width="7" height="9" rx="1.500"/><rect x="13" y="4" width="7" height="5" rx="1.500"/><rect x="13" y="11" width="7" height="9" rx="1.500"/><rect x="4" y="15" width="7" height="5" rx="1.500"/>', insp: '<rect x="5" y="3.500" width="14" height="17" rx="2"/><path d="m9 12 2 2 4-4.500"/>'};
var STCSS = "#yqSh .stW{--pn:#fff;--tx:#15200f;--mu:#56654e;--bd:#dde5d6;--sf:#f2f6ee;--g:#2a7d12;--gt:#fff;--gs:#e6f3dc;--r:#b02722;color:var(--tx);font:500 14.5px/1.5 Inter,Manrope,system-ui,sans-serif;max-width:1640px;margin:0 auto}#yqSh.dk .stW{--pn:#111a16;--tx:#e9f1ec;--mu:#9aac93;--bd:#23312a;--sf:#0c1310;--g:#5fe08a;--gt:#06140b;--gs:#16301f;--r:#ff9a94}.stW *{box-sizing:border-box}.stW svg.i{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}" +
  ".stW .sH{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px}.stW h2{margin:0;font:800 24px/1.2 'Inter Tight',Inter,sans-serif;letter-spacing:-.3px}.stW .sH h2{flex:1 1 200px}.stW input.sQ{flex:0 1 320px;min-height:44px;border:1px solid var(--bd);border-radius:99px;background:var(--pn);color:var(--tx);padding:0 18px;font:500 16px Inter,sans-serif}.stW :focus-visible{outline:2px solid var(--g);outline-offset:2px}" +
  ".stW .sG{display:grid;grid-template-columns:270px minmax(0,1fr);gap:18px;align-items:start}.stW .sN{background:var(--pn);border:1px solid var(--bd);border-radius:18px;padding:8px;display:grid;gap:2px;position:sticky;top:8px}.stW .sI{border:0;background:none;color:var(--tx);display:flex;gap:12px;align-items:center;text-align:left;padding:9px 12px;border-radius:13px;min-height:54px;width:100%;font:inherit;cursor:pointer}.stW .sI:hover{background:var(--sf)}.stW .sI svg{color:var(--g)}.stW .sI b{display:block;font-weight:700}.stW .sI small,.stW .s{color:var(--mu);font-size:13px}.stW .sI.on{background:var(--gs);color:var(--g)}.stW .sI.on{color:var(--tx)}.stW .sI.on small{color:inherit}.stW .sN hr{border:0;border-top:1px solid var(--bd);margin:5px 10px;width:auto}" +
  ".stW .sT{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 14px}.stW .sT button{min-height:40px;border-radius:99px;border:1px solid var(--bd);background:var(--pn);color:var(--tx);padding:0 15px;font:700 14px Inter,sans-serif;cursor:pointer}.stW .sT button:hover{border-color:var(--g)}.stW .sT .on{background:var(--gs);border-color:var(--g);color:var(--g)}.stW .sC{background:var(--pn);border:1px solid var(--bd);border-radius:18px;padding:6px 18px;margin-bottom:14px}.stW .sR{display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:12px 0;border-top:1px solid var(--bd)}.stW .sR:first-child{border-top:0}.stW .sR>div:first-child{flex:1 1 220px;min-width:0}.stW .sR b{display:block;font-weight:700}" +
  ".stW .sB{min-height:40px;border-radius:12px;border:1px solid var(--bd);background:var(--pn);color:var(--tx);padding:0 14px;font:700 14px Inter,sans-serif;cursor:pointer}.stW .sB:hover{border-color:var(--g)}.stW .sB.p{background:var(--g);border-color:var(--g);color:var(--gt)}.stW .sg3{display:inline-flex;border:1px solid var(--bd);border-radius:12px;overflow:hidden}.stW .sg3 button{border:0;background:var(--pn);color:var(--tx);min-height:40px;padding:0 14px;font:700 13.5px Inter,sans-serif;cursor:pointer}.stW .sg3 button+button{border-left:1px solid var(--bd)}.stW .sg3 .on{background:var(--g);color:var(--gt)}.stW .sw{width:50px;height:30px;border-radius:99px;border:0;background:#9aa894;position:relative;cursor:pointer;flex:none}.stW .sw:after{content:'';position:absolute;width:24px;height:24px;border-radius:50%;background:#fff;top:3px;left:3px;transition:left .15s}.stW .sw.on{background:var(--g)}.stW .sw.on:after{left:23px}" +
  ".stW .sC input.in,.stW .sC textarea{min-height:44px;border:1px solid var(--bd);border-radius:12px;background:var(--sf);color:var(--tx);padding:9px 12px;font:500 16px Inter,sans-serif;width:100%}.stW .sEd{padding:0 0 14px;display:grid;gap:10px}.stW .sAct{display:flex;gap:8px;flex-wrap:wrap}.stW .msg{font-weight:600;min-height:20px;color:var(--g)}.stW .msg.bad{color:var(--r)}.stW .sBk{display:none}.stW .paW{max-width:none;margin:0}#yqSh .paN{display:flex;gap:8px;flex-wrap:nowrap;align-items:stretch}#yqSh .paN input{flex:1 1 auto;width:auto;min-width:0;margin:0}#yqSh .paN select{flex:0 0 auto;width:auto;margin:0}#yqSh .paN button{flex:none;width:auto}@media(max-width:520px){#yqSh .paN{flex-wrap:wrap}#yqSh .paN input{flex:1 1 100%}#yqSh .paN select{flex:1 1 auto}}.stW .ppL{background:var(--pn);border:1px solid var(--bd);border-radius:18px;padding:4px 8px}.stW .ppR{display:grid;grid-template-columns:44px minmax(180px,1.5fr) minmax(130px,.9fr) minmax(130px,.9fr) minmax(110px,.8fr) 16px;gap:14px;align-items:center;width:100%;border:0;border-top:1px solid var(--bd);background:none;color:var(--tx);text-align:left;padding:9px 8px;font:500 14px Inter,sans-serif;cursor:pointer}.stW .ppR:first-child{border-top:0}.stW .ppR:hover{background:var(--sf)}.stW .ppR small{display:block;color:var(--mu);font-size:13px;overflow-wrap:anywhere}.stW .ppR b{display:block;overflow-wrap:anywhere}.stW .ppA{width:42px;height:42px;border-radius:50%;background:#24502f;color:#fff;display:grid;place-items:center;font:700 14px Inter,sans-serif;overflow:hidden;position:relative}.stW .ppA img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.stW .ppT{justify-self:start;background:var(--gs);color:var(--g);border-radius:99px;padding:4px 11px;font-weight:700;font-size:13px}.stW .ppT.g{background:var(--sf);color:var(--mu)}.stW .ppR i{font-style:normal;color:var(--mu);font-size:18px}.stW select{min-height:44px;border:1px solid var(--bd);border-radius:12px;background:var(--pn);color:var(--tx);padding:0 10px;font:600 15px Inter,sans-serif;max-width:100%}.stW .paS input{min-height:44px}.stW .sQn{border:0;background:none;color:var(--g);font:700 13.5px Inter,sans-serif;cursor:pointer;text-align:left;padding:8px 0;min-height:40px}" +
  "#yqSh .stP{position:fixed;inset:0;z-index:2147482000;background:rgba(8,16,6,.45);display:flex;justify-content:flex-end}#yqSh .stP>div{width:min(520px,100%);height:100%;overflow:auto;background:#fff;color:#15200f;padding:18px;animation:stPi .2s}#yqSh.dk .stP>div{background:#111a16;color:#e9f1ec}@keyframes stPi{from{transform:translateX(40px);opacity:0}}.stP .h{display:flex;gap:10px;align-items:center;margin-bottom:12px}.stP .h b{flex:1;font:800 20px 'Inter Tight',Inter,sans-serif}.stP .h button{width:42px;height:42px;border-radius:50%;border:1px solid rgba(127,140,120,.4);background:none;color:inherit;font:700 16px Inter,sans-serif;cursor:pointer}.stP select{min-height:44px;border:1px solid rgba(127,140,120,.45);border-radius:12px;background:transparent;color:inherit;padding:0 10px;font:600 15px Inter,sans-serif}.stP option{color:#15200f}" +
  "#yqSh .stW .sM{min-width:0}#yqSh .stW .qlW{max-width:100%}#yqSh .stW .qlW .qlHd{flex-wrap:wrap;gap:10px}" +
  "@media(max-width:700px){.stW .ppR{grid-template-columns:42px minmax(0,1fr) auto;gap:4px 12px}.stW .ppA{grid-row:1/3}.stW .ppN{grid-column:2}.stW .ppT{grid-column:3;grid-row:1}.stW .ppQ{grid-column:2/4}.stW .ppQ small{display:inline;margin-right:6px}.stW .ppU,.stW .ppR i{display:none}}@media(max-width:900px){.stW .sG{grid-template-columns:minmax(0,1fr)}.stW.pg .sN,.stW.pg .sH{display:none}.stW:not(.pg) .sM{display:none}.stW .sBk{display:inline-flex;align-items:center;margin-bottom:10px}.stW .sN{position:static}.stW .sC{padding:4px 14px}.stW input.sQ{flex:1 1 100%}}@media(prefers-reduced-motion:reduce){#yqSh .stP>div{animation:none}}";
function stMine(){ return ST_SEC.filter(function(s){ return OWNER || s[3] === 1 || (s[3] === 2 && actCan()); }); }
// ---------- Join links: YQI's own, one for every kind of access (21 Dec 2026). The person opens the link, makes an account, and waits; the owner presses OK and they get only that access ----------
// [kind, QA role for the link, name, what it is, what they see]
var JNK = [["mgmt", "yqview", "Management", "Managers and above. You choose the designation, and whether they can change data, when you press OK.", "Sees the whole app."],
  ["view", "yqview", "View only", "Sees the whole of YQI: home, dashboards, inspections and reports.", "Can look at everything, cannot change data."],
  ["insp", "inspector", "Inspections only", "Does the inspections given to them, on the web.", "Sees only the Inspections part."],
  ["qa", "inspector", "QA (phone app)", "Quality Assurance inspectors.", "Works only in the YQI phone app. No web."],
  ["qc", "inspector", "QC (phone app)", "Quality Control checkers on the floors.", "Works only in the YQI phone app. No web."],
  ["bc", "barcode", "Barcode scanning only", "For floor workers who scan barcodes.", "Sees only barcode scanning."],
  ["prodinsp", "prodinsp", "Product inspector (phone app)", "Does product inspections only.", "Works only in the YQI phone app. No web."],
  ["accinsp", "accinsp", "Accessories inspector (phone app)", "Does accessories and barcode inspections only.", "Works only in the YQI phone app. No web."],
  ["cust", "yqview", "Customer", "A buyer. You choose which customer when you press OK.", "Sees only that customer's results."]];
var JKR = {inspector: "qa", barcode: "bc", yqview: "view", prodinsp: "prodinsp", accinsp: "accinsp"};
function jnkName(k){ var x = JNK.filter(function(z){ return z[0] === k; })[0]; return x ? x[2] : k; }
function jnkMap(){ return FS.collection("meta").doc("joink").get().then(function(d){ return (d.exists && d.data().m) || {}; }).catch(function(){ return {}; }); }
// people who joined with a link and wait for the owner's OK
function jnWaiting(){ return Promise.all([FS.collection("people").where("jnt", ">", "").get(), loadEditors()]).then(function(r){ return r[0].docs.map(function(d){ var z = d.data(); z._u = d.id; return z; }).filter(function(z){ var e = String(z.email || "").toLowerCase(); z.email = e;
    return e && z.jnk && e !== OWNER_EMAIL && !(LEVELS.m || {})[e] && !(LEVELS.cu || {})[e] && !EDITORS.includes(e) && !((LEVELS.rj || {})[e] >= (z.jat || 0)) && !(z.jok >= (z.jat || 0)); }).sort(function(a, b){ return (b.jat || 0) - (a.jat || 0); }); }); }
function jnGrant(z, k, o){ var e = z.email, all = MODS.map(function(m){ return m[0]; }), qr = {mgmt: o.ed ? "planner" : "yqview", view: "yqview", insp: "inspector", qa: "inspector", qc: "inspector", bc: "barcode", prodinsp: "prodinsp", accinsp: "accinsp", cust: "customer"}[k];
  return saveLevels(function(L){ delete L.rj[e]; delete L.hx[e];
      if(k === "mgmt"){ L.m[e] = o.ed ? "auth" : "qa"; L.rl[e] = o.dg || "mgr"; }
      else if(k === "view" || k === "insp" || k === "bc"){ L.m[e] = "qa"; L.rl[e] = k; if(k !== "view") L.hx[e] = all.filter(function(x){ return x !== (k === "bc" ? "scan" : "qi"); }); }
      else if(k === "cust"){ L.cu[e] = o.cu; L.m[e] = "guest"; }
      else { delete L.rl[e]; L.m[e] = k === "qc" ? "qc" : "qa"; } })
    .then(function(){ return k === "cust" && typeof custLink === "function" ? custLink(e, o.cu) : null; })
    .then(function(){ return qaUsers(true); }).then(function(){ var u = qaUserOf(e); if(!u || u.role === "admin") return; var b = {}; if(u.role !== qr) b.role = qr; if(!u.active) b.active = true; if(k === "cust") b.profile = {brands: o.cu}; if(Object.keys(b).length) return qaApi("/users/" + u.id, {method: "PUT", body: b}); }); }
function jnDecline(z){ var e = z.email; return saveLevels(function(L){ L.rj[e] = Date.now(); }).then(function(){ return qaUsers(true); }).then(function(){ var u = qaUserOf(e); if(u && u.active && u.role !== "admin") return qaApi("/users/" + u.id, {method: "PUT", body: {active: false}}); }); }
function stJoin(B){ var L = null, W = null, KM = {}, err = "";
  var api = function(path, body){ var go = function(fresh){ return qaSso(fresh).then(function(v){ return fetch("/qa/api" + path, body ? {method: "POST", headers: {authorization: "Bearer " + v.t, "content-type": "application/json"}, body: JSON.stringify(body)} : {headers: {authorization: "Bearer " + v.t}}); }).then(function(r){ if(r.status === 401 && !fresh) return go(true); return r.json().catch(function(){ return {}; }).then(function(j){ if(!r.ok) throw new Error(j.error || "QA is not reachable (" + r.status + ")"); return j; }); }); }; return go(false); };
  var load = function(){ return Promise.all([api("/invite"), jnkMap(), jnWaiting().catch(function(){ return []; })]).then(function(r){ L = (r[0].list || []).filter(function(x){ return !x.exp || x.exp > Date.now(); }); KM = r[1]; W = r[2]; err = ""; }, function(e){ L = L || []; W = W || []; err = errTxt(e); }).then(draw); };
  var kindOf = function(x){ return KM[x.tok] || JKR[x.role] || x.role; };
  var dt = function(v){ return new Date(v).toLocaleDateString("en-GB", {day: "numeric", month: "short", year: "numeric"}); };
  var copy = function(u){ var ok = function(){ toastQ("Link copied"); }; try{ navigator.clipboard.writeText(u).then(ok, function(){ prompt("Copy this link", u); }); }catch(e){ prompt("Copy this link", u); } };
  var btn = function(a, l, p, r){ return '<button type="button" ' + a + ' style="min-height:40px;border-radius:12px;padding:0 14px;font:700 13.5px Inter,sans-serif;cursor:pointer;border:1px solid ' + (p ? 'var(--g);background:var(--g);color:var(--gt)' : 'var(--bd);background:var(--pn);color:' + (r ? 'var(--r)' : 'var(--tx)')) + '">' + l + '</button>'; };
  var draw = function(){ if(!B.isConnected) return; var custs = window.YQCUST || (typeof CLIST !== "undefined" ? CLIST.map(function(w){ return w.name; }) : []);
    B.innerHTML = '<div class="sC" style="padding:14px 18px"><b style="font-size:16px">Join links</b><p class="s" style="margin:4px 0 0">Send a link to a new person. They open it and make an account. Their request comes here, and they get only that access after you press OK.</p>' + (err ? '<p style="color:var(--r);font-weight:600;margin:8px 0 0"></p>' : '') + '</div>' +
      (W && W.length ? '<div class="sC" style="padding:14px 18px;border-color:var(--g)"><b style="font-size:16px">' + W.length + (W.length === 1 ? ' request waits' : ' requests wait') + ' for your OK</b><p class="s" style="margin:4px 0 0">OK or Decline them in People › Needs your OK, together with new accounts.</p></div>' : '') +
      (L === null ? '<div class="sC" style="padding:14px 18px">Loading…</div>' : JNK.map(function(k){ var my = L.filter(function(x){ return kindOf(x) === k[0]; });
        return '<div class="sC" style="padding:14px 18px"><div style="display:flex;gap:10px;align-items:flex-start;flex-wrap:wrap"><div style="flex:1;min-width:220px"><b style="font-size:16px">' + k[2] + '</b><p class="s" style="margin:3px 0 0">' + k[3] + '</p><p style="margin:3px 0 0;font-weight:600">' + k[4] + '</p></div>' + btn('data-jnew="' + k[0] + '"', "Make a link", 1) + '</div>' +
          my.map(function(x){ var u = YQJOINURL(x.tok); return '<div class="sR"><div style="flex:1;min-width:0"><b style="overflow-wrap:anywhere;font-weight:600">' + esc(u) + '</b><span class="s" style="display:block">Made ' + esc(dt(x.at)) + ' by ' + esc(x.by || "") + ' · works until ' + esc(dt(x.exp)) + ' · used ' + (x.used || 0) + (x.max ? ' of ' + x.max : '') + ' times</span></div>' + btn('data-jcp="' + esc(u) + '"', "Copy") + (navigator.share ? btn('data-jsh="' + esc(u) + '" data-jnm="' + esc(k[2]) + '"', "Share") : '') + btn('data-jst="' + esc(x.tok) + '"', "Stop", 0, 1) + '</div>'; }).join("") + '</div>'; }).join(""));
    var pe = B.querySelector(".sC p[style*='--r']"); if(pe) pe.textContent = err;
    B.querySelectorAll("[data-jnew]").forEach(function(b){ b.onclick = function(){ var k = JNK.filter(function(x){ return x[0] === b.dataset.jnew; })[0]; b.disabled = true; b.textContent = "Making…"; api("/invite", {role: k[1], days: 30}).then(function(j){ var m = {}; m[j.tok] = k[0]; return FS.collection("meta").doc("joink").set({m: m}, {merge: true}).then(function(){ copy(YQJOINURL(j.tok)); return load(); }); }).catch(function(e){ b.disabled = false; b.textContent = "Make a link"; yqAsk(errTxt(e), {title: "The link was not made", alert: 1}); }); }; });
    B.querySelectorAll("[data-jcp]").forEach(function(b){ b.onclick = function(){ copy(b.dataset.jcp); }; });
    B.querySelectorAll("[data-jsh]").forEach(function(b){ b.onclick = function(){ navigator.share({title: "Join YQI", text: "Join YQI (" + b.dataset.jnm + ") with this link", url: b.dataset.jsh}).catch(function(){}); }; });
    B.querySelectorAll("[data-jst]").forEach(function(b){ b.onclick = function(){ yqAsk("People who already joined keep their access. New people cannot join with it.", {title: "Stop this link?", ok: "Stop link", danger: 1}).then(function(y){ if(!y) return; api("/invite/del", {tok: b.dataset.jst}).then(load).catch(function(e){ yqAsk(errTxt(e), {title: "Not stopped", alert: 1}); }); }); }; });
    var byU = function(u){ return (W || []).filter(function(z){ return z._u === u; })[0]; };
    B.querySelectorAll("[data-jok]").forEach(function(b){ b.onclick = function(){ var z = byU(b.dataset.jok), row = b.closest("[data-jw]"); if(!z) return; var o = {}; if(z.jnk === "mgmt"){ o.dg = row.querySelector("[data-jdg]").value; o.ed = true; } if(z.jnk === "cust"){ o.cu = row.querySelector("[data-jcu]").value.trim(); if(!o.cu) return yqAsk("Write which customer this buyer may see.", {title: "Which customer?", alert: 1}); }
      b.disabled = true; b.textContent = "Saving…"; jnGrant(z, z.jnk, o).then(function(){ toastQ((z.name || z.email) + " has " + jnkName(z.jnk)); return load(); }).catch(function(e){ b.disabled = false; b.textContent = "OK"; yqAsk(errTxt(e), {title: "Not saved", alert: 1}); }); }; });
    B.querySelectorAll("[data-jno]").forEach(function(b){ b.onclick = function(){ var z = byU(b.dataset.jno); if(!z) return; yqAsk((z.name || z.email) + " stays a guest (chat only) and gets no access from the link.", {title: "Decline?", ok: "Decline", danger: 1}).then(function(y){ if(!y) return; jnDecline(z).then(function(){ toastQ("Declined"); return load(); }).catch(function(e){ yqAsk(errTxt(e), {title: "Not saved", alert: 1}); }); }); }; }); };
  draw(); load(); }
// the owner is told when someone waits for an OK (nothing is given by itself any more)
var JNTOLD = 0; function yqJoinGrant(){ if(!OWNER || !FS) return; jnWaiting().then(function(W){ if(W.length > JNTOLD) toastQ(W.length + " join request" + (W.length === 1 ? "" : "s") + " waiting: Settings › People › Needs your OK"); JNTOLD = W.length; }).catch(function(){}); }
// ---------- Users: one sign-in for each production floor (21 Dec 2026). User name + password, no email. The owner sets each password here ----------
function flSlug(f){ return String(f || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "floor"; }
function stFloors(B){ var F = null, U = null, err = "", op = "", DOM = window.YQFL_DOM || "floors.yqi";
  var bt = function(a, l, p, x){ return '<button ' + (/type=/.test(a) ? '' : 'type="button" ') + a + ' style="min-height:40px;border-radius:12px;padding:0 14px;font:700 13.5px Inter,sans-serif;cursor:pointer;border:1px solid ' + (p ? 'var(--g);background:var(--g);color:var(--gt)' : 'var(--bd);background:var(--pn);color:' + (x ? 'var(--r)' : 'var(--tx)')) + '">' + l + '</button>'; };
  var floors = function(){ var n = 0; return new Promise(function(ok){ qaBoot(); var t = setInterval(function(){ var f = window.QA_OPT_FL ? QA_OPT_FL() : null; if(f || ++n > 400){ clearInterval(t); ok(f || []); } }, 150); }); };
  // users and floors load apart: the Accessories users card does not wait for the floor list (up to a minute without a One-liner)
  var load = function(){ var pu = qaUsers(true).then(function(u){ U = u || []; err = ""; }, function(e){ err = errTxt(e); U = U || []; }).then(draw), pf = (F ? Promise.resolve(F) : floors()).then(function(f){ F = f || []; }, function(){ F = F || []; }).then(draw); return Promise.all([pu, pf]); };
  var userOf = function(f){ return (U || []).filter(function(u){ return u.role === "production" && String(u.unit || "") === f; })[0] || (U || []).filter(function(u){ return String(u.username || "").toLowerCase() === flSlug(f) + "@" + DOM; })[0]; };
  // 26 Dec 2026: a floor's sign-in whose kind was changed (e.g. given QA or view access in People before 24 Dec) is not a floor user any more, so Floor sign-in refused it; Add access / Save password make it the floor's sign-in again
  var flBad = function(f, u){ return !!u && (u.role !== "production" || String(u.unit || "") !== f); }, flFix = function(f, u){ return flBad(f, u) ? {role: "production", profile: {unit: f}} : {}; };
  /* 23 Dec 2026: 5 accessories inspection users, signed in the same way (user name + password, Floor sign-in page). They do barcode and Label check; the owner sees every one in Accessories inspection */
  var ACCN = 5, aop = "", accUser = function(k){ return (U || []).filter(function(u){ return String(u.username || "").toLowerCase() === "acc-" + k + "@" + DOM; })[0]; };
  var accCard = function(){ var on = 0, rows = ""; for(var k = 1; k <= ACCN; k++){ var u = accUser(k), st = !u ? "No password yet" : u.active ? "Has access" : "Access removed"; if(u && u.active) on++;
      rows += '<div class="sR"><div><b>' + (u ? esc(u.name) : "Accessories inspection user " + k) + '</b><span class="s">User name: <b style="display:inline;font-weight:700">acc-' + k + '</b> · ' + st + '</span></div>' + (u ? (u.active ? bt('data-aca="' + k + '"', "Remove access", 0, 1) : bt('data-aca="' + k + '"', "Add access", 1)) : '') + bt('data-acp="' + k + '"', u ? "Change password" : "Set password", !u) + '</div>' +
        (aop === String(k) ? '<form class="sEd" data-acf="' + k + '">' + (u ? '' : '<label class="s">Name on the reports (the person who will use it)<input class="in" data-acn maxlength="60" value="Accessories inspector ' + k + '" aria-label="Name on the reports"></label>') + '<label class="s">New password for acc-' + k + ' (at least 6 letters or numbers)<input class="in" data-acw type="password" autocomplete="new-password" minlength="6" maxlength="64" aria-label="New password"></label><div class="sAct">' + bt('type="submit"', u ? "Save password" : "Save and give access", 1) + bt('data-acx', "Cancel") + '</div><p class="msg" role="status"></p></form>' : ''); }
    return '<div class="sC" style="padding:14px 18px"><b style="font-size:16px">Accessories inspection users</b><p class="s" style="margin:4px 0 0">5 users for accessories inspection. Each signs in with “Floor sign-in” on the YQI sign-in page (PC or phone browser) with its user name and the password you set here. They see all of Accessories inspection: Barcode inspection, Label check with the approved samples, the One-liner details and their own records. Every inspection they do is saved on the server with its PDF report, and you see all of them in Accessories inspection.</p><p style="margin:6px 0 0;font-weight:600">' + on + ' of ' + ACCN + ' with access</p></div><div class="sC">' + rows + '</div>'; };
  var accWire = function(){
    B.querySelectorAll("[data-acp]").forEach(function(b){ b.onclick = function(){ aop = aop === b.dataset.acp ? "" : b.dataset.acp; op = ""; draw(); var i = B.querySelector("form[data-acf] [data-acw]"); if(i) i.focus(); }; });
    var x = B.querySelector("[data-acx]"); if(x) x.onclick = function(){ aop = ""; draw(); };
    B.querySelectorAll("[data-aca]").forEach(function(b){ b.onclick = function(){ var k = b.dataset.aca, u = accUser(k); if(!u) return; var to = !u.active;
      (to ? Promise.resolve(true) : yqAsk(u.name + " (acc-" + k + ") is signed out at once and cannot do accessories inspections until you add access again. Its saved inspections stay.", {title: "Remove access for acc-" + k + "?", ok: "Remove access", danger: 1})).then(function(y){ if(!y) return; b.disabled = true; qaApi("/users/" + u.id, {method: "PUT", body: {active: to}}).then(function(){ toastQ(to ? "acc-" + k + " has access" : "Access removed for acc-" + k); return load(); }).catch(function(e){ b.disabled = false; yqAsk(errTxt(e), {title: "Not saved", alert: 1}); }); }); }; });
    var fm = B.querySelector("form[data-acf]"); if(fm) fm.onsubmit = function(e){ e.preventDefault(); var k = fm.dataset.acf, u = accUser(k), pw = fm.querySelector("[data-acw]").value, ni = fm.querySelector("[data-acn]"), nm = ni ? ni.value.replace(/\s+/g, " ").trim() : "", m = fm.querySelector(".msg"), sb = fm.querySelector("[type=submit]");
      if(!u && nm.length < 2){ m.className = "msg bad"; m.textContent = "Write the name for the reports."; return; }
      if(pw.length < 6){ m.className = "msg bad"; m.textContent = "Use at least 6 letters or numbers."; return; } sb.disabled = true; m.className = "msg"; m.textContent = "Saving…";
      (u ? qaApi("/users/" + u.id, {method: "PUT", body: {password: pw}}) : qaApi("/users", {method: "POST", body: {username: "acc-" + k + "@" + DOM, name: nm, role: "accinsp", password: pw, unit: "Accessories inspection"}}))
        .then(function(){ aop = ""; toastQ(u ? "Password changed for acc-" + k : "acc-" + k + " can sign in now"); return load(); }).catch(function(er){ sb.disabled = false; m.className = "msg bad"; m.textContent = errTxt(er); }); }; };
  var draw = function(){ if(!B.isConnected) return; var ae = document.activeElement, keep = null; B.querySelectorAll("form.sEd input").forEach(function(i){ var fo = i.closest("form"); if(i.value) (keep = keep || []).push({acc: fo.hasAttribute("data-acf"), k: fo.getAttribute("data-acf") || fo.getAttribute("data-flf") || "", n: i.hasAttribute("data-acn"), v: i.value, f: i === ae, c: i.selectionStart}); });
    var L = (F || []).slice(); (U || []).forEach(function(u){ if(u.role === "production" && u.unit && L.indexOf(u.unit) < 0) L.push(u.unit); }); L.sort();
    var on = L.filter(function(f){ var u = userOf(f); return u && u.active; }).length;
    B.innerHTML = '<div class="sC" style="padding:14px 18px"><b style="font-size:16px">Floor sign-ins</b><p class="s" style="margin:4px 0 0">Every production floor has its own user. It signs in with “Floor sign-in” on the YQI sign-in page, and can only offer inspections for its own floor from the One-liner. A line manager then gives each offer to a QA.</p><p class="s" style="margin:4px 0 0"><b style="display:inline">2 computers at a time:</b> a floor stays signed in on at most 2 computers. A third waits until one of them signs out; nobody is signed out by itself. Changing the floor\'s password signs it out everywhere.</p><p style="margin:6px 0 0;font-weight:600">' + (F === null ? 'Loading the floors…' : U === null ? 'Loading the users…' : L.length + ' floors · ' + on + ' with access') + '</p>' + (err ? '<p style="color:var(--r);font-weight:600;margin:6px 0 0"></p>' : '') + '</div>' +
      (F === null || U === null ? '' : '<div class="sC">' + (L.map(function(f){ var u = userOf(f), nm = u ? String(u.username).replace("@" + DOM, "") : flSlug(f), st = !u ? "No password yet" : flBad(f, u) ? "Cannot sign in as a floor yet: press Add access" : u.active ? "Has access · up to 2 computers" : "Access removed";
        return '<div class="sR"><div><b>' + esc(f) + '</b><span class="s">User name: <b style="display:inline;font-weight:700">' + esc(nm) + '</b> · ' + st + '</span></div>' + (u ? (u.active && !flBad(f, u) ? bt('data-fla="' + esc(f) + '"', "Remove access", 0, 1) : bt('data-fla="' + esc(f) + '"', "Add access", 1)) : '') + bt('data-flp="' + esc(f) + '"', u ? "Change password" : "Set password", !u) + '</div>' +
          (op === f ? '<form class="sEd" data-flf="' + esc(f) + '"><label class="s">New password for ' + esc(f) + ' (at least 6 letters or numbers)<input class="in" type="password" autocomplete="new-password" minlength="6" maxlength="64" aria-label="New password"></label><div class="sAct">' + bt('type="submit"', u ? "Save password" : "Save and give access", 1) + bt('data-flx', "Cancel") + '</div><p class="msg" role="status"></p></form>' : ''); }).join("") || '<p class="s" style="padding:12px 0">No floors in the One-liner yet. Upload a One-liner first.</p>') + '</div>' +
      (U === null ? '' : accCard()));
    var pe = B.querySelector(".sC p[style*='--r']"); if(pe) pe.textContent = err;
    B.querySelectorAll("[data-flp]").forEach(function(b){ b.onclick = function(){ op = op === b.dataset.flp ? "" : b.dataset.flp; aop = ""; draw(); var i = B.querySelector("form input"); if(i) i.focus(); }; });
    var x = B.querySelector("[data-flx]"); if(x) x.onclick = function(){ op = ""; draw(); };
    B.querySelectorAll("[data-fla]").forEach(function(b){ b.onclick = function(){ var f = b.dataset.fla, u = userOf(f); if(!u) return; var to = !u.active || flBad(f, u);
      (to ? Promise.resolve(true) : yqAsk(f + " is signed out at once and cannot offer inspections until you add access again.", {title: "Remove access for " + f + "?", ok: "Remove access", danger: 1})).then(function(y){ if(!y) return; b.disabled = true; qaApi("/users/" + u.id, {method: "PUT", body: Object.assign({active: to}, to ? flFix(f, u) : {})}).then(function(){ toastQ(to ? f + " has access" : "Access removed for " + f); return load(); }).catch(function(e){ b.disabled = false; yqAsk(errTxt(e), {title: "Not saved", alert: 1}); }); }); }; });
    var fm = B.querySelector("form[data-flf]"); if(fm) fm.onsubmit = function(e){ e.preventDefault(); var f = fm.dataset.flf, u = userOf(f), pw = fm.querySelector("input").value, m = fm.querySelector(".msg"), sb = fm.querySelector("[type=submit]");
      if(pw.length < 6){ m.className = "msg bad"; m.textContent = "Use at least 6 letters or numbers."; return; } sb.disabled = true; m.className = "msg"; m.textContent = "Saving…";
      (u ? qaApi("/users/" + u.id, {method: "PUT", body: Object.assign({password: pw}, flFix(f, u), flBad(f, u) ? {active: true} : {})}) : qaApi("/users", {method: "POST", body: {username: flSlug(f) + "@" + DOM, name: f, role: "production", password: pw, unit: f}}))
        .then(function(){ op = ""; toastQ(u ? "Password changed for " + f : f + " can sign in now"); return load(); }).catch(function(er){ sb.disabled = false; m.className = "msg bad"; m.textContent = errTxt(er); }); }; accWire();
    if(keep) keep.forEach(function(k){ var fo = null; B.querySelectorAll(k.acc ? "form[data-acf]" : "form[data-flf]").forEach(function(x){ if(x.getAttribute(k.acc ? "data-acf" : "data-flf") === k.k) fo = x; }); if(!fo) return; var i = k.n ? fo.querySelector("[data-acn]") : fo.querySelector('input[type="password"]'); if(!i) return; i.value = k.v; if(k.f){ i.focus(); try{ i.setSelectionRange(k.c, k.c); }catch(e){} } }); };
  draw(); load(); }
// ---------- Access roles: who can do what, one list for People, Join links and the phone app (22 Dec 2026). QA inspection's own role settings open below ----------
var STRM = [["Home, dashboard, Scorecard", "Edit", "View", "View", "View", "—", "—", "—", "—", "—", "—"], ["Inspections list and reports", "Edit", "Edit", "View", "View", "Own", "Own", "Own", "—", "Own floor", "Own results"], ["Book and assign inspections", "Edit", "If line manager", "If line manager", "—", "—", "—", "—", "—", "Offer, own floor", "—"], ["Product inspection (PFRI, FRI, RFRI, TPR)", "Edit", "If inspector", "If inspector", "—", "Given to them", "Phone, type Product", "—", "—", "—", "—"], ["Accessories inspection", "Edit", "If inspector", "If inspector", "—", "Given to them", "Phone, type Accessories", "—", "—", "—", "—"], ["Barcode inspection and scanning", "Edit", "View", "View", "View", "—", "Type Accessories", "—", "Phone or PC", "—", "—"], ["QC checks (cutting to packing)", "Edit", "View and sign", "View", "View", "—", "—", "Phone", "—", "—", "—"], ["Repacking", "Edit", "Edit", "View", "View", "—", "Phone", "—", "—", "Report", "—"], ["Inspection Summary, PPT, Inspection vs loading", "Edit", "Edit", "View", "View", "—", "—", "—", "—", "—", "—"], ["CAPA", "Edit", "Edit", "View", "View", "—", "—", "—", "—", "—", "—"], ["Orders and specs, Customer desk", "Edit", "Edit", "View", "View", "—", "—", "—", "—", "—", "Own customer"], ["One-liner and Workload", "Edit", "View", "View", "View", "—", "—", "—", "—", "Own floor", "—"], ["Upload center", "Edit", "Edit", "—", "—", "—", "—", "—", "—", "—", "—"], ["Data and export", "Edit", "Edit", "View", "View", "—", "—", "—", "—", "—", "—"], ["Chat, calls, meetings", "Yes", "Yes", "Yes", "Yes", "Yes", "Phone", "Phone", "—", "—", "—"], ["Altron", "Yes", "If ticked", "If ticked", "If ticked", "—", "—", "—", "—", "—", "—"], ["People, Settings, Join links", "Edit", "—", "—", "—", "—", "—", "—", "—", "—", "—"]];
function stRoles(B){ var H = ["Part of the app", "Owner", "Management + Edit", "Management", "View only", "Inspections only", "QA", "QC", "Barcode", "Floor sign-in", "Customer"];
  B.innerHTML = '<div class="sC" style="padding:14px 18px"><b style="font-size:16px">Who can do what</b><p class="s" style="margin:4px 0 0">One access per person, the same list in People, Join links and the phone app. The work inside QA inspection follows it by itself. Duties (Line manager, Inspector, Books lots, Sees activity) are switched on per person in People. Edit = can change · View = can look · Own = only their own work · — = hidden.</p></div>' +
    '<div class="sC" style="padding:0;overflow:auto"><table style="width:100%;min-width:1100px;border-collapse:collapse;font-size:13.5px"><thead><tr>' + H.map(function(h, i){ return '<th scope="col" style="text-align:left;padding:10px 12px;font-size:12.5px;color:var(--mu);border-bottom:1px solid var(--bd);background:var(--sf)' + (i ? '' : ';width:22%') + '">' + h + '</th>'; }).join("") + '</tr></thead><tbody>' +
    STRM.map(function(r){ return '<tr>' + r.map(function(c, i){ return i ? '<td style="padding:9px 12px;border-bottom:1px solid var(--bd);color:' + (c === "—" ? 'var(--mu)' : 'var(--tx)') + '">' + c + '</td>' : '<th scope="row" style="text-align:left;padding:9px 12px;border-bottom:1px solid var(--bd);font-weight:700">' + c + '</th>'; }).join("") + '</tr>'; }).join("") + '</tbody></table></div>' +
    '<div class="sC">' + stRow("Role settings in QA inspection", "What each role may open inside QA inspection, for a different job", '<button class="sB" type="button" data-rq>Open</button>') + '</div><div id="stRq"></div>';
  B.querySelector("[data-rq]").onclick = function(){ var d = B.querySelector("#stRq"); this.disabled = true; qaPage(d, "#roles"); }; }
function stTabs(s){ return s[5]; }
function stIc(k){ return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + STI[k] + '</svg>'; }
function stRow(t, s, c){ return '<div class="sR"><div><b>' + t + '</b>' + (s ? '<span class="s">' + s + '</span>' : '') + '</div>' + (c || '') + '</div>'; }
// back: the QA page to return to when Settings was opened from inside QA inspection
function stOpen(sec, tab, back){ if(!$("yqStCss")){ var st = document.createElement("style"); st.id = "yqStCss"; st.textContent = STCSS; document.head.appendChild(st); }
  var o = yqSheet("Settings", '<div class="stW"></div>', 1), W = o.querySelector(".stW"), q = "", wide = function(){ return innerWidth > 900; }; o.__st = 1; o.__stGo = function(a, b){ go(a, b); };
  if(back) setTimeout(function(){ sheetStep(o, function(){ qaOpen(back); }); }, 80);
  var cur = {s: sec || "", t: tab || ""}, go = function(s, t){ var had = !!cur.s; cur.s = s; cur.t = t || ""; q = ""; draw(); if(!had && !wide()) sheetStep(o, function(){ cur.s = cur.t = ""; draw(); }); try{ o.scrollTop = 0; }catch(e){} };
  var find = function(){ var k = q.toLowerCase().trim(), hit = function(t){ return k.split(/\s+/).every(function(w){ return t.toLowerCase().indexOf(w) >= 0; }); }, L = []; stMine().forEach(function(s){ stTabs(s).forEach(function(p){ if(hit(s[1] + " " + p[1] + " " + p[2])) L.push([s[4], p[1], s[1], s[0] + "." + p[0]]); }); }); if(OWNER) ST_QA.forEach(function(p){ if(hit(p[0] + " " + p[1])) L.push(["insp", p[0], "Inside QA inspection, Setup", "qa" + p[2]]); });
    return '<div class="sC" style="padding:8px">' + (L.map(function(x){ return '<button class="sI" type="button" data-stgo="' + x[3] + '">' + stIc(x[0]) + '<span><b>' + esc(x[1]) + '</b><small>' + x[2] + '</small></span></button>'; }).join("") || '<p class="s" style="padding:8px">Nothing found. Try “AQL”, “theme” or “password”.</p>') + '</div>'; };
  var draw = function(){ var S = stMine(), s = S.filter(function(x){ return x[0] === cur.s; })[0] || (wide() ? S[0] : null), T5 = s ? stTabs(s) : [], p = s && (T5.filter(function(x){ return x[0] === cur.t; })[0] || T5[0]); W.classList.toggle("pg", !!cur.s && !!s && !q);
    W.innerHTML = '<div class="sH"><h2>Settings</h2><input class="sQ" type="search" placeholder="Search settings, for example AQL" aria-label="Search settings"></div>' + (q ? find() : '<div class="sG"><nav class="sN" aria-label="Settings">' + S.map(function(x, i){ return (i === 1 ? '<hr>' : '') + '<button class="sI' + (s && x[0] === s[0] ? ' on' : '') + '" type="button" data-stgo="' + x[0] + '"' + (s && x[0] === s[0] ? ' aria-current="page"' : '') + '>' + stIc(x[4]) + '<span><b>' + x[1] + '</b><small>' + x[2] + '</small></span></button>'; }).join("") + (OWNER ? '<hr><button class="sI" type="button" data-stgo="qa#config-iforms">' + stIc("insp") + '<span><b>Inspection setup</b><small>Opens inside QA inspection</small></span></button>' : '') + '</nav><div class="sM">' + (s ? '<button class="sB sBk" type="button" data-stback>‹ All settings</button><h2>' + s[1] + '</h2>' + (T5.length > 1 ? '<div class="sT" role="tablist">' + T5.map(function(x){ return '<button type="button" role="tab" aria-selected="' + (x === p) + '" class="' + (x === p ? 'on' : '') + '" data-stgo="' + s[0] + '.' + x[0] + '">' + esc(x[1]) + '</button>'; }).join("") + '</div>' : '<div style="height:12px"></div>') + '<div id="stB"></div>' : '') + '</div></div>');
    var i = W.querySelector(".sQ"); i.value = q; i.oninput = function(){ q = i.value; draw(); var j = W.querySelector(".sQ"); j.focus(); try{ j.setSelectionRange(q.length, q.length); }catch(e){} };
    W.querySelectorAll("[data-stgo]").forEach(function(b){ b.onclick = function(){ var v = b.dataset.stgo; if(v.indexOf("qa#") === 0) return qaOpen(v.slice(2)); var a = v.split("."); go(a[0], a[1]); }; });
    var bk = W.querySelector("[data-stback]"); if(bk) bk.onclick = function(){ if(YQBACK.has && YQBACK.has("qi")) YQBACK.back(); else { cur.s = cur.t = ""; draw(); } };
    if(s && !q) body(W.querySelector("#stB"), s[0] + "." + p[0], p[3]); };
  var body = function(B, k, page){ if(page) return qaPage(B, page);
    if(k === "me.look"){ var zn = {small: "Small", compact: "Medium", normal: "Large"}, tn = {auto: "Auto", light: "Light", dark: "Dark"}, seg = function(a, M, v){ return '<span class="sg3" role="group">' + Object.keys(M).map(function(x){ return '<button type="button" data-' + a + '="' + x + '" class="' + (x === v ? 'on' : '') + '" aria-pressed="' + (x === v) + '">' + M[x] + '</button>'; }).join("") + '</span>'; };
      B.innerHTML = '<div class="sC">' + stRow("Theme", "Auto follows your phone or computer", seg("th", tn, yqTheme())) + (!wide() ? '' : stRow("Screen size", "How big everything is drawn on this computer", seg("zm", zn, yqZoomLvl()))) + stRow("Language", "20 languages", '<button class="sB" type="button" data-lgp>' + esc(yqLangName()) + '</button>') + '</div>';
      B.querySelectorAll("[data-th]").forEach(function(b){ b.onclick = function(){ lsSet("yqa_theme", b.dataset.th === "auto" ? "" : b.dataset.th); yqThemeApply(); o.classList.toggle("dk", yqDarkNow()); draw(); }; }); B.querySelectorAll("[data-zm]").forEach(function(b){ b.onclick = function(){ lsSet("yqi_zoom", b.dataset.zm); yqZoomApply(); draw(); }; }); B.querySelector("[data-lgp]").onclick = langPick; return; }
    if(k === "me.dev"){ var off = lsGet("yqi_off") !== "0", nat = window.YQNATIVE, bio = lsGet("yqi_bio") === "1";
      B.innerHTML = '<div class="sC">' + (nat ? (nat.bio ? stRow("Fingerprint lock", "Asked when YQI opens, and after 1 minute in the background", '<button class="sw ' + (bio ? 'on' : '') + '" type="button" role="switch" aria-checked="' + bio + '" aria-label="Fingerprint lock" data-bio></button>') : '') : stRow("Offline copy", "YQI opens and shows the saved data without internet", '<button class="sw ' + (off ? 'on' : '') + '" type="button" role="switch" aria-checked="' + off + '" aria-label="Offline copy" data-off></button>')) + stRow("Link a computer", "Open YQI on a computer by scanning its QR with this phone, no password", '<button class="sB" type="button" data-qr>Scan QR</button>') + (INSTP ? stRow("Install YQI", "Puts an icon on this device", '<button class="sB p" type="button" data-ins>Install</button>') : '') + '</div>';
      var on = function(a, f){ var b = B.querySelector(a); if(b) b.onclick = f; };
      on("[data-off]", function(){ yqAsk(off ? "YQI will stop keeping data on this device." : "YQI will keep the data you open on this device, so you can still see it without internet.", {title: off ? "Turn off offline copy?" : "Turn on offline copy?", ok: off ? "Turn off" : "Turn on"}).then(function(y){ if(!y) return; lsSet("yqi_off", off ? "0" : "1"); location.reload(); }); });
      on("[data-bio]", function(){ if(bio){ lsSet("yqi_bio", ""); return draw(); } nat.bio().then(function(){ lsSet("yqi_bio", "1"); draw(); }).catch(function(e){ if(/none/.test(String(e && e.message || e))) yqAsk("Set a fingerprint or screen lock in your phone settings first.", {title: "No fingerprint on this phone", alert: 1}); }); });
      on("[data-qr]", function(){ if(window.yqQrScan) yqQrScan(); }); on("[data-ins]", function(){ var p = INSTP; if(!p) return; p.prompt(); (p.userChoice || Promise.resolve()).then(function(){ INSTP = null; draw(); }); }); return; }
    if(k === "people.all" || k === "people.grp"){ B.innerHTML = '<div id="yqPaB" class="paW">Loading…</div>'; o.__pt = k === "people.grp" ? "grp" : "all"; return peopleAdmin(o); }
    if(k === "people.join") return stJoin(B);
    if(k === "people.users") return stFloors(B);
    if(k === "people.roles") return stRoles(B);
    if(k === "people.view") return yqVaRender(B, "");
    if(k === "act.all") return stAct(B);
    if(k === "dep.all") return stDep(B);
    if(k === "dep.ppa") return ppSettings(B);
    if(k === "cust.list") return stCust(B);
    if(k === "conn.api"){ B.innerHTML = '<div class="sC">' + stRow("API keys", "SAP and Oracle send orders and loading with a key. Who sent what is written there too", '<button class="sB p" type="button">Open API keys</button>') + '</div>'; B.querySelector("button").onclick = function(){ yqApiKeys(); }; return; }
    if(k === "page.home"){ B.innerHTML = '<div class="sC">' + stRow("Tiles, color and letters", "What shows on the Quality Intelligence dashboard, and in which order", '<button class="sB" type="button" data-a="d">Arrange</button>') + stRow("Words and logo", "Press any word on the dashboard and write over it", '<button class="sB" type="button" data-a="e">Start editing</button>') + '</div>';
      B.querySelectorAll("button").forEach(function(b){ b.onclick = function(){ var a = b.dataset.a; YQBACK.back(); setTimeout(function(){ try{ frShow(false); }catch(e){} setTimeout(function(){ if(a === "d") dashCustomize(); else editOn(); }, 350); }, 150); }; }); } };
  draw(); if(cur.s && !wide()) setTimeout(function(){ sheetStep(o, function(){ if(back) return qaOpen(back); cur.s = cur.t = ""; draw(); }); }, 90); return o; }
// a small panel over Settings (it does not close Settings)
function stPanel(title, html){ var o = $("yqSh"); if(!o || !o.__st) return yqSheet(title, html, 0); var old = o.querySelector(".stP"); if(old) old.remove(); var v = document.createElement("div"); v.className = "stP"; v.setAttribute("role", "dialog"); v.innerHTML = '<div><div class="h"><b></b><button type="button" aria-label="Close">✕</button></div>' + html + '</div>'; v.querySelector("b").textContent = title; o.appendChild(v); v.querySelector("button").onclick = function(){ v.remove(); }; v.onclick = function(e){ if(e.target === v) v.remove(); }; return v; }
// customers: add, programs, backup
function stCust(B){ B.innerHTML = '<div class="sC"><p class="s" style="padding:12px 0">Loading…</p></div>'; FS.collection("ws").get().then(function(q){ var L = q.docs.map(function(d){ return {id: d.id, x: d.data()}; }).filter(function(w){ return w.id.charAt(0) !== "_"; }).sort(function(a, b){ return String(a.x.name || a.id).localeCompare(String(b.x.name || b.id)); }), op = "";
    var draw = function(){ if(!B.isConnected) return; B.innerHTML = '<div class="sC"><form class="sR"><div><b>New customer</b><input class="in" maxlength="60" placeholder="For example Walmart" aria-label="Customer name"></div><button class="sB p" type="submit">Add</button></form>' + '</div><div id="yqMsg" class="msg" role="status"></div><div class="sC">' + L.map(function(w){ var n = esc(w.x.name || w.id); return '<div class="sR"><div><b>' + n + '</b></div><button class="sB" type="button" data-cp="' + esc(w.id) + '" aria-expanded="' + (op === w.id) + '">' + (op === w.id ? 'Close' : 'Programs and backup') + '</button></div>' + (op === w.id ? '<div class="sEd"><label class="s">Programs of this customer, one on each line<textarea rows="5" data-pg>Loading…</textarea></label><div class="sAct"><button class="sB p" type="button" data-sv>Save programs</button><button class="sB" type="button" data-qp>AQL and forms, in QA inspection</button><button class="sB" type="button" data-bk>Download backup</button><button class="sB" type="button" data-ld>Load data file</button><input type="file" accept=".json,application/json" hidden></div></div>' : ''); }).join("") + '</div>';
      B.querySelector("form").onsubmit = function(e){ e.preventDefault(); var n = B.querySelector("form input").value.trim(); if(!n) return msg("Write a customer name.", 1); var id = slug(n); if(L.some(function(w){ return w.id === id; })) return msg("This customer is already there.", 1); FS.collection("ws").doc(id).set({name: n, members: {}, created: Date.now(), by: EMAIL}).then(function(){ return FS.collection("ws").doc(id).collection("seed").doc("PROGS").set({v: ["General"]}); }).then(function(){ toastQ(n + " added"); stCust(B); }).catch(function(x){ msg(errTxt(x), 1); }); };
      B.querySelectorAll("[data-cp]").forEach(function(b){ b.onclick = function(){ op = op === b.dataset.cp ? "" : b.dataset.cp; draw(); }; });
      var w = L.filter(function(z){ return z.id === op; })[0]; if(!w) return; var T = B.querySelector("[data-pg]"), ref = FS.collection("ws").doc(w.id).collection("seed").doc("PROGS"), ok = 0, f = B.querySelector("input[type=file]"); T.disabled = true;
      ref.get().then(function(d){ T.value = ((d.exists ? dec(d.data().v) : []) || []).join("\n"); T.disabled = false; ok = 1; }).catch(function(x){ msg(errTxt(x), 1); });
      B.querySelector("[data-sv]").onclick = function(){ if(!ok) return; var v = T.value.split("\n").map(function(x){ return x.trim(); }).filter(Boolean); if(!v.length) v = ["General"]; ref.set({v: v}).then(function(){ msg("Programs saved (" + v.length + ")."); }).catch(function(x){ msg(errTxt(x), 1); }); };
      B.querySelector("[data-qp]").onclick = function(){ qaOpen("#config-progs"); }; B.querySelector("[data-bk]").onclick = function(){ backupWs(w); }; B.querySelector("[data-ld]").onclick = function(){ f.click(); }; f.onchange = function(){ if(f.files[0]) importFile(f.files[0], w); }; }; draw(); }).catch(function(e){ B.innerHTML = '<div class="sC"><p class="s" style="padding:12px 0"></p></div>'; B.querySelector("p").textContent = errTxt(e); }); }

// ---------- Deputation: who works under whom and which customer is with whom (kept in ol/_dep, staff can read it; the last lists in ol/_deph) ----------
var DEPLV = ["Head of Department", "DGM", "Sr. Manager", "Manager", "Deputy Manager", "Assistant Manager", "DQA", "Other"], DEPSH = ["HOD", "DGM", "Sr. Manager", "Manager", "DM", "AM", "DQA", "Other"], DEP = null;
function depRead(x){ x = x || {}; return {p: (x.p || []).map(function(q){ return {id: String(q.id), n: q.n || "", l: +q.l || 0, u: q.u ? String(q.u) : "", c: (q.c || []).slice(), e: q.e || ""}; }), no: (x.no || []).slice(), fl: (x.fl || []).map(function(f){ return {u: f.u || "", b: f.b || "", f: f.f || "", r: f.r || "", qa: f.qa || "", sv: f.sv || "", qc: f.qc || ""}; }), at: x.at || 0, by: x.by || ""}; }
function depLoad(force){ if(DEP && !force) return Promise.resolve(DEP); return olCol().doc("_dep").get().then(function(d){ DEP = depRead(d.exists ? d.data() : null); return DEP; }); }
function depKids(D, id){ return D.p.filter(function(q){ return q.u === id; }).sort(function(a, b){ return a.l - b.l; }); }
function depGet(D, id){ return D.p.filter(function(q){ return q.id === String(id); })[0]; }
function depAll(D, id){ return depKids(D, id).reduce(function(L, k){ return L.concat([k], depAll(D, k.id)); }, []); }
function depUp(D, q){ var L = [], s = {}; for(var x = depGet(D, q.u); x && !s[x.id]; x = depGet(D, x.u)){ s[x.id] = 1; L.push(x); } return L; }
// small spelling differences between the list and the One-liner (Penny / Penney)
function depNear(a, b, max){ if(Math.abs(a.length - b.length) > max) return false; var p = [], i, j; for(j = 0; j <= b.length; j++) p[j] = j; for(i = 1; i <= a.length; i++){ var d = p[0]; p[0] = i; for(j = 1; j <= b.length; j++){ var t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, d + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1)); d = t; } } return p[b.length] <= max; }
function depUnit(s){ var m = /\bytm\s*-?\s*(\d+)/i.exec(String(s || "")); return m ? m[1] : ""; }
// is this One-liner customer the one written in the list ("Target, J. Franco YTM 7")?
function depIs(cust, txt){ var a = ckey(cust); if(!a) return false; return String(txt || "").replace(/\bytm\s*-?\s*\d+/gi, " ").split(/[\/,()&]+/).some(function(w){ var b = ckey(w), n = Math.min(a.length, b.length); return !!b && (a === b || (n >= 4 && (a.indexOf(b) === 0 || b.indexOf(a) === 0)) || (n >= 10 ? depNear(a, b, 2) : n >= 7 && depNear(a, b, 1))); }); }
// the account manager of a customer: the nearest Manager above, else the Sr. Manager; a line with a unit (Target YTM 2) counts only for that unit
function depWho(D, cust, unit){ var un = depUnit(unit) || String(unit || "").replace(/\D/g, ""), H = []; D.p.forEach(function(q){ q.c.forEach(function(c){ if(!depIs(cust, c)) return; var cu = depUnit(c); if(cu && un && cu !== un) return; H.push({q: q, s: (cu && cu === un ? 2 : cu ? 0 : 1) * 10 - q.l}); }); }); if(!H.length) return null; H.sort(function(a, b){ return b.s - a.s; });
  var q = H[0].q, up = depUp(D, q), m = [q].concat(up).filter(function(x){ return (x.l === 2 || x.l === 3) && x.n; })[0]; return {person: q, mgr: m || null, sr: up.concat([q]).filter(function(x){ return x.l === 2 && x.n; })[0] || null}; }
// ---------- who is responsible for a floor: QA, supervisor and QC manager (shown and changed in Workload, on the floor) ----------
// "YTM2 A FF", "7B SF& C SF", "YTM1 2A" of the deputation Excel → unit, building, floor with the names Workload uses
function depFlCode(s){ var t = String(s || "").toUpperCase().replace(/\s+/g, " ").trim(), m = /^(?:YTM\s*-?\s*)?(\d)\s*(.*)$/.exec(t); if(!m) return []; var u = "YTM-" + m[1], F = {GF: "Ground", FF: "First", SF: "Second", TF: "Third"}, rest = m[2].trim(), z = /^2\s*([AB])$/.exec(rest); if(z) return [{u: u, b: "Unit 2" + z[1] + "-Building", f: ""}];
  if(/\bMN$/.test(rest)) return [{u: u, b: "", f: "", r: u + " GROUND MULTI NEEDLE"}]; return rest.split("&").map(function(p){ var x = /^([A-Z])?\s*(GF|FF|SF|TF)$/.exec(p.trim()); return x ? {u: u, b: (x[1] || "A") + "-Building", f: F[x[2]]} : null; }).filter(Boolean); }
// the floor list of the Excel (it may be on a hidden sheet): FLOOR, DQAs, Updated…, Supervision
function depFloors(X, buf){ var wb = X.read(buf, {type: "array"}), out = []; wb.SheetNames.some(function(nm){ var A = X.utils.sheet_to_json(wb.Sheets[nm], {header: 1, defval: "", raw: false}), C = null, hi = -1; A.slice(0, 15).some(function(row, i){ var K = {}; row.forEach(function(v, c){ v = String(v).trim().toLowerCase(); if(v === "floor") K.f = c; else if(/^dqa/.test(v)) K.q = c; else if(/^updated/.test(v)) K.n = c; else if(/^supervis/.test(v)) K.s = c; else if(/^qc/.test(v)) K.c = c; }); if(K.f != null && (K.q != null || K.n != null)){ C = K; hi = i; return true; } return false; }); if(!C) return false;
    var nmF = function(v){ v = String(v == null ? "" : v).replace(/\s+/g, " ").trim(); return /^(-+|not available|n\/?a|nd)$/i.test(v) ? "" : v.toLowerCase().replace(/(^|[\s&.])[a-z]/g, function(c){ return c.toUpperCase(); }); }, sv = ""; A.slice(hi + 1).forEach(function(row){ if(!String(row[C.f] || "").trim()) return; if(C.s != null && String(row[C.s] || "").trim()) sv = nmF(row[C.s]); var qa = C.n != null ? nmF(row[C.n]) : nmF(row[C.q]); depFlCode(row[C.f]).forEach(function(z){ out.push({u: z.u, b: z.b, f: z.f, r: z.r || "", qa: qa, sv: sv, qc: C.c != null ? nmF(row[C.c]) : ""}); }); }); return out.length > 0; }); return out; }
function depFlOf(pl, units){ var L = (DEP && DEP.fl) || []; return L.filter(function(e){ return e.r && (units || []).indexOf(e.r) >= 0; })[0] || L.filter(function(e){ return !e.r && e.u === pl[0] && (!e.b || e.b === pl[1]) && (!e.f || e.f === pl[2]); })[0] || null; }
// one change of the floors; nothing else of the list is touched
function depFlSave(fn, txt){ var r1 = olCol().doc("_dep"), r2 = olCol().doc("_deph"), N = null; return FS.runTransaction(function(t){ return t.get(r1).then(function(d){ return t.get(r2).then(function(h){ var D = depRead(d.exists ? d.data() : null), was = JSON.stringify({p: D.p, no: D.no, fl: D.fl}), now = Math.max(Date.now(), D.at + 1), L = (h.exists && h.data().L) || []; D.fl = fn(D.fl) || D.fl; t.set(r1, {p: D.p, no: D.no, fl: D.fl, at: now, by: EMAIL}); t.set(r2, {L: [{at: now, by: EMAIL, t: txt, s: was}].concat(L).slice(0, 25)}); D.at = now; N = D; }); }); }).then(function(){ DEP = N; yqAct("change", "Deputation", txt, [], "fl" + N.at); return N; }); }
window.YQDEP = {load: depLoad, who: depWho, is: depIs, floors: function(L, txt){ return depFlSave(function(){ return L; }, txt || "Floor list updated"); }};
// customers of the One-liner that are with nobody
function depFree(D, M){ var N = {}; Object.keys(M || {}).forEach(function(y){ var c = String((M[y] || {}).cust || "").trim(); if(c) N[c] = (N[c] || 0) + 1; }); var T = []; D.p.forEach(function(q){ T = T.concat(q.c); }); return Object.keys(N).filter(function(c){ return D.no.indexOf(c) < 0 && !T.some(function(t){ return depIs(c, t); }); }).map(function(c){ return [c, N[c]]; }).sort(function(a, b){ return b[1] - a[1]; }); }
// the Excel of the list: the first visible sheet that has Customer and Name columns; merged cells are filled down
function depXl(X, buf, old){ var wb = X.read(buf, {type: "array"}), out = null; wb.SheetNames.some(function(nm, si){ var inf = ((wb.Workbook || {}).Sheets || [])[si]; if(inf && inf.Hidden) return false; var ws = wb.Sheets[nm], R = X.utils.sheet_to_json(ws, {header: 1, defval: "", raw: false, blankrows: true}), r0 = ws["!ref"] ? X.utils.decode_range(ws["!ref"]).s : {r: 0, c: 0};
    (ws["!merges"] || []).forEach(function(m){ var v = (R[m.s.r - r0.r] || [])[m.s.c - r0.c]; for(var r = m.s.r; r <= m.e.r; r++) for(var c = m.s.c; c <= m.e.c; c++){ if(m.s.c !== m.e.c) continue; var row = R[r - r0.r]; if(row) row[c - r0.c] = v; } });
    var C = null, hi = -1; R.slice(0, 40).some(function(row, i){ var K = {}; row.forEach(function(v, c){ v = String(v).trim().toLowerCase(); var k = /^head of/.test(v) || v === "hod" ? "hod" : /^dgm|deputy general|assurance lead|^qa lead/.test(v) ? "dgm" : /^(sr|senior)\.?\s*manager/.test(v) ? "sm" : /^manager/.test(v) ? "mg" : /^customer/.test(v) ? "cu" : /^name/.test(v) ? "nm" : /^designation/.test(v) ? "ds" : ""; if(k && K[k] == null) K[k] = c; }); if(K.cu != null && K.nm != null && (K.sm != null || K.mg != null)){ C = K; hi = i; return true; } return false; }); if(!C) return false;
    var P = [], nx = 0, val = function(row, k){ var v = C[k] == null ? "" : String(row[C[k]] == null ? "" : row[C[k]]).replace(/\s+/g, " ").trim(); return /^(-+|nd|n\/?a|tbd)$/i.test(v) ? "" : v; }, op = (old && old.p) || [], mail = function(n, l){ var h = op.filter(function(q){ return q.e && q.l === l && ckey(q.n) === ckey(n); })[0]; return h ? h.e : ""; };
    var put = function(n, l, u){ var h = P.filter(function(q){ return q.l === l && q.u === u && ckey(q.n) === ckey(n); })[0]; if(!h){ h = {id: "p" + (++nx), n: n, l: l, u: u, c: [], e: n ? mail(n, l) : ""}; P.push(h); } return h; }, was = function(l){ var h = op.filter(function(q){ return q.l === l && q.n; })[0]; return h ? h.n : ""; };
    R.slice(hi + 1).forEach(function(row){ var cu = val(row, "cu").replace(/[\s,]+$/, ""), raw = C.nm == null ? "" : String(row[C.nm] || "").trim(), sm = val(row, "sm"), mg = val(row, "mg"); if(!cu && !raw) return; if(/developed by hamza/i.test(row.join(" "))) return;
      var u = put(val(row, "hod") || was(0), 0, "").id; u = put(val(row, "dgm") || was(1), 1, u).id; if(sm) u = put(sm, 2, u).id; if(mg) u = put(mg, 3, u).id;
      var ds = val(row, "ds").toLowerCase(), dl = /^(sr|senior)/.test(ds) ? 2 : /^(dm|deputy)/.test(ds) ? 4 : /^(am|assis)/.test(ds) ? 5 : /^manager/.test(ds) ? 3 : /^(d?qa|quality)/.test(ds) ? 6 : /head|hod/.test(ds) ? 0 : /dgm/.test(ds) ? 1 : 7;
      (raw ? raw.split(/\s*,\s*/) : [""]).filter(function(x, i){ return x || !i; }).forEach(function(nm){ var tg = (/\(([^)]*)\)/.exec(nm) || [])[1] || "", l = raw.indexOf(",") > 0 && tg ? (/^dm/i.test(tg) ? 4 : /^am/i.test(tg) ? 5 : /^d?qa/i.test(tg) ? 6 : dl) : dl, n = nm.replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").trim(); if(/^(-+|nd|n\/?a|tbd)$/i.test(n)) n = "";
        var top = P.filter(function(q){ return q.id === u; })[0], me = n && [top].concat(depUp({p: P}, top)).filter(function(q){ return ckey(q.n) === ckey(n) && q.l === l; })[0], h = me || put(n, l, u); if(cu && h.c.indexOf(cu) < 0) h.c.push(cu); }); });
    if(P.length > 2) out = P; return !!out; }); return out; }
var DEPCSS = ".stW .dpT{display:grid;justify-items:center}.stW .dpB{background:var(--pn);border:1px solid var(--bd);border-radius:16px;padding:3px 8px}.stW .dpL{width:2px;height:16px;background:var(--bd)}.stW .dpC{width:100%;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,235px),1fr));gap:12px;align-items:start;border-top:2px solid var(--bd);padding-top:12px}.stW .dpS{background:var(--pn);border:1px solid var(--bd);border-radius:18px;padding:8px}.stW .dpS.dpw{grid-column:1/-1}.stW .dpS>.dpN{border-bottom:1px solid var(--bd);border-radius:12px 12px 0 0;margin-bottom:6px;width:100%}.stW .dpM{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,215px),1fr));gap:10px;align-items:start}.stW .dpM>div{border:1px solid var(--bd);border-radius:14px;background:var(--sf);padding:5px}.stW .dpM .dpK{margin-left:11px;border-left:2px solid var(--bd);padding-left:3px}.stW .dpK{display:grid}.stW .dpS.dpw>.dpK{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:6px}.stW .dpK>small{padding:6px 8px 0;color:var(--mu);font-size:13px}" +
  ".stW .dpN{display:flex;gap:10px;align-items:center;text-align:left;border:1px solid transparent;background:none;color:inherit;font:inherit;border-radius:12px;padding:6px 7px;min-height:46px;min-width:0;cursor:pointer}.stW .dpN:hover{border-color:var(--g)}.stW .dpN i{flex:none;width:36px;height:36px;border-radius:50%;background:var(--gs);color:var(--g);display:grid;place-items:center;font:700 13px Inter,sans-serif}.stW .dpK .dpN i{width:30px;height:30px;font-size:11px}.stW .dpN>span{min-width:0;overflow-wrap:anywhere}.stW .dpN b{font-weight:700}.stW .dpN small{display:block;color:var(--mu);font-size:13px;line-height:1.35}.stW .dpN.dpe b{color:var(--r)}.stW .dpG{display:inline-block;font:700 11.5px Inter,sans-serif;border:1px solid var(--bd);border-radius:6px;padding:1px 7px;color:var(--mu);white-space:nowrap}.stW .dpG.dpl0,.stW .dpG.dpl1{background:var(--tx);color:var(--pn);border-color:var(--tx)}.stW .dpG.dpl2{background:var(--g);color:var(--gt);border-color:var(--g)}.stW .dpG.dpl3{background:var(--gs);color:var(--g);border-color:var(--gs)}" +
  ".stW .dpH{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0 14px}.stW .dpH input[type=search]{flex:1 1 220px;min-height:44px;border:1px solid var(--bd);border-radius:99px;background:var(--pn);color:var(--tx);padding:0 16px;font:500 16px Inter,sans-serif;min-width:0}.stW details.sC{padding:10px 16px}.stW details.sC summary{cursor:pointer;min-height:40px}.stW details.sC summary b{font-weight:700}.stW details.sC summary small{display:block;color:var(--mu);font-size:13px}.stW .dpF{display:grid;grid-template-columns:minmax(0,1.3fr) 90px minmax(0,1.5fr);gap:10px;align-items:center;border-top:1px solid var(--bd);padding:9px 0}.stW .dpF small{color:var(--mu)}.stW .dpI,.stW select.dpI{display:block;width:100%;min-height:44px;border:1px solid var(--bd);border-radius:12px;background:var(--sf);color:var(--tx);padding:0 12px;font:500 16px Inter,sans-serif;margin:5px 0 0}.stW.dpP{display:grid;gap:14px}.stW.dpP label{font-weight:700;font-size:14px}.stW .dpX{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.stW .dpX button{min-height:38px;border:1px solid var(--bd);border-radius:99px;background:var(--sf);color:var(--tx);padding:0 13px;font:600 13.5px Inter,sans-serif;cursor:pointer}.stW .dpA{background:var(--gs);border-radius:12px;padding:11px 13px;font-size:14px}.stW .dpA b{font-weight:700}@media(max-width:700px){.stW .dpF{grid-template-columns:minmax(0,1fr) auto}.stW .dpF select{grid-column:1/-1;margin:0!important}}";
function stDep(B){ if(!$("yqDpCss")){ var st = document.createElement("style"); st.id = "yqDpCss"; st.textContent = DEPCSS; document.head.appendChild(st); }
  var D = null, M = null, q = "", openF = 0, openN = 0, pn = null, PE = []; B.innerHTML = '<div class="sC"><p class="s" style="padding:12px 0">Loading…</p></div>';
  var nm = function(x){ return x.n || "Name not added"; }, clone = function(){ return depRead(JSON.parse(JSON.stringify(D))); }, err = function(e){ toastQ(errTxt(e)); };
  // every change: the old list goes to the history, the new one is saved; a change made on another device meanwhile is not lost
  var SQ = Promise.resolve(), bad = 0, left = 0, at0 = 0; var save = function(N, txt, then){ var was = D, run = ++left && bad; D = DEP = N; draw(); if(then) then();
    SQ = SQ.then(function(){ if(run !== bad) return; var now = Math.max(Date.now(), at0 + 1), r1 = olCol().doc("_dep"), r2 = olCol().doc("_deph");
      return FS.runTransaction(function(t){ return t.get(r1).then(function(d){ return t.get(r2).then(function(h){ if((d.exists ? d.data().at || 0 : 0) !== at0){ var e = new Error("This list was changed on another device. The new one is shown now, please do it again."); e.dep = 1; throw e; } var L = (h.exists && h.data().L) || []; if(was.p.length || L.length) L = [{at: now, by: EMAIL, t: txt, s: JSON.stringify({p: was.p, no: was.no, fl: was.fl})}].concat(L).slice(0, 25); t.set(r1, {p: N.p, no: N.no, fl: N.fl, at: now, by: EMAIL}); if(L.length) t.set(r2, {L: L}); }); }); })
        .then(function(){ at0 = N.at = now; N.by = EMAIL; yqAct("change", "Deputation", txt, [], "dep" + now); }, function(e){ bad++; return depLoad(1).then(function(x){ D = x; at0 = x.at; }, function(){ D = DEP = was; }).then(function(){ if(pn) pn.remove(); err(e); }); }); }).then(function(){ left--; if(!left){ if(pn && pn.isConnected){ var m = B.querySelector("[data-sv]"); if(m) m.textContent = ""; } else if(!B.contains(document.activeElement) || !document.activeElement.matches("input,select")) draw(); else { var k = B.querySelector("[data-sv]"); if(k) k.textContent = ""; } } }); };
  var who = function(x, n){ var c = x.c.slice(0, n || 3).map(esc).join(" · ") + (x.c.length > (n || 3) ? " +" + (x.c.length - (n || 3)) : ""); return '<button type="button" class="dpN' + (x.n ? '' : ' dpe') + '" data-dp="' + esc(x.id) + '"><i>' + (x.n ? esc(accIni(x.n)) : "?") + '</i><span><b>' + esc(nm(x)) + '</b> <span class="dpG dpl' + x.l + '">' + DEPSH[x.l] + '</span>' + (c ? '<small>' + c + '</small>' : '') + '</span></button>'; };
  var opts = function(sel, ex, from){ return DEPLV.map(function(t, l){ if(l < (from || 0)) return ""; var L = D.p.filter(function(x){ return x.l === l && (x.n || x.id === sel) && (ex || []).indexOf(x.id) < 0; }); return L.length ? '<optgroup label="' + t + '">' + L.map(function(x){ var u = depGet(D, x.u); return '<option value="' + esc(x.id) + '"' + (x.id === sel ? ' selected' : '') + '>' + esc(nm(x)) + (l > 3 && u ? ' (under ' + esc(nm(u)) + ')' : '') + '</option>'; }).join("") + '</optgroup>' : ""; }).join(""); };
  var chart = function(){ var roots = D.p.filter(function(x){ return !x.u || !depGet(D, x.u); }), line = [], rest = []; var go = function(L){ L.forEach(function(x){ if(x.l < 2){ line.push(x); go(depKids(D, x.id)); } else rest.push(x); }); }; go(roots); rest.sort(function(a, b){ return a.l - b.l || depAll(D, b.id).length - depAll(D, a.id).length; }); line.sort(function(a, b){ return a.l - b.l; });
    return '<div class="dpT">' + line.map(function(x){ return '<div class="dpB">' + who(x) + '</div><span class="dpL"></span>'; }).join("") + '<div class="dpC">' + rest.map(function(s){ var K = depKids(D, s.id), m = K.filter(function(x){ return depKids(D, x.id).length; }), o = K.filter(function(x){ return !depKids(D, x.id).length; }); return '<section class="dpS' + (m.length > 1 ? ' dpw' : '') + '">' + who(s) + (m.length ? '<div class="dpM">' + m.map(function(x){ return '<div>' + who(x) + '<div class="dpK">' + depAll(D, x.id).map(function(y){ return who(y); }).join("") + '</div></div>'; }).join("") + '</div>' : '') + (o.length ? '<div class="dpK">' + (m.length ? '<small>Directly under ' + esc(nm(s)) + '</small>' : '') + o.map(function(y){ return who(y); }).join("") + '</div>' : '') + '</section>'; }).join("") + '</div></div>'; };
  var find = function(){ var k = q.toLowerCase().trim(), L = D.p.filter(function(x){ return (x.n + " " + x.c.join(" ") + " " + DEPLV[x.l] + " " + DEPSH[x.l]).toLowerCase().indexOf(k) >= 0; }); return '<div class="sC"><p class="s">' + L.length + ' found</p>' + L.map(function(x){ return '<div class="sR"><div>' + who(x, 9) + '<span class="s" style="padding-left:9px">' + depUp(D, x).reverse().map(function(u){ return esc(nm(u)); }).join(" › ") + '</span></div></div>'; }).join("") + '</div>'; };
  var free = function(){ if(!M) return ""; var F = depFree(D, M), h = F.length ? '<details class="sC" data-fr="f"' + (openF ? ' open' : '') + ' style="border-color:var(--r)"><summary><b>' + F.length + (F.length === 1 ? ' customer is' : ' customers are') + ' with nobody</b><small>' + F.slice(0, 8).map(function(x){ return esc(x[0]); }).join(", ") + (F.length > 8 ? ' and ' + (F.length - 8) + ' more' : '') + '</small></summary>' + F.map(function(x){ return '<div class="dpF"><b>' + esc(x[0]) + '</b><small>' + x[1] + (x[1] === 1 ? ' order' : ' orders') + '</small><select class="dpI" data-gv="' + esc(x[0]) + '" aria-label="Give ' + esc(x[0]) + ' to"><option value="">Give to…</option><option value="-">Not needed</option>' + opts("", [], 2) + '</select></div>'; }).join("") + '</details>' : "";
    return h + (D.no.length ? '<details class="sC" data-fr="n"' + (openN ? ' open' : '') + '><summary><b>' + D.no.length + ' not needed</b><small>' + D.no.map(esc).join(", ") + '</small></summary>' + D.no.map(function(x){ return '<div class="sR"><div><b>' + esc(x) + '</b></div><button class="sB" type="button" data-nb="' + esc(x) + '">Bring back</button></div>'; }).join("") + '</details>' : ""); };
  var draw = function(){ if(!B.isConnected) return; var n = D.p.filter(function(x){ return x.n; }).length, ac = document.activeElement && document.activeElement.matches && document.activeElement.matches("[data-dq]");
    B.innerHTML = (D.p.length ? '<p class="s" style="margin:4px 0 0">' + n + ' places filled' + (D.at ? ' · changed ' + dxWhen(D.at) : '') + '. Press a name to change it. <b data-sv role="status">' + (left ? 'Saving…' : '') + '</b></p>' : '') + '<div class="dpH">' + (D.p.length ? '<input type="search" data-dq placeholder="Search name or customer" aria-label="Search name or customer">' : '') + '<button class="sB' + (D.p.length ? '' : ' p') + '" type="button" data-up>Upload new list</button>' + (D.p.length ? '<button class="sB" type="button" data-dl>Excel</button>' : '<button class="sB" type="button" data-st>Start empty</button>') + '<button class="sB" type="button" data-hs>History</button><input type="file" accept=".xlsx,.xls,.csv" hidden></div>' + (D.p.length ? free() + (q.trim() ? find() : chart()) : '<div class="sC"><p style="margin:12px 0">No list yet. Upload the deputation Excel. It needs the columns Sr. Manager, Manager, Customer, Name and Designation.</p></div>');
    var i = B.querySelector("[data-dq]"), f = B.querySelector("input[type=file]"), on = function(s, fn){ B.querySelectorAll(s).forEach(function(b){ b.onclick = function(){ fn(b); }; }); };
    if(i){ i.value = q; i.oninput = function(){ q = i.value; draw(); }; if(ac){ i.focus(); try{ i.setSelectionRange(q.length, q.length); }catch(e){} } }
    on("[data-dp]", function(b){ panel(b.dataset.dp); }); on("[data-up]", function(){ f.click(); }); on("[data-hs]", hist); on("[data-dl]", xl); on("[data-st]", function(){ var N = clone(); N.p = [{id: "p1", n: "", l: 0, u: "", c: [], e: ""}, {id: "p2", n: "", l: 1, u: "p1", c: [], e: ""}]; save(N, "List started"); }); on("[data-nb]", function(b){ var N = clone(); N.no = N.no.filter(function(x){ return x !== b.dataset.nb; }); save(N, b.dataset.nb + " brought back"); });
    B.querySelectorAll("details").forEach(function(d){ d.ontoggle = function(){ if(d.dataset.fr === "f") openF = d.open; else openN = d.open; }; });
    B.querySelectorAll("[data-gv]").forEach(function(s){ s.onchange = function(){ var c = s.dataset.gv, N = clone(); if(!s.value) return; if(s.value === "-"){ N.no.push(c); return save(N, c + ": not needed"); } var x = depGet(N, s.value); x.c.push(c); save(N, c + " given to " + nm(x)); }; });
    f.onchange = function(){ var z = f.files[0]; f.value = ""; if(z) upload(z); }; };
  var upload = function(z){ toastQ("Reading the file…"); Promise.all([needXlsx(), z.arrayBuffer()]).then(function(a){ var P = depXl(a[0], a[1], D), FL = depFloors(a[0], a[1]); if(!P) throw new Error("This file has no list. It needs the columns Sr. Manager, Manager, Customer, Name and Designation."); var C = {}; P.forEach(function(x){ x.c.forEach(function(c){ C[c] = 1; }); }); return yqAsk(P.filter(function(x){ return x.n; }).length + " places and " + Object.keys(C).length + " customers are in this file." + (D.p.length ? " It replaces the list you see now. The old one stays in History." : ""), {title: D.p.length ? "Replace the list?" : "Use this list?", ok: D.p.length ? "Replace" : "Use it"}).then(function(y){ if(!y) return; var N = clone(); N.p = P; if(FL.length) N.fl = FL.map(function(f){ var o = D.fl.filter(function(z){ return z.u === f.u && z.b === f.b && z.f === f.f && z.r === f.r; })[0]; if(o && !f.qc) f.qc = o.qc; return f; }).concat(D.fl.filter(function(z){ return !FL.some(function(f){ return z.u === f.u && z.b === f.b && z.f === f.f && z.r === f.r; }); })); save(N, "New list uploaded: " + z.name, function(){ toastQ("New list saved"); }); }); }).catch(err); };
  var xl = function(){ var T = [["Head of Department", "DGM", "Sr. Manager", "Manager", "Customer/Floor", "Name", "Designation"]]; D.p.filter(function(x){ return x.l > 3 || x.c.length || (x.l > 1 && !depKids(D, x.id).length); }).forEach(function(x){ var U = [x].concat(depUp(D, x)), at = function(l){ var h = U.filter(function(u){ return u.l === l; })[0]; return h ? h.n : ""; }; (x.c.length ? x.c : [""]).forEach(function(c){ T.push([at(0), at(1), at(2) || "-", at(3) || "-", c, x.n || "ND", DEPSH[x.l]]); }); }); yqAoaDl("YQI_Deputation_" + ymd(new Date()), T, "Deputation"); };
  var hist = function(){ var v = stPanel("History", '<div class="stW dpP"><p class="s">Loading…</p></div>'), W = v.querySelector(".dpP"); olCol().doc("_deph").get().then(function(h){ var L = (h.exists && h.data().L) || []; W.innerHTML = L.length ? L.map(function(x, i){ return '<div class="sR"><div><b>' + esc(x.t) + '</b><span class="s">' + dxWhen(x.at) + ' · ' + esc(String(x.by || "").split("@")[0]) + '</span></div><button class="sB" type="button" data-hb="' + i + '">Undo to before this</button></div>'; }).join("") : '<p class="s">Nothing changed yet.</p>';
      W.querySelectorAll("[data-hb]").forEach(function(b){ b.onclick = function(){ var x = L[+b.dataset.hb]; yqAsk("The list becomes as it was before “" + x.t + "”.", {title: "Bring the old list back?", ok: "Bring back"}).then(function(y){ if(!y) return; var N = depRead(JSON.parse(x.s)); save(N, "Old list brought back (" + dxWhen(x.at) + ")", function(){ v.remove(); }); }); }; }); }, function(e){ W.textContent = errTxt(e); }); };
  var panel = function(id){ var x = depGet(D, id); if(!x) return; var kids = depAll(D, x.id), v = pn = stPanel(nm(x), '<div class="stW dpP"></div>'), W = v.querySelector(".dpP"), F = M ? depFree(D, M) : [], up = depUp(D, x), mg = [x].concat(up).filter(function(u){ return u.l === 2 || u.l === 3; })[0], CU = []; kids.concat([x]).forEach(function(k){ k.c.forEach(function(c){ if(CU.indexOf(c) < 0) CU.push(c); }); });
    W.innerHTML = '<label>Name<input class="dpI" data-f="n" maxlength="60" placeholder="Write the name"></label><label>Level<select class="dpI" data-f="l">' + DEPLV.map(function(t, i){ return '<option value="' + i + '"' + (i === x.l ? ' selected' : '') + '>' + t + '</option>'; }).join("") + '</select></label>' + (x.u ? '<label>Works under<select class="dpI" data-f="u">' + opts(x.u, [x.id].concat(kids.map(function(k){ return k.id; }))) + '</select></label>' : '') + (kids.length && x.u ? '<p class="s" style="margin:-8px 0 0">' + kids.length + (kids.length === 1 ? ' person' : ' people') + ' below move along.</p>' : '') +
      '<label>YQI account<select class="dpI" data-f="e"><option value="">Not linked</option>' + PE.map(function(p){ return '<option value="' + esc(p[0]) + '"' + (p[0] === x.e ? ' selected' : '') + '>' + esc(p[1]) + '</option>'; }).join("") + (x.e && !PE.some(function(p){ return p[0] === x.e; }) ? '<option selected value="' + esc(x.e) + '">' + esc(x.e) + '</option>' : '') + '</select></label>' +
      '<div><b style="font-size:14px">Customers</b><div class="dpX">' + (x.c.map(function(c, i){ return '<button type="button" data-rc="' + i + '" aria-label="Take ' + esc(c) + ' away">' + esc(c) + ' ✕</button>'; }).join("") || '<span class="s">' + (CU.length ? 'Through the people below: ' + CU.map(esc).join(", ") : 'None yet') + '</span>') + '</div><form style="display:flex;gap:8px"><input class="dpI" style="margin:0" data-ac list="dpCl" maxlength="80" placeholder="Add a customer" aria-label="Add a customer"><button class="sB" type="submit">Add</button><datalist id="dpCl">' + F.map(function(f){ return '<option value="' + esc(f[0]) + '">'; }).join("") + '</datalist></form></div>' +
      (mg ? '<div class="dpA">Account manager for ' + (mg === x ? 'these customers' : 'the customers of this person') + ': <b>' + esc(nm(mg)) + '</b>, ' + DEPLV[mg.l] + '.</div>' : '') + '<div class="sAct"><button class="sB p" type="button" data-ad>Add a person under</button>' + (x.u ? '<button class="sB" type="button" data-rm>Remove</button>' : '') + '</div>';
    var again = function(i){ return function(){ v.remove(); panel(i || x.id); }; }, n = W.querySelector("[data-f=n]"); n.value = x.n; if(!x.n) n.focus();
    W.querySelectorAll("[data-f]").forEach(function(el){ el.onchange = function(){ var k = el.dataset.f, val = el.value.trim(), N = clone(), y = depGet(N, x.id), u = k === "u" && depGet(N, val), old = nm(x); if(k === "l") y.l = +val; else y[k] = val; save(N, k === "n" ? (x.n ? old + " is now " + (val || "empty") : DEPLV[x.l] + " added: " + val) : k === "l" ? old + ": " + DEPLV[x.l] + " → " + DEPLV[+val] : k === "u" ? old + " is now under " + nm(u) : old + (val ? ": YQI account linked" : ": YQI account taken off"), again()); }; });
    W.querySelector("form").onsubmit = function(e){ e.preventDefault(); var c = W.querySelector("[data-ac]").value.replace(/\s+/g, " ").trim(); if(!c || x.c.indexOf(c) >= 0) return; var N = clone(); depGet(N, x.id).c.push(c); N.no = N.no.filter(function(z){ return z !== c; }); save(N, c + " given to " + nm(x), again()); };
    W.querySelectorAll("[data-rc]").forEach(function(b){ b.onclick = function(){ var N = clone(), c = depGet(N, x.id).c.splice(+b.dataset.rc, 1)[0]; save(N, c + " taken from " + nm(x), again()); }; });
    W.querySelector("[data-ad]").onclick = function(){ var N = clone(), id = "p" + Date.now().toString(36); N.p.push({id: id, n: "", l: x.l < 3 ? x.l + 1 : Math.max(6, Math.min(7, x.l + 1)), u: x.id, c: [], e: ""}); save(N, "New place under " + nm(x), again(id)); };
    var rm = W.querySelector("[data-rm]"); if(rm) rm.onclick = function(){ var K = depKids(D, x.id).length; yqAsk((K ? K + (K === 1 ? " person moves" : " people move") + " one level up. " : "") + (x.c.length ? "Customers " + x.c.join(", ") + " are then with nobody. " : "") + "You can bring this back from History.", {title: "Remove " + nm(x) + "?", ok: "Remove"}).then(function(y){ if(!y) return; var N = clone(); N.p.forEach(function(k){ if(k.u === x.id) k.u = x.u; }); N.p = N.p.filter(function(k){ return k.id !== x.id; }); save(N, nm(x) + " removed", function(){ v.remove(); }); }); }; };
  depLoad(1).then(function(x){ D = x; at0 = x.at; draw(); olLoad().then(function(m){ M = m || {}; if(!pn || !pn.isConnected) draw(); }, function(){}); FS.collection("people").get().then(function(s){ var S = {}; s.docs.forEach(function(d){ var z = d.data(), e = String(z.email || "").toLowerCase(); if(e && !S[e] && lvOf(e) !== "guest"){ S[e] = 1; PE.push([e, (z.name || e.split("@")[0]) + " · " + e]); } }); PE.sort(function(a, b){ return a[1].localeCompare(b[1]); }); }, function(){}); }, function(e){ B.innerHTML = '<div class="sC"><p class="s" style="padding:12px 0"></p></div>'; B.querySelector("p").textContent = errTxt(e); }); }

// ---------- the Guide in other languages: kept on YQI's server, made once by the owner's app when a text is new ----------
var GTX = {}, GTNM = {"ur-Arab": "Urdu written in Urdu script", "zh-CN": "Simplified Chinese"};
window.YQGTX = function(l, all){ if(GTX[l]) return Promise.resolve(GTX[l]); var key = "yqi_gt_" + l, post = function(b){ return yqTok().then(function(t){ return fetch("/api/gt", {method: "POST", headers: {authorization: "Bearer " + t, "content-type": "application/json"}, body: JSON.stringify(b)}); }).then(function(r){ return r.json().then(function(j){ if(!r.ok) throw new Error(j.error || "Not reachable"); return j; }); }); }, lack = function(m){ return (all || []).filter(function(x){ return !m[x]; }); };
  return post({l: l}).then(function(j){ var m = j.m || {}; if(!OWNER || !window.YQAI || !lack(m).length) return m;
      var nm = GTNM[l] || (YQLANGS.filter(function(x){ return x[0] === l; })[0] || [])[1] || l, part = function(){ var L = lack(m).slice(0, 30); if(!L.length) return m; return YQAI("You translate the help guide of a quality app for a home-textile factory into " + nm + ". Simple words that a floor worker understands, short sentences, polite orders. Keep these as they are: QA, AQL, CAPA, PO, FRI, PFRI, RFRI, POM, DCL, YQI, API, Oracle, SAP, IT, names of buttons and menus that the text tells to press or open (Offer, Assign, Submit, Mark place, Approve, Re-Inspect, Reject, Users, Configuration, API Keys, Purchase Orders, Add from File, Offered by floors, Inspections), and numbers. Reply with ONE JSON array of strings only: the same count and order as given.", JSON.stringify(L)).then(function(t){ var a = JSON.parse(String(t).slice(String(t).indexOf("["), String(t).lastIndexOf("]") + 1)); if(!Array.isArray(a) || a.length !== L.length) throw new Error("count"); var p = {}; L.forEach(function(x, i){ p[x] = String(a[i] || "").trim(); m[x] = p[x] || x; }); return post({l: l, put: p}); }).then(part); };
      return part().catch(function(){ return m; }); }).then(function(m){ if(lack(m).length > (all || []).length / 4) throw new Error("not ready"); if(!lack(m).length) GTX[l] = m; lsSet(key, JSON.stringify(m)); return m; }, function(e){ try{ var o = JSON.parse(lsGet(key) || "null"); if(o) return o; }catch(x){} throw e; }); };
window.YQGTL = function(){ return [["en", "English"], ["ur", "Roman Urdu"], ["ur-Arab", "اردو"]].concat(YQLANGS.filter(function(x){ return x[0] !== "en" && x[0] !== "ur"; }).map(function(x){ return [x[0], x[2]]; })); };

// ---------- Activity: who did what, for the owner and the people he switched on ----------
var ACF = null, ACLAST = null, ACOP = {add: ["Added", "g"], change: ["Changed", "b"], "delete": ["Deleted", "r"], upload: ["Uploaded", "g"], download: ["Downloaded", "n"], access: ["Access", "o"], open: ["Opened app", "n"]};
function actAgo(t){ var m = Math.round((Date.now() - t) / 60000); return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.floor(m / 60) + " h ago" : m < 2880 ? "yesterday" : dxWhen(t); }
function acLevels(old){ try{ var N = LEVELS, E = {}, DU = {somos: "Books and offers lots", lead: "Line manager", insp: "Inspector", log: "Sees the activity"}; [old.m, N.m, old.du, N.du, old.cu, N.cu, old.rl, N.rl, old.hx, N.hx].forEach(function(o){ Object.keys(o || {}).forEach(function(k){ E[k] = 1; }); }); (old.mg || []).concat(N.mg || []).forEach(function(k){ E[k] = 1; });
    var lv = function(L, e){ var k = (L.rl || {})[e] || (L.m || {})[e]; return k ? LVN[k] || k : "No access"; };
    Object.keys(E).forEach(function(e){ var L = []; if(lv(old, e) !== lv(N, e)) L.push("Access: " + lv(old, e) + " → " + lv(N, e)); Object.keys(DU).forEach(function(d){ var a = ((old.du || {})[e] || []).indexOf(d) >= 0, b = ((N.du || {})[e] || []).indexOf(d) >= 0; if(a !== b) L.push(DU[d] + ": " + (b ? "on" : "off")); }); if((old.mg || []).indexOf(e) >= 0 !== (N.mg || []).indexOf(e) >= 0) L.push("Management: " + ((N.mg || []).indexOf(e) >= 0 ? "on" : "off")); if(((old.cu || {})[e] || "") !== ((N.cu || {})[e] || "")) L.push("Customer: " + ((old.cu || {})[e] || "none") + " → " + ((N.cu || {})[e] || "none")); if(JSON.stringify((old.hx || {})[e] || []) !== JSON.stringify((N.hx || {})[e] || [])) L.push("What this person can open was changed"); if(L.length) yqAct("access", "People", e, L, e); }); }catch(x){} }
setTimeout(function acLast(){ if(AUTH && AUTH.currentUser && actCan() && navigator.onLine !== false) acPost({get: {last: 1}}).then(function(j){ ACLAST = j.row; try{ if(typeof frUpdate === "function") frUpdate(); }catch(e){} }, function(){}); setTimeout(acLast, 5 * 60000); }, 8000);
function stAct(B){ var F = {em: "", nm: "", sec: "", op: "", from: "", q: ""}, R = [], more = false, W = {people: [], secs: []}, ld = 1, er = "", no = 0, T0 = null; if(ACF){ F.em = ACF.em; F.nm = ACF.nm; ACF = null; }
  if(!$("yqActCss")){ var st = document.createElement("style"); st.id = "yqActCss"; st.textContent = ".stW .acF{display:grid;grid-template-columns:minmax(0,2fr) repeat(4,minmax(0,1fr));gap:8px;margin:12px 0}.stW .acF input,.stW .acF select{min-height:44px;width:100%;min-width:0;border:1px solid var(--bd);border-radius:12px;background:var(--pn);color:var(--tx);padding:0 12px;font:500 15px Inter,sans-serif}.stW .acF option{color:#15200f;background:#fff}.stW .acD{font:700 13px Inter,sans-serif;color:var(--mu);margin:16px 4px 6px}.stW .acL{background:var(--pn);border:1px solid var(--bd);border-radius:18px;padding:4px 8px}.stW .acR{display:grid;grid-template-columns:38px minmax(130px,200px) 104px minmax(0,1fr) auto;gap:12px;align-items:center;width:100%;border:0;border-top:1px solid var(--bd);background:none;color:var(--tx);text-align:left;font:inherit;padding:10px 8px;cursor:pointer;min-height:56px}.stW .acR:first-child{border-top:0}.stW .acR:hover{background:var(--sf)}.stW .acR b{font-weight:700;overflow-wrap:anywhere}.stW .acR small{display:block;color:var(--mu);font-size:13px;overflow-wrap:anywhere}.stW .acA{width:38px;height:38px;border-radius:50%;background:#24502f;color:#fff;display:grid;place-items:center;font:700 13px Inter,sans-serif}.acT{display:inline-block;border-radius:99px;padding:3px 11px;font:700 12.5px/1.4 Inter,sans-serif;justify-self:start;white-space:nowrap}.acT.g{background:#e0f2d6;color:#1f6410}.acT.b{background:#dcebfb;color:#114e86}.acT.r{background:#fbdedc;color:#98201a}.acT.o{background:#fbecc9;color:#744c00}.acT.n{background:#e8ece4;color:#46533f}#yqSh.dk .acT.g{background:#16301f;color:#7fe6a0}#yqSh.dk .acT.b{background:#13293f;color:#9ccbfa}#yqSh.dk .acT.r{background:#3d1a18;color:#ffaaa4}#yqSh.dk .acT.o{background:#392b0d;color:#f3cc78}#yqSh.dk .acT.n{background:#222e26;color:#b9c8b6}.stW .acR time{color:var(--mu);font-size:13px;white-space:nowrap}.stP .acK{list-style:none;margin:0;padding:0}.stP .acK li{padding:9px 0;border-top:1px solid rgba(127,140,120,.28);overflow-wrap:anywhere}.stP .acK li:first-child{border-top:0}@media(max-width:900px){.stW .acF{grid-template-columns:1fr 1fr}.stW .acF input{grid-column:1/-1}.stW .acR{grid-template-columns:38px minmax(0,1fr) auto;gap:3px 10px}.stW .acA{grid-row:1/3;align-self:start}.stW .acW{grid-column:2/4;grid-row:2}.stW .acR time{display:none}.stW .acR .acM{display:inline!important}.stW .acT{grid-column:3;grid-row:1}}.stW .acM{display:none!important}@media(max-width:900px){.stW .acM{display:inline!important}}"; document.head.appendChild(st); }
  var d0 = new Date(); d0.setHours(0, 0, 0, 0); var FR = {"": "Any day", d1: "Today", d7: "Last 7 days", d30: "Last 30 days"}, fr = {d1: +d0, d7: +d0 - 6 * 864e5, d30: +d0 - 29 * 864e5};
  var sel = function(k, lb, M){ return '<select data-f="' + k + '" aria-label="' + lb + '">' + M.map(function(x){ return '<option value="' + esc(x[0]) + '"' + (F[k] === x[0] ? " selected" : "") + '>' + esc(x[1]) + '</option>'; }).join("") + '</select>'; };
  var hm = function(t){ var d = new Date(t); return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); }, day = function(t){ var d = new Date(t), k = d.toDateString(); return k === new Date().toDateString() ? "Today" : k === new Date(Date.now() - 864e5).toDateString() ? "Yesterday" : d.toLocaleDateString("en-GB", {weekday: "long", day: "numeric", month: "long", year: "numeric"}); };
  var bars = function(){ var P = W.people.map(function(p){ return [p.em, p.nm || p.em]; }); if(F.em && !P.some(function(p){ return p[0] === F.em; })) P.unshift([F.em, F.nm || F.em]); var S = W.secs.slice(); if(F.sec && S.indexOf(F.sec) < 0) S.push(F.sec);
    B.querySelector(".acF").innerHTML = '<input type="search" placeholder="Search YTM, PO, file or name" aria-label="Search the activity" value="' + esc(F.q) + '">' + sel("em", "Person", [["", "Everyone"]].concat(P)) + sel("op", "What was done", [["", "All actions"]].concat(Object.keys(ACOP).map(function(k){ return [k, ACOP[k][0]]; }))) + sel("sec", "Part of the app", [["", "Whole app"]].concat(S.map(function(s){ return [s, s]; }))) + sel("from", "Days", Object.keys(FR).map(function(k){ return [k, FR[k]]; }));
    B.querySelectorAll("[data-f]").forEach(function(s){ s.onchange = function(){ F[s.dataset.f] = s.value; load(); }; }); var i = B.querySelector(".acF input"); i.oninput = function(){ F.q = i.value; clearTimeout(T0); T0 = setTimeout(load, 350); }; };
  var list = function(){ var h = "", D = ""; R.forEach(function(x, i){ var k = day(x.at), c = (x.more || "").split("\n").filter(Boolean), o = ACOP[x.op] || [x.op, "n"], nm = x.nm || x.em.split("@")[0]; if(k !== D){ h += (D ? '</div>' : '') + '<div class="acD">' + k + '</div><div class="acL">'; D = k; }
      h += '<button type="button" class="acR" data-i="' + i + '"><span class="acA">' + esc(accIni(nm)) + '</span><b>' + esc(nm) + '<small class="acM"> · ' + hm(x.at) + '</small></b><span class="acT ' + o[1] + '">' + o[0] + '</span><span class="acW"><b>' + esc(x.sec) + '</b>' + (x.txt ? ' · ' + esc(x.txt) : '') + (c.length ? '<small>' + esc(c.slice(0, 2).join(" · ")) + (c.length > 2 ? ' · +' + (c.length - 2) + ' more' : '') + '</small>' : '') + '</span><time>' + hm(x.at) + '</time></button>'; }); if(D) h += '</div>';
    var z = B.querySelector(".acB"); if(!z) return; z.innerHTML = er ? '<div class="sC"><p class="s" style="padding:12px 0" role="alert">' + esc(er) + '</p></div>' : h ? h + (more ? '<div style="text-align:center;margin:14px"><button class="sB" type="button" data-mo>' + (ld ? 'Loading…' : 'Show older') + '</button></div>' : '') : '<div class="sC"><p class="s" style="padding:12px 0">' + (ld ? 'Loading…' : F.q || F.em || F.op || F.sec || F.from ? 'Nothing matches these filters.' : 'Nothing is written yet. From now on every change shows here.') + '</p></div>' + (OWNER && !ld && !more && !er && !F.q && !F.em && !F.op && !F.sec && !F.from ? '<div style="text-align:center;margin:14px"><button class="sB" type="button" data-ol>Before 20 December 2026</button></div>' : '');
    z.querySelectorAll("[data-i]").forEach(function(b){ b.onclick = function(){ one(R[+b.dataset.i]); }; }); var ol = z.querySelector("[data-ol]"); if(ol) ol.onclick = auditView; var m = z.querySelector("[data-mo]"); if(m) m.onclick = function(){ var y = R[R.length - 1]; if(!ld) load({at: y.at, id: y.id}); }; };
  var one = function(x){ var c = (x.more || "").split("\n").filter(Boolean), nm = x.nm || x.em.split("@")[0], v = stPanel((ACOP[x.op] || [x.op])[0] + ": " + x.sec, '<div class="stW" style="margin:0"><div class="sC">' + stRow("Who", "<span data-a></span>", "") + stRow("When", dxWhen(x.at) + (x.first && x.at - x.first > 60000 ? ", started " + hm(x.first) : ""), "") + (x.txt ? stRow("What", "<span data-b></span>", "") : "") + (x.n > 1 ? stRow(x.ref === "many" || x.op === "upload" ? "Records" : "Saved", x.ref === "many" || x.op === "upload" ? Number(x.n).toLocaleString() : x.n + " times", "") : "") + (x.dev ? stRow("Device", esc(x.dev), "") : "") + '</div>' + (c.length ? '<div class="sC"><ul class="acK">' + c.map(function(l){ return '<li>' + esc(l) + '</li>'; }).join("") + '</ul></div>' : '') + '<button class="sB" type="button" data-all>Everything by this person</button></div>');
    v.querySelector("[data-a]").textContent = nm + " · " + x.em; var b = v.querySelector("[data-b]"); if(b) b.textContent = x.txt; v.querySelector("[data-all]").onclick = function(){ v.remove(); F = {em: x.em, nm: nm, sec: "", op: "", from: "", q: ""}; bars(); load(); }; };
  var load = function(a){ var my = ++no, g = {em: F.em, sec: F.sec, op: F.op, q: F.q, from: fr[F.from] || 0}; if(a){ g.at = a.at; g.id = a.id; } else { R = []; more = false; } ld = 1; er = ""; list(); acPost({get: g}).then(function(j){ if(my !== no) return; R = R.concat(j.rows || []); more = !!j.more; ld = 0; list(); }, function(e){ if(my !== no) return; ld = 0; if(a) toastQ(errTxt(e)); else er = errTxt(e); list(); }); };
  B.innerHTML = '<div class="s">Chat is not listed here.</div><div class="acF"></div><div class="acB"></div>'; bars(); acFlush(); setTimeout(load, 250); acPost({get: {who: 1}}).then(function(j){ W = j; var i = B.querySelector(".acF input"); if(B.isConnected && i !== document.activeElement) bars(); }, function(){}); }

// ---------- People: what a person does in QA inspection follows the access given here ----------
var QAU = null;
function qaApi(path, opt, again){ opt = opt || {}; return qaSso(!!again).then(function(v){ return fetch("/qa/api" + path, {method: opt.method || "GET", headers: {authorization: "Bearer " + v.t, "content-type": "application/json"}, body: opt.body ? JSON.stringify(opt.body) : undefined}); }).then(function(r){ if(r.status === 401 && !again) return qaApi(path, opt, 1); return r.json().catch(function(){ return {}; }).then(function(j){ if(!r.ok) throw new Error(j.error || "QA did not answer (" + r.status + ")"); return j; }); }); }
function qaUsers(force){ return QAU && !force ? Promise.resolve(QAU) : qaApi("/users").then(function(L){ QAU = L; return L; }); }
function qaUserOf(em){ em = String(em || "").toLowerCase(); var h = function(k){ return (QAU || []).filter(function(u){ return String(u[k] || "").toLowerCase() === em; })[0]; }; return em ? h("yqi") || h("username") || h("email") : null; }
// same rule as the server (yqSso): the access in YQI gives the work in QA inspection
// 22 Dec 2026: QA (phone app) and Inspections only are inspectors, Barcode only is barcode. Before, every "qa" level became
// View only, so a QA's phone showed only barcode scanning and an inspection assigned on the web never appeared there.
function qaMapLv(L, em){ var l = (L.m || {})[em] || "", d = (L.du || {})[em] || [], r = (L.rl || {})[em] || "";
  if(l === "auth" || RANK[r] || r === "head" || (L.mg || []).indexOf(em) >= 0 || d.indexOf("lead") >= 0 || d.indexOf("somos") >= 0) return "planner"; /* 23 Dec 2026: all Management create, assign and perform */
  if(l === "qc") return "inspector";
  if(l === "qa") return !r || r === "insp" ? "inspector" : r === "bc" ? "barcode" : "yqview";
  return l && l !== "guest" ? "yqview" : (L.cu || {})[em] ? "customer" : ""; }
// owner's PC, once per opening: a QA account that the old rule left on View only gets the work its access gives (only View only is
// changed, and only to QA or Barcode only; any other choice made in QA inspection stays)
var QAFIX = 0;
function qaRoleFix(){ if(!OWNER || QAFIX) return; QAFIX = 1;
  // 23 Dec 2026: Management always has edit (everything except owner work); everyone with a QA kind gets a QA account at once,
  // so they can be given inspections before they open QA themselves; View only left by the old rule gets the work its access gives
  var isMg = function(L, em){ var r = (L.rl || {})[em] || ""; return RANK[r] || r === "head" || (L.mg || []).indexOf(em) >= 0; };
  var needEd = Object.keys(LEVELS.m || {}).filter(function(em){ return em !== OWNER_EMAIL && isMg(LEVELS, em) && LEVELS.m[em] !== "auth"; });
  var p0 = needEd.length ? saveLevels(function(L){ needEd.forEach(function(em){ L.m[em] = "auth"; }); }).catch(function(){}) : Promise.resolve();
  var NM = {}; var p1 = FS.collection("people").get().then(function(q){ q.docs.forEach(function(d){ var x = d.data() || {}; if(x.email) NM[String(x.email).toLowerCase()] = x.name || ""; }); }).catch(function(){});
  Promise.all([p0, p1, qaUsers(true)]).then(function(){ var E = {}; [LEVELS.m, LEVELS.du].forEach(function(o){ Object.keys(o || {}).forEach(function(k){ E[k] = 1; }); });
    return Object.keys(E).filter(function(em){ return em !== OWNER_EMAIL; }).reduce(function(p, em){ return p.then(function(n){ var u = qaUserOf(em), r = qaMapLv(LEVELS, em);
      if(!r || r === "customer") return n;
      if(!u) return qaApi("/users/yqi", {method: "POST", body: {email: em, name: NM[em] || em.split("@")[0], role: r}}).then(function(){ return n + 1; }, function(){ return n; });
      if(u.role === r || u.role === "admin" || u.role === "production" || u.role === "customer") return n;
      if(!(u.role === "yqview" || (r === "planner" && (u.role === "inspector" || u.role === "barcode")))) return n;
      return qaApi("/users/" + u.id, {method: "PUT", body: {role: r}}).then(function(){ u.role = r; return n + 1; }, function(){ return n; }); }); }, Promise.resolve(0)); })
  .then(function(n){ if(n){ toastQ(n + (n === 1 ? " person" : " people") + " can now be given inspections"); qaUsers(true); } }, function(){ QAFIX = 0; }); }
var loadEditorsQa0 = loadEditors; loadEditors = function(){ return loadEditorsQa0.apply(this, arguments).then(function(r){ if(OWNER) setTimeout(qaRoleFix, 5000); return r; }); };
var QARN = {admin: "Admin", planner: "Quality management", inspector: "QA", yqview: "View only", production: "Production", customer: "Customer", barcode: "Barcode only", prodinsp: "Product inspector", accinsp: "Accessories inspector"};
function qaRoleSync(old){ var E = {}; [old.m, LEVELS.m, old.du, LEVELS.du, old.cu, LEVELS.cu].forEach(function(o){ Object.keys(o || {}).forEach(function(k){ E[k] = 1; }); }); var C = Object.keys(E).filter(function(e){ return e !== OWNER_EMAIL && qaMapLv(old, e) !== qaMapLv(LEVELS, e); }); if(!C.length) return Promise.resolve(0);
  return qaUsers(true).then(function(){ return C.reduce(function(p, em){ return p.then(function(n){ var u = qaUserOf(em), r = qaMapLv(LEVELS, em); if(!u || u.role === "admin" || u.role === "production") return n; var b = r ? {role: r, active: true} : {active: false}; return qaApi("/users/" + u.id, {method: "PUT", body: b}).then(function(){ if(r) u.role = r; u.active = !!r; return n + 1; }); }); }, Promise.resolve(0)); }); }
var saveLevelsQa0 = saveLevels; saveLevels = function(fn){ var old = null; return Promise.resolve(LVRDY).then(function(){ old = JSON.parse(JSON.stringify(LEVELS)); return saveLevelsQa0(fn); }).then(function(r){ acLevels(old); return qaRoleSync(old).then(function(n){ if(n) toastQ("Saved for YQI and QA inspection"); return r; }, function(e){ yqAsk("The access is saved in YQI. QA inspection did not take it: " + errTxt(e) + "\nOpen the person and choose the work there.", {title: "QA inspection not updated", alert: 1}); return r; }); }); };
function qaUserRows(u){ var R = Object.keys(QARN).filter(function(k){ return k !== "admin"; }); if(R.indexOf(u.role) < 0 && u.role !== "admin") R.push(u.role);
  return '<div class="sC">' + (u.role === "admin" ? stRow("Work in QA inspection", "Admin: everything", "") : stRow("Work in QA inspection", "Follows the access. Change it only for a different job", '<select data-qr aria-label="Work in QA inspection">' + R.map(function(k){ return '<option value="' + esc(k) + '"' + (k === u.role ? " selected" : "") + '>' + esc(QARN[k] || k) + '</option>'; }).join("") + '</select>')) + stRow("Phone for QA", u.blocked ? "Blocked: tried to open QA on another phone" : u.phone ? "1 phone is in use" : "No phone yet", u.phone || u.blocked ? '<button class="sB" type="button" data-qf>' + (u.blocked ? "Unblock" : "Allow a new phone") + '</button>' : '') + (u.role === "admin" ? '' : stRow("QA inspection", u.active ? "This person can open it" : "Switched off", '<button class="sw ' + (u.active ? 'on' : '') + '" type="button" role="switch" aria-checked="' + !!u.active + '" aria-label="QA inspection on or off" data-qc></button>')) + '</div>'; }
function qaUserWire(v, u, done){ var put = function(b){ var m = v.querySelector(".msg"); m.className = "msg"; m.textContent = "Saving…"; return qaApi("/users/" + u.id, {method: "PUT", body: b}).then(function(){ return qaUsers(true); }).then(function(){ toastQ("Saved"); done(); }).catch(function(e){ m.className = "msg bad"; m.textContent = errTxt(e); }); };
  var s = v.querySelector("[data-qr]"); if(s) s.onchange = function(){ put({role: s.value}); }; var f = v.querySelector("[data-qf]"); if(f) f.onclick = function(){ put({freePhone: true}); }; var a = v.querySelector("[data-qc]"); if(a) a.onclick = function(){ put({active: !u.active}); }; }
// accounts that were made inside QA inspection and have no YQI email yet
// floor sign-ins and accessories users (user@floors.yqi) live in People › Floor sign-ins, never in "Needs your OK"
function qaIsFloorUser(u){ var d = "@" + String(window.YQFL_DOM || "floors.yqi").toLowerCase(); return [u.username, u.email].some(function(e){ e = String(e || "").toLowerCase(); return e.length > d.length && e.slice(-d.length) === d; }); }
function qaLoose(all){ return (QAU || []).filter(function(u){ return !u.pending && !qaIsFloorUser(u) && ![u.yqi, u.username, u.email].some(function(e){ e = String(e || "").toLowerCase(); return e && e in all; }); }); }
// ---------- My account: opens from the name on the home page (who is signed in, details, photo, sign out) ----------
var ACCSS = "#yqAcc{position:fixed;inset:0;z-index:2147482400;background:rgba(8,16,6,.42);-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px);overflow:auto;animation:accF .18s;font:14px/1.45 Inter,Manrope,'Segoe UI',Arial,sans-serif;--pn:#fff;--tx:#15200f;--mu:#56654e;--bd:#dde5d6;--sf:#f2f6ee;--g:#2a7d12;--gt:#fff;--gs:#e6f3dc;--r:#c4302b}#yqAcc.dk{--pn:#111a16;--tx:#e9f1ec;--mu:#9aac93;--bd:#23312a;--sf:#0c1310;--g:#5fe08a;--gt:#06140b;--gs:#16301f;--r:#ff8a8a}@keyframes accF{from{opacity:0}}@keyframes accU{from{opacity:0;transform:translateY(14px)}}" +
  "#yqAcc *{box-sizing:border-box}#yqAcc .acB{position:relative;background:var(--pn);color:var(--tx);border:1px solid var(--bd);border-radius:24px;box-shadow:0 30px 80px -30px rgba(0,0,0,.55);overflow:hidden;animation:accU .22s;width:min(440px,calc(100vw - 24px));margin:24px 24px 24px auto}#yqAcc.b .acB{width:min(680px,calc(100vw - 24px));margin:min(9vh,80px) auto 24px}" +
  "#yqAcc .acX{position:absolute;right:12px;top:12px;width:40px;height:40px;border-radius:50%;border:0;background:rgba(0,0,0,.32);color:#fff;font:700 18px Inter,sans-serif;cursor:pointer;z-index:2}#yqAcc .acC{height:92px;background:linear-gradient(120deg,#12351a,#2a7d12 60%,#7fb83a);background-size:cover;background-position:center}#yqAcc.b .acC{height:128px}" +
  "#yqAcc .acH{display:flex;gap:16px;align-items:flex-end;padding:0 20px;margin-top:-46px}#yqAcc .acP{position:relative;flex:none;width:104px;height:104px;border-radius:50%;border:4px solid var(--pn);background:#1f4a16;color:#fff;padding:0;cursor:pointer;display:grid;place-items:center;font:800 34px 'Inter Tight',Inter,sans-serif}#yqAcc .acP img{position:absolute;inset:0;width:100%;height:100%;border-radius:50%;object-fit:cover;display:block}#yqAcc.b .acP{width:124px;height:124px}#yqAcc .acP i{position:absolute;right:-2px;bottom:2px;width:34px;height:34px;border-radius:50%;background:var(--g);color:var(--gt);border:3px solid var(--pn);display:grid;place-items:center}#yqAcc svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}" +
  "#yqAcc .acPa[hidden]{display:none}#yqAcc .acPa:not([hidden]){display:flex;gap:8px;flex-wrap:wrap;padding-bottom:4px}#yqAcc .acN{padding:12px 20px 0}#yqAcc .acN h2{margin:0;font:800 23px/1.2 'Inter Tight',Inter,sans-serif;letter-spacing:-.3px;overflow-wrap:anywhere}#yqAcc .acN p{margin:3px 0 0;color:var(--mu);overflow-wrap:anywhere}#yqAcc .acT{display:inline-flex;margin-top:9px;background:var(--gs);color:var(--g);border-radius:99px;padding:5px 12px;font:700 13px Inter,sans-serif}" +
  "#yqAcc button.b1,#yqAcc button.b2{min-height:40px;border-radius:12px;padding:0 14px;font:700 13.5px Inter,sans-serif;cursor:pointer;display:inline-flex;align-items:center;gap:7px;border:1px solid var(--bd);background:var(--pn);color:var(--tx)}#yqAcc button.b1{background:var(--g);border-color:var(--g);color:var(--gt)}#yqAcc button.b2:hover{border-color:var(--g)}#yqAcc button.rd{color:var(--r)}#yqAcc button:focus-visible,#yqAcc input:focus-visible{outline:2px solid var(--g);outline-offset:2px}#yqAcc button[disabled]{opacity:.55}" +
  "#yqAcc .acL{margin:16px 20px 0;display:grid;grid-template-columns:1fr;border:1px solid var(--bd);border-radius:16px;overflow:hidden}#yqAcc .acL div{display:grid;grid-template-columns:128px minmax(0,1fr);gap:10px;padding:9px 14px;border-top:1px solid var(--bd)}#yqAcc .acL div:first-child{border-top:0}#yqAcc .acL span{color:var(--mu)}#yqAcc .acL b{font-weight:700;overflow-wrap:anywhere}#yqAcc.b .acL{grid-template-columns:1fr 1fr}#yqAcc.b .acL div{grid-template-columns:1fr;gap:1px}#yqAcc.b .acL div:nth-child(2){border-top:0}#yqAcc.b .acL div:nth-child(even){border-left:1px solid var(--bd)}" +
  "#yqAcc .acF{margin:16px 20px 0;display:grid;grid-template-columns:1fr 1fr;gap:10px 12px}#yqAcc .acF label{display:grid;gap:4px;font:700 13px Inter,sans-serif;color:var(--mu)}#yqAcc .acF .w{grid-column:1/-1}#yqAcc .acF input{width:100%;min-height:44px;border:1px solid var(--bd);border-radius:12px;background:var(--sf);color:var(--tx);padding:8px 12px;font:500 16px Inter,sans-serif}#yqAcc .acE{grid-column:1/-1;color:var(--r);font-weight:600;min-height:20px}#yqAcc .acG{display:flex;gap:8px;flex-wrap:wrap;padding:16px 20px 20px}#yqAcc .sp{flex:1}" +
  "#yqPic{position:fixed;inset:0;z-index:2147483500;background:rgba(0,0,0,.95);display:flex;flex-direction:column;color:#fff;font:600 15px Inter,Manrope,sans-serif;animation:accF .15s}#yqPic header{display:flex;align-items:center;gap:12px;padding:max(10px,env(safe-area-inset-top)) 16px 10px}#yqPic header b{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#yqPic button{width:46px;height:46px;border-radius:50%;border:0;background:rgba(255,255,255,.16);color:#fff;font:700 19px Inter,sans-serif;cursor:pointer}#yqPic main{flex:1;min-height:0;display:grid;place-items:center;padding:0 8px max(12px,env(safe-area-inset-bottom));cursor:zoom-out}#yqPic img{width:100%;height:100%;object-fit:contain;min-height:0;display:block}" +
  "#yqFront .yf-meB{all:unset;box-sizing:border-box;display:flex;gap:12px;align-items:center;flex:1;min-width:0;cursor:pointer;border-radius:16px;padding:6px 8px;margin:-6px 0 -6px -8px;transition:background .15s}#yqFront .yf-meB:hover{background:rgba(127,160,110,.16)}#yqFront .yf-meB:focus-visible{outline:2px solid var(--lime)}#yqFront .yf-meB>span:last-child{min-width:0;flex:1}#yqFront .yf-meB small{display:block}#yqFront .yf-av{color:#fff;overflow:hidden;position:relative}#yqFront .yf-av img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}" +
  "@media(max-width:560px){#yqAcc .acH{gap:10px}#yqAcc .acPa:not([hidden]){flex-wrap:nowrap}#yqAcc .acPa button{padding:0 12px;white-space:nowrap}#yqAcc .acPa svg{display:none}#yqAcc.b .acP{width:104px;height:104px}#yqAcc .acB,#yqAcc.b .acB{width:auto;margin:12px 10px}#yqAcc .acF{grid-template-columns:1fr}#yqAcc.b .acL{grid-template-columns:1fr}#yqAcc.b .acL div{grid-template-columns:118px minmax(0,1fr);border-left:0!important;border-top:1px solid var(--bd)!important}#yqAcc.b .acL div:first-child{border-top:0!important}#yqAcc .acL div{grid-template-columns:112px minmax(0,1fr)}}@media(prefers-reduced-motion:reduce){#yqAcc,#yqAcc .acB,#yqPic{animation:none}}";
var ACI = {cam: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>'};
function accMe(){ try{ return (window.YQCHAT && YQCHAT.me && YQCHAT.me()) || {}; }catch(e){ return {}; } }
function accIni(n){ return String(n || "?").split(/[\s.]+/).map(function(w){ return w.charAt(0); }).join("").slice(0, 2).toUpperCase(); }
function accRole(){ return OWNER ? "Owner · full access" : lvName(EMAIL); }
function accCss(){ if(!$("yqAccCss")){ var s = document.createElement("style"); s.id = "yqAccCss"; s.textContent = ACCSS; document.head.appendChild(s); } }
// the round picture next to the name on the home page
function accPaint(){ var a = FRONTEL && FRONTEL.querySelector("#yfAv"); if(!a) return; var me = accMe(); if(me.pt && a.dataset.p !== me.pt){ a.dataset.p = me.pt; a.innerHTML = '<img alt="">'; a.firstChild.src = me.pt; } else if(!me.pt && a.dataset.p !== "-" + frName()){ a.dataset.p = "-" + frName(); a.textContent = accIni(frName()); } }
window.yqMeOn = function(){ try{ accPaint(); var n = FRONTEL && FRONTEL.querySelector("#yfNm"); if(n) n.textContent = frName(); var o = $("yqAcc"); if(o && !o.__ed && !o.__bz) o.__draw(); }catch(e){} };
// any picture on the whole screen: press it, ✕, Esc or the back button closes it
window.yqPicFull = function(src, title, full){ accCss(); var o = $("yqPic"); if(o) o.remove(); o = document.createElement("div"); o.id = "yqPic"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", title || "Photo"); o.innerHTML = '<header><b></b><button type="button" aria-label="Close">✕</button></header><main><img alt=""></main>'; o.querySelector("b").textContent = title || ""; o.querySelector("img").src = src || ""; document.body.appendChild(o);
  var off = function(){ document.removeEventListener("keydown", k, true); o.remove(); }, shut = function(){ if(window.YQBACK && YQBACK.has("pic")) YQBACK.back(); else off(); }, k = function(e){ if(e.key === "Escape"){ e.stopPropagation(); shut(); } }; document.addEventListener("keydown", k, true); if(window.YQBACK) YQBACK.push(off, "pic");
  o.querySelector("button").onclick = shut; o.querySelector("main").onclick = shut; o.querySelector("button").focus(); if(full) Promise.resolve(full).then(function(u){ if(u && o.isConnected) o.querySelector("img").src = u; }).catch(function(){}); };
function accOpen(){ accCss(); var old = $("yqAcc"); if(old) old.remove(); var o = document.createElement("div"); o.id = "yqAcc"; o.className = (yqDarkNow() ? "dk " : "") + (lsGet("yqi_acc") || "a"); o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "My account"); document.body.appendChild(o);
  var off = function(){ document.removeEventListener("keydown", k); o.remove(); }, shut = function(){ if(window.YQBACK && YQBACK.has("acc")) YQBACK.back(); else off(); }, k = function(e){ if(e.key === "Escape" && !$("yqPic") && !document.querySelector(".ycCrop")) shut(); }; document.addEventListener("keydown", k); if(window.YQBACK) YQBACK.push(off, "acc"); o.onclick = function(e){ if(e.target === o && !o.__ed) shut(); };
  var dt = function(v){ var d = new Date(+v || v); return !v || isNaN(d) ? "" : d.toLocaleString("en-GB", {day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"}); };
  var run = function(p, ok){ o.__bz = 1; return p.then(function(r){ o.__bz = 0; if(r !== false){ o.__ed = 0; if(ok) toastQ(ok); } if(o.isConnected) o.__draw(); accPaint(); yqMeOn(); }).catch(function(e){ o.__bz = 0; var x = o.querySelector(".acE"); if(x){ x.textContent = errTxt(e); var sb = o.querySelector("[data-a=save]"); if(sb) sb.disabled = false; } else toastQ(errTxt(e)); }); };
  o.__draw = function(){ var me = accMe(), u = (AUTH && AUTH.currentUser) || {}, m = u.metadata || {}, nm = me.name || frName(), pv = (u.providerData || []).map(function(p){ return p && p.providerId === "google.com" ? "Google" : p && p.providerId === "password" ? "Email and password" : ""; }).filter(Boolean).join(", "), ch = !!(window.YQCHAT && YQCHAT.saveMe), seen = MODS.filter(function(x){ return !modOff(x[0]); }).length;
    var R = [["Department", me.dept || "Not added"], ["Unit", me.unit || "Not added"], ["Designation", me.about || "Not added"], ["Employee no.", me.emp && me.emp.code || ""], ["Phone", me.phone || ""], ["Username", me.uname ? "@" + me.uname : ""], ["Sign-in method", pv], ["This sign-in", dt(m.lastSignInTime)], ["Account made", dt(m.creationTime)], ["Open to you", OWNER ? "" : seen < MODS.length ? seen + " of " + MODS.length + " sections" : ""], ["YQI version", window.YQI_VER]].filter(function(r){ return r[1]; });
    o.innerHTML = '<div class="acB"><button class="acX" type="button" data-a="x" aria-label="Close">✕</button><div class="acC"></div><div class="acH"><button class="acP" type="button" data-a="pic" aria-label="' + (me.pt ? "See my photo on the whole screen" : "Add a photo") + '">' + (me.pt ? '<img alt="">' : esc(accIni(nm))) + (me.pt ? '' : '<i>' + ACI.cam + '</i>') + '</button><div class="acPa"' + (o.__ed ? ' hidden' : '') + '><button class="b2" type="button" data-a="add">' + ACI.cam + (me.pt ? 'Change photo' : 'Add photo') + '</button>' + (me.pt ? '<button class="b2 rd" type="button" data-a="rm">Remove</button>' : '') + '</div></div>' +
      '<div class="acN"><h2></h2><p>Signed in as <b>' + esc(EMAIL) + '</b></p><span class="acT">' + esc(accRole()) + '</span></div>' +
      (o.__ed ? '<form class="acF"><label class="w">Full name<input name="name" maxlength="40" required value="' + esc(nm) + '"></label><label>Department<input name="dept" maxlength="40" value="' + esc(me.dept || "") + '" placeholder="QA, Stitching, Planning"></label><label>Unit<input name="unit" maxlength="40" value="' + esc(me.unit || "") + '" placeholder="YTM-7 Third Floor"></label><label>Designation<input name="about" maxlength="120" value="' + esc(me.about || "") + '" placeholder="Assistant Manager"></label><label>Phone<input name="phone" type="tel" maxlength="20" value="' + esc(me.phone || "") + '" placeholder="03xx xxxxxxx"></label><div class="acE" role="alert"></div></form><div class="acG"><button class="b1" type="button" data-a="save">Save</button><button class="b2" type="button" data-a="cancel">Cancel</button></div>' :
        '<div class="acL">' + R.map(function(r){ return '<div><span>' + r[0] + '</span><b>' + esc(r[1]) + '</b></div>'; }).join("") + '</div><div class="acG">' + (ch ? '<button class="b1" type="button" data-a="edit">Edit details</button>' : '') + '<button class="b2" type="button" data-a="lock">Lock app</button>' + (EMAIL === OWNER_EMAIL && !window.YQVAON ? '<button class="b2" type="button" data-a="va">View as a team</button>' : '') + '<span class="sp"></span><button class="b2 rd" type="button" data-a="out">Sign out</button></div>') + '<input type="file" accept="image/*" hidden></div>';
    o.querySelector("h2").textContent = nm; if(me.pt) o.querySelector(".acP img").src = me.pt; if(me.cvt) o.querySelector(".acC").style.backgroundImage = 'url("' + me.cvt + '")';
    var f = o.querySelector("input[type=file]"), fm = o.querySelector("form"); f.onchange = function(){ var x = f.files[0]; f.value = ""; if(!x) return; if(!/^image\//.test(x.type)){ toastQ("Choose a picture."); return; } var p = YQCHAT.setPhoto(x, frName()); p.then(function(){ if(o.isConnected && !o.__ed) o.__draw(); accPaint(); toastQ("Photo saved"); }, function(e){ toastQ("Could not save the photo: " + errTxt(e)); }); };
    var save = function(){ var d = {}; ["name", "dept", "unit", "about", "phone"].forEach(function(z){ d[z] = fm.elements[z].value.trim(); }); if(d.name.length < 2){ o.querySelector(".acE").textContent = "Write your name."; return; } o.querySelector("[data-a=save]").disabled = true; run(YQCHAT.saveMe(d), "Details saved"); };
    if(fm) fm.onsubmit = function(e){ e.preventDefault(); save(); };
    o.querySelectorAll("[data-a]").forEach(function(b){ b.onclick = function(){ var a = b.dataset.a;
      if(a === "x") shut(); else if(o.__ed && a === "pic" && !me.pt) return; else if(a === "add" || (a === "pic" && !me.pt)){ if(!ch) return toastQ("Still loading. Try again in a moment."); f.click(); }
      else if(a === "pic") yqPicFull(me.pt, nm, me.ph && YQCHAT.fileUrl(me.ph)); else if(a === "rm") yqAsk("", {title: "Remove your photo?", ok: "Remove", danger: 1}).then(function(y){ if(y) run(YQCHAT.rmPhoto(), "Photo removed"); });
      else if(a === "edit"){ o.__ed = 1; o.__draw(); o.querySelector("form input").focus(); } else if(a === "cancel"){ o.__ed = 0; o.__draw(); } else if(a === "save") save();
      else if(a === "lock"){ shut(); setTimeout(pinStart, 80); } else if(a === "va"){ shut(); setTimeout(function(){ yqVaPick(""); }, 120); } else if(a === "out") yqAsk("You can sign in again with " + EMAIL + " or another account.", {title: "Sign out?", ok: "Sign out"}).then(function(y){ if(y) AUTH.signOut().then(function(){ location.reload(); }); }); }; }); };
  o.__draw(); o.querySelector(".acX").focus(); }
window.YQMENAME = function(){ try{ return frName(); }catch(e){ return ""; } };
window.yqSaveBlob = saveBlob;
window.yqScanCode = yqScanCode; window.yqLoadJs = loadJs;
window.yqIsAuth = function(){ try{ return !!(OWNER || ISED || LV === "auth"); }catch(e){ return false; } };

// ===== API: SAP / Oracle send orders and loading (the program pushes; YQI puts it in) =====
var YAPI = "/api/v1/", APIBUSY = 0, APILAST = 0;
function yqApiCall(path, opt){ opt = opt || {}; return yqTok().then(function(t){ var h = {authorization: "Bearer " + t}; if(opt.body) h["content-type"] = "application/json"; return fetch(YAPI + path, {method: opt.method || "GET", headers: h, body: opt.body ? JSON.stringify(opt.body) : undefined}); }).then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){ if(!r.ok || !j.ok) throw new Error((j.error && j.error.message) || ("HTTP " + r.status)); return j; }); }); }
function apiCanPull(){ return !!(FS && EMAIL && (OWNER || (ISED && /@yunustextile\.com$/.test(EMAIL)))); } // only people who may write the One-liner and loading pull the API inbox (a view-only device marked items as failed)
async function apiLoad(it){ var rows = it.body || [], who = "API · " + it.keyname; var by = {}; rows.forEach(function(r){ var m = r.date.slice(0, 7); (by[m] = by[m] || []).push({d: r.date, gp: r.gate_pass, cu: r.customer, ec: "", vh: r.vehicle, cn: r.container_no, sl: r.seal_no, ct: r.cartons, pl: r.pallets, cbm: r.cbm, ti: r.in_time, to: r.out_time, ind: "", oud: "", fe: r.form_e, y: (String(r.ytm).match(/\d{1,5}/g) || []).map(function(y){ return String(+y); }).join(","), yr: r.ytm, po: r.po, lp: r.loading_point, sh: "API", lq: r.quantity == null ? "" : r.quantity, ld: [r.design, r.size, r.set].filter(Boolean).join(" / "), cty: r.container_type || ""}); });
    var n = 0; for(var m in by){ var ref = LDCOL().doc("r_" + m), d = await ref.get(), old = d.exists ? (d.data().rows || []) : [], k2 = function(x){ return x.d + "|" + String(x.cn || "").toUpperCase().replace(/\s/g, "") + "|" + x.y; }, nk = {}; by[m].forEach(function(x){ nk[k2(x)] = 1; });
      var all = old.filter(function(x){ return !nk[k2(x)]; }).concat(by[m]); await ref.set({mo: m, rows: all, file: d.exists && d.data().file ? d.data().file : who, by: EMAIL, upd: Date.now(), api: who}); n += by[m].length; }
    try{ LDR = null; LDP = null; yqDataPing("is", "loading (" + n + " loads)", who); }catch(e){} return n + " container loads saved"; }
// orders (IOC) and production from every waiting item go in together: each changed YTM is written once
async function apiOl(items){ var M = await olLoad(); if(!M) M = {}; var now = Date.now(), R = olApiMerge(M, items, now), Y = Object.keys(R.ch), who = "API · " + (items[0] && items[0].keyname || "");
  for(var i = 0; i < Y.length; i += 400){ var bt = FS.batch(); Y.slice(i, i + 400).forEach(function(y){ bt.set(olCol().doc(String(y).replace(/\//g, "-")), JSON.parse(JSON.stringify(R.ch[y]))); }); await bt.commit(); }
  // "full" stays the Excel file underneath, so other devices read only the changed YTMs
  var base = (OLINFO && (OLINFO.full || OLINFO.at)) || 0; await olCol().doc("_info").set({at: now, full: base || now, apiAt: now, apiN: Y.length, apiBy: who}, {merge: true});
  Y.forEach(function(y){ M[y] = R.ch[y]; }); var info = Object.assign({}, OLINFO || {}, {at: now, full: base || now, apiAt: now, apiN: Y.length}); olPut(M, info); olCachePut(now, M, info);
  try{ if(document.querySelector("#yqWst.olv") && window.__wstRedraw) __wstRedraw(); }catch(e){}
  var lab = function(y){ var o = M[y] || {}; return "YTM " + y + (o.cust ? " (" + o.cust + ")" : ""); }, txt = "";
  if(R.cxl.length) txt = "Order cancelled in " + (items[0] && items[0].keyname || "SAP") + ": " + R.cxl.slice(0, 4).map(lab).join(", ") + (R.cxl.length > 4 ? " and " + (R.cxl.length - 4) + " more" : "") + ". It is off the inspection lists." + (R.packed.length ? " " : "");
  if(R.packed.length) txt += "Packing done: " + R.packed.slice(0, 4).map(lab).join(", ") + (R.packed.length > 4 ? " and " + (R.packed.length - 4) + " more" : "") + ". Ready for inspection.";
  else if(R.fresh.length && !txt) txt = (items[0] && items[0].keyname || "SAP") + " sent " + R.fresh.length + " new order" + (R.fresh.length === 1 ? "" : "s") + ": " + R.fresh.slice(0, 4).map(lab).join(", ") + (R.fresh.length > 4 ? "…" : "");
  if(txt){ window.__yqApiPing = now; try{ FS.collection("ol").doc("_ping").set({kind: "olapi", what: txt, txt: txt, file: "", by: "api", name: who, at: now}).catch(function(){}); }catch(e){} try{ toastQ(txt); }catch(e){} }
  try{ qaOlApi(R.ch); }catch(e){}
  return R.msg; }
async function apiApply(it){ if(it.kind === "loading") return apiLoad(it); if(it.kind === "orders" || it.kind === "production") return (await apiOl([it]))[it.id]; throw new Error("Unknown kind " + it.kind); }
async function yqApiPull(force){ if(APIBUSY || !apiCanPull() || (!force && Date.now() - APILAST < 150e3)) return 0; APIBUSY = 1; APILAST = Date.now(); var done = 0;
  try{ var j = await yqApiCall("admin/inbox"), mine = [], MS = null;
    for(var i = 0; i < (j.items || []).length; i++){ var it = j.items[i], g = await yqApiCall("admin/inbox/" + it.id, {method: "POST", body: {st: "busy"}}); if(g.got) mine.push(it); }
    var ol = mine.filter(function(it){ return it.kind === "orders" || it.kind === "production"; }), rest = mine.filter(function(it){ return ol.indexOf(it) < 0; }), lq = rest.filter(function(it){ return it.kind === "loading" && (it.body || []).some(function(r){ return r.quantity != null; }); }), fin = function(it, st, msg){ return yqApiCall("admin/inbox/" + it.id, {method: "POST", body: {st: st, msg: msg}}).catch(function(){}); };
    if(ol.length || lq.length){ try{ MS = await apiOl(ol.concat(lq)); for(var a = 0; a < ol.length; a++){ await fin(ol[a], "done", MS[ol[a].id] || "Saved"); done++; } }
      catch(e){ console.warn("API one-liner", e); for(var b = 0; b < ol.length; b++) await fin(ol[b], "err", String(e && e.message || e)); lq = []; } }
    for(var c = 0; c < rest.length; c++){ try{ var msg = await apiApply(rest[c]); if(lq.indexOf(rest[c]) >= 0 && MS && MS[rest[c].id]) msg += " · " + MS[rest[c].id]; await fin(rest[c], "done", msg); done++; } catch(e){ console.warn("API item", rest[c].id, e); await fin(rest[c], "err", String(e && e.message || e)); } } }
  catch(e){ console.warn("API pull", e); } APIBUSY = 0; return done; }
window.yqApiPull = yqApiPull;
setInterval(function(){ if(document.visibilityState === "visible") yqApiPull(); }, 180e3);
// ---- API Keys screen (owner) ----
window.yqApiKeys = function(){ if(!OWNER) return; var old = $("yqWst"); if(old) old.remove(); if(!$("yqWsCss2")){ var st0 = document.createElement("style"); st0.id = "yqWsCss2"; st0.textContent = WSTCSS; document.head.appendChild(st0); }
  var O = document.createElement("div"); O.id = "yqWst"; O.className = (window.yqDarkNow && !yqDarkNow() ? "lt " : "") + "olv"; O.innerHTML = '<div class="wg"><i></i><i></i><i></i></div><div class="wm" id="yqWsM"></div>'; document.body.appendChild(O); document.body.style.overflow = "hidden";
  var B = O.querySelector("#yqWsM"), close = function(){ O.remove(); document.body.style.overflow = ""; try{ YQBACK.killTag("api"); }catch(e){} }; try{ YQBACK.push(function(){ if(document.body.contains(O)) close(); }, "api"); }catch(e){}
  var portal = location.origin + "/developers", K = null, LG = null, err = "", fresh = null, dt = function(t){ return t ? new Date(t).toLocaleString("en-GB", {day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit"}) : "—"; }, KN = {orders: "Orders (IOC)", production: "Production (cutting, stitching, packing)", loading: "Loading"};
  var load = function(){ Promise.all([yqApiCall("admin/keys"), yqApiCall("admin/log")]).then(function(r){ K = r[0].keys; LG = r[1].log; err = ""; draw(); }).catch(function(e){ err = String(e.message || e); draw(); }); };
  function draw(){ var h = '<div class="wt"><button class="wbk" data-x>‹</button><div><h1>API Keys</h1><div class="ws">SAP or Oracle sends orders, production and loading to YQI by itself. One key for each program.</div></div><div style="margin-left:auto;display:flex;gap:8px;flex-wrap:wrap"><button class="wbt g" data-r>↻ Refresh</button><button class="wbt" data-new style="background:var(--lime);color:#fff">+ Create API key</button></div></div>';
    if(fresh) h += '<div class="wcard wan" style="border-color:var(--lime)"><h3>New key · ' + esc(fresh.name) + '</h3><div class="ws" style="margin-bottom:8px">Copy it now and give it to IT. YQI keeps only a fingerprint, so it cannot be shown again.</div><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><code style="font-size:15px;padding:10px 12px;border-radius:10px;background:var(--card2);word-break:break-all;flex:1">' + esc(fresh.key) + '</code><button class="wbt" data-cp>Copy key</button></div></div>';
    if(err) h += '<div class="wcard"><h3>Could not load</h3><div class="ws">' + esc(err) + '</div></div>';
    h += '<div class="wcard wan"><h3>Keys</h3>' + (!K ? '<div class="ws">Loading…</div>' : !K.length ? '<div class="ws">No key yet. Make one for each program, e.g. “SAP production” and “Oracle”.</div>' : '<div class="wtw"><table class="wtb"><tr><th class="l">Used by</th><th class="l">Program</th><th class="l">Key</th><th class="l">Made</th><th class="l">Last used</th><th>Calls</th><th></th></tr>' + K.map(function(k){ return '<tr' + (k.off ? ' style="opacity:.55"' : '') + '><td class="l"><b>' + esc(k.name) + '</b></td><td class="l">' + esc(k.prog) + '</td><td class="l"><code>' + esc(k.pre) + '…</code></td><td class="l sm">' + dt(k.at) + '</td><td class="l sm">' + dt(k.last) + '</td><td>' + (k.uses || 0) + '</td><td><button class="wc" data-tg="' + k.id + '|' + (k.off ? 'on' : 'off') + '">' + (k.off ? 'Turn on' : 'Turn off') + '</button></td></tr>'; }).join('') + '</table></div>') + '</div>';
    h += '<div class="wcard wan"><div class="wctl"><h3 style="margin:0">What came in<small>last 30 days</small></h3><button class="wc" data-pull style="margin-left:auto">Put waiting data in now</button></div>' + (!LG ? '<div class="ws">Loading…</div>' : !LG.length ? '<div class="ws">Nothing received yet.</div>' : '<div class="wtw"><table class="wtb"><tr><th class="l">Time</th><th class="l">From</th><th class="l">Data</th><th>Rows</th><th class="l">Result</th></tr>' + LG.map(function(x){ var c = x.st === "done" ? 'var(--lime)' : x.st === "err" ? 'var(--red)' : 'var(--amb)'; return '<tr><td class="l sm">' + dt(x.at) + '</td><td class="l">' + esc(x.keyname) + '</td><td class="l">' + esc(KN[x.kind] || x.kind) + '</td><td>' + (x.n || 0).toLocaleString("en-US") + '</td><td class="l" style="color:' + c + '"><b>' + (x.st === "done" ? '✓ Saved' : x.st === "err" ? '✕ Failed' : '… Waiting') + '</b>' + (x.msg ? ' <span class="ws sm">' + esc(x.msg) + '</span>' : '') + '</td></tr>'; }).join('') + '</table></div>') + '</div>';
    h += '<div class="wg2"><div class="wcard wan"><h3>What it does</h3><div class="ws" style="line-height:1.6">An API key lets your company program (SAP or Oracle) send <span style="font-weight:800">orders (IOC)</span>, <span style="font-weight:800">live production</span> (cutting, stitching, packing, floor, washing, accessories and fabric in-house, cancel, ex-factory date) and <span style="font-weight:800">loading</span> (sets loaded) to YQI. It goes into the One-liner, so every screen that uses it shows it; the Excel upload still works. The program sends, so nothing in the office has to be opened to the internet and no SAP or Oracle password is given to YQI. Keep every key safe; turn a key off here if it leaks.</div></div>' +
      '<div class="wcard wan"><h3>How IT uses it</h3><div class="ws" style="line-height:1.6">Every request needs the header <code>apiKey</code> = the key.<br>Addresses:<br><code>' + esc(location.origin) + '/api/v1/orders</code> · orders when the IOC is made<br><code>' + esc(location.origin) + '/api/v1/production</code> · cutting, stitching, packing, floor<br><code>' + esc(location.origin) + '/api/v1/loading</code> · container loads</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><a class="wbt" href="' + portal + '" target="_blank" rel="noopener">Open Developer Portal</a><button class="wbt g" data-cpl>Copy link for IT</button></div></div></div>';
    B.innerHTML = h;
    var q = function(s){ return B.querySelector(s); };
    q("[data-x]").onclick = close; q("[data-r]").onclick = function(){ K = LG = null; draw(); load(); };
    q("[data-pull]").onclick = function(){ yqApiPull(true).then(function(n){ toastQ(n ? n + " request(s) put in" : "Nothing waiting"); load(); }); };
    q("[data-cpl]").onclick = function(){ try{ navigator.clipboard.writeText(portal); toastQ("Link copied"); }catch(e){} };
    if(q("[data-cp]")) q("[data-cp]").onclick = function(){ try{ navigator.clipboard.writeText(fresh.key); toastQ("Key copied"); }catch(e){} };
    B.querySelectorAll("[data-tg]").forEach(function(b){ b.onclick = function(){ var p = b.dataset.tg.split("|"); yqAsk(p[1] === "off" ? "Programs using this key will be refused until you turn it on again." : "Turn this key on again?", {title: p[1] === "off" ? "Turn off this key?" : "Turn on?", ok: p[1] === "off" ? "Turn off" : "Turn on", danger: p[1] === "off"}).then(function(ok){ if(ok) yqApiCall("admin/keys/" + p[0] + "/" + p[1], {method: "POST"}).then(load).catch(function(e){ toastQ(e.message); }); }); }; });
    q("[data-new]").onclick = function(){ yqAsk("Who will use it? e.g. SAP production, Oracle", {title: "Create API key", input: "", placeholder: "Name", ok: "Next"}).then(function(name){ if(!name || name === true) return; yqAsk("SAP, Oracle or Other?", {title: "Program", input: /oracle/i.test(name) ? "Oracle" : /sap/i.test(name) ? "SAP" : "Other", ok: "Create key"}).then(function(pg){ if(!pg || pg === true) return; pg = /oracle/i.test(pg) ? "Oracle" : /sap/i.test(pg) ? "SAP" : "Other";
      yqApiCall("admin/keys", {method: "POST", body: {name: String(name).trim(), prog: pg}}).then(function(j){ fresh = {name: name, key: j.key}; load(); }).catch(function(e){ toastQ(e.message); }); }); }); };
  }
  draw(); load(); };
// ===== One-time clean-up (18 Dec 2026, asked by the owner): data of the removed screens (Wastage, Target Desk, Bedsure Amazon catalog, wastage % / MTR in the Inspection Summary) is deleted for good — runs once, on the owner's device =====
(function(){ var KEY = "cleanup_20261218";
  async function delCol(ref){ var n = 0; for(;;){ var q = await ref.limit(300).get(); if(q.empty) break; var b = FS.batch(); q.docs.forEach(function(d){ b.delete(d.ref); }); await b.commit(); n += q.size; if(q.size < 300) break; } return n; }
  async function run(){ var mark = FS.collection("meta").doc(KEY), m = await mark.get(); if(m.exists && m.data().done) return;
    var out = {};
    out.wst = await delCol(FS.collection("wst"));
    out.tgt = await delCol(FS.collection("tgt"));
    out.amzcat = await delCol(FS.collection("ws").doc("bedsure").collection("amzcat"));
    var W = await FS.collection("ws").get(), nd = 0;
    for(var i = 0; i < W.docs.length; i++){ var q = await W.docs[i].ref.collection("is_extday").get();
      for(var j = 0; j < q.docs.length; j++){ var d = q.docs[j], x = d.data() || {}, cu = x.cust || {}, ch = false, nc = {};
        Object.keys(cu).forEach(function(k){ var v = Object.assign({}, cu[k] || {}); ["wpct", "wmtr", "ytms"].forEach(function(f){ if(f in v){ delete v[f]; ch = true; } }); nc[k] = v; });
        if(ch){ x.cust = nc; await d.ref.set(x); nd++; } } }
    out.extday = nd;
    await mark.set({done: true, at: Date.now(), by: EMAIL, out: out}); try{ console.log("YQI clean-up done", out); }catch(e){} }
  var tries = 0; (function go(){ var ok = false; try{ ok = !!(FS && OWNER && EMAIL); }catch(e){} if(ok){ run().catch(function(e){ try{ console.warn("YQI clean-up", e); }catch(x){} }); return; } if(++tries < 60) setTimeout(go, 5000); })();
})();
// ---------- Scorecard: one card per Sr Manager (Deputation), their customers month by month, Internal vs External ----------
// Internal = our inspections (Inspection Summary internal + QA inspection app), External = buyer / third party (Inspection Summary external).
// Colour limits (green from, yellow from, gap warning) are kept in meta/scorecard; only the owner changes them.
var SCLIM = null;
function scLimLoad(){ if(SCLIM) return Promise.resolve(SCLIM); return FS.collection("meta").doc("scorecard").get().then(function(d){ var x = d.exists ? d.data() : {}; SCLIM = {g: +x.g || 95, y: +x.y || 85, gap: +x.gap || 5}; return SCLIM; }).catch(function(){ SCLIM = {g: 95, y: 85, gap: 5}; return SCLIM; }); }
var SCCSS = ".scW{--pn:#fff;--sf:#f3f7ee;--bd:#dde6d5;--tx:#15200f;--mu:#56654e;--gB:#d7f0c8;--gT:#1d5a0b;--yB:#fff0c2;--yT:#6d4700;--rB:#fdddd9;--rT:#8f1a12;--nB:#eceee9;--nT:#5b6455;--gR:#2f8a14;--yR:#c98a00;--rR:#c4302b;color:var(--tx);font-family:Inter,Manrope,system-ui,sans-serif;max-width:1240px;margin:0 auto}" +
  "#yqSh.dk .scW{--pn:#142019;--sf:#0f1913;--bd:#24352b;--tx:#eaf3e4;--mu:#a9b9a1;--gB:#1d3a1a;--gT:#b6f26b;--yB:#3a2f12;--yT:#ffc65c;--rB:#3d1a17;--rT:#ff8a7a;--nB:#1c2620;--nT:#a9b9a1;--gR:#b6f26b;--yR:#ffc65c;--rR:#ff8a7a}" +
  ".scW *{box-sizing:border-box;min-width:0}.scW h2{margin:0;font:800 26px/1.15 'Inter Tight',Inter,sans-serif;letter-spacing:-.3px}.scW .scS{color:var(--mu);font-size:14px;margin:4px 0 0}" +
  ".scW .scTop{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;justify-content:space-between;margin-bottom:14px}.scW .scBar{display:flex;flex-wrap:wrap;gap:8px;align-items:center}" +
  ".scW select,.scW input{min-height:44px;border:1px solid var(--bd);border-radius:12px;background:var(--pn);color:var(--tx);padding:0 12px;font:600 16px Inter,sans-serif}.scW input{width:90px}" +
  ".scW button{min-height:44px;border:1px solid var(--bd);border-radius:12px;background:var(--pn);color:var(--tx);padding:0 14px;font:700 14px Inter,sans-serif;cursor:pointer}.scW button.pri{background:var(--gR);color:var(--pn);border-color:transparent}" +
  ".scW .scLg{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 14px}.scW .ch{display:inline-block;padding:3px 9px;border-radius:8px;font-weight:700;font-size:13px;white-space:nowrap}" +
  ".scW .g{background:var(--gB);color:var(--gT)}.scW .y{background:var(--yB);color:var(--yT)}.scW .r{background:var(--rB);color:var(--rT)}.scW .n{background:var(--nB);color:var(--nT)}" +
  ".scW .scG{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,330px),1fr));gap:14px}" +
  ".scW .scC{background:var(--pn);border:1px solid var(--bd);border-radius:18px;padding:16px;display:flex;flex-direction:column;gap:12px}" +
  ".scW .scH{display:flex;gap:12px;align-items:center}.scW .scR{width:58px;height:58px;border-radius:50%;display:grid;place-items:center;font:800 17px Inter,sans-serif;color:var(--pn);flex:none}" +
  ".scW .scH b{font-size:18px;display:block}.scW .scH small{color:var(--mu);font-size:13px}" +
  ".scW .scK{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.scW .scK div{background:var(--sf);border-radius:12px;padding:9px 11px}.scW .scK span{display:block;font-size:12px;color:var(--mu)}.scW .scK b{font-size:18px}" +
  ".scW .scWa{font-size:13.5px}.scW .scWa span{display:block;font-size:12px;font-weight:700;color:var(--mu);margin-bottom:2px}" +
  ".scW .scT{width:100%;border-collapse:separate;border-spacing:0;border:1px solid var(--bd);border-radius:14px;overflow:clip;background:var(--pn)}.scW .scT th,.scW .scT td{padding:9px 10px;border-bottom:1px solid var(--bd);text-align:left;vertical-align:top;font-size:14px}" +
  ".scW .scT thead th{background:var(--sf);color:var(--mu);font-size:12.5px}.scW .scT tbody tr:last-child th,.scW .scT tbody tr:last-child td{border-bottom:0}.scW .scT td div{display:flex;flex-direction:column;gap:4px;align-items:flex-start}" +
  ".scW .gp{font-size:12px;font-weight:700;color:var(--mu);padding:0 4px}.scW .gp.w{color:var(--rT)}.scW .scX{overflow-x:auto}.scW .scM{display:none}" +
  ".scW .scLim{background:var(--pn);border:1px solid var(--bd);border-radius:14px;padding:12px 14px;display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;margin:0 0 14px}.scW .scLim label{display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:600}" +
  ".scW .scE{padding:22px;text-align:center;color:var(--mu);border:1px dashed var(--bd);border-radius:16px}" +
  "@media(max-width:700px){.scW .scX{display:none}.scW .scM{display:grid;gap:10px}.scW .scMc{background:var(--pn);border:1px solid var(--bd);border-radius:14px;padding:12px}.scW .scMc b{display:block;margin-bottom:6px}.scW .scMc .scT th,.scW .scMc .scT td{padding:7px 8px}}";
function yqScorecard(){
  if(!(OWNER || isMgrUp())) return yqAsk("The scorecard is for managers and above.", {title: "Not available", alert: 1});
  if(!$("yqScCss")){ var st = document.createElement("style"); st.id = "yqScCss"; st.textContent = SCCSS; document.head.appendChild(st); }
  var o = yqSheet("Scorecard", '<div class="scW" id="scW"><p class="scS" style="padding:14px 0">Loading Deputation and inspections…</p></div>', 1), W = o.querySelector("#scW");
  var MN = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"], mLbl = function(k){ return MN[+k.slice(5, 7) - 1] + " " + k.slice(2, 4); };
  var now = new Date(), months = []; for(var i = 0; i < 12; i++){ var d = new Date(now.getFullYear(), now.getMonth() - i, 1); months.push(d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2)); }
  var S = {m: months[0], mgr: ""}, D = null, LIM = null, B = {}, CAP = {}, nameOf = {};
  // opens at once from what this device already has (the front page's copy), then redraws when the full lists and QA arrive
  var tmo = function(pr, ms, dflt){ return Promise.race([Promise.resolve(pr).catch(function(){ return dflt; }), new Promise(function(r){ setTimeout(function(){ r(dflt); }, ms); })]); };
  var J = {ext: [], int: [], capa: []}, Q = [], NJ = -1;
  var build = function(){ B = {}; CAP = {};
    var add = function(side, cust, date, res, w){ var c = canonC(cust), k = String(date || "").slice(0, 7), rk = rkind(res); if(!c || !/^\d{4}-\d\d$/.test(k) || (rk !== "pass" && rk !== "fail")) return; var x = ((B[c] = B[c] || {})[k] = B[c][k] || {ip: 0, if: 0, ep: 0, ef: 0}); x[side + (rk === "pass" ? "p" : "f")] += w || 1; };
    (J["int"] || []).forEach(function(x){ add("i", x.customer, x.date, x.result, +x.count || 1); });
    (J.ext || []).forEach(function(x){ add("e", x.customer, x.date, x.result, +x.count || 1); });
    (Q || []).forEach(function(x){ if(x.status !== "Completed" || (typeof qaIsProd === "function" && !qaIsProd(x))) return; var dt = x.done ? ymd(new Date(x.done)) : x.date; add("i", x.client, dt, x.result, 1); });
    (J.capa || []).forEach(function(x){ var c = canonC(x.customer); if(c && x.status !== "Closed") CAP[c] = (CAP[c] || 0) + 1; }); };
  var use = function(j){ if(!j) return; var n = (j.ext || []).length + (j["int"] || []).length; if(!n || n < NJ) return; NJ = n; J = {ext: j.ext || [], int: j["int"] || [], capa: j.capa && j.capa.length ? j.capa : J.capa}; };
  try{ use({ext: isRows("is_ext") || (HC && HC.ext) || [], int: isRows("is_int") || (HC && HC["int"]) || [], capa: CAPA || []}); }catch(e){}
  // the month totals are kept on this device, so the next time the scorecard opens at once and then brings itself up to date
  var SCK = location.origin + "/__yqi_sc/v1/" + encodeURIComponent(EMAIL || "x"), FROMC = 0;
  var scSave = function(){ try{ if(window.caches && NJ > 0) caches.open("yqi-sc-v1").then(function(c){ return c.put(SCK, new Response(JSON.stringify({at: Date.now(), B: B, CAP: CAP}), {headers: {"content-type": "application/json"}})); }).catch(function(){}); }catch(e){} };
  var scRead = function(){ try{ if(!window.caches) return Promise.resolve(null); return caches.open("yqi-sc-v1").then(function(c){ return c.match(SCK); }).then(function(x){ return x ? x.json() : null; }).catch(function(){ return null; }); }catch(e){ return Promise.resolve(null); } };
  Promise.all([depLoad(), tmo(scLimLoad(), 6000, {g: 95, y: 85, gap: 5}), tmo(scRead(), 3000, null)]).then(function(r){
    D = r[0]; LIM = r[1] || {g: 95, y: 85, gap: 5};
    if(NJ > 0){ build(); scSave(); } else if(r[2] && r[2].B && Date.now() - r[2].at < 30 * 864e5){ B = r[2].B; CAP = r[2].CAP || {}; NJ = 0.5; FROMC = r[2].at; }
    draw();
    var redo = function(){ if(!W.isConnected) return; if(NJ < 1 && FROMC) return; build(); FROMC = 0; scSave(); var b = o.querySelector(".ycpBody"), y = b ? b.scrollTop : 0; draw(); if(b) b.scrollTop = y; };
    if(typeof qaFetch === "function") tmo(qaFetch(), 30000, []).then(function(q){ if(q && q.length){ Q = q; if(NJ >= 1) redo(); } });
    if(window.YQJDATA) Promise.resolve(window.YQJDATA()).then(function(j){ var n0 = NJ; use(j); if(NJ >= 1 && (NJ !== n0 || FROMC || (j && j.capa && j.capa.length))){ FROMC = 0; build(); scSave(); var b = o.querySelector(".ycpBody"), y = b ? b.scrollTop : 0; draw(); if(b) b.scrollTop = y; } }).catch(function(){});
  }).catch(function(e){ W.innerHTML = '<div class="scE"></div>'; W.firstChild.textContent = "Could not load: " + errTxt(e); });
  var pct = function(p, f){ return p + f ? Math.round(p * 1000 / (p + f)) / 10 : null; };
  var cls = function(v){ return v == null ? "n" : v >= LIM.g ? "g" : v >= LIM.y ? "y" : "r"; };
  var show = function(v){ return v == null ? "—" : v + "%"; };
  // which inspection customers belong to which Deputation line ("Target YTM 2" matches Target)
  var custOf = function(q){ var txt = [q].concat(depAll(D, q.id)).map(function(x){ return (x.c || []).join(","); }).join(","); var own = Object.keys(B).filter(function(c){ return depIs(c, txt); }); (q.c || []).concat.apply([], depAll(D, q.id).map(function(x){ return x.c || []; })).forEach(function(t){ String(t || "").replace(/\bytm\s*-?\s*\d+/gi, " ").split(/[\/,()&]+/).forEach(function(w){ w = w.trim(); if(w && !own.some(function(c){ return depIs(c, w); }) && !nameOf[ckey(w)]){ nameOf[ckey(w)] = w; } }); }); return own; };
  var sum = function(list, mk){ var t = {ip: 0, if: 0, ep: 0, ef: 0}; list.forEach(function(c){ var x = (B[c] || {})[mk]; if(x){ t.ip += x.ip; t["if"] += x["if"]; t.ep += x.ep; t.ef += x.ef; } }); return t; };
  var gapH = function(i, e){ if(i == null || e == null) return '<span class="gp">Gap —</span>'; var g = Math.round((i - e) * 10) / 10; return '<span class="gp' + (g > LIM.gap ? " w" : "") + '">Gap ' + (g > 0 ? "+" : "") + g + '</span>'; };
  var limBar = function(){ return '<div class="scLg"><span class="ch g">Green ' + LIM.g + '–100%</span><span class="ch y">Yellow ' + LIM.y + '–' + LIM.g + '%</span><span class="ch r">Red below ' + LIM.y + '%</span><span class="gp">Gap warning above ' + LIM.gap + ' points</span>' + (OWNER ? '<button type="button" id="scEd">Change limits</button>' : '') + '</div><div id="scLimB"></div>'; };
  var wireLim = function(){ var b = W.querySelector("#scEd"); if(!b) return; b.onclick = function(){ var h = W.querySelector("#scLimB"); if(h.innerHTML){ h.innerHTML = ""; return; } h.innerHTML = '<form class="scLim" id="scLf"><b style="flex:1 1 100%">Colour limits for every Sr Manager\'s customers</b><label>Green from %<input id="scLg" type="number" min="1" max="100" step="0.1" value="' + LIM.g + '"></label><label>Yellow from %<input id="scLy" type="number" min="0" max="100" step="0.1" value="' + LIM.y + '"></label><label>Gap warning, points<input id="scLp" type="number" min="0" max="100" step="0.1" value="' + LIM.gap + '"></label><button class="pri" type="submit">Save</button></form>';
      W.querySelector("#scLf").onsubmit = function(ev){ ev.preventDefault(); var g = +W.querySelector("#scLg").value, y = +W.querySelector("#scLy").value, p = +W.querySelector("#scLp").value; if(!(g > 0 && g <= 100 && y >= 0 && y < g && p >= 0)) return yqAsk("Green must be above yellow, and both between 0 and 100.", {title: "Check the limits", alert: 1});
        FS.collection("meta").doc("scorecard").set({g: g, y: y, gap: p, at: Date.now(), by: EMAIL}).then(function(){ SCLIM = LIM = {g: g, y: y, gap: p}; try{ yqAct("update", "Scorecard", "Colour limits " + g + " / " + y + " / gap " + p, [], "sclim"); }catch(e){} toastQ("Limits saved ✓"); draw(); }).catch(function(e){ yqAsk(errTxt(e), {title: "Not saved", alert: 1}); }); }; }; };
  var monthSel = function(){ return '<select id="scMo" aria-label="Month">' + months.map(function(k){ return '<option value="' + k + '"' + (k === S.m ? " selected" : "") + '>' + mLbl(k) + '</option>'; }).join("") + '</select>'; };
  function draw(){ if(!W.isConnected) return; if(S.mgr) return drawCust();
    if(NJ <= 0){ W.innerHTML = '<div class="scE"><b>Loading every inspection…</b><br>The first time on this device it can take up to a minute. The scorecard fills in by itself.</div>'; return; }
    var M = D.p.filter(function(q){ return q.l === 2; });
    if(!M.length){ W.innerHTML = '<div class="scE">No Sr Manager in Deputation yet. Add them in Settings › Deputation.</div>'; return; }
    var cards = M.map(function(q){ var cs = custOf(q), t = sum(cs, S.m), i = pct(t.ip, t["if"]), e = pct(t.ep, t.ef), n = t.ip + t["if"] + t.ep + t.ef, cap = cs.reduce(function(a, c){ return a + (CAP[c] || 0); }, 0), main = e != null ? e : i, k = cls(main);
      var red = cs.map(function(c){ var x = (B[c] || {})[S.m] || {}; var v = pct(x.ep || 0, x.ef || 0); if(v == null) v = pct(x.ip || 0, x["if"] || 0); return {c: c, v: v}; }).filter(function(z){ return z.v != null && z.v < LIM.y; }).sort(function(a, b){ return a.v - b.v; }).slice(0, 3);
      return {q: q, n: cs.length, html: '<div class="scC"><div class="scH"><span class="scR" style="background:var(--' + k + 'R,var(--nT))">' + (main == null ? "—" : Math.round(main) + "%") + '</span><span><b>' + esc(q.n || "Name not added") + '</b><small>' + cs.length + (cs.length === 1 ? ' customer' : ' customers') + ' with inspections · ' + n.toLocaleString() + ' inspections in ' + mLbl(S.m) + '</small></span></div>' +
        '<div class="scK"><div><span>Internal pass</span><b class="ch ' + cls(i) + '">' + show(i) + '</b></div><div><span>External pass</span><b class="ch ' + cls(e) + '">' + show(e) + '</b></div><div><span>Gap, internal minus external</span><b' + (i != null && e != null && i - e > LIM.gap ? ' style="color:var(--rT)"' : '') + '>' + (i != null && e != null ? (i - e > 0 ? "+" : "") + Math.round((i - e) * 10) / 10 : "—") + '</b></div><div><span>CAPA open</span><b>' + cap + '</b></div></div>' +
        '<div class="scWa"><span>Watch</span>' + (red.length ? red.map(function(z){ return esc(z.c) + ' ' + z.v + '%'; }).join(" · ") : "No red customer this month") + '</div>' +
        '<button type="button" data-scm="' + esc(q.id) + '">Open customers</button></div>'}; });
    W.innerHTML = '<div class="scTop"><div><h2>Scorecard</h2><p class="scS">Each Sr Manager\'s customers from Deputation. Internal is our inspections, External is the buyer\'s and third party\'s.' + (FROMC ? ' Showing this device\'s copy from ' + new Date(FROMC).toLocaleString("en-GB", {day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"}) + ', updating…' : '') + '</p></div><div class="scBar">' + monthSel() + '</div></div>' + limBar() + '<div class="scG">' + cards.map(function(c){ return c.html; }).join("") + '</div>';
    W.querySelector("#scMo").onchange = function(){ S.m = this.value; draw(); }; wireLim();
    W.querySelectorAll("[data-scm]").forEach(function(b){ b.onclick = function(){ S.mgr = b.dataset.scm; sheetStep(o, function(){ S.mgr = ""; draw(); }); draw(); try{ o.querySelector(".ycpBody").scrollTop = 0; }catch(e){} }; }); }
  function drawCust(){ var q = depGet(D, S.mgr); if(!q){ S.mgr = ""; return draw(); }
    var k0 = months.indexOf(S.m), ms = months.slice(k0, k0 + 6).reverse(), cs = custOf(q);
    var row = function(c){ return ms.map(function(mk){ var x = (B[c] || {})[mk] || {ip: 0, "if": 0, ep: 0, ef: 0}; return {i: pct(x.ip, x["if"]), e: pct(x.ep, x.ef)}; }); };
    var tot = function(){ return ms.map(function(mk){ var t = sum(cs, mk); return {i: pct(t.ip, t["if"]), e: pct(t.ep, t.ef)}; }); };
    var cell = function(v){ return '<div><span class="ch ' + cls(v.i) + '">In ' + show(v.i) + '</span><span class="ch ' + cls(v.e) + '">Ex ' + show(v.e) + '</span>' + gapH(v.i, v.e) + '</div>'; };
    var rank = function(c){ var r = row(c), l = r[r.length - 1]; return l.e != null ? l.e : l.i != null ? l.i : 101; };
    cs.sort(function(a, b){ return rank(a) - rank(b) || a.localeCompare(b); });
    var T = tot(), none = Object.keys(nameOf).length;
    var head = '<tr><th scope="col">Customer</th>' + ms.map(function(mk){ return '<th scope="col">' + mLbl(mk) + '</th>'; }).join("") + '</tr>';
    var body = cs.map(function(c){ return '<tr><th scope="row">' + esc(c) + '</th>' + row(c).map(function(v){ return '<td>' + cell(v) + '</td>'; }).join("") + '</tr>'; }).join("");
    var mob = cs.map(function(c){ return '<div class="scMc"><b>' + esc(c) + '</b><table class="scT"><thead><tr><th scope="col">Month</th><th scope="col">Internal</th><th scope="col">External</th><th scope="col">Gap</th></tr></thead><tbody>' + row(c).map(function(v, j){ return '<tr><th scope="row">' + mLbl(ms[j]) + '</th><td><span class="ch ' + cls(v.i) + '">' + show(v.i) + '</span></td><td><span class="ch ' + cls(v.e) + '">' + show(v.e) + '</span></td><td>' + gapH(v.i, v.e).replace("Gap ", "") + '</td></tr>'; }).reverse().join("") + '</tbody></table></div>'; }).join("");
    W.innerHTML = '<div class="scTop"><div><h2>' + esc(q.n || "Sr Manager") + ' · ' + cs.length + ' customers</h2><p class="scS">Month by month, ending ' + mLbl(S.m) + '. Weakest customer first.</p></div><div class="scBar">' + monthSel() + '</div></div>' + limBar() +
      (cs.length ? '<div class="scX"><table class="scT" style="min-width:860px"><thead>' + head + '</thead><tbody>' + body + '<tr><th scope="row">All ' + cs.length + '</th>' + T.map(function(v){ return '<td>' + cell(v) + '</td>'; }).join("") + '</tr></tbody></table></div><div class="scM">' + mob + '</div>' : '<div class="scE">None of this Sr Manager\'s customers has inspections in these months.</div>');
    W.querySelector("#scMo").onchange = function(){ S.m = this.value; draw(); }; wireLim(); }
}
window.yqScorecard = yqScorecard;
// ---------- Login page designs (staging, 22 Dec 2026): 3 new looks to pick from. Same buttons, same sign-in code; only the look changes ----------
var YLD_CSS = `
#yqiGate.yqL{overflow:auto!important;align-items:flex-start;padding:24px 24px 64px}
#yqiGate.yqL .fl{display:none}
#yqiGate.yqL button{font-family:Manrope,system-ui,sans-serif}
#yqiGate.yqL .bx{margin:auto;max-height:none;overflow:visible;padding:0;animation:yqUp .6s cubic-bezier(.2,1.1,.4,1) both}
#yqiGate.yqL .ldF{padding:34px 40px 22px;display:flex;flex-direction:column;justify-content:center;min-width:0}
#yqiGate.yqL .ldF .foot{margin-top:18px}
#yqiGate.yqL .lg label{font:700 12px Manrope,system-ui,sans-serif;color:#45573a;margin:14px 0 6px;letter-spacing:.1px}
#yqiGate.yqL .lg .fld input{padding:14px 14px 14px 44px;border-radius:14px;font-size:14.5px}
#yqiGate.yqL .lg .fld>i{left:15px}
#yqiGate.yqL .lg #yqIn{padding:15px;border-radius:14px;font-size:15.5px;letter-spacing:.2px;margin-top:20px}
#yqiGate.yqL .lg #yqFin{width:100%;padding:15px;border-radius:14px;font-size:15.5px;background:linear-gradient(135deg,#4c8a2a,#2F5A1A)}
#yqiGate.yqL .lg .r2{margin-top:2px}#yqiGate.yqL .lg .r2 button{text-decoration:none;font-weight:700}#yqiGate.yqL .lg .r2 button:hover{text-decoration:underline}
#yqiGate.yqL .lg #yqGg{border-radius:14px!important;padding:12px!important}
#yqiGate.yqL .lg #yqUp{border-radius:14px}

/* ===== 1 · Inspection lens: split card{background:radial-gradient(900px 520px at 15% 10%,#e6f2da,transparent 60%),radial-gradient(800px 500px at 90% 95%,#dfeed2,transparent 60%),#f3f6ee}





/* ===== 2 · Team: login on one side{background:linear-gradient(135deg,#0c2312,#173f1c 55%,#0c2312)}




/* ===== 3 · Quality line: full screen, glass card{background:radial-gradient(900px 600px at 20% 30%,#1f5a1f,transparent 65%),radial-gradient(700px 500px at 85% 80%,#2c5d12,transparent 60%),linear-gradient(160deg,#071a0c,#0d2a12)}

/* ===== 4 · Video: compact card beside the form, light and dark, gently animated ===== */
@font-face{font-family:"YqSerif";src:url(login-serif.woff2) format("woff2");font-display:swap}
#yqiGate.yqL4{--bg:#f8f8f4;--ink:#14240f;--mut:#5f6d57;--card:#ffffff;--line:#e3e7dc;--fld:#eef1e9;--btn:#12280f;--btnT:#fff;--soft:#eceee7;--gl:rgba(125,184,46,.16);background:var(--bg);color:var(--ink);padding:0;align-items:stretch;transition:background .35s,color .35s}
#yqiGate.yqL4.yqDk{--bg:#0b0e0b;--ink:#eef4e8;--mut:#9dac94;--card:#161b16;--line:#283028;--fld:#222922;--btn:#CBEA7A;--btnT:#10240c;--soft:#1b211b;--gl:rgba(125,184,46,.13)}
#yqiGate.yqL4:before{content:'';position:fixed;inset:0;pointer-events:none;background:radial-gradient(34% 40% at 22% 30%,var(--gl),transparent 70%),radial-gradient(30% 38% at 78% 72%,var(--gl),transparent 70%);animation:ld4Gl 14s ease-in-out infinite alternate}
@keyframes ld4Gl{from{opacity:.55}to{opacity:1}}
#yqiGate.yqL4 .ld4Bar{position:fixed;top:18px;left:28px;right:22px;display:flex;justify-content:space-between;align-items:center;z-index:6;pointer-events:none}
#yqiGate.yqL4 .ld4Lg{width:46px;height:46px;border-radius:13px;background:#fff;display:grid;place-items:center;box-shadow:0 4px 14px rgba(0,0,0,.12);animation:ld4In .6s both}
#yqiGate.yqL4 .ld4Lg img,#yqiGate.yqL4 .ld4Lg svg{width:36px;height:auto}
#yqiGate.yqL4 .ld4T{pointer-events:auto;margin:0;width:38px;height:38px;padding:0;border-radius:50%;background:var(--soft);color:var(--ink);border:1px solid var(--line);font-size:16px;cursor:pointer}
#yqiGate.yqL4 .bx{position:relative;margin:auto;width:100%;max-width:1220px;background:transparent;box-shadow:none;border-radius:0;display:grid;grid-template-columns:1fr auto;gap:clamp(32px,6vw,96px);align-items:center;justify-content:center;padding:74px 40px 34px;animation:none}
#yqiGate.yqL4 .ldF{order:1;background:transparent;padding:0;align-items:center}
#yqiGate.yqL4 .ldF>*{width:100%;max-width:430px}
#yqiGate.yqL4 .lgh{display:block!important;text-align:center!important;margin:0 0 22px}
#yqiGate.yqL4 .lgh h1{font:400 clamp(34px,3.9vw,54px)/1.08 "YqSerif",Georgia,serif!important;letter-spacing:-.8px!important;color:var(--ink)!important;margin:0 0 10px!important;white-space:nowrap}
#yqiGate.yqL4 .lgh h1 span{display:inline-block;animation:ld4In .75s cubic-bezier(.2,.9,.3,1) both}#yqiGate.yqL4 .lgh h1 span+span{animation-delay:.16s}
#yqiGate.yqL4 .lgh .sub{font-size:14.5px;color:var(--mut);animation:ld4In .7s .3s both}
#yqiGate.yqL4 .ld4C{background:var(--card);border:1px solid var(--line);border-radius:24px;padding:20px 22px 16px;box-shadow:0 18px 50px rgba(0,0,0,.08);animation:ld4In .7s .38s both;text-align:left}
#yqiGate.yqL4 .lg label{color:var(--mut);margin:10px 0 5px}
#yqiGate.yqL4 .lg .fld input{background:var(--fld);border:1.5px solid transparent;color:var(--ink);padding:12px 12px 12px 40px;margin:0}
#yqiGate.yqL4 .lg .fld input:focus{background:var(--card);border-color:#5BA32A}
#yqiGate.yqL4 .lg .eye{color:var(--mut)}
#yqiGate.yqL4 .lg #yqIn{background:var(--btn);color:var(--btnT);box-shadow:none;margin-top:14px;padding:13px;transition:transform .15s,filter .2s}
#yqiGate.yqL4 .lg #yqIn:hover,#yqiGate.yqL4 .lg #yqGg:hover{transform:translateY(-1px);filter:brightness(1.08)}
#yqiGate.yqL4 .lg #yqGg{margin:0!important;background:var(--soft)!important;color:var(--ink)!important;border:1px solid var(--line)!important;font-weight:700;transition:transform .15s,filter .2s}
#yqiGate.yqL4 .ld4Or{text-align:center;font:700 11px Manrope,sans-serif;color:var(--mut);margin:12px 0 0}
#yqiGate.yqL4 .lg .r2 button,#yqiGate.yqL4 .lg #yqUp{color:var(--ink)}
#yqiGate.yqL4 .lg .su-new{margin-top:8px;color:var(--mut)}#yqiGate.yqL4 .lg .su-new:before,#yqiGate.yqL4 .lg .su-new:after{background:var(--line)}
#yqiGate.yqL4 .lg #yqUp{background:transparent;border:1.5px solid var(--line);padding:11px;margin-top:8px}
#yqiGate.yqL4 .ld4More{display:flex;justify-content:center;gap:10px;margin-top:14px;animation:ld4In .7s .52s both}
#yqiGate.yqL4 .ld4More button{margin:0!important;width:auto!important;display:flex;align-items:center;gap:7px;border-radius:12px;padding:10px 16px!important;font-size:12.5px!important;background:var(--soft)!important;color:var(--ink)!important;border:1px solid var(--line)!important}
#yqiGate.yqL4 .ld4More svg{width:16px;height:16px}
#yqiGate.yqL4 .ldF .foot{color:var(--mut);margin-top:14px;text-align:center}#yqiGate.yqL4 .ldF .foot b{color:var(--ink)}
#yqiGate.yqL4 .ldArt{order:2;animation:ld4V .9s .15s cubic-bezier(.2,.9,.3,1) both}
#yqiGate.yqL4 .ld4V{position:relative;width:min(36vw,480px,calc((100vh - 120px) * .8));min-width:300px;aspect-ratio:4/5;border-radius:26px;overflow:hidden;background:#080b07;box-shadow:0 34px 80px rgba(10,30,8,.28),0 0 0 1px var(--line);animation:ld4Fl 7s 1s ease-in-out infinite}
#yqiGate.yqL4 .ld4V video{width:100%;height:100%;object-fit:cover;display:block}
#yqiGate .ld4V .ld4P{opacity:0;transition:opacity .2s}#yqiGate .ld4V:hover .ld4P,#yqiGate .ld4V .ld4P:focus-visible,#yqiGate .ld4V.ld4Pz .ld4P{opacity:1}
#yqiGate.yqL4 .ld4P{position:absolute;right:12px;bottom:12px;margin:0;width:34px;height:34px;padding:0;border-radius:10px;background:rgba(0,0,0,.55);color:#fff;font-size:11px;border:1px solid rgba(255,255,255,.25);cursor:pointer}
@media(min-width:861px) and (max-height:820px){
 #yqiGate.yqL4 .bx{padding:22px 40px 14px}
 #yqiGate.yqL4 .lgh{margin-bottom:12px}#yqiGate.yqL4 .lgh h1{font-size:36px!important;margin-bottom:4px!important}
 #yqiGate.yqL4 .ld4C{padding:12px 20px 10px;border-radius:20px}
 #yqiGate.yqL4 .lg label{margin:6px 0 3px}#yqiGate.yqL4 .lg .fld input{padding-top:8px;padding-bottom:8px}
 #yqiGate.yqL4 .lg #yqGg{padding:8px!important}#yqiGate.yqL4 .ld4Or{margin-top:6px}
 #yqiGate.yqL4 .lg #yqIn{padding:9px;margin-top:9px}#yqiGate.yqL4 .lg .r2{margin:0}#yqiGate.yqL4 .lg .r2 button{margin-top:2px;padding:4px 2px}
 #yqiGate.yqL4 .lg .su-new{margin-top:2px}#yqiGate.yqL4 .lg #yqUp{padding:7px;margin-top:4px}
 #yqiGate.yqL4 .ld4More{margin-top:8px}#yqiGate.yqL4 .ld4More button{padding:7px 14px!important}
 #yqiGate.yqL4 .ldF .foot{margin-top:6px}
 #yqiGate.yqL4 .ld4V{width:min(36vw,480px,calc((100vh - 70px) * .8))}
}







/* ===== phones: the original page, with a dark version ===== */
#yqiGate .ld4T{margin:0;width:38px;height:38px;padding:0;border-radius:50%;font-size:16px;cursor:pointer}
#yqiGate.yqPh .ld4Bar{position:fixed;top:12px;right:14px;z-index:6}
#yqiGate.yqPh .ld4T{background:rgba(255,255,255,.9);color:#14240f;border:1px solid #dbe6cf}
#yqiGate.yqPh.yqDk{background:#0b0e0b!important}
#yqiGate.yqPh.yqDk .bx{background:#161b16!important;color:#eef4e8;box-shadow:0 20px 50px rgba(0,0,0,.5),0 0 0 1px #283028}
#yqiGate.yqPh.yqDk .lgh h1{color:#eef4e8!important}
#yqiGate.yqPh.yqDk .lgh .sub,#yqiGate.yqPh.yqDk label,#yqiGate.yqPh.yqDk .foot,#yqiGate.yqPh.yqDk .su-new,#yqiGate.yqPh.yqDk .msg{color:#9dac94}
#yqiGate.yqPh.yqDk .foot b,#yqiGate.yqPh.yqDk .r2 button,#yqiGate.yqPh.yqDk #yqUp,#yqiGate.yqPh.yqDk #yqQrIn{color:#CBEA7A!important}
#yqiGate.yqPh.yqDk .lg .fld input{background:#222922;border-color:#323b32;color:#eef4e8}
#yqiGate.yqPh.yqDk .lg .eye{color:#9dac94}
#yqiGate.yqPh.yqDk #yqGg{background:#222922!important;color:#eef4e8!important;border-color:#323b32!important}
#yqiGate.yqPh.yqDk .lg #yqUp,#yqiGate.yqPh.yqDk #yqQrIn{background:transparent!important;border-color:#4f7d35!important}
#yqiGate.yqPh.yqDk #yqFlIn{background:#222922!important;color:#CBEA7A!important}
#yqiGate.yqPh.yqDk .lg .su-new:before,#yqiGate.yqPh.yqDk .lg .su-new:after{background:#283028}
#yqiGate.yqPh.yqDk .ld4T{background:#1b211b;color:#eef4e8;border-color:#283028}
@keyframes ld4In{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
@keyframes ld4V{from{opacity:0;transform:translateY(26px) scale(.95)}to{opacity:1;transform:none}}
@keyframes ld4Fl{50%{transform:translateY(-7px)}}
/* 23 Dec 2026 smooth video: nothing on the page moves all the time, so the computer only plays the video (the float, the glow and the shimmer made it stutter on office PCs) */
#yqiGate.yqL4:before{animation:none!important;opacity:.85}
#yqiGate.yqL4 .ld4V{animation:none!important;transform:translateZ(0);box-shadow:0 24px 60px rgba(10,30,8,.22),0 0 0 1px var(--line)}
#yqiGate.yqL4 .ld4V video{transform:translateZ(0)}
#yqiGate.yqL4 .ld8Br .ld4Lg{animation:ld4In .6s both!important}
#yqiGate.yqL4 .ld8Nm b{animation:none!important}
@media(prefers-reduced-motion:reduce){#yqiGate.yqL4,#yqiGate.yqL4 *,#yqiGate.yqL4:before{animation:none!important}}

/* ----- B: the form on a YQI green panel{max-width:1280px;gap:clamp(28px,4vw,64px)}
/* ----- C: the form as an inspection tag, stitched{--bg:#eef2e6;background-image:repeating-linear-gradient(0deg,rgba(47,90,26,.045) 0 1px,transparent 1px 7px),repeating-linear-gradient(90deg,rgba(47,90,26,.045) 0 1px,transparent 1px 7px)}



/* ===== phone and small screens ===== */
@media(max-width:860px){
 #yqiGate.yqL{padding:0 0 56px;align-items:flex-start}
 #yqiGate.yqL .bx{margin:0}
 #yqiGate.yqL .bx{grid-template-columns:1fr!important;max-width:none;width:100%;min-height:100%;border-radius:0!important;box-shadow:none!important;gap:0!important}
 #yqiGate.yqL .ldF{padding:24px 22px 18px}
 #yqiGate.yqL .lg #yqIn,#yqiGate.yqL .lg #yqFin{width:100%!important;max-width:none!important;margin-left:0!important;margin-right:0!important;align-self:stretch}
 #yqiGate.yqL .ldPick{bottom:8px}
 #yqiGate.yqL1 .ldArt{min-height:0}
 #yqiGate.yqL1 .ldTop{padding:18px 20px 0}
 #yqiGate.yqL1 .ldIl{padding:0 20px;max-height:190px}
 #yqiGate.yqL1 .ldIl svg{width:190px}
 #yqiGate.yqL1 .ldCap{padding:0 20px 20px}
 #yqiGate.yqL1 .ldCap h2{font-size:22px}
 #yqiGate.yqL1 .ldCap p,#yqiGate.yqL1 .ldChain{display:none}
 #yqiGate.yqL1 .lgh h1{font-size:24px!important}
 #yqiGate.yqL1 .ldF{border-radius:24px 24px 0 0;margin-top:-20px;position:relative;z-index:3}
 #yqiGate.yqL2 .ldArt{order:0;min-height:0}
 #yqiGate.yqL2 .ldHd{padding:18px 20px 0}
 #yqiGate.yqL2 .ldHd h2{font-size:21px;margin:4px 0 0}
 #yqiGate.yqL2 .ldHd p,#yqiGate.yqL2 .ldC2,#yqiGate.yqL2 .ldC3{display:none}
 #yqiGate.yqL2 .ldC1{top:auto;bottom:22px;right:12px;padding:7px 10px;font-size:11px}
 #yqiGate.yqL2 .ldIl svg{width:min(100%,360px)}
 #yqiGate.yqL2 .ldF{order:1;border-radius:24px 24px 0 0;margin-top:-18px;position:relative;z-index:3;padding:22px 22px 18px}
 #yqiGate.yqL3 .bx{background:transparent}
 #yqiGate.yqL3 .ldArt{padding:26px 22px 8px}
 #yqiGate.yqL3 .ldArt img{height:34px}
 #yqiGate.yqL3 .ldArt small{margin-top:16px}
 #yqiGate.yqL3 .ldArt h2{font-size:32px;letter-spacing:-1px;margin:12px 0 0}
 #yqiGate.yqL3 .ldArt p,#yqiGate.yqL3 .ldSt{display:none}
 #yqiGate.yqL3 .ldF{margin:16px 14px 60px;border-radius:24px;padding:24px 20px 18px}
}
`;
var YLD_ICO = {g: '<svg viewBox="0 0 48 48" width="18" height="18"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.7 13.2l7.8 6C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.8c-.5-1.5-.8-3.1-.8-4.8s.3-3.3.8-4.8l-7.8-6C1 16.5 0 20.1 0 24s1 7.5 2.7 10.8l7.8-6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.8 6C6.6 42.6 14.6 48 24 48z"/></svg>',
  fl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21V10l5 3V10l5 3V7l8 4v10z"/><path d="M7 21v-3M12 21v-3M17 21v-3"/></svg>',
  qr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/></svg>'};
function yldOn(){ return !window.YQNATIVE; }
function yldShell(){ var bx = gate.querySelector(".bx"), lg = bx && bx.querySelector(":scope > .lg"); gate.classList.remove("yqL", "yqL4", "yqDk", "yqPh"); gate.querySelectorAll(".ld4Bar").forEach(function(x){ x.remove(); });
  if(!lg || !yldOn()) return;
  if(!document.getElementById("yqLdCss")){ var s = document.createElement("style"); s.id = "yqLdCss"; s.textContent = YLD_CSS; document.head.appendChild(s); }
  if(yldPhone()){ yld4Phone(); return; }
  gate.classList.add("yqL", "yqL4");
  var F = document.createElement("div"); F.className = "ldF"; while(bx.firstChild) F.appendChild(bx.firstChild); bx.appendChild(F);
  var A = document.createElement("div"); A.className = "ldArt"; yld4(A); bx.insertBefore(A, F); }
function yldPhone(){ return !!(window.matchMedia && matchMedia("(max-width:860px), (pointer:coarse) and (max-height:600px)").matches); }
function yld4Toggle(bar){ var tb = bar.querySelector(".ld4T"), ic = function(){ tb.textContent = gate.classList.contains("yqDk") ? "☀" : "☾"; }; ic();
  tb.onclick = function(){ var dk = gate.classList.toggle("yqDk"); lsSet("yqi_ldt", dk ? "d" : "l"); ic(); }; }
// phones keep the original login page exactly; only a light / dark switch is added
function yld4Phone(){ gate.classList.add("yqPh"); if(yldDark()) gate.classList.add("yqDk");
  var bar = document.createElement("div"); bar.className = "ld4Bar"; bar.innerHTML = '<span></span><button type="button" class="ld4T" aria-label="Light or dark"></button>';
  yld4Toggle(bar); gate.appendChild(bar); }
// design 4: compact video card, light and dark (follows the device until the person picks one)
function yldDark(){ var v = lsGet("yqi_ldt"); if(v) return v === "d"; return !!(window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches); }
function yld4(A){
  // 23 Dec 2026: lighter video (960 px, same look, ~1.8 Mbit/s, starts streaming at once); the picture shows first, the video loads after the sign-in form; on a slow or data-saving connection only the picture, the button plays it
  A.innerHTML = '<div class="ld4V"><video muted loop playsinline autoplay preload="auto" poster="login.jpg" aria-hidden="true"></video><button type="button" class="ld4P" aria-label="Play video">▶</button></div>';
  var vd = A.querySelector("video"), pb = A.querySelector(".ld4P"), SRC = "login.mp4?v=3"; vd.muted = true;
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches, cn = navigator.connection || {}, slow = !!cn.saveData || /(^|-)2g|3g/.test(cn.effectiveType || "") || (cn.downlink && cn.downlink < 1.2);
  var box = A.querySelector(".ld4V"), mark = function(){ box.classList.toggle("ld4Pz", vd.paused); };
  var go = function(){ if(!vd.src) vd.src = SRC; try{ var pr = vd.play(); pb.textContent = "❚❚"; pb.setAttribute("aria-label", "Pause video"); if(pr) pr.catch(function(){ pb.textContent = "▶"; mark(); }); }catch(e){} };
  vd.addEventListener("play", mark); vd.addEventListener("pause", mark);
  // 23 Dec 2026: the video starts as soon as the page opens (only a data-saving phone keeps the picture)
  if(!cn.saveData) go(); else mark();
  pb.onclick = function(){ if(vd.paused){ go(); } else { vd.pause(); pb.textContent = "▶"; pb.setAttribute("aria-label", "Play video"); } };
  if(yldDark()) gate.classList.add("yqDk");
  var bar = document.createElement("div"); bar.className = "ld4Bar"; bar.innerHTML = '<div class="ld4Lg">' + LOGO_Q + '</div><button type="button" class="ld4T" aria-label="Light or dark"></button>';
  yld4Toggle(bar); gate.appendChild(bar); }
function yld4Group(lg){ var hd = lg.querySelector(".lgh"), row = lg.querySelector(".row"); if(!hd || !row) return;
  hd.innerHTML = '<h1><span>Welcome</span> <span>back.</span></h1><div class="sub">Better quality, happier customers.</div>';
  var card = document.createElement("div"); card.className = "ld4C"; while(hd.nextSibling) card.appendChild(hd.nextSibling); lg.appendChild(card);
  if($("yqGg")){ var or = document.createElement("div"); or.className = "ld4Or"; or.textContent = "OR"; card.insertBefore($("yqGg"), card.firstChild); card.insertBefore(or, $("yqGg").nextSibling); }
  var m = document.createElement("div"); m.className = "ld4More";
  if($("yqFlIn")){ $("yqFlIn").innerHTML = YLD_ICO.fl + "Floor sign-in"; m.appendChild($("yqFlIn")); }
  if($("yqQrIn")){ $("yqQrIn").innerHTML = YLD_ICO.qr + "Phone QR log in"; m.appendChild($("yqQrIn")); }
  if(m.firstChild) lg.appendChild(m);
}
// ----- design 4, web only: name beside the logo, "Download desktop app" -----
function yld8Css(){ if($("yld8Css")) return; var st = document.createElement("style"); st.id = "yld8Css"; st.textContent =
  '#yqiGate.yqL4 .ld8Br{display:flex;align-items:center;gap:13px}' +
  '#yqiGate.yqL4 .ld8Br .ld4Lg{position:relative;animation:ld4In .6s both,ld8Fl 4.5s ease-in-out .6s infinite}' +
  '#yqiGate.yqL4 .ld8Nm{display:flex;flex-direction:column;justify-content:center;gap:5px;padding-left:15px;border-left:2px solid #A5CC39;white-space:nowrap;font-family:Manrope,system-ui,sans-serif;animation:ld8In .9s .35s both}' +
  '#yqiGate.yqL4 .ld8Nm b{font-weight:800;font-size:25px;line-height:1;letter-spacing:-.3px;background:linear-gradient(100deg,#1E4514 42%,#7DB82E 50%,#1E4514 58%);background-size:260% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:ld8Sh 6s ease-in-out 1.6s infinite}' +
  '#yqiGate.yqL4.yqDk .ld8Nm b{background-image:linear-gradient(100deg,#F2F8EC 42%,#A5CC39 50%,#F2F8EC 58%)}' +
  '#yqiGate.yqL4 .ld8Nm span{display:flex;justify-content:space-between;font-weight:800;font-size:11.5px;line-height:1;color:#6FA51F;text-transform:uppercase}' +
  '#yqiGate.yqL4.yqDk .ld8Nm span{color:#A5CC39}' +
  '#yqiGate.yqL4 .ld8Ft{position:absolute;left:0;right:0;bottom:12px;text-align:center;margin:0;padding:0}' +
  '#yqiGate.yqL4 .ld8Br .ld4Lg{width:58px;height:58px;border-radius:15px}#yqiGate.yqL4 .ld8Br .ld4Lg img{width:46px}' +
  '#yqiGate.yqL4:not(.yqPh) .fld i{font-size:0;width:17px;height:17px;background:#6B7A62;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27black%27 stroke-width=%271.8%27%3E%3Crect x=%273%27 y=%275%27 width=%2718%27 height=%2714%27 rx=%273%27/%3E%3Cpath d=%27M4 7l8 6 8-6%27/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27black%27 stroke-width=%271.8%27%3E%3Crect x=%273%27 y=%275%27 width=%2718%27 height=%2714%27 rx=%273%27/%3E%3Cpath d=%27M4 7l8 6 8-6%27/%3E%3C/svg%3E") center/contain no-repeat}' +
  '#yqiGate.yqL4:not(.yqPh) .fld:has(#yqP) i{-webkit-mask-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27black%27 stroke-width=%271.8%27%3E%3Crect x=%275%27 y=%2710%27 width=%2714%27 height=%2710%27 rx=%272.5%27/%3E%3Cpath d=%27M8 10V7.5a4 4 0 018 0V10%27/%3E%3C/svg%3E");mask-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27black%27 stroke-width=%271.8%27%3E%3Crect x=%275%27 y=%2710%27 width=%2714%27 height=%2710%27 rx=%272.5%27/%3E%3Cpath d=%27M8 10V7.5a4 4 0 018 0V10%27/%3E%3C/svg%3E")}' +
  '#yqiGate.yqL4:not(.yqPh) #yqMsg:empty{display:none}' +
  '#yqiGate.yqL4:not(.yqPh) .ld4More{flex-wrap:nowrap!important;gap:8px}#yqiGate.yqL4:not(.yqPh) .ld4More button{white-space:nowrap;padding-left:11px;padding-right:11px;font-size:11.5px;flex:1 1 auto;justify-content:center}' +
  '@media (min-width:900px) and (max-height:689px){#yqiGate.yqL4:not(.yqPh) .ld4V{height:461px!important;width:369px!important}}' +
  '@media (min-width:900px) and (min-height:690px){#yqiGate.yqL4:not(.yqPh) .ld4V{height:484px!important;width:388px!important}#yqiGate.yqL4:not(.yqPh) .lgh h1{font-size:38px}#yqiGate.yqL4:not(.yqPh) .fld input{height:42px}#yqiGate.yqL4:not(.yqPh) #yqIn,#yqiGate.yqL4:not(.yqPh) #yqGg{height:44px}#yqiGate.yqL4:not(.yqPh) .lgh{margin-bottom:6px}}' +
  '@keyframes ld8Fl{50%{transform:translateY(-3px)}}@keyframes ld8In{from{opacity:0;transform:translateX(-10px)}to{opacity:1;transform:none}}' +
  '@keyframes ld8Sh{0%,55%{background-position:100% 0}100%{background-position:0 0}}@keyframes ld8Fall{to{transform:translate(var(--dx),125vh)}}' +
  '@media (prefers-reduced-motion:reduce){#yqiGate.yqL4 .ld8Br .ld4Lg,#yqiGate.yqL4 .ld8Nm{animation:none}}';
  document.head.appendChild(st); }
function yld8(){
  if(!gate.classList.contains("yqL4") || gate.classList.contains("yqPh")) return;
  yld8Css(); var lg = gate.querySelector(".ld4Bar .ld4Lg");
  if(lg && !lg.parentNode.classList.contains("ld8Br")){ var br = document.createElement("div"); br.className = "ld8Br"; lg.parentNode.insertBefore(br, lg); br.appendChild(lg);
    var nm = document.createElement("span"); nm.className = "ld8Nm"; nm.innerHTML = "<b>Yunus Quality</b><span>" + "Intelligence".split("").map(function(c){ return "<i style=\"font-style:normal\">" + c + "</i>"; }).join("") + "</span>"; nm.setAttribute("aria-label", "Yunus Quality Intelligence"); br.appendChild(nm);
    } }
// installs YQI as its own window with a desktop icon (the browser's app install)
function yld8App(){ if(!gate.classList.contains("yqL4") || gate.classList.contains("yqPh") || window.YQNATIVE) return;
  if(window.matchMedia && matchMedia("(display-mode: standalone)").matches) return;
  var m = gate.querySelector(".ld4More"); if(!m || $("yqDesk")) return;
  var b = document.createElement("button"); b.type = "button"; b.id = "yqDesk"; b.textContent = "⤓  Download desktop app";
  var how = document.createElement("div"); how.id = "yqDeskHow"; how.hidden = true; how.style.cssText = "width:100%;text-align:center;font-size:12.5px;color:var(--mut);margin-top:4px";
  how.textContent = "Chrome: menu ⋮ → Cast, save and share → Install page as app. Edge: menu … → Apps → Install this site as an app.";
  b.onclick = function(){ var p = INSTP; if(!p){ how.hidden = !how.hidden; return; } p.prompt(); (p.userChoice || Promise.resolve()).then(function(){ INSTP = null; }); };
  m.appendChild(b); m.style.flexWrap = "wrap"; m.style.justifyContent = "center"; m.appendChild(how); }
// the maker's name sits alone at the very bottom of the web page
function yld8Foot(){ var old = gate.querySelector(".ld8Ft"); if(old) old.remove();
  if(!gate.classList.contains("yqL4") || gate.classList.contains("yqPh")) return;
  var all = gate.querySelectorAll("*"), ft = null;
  for(var i = 0; i < all.length && !ft; i++){ var t = (all[i].textContent || "").trim(); if(/^YQI\s*·.*Developed by/.test(t) && t.length < 90) ft = all[i]; }
  if(!ft) return; var n = ft.cloneNode(true); ft.style.display = "none";
  n.classList.add("ld8Ft"); n.innerHTML = "Developed by <b>Hamza Khan</b>"; gate.appendChild(n); }
var yldShell0 = yldShell; yldShell = function(){ yldShell0(); yld8(); };
var yldGroup0 = yldGroup; yldGroup = function(){ yldGroup0(); try{ yld8App(); yld8Foot(); }catch(e){} };
// ----- web sign-in in the proportions of the reference; light / dark follows the device only -----
var YQ9MQ = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;
function yld9Css(){ if($("yld9Css")) return; var st = document.createElement("style"); st.id = "yld9Css"; var q = "#yqiGate.yqL4:not(.yqPh)";
  var R = [
   " .ld4T{display:none}",
   " .bx{position:absolute;inset:0;max-width:none;min-height:560px;padding:0;margin:0;display:block}",
   " .ld4Bar{left:calc(var(--u)*26);right:calc(var(--u)*26);top:calc(var(--u)*16)}",
   " .ld8Br .ld4Lg{width:calc(var(--u)*48)!important;height:calc(var(--u)*48)!important;border-radius:calc(var(--u)*12)}",
   " .ld8Br .ld4Lg img{width:calc(var(--u)*38)!important}",
   " .ld8Nm b{font-size:calc(var(--u)*22)}",
   " .ld8Nm span{font-size:calc(var(--u)*10)}",
   " .ldF{position:absolute;left:28.3%;top:54%;transform:translate(-50%,-50%);width:calc(var(--u)*540);padding:0}",
   " .ldF>*{max-width:none}",
   " .ldF .lg{width:100%!important;max-width:none!important;padding:0!important;margin:0!important;background:none!important;box-shadow:none!important;border:0!important;display:flex;flex-direction:column;align-items:center}",
   " .ldArt{position:absolute;right:9%;top:9.7%;height:84.6%;aspect-ratio:4/5;transform:none;animation:none}",
   " .ld4V{width:100%!important;height:100%!important;min-width:0;border-radius:calc(var(--u)*16);animation:none;box-shadow:none}",
   " .ld4P{right:calc(var(--u)*16);bottom:calc(var(--u)*16)}",
   " .lgh{margin:0 0 calc(var(--u)*32)!important;width:100%}",
   " .lgh h1{font-size:calc(var(--u)*64)!important;letter-spacing:calc(var(--u)*-1.2)!important;margin:0 0 calc(var(--u)*14)!important;text-align:center}",
   " .lgh .sub{font-size:calc(var(--u)*15.5)}",
   " .ld4C{width:calc(var(--u)*446);box-sizing:border-box;display:flex;flex-wrap:wrap;align-content:flex-start;background:var(--card);border:1px solid var(--line);border-radius:calc(var(--u)*28);padding:calc(var(--u)*28);box-shadow:0 calc(var(--u)*10) calc(var(--u)*40) rgba(0,0,0,.055);animation:none}",
   " .ld4C>*{width:100%}",
   " .ld4C .row{display:contents}",
   " .ld4C label{position:absolute;width:1px!important;height:1px;overflow:hidden;clip-path:inset(50%)}",
   " .lg .fld{margin:0 0 calc(var(--u)*12)}",
   " .lg .fld input{height:calc(var(--u)*40);border-radius:calc(var(--u)*8);font-size:calc(var(--u)*15);padding-top:0;padding-bottom:0}",
   " .lg #yqGg{height:calc(var(--u)*40);padding:0!important;border-radius:calc(var(--u)*8);border-color:transparent!important;font-size:calc(var(--u)*15)}",
   " .ld4C .ld4Or{margin:calc(var(--u)*12) 0;font-size:calc(var(--u)*11.5)}",
   " .lg #yqIn{width:100%;height:calc(var(--u)*40);margin:0;border-radius:calc(var(--u)*8);padding:0;font-size:calc(var(--u)*15)}",
   " .lg .su-new{display:none}",
   " .lg .r2{width:auto!important;flex:1 1 0;margin:calc(var(--u)*10) 0 0;padding:0!important;justify-content:flex-start}",
   " .lg .r2 span:empty{display:none}",
   " .lg .r2 button{margin:0!important;padding:4px 0!important;width:auto!important;min-width:0!important;font-size:calc(var(--u)*13)}",
   " .lg #yqUp{width:auto!important;flex:0 0 auto;border:0;margin:calc(var(--u)*10) 0 0;padding:4px 0;text-align:right;font-size:calc(var(--u)*13)}",
   " .ld4C .ld4Alt{display:flex;justify-content:center;gap:calc(var(--u)*22);border-top:1px solid var(--line);margin-top:calc(var(--u)*14);padding-top:calc(var(--u)*10)}",
   " .ld4Alt button{margin:0!important;width:auto!important;display:flex;align-items:center;gap:6px;background:none!important;border:0!important;padding:4px 0!important;color:var(--mut)!important;font-size:calc(var(--u)*13)!important}",
   " .ld4Alt svg{width:calc(var(--u)*15);height:calc(var(--u)*15)}",
   " .ld4More{display:flex;flex-direction:column;align-items:center;margin-top:calc(var(--u)*24);animation:none}",
   " .ld4More #yqDesk{margin:0!important;width:auto!important;height:calc(var(--u)*40);flex:0 0 auto!important;padding:0 calc(var(--u)*18)!important;border-radius:calc(var(--u)*8);background:var(--soft)!important;border:0!important;color:var(--ink)!important;font-size:calc(var(--u)*15)!important}",
   " .ld8Ft{left:0;right:0;transform:none;text-align:center;white-space:nowrap}"
  ];
  st.textContent = "@media (min-width:900px){" + R.map(function(r){ return q + r; }).join("") + "}";
  document.head.appendChild(st); }
function yld9Fit(){ var bx = gate.querySelector(".bx"); if(!bx || !bx.clientHeight || !gate.classList.contains("yqL4")) return;
  var z = innerHeight / bx.clientHeight, u = Math.min(1.3, Math.max(.82, Math.min(innerHeight / 924, innerWidth / 1500)));
  gate.style.setProperty("--u", (u / z) + "px"); }
window.addEventListener("resize", function(){ yld9Fit(); });
function yld9Alt(){ var c = gate.querySelector(".ld4C"), m = gate.querySelector(".ld4More"); if(!c || !m || window.innerWidth < 900 || c.querySelector(".ld4Alt")) return;
  var d = document.createElement("div"); d.className = "ld4Alt"; ["yqFlIn", "yqQrIn"].forEach(function(id){ if($(id)) d.appendChild($(id)); }); if(d.firstChild) c.appendChild(d); }
function yld9(){ if(!gate.classList.contains("yqL4") || gate.classList.contains("yqPh")) return;
  yld9Css(); gate.classList.toggle("yqDk", !!(YQ9MQ && YQ9MQ.matches));
  var e = $("yqE"), pw = $("yqP"); if(e){ e.setAttribute("aria-label", "Email"); e.placeholder = "Enter your email"; } if(pw){ pw.setAttribute("aria-label", "Password"); pw.placeholder = "Enter your password"; } yld9Alt(); requestAnimationFrame(yld9Fit); }
try{ YQ9MQ.addEventListener("change", function(){ if(gate.classList.contains("yqL4") && !gate.classList.contains("yqPh")) gate.classList.toggle("yqDk", YQ9MQ.matches); }); }catch(e){}
var yldShell1 = yldShell; yldShell = function(){ yldShell1(); yld9(); };
var yldGroup1 = yldGroup; yldGroup = function(){ yldGroup1(); try{ yld9(); }catch(e){} };
var showGateLd0 = showGate; showGate = function(html){ var r = showGateLd0.apply(this, arguments); try{ yldShell(); }catch(e){} return r; };
// buttons after the email form: same buttons (same ids, same actions), only grouped
function yldGroup(){ if(!gate.classList.contains("yqL4")) return; var l4 = gate.querySelector(".lg"); if(l4 && $("yqIn")) yld4Group(l4); }
var loginScreenLd0 = loginScreen; loginScreen = function(){ var r = loginScreenLd0.apply(this, arguments); try{ yldGroup(); }catch(e){} return r; };
// ---------- one link for every team (24 Dec 2026, owner's yes): department tabs beside the logo on the sign-in page ----------
// QC, QA, SOMOS and Management sign in with email or Google; Floor and Accessories with user name and password (Floor sign-in).
// A tab only picks the sign-in form: what a person can open still comes from People. "More" lists departments that are not on yet.
// The device remembers the last tab (a floor computer opens straight on Floor sign-in). The YQI phone app (APK) shows the same tabs (24 Dec 2026).
var YQDP = [["qc", "QC", "e"], ["qa", "QA", "e"], ["somos", "SOMOS", "e"], ["mgmt", "Management", "e"], ["floor", "Floor", "u"], ["acc", "Accessories", "u"]];
var YQDP_MORE = [["dqa", "DQA"], ["qms", "QMS"], ["lab", "Lab"], ["cut", "Cutting"], ["stitch", "Stitching"], ["pack", "Finishing & Packing"], ["merch", "Merchandising"], ["plan", "Planning"], ["ie", "IE"], ["pe", "PE / Pattern"]];
var YQDP_I = {
  qc: '<path d="M12 3l7 3v6c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  qa: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M8.5 11h7M8.5 15h4.5"/>',
  somos: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4M8 14h3M8 17h6"/>',
  mgmt: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  floor: '<path d="M3 21V10l5 3V10l5 3V7l8 4v10z"/><path d="M7 21v-3M12 21v-3M17 21v-3"/>',
  acc: '<path d="M4 9l8-5 8 5v6l-8 5-8-5z"/><circle cx="12" cy="12" r="2"/>',
  dqa: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5M8.5 11l2 2 3-3.5"/>',
  qms: '<path d="M4 6h16M4 12h16M4 18h10"/><circle cx="19" cy="18" r="2"/>',
  lab: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/><path d="M7.5 15h9"/>',
  cut: '<circle cx="6" cy="7" r="3"/><circle cx="6" cy="17" r="3"/><path d="M8.5 8.5L20 19M8.5 15.5L20 5"/>',
  stitch: '<path d="M4 20L20 4"/><path d="M6 14l4 4M10 10l4 4M14 6l4 4"/>',
  pack: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
  merch: '<path d="M6 7h12l-1 13H7z"/><path d="M9 7a3 3 0 0 1 6 0"/>',
  plan: '<path d="M4 19h16M7 16V9M12 16V5M17 16v-4"/>',
  ie: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
  pe: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
  grid: '<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>',
  down: '<path d="M6 9l6 6 6-6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', srch: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4-4"/>'};
function yqDpIc(k, s){ return '<svg viewBox="0 0 24 24" width="' + (s || 16) + '" height="' + (s || 16) + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + YQDP_I[k] + '</svg>'; }
function yqDpGet(){ var k = lsGet("yqi_dpt") || ""; return YQDP.some(function(d){ return d[0] === k; }) ? k : ""; }
function yqDpUser(k){ return k === "floor" || k === "acc"; }
function yqDpName(k){ var d = YQDP.filter(function(x){ return x[0] === k; })[0]; return d ? d[1] : ""; }
function yqDpCss(){ if($("yqDpCss")) return; var st = document.createElement("style"); st.id = "yqDpCss"; st.textContent =
  "#yqDp{font-family:Manrope,system-ui,sans-serif;-webkit-tap-highlight-color:transparent}" +
  "#yqDp button{font:inherit;cursor:pointer;border:0;margin:0;-webkit-appearance:none;appearance:none}" +
  // PC: one row beside the logo, up to the right edge of the video
  "#yqDp.yqDpPc{position:fixed;z-index:7;top:calc(var(--u,1px)*16);left:calc(var(--u,1px)*300);right:9%;height:calc(var(--u,1px)*52);box-sizing:border-box;display:flex;align-items:center;gap:4px;padding:5px;background:#e8efdf;border-radius:16px}" +
  "#yqDp.yqDpPc .dpT{flex:none;display:flex;align-items:center;gap:7px;height:100%;padding:0 calc(var(--u,1px)*16);border-radius:12px;background:transparent;color:#56664c;font-weight:700;font-size:calc(var(--u,1px)*13.5);white-space:nowrap}" +
  "#yqDp.yqDpPc .dpT:hover{color:#1E4514;background:rgba(255,255,255,.5)}" +
  "#yqDp.yqDpPc .dpT.on{background:#fff;color:#1E4514;box-shadow:0 4px 14px -6px rgba(30,69,20,.45),inset 0 0 0 1.5px #A5CC39}" +
  "#yqDp.yqDpPc .dpM{margin-left:auto;color:#2F5A1A}#yqDp.yqDpPc .dpM.op{background:#fff}" +
  "#yqDp .dpDd{position:absolute;right:0;top:calc(100% + 10px);width:440px;background:#fff;border:1px solid #e3eadb;border-radius:18px;box-shadow:0 30px 60px -24px rgba(20,50,20,.45);padding:12px;box-sizing:border-box;z-index:8;color:#2c3b22}" +
  "#yqDp .dpDh{font-size:13.5px;font-weight:800;color:#1E4514;padding:4px 8px 10px;display:flex;justify-content:space-between;align-items:baseline}#yqDp .dpDh small{font-size:11.5px;font-weight:600;color:#8a977f}" +
  "#yqDp .dpDg{display:grid;grid-template-columns:1fr 1fr;gap:2px}" +
  "#yqDp .dpDi{display:flex;align-items:center;gap:9px;padding:7px 8px;border-radius:10px;font-size:13px}#yqDp .dpDi b{flex:1;font-weight:700}" +
  "#yqDp .dpDi i,#yqDpSh .dpDi i{font-style:normal;font-size:10.5px;font-weight:700;color:#98a38e;background:#f1f3ee;padding:2px 7px;border-radius:20px}" +
  "#yqDp .dpDi span,#yqDpSh .dpDi span{width:28px;height:28px;border-radius:8px;display:grid;place-items:center;background:#f0f5e9;color:#3f6a24;flex:none}" +
  "@media (max-width:1240px){#yqDp.yqDpPc .dpT{padding:0 10px;font-size:12.5px}#yqDp.yqDpPc .dpT svg{display:none}#yqDp.yqDpPc .dpM svg{display:inline}}" +
  "#yqiGate.yqDk #yqDp.yqDpPc{background:rgba(255,255,255,.06)}#yqiGate.yqDk #yqDp.yqDpPc .dpT{color:#b9c8bc}#yqiGate.yqDk #yqDp.yqDpPc .dpT.on,#yqiGate.yqDk #yqDp.yqDpPc .dpM.op{background:#1d2a20;color:#CBEA7A}#yqiGate.yqDk #yqDp.yqDpPc .dpM{color:#CBEA7A}" +
  // phone: all departments at once in big buttons under the logo, "More" opens a panel from the bottom
  "#yqDp.yqDpPh{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;background:#e8efdf;padding:5px;border-radius:18px;margin:12px 0 6px;width:100%;box-sizing:border-box;text-align:center}" +
  "#yqDp.yqDpPh .dpT{height:62px;border-radius:14px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;background:transparent;color:#4d5d43;font-weight:700;font-size:12.5px;line-height:1.1;padding:0 2px;min-width:0}" +
  "#yqDp.yqDpPh .dpT span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
  "#yqDp.yqDpPh .dpT.on{background:#fff;color:#1E4514;box-shadow:0 4px 14px -6px rgba(30,69,20,.45),inset 0 0 0 1.5px #A5CC39}" +
  "#yqDp.yqDpPh .dpM{grid-column:1/-1;height:46px;flex-direction:row;gap:8px;font-size:13px;color:#2F5A1A;background:rgba(255,255,255,.55)}" +
  "#yqiGate.yqDk #yqDp.yqDpPh{background:#222922}#yqiGate.yqDk #yqDp.yqDpPh .dpT{color:#9dac94}#yqiGate.yqDk #yqDp.yqDpPh .dpT.on{background:#161b16;color:#CBEA7A;box-shadow:inset 0 0 0 1.5px #6FA51F}#yqiGate.yqDk #yqDp.yqDpPh .dpM{background:#1b211b;color:#CBEA7A}" +
  "#yqDpSh{position:fixed;inset:0;z-index:2147483000;font-family:Manrope,system-ui,sans-serif}#yqDpSh .ov{position:absolute;inset:0;background:rgba(8,16,10,.45)}" +
  "#yqDpSh .sh{position:absolute;left:0;right:0;bottom:0;max-height:76vh;background:#fff;color:#2c3b22;border-radius:24px 24px 0 0;box-shadow:0 -20px 50px rgba(0,0,0,.25);padding:10px 18px calc(18px + env(safe-area-inset-bottom));display:flex;flex-direction:column;box-sizing:border-box}" +
  "#yqDpSh .gr{width:44px;height:5px;border-radius:5px;background:#d6dfcd;margin:0 auto 12px}#yqDpSh .hd{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}#yqDpSh .hd b{font-size:18px;font-weight:800;color:#1E4514}" +
  "#yqDpSh .hd button{border:0;background:none;color:#6b7a60;padding:6px;cursor:pointer}" +
  "#yqDpSh input{width:100%;height:44px;border-radius:12px;border:1px solid #e3eadb;background:#f2f6ec;padding:0 12px;font:500 15px Manrope,system-ui,sans-serif;box-sizing:border-box;margin-bottom:8px;color:#2c3b22}" +
  "#yqDpSh .ls{overflow:auto;flex:1}#yqDpSh .dpDi{display:flex;align-items:center;gap:12px;height:52px;border-bottom:1px solid #f1f4ee;font-size:15px}#yqDpSh .dpDi b{flex:1;font-weight:700}#yqDpSh .dpDi span{width:36px;height:36px;border-radius:10px}" +
  "#yqDpSh .ft{font-size:12px;color:#8a977f;text-align:center;padding-top:10px}";
  document.head.appendChild(st); }
function yqDpMoreHtml(ph){ return YQDP_MORE.map(function(d){ return '<div class="dpDi" data-n="' + esc(d[1].toLowerCase()) + '"><span>' + yqDpIc(d[0], ph ? 18 : 16) + '</span><b>' + esc(d[1]) + '</b><i>Soon</i></div>'; }).join(""); }
function yqDpSheet(){ var old = $("yqDpSh"); if(old) old.remove(); var s = document.createElement("div"); s.id = "yqDpSh";
  s.innerHTML = '<div class="ov"></div><div class="sh" role="dialog" aria-label="More departments"><div class="gr"></div><div class="hd"><b>More departments</b><button type="button" aria-label="Close">' + yqDpIc("x", 20) + '</button></div><input type="search" placeholder="Search department" aria-label="Search department"><div class="ls">' + yqDpMoreHtml(1) + '</div><div class="ft">The YQI owner turns a department on when its team is ready.</div></div>';
  var shut = function(){ s.remove(); }; s.querySelector(".ov").onclick = shut; s.querySelector(".hd button").onclick = shut;
  s.querySelector("input").oninput = function(){ var q = this.value.trim().toLowerCase(); s.querySelectorAll(".dpDi").forEach(function(r){ r.style.display = !q || r.dataset.n.indexOf(q) >= 0 ? "" : "none"; }); };
  (gate.parentNode ? gate : document.body).appendChild(s); }
function yqDpPick(k){ if(!k) return; lsSet("yqi_dpt", k); var onFl = !!$("yqFin");
  if(yqDpUser(k)){ if(onFl) yqDpText(k, true); else yqFloorLogin(); return; }
  if(onFl) loginScreen(); else yqDpText(k, false); }
// the heading and the hint follow the chosen tab
function yqDpText(k, fl){ var el = $("yqDp"); if(el) el.querySelectorAll(".dpT[data-k]").forEach(function(b){ var on = b.dataset.k === k; b.classList.toggle("on", on); b.setAttribute("aria-selected", on ? "true" : "false"); });
  var lg = gate.querySelector(".lg"); if(!lg) return; var h = lg.querySelector(".lgh h1"), sub = lg.querySelector(".lgh .sub");
  if(fl){ var acc = k === "acc"; if(h) h.textContent = acc ? "Accessories sign-in" : "Floor sign-in";
    if(sub) sub.textContent = acc ? "For accessories inspection: user name acc-1 to acc-5 and the password the YQI owner gave you" : "For a production floor: use the user name and password the YQI owner gave you";
    var u = $("yqFu"); if(u) u.placeholder = acc ? "For example acc-1" : "For example ytm7-a2";
    var bk = $("yqFbk"); if(bk) bk.style.display = "none"; }
  else { if(sub) sub.innerHTML = "Signing in as <b>" + esc(yqDpName(k)) + "</b> · company or Gmail email";
    var fi = $("yqFlIn"); if(fi) fi.style.display = "none"; } }
function yqDpBar(){ var old = $("yqDp"), lg = gate.querySelector(".lg"), fl = !!$("yqFin"), em = !!$("yqIn");
  if(!lg || !(fl || em) || gate.style.display === "none"){ if(old) old.remove(); return; }
  yqDpCss(); var k = yqDpGet() || (fl ? "floor" : "qc"); if(fl && !yqDpUser(k)) k = "floor"; if(em && yqDpUser(k)) k = "qc";
  var ph = gate.classList.contains("yqPh") || !gate.classList.contains("yqL4");
  if(old) old.remove(); var el = document.createElement("div"); el.id = "yqDp"; el.className = ph ? "yqDpPh" : "yqDpPc"; el.setAttribute("role", "tablist"); el.setAttribute("aria-label", "Department");
  el.innerHTML = YQDP.map(function(d){ return '<button type="button" role="tab" class="dpT" data-k="' + d[0] + '">' + yqDpIc(d[0], ph ? 21 : 16) + '<span>' + d[1] + '</span></button>'; }).join("") +
    '<button type="button" class="dpT dpM" aria-haspopup="true" aria-expanded="false">' + (ph ? yqDpIc("grid", 20) : "") + '<span>More</span>' + yqDpIc("down", 15) + '</button>';
  if(ph){ var lgo = lg.querySelector(".lgh .lgo"); if(lgo) lgo.parentNode.insertBefore(el, lgo.nextSibling); else lg.insertBefore(el, lg.firstChild); }
  else gate.appendChild(el);
  el.querySelectorAll(".dpT[data-k]").forEach(function(b){ b.onclick = function(){ yqDpPick(b.dataset.k); }; });
  var mb = el.querySelector(".dpM"); mb.onclick = function(ev){ ev.stopPropagation(); if(ph) return yqDpSheet();
    var dd = el.querySelector(".dpDd"); if(dd){ dd.remove(); mb.classList.remove("op"); mb.setAttribute("aria-expanded", "false"); return; }
    dd = document.createElement("div"); dd.className = "dpDd"; dd.innerHTML = '<div class="dpDh">More departments<small>The YQI owner turns each one on</small></div><div class="dpDg">' + yqDpMoreHtml(0) + '</div>';
    dd.onclick = function(e){ e.stopPropagation(); }; el.appendChild(dd); mb.classList.add("op"); mb.setAttribute("aria-expanded", "true");
    var off = function(){ var d2 = el.querySelector(".dpDd"); if(d2) d2.remove(); mb.classList.remove("op"); mb.setAttribute("aria-expanded", "false"); document.removeEventListener("click", off); }; setTimeout(function(){ document.addEventListener("click", off); }, 0); };
  yqDpText(k, fl); }
var yldShellDp0 = yldShell; yldShell = function(){ yldShellDp0(); try{ yqDpBar(); }catch(e){} };
var loginScreenDp0 = loginScreen; loginScreen = function(note){
  // a floor or accessories device opens straight on its own sign-in
  if(!note && !yqFloorTok() && !lsGet("yqi_flnote") && yqDpUser(yqDpGet())) return yqFloorLogin();
  var r = loginScreenDp0.apply(this, arguments); try{ yqDpBar(); }catch(e){} return r; };
var yqFloorLoginDp0 = yqFloorLogin; yqFloorLogin = function(){ var r = yqFloorLoginDp0.apply(this, arguments); try{ yqDpBar(); }catch(e){} return r; };

// ---------- View as a team (25 Dec 2026): the owner sees YQI exactly as one person of QC, QA, SOMOS, Management, a floor or an accessories user sees it ----------
// The department tab on the sign-in page is only the way in; what a person sees comes from their access in People. So the owner picks a team and a person,
// and YQI opens with that person's access: same screens, same hidden sections, same phone app. View only: nothing is saved in their name (the QA server
// refuses every change from this sign-in too), People and access are not touched, and "Back to owner" ends it. It lasts only in this tab or app session.
var YQVA_OK = ["chats", "calls", "meets", "inbox", "status", "star", "cblob", "cblobc"];   // the owner's own chat keeps working
function yqVa(){ if(window.__yqVaC !== undefined) return window.__yqVaC; var v = null; try{ v = JSON.parse(sessionStorage.getItem("yqi_va") || "null"); }catch(e){} if(v && !(v.e || (v.fl && v.fl.uid))) v = null; window.__yqVaC = v; return v; }
function yqVaClear(){ try{ sessionStorage.removeItem("yqi_va"); sessionStorage.removeItem("yqi_vat"); }catch(e){} window.__yqVaC = null; window.YQVAON = 0; }
function yqVaTok(){ try{ return JSON.parse(sessionStorage.getItem("yqi_vat") || "null"); }catch(e){ return null; } }
function yqVaEnd(pick){ var v = yqVa(), c = yqVaTok(), t = v && v.fl ? v.fl.t : c && c.t; yqVaClear(); try{ if(pick) sessionStorage.setItem("yqi_va_pick", pick); ssSet("yqi_cur", ""); }catch(e){}
  var go = function(){ location.reload(); }; if(t) (window.__yqF0 || fetch)("/qa/api/logout", {method: "POST", headers: {authorization: "Bearer " + t}}).then(go, go); else go(); }
function yqVaDep(k){ return [["qc", "QC"], ["qa", "QA"], ["somos", "SOMOS"], ["mgmt", "Management"], ["floor", "Floor"], ["acc", "Accessories"]].filter(function(d){ return d[0] === k; }).map(function(d){ return d[1]; })[0] || k; }
var yqVaSaidAt = 0; function yqVaNo(){ var e = new Error("View only: nothing is saved while you see YQI as " + ((yqVa() || {}).n || "another person") + "."); e.code = "permission-denied";
  if(Date.now() - yqVaSaidAt > 4000){ yqVaSaidAt = Date.now(); try{ toastQ("View only · nothing is saved while you see YQI as " + ((yqVa() || {}).n || "another person")); }catch(x){} } return Promise.reject(e); }
// the QA part (inspections, phone app) gets its own view-only sign-in for this person
function yqVaSso(fresh){ var va = yqVa(), mob = qaPhone(), c = yqVaTok(); if(!va || !va.e) return Promise.reject(new Error("View as is not set"));
  if(!fresh && c && c.e === va.e && c.t && !!c.pm === mob) return Promise.resolve(c);
  return yqTok().then(function(t){ return fetch("/qa/api/viewas", {method: "POST", headers: {authorization: "Bearer " + t, "content-type": "application/json"}, body: JSON.stringify({email: va.e, mob: mob})}); })
    .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){ if(!r.ok){ var er = new Error(j.error || ("QA is not reachable (" + r.status + ")")); er.qaHttp = r.status; throw er; }
      var v = {e: va.e, t: j.token, mob: !!j.mob, pm: mob, uid: j.me && j.me.id}; try{ sessionStorage.setItem("yqi_vat", JSON.stringify(v)); }catch(e){} return v; }); }); }
// saves are stopped on this device too (Firestore and YQI's own servers), with one short note
function yqVaHook(){ if(!yqVa() || !window.firebase) return; var F = firebase.firestore, D = F.DocumentReference.prototype, C = F.CollectionReference.prototype, B = F.WriteBatch && F.WriteBatch.prototype, FP = F.Firestore && F.Firestore.prototype; if(D.__yqVa) return; D.__yqVa = 1;
  var ok = function(p){ return YQVA_OK.indexOf(String(p || "").split("/")[0]) >= 0; }, on = function(){ return !!window.YQVAON; };
  ["set", "update", "delete"].forEach(function(m){ var o = D[m]; D[m] = function(){ if(on() && !ok(this.path)) return yqVaNo(); return o.apply(this, arguments); };
    if(B){ var ob = B[m]; B[m] = function(ref){ if(on() && !(ref && ok(ref.path))) this.__yqVaNo = 1; return ob.apply(this, arguments); }; } });
  var oa = C.add; C.add = function(){ if(on() && !ok(this.path)) return yqVaNo(); return oa.apply(this, arguments); };
  if(B){ var oc = B.commit; B.commit = function(){ if(this.__yqVaNo) return yqVaNo(); return oc.apply(this, arguments); }; }
  if(FP && FP.runTransaction){ var ot = FP.runTransaction; FP.runTransaction = function(){ if(on()) return yqVaNo(); return ot.apply(this, arguments); }; } }
(function(){ if(!yqVa() || window.__yqF0) return; var f0 = window.fetch; if(!f0) return; window.__yqF0 = f0;
  window.fetch = function(u, o){ try{ var m = String((o && o.method) || (u && typeof u === "object" && u.method) || "GET").toUpperCase(); if(window.YQVAON && m !== "GET" && m !== "HEAD"){ var url = new URL(typeof u === "string" ? u : u.url, location.href);
      if((url.origin === location.origin && /^\/(api|qa\/api)\//.test(url.pathname) && !/^\/qa\/api\/(viewas|logout)$/.test(url.pathname)) || /^yqi-push\./.test(url.hostname)){ yqVaNo().catch(function(){}); return Promise.resolve(new Response(JSON.stringify({error: "View only: nothing is saved while you see YQI as another person."}), {status: 403, headers: {"content-type": "application/json"}})); } } }catch(e){}
    return f0.apply(this, arguments); }; })();
// a floor or accessories user: the same floor screen they get after their floor sign-in
function yqVaFloor(){ try{ if(HOMEON) showHome(false); }catch(e){} try{ yqFloorStart(); }catch(e){ yqVaEnd(); } }
// ---------- the bar on top while viewing ----------
function yqVaCss(){ if($("yqVaCss")) return; var st = document.createElement("style"); st.id = "yqVaCss"; st.textContent =
  "#yqVaBar{position:fixed;z-index:2147483600;top:calc(env(safe-area-inset-top) + 6px);left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:8px;max-width:calc(100vw - 16px);box-sizing:border-box;padding:5px 5px 5px 12px;border-radius:99px;background:#1E4514;color:#fff;font:600 13px/1.25 Inter,Manrope,system-ui,sans-serif;box-shadow:0 10px 28px -10px rgba(10,30,10,.55),inset 0 0 0 1.5px #A5CC39}" +
  "#yqVaBar svg{flex:none;color:#CBEA7A}#yqVaBar .t{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer}#yqVaBar .t small{font-weight:500;color:#cfe3c2}#yqVaBar button{flex:none;min-height:32px;border-radius:99px;border:0;padding:0 12px;font:700 12.5px Inter,sans-serif;cursor:pointer}" +
  "#yqVaBar .sw{background:rgba(255,255,255,.14);color:#fff}#yqVaBar .bk{background:#CBEA7A;color:#15300c}#yqVaBar.mn .t small,#yqVaBar.mn .sw{display:none}@media(max-width:560px){#yqVaBar .t small,#yqVaBar .sw{display:none}#yqVaBar{top:auto;bottom:calc(env(safe-area-inset-bottom) + 78px)}}" +
  "#yqVaP{position:fixed;inset:0;z-index:2147483500;display:flex;align-items:center;justify-content:center;color-scheme:light dark;font:500 14.5px/1.45 Inter,Manrope,system-ui,sans-serif}#yqVaP .ov{position:absolute;inset:0;background:rgba(8,16,10,.5)}" +
  "#yqVaP .bx{position:relative;width:min(620px,calc(100vw - 24px));max-height:calc(100vh - 40px);display:flex;flex-direction:column;background:light-dark(#fff,#111a16);color:light-dark(#15200f,#e9f1ec);border-radius:22px;box-shadow:0 30px 70px -20px rgba(0,0,0,.5);overflow:hidden}" +
  "@media(max-width:620px){#yqVaP{align-items:flex-end}#yqVaP .bx{width:100%;max-height:86vh;border-radius:22px 22px 0 0;padding-bottom:env(safe-area-inset-bottom)}}" +
  ".vaW{padding:18px 18px 16px;overflow:auto;display:flex;flex-direction:column;gap:12px;min-height:0}.vaW h3{margin:0;font:800 20px/1.2 'Inter Tight',Inter,sans-serif;display:flex;align-items:center;gap:10px}.vaW h3 span{flex:1}.vaW .x{border:0;background:none;color:inherit;font-size:20px;cursor:pointer;min-width:40px;min-height:40px;border-radius:12px}" +
  ".vaW .s{color:light-dark(#56654e,#9aac93);font-size:13.5px;margin:0}.vaG{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}@media(max-width:420px){.vaG{grid-template-columns:repeat(2,1fr)}}" +
  ".vaG button{display:flex;flex-direction:column;align-items:flex-start;gap:6px;min-height:84px;padding:12px;border-radius:16px;border:1px solid light-dark(#dde5d6,#23312a);background:light-dark(#f6f9f2,#0c1310);color:inherit;text-align:left;font:inherit;cursor:pointer}" +
  ".vaG button:hover,.vaG button.on{border-color:#7DB82E}.vaG button.on{background:light-dark(#e6f3dc,#16301f)}.vaG button span{width:32px;height:32px;border-radius:10px;display:grid;place-items:center;background:light-dark(#e8efdf,#16301f);color:light-dark(#3f6a24,#CBEA7A)}.vaG b{font-weight:800}.vaG small{color:light-dark(#56654e,#9aac93);font-size:12.5px}" +
  ".vaL{display:flex;flex-direction:column;gap:6px}.vaL input{min-height:44px;border-radius:12px;border:1px solid light-dark(#dde5d6,#23312a);background:light-dark(#f2f6ee,#0c1310);color:inherit;padding:0 12px;font:500 16px Inter,sans-serif;width:100%;box-sizing:border-box}" +
  ".vaL .r{display:flex;align-items:center;gap:12px;min-height:56px;padding:6px 10px;border-radius:14px;border:1px solid transparent;background:none;color:inherit;text-align:left;font:inherit;cursor:pointer;width:100%}.vaL .r:hover{border-color:light-dark(#dde5d6,#23312a);background:light-dark(#f6f9f2,#0c1310)}" +
  ".vaL .r i{width:38px;height:38px;border-radius:50%;flex:none;display:grid;place-items:center;font-style:normal;font-weight:800;background:light-dark(#e6f3dc,#16301f);color:light-dark(#2a7d12,#CBEA7A);overflow:hidden}.vaL .r i img{width:100%;height:100%;object-fit:cover}.vaL .r div{flex:1;min-width:0}.vaL .r b{display:block;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.vaL .r small{display:block;color:light-dark(#56654e,#9aac93);font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.vaL .r em{font-style:normal;font-weight:700;color:#2a7d12}" +
  ".vaL .no{padding:16px;text-align:center;color:light-dark(#56654e,#9aac93)}.vaM{font-weight:600;min-height:18px;color:#b02722}";
  document.head.appendChild(st); }
function yqVaUi(){ var va = yqVa(); if(!va || $("yqVaBar")) return; yqVaCss(); window.YQVAEM = va.e || "";
  // a Sign out button on that person's screens takes the owner back, it does not sign the owner out
  try{ if(AUTH && !AUTH.__yqVa){ AUTH.__yqVa = 1; AUTH.signOut = function(){ yqVaEnd(); return new Promise(function(){}); }; } }catch(e){} var b = document.createElement("div"); b.id = "yqVaBar"; b.setAttribute("role", "status");
  b.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg><span class="t" title="Make smaller"></span><button type="button" class="sw">Switch</button><button type="button" class="bk">Back to owner</button>';
  b.querySelector(".t").innerHTML = 'Viewing as <b>' + esc(yqVaDep(va.d)) + ' · ' + esc(va.n || va.e || "") + '</b> <small>· view only</small>';
  b.querySelector(".t").onclick = function(){ b.classList.toggle("mn"); }; b.querySelector(".sw").onclick = function(){ yqVaEnd(va.d || "1"); }; b.querySelector(".bk").onclick = function(){ yqVaEnd(); };
  (document.body || document.documentElement).appendChild(b); }
// ---------- choose a team and a person ----------
function yqVaIni(n){ return String(n || "?").split(/[\s.@_-]+/).filter(Boolean).slice(0, 2).map(function(w){ return w.charAt(0).toUpperCase(); }).join("") || "?"; }
function yqVaPeople(){ var P = (window.YQCHAT && YQCHAT.people) ? YQCHAT.people() : {}, N = {}, ph = {};
  Object.keys(P).forEach(function(u){ var p = P[u], e = String(p.email || "").toLowerCase(); if(e){ N[e] = p.name || N[e]; if(p.pt) ph[e] = p.pt; } });
  var E = {}; [LEVELS.m, LEVELS.rl, LEVELS.du, LEVELS.hx].forEach(function(o){ Object.keys(o || {}).forEach(function(e){ E[String(e).toLowerCase()] = 1; }); }); EDITORS.concat(LOCKS, LEVELS.mg || []).forEach(function(e){ E[String(e).toLowerCase()] = 1; });
  var out = {qc: [], qa: [], somos: [], mgmt: []}; Object.keys(E).forEach(function(e){ if(!e || e === OWNER_EMAIL || (LEVELS.cu || {})[e]) return; var l = lvOf(e), r = roleOf(e), qu = typeof qaUserOf === "function" ? qaUserOf(e) : null, row = {e: e, n: N[e] || (qu && qu.name ? String(qu.name).replace(/ · [^·]+$/, "") : "") || e.split("@")[0], ph: ph[e] || ""};
    if(l === "auth" || RANK[r] || r === "head" || (LEVELS.mg || []).indexOf(e) >= 0) out.mgmt.push(Object.assign({lb: l === "auth" && !RANK[r] ? "Authorised · can change data" : (ROLEN[r] || "Management") + (EDITORS.indexOf(e) >= 0 ? " · Edit" : "")}, row));
    else if(l === "qa") out.qa.push(Object.assign({lb: r ? (LVN[r] || r) : "QA · phone app, own reports on the web"}, row));
    else if(l === "qc") out.qc.push(Object.assign({lb: "QC · phone app only"}, row));
    if(hasDuty("somos", e)) out.somos.push(Object.assign({lb: "SOMOS · books inspections"}, row)); });
  Object.keys(out).forEach(function(k){ out[k].sort(function(a, b){ return a.n.localeCompare(b.n); }); }); return out; }
function yqVaRender(B, want, shut){ yqVaCss(); var W = document.createElement("div"); W.className = "vaW"; B.innerHTML = ""; B.appendChild(W);
  if(!(EMAIL === OWNER_EMAIL && !window.YQVAON)){ W.innerHTML = '<p class="s">Only the YQI owner can see YQI as another team.</p>'; return; }
  var L = yqVaPeople(), FU = null, cur = want && want !== "1" ? want : "";
  var count = function(k){ if(k === "floor" || k === "acc") return FU ? FU[k].length + (FU[k].length === 1 ? " user" : " users") : "Loading…"; var n = L[k].length; return n + (n === 1 ? " person" : " people"); };
  var draw = function(){ var list = cur ? (cur === "floor" || cur === "acc" ? (FU ? FU[cur] : null) : L[cur]) : null;
    W.innerHTML = '<h3><span>View as a team</span>' + (shut ? '<button type="button" class="x" aria-label="Close">✕</button>' : '') + '</h3><p class="s">Pick a team, then a person. YQI opens exactly as that person sees it, with their access from People. View only: nothing is saved in their name, and access does not change.</p>' +
      '<div class="vaG" role="tablist">' + YQDP.map(function(d){ return '<button type="button" role="tab" aria-selected="' + (cur === d[0]) + '" class="' + (cur === d[0] ? 'on' : '') + '" data-k="' + d[0] + '"><span>' + yqDpIc(d[0], 18) + '</span><b>' + esc(d[1]) + '</b><small>' + esc(count(d[0])) + '</small></button>'; }).join("") + '</div>' +
      (cur ? '<div class="vaL">' + (list && list.length > 6 ? '<input type="search" placeholder="Search a name" aria-label="Search a name">' : '') + '<div class="vaM" role="alert"></div>' +
        (!list ? '<div class="no">Loading…</div>' : !list.length ? '<div class="no">Nobody in ' + esc(yqVaDep(cur)) + ' yet. ' + (cur === "floor" || cur === "acc" ? "Give a floor or accessories user a password in People › Floor sign-ins first." : "Give someone this access in People first.") + '</div>' :
          list.map(function(p, i){ return '<button type="button" class="r" data-i="' + i + '" data-n="' + esc((p.n + " " + (p.e || p.u || "") + " " + (p.lb || "")).toLowerCase()) + '"><i>' + (p.ph ? '<img alt="" src="' + esc(p.ph) + '">' : esc(yqVaIni(p.n))) + '</i><div><b>' + esc(p.n) + '</b><small>' + esc(p.lb || "") + (p.e ? ' · ' + esc(p.e) : p.u ? ' · ' + esc(p.u) : '') + '</small></div><em>View</em></button>'; }).join("")) + '</div>' : '');
    var x = W.querySelector(".x"); if(x) x.onclick = shut;
    W.querySelectorAll(".vaG button").forEach(function(b){ b.onclick = function(){ cur = b.dataset.k; draw(); var q = W.querySelector(".vaL"); if(q && q.scrollIntoView) q.scrollIntoView({block: "nearest"}); }; });
    var q = W.querySelector(".vaL input"); if(q) q.oninput = function(){ var v = q.value.trim().toLowerCase(); W.querySelectorAll(".vaL .r").forEach(function(r){ r.style.display = !v || r.dataset.n.indexOf(v) >= 0 ? "" : "none"; }); };
    W.querySelectorAll(".vaL .r").forEach(function(r){ r.onclick = function(){ var p = list[+r.dataset.i]; if(p) go(p, r); }; }); };
  var go = function(p, r){ var msg = W.querySelector(".vaM"), all = W.querySelectorAll(".vaL .r"); all.forEach(function(b){ b.disabled = true; }); r.querySelector("em").textContent = "Opening…";
    var fail = function(e){ all.forEach(function(b){ b.disabled = false; }); r.querySelector("em").textContent = "View"; if(msg) msg.textContent = errTxt(e); };
    try{ sessionStorage.removeItem("yqi_vat"); ssSet("yqi_cur", ""); }catch(e){}
    if(cur !== "floor" && cur !== "acc"){ try{ sessionStorage.setItem("yqi_va", JSON.stringify({d: cur, e: p.e, n: p.n, lb: p.lb, at: Date.now()})); }catch(e){ return fail(e); } location.reload(); return; }
    yqTok().then(function(t){ return fetch("/qa/api/viewas", {method: "POST", headers: {authorization: "Bearer " + t, "content-type": "application/json"}, body: JSON.stringify({uid: p.id, mob: false})}); })
      .then(function(rs){ return rs.json().catch(function(){ return {}; }).then(function(j){ if(!rs.ok) throw new Error(j.error || ("QA did not answer (" + rs.status + ")")); return j; }); })
      .then(function(j){ sessionStorage.setItem("yqi_va", JSON.stringify({d: cur, n: p.n, lb: p.lb, at: Date.now(), fl: {uid: p.id, t: j.token, n: p.n, f: cur === "acc" ? "" : p.f, u: p.u, k: cur === "acc" ? "acc" : ""}})); location.reload(); }).catch(fail); };
  draw();
  qaUsers(true).then(function(U){ var fl = [], ac = [], sh = function(un){ return String(un || "").replace(/@floors\.yqi$/, ""); };
    (U || []).forEach(function(u){ if(!u.active || u.pending) return; if(u.role === "production" && u.unit) fl.push({id: u.id, n: u.name || sh(u.username), u: sh(u.username), f: u.unit, lb: "Floor · " + u.unit});
      else if(u.role === "accinsp" && /@floors\.yqi$/.test(String(u.username || ""))) ac.push({id: u.id, n: u.name || sh(u.username), u: sh(u.username), lb: "Accessories inspection"}); });
    var srt = function(a, b){ return a.u.localeCompare(b.u, undefined, {numeric: true}); }; FU = {floor: fl.sort(srt), acc: ac.sort(srt)}; L = yqVaPeople(); if(W.isConnected) draw(); })
    .catch(function(e){ FU = {floor: [], acc: []}; if(W.isConnected){ draw(); var m = W.querySelector(".vaM"); if(m && (cur === "floor" || cur === "acc")) m.textContent = "Floor users could not be read: " + errTxt(e); } }); }
function yqVaPick(want){ if(EMAIL !== OWNER_EMAIL || window.YQVAON) return; yqVaCss(); var old = $("yqVaP"); if(old) old.remove();
  var o = document.createElement("div"); o.id = "yqVaP"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "View as a team"); o.innerHTML = '<div class="ov"></div><div class="bx"></div>'; document.body.appendChild(o);
  var off = function(){ document.removeEventListener("keydown", k); o.remove(); }, shut = function(){ if(window.YQBACK && YQBACK.has("vap")) YQBACK.back(); else off(); }, k = function(e){ if(e.key === "Escape") shut(); };
  document.addEventListener("keydown", k); if(window.YQBACK) YQBACK.push(off, "vap"); o.querySelector(".ov").onclick = shut; yqVaRender(o.querySelector(".bx"), want, shut); }
// signed in from a department tab of the sign-in page: the owner can open that team's view straight away
var loginScreenVa0 = loginScreen; loginScreen = function(){ window.__yqVaLg = 1; return loginScreenVa0.apply(this, arguments); };
var yqFloorLoginVa0 = yqFloorLogin; yqFloorLogin = function(){ window.__yqVaLg = 1; var r = yqFloorLoginVa0.apply(this, arguments);
  try{ var lg = gate.querySelector(".lg"); if(lg && !$("yqVaOw")){ var b = document.createElement("button"); b.type = "button"; b.id = "yqVaOw"; b.className = "g"; b.style.cssText = "width:100%;margin-top:10px;background:none;text-decoration:underline"; b.textContent = "YQI owner? See this team's view";
    b.onclick = function(){ var k = yqDpGet(); try{ sessionStorage.setItem("yqi_va_pick", k === "acc" ? "acc" : "floor"); }catch(e){} loginScreen({t: "Sign in with the owner's email. Then choose which " + (k === "acc" ? "accessories user" : "floor") + " to view."}); }; lg.appendChild(b); } }catch(e){} return r; };
function yqVaAfter(){ if(EMAIL !== OWNER_EMAIL || window.YQVAON) return; var pk = ""; try{ pk = sessionStorage.getItem("yqi_va_pick") || ""; sessionStorage.removeItem("yqi_va_pick"); }catch(e){}
  var lg = window.__yqVaLg; window.__yqVaLg = 0; if(!pk && lg){ var k = yqDpGet(); if(k && k !== "mgmt") pk = "ask:" + k; } if(!pk) return;
  var t = 0, wait = function(){ if(++t > 60) return; if(!$("yqApk") && gate.style.display !== "none") return setTimeout(wait, 500);
    if(pk.indexOf("ask:") === 0){ var d = pk.slice(4); yqAsk("You signed in from the " + yqVaDep(d) + " tab. As the owner you see everything. You can also see YQI exactly as one person of " + yqVaDep(d) + " sees it (view only).", {title: "See the " + yqVaDep(d) + " view?", ok: "See " + yqVaDep(d) + " view", cancel: "Stay as owner"}).then(function(y){ if(y) yqVaPick(d); }); }
    else yqVaPick(pk); }; setTimeout(wait, 1200); }

// ---------- whole app (22 Dec 2026): a screen drawn again keeps where it was scrolled, up-down and sideways ----------
// Many screens are drawn again after every tap or entry. A scrolled box that is drawn again (same place in the page, same
// heading) gets its old position back, so the screen no longer jumps to the start. A new screen (other heading) starts at the top.
(function(){ if(window.yqKeepScroll) return;
  function pathOf(el, root){ var p = []; while(el && el !== root){ var par = el.parentNode; if(!par) return null; var i = 0, s = el; while((s = s.previousElementSibling)) i++; p.unshift(el.tagName + "." + i); el = par; if(el !== root && el.nodeType !== 1) return null; } return el === root ? p.join("/") : null; }
  function byPath(root, path){ var el = root, P = path.split("/"); for(var k = 0; k < P.length; k++){ var d = P[k].lastIndexOf("."), tg = P[k].slice(0, d), ix = +P[k].slice(d + 1); el = el.children ? el.children[ix] : null; if(!el || el.tagName !== tg) return null; } return el; }
  function hd(el, q){ var h = null; try{ h = el.querySelector(q); }catch(e){} return h ? String(h.textContent || "").replace(/\s+/g, " ").trim().slice(0, 60) : ""; }
  // the box's own first heading and the heading of the screen around it: another screen has other headings
  function sig(el){ var up = "", a = el.parentNode; while(a && a.nodeType === 1 && !up){ up = hd(a, "h1,h2"); a = a.parentNode; } return (location.hash || "") + "|" + hd(el, "h1,h2,h3,th,legend") + "|" + up; }
  window.yqKeepScroll = function(root){ if(!root || root.__yks) return; root.__yks = 1; var M = new Map();
    root.addEventListener("scroll", function(e){ var el = e.target; if(!el || el.nodeType !== 1 || el === document.documentElement || el === document.body) return; var p = pathOf(el, root); if(!p) return;
      M.delete(p); M.set(p, {el: el, x: el.scrollLeft, y: el.scrollTop, s: sig(el)}); if(M.size > 40) M.delete(M.keys().next().value); }, true);
    new MutationObserver(function(){ M.forEach(function(r, p){ if(r.el.isConnected) return; var n = byPath(root, p); if(!n || n === r.el) return; if(sig(n) !== r.s){ M.delete(p); return; }
      if(r.x && !n.scrollLeft) n.scrollLeft = r.x; if(r.y && !n.scrollTop) n.scrollTop = r.y; r.el = n; }); }).observe(root.nodeType === 9 ? root.documentElement : root, {childList: true, subtree: true}); };
  try{ window.yqKeepScroll(document); }catch(e){}
})();
