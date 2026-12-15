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
/* ===== YQI: data lives in Firebase (ws/_all/idash), gzip + base64, split in parts ===== */
function yqFS(){try{return (window.top.firebase||window.parent.firebase).firestore()}catch(e){return null}}
function yqCol(){const f=yqFS();return f?f.collection('ws').doc('_all').collection('idash'):null}
async function yqGunzip(b64){const bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);const ds=new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip')));return await ds.text()}
async function yqGzip(txt){const cs=new Response(new Blob([txt]).stream().pipeThrough(new CompressionStream('gzip')));const u=new Uint8Array(await cs.arrayBuffer());let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s)}
async function yqLoad(){const emb=embedded(),c=yqCol();if(!c)return emb;try{const m=await c.doc('meta').get();if(!m.exists)return emb;const M=m.data(),parts=await Promise.all(Array.from({length:M.n},(_,i)=>c.doc('p'+i).get()));const b64=parts.map(p=>p.data().d).join('');const s=JSON.parse(await yqGunzip(b64));s.stamp='yqi';if(!s.RULES)s.RULES=emb.RULES;window.__yqMeta=M;return s}catch(e){console.error(e);document.body.insertAdjacentHTML('afterbegin','<div class="boot-error">Could not read the dashboard data from YQI: '+esc(e.message||String(e))+'</div>');return emb}}
async function yqSave(){const c=yqCol();if(!c)throw new Error('YQI is not signed in');const st=stateObj();st.stamp='yqi';const b64=await yqGzip(JSON.stringify(st));const P=700000,n=Math.ceil(b64.length/P);
 for(let i=0;i<n;i++)await c.doc('p'+i).set({d:b64.slice(i*P,(i+1)*P)});
 const ds=k=>{const a=(DATA[k]||[]).map(x=>x.d).filter(Boolean).sort();return a.length?[a[0],a[a.length-1]]:['',''];};
 let by='';try{by=(window.top.firebase.auth().currentUser||{}).email||''}catch(e){}
 await c.doc('meta').set({n,at:Date.now(),by,int:DATA.int.length,ext:DATA.ext.length,intFrom:ds('int')[0],intTo:ds('int')[1],extFrom:ds('ext')[0],extTo:ds('ext')[1],fileInt:(META.int||{}).file||'',fileExt:(META.ext||{}).file||''});
 try{svNote('Saved to YQI ✓')}catch(e){}return true}
/* the Upload center sends a file here: same checks and questions as the dashboard's own upload */
window.yqIngest=function(file,src){return new Promise(res=>{const fake={files:[file],dataset:{src},value:''};Object.defineProperty(fake,'value',{set(){},get(){return''}});onUpload({target:fake}).then(()=>res(true),e=>{res(false);modal('Upload',`<p class="ytm-err">${esc(e.message||String(e))}</p>`)})})};
</script>
<style>label.up,#sv,#cl,#edit-btn{display:none!important}</style>
"""
i = out.index('<script id="ytm-state"'); out = out[:i] + YQ + out[i:]
out = out.replace("<title>Internal External Inspection Dashboard</title>", "<title>YQI · Internal / External dashboard</title>", 1)
dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "stg", "idash.html")
open(dst, "w", encoding="utf-8").write(out); print("built", dst, len(out))
