/* YQI one-app prototype: YQI's Inspections hub, Quality Metro and New inspection on the QA base.
   Loaded after the QA app script, so it uses the QA app's own data (INS, POS), routes (V), sidebar (TREE) and create form. */
(function(){
'use strict';
/* parts of the Inspections hub: add a new part here, one line */
var PARTS=[
 {k:'metro',ic:'🚇',n:'Quality Metro',d:'Every order on one line, PP meeting to loading. Tap a stop to perform it.'},
 {k:'newins',ic:'＋',n:'New inspection',d:'All inspection types in one list.'},
 {k:'inspections',ic:'☑',n:'QA inspections',d:'Booked, assigned, done and failed inspections.'},
 {k:'axs',ic:'▣',n:'Accessories & barcode',d:'Barcode and label checks.'},
 {k:'capa',ic:'⚠',n:'CAPA',d:'Corrective actions after a failure.'}
];
/* every inspection type, grouped the way the floor works */
var GROUPS=[
 ['Pre-production',[['PPM'],['SE'],['TR']]],
 ['Production floor',[['AC'],['PTM'],['CUT','Cutting QC','yqi'],['STI','Stitching QC','yqi'],['PAC','Packing QC','yqi']]],
 ['Final QA',[['TPR'],['PFRI'],['FRI'],['RFRI'],['FCAP']]],
 ['Loading',[['LVI']]],
 ['Accessories',[['BC','Barcode inspection','#bc']]]
];
/* the stops of the metro line, in order */
var STOPS=['PPM','SE','TR','AC','PTM','TPR','PFRI','FRI','LVI'];
var esc2=function(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
function tn(k){try{return (TYPES[k]||{}).n||k}catch(e){return k}}
function off(k){try{return (CFG().typesOff||[]).indexOf(k)>=0}catch(e){return false}}
function live(){try{return INS.filter(function(i){return !i.deleted&&i.status!=='Draft'})}catch(e){return []}}

/* sidebar: YQI order — Home, Inspections hub, then the rest */
try{
 ROUTEP.hub='inspections';ROUTEP.metro='inspections';ROUTEP.newins='inspections';
 var d=TREE.find(function(x){return x[0]==='dashboard'});if(d)d[1]='Home';
 var g=TREE.find(function(x){return x[0]==='g:insp'});
 if(g){
  var kids=g[3].filter(function(c){return['create','hub','metro','newins'].indexOf(c[0])<0});
  g[1]='Inspections';
  g[3].splice(0,g[3].length,['hub','Inspections hub'],['metro','Quality Metro'],['newins','+ New inspection']);
  kids.forEach(function(c){g[3].push(c)});
  var gi=TREE.indexOf(g);TREE.splice(gi,1);var di=TREE.indexOf(d);TREE.splice(di+1,0,g);
 }
}catch(e){console.warn('one: nav',e)}

V.hub=function(){
 var L=live(),open=L.filter(function(i){return['Assigned','Released','In progress'].indexOf(i.status)>=0}).length,fail=L.filter(function(i){return i.result==='Fail'}).length;
 return '<div class="top"><div><h1>Inspections</h1><p>'+L.length+' inspections · '+open+' open · '+fail+' failed</p></div><a class="btn pri" href="#newins">+ New inspection</a></div>'+
  '<div class="one-hub">'+PARTS.map(function(p){return '<a class="one-part" href="#'+p.k+'"><span class="one-ic">'+p.ic+'</span><span><b>'+esc2(p.n)+'</b><small>'+esc2(p.d)+'</small></span></a>'}).join('')+'</div>';
};

V.newins=function(){
 return '<div class="top"><div><h1>New inspection</h1><p>Pick the inspection you want to do. Every type the team performs is here.</p></div></div>'+
  GROUPS.map(function(gr){
   var rows=gr[1].filter(function(t){return t[2]||!off(t[0])}).map(function(t){
    var k=t[0],n=t[1]||tn(k),how=t[2];
    if(how==='yqi')return '<div class="one-type one-soon"><span class="one-k">'+k+'</span><span><b>'+esc2(n)+'</b><small>YQI floor form · moves onto this engine in the next step</small></span></div>';
    if(how)return '<a class="one-type" href="'+how+'"><span class="one-k">'+k+'</span><span><b>'+esc2(n)+'</b><small>Open</small></span></a>';
    return '<button type="button" class="one-type" data-onetype="'+k+'"><span class="one-k">'+k+'</span><span><b>'+esc2(n)+'</b><small>'+esc2(((TYPES[k]||{}).wf)||'')+'</small></span></button>';
   }).join('');
   return rows?'<section class="one-grp"><h3>'+esc2(gr[0])+'</h3><div class="one-types">'+rows+'</div></section>':'';
  }).join('');
};

V.metro=function(){
 var L=live(),by={};
 L.forEach(function(i){var po=i.po||'—';(by[po]=by[po]||{po:po,client:i.client||'',fac:i.fac||'',t:{}});(by[po].t[i.type]=by[po].t[i.type]||[]).push(i)});
 try{POS.forEach(function(p){if(!by[p.po])by[p.po]={po:p.po,client:p.client||'',fac:p.fac||'',t:{}}})}catch(e){}
 var rows=Object.keys(by).map(function(k){return by[k]}).sort(function(a,b){return String(a.po).localeCompare(String(b.po),undefined,{numeric:true})});
 var stops=STOPS.filter(function(k){return !off(k)});
 var head=stops.map(function(k){var n=rows.filter(function(r){return (r.t[k]||[]).some(function(i){return i.status==='Completed'})}).length;
  return '<div class="one-stop"><b>'+k+'</b><small>'+esc2(tn(k))+'</small><em>'+n+'/'+rows.length+'</em></div>'}).join('<i class="one-rail"></i>');
 var cell=function(r,k){var a=r.t[k]||[];
  if(!a.length)return '<button type="button" class="one-dot one-none" title="Perform '+esc2(tn(k))+'" data-onetype="'+k+'" data-onepo="'+esc2(r.po)+'" data-onecust="'+esc2(r.client)+'">+</button>';
  var last=a.slice().sort(function(x,y){return (y.upd||y.created||0)-(x.upd||x.created||0)})[0];
  var cls=last.status==='Completed'?(last.result==='Fail'?'one-fail':'one-pass'):'one-open';
  return '<a class="one-dot '+cls+'" href="#report-'+esc2(last.id)+'" title="'+esc2(last.status+(last.result?' · '+last.result:''))+'">'+(cls==='one-pass'?'✓':cls==='one-fail'?'✕':'…')+'</a>'};
 var body=rows.length?'<div class="card"><div class="scroll"><table class="one-mt"><thead><tr><th>Order</th>'+stops.map(function(k){return '<th>'+k+'</th>'}).join('')+'</tr></thead><tbody>'+
  rows.map(function(r){return '<tr><td><b>'+esc2(r.po)+'</b><br><span class="muted">'+esc2(r.client)+(r.fac?' · '+esc2(r.fac):'')+'</span></td>'+stops.map(function(k){return '<td>'+cell(r,k)+'</td>'}).join('')+'</tr>'}).join('')+
  '</tbody></table></div></div>':'<div class="card empty">No orders on the line yet. Add a PO or perform an inspection and it shows here.</div>';
 return '<div class="top"><div><h1>Quality Metro</h1><p>Each order moves along the line. ✓ passed · ✕ failed · … in progress · + tap to perform that stop.</p></div><a class="btn" href="#newins">+ New inspection</a></div>'+
  '<div class="card one-line">'+head+'</div>'+body;
};

/* a type button opens the QA create form with that type (and order) already filled */
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-onetype]');if(!b)return;e.preventDefault();e.stopPropagation();
 try{var c=ciState();c.type=b.dataset.onetype;c.wf='';if(b.dataset.onepo){c.po=b.dataset.onepo}if(b.dataset.onecust){c.cust=b.dataset.onecust}ciSave()}catch(x){console.warn(x)}
 location.hash='#create'},true);

/* one name: YQI */
try{document.title='YQI';var bn=document.querySelector('.bnm');if(bn)bn.textContent='YQI'}catch(e){}
try{if(typeof ME!=='undefined'&&ME)render()}catch(e){}
})();
