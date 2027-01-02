#!/usr/bin/env python3
"""QA inspections as part of YQI's own page (no iframe, no QA login).

  python3 tools/qa_mount.py            (source: tools/qa_src/index.html, YQI's own copy)

Writes stg/qa1.js: window.yqQAStart(root, opt) puts the QA screens into `root` (an element inside YQI's
Inspection screen). Its CSS is scoped to .yqa, its events to `root`, its screen changes to an inner
address (not the browser's #), its sign-in to YQI's (opt.token from /qa/api/sso).
"""
import os, re, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import qa_css

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
h = open(os.path.join(ROOT, "tools", "qa_src", "index.html"), encoding="utf-8").read()

def must(s, a, b, n=1):
    c = s.count(a)
    if c != n: raise SystemExit("qa_mount: expected %d × %r, found %d" % (n, a[:90], c))
    return s.replace(a, b)

# ---------- scripts: [0] theme  [1] the app  [2] QA repacking (YQI has its own)  [3] install prompt  [4] login dust  [5] loading veil
scripts = re.findall(r"<script>([\s\S]*?)</script>", h)
if len(scripts) != 6: raise SystemExit("qa_mount: expected 6 inline scripts, found %d" % len(scripts))
js = scripts[1]

# ---------- specific changes (on the original text)
js = must(js, "let TOKEN=localStorage.getItem('yqiTok')||''", "let TOKEN=_yqO.token||''")
js = must(js, "const needPh=(i,k)=>{const r=RULE(k),a=i.data.ans[k];return r.ph==='always'||(r.ph==='fail'&&failed(k,a))};", "const needPh=(i,k)=>{const r=RULE(k),a=i.data.ans[k];return r.ph==='always'||(r.ph==='fail'&&failed(k,a))||a==='C'};")   # 31 Dec 2026: PWC needs a photo
js = must(js, "const ansTxt=(k,a)=>!a?'--':a==='Y'?'YES':a==='N'?'NO':a==='NA'?'N/A':String(a);", "const ansTxt=(k,a)=>!a?'--':a==='Y'?'YES':a==='N'?'NO':a==='NA'?'N/A':a==='C'?'PWC':String(a);")   # 31 Dec 2026: the answer "PWC", Pass with correction
# 22 Dec 2026: the QR page (qr.html) starts this with {pub: token}; the full report goes into this box, not over the whole page
js = must(js, "const keep=[...document.body.querySelectorAll('style,link[rel=stylesheet]')],put=h=>{document.body.innerHTML=h;document.body.prepend(...keep)};", "const put=h=>{_yqR.innerHTML=h+'<div id=\"toast\" class=\"toast\" role=\"status\" aria-live=\"polite\"></div>'};")
js = must(js, "localStorage.setItem('yqiTok',TOKEN)", "0")
# 28 Dec 2026 (Hamza): one inspection can hold several YTMs. A line is the same only within its own YTM; the reports show the YTMs.
js = must(js, "const ciSame=(x,o)=>x.src==='ol'&&x.id===o.id&&x.size===o.size&&x.des===o.des&&(!x.unit||x.unit===o.unit);",
          "const ciSame=(x,o)=>x.src==='ol'&&x.id===o.id&&x.size===o.size&&x.des===o.des&&(!x.unit||x.unit===o.unit)&&(!x.con||!o.con||String(x.con)===String(o.con));")
js = must(js, "['Supplier',po.supplier],['Factory',i.fac]]", "['Supplier',po.supplier],['Factory',i.fac],...((i.ytms||[]).length?[[i.ytms.length>1?'YTMs':'YTM',i.ytms.join(', ')]]:[])]")
js = must(js, ".map((it,k)=>{const r=ms?rd(it):0,s=(D.scans||[])[k];return`<tr><td><b>${esc(it.id)}</b></td>", ".map((it,k)=>{const r=ms?rd(it):0,s=(D.scans||[])[k];return`<tr><td><b>${esc(it.id)}</b>${it.con&&(i.ytms||[]).length>1?`<br><small>YTM ${esc(it.con)}</small>`:''}</td>")
js = must(js, "TOKEN='';localStorage.removeItem('yqiTok');", "TOKEN='';")
js = must(js, "indexedDB.open('yqi',1)", "indexedDB.open(_yqO.idb||'yqiqa',1)")   # 25 Dec 2026: the owner's "view as" keeps its own copy, apart from his own unsent work
js = must(js, "const isMobDev=()=>VAM||", "const isMobDev=()=>VAM||!!_yqO.mob||!!_yqO.apk;const _isMobDev0=()=>")
# the phone app (apk) shows the phone screens to everyone, but the sign-in kind still follows the server (a manager's is a PC one)
js = must(js, "if(TOKEN&&isMobDev()!==TOKEN.startsWith('m'))", "if(TOKEN&&(VAM||!!_yqO.mob)!==TOKEN.startsWith('m'))")
js = must(js, "if(TOKEN&&c&&c.ME){", "if(TOKEN&&c&&c.ME&&(!_yqO.uid||c.ME.id===_yqO.uid)){")
js = must(js, "if(!ME){document.body.classList.add('insp');if(!$('#lgw')){$('#view').innerHTML=V.login();lgInit()}return}",
          "if(!ME){_yqR.classList.add('insp');$('#view').innerHTML=V.login();_yqREL();return}")
js = must(js, "SYNC.err='login'", "(SYNC.err='login',_yqREL())", 5)
js = must(js, "try{const reg=await navigator.serviceWorker.ready;", "try{const reg=await Promise.reject(new Error('push is YQI\\'s'));")
js = must(js, "navigator.serviceWorker.register('/qa/sw.js',{scope:'/qa/'}).catch(()=>{});", "0;")
js = must(js, "setInterval(()=>{flush();if(!document.hidden", "setInterval(()=>{if(!_yqR.isConnected)return;flush();if(!document.hidden")
js = must(js, "setInterval(()=>{if(on()&&!CS.pause&&Date.now()-last>IDLE)show()},15e3);", "")      # idle lock: YQI has its own
js = must(js, "setTimeout(()=>{try{if(sessionStorage.yqiLock&&on())show()}catch(e){}},1500);", "")
js = must(js, "window.scrollTo(0,0)", "_yqTOP()", 2)
js = must(js, "function pushBar(){", "function pushBar(){return '';")   # phone notifications come from YQI
js = must(js, "autoStatusRun();if(c.capaCreate==='none')return;", "autoStatusRun();return;")
# a finished inspection, once saved, tells YQI (phone notification for repacking / CAPA)
js = must(js, "await api('/rec/'+k+'/'+encodeURIComponent(id),{method:'PUT',body:'{\"data\":'+_j+'}'});", "await api('/rec/'+k+'/'+encodeURIComponent(id),{method:'PUT',body:'{\"data\":'+_j+'}'});_yqDone(k,x);", 2)
# Accessories inspection (its own button in YQI): no demo-data button, no "put it on the desktop", no back to the QA dashboard
js = must(js, "const demo=ME&&ME.role==='admin'?", "const demo=false&&ME&&ME.role==='admin'?")
js = must(js, "function bcInstall(){if(isMobDev()||bcApp())return'';", "function bcInstall(){return'';")
js = must(js, "if(!h||h===bkHome()||h==='#dashboard'||h==='#mobile')return;", "if(!h||h===bkHome()||h==='#dashboard'||h==='#mobile'||(h==='#axs'&&_yqR.classList.contains('axsOn')))return;")   # a failed inspection's CAPA is made in YQI's CAPA tracker
js = must(js, "rec.slice(0,12)", "rec.slice(0,S.axN||12)")
# cartons of an offer are the cartons that can be opened now (available pieces / case pack), not the cartons of the whole order
js = must(js, "cases:owCtn(x,x.qty||x.av)}", "cases:owCtn(x,x.av)||owCtn(x,x.qty),octn:owCtn(x,x.qty)}")
# join links open YQI's own sign-in (not the old QA login at /qa/); YQI then gives the QA role from the link
js = must(js, "const ivUrl=t=>location.origin+'/qa/#join-'+t;", "const ivUrl=t=>window.YQJOINURL?YQJOINURL(t):location.origin+'/qa/#join-'+t;")
js = must(js, "window.print()", "_yqPRINT()", 2)
js = must(js, "window.addEventListener('hashchange',", "_yqHC.push(", 2)
js = must(js, "window.addEventListener('keydown',", "_yqON('keydown',", 1)

