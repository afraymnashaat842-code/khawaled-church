/* sw.js — Service Worker للتشغيل بدون إنترنت 100% */
const CACHE_NAME = 'church-v1797372621';
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./css/pro-features.css",
  "./js/pro-features.js",
  "./css/mobile-fix.css",
  "./js/enhancements.js",
  "./main.js",
  "./manifest.json",
  "./package.json",
  "./assets/icon.ico",
  "./assets/icon.png",
  "./assets/icon.svg",
  "./css/style.css",
  "./data/bible.js",
  "./data/extras.js",
  "./data/hymns.js",
  "./data/katameros.js",
  "./data/liturgy.js",
  "./data/pascha.js",
  "./data/synaxarium.js",
  "./data/tasbeha.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./js/app.js",
  "./js/coptic.js",
  "./js/core.js",
  "./js/data-agpeya.js",
  "./js/data-liturgy.js",
  "./js/data-misc.js",
  "./js/data-pascha.js",
  "./js/data-prayers.js",
  "./js/view-bible.js",
  "./js/view-home.js",
  "./js/view-liturgy.js",
  "./js/view-more.js",
  "./js/view-prayers.js"
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const BATCH = 6;
    for (let i = 0; i < PRECACHE_URLS.length; i += BATCH) {
      const slice = PRECACHE_URLS.slice(i, i + BATCH);
      await Promise.allSettled(slice.map(async (u) => {
        try {
          const resp = await fetch(new Request(encodeURI(u), { cache: 'reload' }));
          if (resp && resp.ok) await cache.put(u, resp);
        } catch (e) {}
      }));
    }
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(req, { ignoreSearch: true });
    if (cached) return cached;
    try {
      const net = await fetch(req);
      if (net && net.ok) cache.put(req, net.clone());
      return net;
    } catch (e) {
      if (req.mode === 'navigate') {
        const fallback = await cache.match('./index.html');
        if (fallback) return fallback;
      }
      throw e;
    }
  })());
});
