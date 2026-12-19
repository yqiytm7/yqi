const C='yqiqa-v89';const SHELL=['/qa/','/qa/index.html','/qa/manifest.webmanifest','/qa/icon-l2-96.png','/qa/mark-dark.png','/qa/mark-light.png','/qa/lamp-leaf.webp','/qa/lamp-tick.webp','/qa/icon-l2-app.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>/^yqi(qa)?-v/.test(k)&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;if(u.pathname.startsWith('/qa/api/'))return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(u.pathname==='/qa/'?'/qa/index.html':e.request,cp))}return r}).catch(()=>caches.match(u.pathname==='/qa/'?'/qa/index.html':e.request).then(r=>r||caches.match('/qa/index.html'))))});
// a new inspection was assigned: show it with its details
const tok=()=>new Promise(ok=>{const q=indexedDB.open('yqi');q.onupgradeneeded=()=>q.transaction.abort();q.onerror=()=>ok('');q.onsuccess=()=>{try{const g=q.result.transaction('kv').objectStore('kv').get('tok');g.onsuccess=()=>{q.result.close();ok(g.result||'')};g.onerror=()=>ok('')}catch(e){q.result.close();ok('')}}});
self.addEventListener('push',e=>e.waitUntil((async()=>{let d={};try{const t=await tok();if(t){const r=await fetch('/qa/api/newest',{headers:{authorization:'Bearer '+t}});if(r.ok)d=await r.json()}}catch(x){}
 for(const c of await self.clients.matchAll({type:'window',includeUncontrolled:true}))c.postMessage('yqi-pull');
 await self.registration.showNotification(d.title||'New inspection assigned',{body:d.title?d.body:d.id?[d.type,d.client,'PO '+d.po].join(' · ')+'\n'+[d.fac,d.date].filter(Boolean).join(' · '):'Open YQI to see it.',icon:'/qa/icon-l2-192.png',badge:'/qa/icon-l2-192.png',tag:d.id||'yqi',renotify:true})})()));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(a=>a.length?a[0].focus():self.clients.openWindow('/qa/')))});