# an inspection deleted in the office leaves the QA's phone too
js = must(js, "const mine=INS.filter(i=>isMeN(i.inspector)&&i.status!=='New');", "const mine=INS.filter(i=>!i.deleted&&isMeN(i.inspector)&&i.status!=='New');")
js = must(js, "mine=INS.filter(i=>isMeN(i.inspector)&&i.status!=='New'&&i.type!=='BC');", "mine=INS.filter(i=>!i.deleted&&isMeN(i.inspector)&&i.status!=='New'&&i.type!=='BC');")
js = must(js, "INS.filter(i=>i.inspector===n&&['Assigned','Released','In progress'].includes(i.status)).length", "INS.filter(i=>!i.deleted&&i.inspector===n&&['Assigned','Released','In progress'].includes(i.status)).length")

# ---------- second list (22 Dec 2026)
# remarks beside every OK / Not OK photo spot, and under each item's measurement table
js = must(js, "${reqTag(i,k)}${RULE(k).ph!=='none'?photo(k):''}</div>`};", "${reqTag(i,k)}${RULE(k).ph!=='none'||a==='C'?photo(k):''}${_yqRmk(i,k)}</div>`};")   # PWC: photo spot always
js = must(js, "</tbody></table></div>`}).join('')}<div class=\"verdict\" style=\"margin-top:14px;background:${e.meas.res", "</tbody></table></div>${_yqRmk(i,'meas:'+it.id)}`}).join('')}<div class=\"verdict\" style=\"margin-top:14px;background:${e.meas.res")
# measurement: actual size and size with shrinkage; before wash the readings are against the size with shrinkage
js = must(js, "<h3 style=\"margin-top:14px\">${esc(it.id)} · ${esc(it.color)} · ${esc(it.size)}</h3><div class=\"scroll mt\">", "<h3 style=\"margin-top:14px\">${esc(it.id)} · ${esc(it.color)} · ${esc(it.size)}</h3>${_yqShrBar(i,it.id)}<div class=\"scroll mt\">")
js = must(js, "<th class=\"num\">Std</th><th class=\"num\">Tol ±</th>", "${_yqShrTh(i,it.id)}<th class=\"num\">Tol ±</th>")
js = must(js, "aria-label=\"${esc(p[0])} standard\"></td><td><input inputmode=\"decimal\" class=\"stdi\" value=\"${p[2]}\"", "aria-label=\"${esc(p[0])} actual size\"></td>${_yqShrTd(i,it.id,p)}<td><input inputmode=\"decimal\" class=\"stdi\" value=\"${p[2]}\"")
js = must(js, "Then enter deviation from standard in inches (e.g. +0.5 or -0.25).", "Then write only the difference (e.g. +0.5 or -0.25)${(i.items||[]).some(x=>yqWashOk(i,x.id)||yqShrOn(i,x.id))?' from the size marked ◎: the actual size for a product after wash, the size with shrinkage before wash':' from the actual size, not the full size'}.")
js = must(js, "c.v=mv;render();return}", "c.v=yqFullT(ri,id,rp[id][Math.floor(+ix/evalIns(ri).ms.sample)],mv);render();return}")
# 25 Dec 2026: each remark shows on the report beside the question or under the measurement table it was written on (no list at the end)
js = must(js, "${N[k]?`<dt>Description</dt><dd>${esc(N[k])}</dd>`:''}</dl>${pics(k)}</div>`).join('');", "${N[k]?`<dt>Description</dt><dd>${esc(N[k])}</dd>`:''}${_yqRmD(N,k)}</dl>${pics(k)}</div>`).join('');")
js = must(js, "}</div>`}return h}).join('');", "}</div>`}h+=_yqMsN(i,it.id,0);return h}).join('');")
js = must(js, "if(D.remarks)X.push(['Inspection Remarks',sr('Pass'),`<div class=\"rqq\"><div class=\"rqh\"><i>1</i><span>Inspection Remarks</span></div><dl><dt>Answer</dt><dd>${esc(D.remarks)}</dd></dl></div>`]);",
          "{const _rL=_yqRmLF(i);if(D.remarks||_rL)X.push(['Inspection Remarks',sr('Pass'),(D.remarks?`<div class=\"rqq\"><div class=\"rqh\"><i>1</i><span>Inspection Remarks</span></div><dl><dt>Answer</dt><dd>${esc(D.remarks)}</dd></dl></div>`:'')+_rL])}")
