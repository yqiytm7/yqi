/* YQI wastage: workbook -> wastage dashboard data. Builder code taken from the YTML Wastage Dashboard (Accounts), unchanged except: CW.all keeps per-design figures. */
const BK2UP={"YTM-1":"YTM 1","YTM-2 A":"YTM 2 A","YTM-2 B":"YTM 2 B","YTM-2 B MN":"YTM 2 MN","YTM-3":"YTM 3","YTM-7 A":"YTM 7 A","YTM-7 AB":"YTM 7 AB TF Comf.","YTM-7 B":"YTM 7 B","YTM-7 C SF":"YTM 7","YTM-7 E":"YTM 7 E","YTM-7 E MN":"YTM 7 E MN","YTM-7 F":"YTM 7 F","YTM-7 F MN":"YTM 7 F MN","YTM-7 G":"YTM 7 G","Water Jet":"YTM 7 Water-Jet","Unit-06":"Unit 6"};
function syncUP(X){try{const U=X&&X.UP,B=X&&X.BK&&X.BK.unit;if(!U||!B||!B.blocks)return;const done=[];
 U.months.forEach((m,mi)=>{const b=B.blocks[String(m).slice(0,3)+"|all"];if(!b)return;const g=b.rows.find(r=>r.k==="grand")||b.rows.find(r=>/^grand total$/i.test(r.name));if(!g)return;
  b.ents.forEach((e,i)=>{const n=BK2UP[e];if(!n||g.p[i]==null)return;const v=Math.round(g.p[i]*100)/100;const ru=U.units.find(x=>x[0]===n);if(ru){ru[2][mi]=v;return}const ro=(U.other||[]).find(x=>x[0]===n);if(ro)ro[1][mi]=v});done.push(m)});
 U.bkSync=done}catch(e){console.warn("syncUP",e)}}
function lockClosed(ND,PREV){const C=(PREV&&PREV.CLOSED)||{},notes=[];ND.CLOSED=C;
 Object.keys(C).forEach(mon=>{const c=C[mon];let ch=0,wbTot=null;
  Object.keys(c.S||{}).forEach(k=>{const s=ND.S&&ND.S[k];if(!s)return;const i=s.cats.indexOf(mon);if(i<0)return;const v=s.vals[i],cv=c.S[k];
   if(cv==null)return;if(v==null||Math.abs(v-cv)>0.0005){ch++;if(k==="tot_total")wbTot=v;s.vals[i]=cv}});
  ["unit","cust"].forEach(t=>{const bk=ND.BK&&ND.BK[t],cb=c.BK&&c.BK[t];if(!bk||!bk.blocks||!cb)return;Object.keys(cb).forEach(key=>{if(bk.blocks[key]&&JSON.stringify(bk.blocks[key])!==JSON.stringify(cb[key])){ch++;bk.blocks[key]=cb[key]}})});
  if(ch)notes.push(mon+" kept at the closed figures (total wastage "+(+c.total).toFixed(2)+"%)"+(wbTot!=null?"; this workbook says "+(+wbTot).toFixed(2)+"% for "+mon+" – check the master sheet with Accounts":"")+" · "+ch+" values protected")});
 return notes}
