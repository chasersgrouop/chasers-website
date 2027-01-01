// Chasers Group app: opens fast and keeps working with a weak signal.
// Pages: the newest version from the internet; if that takes over 1.2 seconds, the saved one (the newest is then saved for next time).
// Pictures, fonts and scripts: the saved copy at once, refreshed in the background.
const CACHE = 'chasers-group-app-v2';
const A = '/assets/';
const CORE = ['/app/', '/app/manifest.webmanifest', '/app/icon-192.png', A + 'fonts/plus-jakarta-sans-latin.woff2', A + 'brand/cg-lockup-edge-sm.png', A + 'brand/chasers-captain-head.png',
  A + 'challenge-config.js', A + 'brand/chasers-captain-sm.png', A + 'chat.js?v=6', A + 'photos/app-pack.jpg', A + 'photos/app-smile.jpg', A + 'photos/app-start.jpg', A + 'photos/app-stride.jpg', A + 'photos/ev-gn.jpg', A + 'photos/ev-cd.jpg?v=2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => Promise.all(CORE.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => 0)))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k.indexOf('chasers-group-app') === 0).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || req.headers.has('range')) return;
  const page = req.mode === 'navigate';
  if (!page && !url.pathname.startsWith(A) && !url.pathname.startsWith('/app/') && url.pathname !== '/results.html') return;
  const key = page ? '/app/' : req;
  const net = fetch(req).then((r) => { if (r.ok && r.type === 'basic') { const c = r.clone(); e.waitUntil(caches.open(CACHE).then((x) => x.put(key, c))); } return r; });
  const saved = caches.open(CACHE).then((c) => c.match(key));
  e.waitUntil(net.catch(() => 0));
  e.respondWith(page
    ? Promise.race([net, new Promise((ok) => setTimeout(ok, 1200))]).catch(() => 0).then((r) => r || saved.then((s) => s || net))
    : saved.then((s) => s || net));
});