js = must(js, "${N[k]?` <em>${esc(N[k])}</em>`:''} ${ph(k,", "${N[k]?` <em>${esc(N[k])}</em>`:''}${_yqRmS(N,k)} ${ph(k,")
js = must(js, "return`<table class=\"st\"><thead><tr><th>${esc(it.id)}</th>", "return`<div class=\"smgi\"><table class=\"st\"><thead><tr><th>${esc(it.id)}</th>")
js = must(js, "</td></tr>`).join('')}</tbody></table>`}).join('')}</div>`:'';", "</td></tr>`).join('')}</tbody></table>${_yqMsN(i,it.id,1)}</div>`}).join('')}</div>`:'';")
js = must(js, "${D.remarks?`<p class=\"srm\"><b>QA remarks:</b> ${esc(D.remarks)}</p>`:''}", "${D.remarks?`<p class=\"srm\"><b>QA remarks:</b> ${esc(D.remarks)}</p>`:''}${_yqRmLS(i)}")
# 25 Dec 2026: the report's measurement chart: actual size and size with shrinkage for a wash article
js = must(js, '<tr><th rowspan="2">POM</th><th rowspan="2" class="c">Tol</th><th rowspan="2" class="c">Std.</th>', '<tr><th rowspan="2">POM</th><th rowspan="2" class="c">Tol</th>${_yqRTh(i,it.id,\'Std.\',\' rowspan="2"\')}')
js = must(js, '<td class="c" style="white-space:nowrap">(+${p[2]}, -${p[2]})</td><td class="c">${v(p[1])}</td>', '<td class="c" style="white-space:nowrap">(+${p[2]}, -${p[2]})</td>${_yqRTd(i,it.id,p,v)}')
js = must(js, '<th class="c">Std</th><th class="c">Tol</th><th>Pieces 1 to ${n}</th>', '${_yqRTh(i,it.id,\'Std\',\'\')}<th class="c">Tol</th><th>Pieces 1 to ${n}</th>')
js = must(js, '<tr><td>${esc(p[0])}</td><td class="c">${v(p[1])}</td><td class="c">±${p[2]}</td>', '<tr><td>${esc(p[0])}</td>${_yqRTd(i,it.id,p,v)}<td class="c">±${p[2]}</td>')
# 26 Dec 2026 (Hamza): a set (sheet set, duvet set, comforter set...) gets each component's own measurement points, under its own heading.
# The One-liner's ARTICLE_NAME rows say which components a line has; LENGTH / WIDTH / THICKNESS per article give the standard size.
js = must(js, "if(i>=0){H[k]=i;break}}})}}return}", "if(i>=0){H[k]=i;break}}});a.forEach((x,i)=>{const u=S(x).toUpperCase();if(H.grp==null&&/^ARTICLE[ _]GROUP$/.test(u))H.grp=i;else if(H.gw==null&&/^GARMENT[ _]WASH$/.test(u))H.gw=i;else if(H.sn==null&&/^(ARTICLE[ _])?SET[ _]NAME$/.test(u))H.sn=i;else if(H.ln==null&&/^(LENGTH|LENGHT|LEN)(?![A-Z])/.test(u))H.ln=i;else if(H.wd==null&&/^(WIDTH|WIDHT|WID)(?![A-Z])/.test(u))H.wd=i;else if(H.th==null&&/^(THIRD|THICKNESS|THICK|THK|POCKET|DEPTH)(?![A-Z])/.test(u))H.th=i})}}return}")
js = must(js, "const art=S(g('art'));if(art)o.arts.add(art);", "const art=_yqArt(S(g('art')),S(g('grp')),S(g('style')));if(!o.sn)o.sn=S(g('sn'));if(art)o.arts.add(art);if(art&&H.gw!=null){const gw=S(g('gw'));o.ww=o.ww||{};if(/^no\\b/i.test(gw))o.ww[art]=o.ww[art]||0;else if(gw)o.ww[art]=/article|garment/i.test(gw)?2:1}if(art&&H.ln!=null){const dd=[g('ln'),g('wd'),g('th')].map(v=>{const n=num(v);return n>0?String(Math.round(n*100)/100):''});if(dd.some(Boolean)){o.dm=o.dm||{};if(!o.dm[art])o.dm[art]=dd.join('x')}}")
js = must(js, "arts:[...o.arts].join(', '),q:o.sq||o.aq", "arts:[...o.arts].join(', '),dims:o.dm?Object.entries(o.dm).map(([a,d])=>a+'='+d).join(';'):'',nw:o.ww&&Object.values(o.ww).includes(2)?Object.keys(o.ww).filter(a=>!o.ww[a]).join(', '):'',q:o.sq||o.aq")
js = must(js, "const F=['unit','cust','prog','con','yr','y','des','size','arts','idt','cat','style','st','col'];", "const F=['unit','cust','prog','con','yr','y','des','size','arts','idt','cat','style','st','col','dims','sn','nw'];")
# 2 Jan 2027: an article's real product: ARTICLE_GROUP "Bed Spreads" with the article name "QUILT COVER" is a bedspread, not a duvet cover
js = must(js, "const olHk=x=>", "const _yqArt=(a,g,st)=>{a=a.replace(/\\s*,\\s*/g,' - ');if(!a)return'';if(/^(quilt|duvet)\\b.*cover/i.test(a)&&(/bed\\s*spread/i.test(g)||(!g&&/bed\\s*spread/i.test(st))))return'BED SPREAD';if(g&&/^[A-Z]{1,6}\\d{5,}$/i.test(a))return g.toUpperCase()+' '+a;return a};\nconst olHk=x=>")
js = must(js, "if(o.col==null)o.col='';", "if(o.col==null)o.col='';if(o.nw==null)o.nw='';if(o.sn==null){o.sn='';if(/bed\\s*spread/i.test(o.style||'')&&/quilt cover/i.test(o.arts||'')){o.arts=o.arts.replace(/quilt cover/i,'BED SPREAD');o.dims=String(o.dims||'').replace(/quilt cover(?==)/i,'BED SPREAD')}}")
js = must(js, "art:o.arts,q:o.q,avail:o.p||o.q", "art:o.arts,dim:o.dims||'',sn:o.sn||'',nw:o.nw||'',q:o.q,avail:o.p||o.q")
js = must(js, "art:x.art||'',prog:x.prog||'',src:x.src||'mn'}", "art:x.art||'',dim:x.dim||'',sn:x.sn||'',nw:x.nw||'',prog:x.prog||'',src:x.src||'mn'}")
js = must(js, "POMS(i,it.id).map((p,pi)=>`<tr><td>${esc(p[0])}</td><td><input inputmode=\"decimal\" class=\"stdi\" value=\"${p[1]}\"", "POMS(i,it.id).map((p,pi,PA)=>`${_yqPg(PA,pi)}<tr><td>${esc(yqPn(p[0]))}</td><td><input inputmode=\"decimal\" class=\"stdi\" value=\"${yqStd(p[1])}\" placeholder=\"spec\"")
js = must(js, "r.P.map((p,pi)=>`<tr><td>${esc(p[0])}</td><td class=\"c\" style=\"white-space:nowrap\">", "r.P.map((p,pi,PA)=>`${_yqPg(PA,pi)}<tr><td>${esc(yqPn(p[0]))}</td><td class=\"c\" style=\"white-space:nowrap\">")
js = must(js, "${r.M.map((p,x)=>`<tr><td>${esc(p[0])}</td>", "${r.M.map((p,x,PA)=>`${_yqPg(PA,x)}<tr><td>${esc(yqPn(p[0]))}</td>")
js = must(js, "POMS(i,x.id).map(p=>`<tr><td>${esc(p[0])}</td><td class=\"num\">${p[1]}</td>", "POMS(i,x.id).map((p,pi,PA)=>`${_yqPg(PA,pi,3)}<tr><td>${esc(yqPn(p[0]))}</td><td class=\"num\">${yqStd(p[1])||'—'}</td>")
# 25 Dec 2026: the photo a person set on YQI shows beside their name on comments and in their own profile here
js = must(js, "<div class=\"cmt-i${c.role==='Inspector'?' ins':''}\"><b>${esc(c.by)} <small>", "<div class=\"cmt-i${c.role==='Inspector'?' ins':''}\"><b>${_yqAvS(c.by)}${esc(c.by)} <small>")
js = must(js, "${me.photo?`<img src=\"${esc(me.photo)}\" alt=\"My photo\">`", "${_yqMeP(me)?`<img src=\"${esc(_yqMeP(me))}\" alt=\"My photo\">`")
# camera scanner: first QR or Barcode; barcode reads only on the red line, and a carton that stops on the line is read once
js = must(js, "CS.det=new BarcodeDetector({formats:CSF.filter(f=>sup.includes(f))})", "CS.det=new BarcodeDetector({formats:csFm().filter(f=>sup.includes(f))})")
js = must(js, "const R=await CS.det.detect(v);", "const R=csOnLine(await CS.det.detect(v),v);")
js = must(js, "if(!last||now-last>700)", "if(!last||now-last>(CS.kind==='bc'?1200:700))")
js = must(js, "d.id='csc';d.className='csc';", "d.id='csc';d.className='csc '+(CS.kind==='qr'?'k-qr':'k-bc');")
js = must(js, "<div class=\"csc-frame\"></div>", "<div class=\"csc-frame\"><i class=\"csc-red\" aria-hidden=\"true\"></i></div><div class=\"csc-hint\">${CS.kind==='qr'?'Hold the QR code inside the square':'Pass the barcode over the red line'}</div>")
js = must(js, "+' · Barcode + QR';", "+' · '+(CS.kind==='qr'?'QR code':'Barcode');")
# a photo taken during an inspection opens big when tapped, until the report is submitted (phone and PC)
js = must(js, "return i&&isMobDev()&&!['Completed','Aborted'].includes(i.status)?i:null", "return i&&!['Completed','Aborted'].includes(i.status)?i:null")
js = must(js, "<span>Draw on the photo to mark the defect</span>", "<span>Check the photo. Draw on it to mark the defect</span>")

