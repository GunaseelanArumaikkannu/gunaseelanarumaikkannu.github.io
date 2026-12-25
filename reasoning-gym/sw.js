// Offline support for the standalone website. Change VERSION whenever a file below changes.
const VERSION = 'rg-11';
const FILES = ['./', 'index.html', 'privacy.html', 'chess.js', 'chess-bank.js', 'gen.js', 'manifest.webmanifest', 'fonts/fonts.css',
  'fonts/red-hat-display-latin.woff2', 'fonts/red-hat-display-latin-ext.woff2', 'fonts/red-hat-text-latin.woff2', 'fonts/red-hat-text-latin-ext.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// Serve from the cache at once, and refresh the cached copy in the background for the next visit.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; });
    if (hit) { e.waitUntil(net.catch(() => { })); return hit; }
    return net.catch(() => cache.match('index.html'));
  }));
});
