// YQI · the old app is not served at /qa/ any more (22 Dec 2026). /qa/api/* has its own function and is not touched here.
const SW = "self.addEventListener('install',e=>self.skipWaiting());self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>/^yqi(qa)?-v/.test(x)).map(x=>caches.delete(x)))).then(()=>self.registration.unregister()).then(()=>self.clients.matchAll({type:'window'})).then(cs=>cs.forEach(c=>{try{c.navigate('/')}catch(e){}})))});";
export async function onRequest({ request }) {
  const u = new URL(request.url);
  if (u.pathname === "/qa/sw.js") return new Response(SW, { headers: { "content-type": "application/javascript; charset=utf-8", "cache-control": "no-store" } });
  const r = u.searchParams.get("r");
  return Response.redirect(u.origin + (r && /^[a-f0-9]{32}$/.test(r) ? "/qr?t=" + r : "/"), 302);
}