# ---------- YQI only (22 Dec 2026): no bell, brand, logo or address of any other app; messages show in YQI's own design
i0 = js.index("function ntfPaint(){"); i1 = js.index("b.classList.toggle('has',!!n)}", i0) + len("b.classList.toggle('has',!!n)}")
js = js[:i0] + "function ntfPaint(){try{if(_yqO.onNtf)_yqO.onNtf(ME?ntfUnread():0)}catch(e){}}" + js[i1:]
# QR codes on reports and release notes open YQI's own page (qr.html), not the old app
js = must(js, "const relUrl=R=>location.origin+'/qa/?r='+R.tok;", "const relUrl=R=>location.origin+'/qr?t='+R.tok;")
js = must(js, "QR.svg(location.origin+'/qa/?r='+t,sz)", "QR.svg(location.origin+'/qr?t='+t,sz)")
js = must(js, 'href="/qa/developers"', 'href="/developers"', 2)
js = must(js, "location.origin+'/qa/developers'", "window.location.origin+'/developers'")
js = must(js, "const ivUrl=t=>window.YQJOINURL?YQJOINURL(t):location.origin+'/qa/#join-'+t;", "const ivUrl=t=>window.YQJOINURL?YQJOINURL(t):'';")
js = must(js, "lk=`${location.origin}/qa/#report-${i.id}`", "lk=`${window.YQSRV||window.location.origin}/`")
js = js.replace('src="/qa/icon-l2-96.png"', 'src="icon-192.png"').replace('src="/qa/mark-dark.png"', 'src="icon-192.png"')

# the app is English; only the Guide has a language button (English, Roman Urdu and 19 more, texts from /api/gt)
js = must(js, "L2=a=>Array.isArray(a)?a[LG()==='ur'&&/^#guide/.test(location.hash||'')?1:0]:a;", "GTM={},gdOn=()=>S.gdl||/^#guide/.test(location.hash||''),L2=a=>{const p=Array.isArray(a),e=p?a[0]:a;if(!gdOn())return e;const l=LG();return l==='en'?e:l==='ur'?(p?a[1]:e):(GTM[l]||{})[e]||e};")
i = js.index("const langB=()=>"); k = js.index("\n", i)
js = js[:i] + """const langB=()=>{if(!gdOn())return'';const L=window.YQGTL?YQGTL():[['en','English'],['ur','Roman Urdu']],l=LG();return`<label class="nxgl"><span aria-hidden="true">🌐</span><select data-glang aria-label="Language of the guide">${L.map(([a,b])=>`<option value="${a}"${a===l?' selected':''}>${b}</option>`).join('')}</select></label>${S.glm?`<span class="muted" role="status">${esc(S.glm)}</span>`:''}`};
const gdAll=()=>{const s=new Set(['Guide','What the words mean',...GDX]),add=a=>s.add(Array.isArray(a)?a[0]:a);Object.values(GD).forEach(g=>{add(g[0]);g[1].forEach(([,t,L])=>{add(t);L.forEach(add)})});GLO.forEach(([,b])=>add(b));return[...s]},GDX=['Show this to new people. Every job is explained with a sketch.','Print'];
const gdAgain=()=>{if($('#dlg').open&&S.hlp){$('#dlg').close();S.hlp()}else if(/^#guide/.test(location.hash||''))render()};
async function gdLoad(){const l=LG();S.glm='';if(l==='en'||l==='ur'||GTM[l]||!window.YQGTX)return;S.glm='Loading…';gdAgain();try{GTM[l]=await YQGTX(l,gdAll());S.glm=''}catch(e){S.glm=e&&e.message==='not ready'?'This language is not ready yet. Try again in a few minutes.':'This language could not be loaded. Check the internet.'}gdAgain()}
document.addEventListener('change',e=>{const t=e.target;if(!t.matches||!t.matches('[data-glang]'))return;try{localStorage.setItem('yqiLang',t.value)}catch{}S.glm='';gdAgain();gdLoad()});""" + js[k:]
js = must(js, "S.hlp=()=>dlg(guideBody(true)+", "S.hlp=()=>{S.gdl=1;const gb=guideBody(true);S.gdl=0;return dlg(gb+")
i = js.index("S.hlp=()=>{S.gdl=1;"); e0 = js.index(");", js.index("dlg(gb+", i)); js = js[:e0+1] + "}" + js[e0+1:]
js = must(js, "const guideBody=m=>{const k=S.gt||'all',G=GD[k]||GD.all;return`", "const guideBody=m=>{const k=S.gt||'all',G=GD[k]||GD.all;if(!['en','ur'].includes(LG())&&!GTM[LG()]&&!S.glm)setTimeout(gdLoad,0);return`<div dir=\"${/^(ur-Arab|ar|fa)$/.test(LG())?'rtl':'ltr'}\">")
js = must(js, "${m?'Guide':esc(G[0])}</h2>", "${m?esc(L2('Guide')):esc(L2(G[0]))}</h2>")
js = must(js, "data-gt=\"${a}\">${b[0]}</button>", "data-gt=\"${a}\">${esc(L2(b[0]))}</button>")
js = must(js, "${LG()==='ur'?'Lafzon ka matlab':'What the words mean'}", "${esc(L2(['What the words mean','Lafzon ka matlab']))}")
js = must(js, "<div class=\"top nobar\"><div><h1>Guide</h1><p>Show this to new people. Every job is explained with a sketch.</p></div><button class=\"btn\" data-print>Print</button></div>${guideBody()}", "<div class=\"top nobar\"><div><h1>${esc(L2('Guide'))}</h1><p>${esc(L2(['Show this to new people. Every job is explained with a sketch.','Naye logon ko yeh dikhayein. Har kaam tasveer ke saath samjhaya hai.']))}</p></div><button class=\"btn\" data-print>${esc(L2('Print'))}</button></div>${guideBody()}")
i = js.index("const guideBody=m=>"); k = js.index("\n", i); ln = js[i:k]; assert ln.endswith("`:''}`};"), ln[-40:]
js = js[:i] + ln[:-3] + "</div>`};" + js[k:]

