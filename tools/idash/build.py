#!/usr/bin/env python3
"""Builds stg/idash.html (management Internal/External dashboard inside YQI) from the
original dashboard file. The data block is NOT kept in the file: the page reads it from
Firebase (ws/_all/idash) and writes it back there after an upload from the Upload center.
Usage: python3 tools/idash/build.py <original dashboard.html>"""
import sys, json, re, os
src = open(sys.argv[1], encoding="utf-8").read()
a = src.index('<script id="ytm-state" type="application/json">'); b = src.index('</script>', a)
st = json.loads(src[src.index('>', a) + 1:b])
stub = {"savedAt": "", "stamp": "yqi", "DATA": {"int": [], "ext": []}, "RULES": st.get("RULES"), "LAYER": None, "META": {"int": {}, "ext": {}}, "UI": st.get("UI") or {}}
out = src[:src.index('>', a) + 1] + json.dumps(stub, separators=(",", ":")).replace("<", "\\u003c") + src[b:]
def rep(x, y):
    global out
    assert out.count(x) == 1, x[:60]
    out = out.replace(x, y)
# data comes from Firebase; never from this browser's old saved copy
rep("const emb=embedded();STAMP=emb.stamp;loadState(emb);", "const emb=await yqLoad();STAMP=emb.stamp;loadState(emb);")
rep("const saved=await idbGet('state:'+STAMP);if(saved&&saved.DATA)loadState(saved);", "const saved=null;if(0){}")
# after an upload: save to Firebase (not to a file / browser)
rep("async function autoSave(){", "async function autoSave(){return yqSave();")
YQ = r"""<script>
/* ===== YQI: this page is the front view of Inspection Summary. It reads YQI's own internal / external
   inspections (ws/_all/is_int, ws/_all/is_ext) — the same data as every other YQI screen. Nothing is saved here. ===== */
function yqFS(){try{return (window.top.firebase||window.parent.firebase).firestore()}catch(e){return null}}
function yqDec(v){if(Array.isArray(v))return v.map(yqDec);if(v&&typeof v==='object'){const k=Object.keys(v);if(k.length===1&&k[0]==='__na')return yqDec(v.__na);const o={};k.forEach(z=>o[z]=yqDec(v[z]));return o}return v}
async function yqRows(c){const f=yqFS(),q=await f.collection('ws').doc('_all').collection(c).get(),P=[],S={},dead={},M={};
 q.docs.forEach(d=>{const x=d.data()||{};if(Array.isArray(x.__pack))P.push([d.id,x.__pack,x.__ids]);else if(x.__del)dead[d.id]=1;else S[d.id]=x});
 P.sort((a,b)=>a[0]<b[0]?-1:1).forEach(p=>p[1].forEach((r,i)=>{const id=p[2]?p[2][i]:p[0]+'_'+i;if(dead[id])return;M[id]=Object.assign({},M[id]||{},p[2]?yqDec(r):r)}));
 Object.keys(S).forEach(id=>{M[id]=Object.assign({},M[id]||{},yqDec(S[id]))});return Object.values(M).filter(r=>r&&r.date&&r.result)}
function yqDefs(r){return(Array.isArray(r.dlist)?r.dlist:[]).map(z=>({nm:CORE.dn?(CORE.dn(z.n)||String(z.n||'')):String(z.n||''),c:'Not recorded',v:'',e:'WORKMANSHIP',q:+z.q||1})).filter(z=>z.nm)}
function yqRes(v){v=String(v||'');return/fail|reject/i.test(v)?'Fail':/pass|accept/i.test(v)?'Pass':v||'Not recorded'}
function yqInt(r,i){const loc=String(r.floor||''),P=CORE.parseLoc(loc,r.factory||''),cr=+r.critical||0,mj=+r.major||0,mn=+r.minor||0;
 return{id:'i'+i,src:'int',d:String(r.date).slice(0,10),fac:P.fac||String(r.factory||''),blk:P.blk||'',fl:P.fl||'Not recorded',multi:!!P.multi,loc,catRaw:r.productCat||'',B:r.customer||'Not recorded',A:'Not recorded',S:String(r.product||'Not recorded').slice(0,80),I:r.inspector||'Not recorded',T:r.inspection||'Not recorded',R:yqRes(r.result),n:+r.sample||0,cr,mj,mn,t:cr+mj+mn,oqlFile:null,D:yqDefs(r)}}
function yqExt(r,i){const bl=String(r.bldg||'').split('·'),P=CORE.parseExtLoc(r.unit||'',(bl[0]||'').trim(),(bl[1]||'').trim()),cr=+r.critical||0,mj=+r.major||0,mn=+r.minor||0;
 return{id:'e'+i,src:'ext',d:String(r.date).slice(0,10),fac:P.fac||'',blk:P.blk||'',fl:P.fl||'Not recorded',multi:!!P.multi,loc:[r.unit,r.bldg].filter(Boolean).join(' / '),catRaw:'',B:r.customer||'Not recorded',A:r.article||'Not recorded',S:String(r.article||'Not recorded').slice(0,80),I:r.inspector||'Not recorded',T:'External Inspection',R:yqRes(r.result),n:+r.sample||0,cr,mj,mn,t:cr+mj+mn,oqlFile:null,D:yqDefs(r)}}
async function yqLoad(){const emb=embedded();if(!yqFS())return emb;try{const[I,E]=await Promise.all([yqRows('is_int'),yqRows('is_ext')]);
 const s={stamp:'yqi',DATA:{int:I.map(yqInt),ext:E.map(yqExt)},RULES:emb.RULES,LAYER:null,META:{int:{},ext:{}},UI:Object.assign({preset:'all',grp:'Month'},emb.UI||{})};return s}
 catch(e){console.error(e);document.body.insertAdjacentHTML('afterbegin','<div class="boot-error">Could not read YQI inspections: '+esc(e.message||String(e))+'</div>');return emb}}
async function yqSave(){return true}
</script>
<style>label.up,#sv,#cl,#edit-btn,#dashboard-sidebar,#sidebar-toggle,#sidebar-backdrop{display:none!important}:root{--sidebar-width:0px!important}body,body.compact-layout{margin-left:0!important;--sidebar-width:0px!important}#ed-bar{left:0}</style>
"""
i = out.index('<script id="ytm-state"'); out = out[:i] + YQ + out[i:]
out = out.replace("<h1>Internal External Inspection Dashboard</h1>", "<h1>Internal / External inspections</h1>", 1)
out = out.replace("<title>Internal External Inspection Dashboard</title>", "<title>YQI · Internal / External dashboard</title>", 1)
dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "stg", "idash.html")
open(dst, "w", encoding="utf-8").write(out); print("built", dst, len(out))
