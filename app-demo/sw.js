/* Service worker : l'app s'ouvre même hors connexion (coque mise en cache). */
const CACHE = 'alba-demandes-v6';
const SHELL = ['./', 'index.html', 'app.css', 'theme.css', 'devis.js', 'app.js', 'assets/hero-shader.js', 'manifest.webmanifest', 'assets/tokens.css', 'assets/icons.svg',
  'assets/logo-alba-260.webp', 'assets/logo-alba-blanc-260.webp', 'assets/carla-avatar.webp', 'assets/fabrice-avatar.webp',
  'assets/icon-192.png', 'assets/fonts/dm-sans-latin-400-normal.woff2', 'assets/fonts/dm-sans-latin-500-normal.woff2'];

self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then((res) => {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(e.request, copy));
    return res;
  }).catch(() => caches.match(e.request)));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((list) => (list[0] ? list[0].focus() : self.clients.openWindow('./#/demandes'))));
});