# ---------- release note only with FRI, Re-FRI and Pre-final (PFRI) (Hamza, 22 Dec 2026). A note made before this stays as it was.
js = must(js, "const relOK=i=>!!(i&&i.rel&&!i.rel.cancel&&i.status==='Completed'&&!i.deleted&&(i.result||evalIns(i).overall)==='Pass');",
          "const REL_T=['FRI','RFRI','PFRI'],REL_CUT=Date.UTC(2026,11,22,21,0);const relT=i=>!!i&&(REL_T.includes(String(i.type||'').toUpperCase())||!!(i.rel&&i.rel.at&&i.rel.at<REL_CUT));window.yqRelType=relT;const relOK=i=>!!(i&&relT(i)&&i.rel&&!i.rel.cancel&&i.status==='Completed'&&!i.deleted&&(i.result||evalIns(i).overall)==='Pass');")
js = must(js, "${i.status==='Completed'&&(i.result||evalIns(i).overall)==='Pass'&&relSee()&&(relCan()||(i.rel&&!i.rel.cancel))?",
          "${i.status==='Completed'&&(i.result||evalIns(i).overall)==='Pass'&&relSee()&&relT(i)&&(relCan()||(i.rel&&!i.rel.cancel))?")
js = must(js, "if(!pass)return top+'<div class=\"card empty\">A release note is made only when the inspection is completed and passed.</div>';",
          "if(!relT(i))return top+'<div class=\"card empty\">A release note is made only for FRI, Re-FRI and Pre-final (PFRI) inspections.</div>';if(!pass)return top+'<div class=\"card empty\">A release note is made only when the inspection is completed and passed.</div>';")
js = must(js, "${i.rel&&!i.rel.cancel?`<a class=\"btn sm pri\" href=\"#rel-${esc(i.id)}\">Release note", "${i.rel&&!i.rel.cancel&&relT(i)?`<a class=\"btn sm pri\" href=\"#rel-${esc(i.id)}\">Release note", 3)
js = must(js, "<td>${i.rel&&!i.rel.cancel?esc(i.rel.no):'—'}</td>", "<td>${i.rel&&!i.rel.cancel&&relT(i)?esc(i.rel.no):'—'}</td>")

# ---------- general changes: the page is YQI's, the QA part is _yqR
# 24 Dec 2026: "Preview as" a role happens right here inside YQI (no frame with a second copy of the QA app):
# the screens redraw as that role, nothing is saved, and Close puts back exactly what was there before
js = must(js, """ if(d.vasx!==undefined){const o=document.getElementById('vasov');if(o)o.remove();document.body.style.overflow='';return}
 if(d.vas){const k=d.vas,r=ROLES[k]||{},mob=!!r.field;const o=document.createElement('div');o.id='vasov';o.innerHTML=`<div class="vas-bar"><b>Preview as ${esc(r.name||k)}</b><span>${mob?'📱 Phone view':'💻 PC view'} · your own data · nothing you do here is saved</span><button type="button" class="btn sm" data-vasx>Close preview</button></div><div class="vas-st ${mob?'mob':''}"><iframe title="Preview as ${esc(r.name||k)}" src="/qa/?vas=${encodeURIComponent(k)}#${mob?'mobile':'dashboard'}"></iframe></div>`;document.body.appendChild(o);document.body.style.overflow='hidden'}},true);""",
 """ if(d.vasx!==undefined){vasEnd();return}  if(d.vas){vasStart(d.vas)}},true);""")
js = must(js, """function vasApply(){if(!VASQ||!ME||window.top===window)return;if(!VAS){if(ME.role!=='admin'||!ROLES[VASQ])return;VAS=VASQ;VAM=!!ROLES[VAS].field;document.body.classList.add('vas')}if(ME.role!==VAS)ME={...ME,role:VAS}}
const _render86=render;render=function(){try{vasApply()}catch(e){}return _render86.apply(this,arguments)};""",
 """let VAS0=null; /* 24 Dec 2026: Preview as a role happens right here inside YQI (no frame): the screens redraw as that role, nothing is saved, Close puts back exactly what was there */
function vasStart(k){if(VAS||!ME||ME.role!=='admin'||!ROLES[k])return;const r=ROLES[k]||{};VAS0={ME,h:location.hash,D:JSON.stringify({INS,CAPAS,POS,X,USERS})};VAS=k;VAM=!!r.field;ME={...ME,role:k};_yqR.classList.add('vas');_yqR.classList.toggle('vasm',VAM);const o=document.createElement('div');o.id='vasov';o.innerHTML=`<b>Preview as ${esc(r.name||k)}</b><span>${VAM?'📱 Phone view':'💻 PC view'} · your own data · nothing you do here is saved</span><button type="button" class="btn sm" data-vasx>Close preview</button>`;_yqR.prepend(o);location.hash=VAM?'#mobile':'#dashboard';render()}
function vasEnd(){if(!VAS0)return;const o=document.getElementById('vasov');if(o)o.remove();const d=JSON.parse(VAS0.D);INS=d.INS;CAPAS=d.CAPAS;POS=d.POS;X=d.X;USERS=d.USERS;ME=VAS0.ME;const h=VAS0.h;VAS0=null;VAS='';VAM=false;_yqR.classList.remove('vas','vasm');location.hash=h||'#dashboard';render()}""")
js = must(js, "const $=s=>document.querySelector(s);", "const $=s=>_yqR.querySelector(s);")
js = js.replace("document.getElementById(", "_yqID(")
js = js.replace("document.querySelectorAll(", "_yqR.querySelectorAll(")
js = js.replace("document.querySelector(", "_yqR.querySelector(")
js = js.replace("document.body.classList", "_yqR.classList")
js = js.replace("document.body.appendChild(", "_yqR.appendChild(")
js = js.replace("getComputedStyle(document.body)", "getComputedStyle(_yqR)")
js = js.replace(".observe(document.body,", ".observe(_yqR,")
js = js.replace("document.documentElement", "_yqZ")
js = js.replace("document.title=", "_yqZ.title=")
js = js.replace("document.addEventListener(", "_yqON(")
js = js.replace("document.activeElement", "(_yqSR.activeElement||document.activeElement)")
js = must(js, "l.href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';document.head.appendChild(l);", "l.href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';_yqSR.appendChild(l);")
# 23 Dec 2026, Label check v2: the reader lcx.js is found from the main page's <script src=qa1.js> and its CSS id is looked up in the page
js = must(js, "const me=_yqR.querySelector('script[src*=\"qa1.js\"]')", "const me=document.querySelector('script[src*=\"qa1.js\"]')")
js = must(js, "const lxCss=()=>{if(_yqID('lxcss'))return;", "const lxCss=()=>{if(document.getElementById('lxcss'))return;")
left = [k for k in ("document.addEventListener", "window.addEventListener('hashchange'", "localStorage.getItem('yqiTok')") if k in js]
if left: raise SystemExit("qa_mount: still there: %r" % left)

