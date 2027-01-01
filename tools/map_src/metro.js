/* ====================================================================================================
   The Quality Metro around the mill (1 Jan 2027): a real line, one station for every stop of YQI's Quality Metro.
   Every status, place and hold comes from YQI's own tracker (fmMetro in stg/app/02-home.js); nothing is judged here a second time.
   Row of an order: y YTM, cu customer, pg program, q pieces, S status of every stop (d done, f failed, b missed, old = old software,
   w waiting, na not needed, '' not yet), sp the stop where it stands, x 1 when it is on hold, h health, tr why it is on hold,
   n reports and d last day of every stop, bi fi its floor
   ==================================================================================================== */
const MT={st:[],L:[],m:new Map(),at:[],hd:[],up:0,err:0};
let MV=null; // what the panel shows of the metro: {k:'y',y} an order, {k:'s',i} a station, {k:'h'} all orders on hold
RQ.mt=lsG('yqfp_mt',1);tops();
const MPH={pre:['Pre-production','#8a5cf0'],qc:['QC floor','#1f9d57'],qa:['QA','#2f74e0'],sh:['Loading','#d98a0b']};
/* status of a stop: word, colour class, icon */
const MSX={d:['Done','g','ok'],f:['Failed','r','no'],b:['Missed','r','no'],old:['Done, old software','g','ok'],w:['Waiting','b',''],na:['Not needed yet','n',''],'':['Not yet','n','']};
const mtTake=q=>{if(!q||!q.st)return;MT.st=q.st;MT.L=q.L;MT.up=Date.now();MT.sample=q.sample;MT.m=new Map(q.L.map(o=>[qZ(o.y),o]));MT.at=q.st.map(()=>[]);MT.hd=q.st.map(()=>[]);MT.mi=q.st.map(()=>0);
 for(const o of q.L){(o.x?MT.hd:MT.at)[o.sp].push(o);o.S.forEach((v,i)=>{if(v==='b')MT.mi[i]++})}MT.hd.forEach(l=>l.sort((a,b)=>a.h-b.h||b.q-a.q));MT.at.forEach(l=>l.sort((a,b)=>b.q-a.q));MT.H=MT.hd.flat();
 if(MV&&MV.k==='y'&&!MT.m.has(qZ(MV.y)))MV=null;const one=!MT.go;MT.go=1;if(G3&&G3.phNm)G3.phNm();sdK='';sdH();if(G3&&G3.mx){G3.mx.upd();if(one&&Z==null&&!BRF&&!FLY)G3.focus(null);else if(MV)qpR(1)}};
