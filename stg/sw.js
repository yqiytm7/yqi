// YQI app shell: always fetch fresh from the network (data stays live); only the icons are kept for offline start.
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open("yqi-shell-v10").then(c => c.addAll(["icon-192.png", "icon-512.png"])).catch(() => {})); });
self.addEventListener("activate", e => { e.waitUntil(self.clients.claim()); });
// The app page: kept on the phone so YQI opens instantly; the newest copy is fetched in the background.
// A new page is kept only after its own code files are on the phone too: otherwise YQI could not start without internet right after an update.
const need = /(^|\/)(owner|app|qci)\.js$/;
async function keepPage(c, r) {
  const t = await r.clone().text(), base = self.registration.scope, L = [...t.matchAll(/(?:data-)?src="([^"]+\.js\?v=[^"]+)"/g)].map(m => new URL(m[1], base).href).filter(x => x.indexOf(self.location.origin) === 0);
  const app = L.find(x => /\/app\.js\?/.test(x)); if (!app) throw new Error("page"); L.push(app.replace(/app\.js/, "qci.js"));
  const js = await caches.open(JSC), had = await c.match(PKEY).then(h => h ? h.text() : "");
  for (const x of new Set(L)) { if (await js.match(x)) continue; const u = new URL(x);
    try { const f = await fetch(x, { cache: "no-cache" }); if (!f.ok) throw new Error(x); if (/\/app\.js$/.test(u.pathname) && (await f.clone().text()).indexOf('var V = "' + u.searchParams.get("v") + '"') < 0) throw new Error("older"); await js.put(x, f); } catch (e) { if (need.test(u.pathname)) throw e; } }
  await c.put(PKEY, r);
  // the files of this page and of the one before it stay (it can still be open); older ones go
  const vs = (t + had).match(/\.js\?v=[^"]+/g) || [], ok = new Set(vs.map(v => v.split("v=")[1]));
  for (const k of await js.keys()) if (!ok.has(new URL(k.url).searchParams.get("v"))) await js.delete(k);
}
const PAGE = "yqi-page-v3", PKEY = "/__yqi_page", LIB = "yqi-lib-v1", JSC = "yqi-js-v1";
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => /^yqi-page-/.test(k) && k !== PAGE).map(k => caches.delete(k))))); });
// a copy of app.js saved during a publish can be the older file under the newer link: drop any that does not match its link
self.addEventListener("activate", e => { e.waitUntil(caches.open(JSC).then(c => c.keys().then(ks => Promise.all(ks.filter(k => /\/app\.js\?/.test(k.url)).map(k => c.match(k).then(r => r ? r.text() : "").then(t => { const vv = new URL(k.url).searchParams.get("v") || ""; if (t.indexOf('var V = "' + vv + '"') < 0) return c.delete(k); }))))).catch(() => {})); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (u.origin === location.origin && u.pathname.indexOf("/qa/") === 0) return; // the QA app (/qa/) has its own service worker
  // libraries (Firebase, charts, fonts) are versioned: keep a copy so YQI also starts without internet
  if (u.origin !== location.origin) {
    if (/(^|\.)gstatic\.com$|cdnjs\.cloudflare\.com$|cdn\.jsdelivr\.net$|fonts\.googleapis\.com$|unpkg\.com$/.test(u.hostname) && !/firestore|googleapis\.com\/v1|identitytoolkit|securetoken/.test(u.href)) {
      e.respondWith(caches.open(LIB).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok || r.type === "opaque") c.put(e.request, r.clone()).catch(() => {}); return r; }))));
    }
    return;
  }
  const scope = self.registration.scope.replace(location.origin, "");
  // app code files carry the version in the link (app.js?v=…): keep them on the phone, so YQI starts at once
  if (/\.js$/.test(u.pathname) && u.searchParams.has("v") && !/\/sw\.js$/.test(u.pathname)) {
    e.respondWith(caches.open(JSC).then(c => c.match(e.request).then(hit => hit || fetch(e.request, { cache: "no-cache" }).then(r => {
      if (r && r.ok) { const cp = r.clone(); const vv = u.searchParams.get("v") || ""; (/\/app\.js$/.test(u.pathname) ? r.clone().text().then(t => t.indexOf('var V = "' + vv + '"') >= 0) : Promise.resolve(true)).then(okv => { if (okv) return c.put(e.request, cp); }).catch(() => {}); }
      return r; }))));
    return;
  }
  const isPage = (e.request.mode === "navigate" && (u.pathname === scope || /\/index\.html$/.test(u.pathname))) || u.pathname === scope || /\/index\.html$/.test(u.pathname);
  // right after "Refresh": the new page comes from the network and is kept for the next start
  if (isPage && u.searchParams.has("nc")) { const p = fetch(e.request); e.respondWith(p.then(r => { if (r && r.ok) { const cp = r.clone(); e.waitUntil(caches.open(PAGE).then(c => keepPage(c, cp)).catch(() => {})); } return r; }).catch(() => caches.open(PAGE).then(c => c.match(PKEY)).then(h => h || Response.error()))); return; }
  if (!isPage) { e.respondWith(fetch(e.request).catch(() => caches.match(e.request))); return; }
  // Open at once from the kept copy and fetch the newest copy in the background (the app shows "new version, Refresh" when one is published).
  // With no kept copy yet, wait for the network.
  e.respondWith(caches.open(PAGE).then(c => {
    const net = fetch(u.origin + u.pathname, { cache: "no-store", credentials: "same-origin" }).then(r => { if (r && r.ok) { const cp = r.clone(); return { r, kept: keepPage(c, cp).catch(() => {}) }; } throw new Error("bad"); });
    return c.match(PKEY).then(hit => { e.waitUntil(net.then(n => n.kept, () => {})); if (hit) return hit; return net.then(n => n.r, () => Response.error()); });
  }));
});
// YQI Chat: messages and calls that arrive while the app is closed (push server) or in the background
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = {title: "YQI", body: e.data ? e.data.text() : ""}; }
  const n = Object.assign({}, d.data || {}, d.notification || {}, d.notification || d.data ? {} : d);
  const call = n.kind === "call";
  e.waitUntil(self.registration.showNotification(n.title || "YQI Chat", {
    body: n.body || "", icon: "icon-192.png", badge: "icon-192.png", tag: n.tag || (call ? "call" : "msg"), renotify: true,
    requireInteraction: call, vibrate: call ? [500, 250, 500, 250, 500, 250, 500] : [200, 100, 200], data: {cid: n.cid || "", call: call}
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close(); const cid = (e.notification.data || {}).cid || "";
  e.waitUntil(self.clients.matchAll({type: "window", includeUncontrolled: true}).then(list => {
    for (const c of list) { if (c.url.indexOf(self.registration.scope) === 0) { c.postMessage({yqcOpen: 1, cid: cid}); return c.focus(); } }
    return self.clients.openWindow("./?chat=" + encodeURIComponent(cid));
  }));
});