PRE = r"""
const _yqZ={classList:_yqR.classList,style:{},dataset:{},title:''};
let _yqH='';const _yqHC=[];
const location={get hash(){return _yqH},set hash(v){v=String(v==null?'':v);if(v&&v[0]!=='#')v='#'+v;if(v==='#')v='';if(v===_yqH)return;_yqH=v;setTimeout(()=>{for(const f of _yqHC){try{f()}catch(e){console.error(e)}}},0)},
 get search(){return _yqO&&_yqO.pub?'?r='+_yqO.pub:''},get pathname(){return '/qa/'},get origin(){return window.YQSRV||window.location.origin},get protocol(){return window.location.protocol},get host(){return this.origin.replace(/^https?:\/\//,'')},get href(){return this.origin+'/qa/'+_yqH},
 reload(){if(_yqO.reload)_yqO.reload()}};
const history={replaceState(s,t,u){u=String(u==null?'':u);const i=u.indexOf('#');_yqH=i>=0?u.slice(i):''},pushState(s,t,u){this.replaceState(s,t,u)},back(){},get state(){return null}};
if(window.YQSRV){_yqSR.addEventListener('error',e=>{const t=e.target,s=t&&t.getAttribute&&t.getAttribute('src')||'';if(s.startsWith('/qa/'))t.setAttribute('src',window.YQSRV+s)},true);_yqSR.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="/qa/"]');if(a)a.setAttribute('href',window.YQSRV+a.getAttribute('href'))},true)}
const _yqID=id=>{try{return _yqR.querySelector('#'+window.CSS.escape(id))}catch(e){return null}};
const _yqVIS=()=>_yqR.isConnected&&_yqR.offsetParent!==null;
const _yqOFF=[];
function _yqON(t,f,o){const d=t==='visibilitychange'||t==='online'||t==='offline'||t==='selectionchange',on=d?document:_yqSR,g=function(e){if(!_yqR.isConnected)return;return f.call(this,e)};on.addEventListener(t,g,o);_yqOFF.push([on,t,g,o])}
function _yqTOP(){let p=_yqR.parentElement;while(p&&p!==document.body){const s=getComputedStyle(p).overflowY;if((s==='auto'||s==='scroll')&&p.scrollHeight>p.clientHeight){p.scrollTop=0;return}p=p.parentElement}window.scrollTo(0,0)}
function _yqPRINT(){document.body.classList.add('yqaprint');_yqR.classList.add('yqprint');setTimeout(()=>{window.print();setTimeout(()=>{document.body.classList.remove('yqaprint');_yqR.classList.remove('yqprint')},300)},30)}
function _yqDone(k,x){try{if(k==='ins'&&x&&x.status==='Completed'&&_yqO.onDone)_yqO.onDone(JSON.parse(JSON.stringify({id:x.id,no:x.no,type:x.type,result:x.result,client:x.client,po:x.po,style:x.style,line:x.line,inspector:x.inspector,done:x.done,dummy:x.dummy})))}catch(e){}}
let _yqrel=0;function _yqREL(){const n=Date.now();if(n-_yqrel<20000||!_yqO.relogin)return;_yqrel=n;_yqO.relogin()}
_yqR.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a||!_yqR.contains(a)||a.target==='_blank'||a.hasAttribute('download'))return;e.preventDefault();const v=a.getAttribute('href');if(v&&v!=='#')location.hash=v},false);
"""

LOOK = open(os.path.join(ROOT, "tools", "qa_look.js"), encoding="utf-8").read()   # the YQI look: own pages and menus, edited there
LOOKCSS = open(os.path.join(ROOT, "tools", "qa_look.css"), encoding="utf-8").read()
POST = r"""
V.login=m=>'<div class="card" style="margin:24px;text-align:center">'+(m?esc(m):'Opening QA…')+'</div>';lgInit=function(){};
(function prune(L){for(let i=L.length-1;i>=0;i--){const n=L[i];if(_yqO.drop&&_yqO.drop.includes(n[0]))L.splice(i,1);else if(Array.isArray(n[3]))prune(n[3])}})(TREE);
_yqO.setToken=t=>{TOKEN=t};_yqO.go=h=>{location.hash=h};_yqO.render=()=>render();_yqO.hash=()=>_yqH;
_yqO.reboot=async()=>{try{const b=await api('/boot');SYNC.online=true;SYNC.err='';loadData(b,true);await saveCache();startApp();flush()}catch(e){SYNC.online=false;paintSync()}};
_yqO.stop=()=>{for(const [on,t,g,o] of _yqOFF)on.removeEventListener(t,g,o)};
/* 25 Dec 2026: changes and label checks on this device not sent yet, for the host's Sign out warning */
_yqO.unsent=()=>(OUT.length||0)+(LXQ.length||0);
_yqO.data=()=>({me:ME,ins:INS.filter(i=>!i.deleted),roles:ROLES,online:SYNC.online,pending:SYNC.pending||0,can:{bc:!!ME&&apBC(),rp:!!ME&&apRP(),prod:!!ME&&apProd(),sha:isLeadMe(),shT:isLeadMe()?shTodayN():0},types:TYPES,role:ME?roleName(ME.role):''});
_yqO.start=id=>{const i=byId(id);if(!i||!ME)return;S.m=S.m||{scr:'list',tab:'jobs',user:ME.name,range:'week'};if(['Assigned','Released'].includes(i.status)){if(!i.data.cqp)i.data.cqp=cqpLive(i);i.status='In progress';i.log.push(['Started on mobile',ds(today)])}S.run=i.id;S.step=0;S.m.scr='run';S.m.tab='jobs';trackStart(i);if(_yqH!=='#mobile')location.hash='#mobile';else render()};
_yqO.list=()=>{if(S.m){S.m.scr='list';S.m.tab='jobs'}if(_yqH!=='#mobile')location.hash='#mobile';else render()};
_yqO.sync=()=>{try{flush();pull()}catch(e){}};
/* 26 Dec 2026: a pre-production alert's \"I will do it\" opens #ppgo: that inspection (PPM, SE, AC, TR), filled from the order of one of its YTMs (or what YQI knows of it, window.__yqPPgo) */
_yqHC.unshift(()=>{if(location.hash!=='#ppgo')return;const g=window.__yqPPgo;window.__yqPPgo=null;if(!g||!TYPES[g.k]){/* 28 Dec 2026: an old #ppgo step (Back) goes one step further back, never into New inspection */nxBk=true;location.hash=NXB.pop()||(typeof bkHome==='function'?bkHome():'#dashboard');return}let o=null;for(const y of g.ys||[]){try{o=nxFind(String(y))}catch(e){o=null}if(o)break}if(!o||o.ol){/* 28 Dec 2026: no booked order yet: start Create on the YTM itself (as if typed), so customer, unit and lines come from QA's own One Liner; waits a little for the One Liner to load */const y0=String((g.ys||[])[0]||(g.p&&g.p.po)||'');if(y0){let n=0;const go=()=>{if(!OL.data&&n++<30){if(n===1)try{olLoad()}catch(e){}setTimeout(go,200);return}let hit=[];try{hit=OL.data?ciYL(y0):[]}catch(e){hit=[]}if(!hit.length){nxHand(g.k,o||g.p);return}S.ci=Object.assign(CI0(),{type:g.k,ytm:y0});ciSave();location.hash='#create'};go();return}}nxHand(g.k,o||g.p)});
_yqO.who=n=>{const u=USERS.find(x=>x.name===n);return u?String(u.yqi||u.email||(/@/.test(u.username||'')?u.username:'')).toLowerCase():''};
{const _pn0=persistNow,_ntd={};persistNow=async function(){try{if(_yqO.onAssign&&ME&&!VAS){const L=[];for(const i of INS){if(i.deleted||!i.inspector||i.inspector===ME.name||!['Assigned','Released'].includes(i.status))continue;const s=SNAP['ins:'+i.id];if(!s&&_yqH==='#mobile')continue;let o=null;try{o=s?JSON.parse(s):null}catch(e){}const k=i.id+'|'+i.inspector+'|'+i.type;if(_ntd[k]||(o&&o.inspector===i.inspector&&o.type===i.type&&['Assigned','Released'].includes(o.status)))continue;_ntd[k]=1;L.push({chg:!!(o&&o.inspector===i.inspector&&o.type!==i.type&&['Assigned','Released'].includes(o.status)),id:i.id,no:i.no||'',type:i.type,client:i.client||'',po:i.po||'',date:i.date||'',inspector:i.inspector,email:_yqO.who(i.inspector)})}if(L.length)_yqO.onAssign(L)}}catch(e){}return _pn0.apply(this,arguments)}}
{const _rn0=render;render=function(){const r=_rn0.apply(this,arguments);try{if(_yqO.onRender)_yqO.onRender({hash:_yqH,scr:S.m&&S.m.scr,tab:S.m&&S.m.tab,me:!!ME})}catch(e){}return r}}
{const _r2=render;let _rt=0,_chg=0;const fk=()=>{const a=_yqSR.activeElement;if(!a||!/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)||/^(file|checkbox|radio|button|submit)$/i.test(a.type||''))return null;const at=[...a.attributes].filter(x=>/^data-/.test(x.name)||x.name==='id'||x.name==='name').map(x=>'['+x.name+'="'+CSS.escape(x.value)+'"]').join('');if(!at)return null;let s=null,e=null;try{s=a.selectionStart;e=a.selectionEnd}catch(x){}return{q:a.tagName.toLowerCase()+at,s,e}};
render=function(){const run=_yqH==='#mobile'&&S.m&&S.m.scr==='run';if(run&&_chg){clearTimeout(_rt);_rt=setTimeout(()=>render(),80);return}const k=run?fk():null,mb=_yqR.querySelector('.mbody'),sc=mb?mb.scrollTop:0;const r=_r2.apply(this,arguments);if(run){if(k){const n=_yqR.querySelector(k.q);if(n&&n!==_yqSR.activeElement){try{n.focus({preventScroll:true});if(k.s!=null)n.setSelectionRange(k.s,k.e)}catch(x){}}}const m2=_yqR.querySelector('.mbody');if(m2&&m2.scrollTop!==sc)m2.scrollTop=sc}return r};
_yqR.addEventListener('change',()=>{_chg=1;setTimeout(()=>{_chg=0},0)},true)}
{const _lo0=logout;logout=async function(silent){if(!silent&&_yqO.signOut){if(OUT.length&&!confirm(OUT.length+' changes are not uploaded yet. Log out anyway? They stay on this device.'))return;try{if(ME&&OUT.length)await kvSet('hold:'+ME.id,{INS,CAPAS,POS,X,OUT})}catch(e){}_yqO.signOut();return}return _lo0.apply(this,arguments)}}
"""