const mtOn=()=>!!RQ.mt&&MT.L.length>0,mtOf=y=>mtOn()?MT.m.get(qZ(y)):null,mtN=i=>MT.at[i].length+MT.hd[i].length;
/* words of an order: where it stands, and why it does not move */
const mtSt=o=>{const v=o.S[o.sp],n=MT.st[o.sp][1];return o.x?(v==='f'?'Failed at '+n.toLowerCase():'On hold at '+n.toLowerCase()):v==='f'?'Failed at '+n.toLowerCase():'Waiting for '+n.toLowerCase()};
const mtWhy=o=>{const a=[];if(o.S[o.sp]==='f')a.push(`${MT.st[o.sp][1]} failed${o.d[o.sp]?' on '+qF(o.d[o.sp]):''} and nothing passed after it.`);if(o.x&&o.tr.length)a.push(...o.tr.filter(t=>!(a.length&&/^Last inspection failed/.test(t))).map(t=>t+'.'));return a};
const mtMis=o=>o.S.map((v,i)=>v==='b'?MT.st[i][1]:'').filter(Boolean);
const mtRow=o=>`<button class="zor" data-my="${E(o.y)}"><i class="${o.x?'r':'b'}"></i><span><b>${E(o.y)}</b><small>${E([o.cu,o.pg].filter(Boolean).join(', '))}</small></span><em>${o.x?E((o.S[o.sp]==='f'?'Failed':'On hold')):nf(o.q)+' pcs'}</em></button>`;
const mtRing=h=>`<div class="qr ${h>=85?'g':h>=70?'y':'r'}" style="--p:${h}" title="Product health of the Quality Metro"><b>${h}</b><small>Health</small></div>`;
/* the panel: an order on the line, a station, or everything on hold */
function mtR(el,keep){const v=MV,sc=$('qps'),y0=keep&&sc?sc.scrollTop:0;el.dataset.k='m';el.dataset.p='m';let top='',H='',nm='';const more=v.n||8,list=(L,t,s)=>L.length?sect('m'+t.slice(0,2),t,s,L.slice(0,more).map(mtRow).join('')+(L.length>more?`<button class="mr" data-mm>Show ${Math.min(20,L.length-more)} more</button>`:'')):'';
 if(v.k==='y'){const o=MT.m.get(qZ(v.y)),why=mtWhy(o),mis=mtMis(o),p=MPH[MT.st[o.sp][2]];nm='Order '+o.y;
  top=`<div class="qt"><div class="zoi ${o.x?'r':'g'}">${zI('trn',30,1.7)}</div><div class="qn"><small>Order (YTM)</small><h2>${E(o.y)}</h2><div class="u"><span>${E(o.cu)}</span><span class="pl ${o.x?'r':'b'}">${E(mtSt(o))}</span></div></div>${o.nk?mtRing(o.h):''}</div><div class="fct"><div><b>${nf(o.q)}</b> pieces</div>${o.pg?`<div>${E(o.pg)}</div>`:''}<button class="ds" data-mx>Close</button></div><div style="height:10px"></div>`;
  if(why.length)H+=`<section class="qx"><div class="zwy"><b>Red signal</b><p>${E(why.join(' '))}</p></div></section>`;
  if(mis.length)H+=`<section class="qx"><div class="zwy y"><b>${mis.length===1?'One stop was missed':mis.length+' stops were missed'}</b><p>${E(mis.join(', '))}. The order went on without ${mis.length===1?'it':'them'}.</p></div></section>`;
  H+=sect('ml','The line',`stop ${o.sp+1} of ${MT.st.length}`,`<ol class="mtl">${o.S.map((s,i)=>{const at=i===o.sp,x=MSX[s]||MSX[''],k=at&&s!=='f'?(o.x?'r':'b'):x[1];return`<li class="${k}${at?' on':''}"><button data-mq="${i}"><i>${at?zI('trn',13,2.2):x[2]?zI(x[2],13,3):i+1}</i><span><b>${E(MT.st[i][1])}</b><small>${at&&s!=='f'?(o.x?'On hold here':'The order is here'):x[0]}${o.n[i]?`, ${o.n[i]} report${o.n[i]>1?'s':''}`:''}</small></span><em>${o.d[i]?qF(o.d[i]):''}</em></button></li>`}).join('')}</ol><div class="qc"><button class="p" data-mr>${zI('play',14)} Ride the line</button><button data-mq="">Open the record</button>${oIdx().m.has(qZ(o.y))&&o.bi>=0?'<button data-mj>Go to its floor</button>':''}</div>`)}
 else if(v.k==='s'){const i=v.i,s=MT.st[i],p=MPH[s[2]];nm=s[1];top=`<div class="qt"><div class="zoi" style="--c:${p[1]}"><b style="font:800 24px 'Inter Tight',Inter">${i+1}</b></div><div class="qn"><small>Station ${i+1} of ${MT.st.length}, ${p[0]}</small><h2>${E(s[1])}</h2></div></div><div class="fct"><div><b>${mtN(i)}</b> order${mtN(i)===1?'':'s'} here</div><div><b>${MT.hd[i].length}</b> on hold</div><div><b>${MT.mi[i]}</b> missed it</div><button class="ds" data-mx>Close</button></div><div class="qc" style="margin:8px 0 10px"><button data-ms="${(i+MT.st.length-1)%MT.st.length}" aria-label="Station before">${zI('left',14,2.4)}</button><button data-ms="${(i+1)%MT.st.length}">Next station ${zI('right',14,2.4)}</button></div>`;
  H=list(MT.hd[i],'On hold here','red signal')+list(MT.at[i],'Waiting here','biggest first')||`<section class="qx"><p class="no0">No order stands at this station now.</p></section>`}
 else{nm='Orders on hold';top=`<div class="qt"><div class="zoi r">${zI('trn',30,1.7)}</div><div class="qn"><small>Quality Metro</small><h2>Orders on hold</h2></div></div><div class="fct"><div><b>${MT.H.length}</b> of ${MT.L.length} orders</div><button class="ds" data-mx>Close</button></div><div style="height:10px"></div>`;
  H=MT.hd.map((l,i)=>l.length?sect('mh'+i,E(MT.st[i][1]),l.length+' on hold',l.slice(0,more).map(mtRow).join('')+(l.length>more?`<button class="mr" data-ms="${i}">Open the station</button>`:'')):'').join('')||'<section class="qx"><p class="no0">Nothing is on hold. Every train runs.</p></section>'}
 el.innerHTML=qmB(nm,null)+`<div class="qh">${top}</div><div id="qps" tabindex="0">${H}</div>`;$('qps').scrollTop=y0}
const mtOff=stay=>{if(!MV)return;MV=null;document.body.classList.remove('mv');if(G3&&G3.mx)G3.mx.stop();if(!stay&&G3)G3.focus(null)};
function mtGo(v){if(!G3||!G3.mx||!mtOn())return 0;TOUR=null;bfOff(1);jrOff(1);zCard(null);G3.land();if(WALK)G3.endWalk();RQ.mill=0;if($('dl').open)$('dl').close();MV=v;document.body.classList.add('mv');G3.focus(null);G3.mx.show(v);return 1}
/* the row in "Needs a look" */
const mtBtn=()=>mtOn()&&MT.H.length?`<button data-mh class="mhb"><i></i><span><b>${MT.H.length} order${MT.H.length>1?'s':''} on hold</b><small>Quality Metro, ${MT.hd.filter(l=>l.length).length} stations</small></span><em>Show</em></button>`:'';
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;const d=b.dataset;
 /* fr: the list it was opened from; Back returns there */const fr=MV?MV.k==='y'?MV.fr:MV:null;if(d.my)mtGo({k:'y',y:d.my,fr});else if(d.ms!=null)mtGo({k:'s',i:+d.ms,fr:MV&&MV.k==='h'?MV:fr&&fr.fr||null});else if('mh'in d)mtGo({k:'h'});else if('mx'in d)mtOff();else if('mm'in d){MV.n=(MV.n||8)+20;qpR(1)}
 else if('mr'in d){if(MV)G3.mx.show(MV)}else if('mj'in d){const y=MV.y;mtOff(1);jrOpen(y)}else if(d.mq!=null&&MV&&MV.k==='y'&&YB.qm)YB.qm(MV.y,d.mq===''?null:MT.st[+d.mq][0]);else if(d.rsw==='mt'){lsS('yqfp_mt',RQ.mt);if(!RQ.mt)mtOff(1);if(G3)G3.focus(Z,1,FLR);sdK='';sdH()}});

