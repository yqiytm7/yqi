/* ---------- who is on the floor now (1 Jan 2027): the scans of the floor QR posters and the saved checks, from functions/api/at.js. PPL: stays of today {bi, fi, s: sections that fit, nm, r, a, z, l, n, how}, minutes of the day; z null = still there ---------- */
let PPL=null,PPQ=45,PPN=null;
// the clock of the people: the real time when the map is live, or when the checks on the map are of an earlier day (then T is the evening of that day, not now)
const ppLv=()=>!QD.td||live&&!PLAY&&T>=NOW,ppT=()=>ppLv()&&PPN?PPN.n+Math.floor((Date.now()-PPN.at)/6e4):T;
const ppAt=t=>(PPL||[]).filter(x=>x.a<=t&&(x.z==null||t<x.z)),ppOf=(bi,fi)=>ppAt(ppT()).filter(x=>(bi==null||x.bi===bi)&&(fi==null||x.fi===fi)),
// the section of this floor where the person stands; null when the floor has none that fits
ppS=x=>{const R=S.filter(o=>o.bi===x.bi&&o.fi===x.fi);return R.find(o=>x.s.includes(o.s))||(x.s.length?null:R[0]||null)},
ppQ=x=>ppT()-Math.max(x.l,x.a)>PPQ&&(x.z==null||ppT()<x.z),ppI=n=>E(String(n||'?').trim().split(/\s+/).map(z=>z[0]||'').join('').slice(0,2).toUpperCase()),ppR={qc:'QC',qa:'QA',st:'Staff'},
ppM='<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><circle cx="12" cy="7.500" r="4"/><path d="M4 20.500c0-4.200 3.600-7 8-7s8 2.800 8 7z"/></svg>',
ppB=(bi,fi)=>{const n=ppOf(bi,fi).length;return n?`<em class="ppn" title="${n} on the floor now">${ppM}${n}</em>`:''},
// in the profile: everybody who is here, with the time
ppH=(bi,fi)=>{const L=ppOf(bi,fi).sort((a,b)=>a.bi-b.bi||a.fi-b.fi||a.a-b.a),D=m=>m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'');return L.length?`<div class="ppl">${L.map(x=>{const o=ppS(x),q=ppQ(x),w=[fi==null?(bi==null?qBn(x.bi)+', ':'')+fn(B[x.bi][2][x.fi][0]):'',x.sn].filter(Boolean).join(', ');return`<${o?`button data-go="${o.id}"`:'div'} class="pp1 ${q?'q':''}"><i class="${x.r}">${ppI(x.nm)}</i><span><b>${E(x.nm)}</b><small>${[ppR[x.r]||'',E(w)].filter(Boolean).join(', ')}</small></span><span class="ppt"><b>${q?'Quiet':D(Math.max(0,ppT()-x.a))}</b><small>since ${hm(x.a)}${x.n?', '+x.n+(x.n>1?' checks':' check'):''}</small></span></${o?'button':'div'}>`}).join('')}</div>`:'<p class="no0">Nobody has scanned or checked here '+(ppLv()?'just now':'at this time')+'.</p>'},
ppSec=(bi,fi)=>PPL?sect('here','On the floor now',ppLv()?'live':'at '+hm(T),`<div id="qpp">${ppH(bi,fi)}</div>`):'',
// over the floor: the people beside the name of their section
ppL=o=>{const L=ppAt(ppT()).filter(x=>ppS(x)===o);return L.length?`<span class="ppr">${L.slice(0,4).map(x=>`<i class="${x.r}${ppQ(x)?' q':''}" title="${E(x.nm)}, since ${hm(x.a)}">${ppI(x.nm)}</i>`).join('')}${L.length>4?`<i>+${L.length-4}</i>`:''}<u>${E(L[0].nm.split(/\s+/)[0])}${L.length>1?' +'+(L.length-1):''}</u></span>`:''},
ppK=L=>L.map(x=>x.nm+x.a+(ppQ(x)?'q':'')).join();
const ppGet=()=>{if(!YB.ppl||PHO.zz||document.hidden)return;YB.ppl().then(r=>{if(!r)return;const k=JSON.stringify(r.L)+'|'+Math.floor(r.now/5);PPQ=r.quiet||45;if(k===ppGet.k)return;ppGet.k=k;const was=PPL==null;PPL=r.L;PPN={n:r.now,at:Date.now()};if(live&&!PLAY&&QD.td){NOW=Math.max(NOW,r.now);T=NOW}if(G3){if(qpOn()&&!BRF&&(RQ.tab==='o'||RQ.tab==='p')&&!JR&&!MV&&(was||!$('qpp')&&ppOf(Z,Z==null?null:B[Z][2].length===1?0:FLR).length))qpR(1);draw()}}).catch(()=>{})};
setTimeout(ppGet,2500);setInterval(ppGet,30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)ppGet()});