js = js.strip()
assert js.startswith("{") and js.endswith("}")
body = js[1:-1].rstrip()
if not body.endswith("boot();"): raise SystemExit("qa_mount: app does not end with boot()")
body = body[:-len("boot();")] + POST + LOOK + "boot();\n"

# ---------- markup: the QA shell without its own brand / profile / login
SHELL = ('<div class="shell"><aside class="rail" aria-label="QA menu"><nav class="nav" id="nav"></nav><div class="syncb" id="syncb"></div>'
         '<span hidden id="wname"></span><span hidden id="wav"></span><span hidden id="wrole"></span></aside>'
         '<main id="view" tabindex="-1"></main></div><div class="toast" id="toast" role="status" aria-live="polite"></div>'
         '<dialog id="dlg"><div class="dlg" id="dlgb"></div></dialog>')

# ---------- css: scoped to .yqa
noscr = re.sub(r"<script>[\s\S]*?</script>", "", h)
css_src = "\n".join(re.findall(r"<style[^>]*>([\s\S]*?)</style>", noscr))
css, kf = qa_css.scope(css_src)
# YQI's type: Manrope everywhere (QA used Fraunces / Instrument Sans for headings)
css = re.sub(r'"?Fraunces"?(,\s*Georgia)?(,\s*serif)?', "Manrope,system-ui,sans-serif", css)
css = re.sub(r'"Instrument Sans"', "Manrope", css)
css = css.replace("url(/qa/mark-light.png)", "url(icon-192.png)").replace("url(/qa/mark-dark.png)", "url(icon-192.png)").replace("url(/qa/icon-l2-96.png)", "url(icon-192.png)")
css = css.replace("background-image:radial-gradient(900px 500px at 100% -10%,", "background-image:none;--qa-bg0:radial-gradient(900px 500px at 100% -10%,")
# preview-as is now a bar at the top of the QA screens (it was a dark cover with a frame)
css = must(css, ".yqa #vasov{position:fixed;inset:0;z-index:9999;background:rgba(10,20,15,.72);display:flex;flex-direction:column}", ".yqa #vasov{position:sticky;top:0;z-index:40;display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:9px 14px;background:#fff3d6;color:#5a4100;border-bottom:1px solid #f0d58a;font-size:13px}.yqa #vasov span{opacity:.85}.yqa #vasov .btn{margin-left:auto}.yqa.vasm #view{max-width:440px;margin:0 auto}")
# the keyframe names are global: rename where the app sets them from script too
for k in kf:
    body = re.sub(r"(animation(?:Name)?\s*[:=]\s*['\"`][^'\"`]*?)(?<![\w-])%s(?![\w-])" % re.escape(k), r"\1qa-" + k, body)
EXTRA = r"""
.yqa{height:auto!important;min-height:calc(100vh - 140px);position:relative;isolation:isolate;background:transparent!important;background-image:none!important}
.yqa .rail{background:var(--card);border:1px solid var(--line)!important;border-radius:18px;box-shadow:0 10px 30px -22px rgba(20,40,10,.45)}
.yqa .shell{gap:16px}
.yqa:not(.axsOn) a[href="#axs"]{display:none!important}
.yqa:is(.axsOn,.stOn) .rail{display:none!important}.yqa:is(.axsOn,.stOn) .shell{grid-template-columns:minmax(0,1fr)!important;display:block!important}.yqa.stOn,.yqa.stOn .shell{min-height:0!important}.yqa.stOn #view{padding:0!important}
.yqa .shell{min-height:calc(100vh - 140px)}
.yqa .rail{height:calc(100vh - 140px);top:0}
.yqa .brand,.yqa .who,.yqa #whob{display:none!important}
.yqa .toast{position:fixed}
@media(max-width:860px){.yqa{min-height:0;border-radius:0}.yqa .shell{min-height:0}.yqa .rail{height:auto}}
@media print{.yqa.yqprint{min-height:0;overflow:visible;border-radius:0}}
"""
# the PC pages use the same letters as YQI's own pages (Inter, headings Inter Tight)
for x, y in ((".yqa:not(.insp) .shell,.yqa:not(.insp) .shell *{font-family:Manrope,system-ui,sans-serif!important}", ".yqa:not(.insp) .shell,.yqa:not(.insp) .shell *{font-family:Inter,Manrope,system-ui,sans-serif!important}"),
             (".yqa:not(.insp) .shell .brand b{font-family:Manrope,system-ui,sans-serif!important}", '.yqa:not(.insp) .shell .brand b{font-family:"Inter Tight",Inter,Manrope,system-ui,sans-serif!important}')):
    css = must(css, x, y)