function buildDashData(get, names, prev){
"use strict";
const MN=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const warn=[], info=[];
const str=v=>v==null?"":String(v).replace(/\s+/g," ").trim();
const num=v=>typeof v==="number"&&isFinite(v)?v:(typeof v==="string"&&v.trim()!==""&&isFinite(+v)?+v:null);
const r2=v=>v==null?null:Math.round(v*100)/100;
const r4=v=>v==null?null:Math.round(v*10000)/10000;
const serialDate=v=>new Date(Math.round((v-25569)*864e5));
const pad=n=>String(n).padStart(2,"0");
// month header label -> "Mon-YY"
function mlab(v){
  if(typeof v==="number"&&v>20000&&v<80000){const d=serialDate(v);return MN[d.getUTCMonth()]+"-"+pad(d.getUTCFullYear()%100)}
  const s=str(v);const m=s.match(/^([A-Za-z]{3,9})\s*['’\-\s]?\s*(\d{2}|\d{4})$/);if(!m)return null;
  const i=MN.findIndex(x=>x.toLowerCase()===m[1].slice(0,3).toLowerCase());if(i<0)return null;return MN[i]+"-"+m[2].slice(-2)}
const mIdx=l=>{const a=l.split("-");return (+a[1])*12+MN.indexOf(a[0])};
const findSheet=(re,test)=>names.find(n=>re.test(n)&&(!test||test(get(n))));
const out={};

/* ---------------- 1. Master monthly series ("Nov 2026" type sheet) ---------------- */
const master=names.filter(n=>/^[A-Za-z]{3,9}\s+\d{4}$/.test(n.trim())).find(n=>{const g=get(n);return g&&g.some(r=>r&&str(r[0])==="Total Wastage without CMT")});
if(!master)throw new Error('Monthly master sheet (e.g. "Nov 2026" with row "Total Wastage without CMT") not found.');
const gm=get(master);
function seriesFrom(g,label,opt={}){ // returns {cols:{mon:val},fy:[last,cur]}
  let ri=-1,ci=-1;
  for(let i=0;i<g.length&&ri<0;i++){const r=g[i]||[];for(let j=0;j<Math.min(r.length,opt.maxCol||14);j++){if(str(r[j])===label&&(opt.ci==null||opt.ci===j)){ri=i;ci=j;break}}}
  if(ri<0)return null;
  let hi=-1;for(let i=ri-1;i>=0;i--){const r=g[i]||[];if(r.filter(x=>mlab(x)).length>=6){hi=i;break}}
  if(hi<0)return null;
  const h=g[hi],r=g[ri],vals={};
  for(let j=ci+1;j<h.length;j++){const m=mlab(h[j]);if(m){const v=num(r[j]);vals[m]=v==null?null:v}}
  return{vals,row:r,ri,ci};
}
const SDEF=[["ex_total","Total wastage (Excl. CMT)","Headline"],["ex_rej","Total rejection (Excl. CMT)","Headline"],["ex_left","Total leftover (Excl. CMT)","Headline"],["tot_total","Total wastage (Incl. CMT)","Headline"],["tot_rej","Total rejection (Incl. CMT)","Headline"],["tot_left","Total leftover (Incl. CMT)","Headline"],["proc_cut","Processing rejection (cutting)","Processing & grade"],["a2","A2-grade rejection","Processing & grade"],["b","B-grade rejection","Processing & grade"],["wv_cut","Weaving at cutting","Weaving"],["wv_b","Weaving B","Weaving"],["wv_a2","Weaving A2","Weaving"],["stitch","Stitching rejection (total)","Stitching"],["art_sew","Article rejection due to sewing","Other rejection"],["joint","Joint & length short","Other rejection"],["hidden","Hidden meters","Other rejection"],["cutwaste","Cutting waste","Other rejection"],["left_tot","Total leftover (trend)","Leftover"],["left_cut","Leftover at cutting","Leftover"],["left_art","Leftover at article","Leftover"],["left_mkt","Article marketing leftover","Leftover"],["fwh","Fabric warehouse leftover","Fabric warehouse"],["fw_proc","Fabric wastage - processing","Fabric warehouse"],["fw_mkt","Fabric wastage - marketing","Fabric warehouse"],["fw_stp","Fabric wastage - stitching/planning","Fabric warehouse"],["wj","Water Jet","Water Jet & CMT"],["cmt","CMT","Water Jet & CMT"],["rp","Overall processing RP (unit as plotted)","Processing & grade"]];
const ROWL={ex_total:"Total Wastage without CMT",ex_left:"Total Left Over",tot_total:"Total Wastage",tot_left:"Total Left Over",left_tot:"Total Left Over",proc_cut:"Total Processing",a2:"A2 Grade",b:"B Grade",wv_cut:"Weaving",wv_b:"Weaving B",wv_a2:"Weaving A2",art_sew:"Article Wastage due to Sewing/Article rejection",joint:"Total Joint & Length Short",hidden:"Hidden Meters",cutwaste:"Cutting Waste",left_cut:"Fabric Leftover at cutting",left_art:"Article Lefover",left_mkt:"Article Marketing Account",fwh:"Total FWH Wastage",fw_proc:"Fabric Wastage due to Processing",fw_mkt:"Fabric Wastage due to MKT",fw_stp:"Fabric Wastage due to Stitching(planning)",cmt:"CMT"};
// FY average columns
let fyCols=[];for(let i=0;i<6&&i<gm.length;i++){(gm[i]||[]).forEach((x,j)=>{if(/^FY\s*\d{2}\s*-\s*\d{2}$/i.test(str(x)))fyCols.push(j)})}
const fyOf=row=>fyCols.length>=2?[num(row[fyCols[0]]),num(row[fyCols[1]])]:[null,null];
const fyNames=fyCols.length>=2?[str(gm[0]?.[fyCols[0]]||gm[1]?.[fyCols[0]]||"FY24-25"),str(gm[0]?.[fyCols[1]]||gm[1]?.[fyCols[1]]||"FY25-26")]:["FY24-25","FY25-26"];
const base=seriesFrom(gm,"Total Wastage");if(!base)throw new Error('Row "Total Wastage" not found in '+master);
const allM=Object.keys(base.vals).filter(m=>base.vals[m]!=null).sort((a,b)=>mIdx(a)-mIdx(b));
const lastM=allM[allM.length-1];
const WIN=allM.slice(-15);
const S={};const raw={};
Object.keys(ROWL).forEach(k=>{const s=seriesFrom(gm,ROWL[k]);if(!s){warn.push('Row "'+ROWL[k]+'" missing in '+master);return}raw[k]=s});
const tr=seriesFrom(gm,"Total Rejection"),sr=seriesFrom(gm,"Sample Room");
if(!tr)warn.push('Row "Total Rejection" missing');if(!sr)warn.push('Row "Sample Room" missing');
const pct=v=>v==null?null:v*100;
SDEF.forEach(([k,label,group])=>{
  let vals,fy=[null,null];
  if(raw[k]){vals=WIN.map(m=>pct(raw[k].vals[m]));fy=fyOf(raw[k].row)}
  else if(k==="ex_rej"||k==="tot_rej"){
    if(!tr)return;const add=(m,s)=>s&&s.vals[m]!=null?s.vals[m]:0;
    vals=WIN.map(m=>tr.vals[m]==null?null:pct(tr.vals[m]+add(m,sr)+(k==="tot_rej"?add(m,raw.cmt):0)));
    const f1=fyOf(tr.row),f2=sr?fyOf(sr.row):[0,0],f3=k==="tot_rej"&&raw.cmt?fyOf(raw.cmt.row):[0,0];
    fy=[0,1].map(i=>f1[i]==null?null:f1[i]+(f2[i]||0)+(f3[i]||0));
  } else return;
  S[k]={label,group,cats:WIN.slice(),vals,avgLast:pct(fy[0]),avgCur:pct(fy[1]),dir:"lower"};
});
// Sheet6: stitching total rejection + water jet
const s6=findSheet(/^sheet\s*6$/i)||names.find(n=>{const g=get(n);return g&&n!==master&&g.some(r=>r&&str(r[1])==="Total rejection")});
function s6series(k,label,group){
  if(!s6)return;const g=get(s6);const s=seriesFrom(g,label);if(!s){warn.push('Row "'+label+'" missing in '+s6);return}
  let aL=null,aC=null;for(let i=s.ri+1;i<g.length;i++){const r=g[i]||[];if(aL==null&&str(r[1])===label&&num(r[2])!=null)aL=num(r[2]);if(aC==null)for(let j=3;j<r.length;j++)if(str(r[j])===label&&num(r[j+1])!=null){aC=num(r[j+1]);break}if(aL!=null&&aC!=null)break}
  S[k]={label:SDEF.find(x=>x[0]===k)[1],group,cats:WIN.slice(),vals:WIN.map(m=>pct(s.vals[m])),avgLast:pct(aL),avgCur:pct(aC),dir:"lower"};
}
s6series("stitch","Total rejection","Stitching");
s6series("wj","Water Jet","Water Jet & CMT");
// Sheet1: overall processing RP
const s1=findSheet(/^sheet\s*1$/i);
if(s1){const s=seriesFrom(get(s1),"Overall Processing RP");if(s){const cats=Object.keys(s.vals).sort((a,b)=>mIdx(a)-mIdx(b)).filter(m=>mIdx(m)<=mIdx(lastM));S.rp={label:"Overall processing RP (unit as plotted)",group:"Processing & grade",cats,vals:cats.map(m=>s.vals[m]),avgLast:null,avgCur:null,dir:"lower"}}}
// keep the original key order
const SO={};SDEF.forEach(([k])=>{if(S[k])SO[k]=S[k]});
["ex_total","ex_rej","ex_left","tot_total","tot_rej","tot_left","stitch","fwh","cmt"].forEach(k=>{if(!SO[k])throw new Error("Series "+k+" could not be built from the workbook.")});
out.S=SO;out.FYN=fyNames;out.MASTER=master;

/* ---------------- 2. Autocom Report (MTD) ---------------- */
const acName=findSheet(/autocom\s*report/i);
if(acName){const g=get(acName);const ac=[];let seg="",after=false,title="";
  for(let i=0;i<Math.min(4,g.length);i++){const t=str((g[i]||[])[0]);if(/MTD/i.test(t))title=t}
  for(let i=0;i<g.length;i++){const r=g[i]||[];const c0=str(r[0]),c1=str(r[1]);if(c0&&!/^SUB-?Total$/i.test(c0)&&!/summary|MTD/i.test(c0))seg=c0;
    const e=c1||c0;if(!e||num(r[2])==null)continue;const n=v=>num(v)||0;
    let k="unit";if(/^SUB-?Total$/i.test(e))k="sub";else if(/^(GRAND )?TOTAL$/i.test(e)){k="total";if(/^Total$/i.test(e))after=true}else if(after)k="other";
    ac.push({e,seg:(k==="unit"||k==="sub")?seg:"",k,cut:Math.round(n(r[2])),cw:Math.round(n(r[3])),cwp:r2(n(r[4])),fw:Math.round(n(r[8])),fwp:r2(n(r[9])),sw:Math.round(n(r[10])),swp:r2(n(r[11])),pw:Math.round(n(r[12])),pwp:r2(n(r[13])),tm:Math.round(n(r[14])),tp:r2(n(r[15]))})}
  if(!ac.length)warn.push("Autocom Report: no rows read");out.AC=ac;out.ACT=title}
else warn.push('Sheet "Autocom Report" not found');

/* ---------------- 3. Stitching wastage trend (unit month-wise) ---------------- */
const upName=findSheet(/stitching\s*wastage/i)||findSheet(/autocom\s*month/i);
if(upName){const g=get(upName);let hi=g.findIndex(r=>r&&r.filter(x=>/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.test(str(x))).length>=3);
  if(hi<0)throw new Error(upName+": month header not found");
  const h=g[hi],mcols=[];h.forEach((x,j)=>{if(/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.test(str(x)))mcols.push(j)});
  const months=mcols.map(j=>{const s=str(h[j]).slice(0,3).toLowerCase();return MN.find(m=>m.toLowerCase()===s)});
  const OTH={"STITCHING":"Stitching","YTM 7 WATER-JET":"YTM 7 Water-Jet","UNIT 6":"Unit 6","PROCESSING":"Processing","EWH":"EWH","FWH":"FWH","SMP":"SMP","WEAVING":"Weaving","MARKETING":"Marketing"};
  const UP={months,cat:{},units:[],other:[],th:{},total:null,grand:null};let seg="",after=false;
  const vals=r=>mcols.map(j=>{const v=num(r[j]);return v==null?null:r2(v)});
  for(let i=hi+1;i<g.length;i++){const r=g[i]||[];const c0=str(r[0]),c1=str(r[1]);
    if(c0&&!/^SUB-?Total$/i.test(c0)&&!/leftover/i.test(c0)&&!after)seg=c0;
    const thTxt=r.slice(mcols[mcols.length-1]+1).map(str).find(x=>/\d\s*to\s*\d/i.test(x));
    if(thTxt&&seg){const m=thTxt.match(/([\d.]+)\s*to\s*([\d.]+)/i);UP.th[seg]=[+m[1],+m[2]]}
    if(/^SUB-?Total$/i.test(c0)||/^SUB-?Total$/i.test(c1)){UP.cat[seg]=vals(r);continue}
    if(/^Total$/i.test(c1)){UP.total=vals(r);after=true;continue}
    if(/^GRAND TOTAL$/i.test(c1)){UP.grand=vals(r);continue}
    if(/leftover in stitching/i.test(c0||c1)){UP.other.push(["Leftover in stitching",vals(r)]);continue}
    if(!c1||!r.some((x,j)=>mcols.includes(j)&&num(x)!=null))continue;
    if(after)UP.other.push([OTH[c1.toUpperCase()]||c1,vals(r)]);else UP.units.push([c1,seg,vals(r)]);
  }
  out.UP=UP;out.UPN=upName}
else warn.push('Sheet "STITCHING WASTAGE" not found');

/* ---------------- 4. Excel detail (ALL CUSTOMERS) ---------------- */
const detName=names.filter(n=>{const g=get(n);return g&&g[0]&&g[0].some(x=>str(x)==="WASTAGE_NATURE")}).sort((a,b)=>get(b).length-get(a).length)[0];
if(!detName&&!(prev&&prev.CUBE))throw new Error('Detail sheet (with WASTAGE_NATURE column) not found and no earlier data to carry over.');
if(detName){
const dg=get(detName),dh=dg[0].map(str),col=n=>{const i=dh.findIndex(x=>x.toLowerCase()===n.toLowerCase());if(i<0)throw new Error(detName+': column "'+n+'" missing');return i};
const cC=col("Customer Name"),cM=col("POST_DT1"),cN=col("WASTAGE_NATURE"),cT=col("Total"),cU=col("UNIT"),cB=col("Building"),cD=col("Wastage Defects"),cDt=col("Date"),cFD=col("FABRIC DESIGN");
const DEFN={"left over physical available article":"Article leftover (available)","left over physical not available article":"Article leftover (not available)","left over physical not available (article)":"Article leftover (not available)","leftover (physical not available) article":"Article leftover (not available)","article rework":"Article rework","cutting operationl":"Cutting operational","cutting operational":"Cutting operational","damage fabric stitching":"Damage fabric (stitching)","fabric wastage":"Fabric wastage","fabric waste":"Fabric wastage","faults not filter during cutting":"Faults not filtered during cutting","fault not filter during cutting":"Faults not filtered during cutting","hidden meters":"Hidden meters","joint":"Joint","leftover ( physical available )":"Leftover (physical available)","left over physical available":"Leftover (physical available)","leftover (physical not available)":"Leftover (physical not available)","length short":"Length short","marketing":"Marketing","pack wastage":"Pack wastage","pack waste":"Pack wastage","pack article wastage":"Pack wastage","processing":"Processing","processing not acknowledge":"Processing not acknowledged","processing fault not verify":"Processing not acknowledged","reconciliation error":"Reconciliation error","weaving line":"Weaving","width short":"Width short","cut size variance":"Cut size variance"};
const normDef=d=>DEFN[d.toLowerCase()]||d;
const monStat={};let rowsRead=0,neg=0;
const recs=[];
for(let i=1;i<dg.length;i++){const r=dg[i];if(!r)continue;const mn=str(r[cM]);if(!mn)continue;const t=num(r[cT]);if(t==null)continue;
  const nat0=str(r[cN]).toUpperCase(),nat=nat0==="REJECTED"?1:nat0==="LEFTOVER"?2:/CUTTING/.test(nat0)?0:-1;if(nat<0)continue;
  const ms=MN.find(m=>m.toLowerCase()===mn.slice(0,3).toLowerCase());if(!ms)continue;
  const dt=num(r[cDt]);const st=monStat[ms]||(monStat[ms]={min:Infinity,max:-Infinity,yr:{}});
  if(dt!=null&&dt>20000){if(nat>0||true){st.min=Math.min(st.min,dt);st.max=Math.max(st.max,dt)}const y=serialDate(dt).getUTCFullYear();st.yr[y]=(st.yr[y]||0)+1}
  const unit=str(r[cU]),bld=str(r[cB]),segU=unit.toLowerCase(),seg=segU==="unfilled"?"Unfilled":segU==="quilted"?"Quilted":segU==="multi needle"?"Multi Needle":"Other";
  if(t<0)neg++;rowsRead++;
  recs.push([ms,str(r[cC]),seg,/^unit\s*6$/i.test(unit)||/^unit\s*6$/i.test(bld),bld,nat,nat?str(r[cD]):"",t,nat?str(r[cFD]):str(r[cFD])]);
}
// month order by date (fiscal) – fall back to calendar from July
const MS=Object.keys(monStat).sort((a,b)=>{const x=monStat[a],y=monStat[b];if(isFinite(x.min)&&isFinite(y.min))return x.min-y.min;return((MN.indexOf(a)+6)%12)-((MN.indexOf(b)+6)%12)});
const yrOf=m=>{const y=monStat[m].yr;const k=Object.keys(y).sort((a,b)=>y[b]-y[a])[0];return k?String(k).slice(-2):lastM.slice(-2)};
const MLAB=MS.map(m=>m+"-"+yrOf(m));
const mi=Object.fromEntries(MS.map((m,i)=>[m,i])),NM=MS.length,L=NM-1,Q=Math.max(0,NM-2);
out.MS=MS;
// CUBE
const bset={},cset={},dset={};
recs.forEach(x=>{bset[x[4]]=1;if(x[5]===0)cset[x[1]]=(cset[x[1]]||0)+x[7];else{cset[x[1]]=cset[x[1]]||0;dset[normDef(x[6])]=1}});
const units=Object.keys(bset).sort((a,b)=>a.localeCompare(b)),custs=Object.keys(cset).sort((a,b)=>cset[b]-cset[a]||a.localeCompare(b)),defs=Object.keys(dset).sort((a,b)=>a.localeCompare(b));
const ui=Object.fromEntries(units.map((u,i)=>[u,i])),ci=Object.fromEntries(custs.map((u,i)=>[u,i])),di=Object.fromEntries(defs.map((u,i)=>[u,i]));
const cube={};recs.forEach(x=>{const k=mi[x[0]]+","+ui[x[4]]+","+ci[x[1]]+","+(x[5]?di[normDef(x[6])]:-1)+","+x[5];cube[k]=(cube[k]||0)+x[7]});
const crow=Object.keys(cube).map(k=>{const a=k.split(",").map(Number);a.push(Math.round(cube[k]*100)/100);return a}).filter(a=>a[5]!==0);
out.CUBE={months:MLAB,units,custs,defs,rows:crow};
// AL (all / ex Unit 6)
const AL={all:{},ex6:{}};
recs.forEach(x=>{["all","ex6"].forEach(b=>{if(b==="ex6"&&x[3])return;const c=AL[b][x[1]]||(AL[b][x[1]]={}),m=c[x[0]]||(c[x[0]]={}),s=m[x[2]]||(m[x[2]]=[0,0,0]);s[x[5]]+=x[7]})});
// C – 13 key customers
const KEY=[["Carrefour",/^CARREFOUR/i],["Ikea",/^IKEA/i],["JC Penny",/^JC PENNEY/i],["STC",/^STANDARD TEXTILE/i],["Rusta",/^RUSTA/i],["BedShe",/^BEDSHE/i],["GLI",/^GLI \(ASHLEY/i],["Revman",/^REVMAN/i],["Auchan",/^AUCHAN/i],["JLA Home",/^JLA HOME/i],["Future Home",/^FUTURE HOME/i],["Home Retail",/^HOME RETAIL/i],["Royale Amazon",/^ROYALE LINENS AMAZON/i]];
const C={};
KEY.forEach(([sn,re])=>{C[sn]={};["all","ex6"].forEach(b=>{const cut=Array(NM).fill(0),rj=Array(NM).fill(0),lf=Array(NM).fill(0);let hit=false;
  Object.keys(AL[b]).filter(n=>re.test(n)).forEach(n=>{hit=true;Object.entries(AL[b][n]).forEach(([m,sg])=>{const i=mi[m];Object.values(sg).forEach(a=>{cut[i]+=a[0];rj[i]+=a[1];lf[i]+=a[2]})})});
  if(!hit)return;const rej=cut.map((c,i)=>c?r2(rj[i]/c*100):null),left=cut.map((c,i)=>c?r2(lf[i]/c*100):null);
  const df=(x,y)=>x!=null&&y!=null?r2(x-y):null,sr0=rej[Q],orj=rej[L],sl=left[Q],ol=left[L],dr=df(orj,sr0),dl=df(ol,sl),ob=[];
  if(dr!=null&&Math.abs(dr)>=0.05)ob.push("Rejection "+(dr>0?"up + ":"down − ")+Math.abs(dr).toFixed(2)+" pp");if(dl!=null&&Math.abs(dl)>=0.05)ob.push("Leftover "+(dl>0?"up + ":"down − ")+Math.abs(dl).toFixed(2)+" pp");
  C[sn][b]={rej,left,cut:cut.map(Math.round),cmp:{sr:sr0,orj,dr,sl,ol,dl,obs:ob.join("; ")||"Stable"}}})});
out.C=C;
Object.values(AL).forEach(b=>Object.values(b).forEach(c=>Object.values(c).forEach(m=>Object.keys(m).forEach(s=>{m[s]=m[s].map(v=>Math.round(v))}))));
out.AL=AL;
// R – segment rankings latest vs previous month
const R={};const SEGS=[["unf","Unfilled"],["qlt","Quilted"],["mn","Multi Needle"]];
SEGS.forEach(([sk,sn])=>{const cu={},de={};recs.forEach(x=>{if(x[2]!==sn||(x[0]!==MS[L]&&x[0]!==MS[Q]))return;const j=x[0]===MS[L]?0:1;
  const a=cu[x[1]]||(cu[x[1]]=[0,0,0,0]);if(x[5]===0)a[j*2]+=x[7];else a[j*2+1]+=x[7];
  const dk=x[1]+" | "+x[8];const b=de[dk]||(de[dk]=[0,0,0,0]);if(x[5]===0)b[j*2]+=x[7];else b[j*2+1]+=x[7]});
  const mk=(o,min,cap)=>Object.entries(o).filter(([,a])=>a[0]>=min).map(([l,a])=>({l,v:r2(a[1]/a[0]*100),p:a[2]>0?r2(a[3]/a[2]*100):null,c:Math.round(a[0]),w:Math.round(a[1])})).sort((x,y)=>y.w-x.w).slice(0,cap);
  R["cust_"+sk]=mk(cu,1000,100);R["des_"+sk]=mk(de,3000,60)});
out.R=R;
// DET, SEG, DEF, TOT (latest month)
const det={};recs.forEach(x=>{if(x[0]!==MS[L])return;const d=det[x[1]]||(det[x[1]]={c:x[1],cut:0,rej:0,left:0,dm:{}});if(x[5]===0)d.cut+=x[7];else{if(x[5]===1)d.rej+=x[7];else d.left+=x[7];const k=x[6]+"|"+(x[5]===1?"R":"L");d.dm[k]=(d.dm[k]||0)+x[7]}});
out.DET=Object.values(det).filter(d=>d.rej+d.left>0).map(d=>({c:d.c,cut:Math.round(d.cut),rej:Math.round(d.rej),left:Math.round(d.left),defs:Object.entries(d.dm).map(([k,v])=>{const a=k.split("|");return[a[0],a[1],Math.round(v)]}).filter(a=>a[2]!==0).sort((a,b)=>a[0].localeCompare(b[0]))})).sort((a,b)=>b.rej-a.rej);
const SEG={};recs.forEach(x=>{if(x[0]!==MS[L]||!x[5])return;const s=SEG[x[2]]||(SEG[x[2]]={rej:0,left:0});s[x[5]===1?"rej":"left"]+=x[7]});Object.values(SEG).forEach(s=>{s.rej=r2(s.rej);s.left=r2(s.left)});out.SEG=SEG;
const DEF={};["All","Unfilled","Quilted","Multi Needle","Other"].forEach(s=>{DEF[s]={};[MS[Q],MS[L]].forEach(m=>{DEF[s][m]={cut:0,d:{}}})});
recs.forEach(x=>{if(x[0]!==MS[L]&&x[0]!==MS[Q])return;[DEF.All,DEF[x[2]]].forEach(o=>{const z=o[x[0]];if(x[5]===0)z.cut+=x[7];else{const k=x[6]+"|"+(x[5]===1?"Rejected":"Leftover");z.d[k]=(z.d[k]||0)+x[7]}})});
Object.values(DEF).forEach(o=>Object.values(o).forEach(z=>{z.cut=Math.round(z.cut);Object.keys(z.d).forEach(k=>{z.d[k]=Math.round(z.d[k]);if(!z.d[k])delete z.d[k]})}));out.DEF=DEF;
const iso=v=>{const d=serialDate(v);return d.getUTCFullYear()+"-"+pad(d.getUTCMonth()+1)+"-"+pad(d.getUTCDate())};
const tc={cut:0,rej:0,left:0};recs.forEach(x=>{if(x[0]!==MS[L])return;tc[["cut","rej","left"][x[5]]]+=x[7]});
const gt=(out.AC||[]).find(a=>/^GRAND TOTAL$/i.test(a.e));
out.TOT={cut:r2(tc.cut),rej:r2(tc.rej),left:r2(tc.left),dmin:isFinite(monStat[MS[L]].min)?iso(monStat[MS[L]].min):null,dmax:isFinite(monStat[MS[L]].max)?iso(monStat[MS[L]].max):null,raw_cut:gt?gt.cut:null,dfrom:isFinite(monStat[MS[0]].min)?iso(monStat[MS[0]].min):null};
out.DETN=detName;out.DROWS=rowsRead;out.NEG=neg;
} else {["MS","CUBE","AL","C","R","DET","SEG","DEF","TOT","DETN","DROWS","NEG"].forEach(k=>{if(prev[k]!==undefined)out[k]=prev[k]});if(out.TOT)out.TOT=Object.assign({},out.TOT,{dmin:null,dmax:null});out.NODATE=1;info.push("No transaction-level detail sheet (with WASTAGE_NATURE) in this workbook – the defect cube, unit/customer drill-downs and the key-customer risk register keep the data already in the dashboard ("+(prev.DETN||"earlier upload")+").")}

/* ---------------- 4b. Customer wastage summary sheets ("13 CUSTOMER" / "ALL CUSTOMER") ----------------
   Month blocks: a date row, a header row (Customer Name | IOC_DESIGN | UNIT | CONTRACT_ID | Cutting meters | Fabric Wastage | Cutting Wastage | Stitching Wastage | Packed Wastage | %…),
   then one row per customer/design/unit. Stored per customer, month and segment as [cutting m, fabric m, cutting wastage m, stitching m, packed m]. */
function parseCW(sheet){const g=get(sheet);if(!g)return null;const months=[],data={all:{},ex6:{}},des={};let mon=null,yr=null,ix=null,n=0;
  const segOf=u=>{const x=u.toLowerCase();return x==="unfilled"?"Unfilled":x==="quilted"?"Quilted":x==="multi needle"?"Multi Needle":(u||"Other")};
  for(const r of g){if(!r)continue;const c0=r[0],rest=r.slice(1,6).every(x=>x==null||str(x)==="");
    if(rest&&typeof c0==="number"&&c0>20000&&c0<80000){const d=serialDate(c0);mon=MN[d.getUTCMonth()];yr=String(d.getUTCFullYear()).slice(-2);if(!months.includes(mon))months.push(mon);ix=null;continue}
    if(rest&&mlab(c0)){const m=mlab(c0).split("-");mon=m[0];yr=m[1];if(!months.includes(mon))months.push(mon);ix=null;continue}
    if(str(c0).toLowerCase()==="customer name"){const h=r.map(x=>str(x).toLowerCase()),f=re=>h.findIndex(x=>re.test(x));ix={u:f(/^unit$/),d:f(/ioc_design|design/),v:[f(/^cutting meters?$/),f(/^fabric wastages?$/),f(/^cutting wastages?$/),f(/^sti?t?c?hing wastages?$/),f(/^pack(ed|ing)? wastages?$/)]};if(ix.v.some(k=>k<0))ix=null;continue}
    if(!mon||!ix||!str(c0))continue;const v=ix.v.map(k=>num(r[k])||0);if(v.every(x=>!x))continue;
    const cn=str(c0),unit=str(r[ix.u]),seg=segOf(unit),u6=/^unit[\s-]*0?6$/i.test(unit);n++;
    ["all","ex6"].forEach(b=>{if(b==="ex6"&&u6)return;const c=data[b][cn]||(data[b][cn]={}),m=c[mon]||(c[mon]={}),s=m[seg]||(m[seg]=[0,0,0,0,0]);v.forEach((x,i)=>s[i]+=x)});
    if(!u6){const k=mon+"|"+seg+"|"+cn+" | "+str(r[ix.d]),o=des[k]||(des[k]=[0,0,0,0,0]);v.forEach((x,i)=>o[i]+=x)}}
  if(!n)return null;months.sort((a,b)=>((MN.indexOf(a)+6)%12)-((MN.indexOf(b)+6)%12));
  Object.values(data).forEach(b=>Object.values(b).forEach(c=>Object.values(c).forEach(m=>Object.keys(m).forEach(s=>{m[s]=m[s].map(x=>Math.round(x*100)/100)}))));
  return{sheet,months,yr,rows:n,data,des}}
const cwOK=n=>{const g=get(n);return g&&g.slice(0,6).some(r=>r&&str(r[0]).toLowerCase()==="customer name"&&r.some(x=>/cutting meters/i.test(str(x))))};
const cwA=names.find(n=>/^\s*all\s*customers?\s*$/i.test(n)&&cwOK(n)),cw13=names.find(n=>/^\s*13\s*customers?\s*$/i.test(n)&&cwOK(n));
const A_=cwA?parseCW(cwA):null,K_=cw13?parseCW(cw13):null;
if(A_||K_){const strip=x=>x&&{sheet:x.sheet,months:x.months,yr:x.yr,rows:x.rows,data:x.data};out.CW={all:strip(A_),k13:strip(K_)};if(A_&&A_.des)out.CW.all.des=A_.des;
  // segment rankings (customer and customer | design) on Grand Total %, latest month vs the one before, from the ALL CUSTOMER summary
  const src=A_||K_,ms=src.months,Lm=ms[ms.length-1],Qm=ms[ms.length-2],gt=a=>{const den=a[0]+a[2]+a[1];return den?(a[1]+a[2]+a[3]+a[4])/den*100:null};
  const R={};[["unf","Unfilled"],["qlt","Quilted"],["mn","Multi Needle"]].forEach(([sk,sn])=>{const cu={},de={};Object.entries(src.des).forEach(([k,v])=>{const p=k.split("|"),m=p[0];if(p[1]!==sn||(m!==Lm&&m!==Qm))return;const j=m===Lm?0:1,dk=p.slice(2).join("|"),cn=dk.split(" | ")[0];[[cu,cn],[de,dk]].forEach(([o,key])=>{const z=o[key]||(o[key]=[[0,0,0,0,0],[0,0,0,0,0]]);v.forEach((x,i)=>z[j][i]+=x)})});
    const mk=(o,min,cap)=>Object.entries(o).filter(([,z])=>z[0][0]>=min).map(([l,z])=>({l,v:Math.round(gt(z[0])*100)/100,p:z[1][0]+z[1][2]+z[1][1]>0?Math.round(gt(z[1])*100)/100:null,c:Math.round(z[0][0]),w:Math.round(z[0][1]+z[0][2]+z[0][3]+z[0][4])})).sort((x,y)=>y.w-x.w).slice(0,cap);
    R["cust_"+sk]=mk(cu,1000,100);R["des_"+sk]=mk(de,3000,60)});out.R=R;out.RSRC=src.sheet}
if(!cwA)warn.push('Sheet "ALL CUSTOMER" (customer summary with Cutting meters / Fabric / Cutting / Stitching / Packed wastage) not found');
if(!cw13)warn.push('Sheet "13 CUSTOMER" (customer summary) not found');

/* ---------------- 5. Breakup sheets (unit-wise / customer-wise) ---------------- */
function parseBreakup(sheet,kind){
  const g=get(sheet);if(!g)return null;const blocks={},months=[];
  const titleRows=[];g.forEach((r,i)=>{const t=(r||[]).map(str).find(x=>/BREAKUP/i.test(x));if(t)titleRows.push([i,t])});
  titleRows.forEach(([ti,t],bi)=>{
    const end=bi+1<titleRows.length?titleRows[bi+1][0]:g.length;
    const mm=t.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/ig);const mon=mm?MN.find(m=>m.toLowerCase()===mm[mm.length-1].slice(0,3).toLowerCase()):"?";
    const basis=/without\s*unit[\s-]*0?6/i.test(t)?"ex6":"all";
    const h1=g[ti+1]||[],h2=g[ti+2]||[];
    let cutRow=-1;for(let i=ti+1;i<end;i++){if(/^cutting meters$/i.test(str((g[i]||[])[1])))
{cutRow=i;break}}if(cutRow<0)return;
    const cr=g[cutRow],mcols=[];for(let j=2;j<cr.length;j++)if(num(cr[j])!=null)mcols.push(j);
    const ents=mcols.map(j=>{let grp="";for(let k=j;k>=2;k--){if(str(h1[k])){grp=str(h1[k]);break}}const sub=kind==="unit"?str(h2[j]):"";if(!sub||/^MTD$/i.test(sub))return grp;if(/water|unit/i.test(sub))return sub;return grp+" "+sub});
    const rows=[];let sec=str(h1[0])&&!/date/i.test(str(h1[0]))?str(h1[0]):"Cutting Wastage";
    for(let i=cutRow+1;i<end;i++){const r=g[i]||[];const c0=str(r[0]),c1=str(r[1]);if(/^meters$/i.test(str(r[2]))||/^meters$/i.test(str(r[3]))||/^total wastage$/i.test(c1))continue;
      if(c0&&!/^(total|grand total)$/i.test(c0))sec=c0;
      const name=c1||c0;if(!name)continue;const m=mcols.map(j=>num(r[j])),p=mcols.map(j=>{const v=num(r[j+1]);return v==null?null:v*100});
      if(m.every(v=>v==null))continue;
      const kindR=/^grand total$/i.test(name)?"grand":/^total$/i.test(name)?"total":/^total/i.test(name)?"sub":"item";
      if(kindR==="total")sec="Other";
      rows.push({sec:kindR==="grand"?"Other":sec,name:/^total$/i.test(name)?"Total (cutting + article)":name,k:kindR,m:m.map(v=>v==null?null:Math.round(v*100)/100),p:p.map(v=>v==null?null:Math.round(v*10000)/10000)});
    }
    const cut=mcols.map(j=>num(cr[j]));
    const ib=(r,i)=>r.m[i]!=null&&r.p[i]!=null&&r.m[i]>0&&r.p[i]>0?Math.round(r.m[i]/(r.p[i]/100)*100)/100:null;
    const gr=rows.find(r=>r.k==="grand");
    const den=mcols.map((j,i)=>{const g0=gr?ib(gr,i):null;if(g0)return g0;const q=rows.map(r=>ib(r,i)).filter(v=>v).sort((a,b)=>a-b);return q.length?q[Math.floor(q.length/2)]:cut[i]});
    rows.forEach(r=>{r.b=mcols.map((j,i)=>ib(r,i))});
    const key=mon+"|"+basis;blocks[key]={mon,basis,title:t,ents,cut,den,rows};if(!months.includes(mon))months.push(mon);
  });
  months.sort((a,b)=>((MN.indexOf(a)+6)%12)-((MN.indexOf(b)+6)%12));
  return{sheet,months,blocks};
}
const bu=findSheet(/unit\s*wise\s*break/i),bc=findSheet(/customer\s*wise\s*break/i);
out.BK={unit:bu?parseBreakup(bu,"unit"):null,cust:bc?parseBreakup(bc,"cust"):null};
if(!bu)warn.push("Unit-wise breakup sheet not found");if(!bc)warn.push("Customer-wise breakup sheet not found");
// deck-style unit matrix (latest breakup month level and change vs previous)
const UNAME={"YTML":"YTML","YTM-1":"YTM 1","YTM-2 A":"YTM 2A","YTM-2 B":"YTM 2B","YTM-2 B MN":"BMN","YTM-3":"YTM 3","YTM-7 A":"YTM 7A","YTM-7 AB":"YTM 7 AB","YTM-7 B":"YTM 7 B","YTM-7 C SF":"C SF","YTM-7 E":"E","YTM-7 E MN":"EMN","YTM-7 F":"F","YTM-7 F MN":"FMN","YTM-7 G":"G","Water Jet":"Water Jet","Unit-06":"Unit 06"};
if(out.BK.unit&&out.BK.unit.months.length){const U=out.BK.unit,lm=U.months[U.months.length-1],pm=U.months[U.months.length-2],bl=U.blocks[lm+"|all"],bp=pm?U.blocks[pm+"|all"]:null;
  if(bl){out.units=bl.ents.map(e=>UNAME[e]||e);const ti=bl.rows.findIndex(r=>r.k==="total");const rs=bl.rows.slice(0,ti+1).filter(r=>r.k!=="grand");
    const secN=s=>/article/i.test(s)?"ARTICLE WASTAGE":"CUTTING WASTAGE";
    out.mo=rs.map(r=>({sec:r.k==="total"?"ARTICLE WASTAGE":secN(r.sec),name:r.name,v:r.p.map(v=>v==null?null:r2(v))}));
    out.mc=rs.map(r=>{const o=bp&&bp.rows.find(x=>x.name===r.name&&x.sec===r.sec);return{sec:r.k==="total"?"ARTICLE WASTAGE":secN(r.sec),name:r.name,v:r.p.map((v,i)=>{const pv=o?o.p[bp.ents.indexOf(bl.ents[i])]:null;return v==null||pv==null?null:r2(v-pv)})}});
    out.BKM=[pm,lm]}}

/* ---------------- 5b. Abnormalities in cutting (monthly MTD blocks: unit × reason meters) ---------------- */
{const abS=findSheet(/abnorm/i);out.AB=null;
 if(abS){const g=get(abS),months=[],blocks={},flags=[];
  const ev=v=>{const n=num(v);if(n!=null)return{v:n};const s=str(v);if(/^[\d.\s+\-]+$/.test(s)&&/\d/.test(s)){try{const t=s.split("+").reduce((a,b)=>a+(+b||0),0);return{v:Math.round(t*100)/100,txt:s}}catch(e){}}return{v:null}};
  for(let i=0;i<g.length;i++){const t=str((g[i]||[])[0]);const m=t.match(/^([A-Za-z]{3,9})\.?\s+MTD$/i);if(!m)continue;
   const mon=MN.find(x=>x.toLowerCase()===m[1].slice(0,3).toLowerCase());if(!mon)continue;
   let hr=-1;for(let k=i+1;k<Math.min(g.length,i+4);k++){if(/^unit$/i.test(str((g[k]||[])[0]))){hr=k;break}}if(hr<0)continue;
   const H=g[hr],cols=[];let gtc=-1;for(let j=1;j<H.length;j++){const n=str(H[j]);if(!n)continue;if(/^grand total$/i.test(n)){gtc=j;break}cols.push({j,n})}
   const rows=[];let tot=null;
   for(let k=hr+1;k<g.length;k++){const r=g[k]||[],u=str(r[0]);if(!u){if(rows.length)break;continue}if(/MTD$/i.test(u)||/abnormal/i.test(u))break;
    const vs=cols.map(c=>{const e=ev(r[c.j]);if(e.txt)flags.push(mon+" · "+u+" · "+c.n+": typed as text “"+e.txt+"” (= "+e.v+" m)");return e.v}),gt=gtc>=0?num(r[gtc]):null;
    const o={u,v:vs,gt:gt!=null?gt:vs.reduce((a,b)=>a+(b||0),0)};if(/^(grand\s*)?total$/i.test(u)){tot=o;break}rows.push(o)}
   if(!rows.length)continue;
   if(!tot)tot={u:"Total",v:cols.map((c,ci)=>rows.reduce((a,r)=>a+(r.v[ci]||0),0)),gt:rows.reduce((a,r)=>a+(r.gt||0),0)};
   rows.forEach(r=>{const s=Math.round(r.v.reduce((a,b)=>a+(b||0),0)*100)/100;if(r.gt!=null&&Math.abs(s-r.gt)>0.05)flags.push(mon+" · "+r.u+": reasons add up to "+s+" m but the sheet’s Grand Total is "+Math.round(r.gt*100)/100+" m (the text cell is not counted in the sheet’s total)")});
   if(!months.includes(mon))months.push(mon);blocks[mon]={mon,reasons:cols.map(c=>c.n),rows,tot}}
  months.sort((a,b)=>((MN.indexOf(a)+6)%12)-((MN.indexOf(b)+6)%12));
  if(months.length)out.AB={sheet:abS,months,blocks,flags};else warn.push("“"+abS+"” sheet found but no “<Month> MTD” blocks were recognised")}}

/* ---------------- 6. Data check & reconciliation ---------------- */
const dc=findSheet(/data\s*check/i);out.CHK=[];
if(dc){get(dc).slice(0,16).forEach(r=>{if(r&&str(r[0])&&r[1]!=null&&str(r[1]))out.CHK.push([str(r[0]),str(r[1])])})}
const REC=[];const lastS=k=>SO[k]?SO[k].vals[SO[k].vals.length-1]:null;
const add=(m,a,b)=>{if(a==null||b==null)return;REC.push({m,ppt:r4(a),xl:r4(b),d:r4(a-b)})};
add("Total wastage excl. CMT = rejection + leftover ("+lastM+")",lastS("ex_total"),(lastS("ex_rej")||0)+(lastS("ex_left")||0));
add("Total wastage incl. CMT = rejection + leftover ("+lastM+")",lastS("tot_total"),(lastS("tot_rej")||0)+(lastS("tot_left")||0));
if(out.AC&&out.UP){const L2=out.UP.months.length-1;out.UP.units.forEach(u=>{const a=out.AC.find(x=>x.e.replace(/\s+/g," ").toLowerCase()===u[0].toLowerCase());if(a)add("Autocom Report vs "+upName+" ("+out.UP.months[L2]+"): "+u[0],a.tp,u[2][L2])});
  const g2=out.AC.find(x=>/^GRAND TOTAL$/i.test(x.e));if(g2&&out.UP.grand)add("Autocom GRAND TOTAL vs "+upName+" grand total",g2.tp,out.UP.grand[L2])}
if(out.BK.unit){const U=out.BK.unit;U.months.forEach(m=>{const b=U.blocks[m+"|all"];if(!b)return;const gr=b.rows.find(r=>r.k==="grand");if(gr&&b.cut[0]){const smp=b.rows.find(r=>/^sampling$/i.test(r.name)),sv=smp?smp.m[0]||0:0,s=b.ents.slice(1).reduce((t,_,i)=>t+(gr.m[i+1]||0),0)+sv;add("Unit breakup "+m+": YTML grand total m vs sum of units + sampling",gr.m[0],s)}})}
out.REC=REC;out.HIST={n:REC.length,ok:REC.filter(x=>Math.abs(x.d)<0.011).length};
out.META={built:new Date().toISOString(),lastM,months:out.CUBE.months,warn,info,src:names.filter(n=>!/^RAW SHEET/i.test(n))};
return out;
}
/* ================= Processing MTD workbook reader =================
   Reads the separate "processing MTD DATA" workbook:
   - CUTTING WASTAGE DETAL ........ processing account: daily + MTD cutting / processing wastage per stitching unit (date blocks with Sub-total)
   - Daily wastage proc(overall) .. raw daily rows: cutting, joint, short piece, reshaping, hidden, processing fault + wastage
   - A2 grade ..................... A2 entries: cutting, A2 meter, processing defect, wastage meters
   - hidden data .................. raw daily rows: cutting, hidden meter, pallet / roll
   Returns the PM object kept in the dashboard data (D.PM). prev = the PM already in the dashboard (keeps the monthly hidden history). */
function buildProcData(get,names,prev){
  const str=v=>v==null?"":String(v).trim(),num=v=>{if(v==null||v==="")return null;if(typeof v==="number")return isFinite(v)?v:null;const n=parseFloat(String(v).replace(/[, %]/g,""));return isFinite(n)?n:null};
  const MN=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const dOf=v=>{if(typeof v==="number"&&v>20000&&v<80000){const d=new Date(Math.round((v-25569)*864e5));return d.toISOString().slice(0,10)}if(v instanceof Date&&!isNaN(v))return new Date(Date.UTC(v.getFullYear(),v.getMonth(),v.getDate())).toISOString().slice(0,10);
    const s=str(v),m=s.match(/^(\d{1,2})[-\/ ]([A-Za-z]{3})[A-Za-z]*[-\/ ](\d{2,4})$/);if(m){const mi=MN.findIndex(x=>x.toLowerCase()===m[2].toLowerCase());if(mi>=0){const y=+m[3]<100?2000+ +m[3]:+m[3];return y+"-"+String(mi+1).padStart(2,"0")+"-"+m[1].padStart(2,"0")}}return null};
  const lc=s=>str(s).toLowerCase().replace(/\s+/g," ");
  const hdrRow=(g,re)=>{for(let i=0;i<Math.min(15,g.length);i++){const r=g[i];if(r&&r.some(x=>re.test(lc(x))))return i}return -1};
  const colOf=(h,re,not)=>h.findIndex(x=>re.test(x)&&!(not&&not.test(x)));
  const hasHdr=(n,re)=>{const g=get(n);return!!g&&hdrRow(g,re)>=0};
  const out={warn:[],sheets:{}};let dmax=null,dmin=null;const seeD=d=>{if(!d)return;if(!dmax||d>dmax)dmax=d;if(!dmin||d<dmin)dmin=d};
  const ytmN=s=>{let x=str(s).toUpperCase().replace(/\s+/g," ");if(!x||x==="-")return"Not specified";x=x.replace(/^YTM\s*-?\s*/,"YTM-").replace(/^YTM-(\d) /,"YTM-$1");if(/WATER/.test(x))return"YTM-7 WATER JET";x=x.replace(/ COMFORTER$/,"").replace(/ MULTI(NEEDLE)?$/," MULTI");return x};
  const grp=y=>/^YTM-1/.test(y)?"YTM-1":/^YTM-2/.test(y)?"YTM-2":/^YTM-3/.test(y)?"YTM-3":/^YTM-7/.test(y)?"YTM-7":null;
  const fab=q=>{const w=str(q).toUpperCase().split(/[\s\/-]+/)[0];if(/^(CC|CTN|ORG|ORGANIC|TENCEL|COTTON)$/.test(w))return"Cotton";if(/^(CVC|PC)$/.test(w))return"PC / CVC";if(/^(POLY|POLYESTER|DANIER|P\.P|PP|MICRO)/.test(w))return"Microfiber";return"Not specified"};
  const defN=s=>{let x=str(s).replace(/\s+/g," ");if(!x||x==="-"||x==="—")return null;x=x.split("/").map(p=>{p=p.trim().toLowerCase();if(p==="fabrichole")p="fabric hole";if(p==="width short")p="short width";if(p==="color bleeding")p="color bleed";return p.replace(/\b\w/g,c=>c.toUpperCase())}).filter(Boolean).join(" / ");return x||null};
  const procN=s=>{const x=str(s).toUpperCase().replace(/\s+/g," ");return x==="DYENG"?"DYEING":x==="JET DYRING"?"JET DYEING":x||"Not specified"};

  /* 1. processing account (cutting wastage detail) */
  const cs=names.find(n=>/cutting\s*wastage\s*(det|rep)/i.test(n)&&hasHdr(n,/stitching unit/))||names.find(n=>/cutting\s*wastage/i.test(n)&&hasHdr(n,/stitching unit/));
  if(cs){const g=get(cs),hi=hdrRow(g,/stitching unit/),h=g[hi].map(lc);
    const cD=colOf(h,/^date$/),cU=colOf(h,/stitching unit/),cDC=colOf(h,/^daily cutting/,/wastage/),cDW=colOf(h,/^daily.*wastage/,/percent/),cMC=colOf(h,/^mtd cutting/),cMW=colOf(h,/wastage mtd|mtd.*wastage/,/percent/);
    const ttl=lc(g.slice(0,hi).map(r=>(r||[]).map(str).join(" ")).join(" ")),gm=ttl.match(/goal\s*([\d.]+)\s*%/);out.goal=gm?+gm[1]:0.5;
    const days=[];let cur=null;
    for(let i=hi+1;i<g.length;i++){const r=g[i];if(!r)continue;const d=dOf(r[cD]);if(d){cur={d,u:[],sub:null};days.push(cur);seeD(d)}const un=str(r[cU]).replace(/\s+/g," ");if(!cur||!un||/^\*/.test(un))continue;
      const v=[num(r[cDC]),num(r[cDW]),num(r[cMC]),num(r[cMW])];if(v.every(x=>x==null))continue;
      if(/sub.?total|grand total|^total/i.test(un))cur.sub=v.map(x=>x||0);else cur.u.push([un.replace(/^YTM-?7\s*G$/i,"YTM7G").replace(/MULTI\s*NEEDLE/i,"MULTINEEDLE"),...v.map(x=>Math.round((x||0)*100)/100)])}
    days.forEach(x=>{if(!x.sub)x.sub=[0,1,2,3].map(k=>x.u.reduce((s,u)=>s+u[k+1],0))});
    out.cut={sheet:cs,days:days.filter(x=>x.u.length)};out.sheets.cut=cs}
  else out.warn.push('Sheet "CUTTING WASTAGE DETAIL" (processing account) not found');

  /* 2. hidden data (Pallet / Roll) */
  const hs=names.find(n=>/hidden/i.test(n)&&hasHdr(n,/hidden meter/))||names.find(n=>/daily.*proc/i.test(n)&&hasHdr(n,/hidden meter/));
  if(hs){const g=get(hs),hi=hdrRow(g,/hidden meter/),h=g[hi].map(lc);
    const c={d:colOf(h,/^date$/),y:colOf(h,/^ytm$/),q:colOf(h,/consection|quality/),dp:colOf(h,/department/),cu:colOf(h,/customer/),cm:colOf(h,/cutting meter/),hm:colOf(h,/hidden meter/),pr:colOf(h,/pallet/)};
    const Z=()=>[0,0,0,0,0,0],A={day:{},ytm:{},dept:{},cust:{},fab:{}},tot=Z();let typed=null,n=0;
    for(let i=hi+1;i<g.length;i++){const r=g[i];if(!r)continue;const d=dOf(r[c.d]),cm=num(r[c.cm]),hm=num(r[c.hm]);
      if(!d){if(cm!=null&&hm!=null&&cm>0)typed=[cm,hm];continue}if(cm==null&&hm==null)continue;seeD(d);n++;
      const pr=str(r[c.pr]).toUpperCase(),k=pr==="PALLET"?0:pr==="ROLL"?2:-1,y=ytmN(r[c.y]),add=o=>{if(k>=0){o[k]+=cm||0;o[k+1]+=hm||0}o[4]+=cm||0;o[5]+=hm||0};
      add(tot);[["day",d],["ytm",y],["dept",str(r[c.dp]).toUpperCase().replace(/\s+/g," ").replace(/^-$/,"")||"Not specified"],["cust",str(r[c.cu])||"Not specified"],["fab",fab(r[c.q])]].forEach(([a,key])=>add(A[a][key]||(A[a][key]=Z())))}
    const R=o=>Object.entries(o).map(([k,v])=>[k,...v.map(x=>Math.round(x*100)/100)]);
    out.hid={sheet:hs,rows:n,tot:tot.map(x=>Math.round(x*100)/100),typed,day:R(A.day).sort((a,b)=>a[0]<b[0]?-1:1),ytm:R(A.ytm).sort((a,b)=>b[6]-a[6]),dept:R(A.dept).sort((a,b)=>b[6]-a[6]),cust:R(A.cust).sort((a,b)=>b[6]-a[6]).slice(0,25),fab:R(A.fab).sort((a,b)=>b[6]-a[6])};
    // month value for the hidden-wastage monthly trend: overall uses the sheet's total cutting row when present (same base as the processing account)
    const gv={};Object.entries(A.ytm).forEach(([y,v])=>{const k=grp(y);if(!k)return;const o=gv[k]||(gv[k]=[0,0]);o[0]+=v[4];o[1]+=v[5]});
    const ov=typed?typed[1]/typed[0]*100:(tot[4]?tot[5]/tot[4]*100:null);
    out.hidMonth={Overall:ov,...Object.fromEntries(["YTM-1","YTM-2","YTM-3","YTM-7"].map(k=>[k,gv[k]&&gv[k][0]?gv[k][1]/gv[k][0]*100:null]))};
    out.sheets.hid=hs}
  else out.warn.push('Sheet "hidden data" not found');

  /* 3. daily processing (overall) – wastage components and processing faults */
  const ds=names.find(n=>/daily.*proc/i.test(n)&&hasHdr(n,/^processing wastage$/));
  if(ds){const g=get(ds),hi=hdrRow(g,/^processing wastage$/),h=g[hi].map(lc);
    const c={d:colOf(h,/^date$/),y:colOf(h,/^ytm$/),cm:colOf(h,/cutting meter/),j:colOf(h,/joint/),s:colOf(h,/short/),re:colOf(h,/reshap/),hm:colOf(h,/hidden/),pf:colOf(h,/processing fault/),pw:colOf(h,/processing wastage/),cu:colOf(h,/customer/),dp:colOf(h,/department/)};
    const comp={},def={},dday={},tot=[0,0,0,0,0,0];let n=0;
    for(let i=hi+1;i<g.length;i++){const r=g[i];if(!r)continue;const d=dOf(r[c.d]);if(!d)continue;seeD(d);n++;
      const v=[c.cm,c.j,c.s,c.re,c.hm,c.pw].map(k=>k<0?0:(num(r[k])||0)),y=ytmN(r[c.y]),o=comp[y]||(comp[y]=[0,0,0,0,0,0]),dd=dday[d]||(dday[d]=[0,0,0,0,0,0]);v.forEach((x,k)=>{o[k]+=x;tot[k]+=x;dd[k]+=x});
      const f=defN(r[c.pf]);if(f&&v[5]){const e=def[f]||(def[f]=[0,0]);e[0]+=v[5];e[1]++}}
    const RR=a=>a.map(x=>Math.round(x*100)/100);
    out.daily={sheet:ds,rows:n,tot:RR(tot),comp:Object.entries(comp).map(([k,v])=>[k,...RR(v)]).sort((a,b)=>b[1]-a[1]),def:Object.entries(def).map(([k,v])=>[k,Math.round(v[0]*100)/100,v[1]]).sort((a,b)=>b[1]-a[1]),day:Object.entries(dday).map(([k,v])=>[k,...RR(v)]).sort((a,b)=>a[0]<b[0]?-1:1)};out.sheets.daily=ds}
  else out.warn.push('Sheet "Daily wastage proc(overall)" not found');

  /* 4. A2 grade */
  const A2H=/^a2( meters?)?$/;
  const as=names.find(n=>/a2/i.test(n)&&hasHdr(n,A2H))||names.find(n=>hasHdr(n,A2H));
  if(as){const g=get(as),hi=hdrRow(g,A2H),h=g[hi].map(lc),pick=(...re)=>{for(const r of re){const k=colOf(h,r);if(k>=0)return k}return -1};
    const c={d:colOf(h,/^date$/),u:pick(/^unit$/,/^ytm$/),p:pick(/process type/,/sub department/,/department/),f:colOf(h,/^category$/),q:colOf(h,/consection|quality/),cu:colOf(h,/customer/),de:colOf(h,/^design$/),cm:colOf(h,/cutting meter/),a2:colOf(h,A2H),df:pick(/processing defect/,/processing fault/,/defect|fault/),w:pick(/wastage meter/,/processing wastage/)};
    const rows=[];let tr=null;
    for(let i=hi+1;i<g.length;i++){const r=g[i];if(!r)continue;const d=dOf(r[c.d]),u=str(r[c.u]),cm=num(r[c.cm]),a2=num(r[c.a2]);
      if(!u){if(a2!=null&&!tr&&(cm!=null||c.cm<0))tr=[cm||0,a2,num(r[c.w])||0];continue}if(cm==null&&a2==null)continue;
      const fb=c.f>=0?str(r[c.f]):fab(r[c.q]);rows.push([d||"",ytmN(u),procN(r[c.p]),/^cc$/i.test(fb)?"Cotton":fb||"Not specified",str(r[c.cu]),str(r[c.de]),cm||0,a2||0,defN(r[c.df])||"No defect",num(r[c.w])||0])}
    // the sheet can hold several months: keep the latest month (month-to-date) for the tab, and a summary of every month
    const mk=d=>d?d.slice(0,7):"",byM={};rows.forEach(r=>{const k=mk(r[0]);if(!k)return;const o=byM[k]||(byM[k]=[k,0,0,0,0]);o[1]+=r[6];o[2]+=r[7];o[3]+=r[9];o[4]++});
    const months=Object.values(byM).sort((a,b)=>a[0]<b[0]?-1:1),lastM=months.length?months[months.length-1][0]:null;
    const mtd=lastM&&months.length>1?rows.filter(r=>mk(r[0])===lastM):rows;mtd.forEach(r=>{if(r[0])seeD(r[0])});
    out.a2={sheet:as,rows:mtd,typed:tr,noCut:c.cm<0,month:lastM,months:months.map(m=>[m[0],...m.slice(1,4).map(x=>Math.round(x*100)/100),m[4]])};out.sheets.a2=as}
  else out.warn.push('Sheet "A2 grade" not found');

  if(!out.cut&&!out.hid&&!out.a2&&!out.daily)throw new Error("This workbook has none of the processing sheets (CUTTING WASTAGE DETAIL, Daily wastage proc, A2 grade, hidden data).");
  out.dmin=dmin;out.dmax=dmax;const mk_=d=>d?MN[+d.slice(5,7)-1]+"-"+d.slice(2,4):null;out.month=mk_(dmax);

  /* hidden-wastage monthly trend: history carried from the dashboard, current month refreshed from this workbook */
  const H=prev&&prev.hh?JSON.parse(JSON.stringify(prev.hh)):{labels:["Mar-26","Apr-26","May-26","Jun-26","Jul-26","Aug-26","Sep-26","Oct-26"],series:{Overall:[0.13,0.13,0.23,0.32,0.24,0.22,0.31,0.44],"YTM-1":[0.06,0.12,0.13,0,0,0,0.03,0.01],"YTM-2":[0.22,0.12,0.42,0.50,0.49,0.38,0.57,0.79],"YTM-3":[0,0,0,0,0,0,0.04,0.44],"YTM-7":[0.10,0.18,0.15,0.31,0.13,0.18,0.28,0.27]},src:"Mar–Oct from the earlier hidden-wastage reference chart"};
  if(out.hidMonth&&out.month){let i=H.labels.indexOf(out.month);if(i<0){H.labels.push(out.month);Object.values(H.series).forEach(a=>a.push(null));i=H.labels.length-1}
    Object.keys(out.hidMonth).forEach(k=>{if(!H.series[k])H.series[k]=H.labels.map(()=>null);const v=out.hidMonth[k];H.series[k][i]=v==null?null:Math.round(v*100)/100})}
  out.hh=H;out.built=new Date().toISOString();
  return out}

if(typeof module!=="undefined"){module.exports=buildDashData;module.exports.buildProcData=buildProcData}



async function wdBook(file){ var X = window.__wz, wzList = X.wzList, wzText = X.wzText, wxUn = X.wxUn, wxCol = X.wxCol; var buf = await file.arrayBuffer(), Z = wzList(buf), ss = [];
  if(Z["xl/sharedStrings.xml"]){ var sx = await wzText(buf, Z["xl/sharedStrings.xml"]); sx.replace(/<si>([\s\S]*?)<\/si>/g, function(m, b){ var t = ""; b.replace(/<t[^>]*>([\s\S]*?)<\/t>/g, function(m2, x){ t += x; }); ss.push(wxUn(t)); }); }
  var wb = await wzText(buf, Z["xl/workbook.xml"]), rl = await wzText(buf, Z["xl/_rels/workbook.xml.rels"]), rel = {}, sh = {}, names = [];
  rl.replace(/<Relationship [^>]*>/g, function(m){ var id = (m.match(/Id="([^"]+)"/) || [])[1], t = (m.match(/Target="([^"]+)"/) || [])[1]; if(id && t) rel[id] = t.replace(/^\/?xl\//, "").replace(/^\//, ""); });
  wb.replace(/<sheet [^>]*>/g, function(m){ var n = wxUn((m.match(/name="([^"]+)"/) || [])[1] || ""), id = (m.match(/r:id="([^"]+)"/) || [])[1]; if(id && rel[id] && Z["xl/" + rel[id]]){ sh[n] = "xl/" + rel[id]; names.push(n); } });
  var need = names.filter(function(n){ return !/^RAW SHEET/i.test(n); }), cache = {};
  async function grid(n){ var e = Z[sh[n]], x = await wzText(buf, e), g = [], re = /<row [^>]*?r="(\d+)"[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g, m;
    while((m = re.exec(x))){ var R = +m[1] - 1, row = [], cr = /<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, c; if(m[2]) while((c = cr.exec(m[2]))){ var t = (c[2].match(/t="(\w+)"/) || [])[1], body = c[3] || "", v = (body.match(/<v>([\s\S]*?)<\/v>/) || [])[1], C = wxCol(c[1]), val = null;
        if(t === "s") val = v == null ? null : ss[+v]; else if(t === "inlineStr"){ var it = body.match(/<t[^>]*>([\s\S]*?)<\/t>/); val = it ? wxUn(it[1]) : null; } else if(t === "str") val = v == null ? null : wxUn(v); else if(t === "b") val = v === "1"; else if(t === "e") val = null; else if(v != null && v !== ""){ var nv = +v; val = isFinite(nv) ? nv : v; }
        row[C] = val === undefined ? null : val; }
      for(var k = 0; k < row.length; k++) if(row[k] === undefined) row[k] = null; g[R] = row; }
    for(var i = 0; i < g.length; i++) if(!g[i]) g[i] = []; while(g.length && g[g.length - 1].every(function(v){ return v == null; })) g.pop(); return g; }
  for(var i = 0; i < need.length; i++) cache[need[i]] = await grid(need[i]);
  return {names: names, need: need, get: function(n){ return cache[n] === undefined ? null : cache[n]; }}; }
var wdIsProc = function(n){ return n.some(function(x){ return /cutting\s*wastage\s*det|^\s*a2\s*grade|hidden\s*data|daily\s*wastage\s*proc/i.test(x); }) && !n.some(function(x){ return /autocom|breakup|13\s*customer|all\s*customer/i.test(x); }); };
window.yqWdBuild = async function(file, prev){ var B = await wdBook(file), W = prev || {};
  if(wdIsProc(B.names)){ var PM = buildProcData(B.get, B.need, W.PM); PM.file = file.name; PM.loaded = new Date().toISOString(); return {D: Object.assign({}, W, {PM: PM}), kind: "proc", sheets: PM.sheets}; }
  var ND = buildDashData(B.get, B.need, W); syncUP(ND); var notes = lockClosed(ND, W); if(W.SET) ND.SET = W.SET; if(W.PM) ND.PM = W.PM; ND.META.file = file.name; ND.META.loaded = new Date().toISOString(); return {D: ND, kind: "main", notes: notes}; };
