/* ألعاب سيليا - service worker: يخزن كل حاجة عشان تشتغل من غير نت */
const CACHE = 'celia-games-v1';
const ASSETS = [
  './',
  './index.html',
  './animal-world.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './aw-names1.js',
  './aw-names2.js',
  './aw-snd1.js',
  './aw-snd2.js'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(ASSETS.map(async url => {
      try {
        const res = await fetch(new Request(url, { cache: 'reload' }));
        if (res && (res.ok || res.type === 'opaque')) await cache.put(url, res.clone());
      } catch (e) { /* skip one bad file, keep the rest */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

async function putIfOk(request, response) {
  try {
    if (response && (response.ok || response.type === 'opaque')) {
      const cache = await caches.open(CACHE);
      await cache.put(request, response.clone());
    }
  } catch (e) {}
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      const cached = await caches.match(req, { ignoreSearch: true });
      if (cached) {
        fetch(req).then(r => putIfOk(req, r)).catch(() => {});
        return cached;
      }
      try {
        const res = await fetch(req);
        putIfOk(req, res);
        return res;
      } catch (e) {
        return (await caches.match('./index.html')) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(req);
    if (cached) {
      fetch(req).then(r => putIfOk(req, r)).catch(() => {});
      return cached;
    }
    try {
      const res = await fetch(req);
      putIfOk(req, res);
      return res;
    } catch (e) {
      return Response.error();
    }
  })());
});