HOSTCSS = ".yqa-host{display:block}.yqa-host.yqa-fs{position:fixed!important;inset:0!important;width:100%!important;height:100%!important;overflow:auto!important;z-index:99998;background:#f4f7f1}.yqa-host:fullscreen{overflow:auto}@media print{body.yqaprint *{visibility:hidden!important}body.yqaprint .yqa-host{visibility:visible!important;position:absolute!important;left:0!important;top:0!important;width:100%!important;z-index:99999}}"
FONTS = "https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=IBM+Plex+Mono:wght@500;600&family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Instrument+Sans:wght@400;500;600;700&family=Inter:wght@400;500;600;700;800&family=Inter+Tight:wght@600;700;800&display=swap"

# ---------- 2 Jan 2027 (Hamza): tolerance with its own plus and minus (yqOO, yqTS ... in qa_look.js), and editing without waiting ----------
body = must(body, "mN++;if(Math.abs(+v.v)>v.t)mOut++", "mN++;if(yqOO(v.v,v))mOut++")
body = must(body, "(arr[pi*n+k]={v:'',t:p[2]});if(c.v==='')c.t=p[2];const cls=c.v===''?'':Math.abs(+c.v)>p[2]?'out':'ok'", "(arr[pi*n+k]=yqTc({v:''},p));if(c.v==='')yqTc(c,p);const cls=c.v===''?'':yqOO(c.v,null,p)?'out':'ok'")
body = must(body, '<td><input inputmode="decimal" class="stdi" value="${p[2]}" data-pom="${it.id}:${pi}:2"', '<td><input class="stdi" value="${yqTI(p)}" data-pom="${it.id}:${pi}:2"')
body = must(body, "if(c.some(x=>Math.abs(+x.v)>x.t))out++", "if(c.some(x=>yqOO(x.v,x)))out++")
body = must(body, "if(z.some(x=>Math.abs(+x.v)>x.t))out++", "if(z.some(x=>yqOO(x.v,x)))out++")
body = must(body, "Math.abs(+y)>(x.t??p[2])?' no':''", "yqOO(y,x,p)?' no':''")
body = must(body, "Math.abs(+y)>(c.t??p[2])?'no':''", "yqOO(y,c,p)?'no':''")
body = must(body, "(+${p[2]}, -${p[2]})</td>", "${yqTS(p)}</td>")
body = must(body, '<td class="c">±${p[2]}</td>', '<td class="c">${yqTL(p)}</td>')
body = must(body, "v=parseFloat(t.value.replace(',','.'));if(!(v>=0)){toast('Write a number');render();return}const P=ii.data.pom||(ii.data.pom={});P[id]=P[id]||POMS(ii,id).map(x=>[...x]);P[id][pi][f]=v;if(f===2){const n=evalIns(ii).ms.sample;(ii.data.meas[id]||[]).forEach((c,ix)=>{if(c&&Math.floor(ix/n)===pi)c.t=v})}", "v=parseFloat(t.value.replace(',','.'));if(f===2?!yqTP(t.value):!(v>=0)){toast(f===2?'Write the tolerance like 1 or +2 -1':'Write a number');render();return}const P=ii.data.pom||(ii.data.pom={});P[id]=P[id]||POMS(ii,id).map(x=>[...x]);if(f===2)yqTSet(P[id][pi],t.value);else P[id][pi][f]=v;if(f===2){const n=evalIns(ii).ms.sample;(ii.data.meas[id]||[]).forEach((c,ix)=>{if(c&&Math.floor(ix/n)===pi)yqTc(c,P[id][pi])})}")
# nothing stored changes on these pages before Save / Create, so drawing them does not go through every record
body = must(body, "if(mb1)mb1.scrollTop=sc0;persistSoon();", "if(mb1)mb1.scrollTop=sc0;if(!/^#(correct|create|new)\\b/.test(location.hash||''))persistSoon();")
# looking for changes: in small pieces (the page never stops), the copy on the device is written only when something changed
body = must(body, "async function persistNow(){if(!ME||VAS)return;let ch=0;for(const [k,id,x] of recList()){const key=k+':'+id,j=JSON.stringify(x);", "let _pnB=0,_pnA=0,_pnS=0;async function persistNow(){if(!ME||VAS)return;if(_pnB){_pnA=1;return}_pnB=1;try{do{_pnA=0;await _pnRun()}while(_pnA)}finally{_pnB=0}}\nasync function _pnRun(){let ch=0,_t=performance.now();const _L=recList(),_r=S.run?_L.findIndex(z=>z[0]==='ins'&&z[1]===S.run):-1;if(_r>0)_L.unshift(_L.splice(_r,1)[0]);for(const [k,id,x] of _L){if(performance.now()-_t>14){await new Promise(r=>setTimeout(r,0));_t=performance.now();if(!ME)return}const key=k+':'+id,j=JSON.stringify(x);")
body = must(body, "await outAdd(key);ch++}}await saveCache();if(ch||OUT.length)flush();paintSync()}", "await outAdd(key);ch++}}if(ch||Date.now()-_pnS>3e5){_pnS=Date.now();await saveCache()}if(ch||OUT.length)flush();paintSync()}")

out = ("/* YQI · QA inspections inside YQI. Built by tools/qa_mount.py — do not edit here. */\n"
       "(function(){\n"
       "var YQACSS=" + json.dumps(css + EXTRA + LOOKCSS) + ";\nvar HOSTCSS=" + json.dumps(HOSTCSS) + ";\nvar SHELL=" + json.dumps(SHELL) + ";\nvar FONTS=" + json.dumps(FONTS) + ";\n"
       "window.yqQAStart=function(_yqH0,_yqO){\n"
       " if(!document.getElementById('yqaCss')){var st=document.createElement('style');st.id='yqaCss';st.textContent=HOSTCSS;document.head.appendChild(st);"
       "var ln=document.createElement('link');ln.rel='stylesheet';ln.href=FONTS;document.head.appendChild(ln);}\n"
       " _yqH0.classList.add('yqa-host');var _yqSR=_yqH0.shadowRoot||_yqH0.attachShadow({mode:'open'});_yqSR.innerHTML='<style>'+(window.YQSRV?YQACSS.replace(/url\\((.?)\\/qa\\//g,'url($1'+window.YQSRV+'/qa/'):YQACSS)+'</style><div class=\"yqa\">'+SHELL+'</div>';var _yqR=_yqSR.querySelector('.yqa');try{if(window.yqLogoWatch)window.yqLogoWatch(_yqSR)}catch(e){}\n"
       " var _yqTh=function(){_yqR.setAttribute('data-theme',document.documentElement.classList.contains('yqdk')?'dark':'light')};_yqTh();new MutationObserver(_yqTh).observe(document.documentElement,{attributes:true,attributeFilter:['class']});\n"
       + PRE + body + "\n};\n})();\n")
dst = os.path.join(ROOT, "stg", "qa1.js")
open(dst, "w", encoding="utf-8").write(out)
print("stg/qa1.js", round(len(out) / 1e6, 2), "MB · css", round(len(css) / 1e3), "KB ·", len(kf), "keyframes renamed")