/* ---------- the 3D part: viaduct, twelve stations, signals and trains ---------- */
function metro3(A){
 const{X3,sc,cam,C,E1,lin,mk,vc,vm,LOW,R3,turn}=A,G=new X3.Group(),Gd=new X3.Group(),Gp=new X3.Group(),ph=()=>A.ph();G.visible=false;Gp.visible=false;sc.add(G);G.add(Gd,Gp);/* Gd: the plain drawing; Gp: what lies over the realistic picture (photo.js draws line, stations and trains there) */
 const END='\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}',tn=Math.tan(15*Math.PI/180),PI=Math.PI;
 /* the way: a rectangle with round corners, just outside the wall. s = metres from the first corner; a = heading (sin a, cos a); the outer side is a - 90 degrees */
 const X0=-85.625,X1=119.375,Z0=-90.625,Z1=87.5,R=18.75,LX=X1-X0-2*R,LZ=Z1-Z0-2*R,Q=R*PI/2,SG=[[X0+R,Z1,LX],[X1,Z1-R,LZ],[X1-R,Z0,LX],[X0,Z0+R,LZ]],LEN=2*(LX+LZ)+4*Q;
 const way=s=>{s=(s%LEN+LEN)%LEN;for(let k=0;k<4;k++){const a=(k+1)*PI/2,[x,z,L]=SG[k],dx=Math.sin(a),dz=Math.cos(a);if(s<=L)return[x+dx*s,z+dz*s,a];s-=L;if(s<Q){const t=a+s/R,n=a-PI/2,cx=x+dx*L-R*Math.sin(n),cz=z+dz*L-R*Math.cos(n);return[cx+R*Math.sin(t-PI/2),cz+R*Math.cos(t-PI/2),t]}s-=Q}return[SG[0][0],SG[0][1],PI/2]};
 const pt=(s,o)=>{const[x,z,a]=way(s),n=a-PI/2;return[x+Math.sin(n)*o,z+Math.cos(n)*o,a]};
 /* three stations on every side, the first beside the gate: the order goes round the mill once */
 const SS=[];{let s=0;for(let k=0;k<4;k++){const L=SG[k][2],m=L/2,g=k%2?46.25:57.5;SS.push(s+m-g,s+m,s+m+g);s+=L+Q}}
 const DK=6.9,SL=13.5; // height of the deck, half of a station
 /* a long bar along the way, o to the side, y its middle */
 const step=LOW?15:7.5,cuts=(a,b)=>{const L=[a];let s=0;for(let k=0;k<4;k++){s+=SG[k][2];for(let q=0;q<=90;q+=step){const v=s+Q*q/90;if(v>a+.01&&v<b-.01)L.push(v)}s+=Q}L.push(b);return L};
 const bar=(m,o,y,w,h,col,a=0,b=LEN,arr)=>{const P=[],N=[],U=[],L=cuts(a,b);for(let i=0;i<L.length-1;i++){const p=L[i],q=L[i+1],e=1e-4,A0=pt(p+(i?e:0),o-w/2),A1=pt(p+(i?e:0),o+w/2),B0=pt(q-e,o-w/2),B1=pt(q-e,o+w/2),na=A0[2]-PI/2,nb=B0[2]-PI/2,y0=y-h/2,y1=y+h/2,qd=(p1,p2,p3,p4,n1,n2)=>{[[p1,n1,p],[p2,n1,p],[p3,n2,q],[p1,n1,p],[p3,n2,q],[p4,n2,q]].forEach(([v,n,u])=>{P.push(...v);N.push(...n);U.push(u)})},V=(c,yy)=>[c[0],yy,c[1]];
   qd(V(A0,y1),V(A1,y1),V(B1,y1),V(B0,y1),[0,1,0],[0,1,0]);qd(V(A1,y1),V(A1,y0),V(B1,y0),V(B1,y1),[Math.sin(na),0,Math.cos(na)],[Math.sin(nb),0,Math.cos(nb)]);qd(V(A0,y0),V(A0,y1),V(B0,y1),V(B0,y0),[-Math.sin(na),0,-Math.cos(na)],[-Math.sin(nb),0,-Math.cos(nb)]);if(h>.3)qd(V(A0,y0),V(B0,y0),V(B1,y0),V(A1,y0),[0,-1,0],[0,-1,0]);
   if(a>0||b<LEN){const f=(c0,c1,s)=>{const d=[Math.sin(c0[2])*s,0,Math.cos(c0[2])*s],v=[V(c0,y0),V(c1,y0),V(c1,y1),V(c0,y1)];(s<0?[0,1,2,0,2,3]:[0,2,1,0,3,2]).forEach(k=>{P.push(...v[k]);N.push(...d);U.push(p)})};if(!i)f(A0,A1,-1);if(i===L.length-2)f(B0,B1,1)}}
  if(arr){arr.P.push(...P);arr.N.push(...N);arr.U.push(...U);return}const g=new X3.BufferGeometry();g.setAttribute('position',new X3.Float32BufferAttribute(P,3));g.setAttribute('normal',new X3.Float32BufferAttribute(N,3));m.add(g,0,0,0,col)};
 const box=(m,s,o,y,w,h,l,col)=>{const[x,z,a]=pt(s,o);m.box(x,y,z,w,h,l,col,a)}; // w across, l along
 const M=mk(),LT=mk(); // everything that stands still; the lamps under the roofs
 bar(M,0,DK-.3,4.7,.6,'#cfcfc8');bar(M,0,DK-1.05,2.5,.95,'#b3b5b0');[-2.25,2.25].forEach(o=>bar(M,o,DK+.3,.2,.72,'#e4e2d9'));bar(M,0,DK+.05,2.7,.1,'#8d908c');[-.74,.74].forEach(o=>bar(M,o,DK+.17,.13,.15,'#59636a'));
 for(let s=6;s<LEN;s+=LEN/44){const[x,z]=way(s);if(z>80&&Math.abs(x)<8.5)continue;box(M,s,0,DK/2-1,1.5,DK-1,1.3,'#c2c3bc');box(M,s,0,DK-1.75,3.6,.6,1.5,'#b3b5b0')}
 const nS=()=>MT.st.length||12,phC=i=>MPH[(MT.st[i]||['','','qc'])[2]][1];
 const PHC=['pre','pre','pre','qc','qc','qc','qc','qc','qc','qa','qa','sh'].map(k=>MPH[k][1]);
 SS.forEach((s,i)=>{const c=PHC[i];
  bar(M,7.1,DK-.3,9.6,.6,'#cfcfc8',s-SL,s+SL);bar(M,11.8,DK+.3,.2,.72,'#e4e2d9',s-SL,s+SL);[-1,1].forEach(k=>box(M,s+k*SL,7.1,DK+.3,9.6,.72,.2,'#e4e2d9'));
  bar(M,4.35,DK+.42,3.5,.75,'#dcdad2',s-SL+.6,s+SL-.6);[2.72,5.98].forEach(o=>bar(M,o,DK+.82,.22,.06,'#f2b632',s-SL+.6,s+SL-.6)); // the platform and its yellow edges
  bar(M,8.5,DK+.05,2.7,.1,'#8d908c',s-SL,s+SL);[7.76,9.24].forEach(o=>bar(M,o,DK+.17,.13,.15,'#59636a',s-SL,s+SL)); // the side track: orders on hold wait here, the main line stays free
  for(let k=-10;k<=10;k+=5)box(M,s+k,4.35,DK+3.7,.24,5.9,.24,'#5c676e');[2.45,6.25].forEach(o=>bar(M,o,DK+6.5,.16,.5,c,s-SL+1.2,s+SL-1.2));
  [-8,8].forEach(k=>{box(M,s+k,9.6,DK/2-.9,1.4,DK-.9,1.3,'#c2c3bc');box(M,s+k,7.5,DK-.95,6,.7,1.3,'#b3b5b0');box(M,s+k*.5,4.35,DK+1.1,.7,.12,2.2,'#7b5a38')});
  box(M,s-11.6,13.6,(DK+3.6)/2-.2,3.2,DK+3.6,3.6,'#e4e2d9');box(M,s-11.6,13.6,DK+3.5,3.6,.25,4,c);box(M,s-11.6,15.22,DK/2+.8,.08,DK+.8,2.3,'#38505e'); // the lift tower
  bar(LT,4.35,DK+6.35,.5,.06,'#fff',s-SL+2,s+SL-2);
  box(M,s+SL+1.3,2.95,DK+2.2,.16,4.4,.16,'#3a444a');box(M,s+SL+1.3,2.95,DK+3.9,.9,1.9,.5,'#1b2429')});
 const still=new X3.Mesh(M.geo(),vc);still.castShadow=still.receiveShadow=true;Gd.add(still);
 const lt=new X3.Mesh(LT.geo(),new X3.MeshBasicMaterial({color:'#000'}));Gd.add(lt);
 /* roofs: one piece each, its colour is the status of the stop */
 const mx=new X3.Matrix4(),q4=new X3.Quaternion(),UP=new X3.Vector3(0,1,0),v1=new X3.Vector3(),v2=new X3.Vector3(1,1,1),cl=new X3.Color(),put=(im,k,s,o,y,sc3=1)=>{const[x,z,a]=pt(s,o);im.setMatrixAt(k,mx.compose(v1.set(x,y,z),q4.setFromAxisAngle(UP,a),v2.set(sc3,sc3,sc3)))};
 const flat=o=>LOW?new X3.MeshLambertMaterial(o):new X3.MeshStandardMaterial({roughness:.55,metalness:.05,...o});
 const roof=new X3.InstancedMesh(new X3.BoxGeometry(4.4,.22,2*SL-2),flat({color:'#fff'}),12);SS.forEach((s,i)=>{put(roof,i,s,4.35,DK+6.72);roof.setColorAt(i,cl.set('#fff'))});roof.receiveShadow=true;roof.castShadow=true;Gd.add(roof);
 /* signals: two lamps on a post at the end of every platform */
 const lamp=new X3.InstancedMesh(new X3.SphereGeometry(.4,10,8),new X3.MeshBasicMaterial({color:'#fff'}),24);SS.forEach((s,i)=>[0,1].forEach(k=>{put(lamp,i*2+k,s+SL+1.02,2.95,DK+4.35-k*.9);lamp.setColorAt(i*2+k,cl.set('#111'))}));Gd.add(lamp);
 const gt=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.35,'rgba(255,255,255,.4)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new X3.CanvasTexture(c)})();
 const glowM=()=>new X3.MeshBasicMaterial({map:gt,color:lin('#ff2a20'),transparent:true,opacity:0,blending:X3.AdditiveBlending,depthWrite:false,fog:false}),halo=new X3.InstancedMesh(new X3.PlaneGeometry(44,40).rotateX(-PI/2),glowM(),12);halo.renderOrder=4;halo.frustumCulled=false;G.add(halo);
 /* name boards: one picture for all twelve, seen from both sides */
 const BC=document.createElement('canvas');BC.width=1024;BC.height=1536;const BT=new X3.CanvasTexture(BC);BT.anisotropy=8;BT.encoding=X3.sRGBEncoding;
 const boards=()=>{const x=BC.getContext('2d');for(let i=0;i<12;i++){const y=i*128;x.fillStyle=MT.st[i]?phC(i):PHC[i];x.fillRect(0,y,1024,128);x.fillStyle='#fff';x.beginPath();x.arc(72,y+64,44,0,6.3);x.fill();x.fillStyle=MT.st[i]?phC(i):PHC[i];x.font='800 58px "Inter Tight",Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(String(i+1),72,y+67);x.fillStyle='#fff';x.textAlign='left';let f=74;const t=MT.st[i]?MT.st[i][1]:'';do{x.font=`800 ${f}px "Inter Tight",Arial,sans-serif`;f-=3}while(x.measureText(t).width>860&&f>30);x.fillText(t,142,y+68)}BT.needsUpdate=true};
 {const P=[],U=[],N=[];SS.forEach((s,i)=>[1,-1].forEach(k=>{const[x,z,a]=pt(s,4.35+k*.12),n=a-PI/2,w=8.6,h=1.08,y=DK+8.05,dx=Math.sin(a)*k,dz=Math.cos(a)*k,v0=1-(i+1)/12,vv=1-i/12,q=[[-w,-h,0,v0],[w,-h,1,v0],[w,h,1,vv],[-w,h,0,vv]];[0,1,2,0,2,3].forEach(j=>{const[u,e,tu,tv]=q[j];P.push(x+dx*u,y+e,z+dz*u);U.push(tu,tv);N.push(Math.sin(n)*k,0,Math.cos(n)*k)})}));const g=new X3.BufferGeometry();g.setAttribute('position',new X3.Float32BufferAttribute(P,3));g.setAttribute('normal',new X3.Float32BufferAttribute(N,3));g.setAttribute('uv',new X3.Float32BufferAttribute(U,2));Gd.add(new X3.Mesh(g,new X3.MeshBasicMaterial({map:BT})))}
 /* the light along the deck: the colour of every stretch is the status of the stop it leads to; behind the train it runs, ahead it is faint */
 const LA={P:[],N:[],U:[]};[-2.25,2.25].forEach(o=>bar(null,o,DK+.74,.5,.16,'',0,LEN,LA));const LG=new X3.BufferGeometry();LG.setAttribute('position',new X3.Float32BufferAttribute(LA.P,3));LG.setAttribute('u',new X3.Float32BufferAttribute(LA.U,1));
 const LM=new X3.ShaderMaterial({uniforms:{t:{value:0},p:{value:LEN},f:{value:0},b:{value:1},ss:{value:SS.slice()},cs:{value:Array.from({length:13},()=>new X3.Color())}},vertexShader:'attribute float u;varying float s;void main(){s=u;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float s;uniform float t,p,f,b;uniform float ss[12];uniform vec3 cs[13];void main(){vec3 c=cs[0];for(int i=0;i<12;i++)if(s>ss[i])c=cs[i+1];float w=fract(s*.035-t*.55);vec3 k=c*b*(1.+f*1.5*smoothstep(.55,.97,w)*(1.-smoothstep(.97,1.,w)));if(s>p)k=mix(vec3(.42,.46,.45),c,.12)*.75*b;gl_FragColor=vec4(k,1.);'+END});const strip=new X3.Mesh(LG,LM);strip.frustumCulled=false;Gd.add(strip);{const A2={P:[],N:[],U:[]};[-1.94,1.94].forEach(o=>bar(null,o,5.92,.26,.1,'',0,LEN,A2));const g=new X3.BufferGeometry();g.setAttribute('position',new X3.Float32BufferAttribute(A2.P,3));g.setAttribute('u',new X3.Float32BufferAttribute(A2.U,1));const m=new X3.Mesh(g,LM);m.frustumCulled=false;Gp.add(m)}
 /* ---- the train ---- */
 const CL=11.6,HL=CL/2-.22,prof=(()=>{const P=[],w=1.36,y0=.42,y1=3.42,r=.62,rb=.22;P.push([0,y0],[w-rb,y0],[w,y0+rb],[w,1.5],[w,2.6],[w,y1-r]);for(let k=1;k<=4;k++){const a=k/4*PI/2;P.push([w-r+Math.cos(a)*r,y1-r+Math.sin(a)*r])}P.push([0,y1]);return P.concat(P.slice(1,-1).reverse().map(([x,y])=>[-x,y]))})();
 const loft=(m,g,SC,z0)=>{const n=prof.length,P=(s,j)=>{const[z,sx,sy]=SC[s],[x,y]=prof[(j+n)%n];return new X3.Vector3(x*sx,.42+(y-.42)*sy,z+z0)};const quad=(t,v)=>{const q=new X3.BufferGeometry().setFromPoints([v[0],v[1],v[2],v[0],v[2],v[3]]);q.computeVertexNormals();t[0].add(q,0,0,0,t[1])};
  for(let s=0;s<SC.length-1;s++)for(let j=0;j<n;j++){const a=P(s,j),b=P(s,j+1),c=P(s+1,j+1),d=P(s+1,j),y=(prof[j][1]+prof[(j+1)%n][1])/2,nose=SC[s+1][1]<1;quad(nose&&y>1.5&&y<3.3?[g,'#fff']:!nose&&y>1.5&&y<2.6?[g,'#fff']:y>=3.4?[m,'#c9d0d3']:y<.6?[m,'#39434a']:[m,'#f3f6f6'],[a,b,c,d])}
  const e=SC.length-1,cap=k=>{const c=new X3.Vector3(0,k?(.42+1.35*SC[e][2]):1.8,SC[k?e:0][0]+z0);for(let j=0;j<n;j++){const y=(prof[j][1]+prof[(j+1)%n][1])/2,q=new X3.BufferGeometry().setFromPoints(k?[c,P(e,j),P(e,j+1)]:[c,P(0,j+1),P(0,j)]);q.computeVertexNormals();(k&&y>1.5?g:m).add(q,0,0,0,k&&y>1.5?'#fff':k?'#f3f6f6':'#2b3338')}};cap(0);cap(1)};
 const car=nose=>{const m=mk(),g=mk(),t=mk(),h=mk();loft(m,g,nose?[[-HL,1,1],[HL-2.1,1,1],[HL-1.05,.97,.95],[HL-.35,.88,.8],[HL,.7,.6]]:[[-HL,1,1],[HL,1,1]],0);
  const dz=nose?[-3.6,-.2]:[-3.6,0,3.6];dz.forEach(z=>[-1,1].forEach(s=>{m.box(s*1.375,1.72,z,.05,2.3,1.5,'#dfe5e7');g.box(s*1.39,2.05,z-.34,.05,1.1,.5,'#fff');g.box(s*1.39,2.05,z+.34,.05,1.1,.5,'#fff')}));
  if(!LOW){for(let z=-HL+.8;z<(nose?HL-2.4:HL-.4);z+=1.2)[-1,1].forEach(s=>m.box(s*1.37,2.05,z,.03,1.1,.12,'#f3f6f6'))}
  m.box(0,.34,0,2.2,.4,CL-1.6,'#2b3338');[-3.7,3.7].forEach(z=>{m.box(0,.2,z,2.1,.34,2.2,'#1b2126')});[-4.2,nose?1.6:4.2].forEach(z=>m.box(0,3.5,z,1.7,.26,2,'#aab3b7'));
  [-1,1].forEach(s=>t.box(s*1.375,1.02,nose?-1:0,.05,.42,nose?CL-3.4:CL-.6,'#fff'));t.box(0,3.44,nose?-1:0,.5,.06,nose?CL-3:CL-.5,'#fff');
  if(nose){[-.78,.78].forEach(x=>h.box(x,1,HL-.22,.42,.2,.3,'#fff'))}return[m.geo(),g.geo(),t.geo(),nose?h.geo():null]};
 const bodyM=LOW?vc:vm,winM=new X3.MeshStandardMaterial({color:lin('#1b2a34'),roughness:.12,metalness:.6,emissive:lin('#ffd79a'),emissiveIntensity:0}),strM=new X3.MeshBasicMaterial({color:'#fff'}),hdM=new X3.MeshBasicMaterial({color:'#fff'});
 const NC=26,NM=2,IM=[[car(1),NC],[car(0),NM]].map(([g,n])=>g.map((x,k)=>{if(!x)return null;const m=new X3.InstancedMesh(x,[bodyM,winM,strM,hdM][k],n);m.frustumCulled=false;m.count=0;Gd.add(m);if(k===2)for(let i=0;i<n;i++)m.setColorAt(i,cl.set('#fff'));return m})),HM=IM[0][3];
 /* the number of the order, on the roof and on both sides of the train */
 const NCV=document.createElement('canvas');NCV.width=512;NCV.height=96;const NT=new X3.CanvasTexture(NCV);NT.encoding=X3.sRGBEncoding;NT.anisotropy=8;let nTx='',nT=['QUALITY METRO','#1f7a45'];const num=(t,bg)=>{if(nTx===t+bg)return;nTx=t+bg;nT=[t,bg];const x=NCV.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,512,96);x.fillStyle='#fff';let f=74;do{x.font=`800 ${f}px "Inter Tight",Arial,sans-serif`;f-=3}while(x.measureText(t).width>480&&f>20);x.textAlign='center';x.textBaseline='middle';x.fillText(t,256,51);NT.needsUpdate=true};
 const NG=(()=>{const P=[],U=[],q=(a,b,c,d)=>{[[a,0,0],[b,1,0],[c,1,1],[a,0,0],[c,1,1],[d,0,1]].forEach(([v,u,w])=>{P.push(...v);U.push(u,w)})},l=4.6,w=.95;[1,-1].forEach(s=>q([s*1.41,.56,s*3.1],[s*1.41,.56,-s*3.1],[s*1.41,1.5,-s*3.1],[s*1.41,1.5,s*3.1]));q([-w,3.66,-l],[-w,3.66,l],[w,3.66,l],[w,3.66,-l]);const g=new X3.BufferGeometry();g.setAttribute('position',new X3.Float32BufferAttribute(P,3));g.setAttribute('uv',new X3.Float32BufferAttribute(U,2));return g})(),nmI=new X3.InstancedMesh(NG,new X3.MeshBasicMaterial({map:NT}),2);nmI.frustumCulled=false;Gd.add(nmI);
 /* the car stands on its two bogies, so it turns with the track */
 const rail=DK+.24,seat=(im,k,s,o,back)=>{const a=pt(s-3.7,o),b=pt(s+3.7,o),h=Math.atan2(b[0]-a[0],b[1]-a[1])+(back?PI:0);mx.compose(v1.set((a[0]+b[0])/2,rail,(a[1]+b[1])/2),q4.setFromAxisAngle(UP,h),v2.set(1,1,1));im.forEach(m=>m&&m.setMatrixAt(k,mx))};
 const pick=new X3.InstancedMesh(new X3.BoxGeometry(14,9,2*SL+2),new X3.MeshBasicMaterial(),13);pick.visible=false;pick.frustumCulled=false;SS.forEach((s,i)=>put(pick,i,s,5.5,DK+2.5));G.add(pick);
 /* ---- what runs ---- */
 let s0=-34,vl=0,TG=null,RD=null,hs=0,lit=1,dirty=1,lbK='',near0=-1;const HN=[],RED=Array(12).fill(0);
 const rows=()=>{HN.length=0;let n=2;MT.hd.forEach((l,i)=>{if(!l.length||MV&&MV.k==='y')return;[-.5,.5].forEach((k,j)=>{seat(IM[0],n,SS[i]+k*CL,8.5,!j);n++});HN.push([i,n-2])});IM[0].forEach(m=>{if(m){m.count=n;m.instanceMatrix.needsUpdate=true}});HM.count=2;dirty=0};
 const paintS=()=>{const o=MV&&MV.k==='y'?MT.m.get(qZ(MV.y)):null,K={g:'#1f9d57',r:'#e0322a',b:'#2f74e0',n:'#9aa7a5'},U=LM.uniforms.cs.value;
  for(let i=0;i<12;i++){const c=o?K[(MSX[o.S[i]]||MSX[''])[1]]:MT.st[i]?phC(i):PHC[i],h=o&&i===o.sp&&o.S[i]!=='f'?(o.x?K.r:K.b):c;roof.setColorAt(i,cl.set(o?h:'#eef0ec').convertSRGBToLinear().multiplyScalar(o?.6:.9));U[i].set(h).convertSRGBToLinear()}U[12].set('#8b9795').convertSRGBToLinear();roof.instanceColor.needsUpdate=true};
 const reach=()=>{const o=MV&&MV.k==='y'?MT.m.get(qZ(MV.y)):null;return o};
 const upd=()=>{boards();dirty=1;paintS();if(R3)R3.shadowMap.needsUpdate=true;if(Z==null&&G3)A.labels()};
 const show=v=>{const o=reach();dirty=1;paintS();RD=null;v.free=0;v.end=0;if(o){num('YTM '+o.y,o.x?'#c4352e':'#1f7a45');s0=SS[0]-52;vl=0;const st=[];for(let i=0;i<o.sp;i++)if(o.S[i]==='b'||o.S[i]==='f')st.push([SS[i],.75,i]);st.push([SS[o.sp],1e9,o.sp]);RD={o,st,k:0,w:0,i:-1};if(calm){s0=SS[o.sp];RD.k=st.length-1;v.end=1}}A.labels()};
 const stop=()=>{RD=null;dirty=1;num('QUALITY METRO','#1f7a45');paintS();s0=(s0%LEN+LEN)%LEN};
 /* look: the camera stands outside the line and looks over the train into the mill */
 const near=a=>a+2*PI*Math.round((C.th-a)/(2*PI)),look=(s,d,dt)=>{/* over the realistic picture the camera stands inside the line, so that the platform roof does not hide the train */const[x,z,a]=way(s),P=ph(),W0=a+(P?PI/2-.55:.42-PI/2),f=PC?Math.max(.45,(A.vw()-qpW()-60)/A.vw()):1,asp=A.vw()/A.vh(),D=d*Math.max(1,Math.min(1.75,1.25/(asp*f)));Object.assign(E1,{x:P?x*.975+17*.025:x*.92+17*.08,y:5,z:P?z*.975-2*.025:z*.92-2*.08,ph:P?1.1:1.12,d:P?D*.5:D});const w=near(W0);E1.th=dt?E1.th+(w-E1.th)*Math.min(1,dt*2.5):w};
 const idleS=()=>{let b=null,bd=1e9;MT.hd.forEach((l,i)=>{if(!l.length&&!ph())return;const d=((SS[i]-s0)%LEN+LEN)%LEN;if(d>.6&&d<bd){bd=d;b=i}});return[b,bd]};
 const tick=(dt,tm)=>{const want=mtOn()&&Z==null&&!WALK?1:0;hs+=(want-hs)*(calm?1:Math.min(1,dt*3.2));if(Math.abs(want-hs)<.004)hs=want;const vis=hs>.01;if(Gd.visible===ph()){Gd.visible=!ph();lbK='';R3.shadowMap.needsUpdate=true}Gp.visible=ph()&&!!reach();if(G.visible!==vis){G.visible=vis;R3.shadowMap.needsUpdate=true;if(vis)dirty=1}if(!vis)return;if(Math.abs(G.scale.y-hs)>1e-4){G.scale.y=hs;R3.shadowMap.needsUpdate=true}
  if(dirty)rows();const nt=A.night(),o=reach();
  /* move: speed up, slow down and stop like a real train */
  let near1=-1;if(RD){const[g,w,i]=RD.st[RD.k],d=g-s0,vm1=Math.max(46,Math.min(120,(RD.st.at(-1)[0]-SS[0]+60)/7.5)),ac=vm1*1.05;if(d<.05){s0=g;vl=0;near1=i;if(RD.i!==i){RD.i=i;lbK=''}RD.w+=dt;if(RD.k===RD.st.length-1){if(!MV.end){MV.end=1;lbK=''}}else if(RD.w>w){RD.k++;RD.w=0;RD.i=-1;lbK=''}}else{vl=Math.min(vm1,vl+ac*dt,Math.sqrt(2*ac*d)+.25);s0=Math.min(g,s0+vl*dt)}}
  else if(!calm&&!MV){if(HN.w>0){HN.w-=dt;near1=HN.i;if(HN.w<=0)near1=-1}else{const[b,d]=idleS();if(b!=null&&d<.7){HN.w=ph()?6:2.2;HN.i=b;s0+=d;vl=0;near1=b}else{vl=ph()?Math.min(11,vl+1.3*dt,Math.sqrt(2*.9*d)+.12):Math.min(30,vl+12*dt,b==null?1e9:Math.sqrt(2*12*d)+.3);s0+=Math.min(vl*dt,d);if(s0>LEN*2)s0-=LEN}}}
  else if(calm&&!MV)s0=SS[0];else if(MV&&MV.k!=='y'){vl=Math.min(30,vl+12*dt);if(!calm)s0+=vl*dt;if(s0>LEN*2)s0-=LEN}
  if(near1!==near0){near0=near1;lbK=''}
  /* cars: cab, two middle cars, cab */
  seat(IM[0],0,s0+1.5*CL,0,0);seat(IM[0],1,s0-1.5*CL,0,1);seat(IM[1],0,s0+.5*CL,0,0);seat(IM[1],1,s0-.5*CL,0,0);seat([nmI],0,s0+.5*CL,0,0);seat([nmI],1,s0-.5*CL,0,0);nmI.instanceMatrix.needsUpdate=true;IM[1].forEach(m=>{if(m)m.count=2});IM.flat().forEach(m=>{if(m)m.instanceMatrix.needsUpdate=true});
  {const[x,z,a]=way(s0);pick.setMatrixAt(12,mx.compose(v1.set(x,DK+2,z),q4.setFromAxisAngle(UP,a),v2.set(.42,.7,1.7)))}
  /* colours: green runs, red is held; the red ones beat slowly */
  const bt=calm?.7:.55+.45*Math.sin(tm*3.4),red=k=>cl.set('#ff3a2e').convertSRGBToLinear().multiplyScalar(k),grn=k=>cl.set('#22b866').convertSRGBToLinear().multiplyScalar(k),held=o&&o.x&&MV.end,sc2=IM[0][2],sm=IM[1][2];
  if(held)red(1.1+bt);else grn(1.15+nt*.5);[0,1].forEach(i=>{sc2.setColorAt(i,cl);sm.setColorAt(i,cl)});red(1+bt*1.2);HN.forEach(([,n])=>{sc2.setColorAt(n,cl);sc2.setColorAt(n+1,cl)});sc2.instanceColor.needsUpdate=sm.instanceColor.needsUpdate=true;
  for(let i=0;i<12;i++){const r=o?(o.S[i]==='b'||o.S[i]==='f'||i===o.sp&&o.x):MT.hd[i]&&MT.hd[i].length>0;if(r)red(2.6+bt*2.4);else cl.setRGB(.12,.02,.02);lamp.setColorAt(i*2,cl);if(!r)grn(2.6);else cl.setRGB(.02,.1,.04);lamp.setColorAt(i*2+1,cl);RED[i]=r?1:0;put(halo,i,SS[i],5.5,ph()?5.5:DK+.1,r?(ph()?.55:1):.0001)}lamp.instanceColor.needsUpdate=true;halo.instanceMatrix.needsUpdate=true;halo.material.opacity=(.16+.2*bt)*(.5+nt*.6);
  winM.emissiveIntensity=nt*1.5;lt.material.color.setRGB(nt*4,nt*3.4,nt*2.5);hdM.color.setRGB(1.2+nt*5,1.15+nt*4.6,1+nt*3.8);
  const U=LM.uniforms;U.t.value=calm?.3:tm;U.f.value=calm?0:1;U.b.value=.95+nt*.5;U.p.value=RD?s0:o?SS[o.sp]:LEN*3;
  if(MV&&!MV.free&&Z==null){if(MV.k==='y')look(s0,MV.end?(PC?92:104):PC?150:150,dt);else if(MV.k==='s'){look(SS[MV.i],PC?88:100,dt)}}
  const k=(MV?MV.k+(MV.end||0)+(MV.i??''):'')+near1;if(k!==lbK){lbK=k;A.labels()}};
 /* labels: one for every station, one for the train */
 const v3=(s,o,y)=>{const[x,z]=pt(s,o);return A.v.set(x,y*hs,z)},lab=()=>{if(Z!=null||WALK||!mtOn()||BRF||FLY)return;const o=reach();
  MT.st.forEach((t,i)=>{const n=mtN(i),h=MT.hd[i].length;let c='mst',H;if(o){const s=o.S[i],x=MSX[s]||MSX[''],at=i===o.sp;c+=' o '+(at?(o.x||s==='f'?'r':'b'):x[1])+(at?' on':'');if(at&&MV.end)return;H=`<u>${x[2]&&!at?zI(x[2],12,3.2):i+1}</u><b>${E(t[3])}</b>`}else{c+=MV&&MV.k==='s'&&MV.i===i?' on':'';H=`<u style="background:${phC(i)}">${i+1}</u><b>${E(t[3])}</b><span>${n}</span>${h?`<i>${h}</i>`:''}`}
   const e=A.addL('button',c,H,()=>v3(SS[i],ph()?2.8:4.35,ph()?11.5:DK+9.7),5,0);e.dataset.ms=i;e.setAttribute('aria-label',o?`${t[1]}: ${(MSX[o.S[i]]||MSX[''])[0]}`:`${t[1]}, ${n} orders here${h?', '+h+' on hold':''}`)});
  if(o&&MV.end)A.addL('div','zt '+(o.x?'x':'b'),`<b>${o.x?(o.S[o.sp]==='f'?'Failed here':'On hold here'):'Now here'}</b><span>${E(MT.st[o.sp][1])}</span>`,()=>v3(SS[o.sp],2,ph()?11.5:DK+9.7),4);
  else if(o&&RD&&RD.i>=0)A.addL('div','zt x sm',`<b>${o.S[RD.i]==='b'?'Missed':'Failed'}</b><span>${E(MT.st[RD.i][1])}</span>`,()=>v3(SS[RD.i],0,ph()?11.9:DK+10.2),4);
  else if(!MV&&near0>=0&&MT.hd[near0].length){const l=MT.hd[near0];A.addL('div','zt x sm',`<b>${l.length} on hold</b><span>${E(MT.st[near0][1])}</span>`,()=>v3(SS[near0],0,ph()?11.9:DK+10.2),4)}};
 const tap=(ray,lim)=>{if(!G.visible||Z!=null)return 0;const hs=ray.intersectObject(pick),h=hs.find(x=>x.instanceId<12)||hs[0];if(!h||h.distance>(lim??1e9))return 0;if(h.instanceId<12)mtGo({k:'s',i:h.instanceId});else if(MV&&MV.k==='y')mtGo(MV);else mtGo({k:'h'});return 1};
 num('QUALITY METRO','#1f7a45');boards();paintS();
 return{tick,lab,tap,upd,show,stop,ph:()=>({on:G.visible&&hs>.5,s:s0,stop:near0,held:HN.map(x=>x[0]),red:RED,num:nT}),s:()=>+s0.toFixed(1),SS,LEN,way,jump:s=>{s0=s;vl=0}}}
