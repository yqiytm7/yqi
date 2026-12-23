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
function dxVal(v){ if(v == null) return ""; if(typeof v === "string") return /^data:/.test(v) ? "[image]" : v.length > 30000 ? v.slice(0, 30000) : v; if(typeof v === "number" || typeof v === "boolean") return v; try{ var s = JSON.stringify(v, function(k, x){ return typeof x === "string" && /^data:/.test(x) ? "[image]" : x; }); return s.length > 30000 ? s.slice(0, 30000) : s; }catch(e){ return String(v); } }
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
function dxCsv(rows){ if(!rows.length) return ""; var k = Object.keys(rows[0]); rows.forEach(function(r){ Object.keys(r).forEach(function(c){ if(k.indexOf(c) < 0) k.push(c); }); }); var q = function(v){ if(v && v.__img) v = v.__n.join(" | "); v = v == null ? "" : String(v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }; return "﻿" + [k.map(q).join(",")].concat(rows.map(function(r){ return k.map(function(c){ return q(r[c]); }).join(","); })).join("\r\n"); }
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
    if(kind === "ext"){ var E = (isRows("is_ext") || []).filter(function(x){ return canonC(x.customer) === K; }); if(E.length && isCol("is_ext")) plan.push({lbl: "external inspection records (Inspection Summary)", n: E.length, ids: E.map(function(x){ return x._id; }), col: isCol("is_ext"), rows: E});
      if(w){ var wr = FS.collection("ws").doc(w.id); for(var c of ["insp", "ext"]){ var q = await wr.collection(c).get(); if(q.size) plan.push({lbl: c === "insp" ? "uploaded inspection files on the customer page" : "external records on the customer page", n: q.size, ids: q.docs.map(function(d){ return d.id; }), col: wr.collection(c), rows: q.docs.map(function(d){ return Object.assign({_id: d.id}, d.data()); })}); }
        var sd = await wr.collection("seed").doc("ROWS").get(), sv = sd.exists ? (dec(sd.data().v) || []) : []; if(sv.length) plan.push({lbl: "rows in the starting article list", n: sv.length, seed: wr.collection("seed").doc("ROWS"), rows: sd.data()}); } }
    else { var I = (isRows("is_int") || []).filter(function(x){ return canonC(x.customer) === K; }); if(I.length && isCol("is_int")) plan.push({lbl: "internal (floor) inspection records", n: I.length, ids: I.map(function(x){ return x._id; }), col: isCol("is_int"), rows: I}); }
  }catch(e){ HMSG = ""; renderHome(); return yqAsk(errTxt(e), {title: "Could not count the data", alert: 1}); }
  HMSG = ""; renderHome(); var nm = kind === "ext" ? "external" : "internal";
  if(!plan.length) return yqAsk("There is no " + nm + " data for " + X + ".", {title: "Nothing to remove", alert: 1});
  var v = await yqAsk("This removes for " + X + ":\n" + plan.map(function(p){ return "• " + p.n.toLocaleString() + " " + p.lbl; }).join("\n") + "\n\nA backup file is saved on this device first. Then upload the correct file again.\n\nType the customer name to confirm:", {title: "Remove all " + nm + " data of " + X + "?", input: "", placeholder: X, ok: "Remove", danger: 1});
  if(v == null) return; if(String(v).trim().toLowerCase() !== X.toLowerCase()) return yqAsk("The name did not match, nothing was removed.", {title: "Not removed", alert: 1});
  plan.forEach(function(p, i){ back.data[i + ":" + p.lbl] = p.rows; });
  try{ saveBlob("YQI-" + X.replace(/[^A-Za-z0-9]+/g, "-") + "-" + nm + "-backup-" + ymd(new Date()) + ".json", new Blob([JSON.stringify(back)], {type: "application/json"})); }catch(e){}
  window.__yqBusy = 1; window.__yqMine = Date.now(); var done = 0, all = plan.reduce(function(s, p){ return s + p.n; }, 0), tick = function(){ window.__yqMine = Date.now(); HMSG = 'Removing ' + esc(X) + ' ' + nm + ' data… ' + done.toLocaleString() + ' / ' + all.toLocaleString(); renderHome(); };
  try{ for(var p of plan){ if(p.ids){ for(var i = 0; i < p.ids.length; i += 400){ var part = p.ids.slice(i, i + 400); if(FS.batch){ var bt = FS.batch(); part.forEach(function(id){ bt.delete(p.col.doc(id)); }); await bt.commit(); } else await Promise.all(part.map(function(id){ return p.col.doc(id).delete(); })); done += part.length; tick(); } }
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
  ["people", "People", "Everyone, access, floor users and join links", 0, "ppl", [["all", "People", "access approve employee card duty password qa user role phone customer login"], ["users", "Floor sign-ins", "floor production user name password computer offer inspection sample room"], ["roles", "Access roles", "permission rights role access who can do what matrix"], ["join", "Join links", "invite link new person inspection barcode full view"], ["acc", "Accreditation", "inspector training test", "#acc"], ["grp", "Groups", "inspection group altron repacking reminder"]]],
  ["dep", "Deputation", "Who works under whom, and their customers", 0, "dep", [["all", "Deputation", "deputation chart hod dgm senior manager dqa customer manager account list excel under"]]],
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
    B.querySelectorAll("[data-jok]").forEach(function(b){ b.onclick = function(){ var z = byU(b.dataset.jok), row = b.closest("[data-jw]"); if(!z) return; var o = {}; if(z.jnk === "mgmt"){ o.dg = row.querySelector("[data-jdg]").value; o.ed = row.querySelector("[data-jed]").checked; } if(z.jnk === "cust"){ o.cu = row.querySelector("[data-jcu]").value.trim(); if(!o.cu) return yqAsk("Write which customer this buyer may see.", {title: "Which customer?", alert: 1}); }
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
  var load = function(){ return Promise.all([qaUsers(true), F ? F : floors()]).then(function(r){ U = r[0] || []; F = r[1]; err = ""; }, function(e){ err = errTxt(e); U = U || []; F = F || []; }).then(draw); };
  var userOf = function(f){ return (U || []).filter(function(u){ return u.role === "production" && String(u.unit || "") === f; })[0]; };
  var draw = function(){ if(!B.isConnected) return; var L = (F || []).slice(); (U || []).forEach(function(u){ if(u.role === "production" && u.unit && L.indexOf(u.unit) < 0) L.push(u.unit); }); L.sort();
    var on = L.filter(function(f){ var u = userOf(f); return u && u.active; }).length;
    B.innerHTML = '<div class="sC" style="padding:14px 18px"><b style="font-size:16px">Floor sign-ins</b><p class="s" style="margin:4px 0 0">Every production floor has its own user. It signs in with “Floor sign-in” on the YQI sign-in page, and can only offer inspections for its own floor from the One-liner. A line manager then gives each offer to a QA.</p><p class="s" style="margin:4px 0 0"><b style="display:inline">2 computers at a time:</b> a floor stays signed in on at most 2 computers. A third waits until one of them signs out; nobody is signed out by itself. Changing the floor\'s password signs it out everywhere.</p><p style="margin:6px 0 0;font-weight:600">' + (F === null ? 'Loading the floors…' : L.length + ' floors · ' + on + ' with access') + '</p>' + (err ? '<p style="color:var(--r);font-weight:600;margin:6px 0 0"></p>' : '') + '</div>' +
      (F === null ? '' : '<div class="sC">' + (L.map(function(f){ var u = userOf(f), nm = u ? String(u.username).replace("@" + DOM, "") : flSlug(f), st = !u ? "No password yet" : u.active ? "Has access · up to 2 computers" : "Access removed";
        return '<div class="sR"><div><b>' + esc(f) + '</b><span class="s">User name: <b style="display:inline;font-weight:700">' + esc(nm) + '</b> · ' + st + '</span></div>' + (u ? (u.active ? bt('data-fla="' + esc(f) + '"', "Remove access", 0, 1) : bt('data-fla="' + esc(f) + '"', "Add access", 1)) : '') + bt('data-flp="' + esc(f) + '"', u ? "Change password" : "Set password", !u) + '</div>' +
          (op === f ? '<form class="sEd" data-flf="' + esc(f) + '"><label class="s">New password for ' + esc(f) + ' (at least 6 letters or numbers)<input class="in" type="password" autocomplete="new-password" minlength="6" maxlength="64" aria-label="New password"></label><div class="sAct">' + bt('type="submit"', u ? "Save password" : "Save and give access", 1) + bt('data-flx', "Cancel") + '</div><p class="msg" role="status"></p></form>' : ''); }).join("") || '<p class="s" style="padding:12px 0">No floors in the One-liner yet. Upload a One-liner first.</p>') + '</div>');
    var pe = B.querySelector(".sC p[style*='--r']"); if(pe) pe.textContent = err;
    B.querySelectorAll("[data-flp]").forEach(function(b){ b.onclick = function(){ op = op === b.dataset.flp ? "" : b.dataset.flp; draw(); var i = B.querySelector("form input"); if(i) i.focus(); }; });
    var x = B.querySelector("[data-flx]"); if(x) x.onclick = function(){ op = ""; draw(); };
    B.querySelectorAll("[data-fla]").forEach(function(b){ b.onclick = function(){ var f = b.dataset.fla, u = userOf(f); if(!u) return; var to = !u.active;
      (to ? Promise.resolve(true) : yqAsk(f + " is signed out at once and cannot offer inspections until you add access again.", {title: "Remove access for " + f + "?", ok: "Remove access", danger: 1})).then(function(y){ if(!y) return; b.disabled = true; qaApi("/users/" + u.id, {method: "PUT", body: {active: to}}).then(function(){ toastQ(to ? f + " has access" : "Access removed for " + f); return load(); }).catch(function(e){ b.disabled = false; yqAsk(errTxt(e), {title: "Not saved", alert: 1}); }); }); }; });
    var fm = B.querySelector("form[data-flf]"); if(fm) fm.onsubmit = function(e){ e.preventDefault(); var f = fm.dataset.flf, u = userOf(f), pw = fm.querySelector("input").value, m = fm.querySelector(".msg"), sb = fm.querySelector("[type=submit]");
      if(pw.length < 6){ m.className = "msg bad"; m.textContent = "Use at least 6 letters or numbers."; return; } sb.disabled = true; m.className = "msg"; m.textContent = "Saving…";
      (u ? qaApi("/users/" + u.id, {method: "PUT", body: {password: pw}}) : qaApi("/users", {method: "POST", body: {username: flSlug(f) + "@" + DOM, name: f, role: "production", password: pw, unit: f}}))
        .then(function(){ op = ""; toastQ(u ? "Password changed for " + f : f + " can sign in now"); return load(); }).catch(function(er){ sb.disabled = false; m.className = "msg bad"; m.textContent = errTxt(er); }); }; };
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
    if(k === "act.all") return stAct(B);
    if(k === "dep.all") return stDep(B);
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
function qaLoose(all){ return (QAU || []).filter(function(u){ return !u.pending && ![u.yqi, u.username, u.email].some(function(e){ e = String(e || "").toLowerCase(); return e && e in all; }); }); }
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
        '<div class="acL">' + R.map(function(r){ return '<div><span>' + r[0] + '</span><b>' + esc(r[1]) + '</b></div>'; }).join("") + '</div><div class="acG">' + (ch ? '<button class="b1" type="button" data-a="edit">Edit details</button>' : '') + '<button class="b2" type="button" data-a="lock">Lock app</button><span class="sp"></span><button class="b2 rd" type="button" data-a="out">Sign out</button></div>') + '<input type="file" accept="image/*" hidden></div>';
    o.querySelector("h2").textContent = nm; if(me.pt) o.querySelector(".acP img").src = me.pt; if(me.cvt) o.querySelector(".acC").style.backgroundImage = 'url("' + me.cvt + '")';
    var f = o.querySelector("input[type=file]"), fm = o.querySelector("form"); f.onchange = function(){ var x = f.files[0]; f.value = ""; if(!x) return; if(!/^image\//.test(x.type)){ toastQ("Choose a picture."); return; } var p = YQCHAT.setPhoto(x, frName()); p.then(function(){ if(o.isConnected && !o.__ed) o.__draw(); accPaint(); toastQ("Photo saved"); }, function(e){ toastQ("Could not save the photo: " + errTxt(e)); }); };
    var save = function(){ var d = {}; ["name", "dept", "unit", "about", "phone"].forEach(function(z){ d[z] = fm.elements[z].value.trim(); }); if(d.name.length < 2){ o.querySelector(".acE").textContent = "Write your name."; return; } o.querySelector("[data-a=save]").disabled = true; run(YQCHAT.saveMe(d), "Details saved"); };
    if(fm) fm.onsubmit = function(e){ e.preventDefault(); save(); };
    o.querySelectorAll("[data-a]").forEach(function(b){ b.onclick = function(){ var a = b.dataset.a;
      if(a === "x") shut(); else if(o.__ed && a === "pic" && !me.pt) return; else if(a === "add" || (a === "pic" && !me.pt)){ if(!ch) return toastQ("Still loading. Try again in a moment."); f.click(); }
      else if(a === "pic") yqPicFull(me.pt, nm, me.ph && YQCHAT.fileUrl(me.ph)); else if(a === "rm") yqAsk("", {title: "Remove your photo?", ok: "Remove", danger: 1}).then(function(y){ if(y) run(YQCHAT.rmPhoto(), "Photo removed"); });
      else if(a === "edit"){ o.__ed = 1; o.__draw(); o.querySelector("form input").focus(); } else if(a === "cancel"){ o.__ed = 0; o.__draw(); } else if(a === "save") save();
      else if(a === "lock"){ shut(); setTimeout(pinStart, 80); } else if(a === "out") yqAsk("You can sign in again with " + EMAIL + " or another account.", {title: "Sign out?", ok: "Sign out"}).then(function(y){ if(y) AUTH.signOut().then(function(){ location.reload(); }); }); }; }); };
  o.__draw(); o.querySelector(".acX").focus(); }
window.YQMENAME = function(){ try{ return frName(); }catch(e){ return ""; } };
window.yqSaveBlob = saveBlob;
window.yqScanCode = yqScanCode; window.yqLoadJs = loadJs;
window.yqIsAuth = function(){ try{ return !!(OWNER || ISED || LV === "auth"); }catch(e){ return false; } };

// ===== API: SAP / Oracle send orders and loading (the program pushes; YQI puts it in) =====
var YAPI = "/api/v1/", APIBUSY = 0, APILAST = 0;
function yqApiCall(path, opt){ opt = opt || {}; return yqTok().then(function(t){ var h = {authorization: "Bearer " + t}; if(opt.body) h["content-type"] = "application/json"; return fetch(YAPI + path, {method: opt.method || "GET", headers: h, body: opt.body ? JSON.stringify(opt.body) : undefined}); }).then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){ if(!r.ok || !j.ok) throw new Error((j.error && j.error.message) || ("HTTP " + r.status)); return j; }); }); }
function apiCanPull(){ return !!(FS && EMAIL && (OWNER || /@yunustextile\.com$/.test(EMAIL))); }
async function apiApply(it){ var rows = it.body || [], who = "API · " + it.keyname;
  if(it.kind === "orders"){ var M = {}; rows.forEach(function(r){ var o = M[r.ytm] = M[r.ytm] || {ytm: r.ytm, cust: olCust(r.customer), custRaw: r.customer, prog: r.program, iocDate: r.order_date || "", unit: r.unit, unitE: "", insp: r.inspection_date || "", buf: "", ship: r.ship_date || "", load: r.loading_date || "", po: [], pkg: "", sacc: "", stype: "", ssub: "", upc: [], qual: [], cord: "", purp: "", cutd: "", art: r.article || "", L: {}};
        if(r.po && o.po.indexOf(r.po) < 0) o.po.push(r.po); if(r.upc && o.upc.indexOf(r.upc) < 0) o.upc.push(r.upc); ["prog", "unit", "insp", "ship", "load"].forEach(function(k){ var v = {prog: r.program, unit: r.unit, insp: r.inspection_date, ship: r.ship_date, load: r.loading_date}[k]; if(!o[k] && v) o[k] = v; });
        var key = [r.design, r.size, r.set].join("|"), l = o.L[key] = o.L[key] || {d: r.design, s: r.size, set: r.set, q: 0, cut: 0, pk: 0, ex: 0}; l.q += r.quantity; l.cut += r.cut; l.pk += r.packed; l.ex += r.exported; });
    var L = Object.keys(M).map(function(y){ var o = M[y]; o.lines = Object.keys(o.L).map(function(k){ return o.L[k]; }); delete o.L; o.qty = o.lines.reduce(function(s, l){ return s + l.q; }, 0); o.cut = o.lines.reduce(function(s, l){ return s + l.cut; }, 0); o.pk = o.lines.reduce(function(s, l){ return s + l.pk; }, 0); o.ex = o.lines.reduce(function(s, l){ return s + l.ex; }, 0); o.at = Date.now(); o.by = who; o.src = "api"; return o; });
    for(var i = 0; i < L.length; i += 400){ var bt = FS.batch(); L.slice(i, i + 400).forEach(function(o){ bt.set(olCol().doc(String(o.ytm).replace(/\//g, "-")), JSON.parse(JSON.stringify(o))); }); await bt.commit(); }
    await olCol().doc("_info").set({at: Date.now(), by: who, apiAt: Date.now(), apiN: L.length}, {merge: true}); try{ await olLoad(true); }catch(e){} try{ yqDataPing("ol", "One-liner (" + L.length + " YTMs)", who); }catch(e){}
    return L.length + " YTMs saved in the one-liner"; }
  if(it.kind === "loading"){ var by = {}; rows.forEach(function(r){ var m = r.date.slice(0, 7); (by[m] = by[m] || []).push({d: r.date, gp: r.gate_pass, cu: r.customer, ec: "", vh: r.vehicle, cn: r.container_no, sl: r.seal_no, ct: r.cartons, pl: r.pallets, cbm: r.cbm, ti: r.in_time, to: r.out_time, ind: "", oud: "", fe: r.form_e, y: (String(r.ytm).match(/\d{1,5}/g) || []).map(function(y){ return String(+y); }).join(","), yr: r.ytm, po: r.po, lp: r.loading_point, sh: "API"}); });
    var n = 0; for(var m in by){ var ref = LDCOL().doc("r_" + m), d = await ref.get(), old = d.exists ? (d.data().rows || []) : [], k2 = function(x){ return x.d + "|" + String(x.cn || "").toUpperCase().replace(/\s/g, "") + "|" + x.y; }, nk = {}; by[m].forEach(function(x){ nk[k2(x)] = 1; });
      var all = old.filter(function(x){ return !nk[k2(x)]; }).concat(by[m]); await ref.set({mo: m, rows: all, file: d.exists && d.data().file ? d.data().file : who, by: EMAIL, upd: Date.now(), api: who}); n += by[m].length; }
    try{ LDR = null; LDP = null; yqDataPing("is", "loading (" + n + " loads)", who); }catch(e){} return n + " container loads saved"; }
  throw new Error("Unknown kind " + it.kind); }
async function yqApiPull(force){ if(APIBUSY || !apiCanPull() || (!force && Date.now() - APILAST < 150e3)) return 0; APIBUSY = 1; APILAST = Date.now(); var done = 0;
  try{ var j = await yqApiCall("admin/inbox"); for(var i = 0; i < (j.items || []).length; i++){ var it = j.items[i], g = await yqApiCall("admin/inbox/" + it.id, {method: "POST", body: {st: "busy"}}); if(!g.got) continue;
      try{ var msg = await apiApply(it); await yqApiCall("admin/inbox/" + it.id, {method: "POST", body: {st: "done", msg: msg}}); done++; }
      catch(e){ console.warn("API item", it.id, e); await yqApiCall("admin/inbox/" + it.id, {method: "POST", body: {st: "err", msg: String(e && e.message || e)}}).catch(function(){}); } } }
  catch(e){ console.warn("API pull", e); } APIBUSY = 0; return done; }
window.yqApiPull = yqApiPull;
setInterval(function(){ if(document.visibilityState === "visible") yqApiPull(); }, 180e3);
// ---- API Keys screen (owner) ----
window.yqApiKeys = function(){ if(!OWNER) return; var old = $("yqWst"); if(old) old.remove(); if(!$("yqWsCss2")){ var st0 = document.createElement("style"); st0.id = "yqWsCss2"; st0.textContent = WSTCSS; document.head.appendChild(st0); }
  var O = document.createElement("div"); O.id = "yqWst"; O.className = (window.yqDarkNow && !yqDarkNow() ? "lt " : "") + "olv"; O.innerHTML = '<div class="wg"><i></i><i></i><i></i></div><div class="wm" id="yqWsM"></div>'; document.body.appendChild(O); document.body.style.overflow = "hidden";
  var B = O.querySelector("#yqWsM"), close = function(){ O.remove(); document.body.style.overflow = ""; try{ YQBACK.killTag("api"); }catch(e){} }; try{ YQBACK.push(function(){ if(document.body.contains(O)) close(); }, "api"); }catch(e){}
  var portal = location.origin + "/developers", K = null, LG = null, err = "", fresh = null, dt = function(t){ return t ? new Date(t).toLocaleString("en-GB", {day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit"}) : "—"; }, KN = {orders: "Orders / one-liner", loading: "Loading"};
  var load = function(){ Promise.all([yqApiCall("admin/keys"), yqApiCall("admin/log")]).then(function(r){ K = r[0].keys; LG = r[1].log; err = ""; draw(); }).catch(function(e){ err = String(e.message || e); draw(); }); };
  function draw(){ var h = '<div class="wt"><button class="wbk" data-x>‹</button><div><h1>API Keys</h1><div class="ws">SAP or Oracle sends orders and loading to YQI by itself. One key for each program.</div></div><div style="margin-left:auto;display:flex;gap:8px;flex-wrap:wrap"><button class="wbt g" data-r>↻ Refresh</button><button class="wbt" data-new style="background:var(--lime);color:#fff">+ Create API key</button></div></div>';
    if(fresh) h += '<div class="wcard wan" style="border-color:var(--lime)"><h3>New key · ' + esc(fresh.name) + '</h3><div class="ws" style="margin-bottom:8px">Copy it now and give it to IT. YQI keeps only a fingerprint, so it cannot be shown again.</div><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><code style="font-size:15px;padding:10px 12px;border-radius:10px;background:var(--card2);word-break:break-all;flex:1">' + esc(fresh.key) + '</code><button class="wbt" data-cp>Copy key</button></div></div>';
    if(err) h += '<div class="wcard"><h3>Could not load</h3><div class="ws">' + esc(err) + '</div></div>';
    h += '<div class="wcard wan"><h3>Keys</h3>' + (!K ? '<div class="ws">Loading…</div>' : !K.length ? '<div class="ws">No key yet. Make one for each program, e.g. “SAP production” and “Oracle”.</div>' : '<div class="wtw"><table class="wtb"><tr><th class="l">Used by</th><th class="l">Program</th><th class="l">Key</th><th class="l">Made</th><th class="l">Last used</th><th>Calls</th><th></th></tr>' + K.map(function(k){ return '<tr' + (k.off ? ' style="opacity:.55"' : '') + '><td class="l"><b>' + esc(k.name) + '</b></td><td class="l">' + esc(k.prog) + '</td><td class="l"><code>' + esc(k.pre) + '…</code></td><td class="l sm">' + dt(k.at) + '</td><td class="l sm">' + dt(k.last) + '</td><td>' + (k.uses || 0) + '</td><td><button class="wc" data-tg="' + k.id + '|' + (k.off ? 'on' : 'off') + '">' + (k.off ? 'Turn on' : 'Turn off') + '</button></td></tr>'; }).join('') + '</table></div>') + '</div>';
    h += '<div class="wcard wan"><div class="wctl"><h3 style="margin:0">What came in<small>last 30 days</small></h3><button class="wc" data-pull style="margin-left:auto">Put waiting data in now</button></div>' + (!LG ? '<div class="ws">Loading…</div>' : !LG.length ? '<div class="ws">Nothing received yet.</div>' : '<div class="wtw"><table class="wtb"><tr><th class="l">Time</th><th class="l">From</th><th class="l">Data</th><th>Rows</th><th class="l">Result</th></tr>' + LG.map(function(x){ var c = x.st === "done" ? 'var(--lime)' : x.st === "err" ? 'var(--red)' : 'var(--amb)'; return '<tr><td class="l sm">' + dt(x.at) + '</td><td class="l">' + esc(x.keyname) + '</td><td class="l">' + esc(KN[x.kind] || x.kind) + '</td><td>' + (x.n || 0).toLocaleString("en-US") + '</td><td class="l" style="color:' + c + '"><b>' + (x.st === "done" ? '✓ Saved' : x.st === "err" ? '✕ Failed' : '… Waiting') + '</b>' + (x.msg ? ' <span class="ws sm">' + esc(x.msg) + '</span>' : '') + '</td></tr>'; }).join('') + '</table></div>') + '</div>';
    h += '<div class="wg2"><div class="wcard wan"><h3>What it does</h3><div class="ws" style="line-height:1.6">An API key lets your company program (SAP or Oracle) send <span style="font-weight:800">orders / one-liner</span> and <span style="font-weight:800">loading</span> to YQI. The program sends, so nothing in the office has to be opened to the internet and no SAP or Oracle password is given to YQI. Keep every key safe; turn a key off here if it leaks.</div></div>' +
      '<div class="wcard wan"><h3>How IT uses it</h3><div class="ws" style="line-height:1.6">Every request needs the header <code>apiKey</code> = the key.<br>Addresses:<br><code>' + esc(location.origin) + '/api/v1/orders</code><br><code>' + esc(location.origin) + '/api/v1/loading</code></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><a class="wbt" href="' + portal + '" target="_blank" rel="noopener">Open Developer Portal</a><button class="wbt g" data-cpl>Copy link for IT</button></div></div></div>';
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
#yqiGate.yqL .ldPick{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:9;display:flex;gap:4px;align-items:center;background:rgba(10,22,14,.88);color:#cfe8b0;border-radius:999px;padding:5px 6px 5px 12px;font:700 11.5px Manrope,system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.3)}
#yqiGate.yqL .ldPick button{margin:0;padding:5px 11px;border-radius:999px;background:transparent;color:#cfe8b0;font:700 11.5px Manrope,system-ui,sans-serif}
#yqiGate.yqL .ldPick button.on{background:#CBEA7A;color:#0e240e}

/* ===== 1 · Inspection lens: split card, dark lens art on the left ===== */
#yqiGate.yqL1{background:radial-gradient(900px 520px at 15% 10%,#e6f2da,transparent 60%),radial-gradient(800px 500px at 90% 95%,#dfeed2,transparent 60%),#f3f6ee}
#yqiGate.yqL1 .bx{max-width:1040px;display:grid;grid-template-columns:1.05fr 1fr;border-radius:28px;overflow:hidden;box-shadow:0 40px 90px rgba(28,61,20,.22),0 0 0 1px rgba(28,61,20,.06)}
#yqiGate.yqL1 .ldArt{position:relative;min-height:600px;background:radial-gradient(420px 320px at 50% 42%,rgba(125,184,46,.28),transparent 70%),linear-gradient(165deg,#10301a,#071a0e 80%);overflow:hidden;color:#fff;display:flex;flex-direction:column}
#yqiGate.yqL1 .ldArt:after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.035) 0 1px,transparent 1px 22px),repeating-linear-gradient(90deg,rgba(255,255,255,.035) 0 1px,transparent 1px 22px);pointer-events:none}
#yqiGate.yqL1 .ldTop{position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;padding:26px 30px 0}
#yqiGate.yqL1 .ldTop img{height:30px;width:auto}
#yqiGate.yqL1 .ldTop span{font:700 11px "IBM Plex Mono",monospace;letter-spacing:2px;color:#a9d47a;opacity:.85}
#yqiGate.yqL1 .ldIl{position:relative;z-index:2;flex:1;display:grid;place-items:center;padding:10px 20px}
#yqiGate.yqL1 .ldIl svg{width:min(100%,380px);height:auto;overflow:visible}
#yqiGate.yqL1 .ldScan{animation:ldScan 3.2s ease-in-out infinite}
@keyframes ldScan{0%,100%{transform:translateY(-78px)}50%{transform:translateY(78px)}}
#yqiGate.yqL1 .ldBadge{transform-origin:262px 262px;animation:ldPop 3.2s ease-in-out infinite}
@keyframes ldPop{0%,40%{transform:scale(.6);opacity:0}55%,90%{transform:scale(1);opacity:1}100%{transform:scale(1);opacity:0}}
#yqiGate.yqL1 .ldLens{animation:ldDrift 7s ease-in-out infinite}
@keyframes ldDrift{0%,100%{transform:translate(0,0)}50%{transform:translate(6px,-8px)}}
#yqiGate.yqL1 .ldCap{position:relative;z-index:2;padding:0 30px 30px}
#yqiGate.yqL1 .ldCap h2{font:800 30px/1.15 Manrope,system-ui,sans-serif;margin:0;letter-spacing:-.6px;color:#fff}
#yqiGate.yqL1 .ldCap h2 em{font-style:normal;color:#b9e36a}
#yqiGate.yqL1 .ldCap p{margin:8px 0 16px;color:#b8cfb0;font-size:13.5px;line-height:1.5;max-width:380px}
#yqiGate.yqL1 .ldChain{display:flex;flex-wrap:wrap;gap:6px}
#yqiGate.yqL1 .ldChain b{font:700 11px Manrope,sans-serif;color:#dff1c8;background:rgba(185,227,106,.1);border:1px solid rgba(185,227,106,.25);border-radius:999px;padding:5px 10px}
#yqiGate.yqL1 .ldF{background:#fff}
#yqiGate.yqL1 .lgh{align-items:flex-start!important;text-align:left!important;margin-bottom:6px}
#yqiGate.yqL1 .lgh .lgo{display:none}
#yqiGate.yqL1 .lgh h1{font:800 30px Manrope,system-ui,sans-serif!important;color:#0f2a12!important;letter-spacing:-.8px!important;margin:0 0 6px!important}
#yqiGate.yqL1 .lgh .sub{font-size:13.5px;color:#6b7a60}
#yqiGate.yqL1 .lg .fld input{background:#f4f8ef;border-color:#e1ead6}
#yqiGate.yqL1 .lg #yqIn,#yqiGate.yqL1 .lg #yqFin{background:linear-gradient(100deg,#0b2410,#24501a 55%,#0b2410);background-size:200% 100%;box-shadow:0 14px 28px rgba(15,42,18,.28);animation:ldSh 4s linear infinite}
@keyframes ldSh{to{background-position:-200% 0}}
#yqiGate.yqL1 .lg .su-new{margin-top:18px}
#yqiGate.yqL1 .ldMore{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
#yqiGate.yqL1 .ldMore button{margin:0!important;width:auto!important;border-radius:12px;padding:11px 8px!important;font-size:12.5px!important;background:#f1f6ea!important;color:#2F5A1A!important;display:flex;align-items:center;justify-content:center;gap:6px}
#yqiGate.yqL1 .ldMore button svg{width:16px;height:16px}

/* ===== 2 · Team: login on one side, the YQI team at work on the other ===== */
#yqiGate.yqL2{background:linear-gradient(135deg,#0c2312,#173f1c 55%,#0c2312)}
#yqiGate.yqL2:before{content:'';position:fixed;inset:0;background:radial-gradient(600px 400px at 80% 20%,rgba(185,227,106,.16),transparent 60%),radial-gradient(500px 400px at 10% 90%,rgba(125,184,46,.14),transparent 60%);pointer-events:none}
#yqiGate.yqL2 .bx{max-width:1080px;display:grid;grid-template-columns:420px 1fr;background:transparent;box-shadow:none;gap:0;border-radius:30px;overflow:hidden;box-shadow:0 40px 100px rgba(0,0,0,.5)}
#yqiGate.yqL2 .ldF{order:1;background:#fff;padding:36px 36px 22px}
#yqiGate.yqL2 .ldArt{order:2;position:relative;min-height:620px;background:linear-gradient(170deg,#f2f8ea,#e2efd3);overflow:hidden;display:flex;flex-direction:column}
#yqiGate.yqL2 .ldHd{padding:30px 34px 0;position:relative;z-index:2}
#yqiGate.yqL2 .ldHd small{font:800 11px Manrope,sans-serif;letter-spacing:2.2px;color:#5BA32A;text-transform:uppercase}
#yqiGate.yqL2 .ldHd h2{font:800 32px/1.12 Manrope,system-ui,sans-serif;color:#13321a;margin:8px 0 6px;letter-spacing:-.8px}
#yqiGate.yqL2 .ldHd p{margin:0;color:#56704a;font-size:13.5px;max-width:420px;line-height:1.5}
#yqiGate.yqL2 .ldIl{position:relative;flex:1;display:flex;align-items:flex-end;justify-content:center;padding:0 16px}
#yqiGate.yqL2 .ldIl svg{width:min(100%,560px);height:auto;display:block}
#yqiGate.yqL2 .ldC{position:absolute;z-index:3;background:#fff;border-radius:14px;padding:9px 12px;font:700 12px Manrope,sans-serif;color:#1d3a17;box-shadow:0 12px 30px rgba(28,61,20,.16);display:flex;align-items:center;gap:8px;animation:ldFloat 5s ease-in-out infinite}
#yqiGate.yqL2 .ldC i{width:26px;height:26px;border-radius:8px;display:grid;place-items:center;font-style:normal;font-size:13px;background:#eaf5dc;color:#2f7a14}
#yqiGate.yqL2 .ldC small{display:block;font-weight:600;color:#7a8a70;font-size:10.5px}
#yqiGate.yqL2 .ldC1{top:150px;right:28px}
#yqiGate.yqL2 .ldC2{top:250px;left:24px;animation-delay:-1.7s}
#yqiGate.yqL2 .ldC3{top:330px;right:46px;animation-delay:-3.2s}
@keyframes ldFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}
#yqiGate.yqL2 .ldWave{transform-origin:center;animation:ldWv 2.4s ease-in-out infinite}
@keyframes ldWv{0%,100%{transform:rotate(0)}50%{transform:rotate(-6deg)}}
#yqiGate.yqL2 .ldBar{transform-box:fill-box;transform-origin:bottom;animation:ldGrow 2.8s ease-in-out infinite alternate}
@keyframes ldGrow{from{transform:scaleY(.55)}to{transform:scaleY(1)}}
#yqiGate.yqL2 .lgh{align-items:flex-start!important;text-align:left!important}
#yqiGate.yqL2 .lgh .lgo{width:54px;height:54px;box-shadow:0 8px 18px rgba(47,90,26,.2),0 0 0 5px #f1f7ea}
#yqiGate.yqL2 .lgh .lgo img,#yqiGate.yqL2 .lgh .lgo svg{width:38px}
#yqiGate.yqL2 .lgh h1{font:800 27px Manrope,system-ui,sans-serif!important;letter-spacing:-.6px!important;margin:16px 0 4px!important}

/* ===== 3 · Quality line: full screen, glass card, the inspection line running behind ===== */
#yqiGate.yqL3{background:radial-gradient(900px 600px at 20% 30%,#1f5a1f,transparent 65%),radial-gradient(700px 500px at 85% 80%,#2c5d12,transparent 60%),linear-gradient(160deg,#071a0c,#0d2a12)}
#yqiGate.yqL3 .ldBg{position:fixed;inset:0;z-index:0;pointer-events:none}
#yqiGate.yqL3 .ldBg svg{width:100%;height:100%}
#yqiGate.yqL3 .bx{max-width:1120px;background:transparent;box-shadow:none;display:grid;grid-template-columns:1fr 430px;gap:56px;align-items:center;border-radius:0;animation:none}
#yqiGate.yqL3 .ldArt{color:#fff;padding:10px 0;animation:yqUp .7s cubic-bezier(.2,1.1,.4,1) both}
#yqiGate.yqL3 .ldArt img{height:46px;width:auto;display:block}
#yqiGate.yqL3 .ldArt small{display:inline-block;margin-top:26px;font:700 11px "IBM Plex Mono",monospace;letter-spacing:2px;color:#b9e36a;background:rgba(185,227,106,.1);border:1px solid rgba(185,227,106,.3);border-radius:999px;padding:6px 12px}
#yqiGate.yqL3 .ldArt h2{font:800 54px/1.04 Manrope,system-ui,sans-serif;letter-spacing:-1.8px;margin:18px 0 14px}
#yqiGate.yqL3 .ldArt h2 em{font-style:normal;background:linear-gradient(90deg,#b9e36a,#7DB82E);-webkit-background-clip:text;background-clip:text;color:transparent}
#yqiGate.yqL3 .ldArt p{color:#bfd4b6;font-size:15px;line-height:1.6;max-width:470px;margin:0}
#yqiGate.yqL3 .ldSt{display:flex;gap:28px;margin-top:30px}
#yqiGate.yqL3 .ldSt div{font:600 12px Manrope,sans-serif;color:#9fbd92}
#yqiGate.yqL3 .ldSt b{display:block;font:800 22px Manrope,sans-serif;color:#fff;margin-bottom:2px}
#yqiGate.yqL3 .ldF{background:rgba(255,255,255,.94);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);border-radius:28px;padding:32px 30px 20px;box-shadow:0 40px 100px rgba(0,0,0,.45),0 0 0 1px rgba(255,255,255,.5) inset;animation:yqUp .7s .1s cubic-bezier(.2,1.1,.4,1) both}
#yqiGate.yqL3 .lgh .lgo{width:60px;height:60px}
#yqiGate.yqL3 .lgh .lgo img,#yqiGate.yqL3 .lgh .lgo svg{width:42px}
#yqiGate.yqL3 .lgh h1{font:800 24px Manrope,system-ui,sans-serif!important;letter-spacing:-.5px!important}
#yqiGate.yqL3 .lg #yqIn,#yqiGate.yqL3 .lg #yqFin{background:linear-gradient(135deg,#5BA32A,#2F5A1A);box-shadow:0 14px 28px rgba(47,90,26,.35)}
#yqiGate.yqL3 .ldOr{display:flex;align-items:center;gap:10px;margin:18px 0 10px;color:#8a9880;font:600 12px Manrope,sans-serif}
#yqiGate.yqL3 .ldOr:before,#yqiGate.yqL3 .ldOr:after{content:'';flex:1;height:1px;background:#e2ead9}
#yqiGate.yqL3 .ldTiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:8px}
#yqiGate.yqL3 .ldTiles button{margin:0!important;width:auto!important;display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:6px!important;padding:13px 6px!important;border-radius:14px!important;background:#f5f9f0!important;color:#1d3a17!important;border:1.5px solid #e1ead6!important;font:700 12px Manrope,sans-serif!important;transition:border-color .2s,transform .15s}
#yqiGate.yqL3 .ldTiles button:hover{border-color:#7DB82E!important;transform:translateY(-2px)}
#yqiGate.yqL3 .ldTiles button svg{width:22px!important;height:22px!important}
#yqiGate.yqL3 .lg .su-new{display:none}
#yqiGate.yqL3 .lg #yqUp{background:none;border:0;color:#2F5A1A;padding:6px;margin-top:12px;font-size:13.5px;text-decoration:none}
#yqiGate.yqL3 .lg #yqUp:before{content:'New to YQI? ';font-weight:600;color:#6b7a60}
#yqiGate.yqL3 .lg #yqUp:hover{text-decoration:underline}
#yqiGate.yqL3 .ldF .foot{color:#8a967f}
#yqiGate.yqL3 .ldTrain{filter:drop-shadow(0 0 8px #CBEA7A)}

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
/* ===== 7 · Lamp login (same look as YQI Inspections) with the video on the same page ===== */
#yqiGate.yqL7{--bg:#F5F4EF;--ink:#111E18;--mut:#66736B;--line:#E4E1D6;--card:#fff;--fld:#FBFAF6;--acc:#3D6B22;--btn:#0C1A14;--btnT:#CBEA7A;--lime:#CBEA7A;--hero:#0C1A14;--soft:#F3F1EA}
#yqiGate.yqL7.yqDk{--bg:#0b0e0b;--ink:#eef4e8;--mut:#9dac94;--line:#2a332b;--card:#151a16;--fld:#1d231e;--acc:#A9D35E;--btn:#CBEA7A;--btnT:#0C1A14;--soft:#1d231e}
#yqiGate.yqL7 .bx{max-width:1520px;width:100%;grid-template-columns:minmax(0,660px) 336px;gap:24px;padding:66px 28px 20px;align-items:center;justify-content:center}
#yqiGate.yqL7 .ldMain{order:1;display:grid;grid-template-columns:42% 58%;height:420px;background:var(--card);border:1px solid var(--line);border-radius:30px;overflow:hidden;box-shadow:0 40px 100px rgba(17,30,24,.12)}
#yqiGate.yqL7 .ldArt{order:2}
#yqiGate.yqL7 .ld4V{width:100%;min-width:0;height:420px;aspect-ratio:auto;border-radius:30px;animation:none}
#yqiGate.yqL7 .ld4V video{object-fit:cover}
#yqiGate.yqL7 .ld7Box{position:relative;height:100%}
#yqiGate.yqL7 .ldF{order:2;justify-content:center;align-items:center;padding:10px 24px 10px 0;min-width:0}
#yqiGate.yqL7 .ldF>*{width:100%;max-width:330px}
#yqiGate.yqL7 .lgh{text-align:left!important;margin:0 0 14px}
#yqiGate.yqL7 .lgh h1{font:800 24px/1.15 Manrope,system-ui,sans-serif!important;letter-spacing:-.6px!important;margin:0!important}
#yqiGate.yqL7 .lgh .sub{display:none}
#yqiGate.yqL7 .ld4C{background:transparent;border:0;box-shadow:none;padding:0;border-radius:0}
#yqiGate.yqL7 .lg .fld{position:relative;margin:0 0 10px}
#yqiGate.yqL7 .lg .fld label{position:absolute;left:40px;top:6px;margin:0;font:700 11px Manrope,sans-serif;color:var(--acc);pointer-events:none}
#yqiGate.yqL7 .lg .fld input{height:46px;border-radius:12px;border:1px solid var(--line);background:var(--fld);padding:17px 56px 4px 40px;font:600 14px Manrope,sans-serif}
#yqiGate.yqL7 .lg .fld input:focus{border-color:var(--acc)}
#yqiGate.yqL7 .lg #yqIn{height:44px;padding:0;margin-top:4px;border-radius:12px;background:var(--btn);color:var(--btnT);font:800 15px Manrope,sans-serif}
#yqiGate.yqL7 .lg .r2{margin:0 0 4px;justify-content:flex-end}
#yqiGate.yqL7 .lg .r2 button{color:var(--acc);font-weight:700}
#yqiGate.yqL7 .lg .su-new{display:none}
#yqiGate.yqL7 .lg #yqUp{border:0;background:none;padding:6px;margin-top:8px;color:var(--acc);font:800 14px Manrope,sans-serif}
#yqiGate.yqL7 .lg #yqUp:before{content:'New here? ';font-weight:600;color:var(--mut)}
#yqiGate.yqL7 .lg #yqUp:after{content:' →'}
#yqiGate.yqL7 .ld4More{flex-wrap:nowrap;gap:6px;margin-top:8px}
#yqiGate.yqL7 .ld4More button{padding:7px 9px!important;font-size:11.5px!important;gap:5px;white-space:nowrap}
#yqiGate.yqL7 .ldF .foot{font-size:10.5px;margin-top:10px}
#yqiGate.yqL7 .ld4More #yqGg{font-size:12.5px!important}
#yqiGate.yqL7 .ld4Bar{left:34px;right:28px}
#yqiGate.yqL7 .ld7Nm{font:600 12px "IBM Plex Mono",monospace;letter-spacing:.2em;color:var(--acc)}
#yqiGate.yqL7 .ld7R{display:flex;align-items:center;gap:14px;font:600 12px "IBM Plex Mono",monospace;letter-spacing:.12em;color:var(--mut)}
#yqiGate.yqL7 .lg-brand{width:100%;color:#fff;background:radial-gradient(120% 90% at 40% 0%,#17331F 0%,#0C1A14 60%);clip-path:polygon(0 0,100% 0,86% 100%,0 100%)}
#yqiGate.yqL7 .lg-brand{position:absolute;top:0;bottom:0;left:0;width:56%;z-index:2;color:#fff;background:radial-gradient(120% 90% at 40% 0%,#17331F 0%,var(--hero) 60%);clip-path:polygon(0 0,100% 0,86% 100%,0 100%);transition:transform .95s var(--ease),clip-path .95s var(--ease)}
#yqiGate.yqL7 .lg-bin{position:absolute;inset:0;transition:transform .95s var(--ease)}
#yqiGate.yqL7 .lg-weave{position:absolute;inset:0;opacity:.5;background:repeating-linear-gradient(90deg,rgba(203,234,122,.05) 0 1px,transparent 1px 22px),repeating-linear-gradient(0deg,rgba(203,234,122,.05) 0 1px,transparent 1px 22px)}
#yqiGate.yqL7 .lg-lamp{position:absolute;left:44%;top:0;width:120px;margin-left:-60px;transform-origin:50% 0;transform:translateY(-110%);animation:lgdrop 1.1s cubic-bezier(.34,1.4,.5,1) .9s forwards}
@keyframes lgdrop{to{transform:none}}
#yqiGate.yqL7 .lg-swingy{transform-origin:50% 0;animation:lgidle 5s ease-in-out 2.4s infinite}
@keyframes lgidle{0%,100%{transform:rotate(1.4deg)}50%{transform:rotate(-1.4deg)}}
@keyframes lgswing{0%{transform:rotate(0)}20%{transform:rotate(14deg)}45%{transform:rotate(-9deg)}70%{transform:rotate(5deg)}100%{transform:rotate(0)}}
#yqiGate.yqL7 .lg-wire{width:2px;height:96px;margin:0 auto;background:linear-gradient(#0000,#46594C 30%)}
#yqiGate.yqL7 .lg-shade{display:block;margin:-2px auto 0;width:120px;height:62px}
#yqiGate.yqL7 .lg-bulb{position:absolute;left:50%;top:150px;width:38px;height:14px;margin-left:-19px;border-radius:0 0 20px 20px;background:#3A4A3F;transition:background .2s,box-shadow .3s}
#yqiGate.yqL7 .lg-swingy{position:relative}
#yqiGate.yqL7 .lg-cone{position:absolute;left:50%;top:152px;width:440px;height:450px;margin-left:-220px;background:linear-gradient(rgba(240,250,205,.42),rgba(225,244,170,.16) 55%,rgba(225,244,170,0));clip-path:polygon(44% 0,56% 0,100% 100%,0 100%);opacity:0;transition:opacity .35s;pointer-events:none}
#yqiGate.yqL7 .lg-pool{position:absolute;left:50%;top:560px;width:360px;height:70px;margin-left:-180px;border-radius:50%;background:radial-gradient(closest-side,rgba(236,248,196,.35),transparent);opacity:0;transition:opacity .4s}
#yqiGate.yqL7 .lg-cord{position:absolute;left:50%;top:150px;margin-left:34px;width:2px;height:74px;background:#5C6E61;transform-origin:50% 0;cursor:grab;border:0;padding:0}
#yqiGate.yqL7 .lg-cord::after{content:"";position:absolute;left:50%;bottom:-12px;width:12px;height:16px;margin-left:-6px;border-radius:6px;background:var(--lime);box-shadow:0 0 0 4px rgba(203,234,122,.18)}
#yqiGate.yqL7 .lg-cord:focus-visible{outline:2px solid var(--lime);outline-offset:6px}
#yqiGate.yqL7 .lg-cord.pull{animation:lgpull .45s ease}
@keyframes lgpull{40%{transform:translateY(16px) scaleY(1.2)}}
#yqiGate.yqL7 .on .lg-bulb{background:#F4FBD8;box-shadow:0 0 18px 6px rgba(236,248,196,.75),0 0 60px 20px rgba(203,234,122,.35)}
#yqiGate.yqL7 .on .lg-cone,#yqiGate.yqL7 .on .lg-pool{opacity:1}
#yqiGate.yqL7 .on.flick .lg-cone,#yqiGate.yqL7 .on.flick .lg-bulb{animation:lgflick .7s steps(1)}
@keyframes lgflick{0%{opacity:1}15%{opacity:.2}30%{opacity:1}45%{opacity:.35}60%,100%{opacity:1}}
#yqiGate.yqL7 .lg-lit{position:absolute;left:0;right:14%;top:250px;text-align:center;padding:0 40px;transition:opacity .5s,filter .5s}
#yqiGate.yqL7 .lg-brand:not(.on) .lg-lit{opacity:.18;filter:saturate(.2)}
#yqiGate.yqL7 .lg-lit svg{width:200px;height:auto;overflow:visible;display:block;margin:0 auto}
#yqiGate.yqL7 .on .lg-leafglow{animation:lgblink 2.6s ease-in-out .6s infinite}
@keyframes lgblink{0%,100%{opacity:0}18%{opacity:1}36%{opacity:.15}48%{opacity:.85}70%{opacity:0}}
#yqiGate.yqL7 .on .lg-shine{animation:lgshine 2.6s ease-in-out .6s infinite}
#yqiGate.yqL7 .lg-lit h1{margin:26px 0 0;font-size:40px;line-height:1;font-weight:300;letter-spacing:-.03em}
#yqiGate.yqL7 .lg-lit h1 b{display:block;font-weight:800;color:var(--lime)}
#yqiGate.yqL7 .lg-lit p{margin:14px auto 0;max-width:300px;color:#B8CBB9;font-size:13.5px;line-height:1.55}
#yqiGate.yqL7 .lg-hint{position:absolute;left:44%;top:226px;margin-left:46px;font:600 10px "IBM Plex Mono",monospace;letter-spacing:.14em;color:#8FA593;white-space:nowrap;opacity:0;transition:opacity .4s}
#yqiGate.yqL7 .lg-brand:not(.on) .lg-hint{opacity:1}
#yqiGate.yqL7 .lg-lit{top:262px}
#yqiGate.yqL7 .lg-brand:not(.on) .lg-lit{opacity:1;filter:none}
#yqiGate.yqL7 .lg-lit h1,#yqiGate.yqL7 .lg-lit p{transition:opacity .9s}
#yqiGate.yqL7 .lg-brand:not(.on) .lg-lit h1{opacity:.3}
#yqiGate.yqL7 .lg-brand:not(.on) .lg-lit p{opacity:0}
#yqiGate.yqL7 .lg-lit h1{font:700 34px/1.1 "Instrument Sans",Inter,system-ui,sans-serif;letter-spacing:-.02em;margin-top:24px;color:#fff}
#yqiGate.yqL7 .lg-lit h1 b{display:inline;font-weight:700;color:var(--lime)}
#yqiGate.yqL7 .lg-lit p{font-size:16px;margin-top:8px;color:#D3DFD6}
#yqiGate.yqL7 .lg-cord::before{content:"";position:absolute;left:-30px;right:-30px;top:-64px;bottom:-34px}
#yqiGate.yqL7 .lg-lit,#yqiGate.yqL7 .lg-hint{pointer-events:none}
#yqiGate.yqL7 .lg-lamp{z-index:2}
#yqiGate.yqL7 .lg-cord{z-index:3}
#yqiGate.yqL7 .lg-hint{color:#E2F78E;font-size:12px}
#yqiGate.yqL7 .lg-brand:not(.on) .lg-hint{animation:lghp 1.8s ease-in-out 2.4s infinite}
@keyframes lghp{50%{opacity:.45}}
#yqiGate.yqL7 .lg-brand{width:100%}
#yqiGate.yqL7 .lg-lit{top:232px;left:0;right:14%;padding:0 10px}
#yqiGate.yqL7 .lg-lit svg{width:140px}
#yqiGate.yqL7 .lg-lamp,#yqiGate.yqL7 .lg-hint{zoom:.82}
#yqiGate.yqL7 .ldF .foot{display:none}
#yqiGate.yqL7 .lg-brand:not(.on) .lg-lit{opacity:.28;filter:saturate(.4)}
@media(max-width:1180px){#yqiGate.yqL7 .bx{grid-template-columns:minmax(0,1fr) 320px;gap:16px;padding-left:16px;padding-right:16px}#yqiGate.yqL7 .ldF{padding-right:24px}}
@media(min-width:861px) and (max-height:820px){#yqiGate.yqL7 .bx{padding:60px 28px 10px}#yqiGate.yqL7 .ldMain,#yqiGate.yqL7 .ld4V{height:420px;min-height:0}}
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

/* ----- B: the form on a YQI green panel, leaves falling ----- */
#yqiGate.yqL5 .bx{max-width:1280px;gap:clamp(28px,4vw,64px)}
#yqiGate.yqL5 .ldF{position:relative;border-radius:30px;padding:24px 40px 16px;background:radial-gradient(420px 260px at 50% 0%,rgba(185,227,106,.28),transparent 70%),repeating-linear-gradient(45deg,rgba(255,255,255,.035) 0 2px,transparent 2px 9px),repeating-linear-gradient(-45deg,rgba(255,255,255,.035) 0 2px,transparent 2px 9px),#10300f;box-shadow:0 30px 70px rgba(14,36,14,.35);animation:ld4In .7s both}
#yqiGate.yqL5 .ld5Lg{display:block;height:50px;width:auto;margin:0 auto 4px;animation:ld4In .7s both}
#yqiGate.yqL5 .lgh{margin-bottom:14px}#yqiGate.yqL5 .lgh h1{font:800 clamp(28px,2.9vw,40px)/1.1 Manrope,system-ui,sans-serif!important;color:#fff!important;letter-spacing:-1px!important}
#yqiGate.yqL5 .lgh h1 span+span{color:#b9e36a}
#yqiGate.yqL5 .lgh .sub{color:#bcd5ae}
#yqiGate.yqL5 .ld4C{border:0;box-shadow:0 18px 40px rgba(0,0,0,.35)}
#yqiGate.yqL5 .lg #yqIn{background:linear-gradient(135deg,#5BA32A,#2F5A1A);color:#fff}
#yqiGate.yqL5 .ld4More button{background:rgba(255,255,255,.1)!important;color:#eaf6dc!important;border-color:rgba(185,227,106,.3)!important}
#yqiGate.yqL5 .ldF .foot,#yqiGate.yqL5 .ldF .foot b{color:#9fbd92}
#yqiGate.yqL5 .ld4Lg{display:none}#yqiGate.yqL5 .ld4Bar{justify-content:flex-end}#yqiGate.yqL5 .ld4Bar .ld4Lg+.ld4T{margin-left:auto}
#yqiGate.yqL5 .fl{display:block;opacity:.45}
#yqiGate.yqL5 .ld4V{box-shadow:0 34px 80px rgba(10,30,8,.3),0 0 0 6px rgba(91,163,42,.22)}
/* ----- C: the form as an inspection tag, stitched, with the line of stages ----- */
#yqiGate.yqL6{--bg:#eef2e6;background-image:repeating-linear-gradient(0deg,rgba(47,90,26,.045) 0 1px,transparent 1px 7px),repeating-linear-gradient(90deg,rgba(47,90,26,.045) 0 1px,transparent 1px 7px)}
#yqiGate.yqL6.yqDk{--bg:#0b100b;background-image:repeating-linear-gradient(0deg,rgba(185,227,106,.035) 0 1px,transparent 1px 7px),repeating-linear-gradient(90deg,rgba(185,227,106,.035) 0 1px,transparent 1px 7px)}
#yqiGate.yqL6 .lgh h1{font:800 clamp(28px,2.9vw,42px)/1.1 Manrope,system-ui,sans-serif!important;letter-spacing:-1px!important}
#yqiGate.yqL6 .lgh h1 span+span{color:#5BA32A}
#yqiGate.yqL6 .lgh .sub{display:none}
#yqiGate.yqL6 .ld6Ch{position:relative;display:flex;justify-content:space-between;margin:10px 4px 0;padding-top:16px;font:700 11px Manrope,sans-serif}
#yqiGate.yqL6 .ld6Ch:before{content:'';position:absolute;left:20px;right:20px;top:5px;border-top:2px dashed #7DB82E}
#yqiGate.yqL6 .ld6Ch b{position:relative;color:var(--mut);min-width:52px;animation:ld4In .5s both}
#yqiGate.yqL6 .ld6Ch b:before{content:'';position:absolute;left:50%;top:-16px;width:8px;height:8px;margin-left:-6px;border-radius:50%;background:var(--bg);border:2px solid #5BA32A}
#yqiGate.yqL6 .ld6Ch b:nth-of-type(2){animation-delay:.12s}#yqiGate.yqL6 .ld6Ch b:nth-of-type(3){animation-delay:.24s}#yqiGate.yqL6 .ld6Ch b:nth-of-type(4){animation-delay:.36s}#yqiGate.yqL6 .ld6Ch b:nth-of-type(5){animation-delay:.48s}
#yqiGate.yqL6 .ld6Ch i{position:absolute;top:1px;left:20px;width:10px;height:10px;border-radius:50%;background:#7DB82E;box-shadow:0 0 12px 3px rgba(125,184,46,.7);animation:ld6Run 5s linear infinite}
@keyframes ld6Run{from{left:20px}to{left:calc(100% - 30px)}}
#yqiGate.yqL6 .ld4C{position:relative;border:2px solid #2F5A1A;border-radius:22px;outline:2px dashed rgba(91,163,42,.55);outline-offset:-9px;padding:0 22px 16px;overflow:hidden}
#yqiGate.yqL6.yqDk .ld4C{border-color:#5BA32A}
#yqiGate.yqL6 .ld6Hd{display:flex;align-items:center;gap:10px;margin:0 -22px 12px;padding:12px 24px;background:linear-gradient(120deg,#10300f,#2F5A1A);color:#fff}
#yqiGate.yqL6 .ld6Lg{width:40px;height:40px;border-radius:11px;background:#fff;display:grid;place-items:center}#yqiGate.yqL6 .ld6Lg img,#yqiGate.yqL6 .ld6Lg svg{width:32px;height:auto}
#yqiGate.yqL6 .ld6Hd b{display:block;font:800 16px Manrope,sans-serif}#yqiGate.yqL6 .ld6Hd small{display:block;font:700 10px "IBM Plex Mono",monospace;letter-spacing:2px;color:#b9e36a}
#yqiGate.yqL6 .ld6Hd em{margin-left:auto;font:800 11px/1.15 Manrope,sans-serif;font-style:normal;letter-spacing:1px;text-align:center;color:#c9f26b;border:2px solid #c9f26b;border-radius:10px;padding:5px 9px;transform:rotate(-9deg);animation:ld6St .5s 1s cubic-bezier(.3,1.6,.5,1) both}
@keyframes ld6St{from{opacity:0;transform:scale(2.4) rotate(-30deg)}to{opacity:1;transform:rotate(-9deg)}}
#yqiGate.yqL6 .lg #yqIn{background:linear-gradient(135deg,#5BA32A,#2F5A1A);color:#fff}
#yqiGate.yqL6 .ld4Lg{visibility:hidden}
#yqiGate.yqL6 .ld4V{box-shadow:0 34px 80px rgba(10,30,8,.28);outline:2px dashed rgba(91,163,42,.7);outline-offset:8px}
@media(min-width:861px) and (max-height:820px){
 #yqiGate.yqL5 .ldF{padding:10px 32px 8px}#yqiGate.yqL5 .ld5Lg{height:34px}#yqiGate.yqL5 .lgh{margin-bottom:8px}#yqiGate.yqL5 .lgh h1,#yqiGate.yqL6 .lgh h1{font-size:30px!important}
 #yqiGate.yqL6 .ld6Hd{padding:7px 24px;margin-bottom:8px}#yqiGate.yqL6 .ld6Lg{width:30px;height:30px}#yqiGate.yqL6 .ld6Lg img,#yqiGate.yqL6 .ld6Lg svg{width:24px}
 #yqiGate.yqL6 .ld6Ch{margin-top:4px}
}
@media(prefers-reduced-motion:reduce){#yqiGate.yqL5 .fl{display:none}}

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
var YLD_LENS = '<svg viewBox="0 0 400 400" aria-hidden="true"><defs>' +
  '<pattern id="ldW1" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#2a5a24"/><rect y="2" width="7" height="3" rx="1.5" fill="#3f7a2c"/><rect x="7" y="9" width="7" height="3" rx="1.5" fill="#3f7a2c"/><rect x="9" y="0" width="3" height="7" rx="1.5" fill="#34692a"/><rect x="2" y="7" width="3" height="7" rx="1.5" fill="#34692a"/></pattern>' +
  '<pattern id="ldW2" width="34" height="34" patternUnits="userSpaceOnUse"><rect width="34" height="34" fill="#e9f4dc"/><rect y="5" width="17" height="7" rx="3.5" fill="#c8e2a8"/><rect x="17" y="22" width="17" height="7" rx="3.5" fill="#c8e2a8"/><rect x="22" y="0" width="7" height="17" rx="3.5" fill="#b4d78c"/><rect x="5" y="17" width="7" height="17" rx="3.5" fill="#b4d78c"/></pattern>' +
  '<clipPath id="ldClip"><circle cx="200" cy="190" r="92"/></clipPath><linearGradient id="ldSc" x1="0" x2="1"><stop offset="0" stop-color="#CBEA7A" stop-opacity="0"/><stop offset=".5" stop-color="#CBEA7A"/><stop offset="1" stop-color="#CBEA7A" stop-opacity="0"/></linearGradient>' +
  '<radialGradient id="ldGl"><stop offset="0" stop-color="#b9e36a" stop-opacity=".45"/><stop offset="1" stop-color="#b9e36a" stop-opacity="0"/></radialGradient></defs>' +
  '<g transform="rotate(-8 200 200)"><rect x="70" y="80" width="260" height="230" rx="18" fill="url(#ldW1)"/><rect x="70" y="80" width="260" height="230" rx="18" fill="none" stroke="#5c9a3a" stroke-opacity=".5" stroke-dasharray="4 6"/><path d="M70 270 q30 18 60 0 t60 0 t60 0 t80 0 v22 a18 18 0 0 1 -18 18 h-224 a18 18 0 0 1 -18 -18z" fill="#244f20"/></g>' +
  '<circle cx="200" cy="190" r="150" fill="url(#ldGl)"/>' +
  '<g class="ldLens"><g clip-path="url(#ldClip)"><rect x="100" y="90" width="200" height="200" fill="url(#ldW2)"/><g class="ldScan"><rect x="100" y="187" width="200" height="6" fill="url(#ldSc)"/><rect x="100" y="140" width="200" height="50" fill="#CBEA7A" opacity=".08"/></g></g>' +
  '<circle cx="200" cy="190" r="92" fill="none" stroke="#eaf6d8" stroke-width="13"/><circle cx="200" cy="190" r="100" fill="none" stroke="#7DB82E" stroke-width="2" opacity=".6"/>' +
  '<path d="M262 256 l58 58" stroke="#eaf6d8" stroke-width="22" stroke-linecap="round"/><path d="M276 270 l42 42" stroke="#9fcd5a" stroke-width="10" stroke-linecap="round"/>' +
  '<g class="ldBadge"><circle cx="262" cy="262" r="1" fill="none"/><circle cx="248" cy="132" r="25" fill="#5BA32A" stroke="#fff" stroke-width="4"/><path d="M237 132 l8 8 l15 -16" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g></g>' +
  '<g fill="#CBEA7A"><circle cx="70" cy="70" r="2.5" opacity=".7"/><circle cx="340" cy="110" r="2" opacity=".6"/><circle cx="330" cy="330" r="3" opacity=".5"/><circle cx="58" cy="300" r="2" opacity=".6"/></g></svg>';
// four people around one table, working on YQI (no faces drawn: simple figures)
function yldPerson(x, y, skin, hair, shirt, opt){ opt = opt || {}; var s = '<g transform="translate(' + x + ' ' + y + ')">' +
  '<path d="M-46 92 C-46 46 -30 30 0 30 C30 30 46 46 46 92 Z" fill="' + shirt + '"/>' + '<path d="M-12 30 L0 46 L12 30" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="3" stroke-linejoin="round"/>' +
  '<rect x="-8" y="10" width="16" height="22" rx="7" fill="' + skin + '"/><circle cx="0" cy="0" r="22" fill="' + skin + '"/>' + (opt.scarf ? '<path d="M-26 2 C-26 -30 26 -30 26 2 C26 22 18 34 0 36 C-18 34 -26 22 -26 2 Z M-17 4 C-17 18 -10 26 0 26 C10 26 17 18 17 4 C17 -10 10 -16 0 -16 C-10 -16 -17 -10 -17 4Z" fill="' + hair + '" fill-rule="evenodd"/>' : '<path d="' + (opt.hp || 'M-22 -2 C-24 -24 22 -28 23 -4 C14 -12 -6 -14 -22 -2Z') + '" fill="' + hair + '"/>') + '</g>'; return s; }
var YLD_TEAM = '<svg viewBox="0 0 560 400" aria-hidden="true">' +
  '<ellipse cx="280" cy="392" rx="260" ry="16" fill="#cfe3bb"/>' +
  // big screen with the YQI chart
  '<g transform="translate(170 18)"><rect width="220" height="146" rx="14" fill="#0f2a14"/><rect x="8" y="8" width="204" height="116" rx="8" fill="#163a1c"/>' +
  '<text x="20" y="30" fill="#CBEA7A" font-family="Manrope,sans-serif" font-weight="800" font-size="12">YQI · Today</text><text x="20" y="46" fill="#8fb47c" font-family="Manrope,sans-serif" font-size="9">Inspections by floor</text>' +
  '<g fill="#7DB82E"><rect class="ldBar" x="24" y="70" width="18" height="44" rx="3"/><rect class="ldBar" x="50" y="58" width="18" height="56" rx="3" style="animation-delay:-.6s"/><rect class="ldBar" x="76" y="78" width="18" height="36" rx="3" style="animation-delay:-1.2s"/><rect class="ldBar" x="102" y="62" width="18" height="52" rx="3" fill="#b9e36a" style="animation-delay:-1.8s"/></g>' +
  '<circle cx="168" cy="84" r="26" fill="none" stroke="#2c5a27" stroke-width="9"/><circle cx="168" cy="84" r="26" fill="none" stroke="#b9e36a" stroke-width="9" stroke-dasharray="130 200" transform="rotate(-90 168 84)" stroke-linecap="round"/><text x="168" y="88" text-anchor="middle" fill="#fff" font-family="Manrope,sans-serif" font-weight="800" font-size="11">Pass</text>' +
  '<rect x="96" y="146" width="28" height="26" fill="#0f2a14"/><rect x="70" y="170" width="80" height="8" rx="4" fill="#0f2a14"/></g>' +
  // people behind the table
  '<g class="ldWave" style="transform-origin:120px 200px">' + yldPerson(120, 200, "#c58c62", "#2b1d14", "#3D6B22") + '<path d="M150 236 L176 178" stroke="#c58c62" stroke-width="12" stroke-linecap="round"/><circle cx="178" cy="174" r="7" fill="#c58c62"/></g>' +
  yldPerson(232, 214, "#8d5a3b", "#3a2a20", "#5BA32A", {scarf: 1}) +
  yldPerson(340, 214, "#e0ac7e", "#1d1712", "#2F5A1A", {hp: "M-23 0 C-26 -26 20 -30 24 -6 C24 -14 10 -20 -2 -16 C-10 -14 -18 -8 -23 0Z"}) +
  yldPerson(448, 200, "#a8714a", "#140f0b", "#7DB82E", {hp: "M-22 -4 C-20 -26 20 -26 22 -4 L22 4 C14 -8 -14 -8 -22 4Z"}) +
  // table and what is on it
  '<path d="M40 300 L520 300 L500 330 L60 330 Z" fill="#fff"/><rect x="60" y="330" width="440" height="10" fill="#e3eed6"/><rect x="88" y="340" width="12" height="46" fill="#cbdcb8"/><rect x="460" y="340" width="12" height="46" fill="#cbdcb8"/>' +
  '<g transform="translate(196 252)"><path d="M0 48 L10 0 L86 0 L96 48 Z" fill="#dbe8cc"/><path d="M6 44 L14 6 L82 6 L90 44 Z" fill="#163a1c"/><rect x="24" y="16" width="36" height="5" rx="2" fill="#7DB82E"/><rect x="24" y="26" width="48" height="5" rx="2" fill="#4c7d36"/><rect x="-8" y="48" width="112" height="6" rx="3" fill="#c6d8b2"/></g>' +
  '<g transform="translate(322 262) rotate(-6)"><rect width="74" height="38" rx="6" fill="#eef7e4" stroke="#9fcd5a" stroke-width="2"/><path d="M8 10 h58 M8 19 h58 M8 28 h40" stroke="#b4d78c" stroke-width="3" stroke-dasharray="6 4"/><circle cx="62" cy="28" r="8" fill="#5BA32A"/><path d="M58 28 l3 3 l6 -6" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>' +
  '<g transform="translate(420 262)"><rect width="46" height="34" rx="6" fill="#0f2a14"/><rect x="4" y="4" width="38" height="26" rx="3" fill="#CBEA7A" opacity=".85"/><path d="M10 22 l7 -7 l6 5 l10 -10" stroke="#163a1c" stroke-width="2.5" fill="none"/></g>' +
  '<g transform="translate(96 268)"><rect width="56" height="30" rx="4" fill="#fff" stroke="#cfe0bd" stroke-width="2"/><rect x="18" y="-6" width="20" height="10" rx="3" fill="#7DB82E"/><path d="M8 12 h40 M8 20 h28" stroke="#cfe0bd" stroke-width="3"/></g>' +
  '</svg>';
var YLD_LINE = '<svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="ldLg" x1="0" x2="1"><stop offset="0" stop-color="#7DB82E" stop-opacity="0"/><stop offset=".15" stop-color="#7DB82E" stop-opacity=".55"/><stop offset=".85" stop-color="#b9e36a" stop-opacity=".55"/><stop offset="1" stop-color="#b9e36a" stop-opacity="0"/></linearGradient>' +
  '<pattern id="ldDots" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.2" fill="#fff" opacity=".06"/></pattern></defs><rect width="1440" height="900" fill="url(#ldDots)"/><g transform="translate(0 95)">' +
  '<path id="ldPath" d="M-40 760 C200 700 260 560 420 600 S700 760 860 640 S1100 380 1260 420 S1420 300 1500 260" fill="none" stroke="url(#ldLg)" stroke-width="3"/>' +
  '<path d="M-40 800 C220 740 300 620 460 650 S760 800 900 690 S1140 440 1300 470 S1440 360 1500 330" fill="none" stroke="#7DB82E" stroke-opacity=".12" stroke-width="2" stroke-dasharray="2 10"/>' +
  [[120, 727, "Cutting"], [420, 600, "Wash"], [640, 690, "Stitching"], [860, 640, "End-line"], [1080, 470, "Packing"], [1290, 410, "Release"]].map(function(p){ return '<g><circle cx="' + p[0] + '" cy="' + p[1] + '" r="11" fill="#0d2a12" stroke="#b9e36a" stroke-width="3"/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="#b9e36a"/><text x="' + p[0] + '" y="' + (p[1] - 22) + '" text-anchor="middle" fill="#cfe8b0" opacity=".75" font-family="Manrope,sans-serif" font-weight="700" font-size="13">' + p[2] + '</text></g>'; }).join("") +
  '<circle class="ldTrain" r="7" fill="#CBEA7A"><animateMotion dur="9s" repeatCount="indefinite"><mpath href="#ldPath"/></animateMotion></circle>' +
  '<circle r="5" fill="#fff" opacity=".8"><animateMotion dur="9s" begin="-4.5s" repeatCount="indefinite"><mpath href="#ldPath"/></animateMotion></circle></g></svg>';
var YLD_ICO = {g: '<svg viewBox="0 0 48 48" width="18" height="18"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.7 13.2l7.8 6C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.8c-.5-1.5-.8-3.1-.8-4.8s.3-3.3.8-4.8l-7.8-6C1 16.5 0 20.1 0 24s1 7.5 2.7 10.8l7.8-6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.8 6C6.6 42.6 14.6 48 24 48z"/></svg>',
  fl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21V10l5 3V10l5 3V7l8 4v10z"/><path d="M7 21v-3M12 21v-3M17 21v-3"/></svg>',
  qr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/></svg>'};
function yldOn(){ return !window.YQNATIVE; }
function yldStg(){ return /staging/.test(location.pathname); }
function yldD(){ if(!yldStg()) return 4; var q = /[?&]ld=([0-7])/.exec(location.search); if(q){ lsSet("yqi_ld", q[1]); return +q[1]; } var v = lsGet("yqi_ld"); return v === null || v === undefined || v === "" ? 4 : +v; }
function yldShell(){ var bx = gate.querySelector(".bx"), lg = bx && bx.querySelector(":scope > .lg"); gate.classList.remove("yqL", "yqL1", "yqL2", "yqL3", "yqL4", "yqDk", "yqPh", "yqL5", "yqL6", "yqL7"); gate.querySelectorAll(".ld4Bar").forEach(function(x){ x.remove(); });
  var old = gate.querySelector(".ldBg"); if(old) old.remove(); old = gate.querySelector(".ldPick"); if(old) old.remove();
  if(!lg || !yldOn()) return; var d = yldD();
  if(!document.getElementById("yqLdCss")){ var s = document.createElement("style"); s.id = "yqLdCss"; s.textContent = YLD_CSS; document.head.appendChild(s); }
  var pk = document.createElement("div"); pk.className = "ldPick"; pk.innerHTML = 'Design <button data-d="0">Now</button><button data-d="1">1</button><button data-d="2">2</button><button data-d="3">3</button><button data-d="4">Video A</button><button data-d="5">B</button><button data-d="6">C</button><button data-d="7">Lamp</button>';
  pk.querySelectorAll("button").forEach(function(b){ if(+b.dataset.d === d) b.className = "on"; b.onclick = function(){ lsSet("yqi_ld", b.dataset.d); location.replace(location.pathname + location.search.replace(/([?&])ld=\d&?/, "$1").replace(/[?&]$/, "") + location.hash); }; });
  if(d >= 4 && yldPhone()){ yld4Phone(); return; }
  if(yldStg()) gate.appendChild(pk); if(!d) return;
  gate.classList.add("yqL", "yqL" + d);
  var F = document.createElement("div"); F.className = "ldF"; while(bx.firstChild) F.appendChild(bx.firstChild); bx.appendChild(F);
  var A = document.createElement("div"); A.className = "ldArt";
  if(d === 1) A.innerHTML = '<div class="ldTop"><img src="' + YQ_WHITE + '" alt="YQI"><span>QUALITY · INSPECTED</span></div><div class="ldIl">' + YLD_LENS + '</div><div class="ldCap"><h2>Every piece,<br><em>checked right.</em></h2><p>Yunus Quality Intelligence: inspections, reports and the quality of every floor in one place.</p><div class="ldChain"><b>Cutting</b><b>Stitching</b><b>End-line</b><b>Packing</b><b>Release</b></div></div>';
  if(d === 2) A.innerHTML = '<div class="ldHd"><small>The YQI team</small><h2>Built by our team,<br>for every floor.</h2><p>Four people working on YQI so every inspection, report and decision is in one place.</p></div><div class="ldIl">' + YLD_TEAM + '</div>' +
    '<div class="ldC ldC1"><i>✓</i><div>Inspection passed<small>Packing inline</small></div></div><div class="ldC ldC2"><i>✍</i><div>Report signed<small>Final inspection</small></div></div><div class="ldC ldC3"><i>◎</i><div>OQL target 1.5%<small>Every floor</small></div></div>';
  if(d === 3){ A.innerHTML = '<img src="' + YQ_WHITE + '" alt="YQI"><small>YUNUS QUALITY INTELLIGENCE</small><h2>Every stitch,<br><em>on the line.</em></h2><p>From cutting to release, every inspection, report and floor in one place.</p><div class="ldSt"><div><b>6</b>stages tracked</div><div><b>1.5%</b>OQL target</div><div><b>1</b>app for all floors</div></div>';
    var bg = document.createElement("div"); bg.className = "ldBg"; bg.innerHTML = YLD_LINE; gate.insertBefore(bg, gate.firstChild); }
  if(d >= 4){ gate.classList.add("yqL4"); if(d === 7) yld7(A); else yld4(A); }
  bx.insertBefore(A, F);
  if(d === 7){ var M = document.createElement("div"); M.className = "ldMain"; M.appendChild(yld7Panel()); M.appendChild(F); bx.appendChild(M); } }
function yldPhone(){ return !!(window.matchMedia && matchMedia("(max-width:860px), (pointer:coarse) and (max-height:600px)").matches); }
function yld4Toggle(bar){ var tb = bar.querySelector(".ld4T"), ic = function(){ tb.textContent = gate.classList.contains("yqDk") ? "☀" : "☾"; }; ic();
  tb.onclick = function(){ var dk = gate.classList.toggle("yqDk"); lsSet("yqi_ldt", dk ? "d" : "l"); ic(); }; }
// phones keep the original login page exactly; only a light / dark switch is added
function yld4Phone(){ gate.classList.add("yqPh"); if(yldDark()) gate.classList.add("yqDk");
  var bar = document.createElement("div"); bar.className = "ld4Bar"; bar.innerHTML = '<span></span><button type="button" class="ld4T" aria-label="Light or dark"></button>';
  yld4Toggle(bar); gate.appendChild(bar); }
// design 7: the YQI Inspections lamp login, with the video beside it on the same page. Same ids, same handlers.
var YLD7_TOP = "<div class=\"lg-weave\"></div>\n    <div class=\"lg-lamp\"><div class=\"lg-swingy\">\n     <div class=\"lg-wire\"></div>\n     <svg class=\"lg-shade\" viewBox=\"0 0 120 62\" aria-hidden=\"true\"><defs><linearGradient id=\"sg\" x1=\"0\" x2=\"1\"><stop offset=\"0\" stop-color=\"#1E2C23\"/><stop offset=\".5\" stop-color=\"#3B4E41\"/><stop offset=\"1\" stop-color=\"#1E2C23\"/></linearGradient></defs><rect x=\"52\" y=\"0\" width=\"16\" height=\"10\" rx=\"3\" fill=\"#2B3A30\"/><path d=\"M42 10 H78 L112 54 Q60 64 8 54 Z\" fill=\"url(#sg)\"/><path d=\"M8 54 Q60 64 112 54\" fill=\"none\" stroke=\"#CBEA7A\" stroke-opacity=\".35\" stroke-width=\"2\"/></svg>\n     <div class=\"lg-cone\"></div><div class=\"lg-pool\"></div>\n     <div class=\"lg-bulb\"></div>\n     <button class=\"lg-cord\" id=\"lgcord\" type=\"button\" aria-label=\"Pull the cord to switch the inspection lamp\"></button>\n    </div></div>\n    <div class=\"lg-hint\">\u2190 PULL THE CORD</div>";
var YLD7_LOGO = "<svg viewBox=\"0 -40 128 104\" role=\"img\" aria-label=\"YQI\">\n      <defs>\n       <linearGradient id=\"l1\" x1=\"0\" y1=\"1\" x2=\"1\" y2=\"0\"><stop offset=\"0\" stop-color=\"#7DB82E\"/><stop offset=\"1\" stop-color=\"#CBEA7A\"/></linearGradient>\n       <linearGradient id=\"l2\" x1=\"0\" y1=\"1\" x2=\"1\" y2=\"0\"><stop offset=\"0\" stop-color=\"#8CC338\"/><stop offset=\"1\" stop-color=\"#E2F5A0\"/></linearGradient>\n       <linearGradient id=\"shg\" x1=\"0\" x2=\"1\"><stop offset=\"0\" stop-color=\"#fff\" stop-opacity=\"0\"/><stop offset=\".5\" stop-color=\"#fff\" stop-opacity=\".8\"/><stop offset=\"1\" stop-color=\"#fff\" stop-opacity=\"0\"/></linearGradient>\n       <filter id=\"bl\" x=\"-60%\" y=\"-60%\" width=\"220%\" height=\"220%\"><feGaussianBlur stdDeviation=\"9\"/></filter>\n       <clipPath id=\"lc\"><path d=\"M30 110 C10 82 14 38 88 4 C80 42 62 74 34 100 Z\"/><path d=\"M33 106 C52 76 78 58 107 50 C98 84 68 104 33 106 Z\"/></clipPath>\n      </defs>\n      <g fill=\"none\" stroke=\"#E4F4B8\" stroke-width=\"11\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M8 6 L26 29 L44 6\"/><path d=\"M26 28 L26 52\"/><circle cx=\"75\" cy=\"28\" r=\"16.5\"/><path d=\"M107 6 L107 50\"/></g>\n      <path d=\"M79 34 L92 52\" stroke=\"#8CC338\" stroke-width=\"8\" fill=\"none\" stroke-linecap=\"round\"/>\n      <g transform=\"translate(87 -37) scale(0.3333)\">\n       <g class=\"lg-leafglow\" filter=\"url(#bl)\"><path d=\"M30 110 C10 82 14 38 88 4 C80 42 62 74 34 100 Z\" fill=\"#E6F8A8\"/><path d=\"M33 106 C52 76 78 58 107 50 C98 84 68 104 33 106 Z\" fill=\"#E6F8A8\"/></g>\n       <path d=\"M30 110 C10 82 14 38 88 4 C80 42 62 74 34 100 Z\" fill=\"url(#l1)\"/><path d=\"M27 98 C20 72 32 42 66 18\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".8\" stroke-width=\"3\" stroke-linecap=\"round\"/>\n       <path d=\"M33 106 C52 76 78 58 107 50 C98 84 68 104 33 106 Z\" fill=\"url(#l2)\"/><path d=\"M40 100 C58 84 76 72 98 62\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".7\" stroke-width=\"2.4\" stroke-linecap=\"round\"/>\n       <g clip-path=\"url(#lc)\"><rect class=\"lg-shine\" x=\"0\" y=\"-10\" width=\"46\" height=\"140\" fill=\"url(#shg)\" transform=\"skewX(-18)\"/></g>\n      </g>\n     </svg>";
if(window.YQ_SEASON === "winter" && window.YQ_WIN_SRC) YLD7_LOGO = '<img class="yqWImg" src="' + window.YQ_WIN_SRC + '" alt="YQI">';
function yld7(A){ yld4(A); var bar = gate.querySelector(".ld4Bar"); if(!bar) return;
  bar.innerHTML = '<span class="ld7Nm">YQI \u00b7 YUNUS QUALITY INTELLIGENCE</span><span class="ld7R"><span class="ld7Tm"></span><button type="button" class="ld4T" aria-label="Light or dark"></button></span>';
  var tm = bar.querySelector(".ld7Tm"), tick = function(){ tm.textContent = new Date().toLocaleTimeString("en-GB", {hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi"}) + " PKT"; if(bar.isConnected) setTimeout(tick, 15000); };
  yld4Toggle(bar); tick(); }
function yld7Panel(){ var P = document.createElement("div"); P.className = "ld7Box"; P.innerHTML = '<div class="lg-brand v6 on"><div class="lg-bin">' + YLD7_TOP + '<div class="lg-lit">' + YLD7_LOGO + '</div></div></div>';
  var br = P.firstChild, c = P.querySelector(".lg-cord");
  if(c) c.onclick = function(){ c.classList.remove("pull"); void c.offsetWidth; c.classList.add("pull"); setTimeout(function(){ br.classList.toggle("on"); }, 180); };
  return P; }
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
  if(gate.classList.contains("yqL7")) hd.innerHTML = '<h1>Log in to your account</h1>';
  if(gate.classList.contains("yqL5")){ var w = document.createElement("img"); w.className = "ld5Lg"; w.src = YQ_WHITE; w.alt = "YQI"; hd.insertBefore(w, hd.firstChild); }
  if(gate.classList.contains("yqL6")){ var tg = document.createElement("div"); tg.className = "ld6Hd"; tg.innerHTML = '<span class="ld6Lg">' + LOGO_Q + '</span><span><b>YQI</b><small>INSPECTION PASS</small></span><em>QA<br>PASSED</em>'; card.insertBefore(tg, card.firstChild);
    var ch = document.createElement("div"); ch.className = "ld6Ch"; ch.innerHTML = '<i></i><b>Cutting</b><b>Stitching</b><b>End-line</b><b>Packing</b><b>Release</b>'; hd.appendChild(ch); } }
function yld7Form(lg){ lg.querySelectorAll(".fld").forEach(function(f){ var lb = f.previousElementSibling; if(lb && lb.tagName === "LABEL") f.appendChild(lb); var i = f.querySelector("input"); if(i) i.placeholder = ""; });
  var or = lg.querySelector(".ld4Or"); if(or) or.remove(); var m = lg.querySelector(".ld4More"); if(m && $("yqGg")){ $("yqGg").innerHTML = YLD_ICO.g + "Google"; m.insertBefore($("yqGg"), m.firstChild); }
  if($("yqIn")) $("yqIn").textContent = "Log in"; if($("yqUp")) $("yqUp").textContent = "Create account"; }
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
  if(!gate.classList.contains("yqL4") || gate.classList.contains("yqL7") || gate.classList.contains("yqPh")) return;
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
function yld9Css(){ if($("yld9Css")) return; var st = document.createElement("style"); st.id = "yld9Css"; var q = "#yqiGate.yqL4:not(.yqPh):not(.yqL7)";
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
function yld9(){ if(!gate.classList.contains("yqL4") || gate.classList.contains("yqL7") || gate.classList.contains("yqPh")) return;
  yld9Css(); gate.classList.toggle("yqDk", !!(YQ9MQ && YQ9MQ.matches));
  var e = $("yqE"), pw = $("yqP"); if(e){ e.setAttribute("aria-label", "Email"); e.placeholder = "Enter your email"; } if(pw){ pw.setAttribute("aria-label", "Password"); pw.placeholder = "Enter your password"; } yld9Alt(); requestAnimationFrame(yld9Fit); }
try{ YQ9MQ.addEventListener("change", function(){ if(gate.classList.contains("yqL4") && !gate.classList.contains("yqPh")) gate.classList.toggle("yqDk", YQ9MQ.matches); }); }catch(e){}
var yldShell1 = yldShell; yldShell = function(){ yldShell1(); yld9(); };
var yldGroup1 = yldGroup; yldGroup = function(){ yldGroup1(); try{ yld9(); }catch(e){} };
var showGateLd0 = showGate; showGate = function(html){ var r = showGateLd0.apply(this, arguments); try{ yldShell(); }catch(e){} return r; };
// buttons after the email form: same buttons (same ids, same actions), only grouped
function yldGroup(){ if(gate.classList.contains("yqL4")){ var l4 = gate.querySelector(".lg"); if(l4 && $("yqIn")){ yld4Group(l4); if(gate.classList.contains("yqL7")) yld7Form(l4); } return; } var d = gate.classList.contains("yqL1") ? 1 : gate.classList.contains("yqL3") ? 3 : 0, lg = gate.querySelector(".lg"); if(!d || !lg || !$("yqIn")) return;
  var b = [$("yqGg"), $("yqFlIn"), $("yqQrIn")].filter(Boolean); if(!b.length) return;
  if(d === 1){ if($("yqFlIn")) $("yqFlIn").innerHTML = YLD_ICO.fl + "Floor sign-in"; if($("yqQrIn")) $("yqQrIn").innerHTML = YLD_ICO.qr + "Phone QR log in";
    var m = document.createElement("div"); m.className = "ldMore"; [$("yqFlIn"), $("yqQrIn")].filter(Boolean).forEach(function(x){ m.appendChild(x); }); if(m.firstChild) lg.insertBefore(m, $("yqMsg")); return; }
  var or = document.createElement("div"); or.className = "ldOr"; or.textContent = "or sign in with"; var t = document.createElement("div"); t.className = "ldTiles";
  if($("yqGg")) $("yqGg").innerHTML = YLD_ICO.g + "Google"; if($("yqFlIn")) $("yqFlIn").innerHTML = YLD_ICO.fl + "Floor user"; if($("yqQrIn")) $("yqQrIn").innerHTML = YLD_ICO.qr + "Phone QR"; b.forEach(function(x){ t.appendChild(x); });
  var r = lg.querySelector(".row"); lg.insertBefore(or, r.nextSibling); lg.insertBefore(t, or.nextSibling); }
var loginScreenLd0 = loginScreen; loginScreen = function(){ var r = loginScreenLd0.apply(this, arguments); try{ yldGroup(); }catch(e){} return r; };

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
