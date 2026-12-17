/* sw.js — محرك الأوفلاين الكامل ١٠٠٪ (يشمل الـ ١١ موسماً كاملة للألحان) */
const CACHE_NAME = 'church-full2338-webp-v15';
const PRECACHE_URLS = [
  "./index.html",
  "./main.js",
  "./manifest.json",
  "./package.json",
  "./assets/icon.ico",
  "./assets/icon.png",
  "./assets/icon.svg",
  "./css/hymns-osama.css",
  "./css/mobile-fix.css",
  "./css/pro-features.css",
  "./css/style.css",
  "./data/bible.js",
  "./data/extras.js",
  "./data/hymns-index.js",
  "./data/hymns.js",
  "./data/katameros.js",
  "./data/liturgy.js",
  "./data/pascha.js",
  "./data/synaxarium.js",
  "./data/tasbeha.js",
  "./data/seasons/s_01_annual.js",
  "./data/seasons/s_02_nayrouz.js",
  "./data/seasons/s_03_kiahk_nativity.js",
  "./data/seasons/s_04_epiphany.js",
  "./data/seasons/s_05_great_lent.js",
  "./data/seasons/s_06_palm_sunday.js",
  "./data/seasons/s_07_pascha.js",
  "./data/seasons/s_08_pascha_psalms.js",
  "./data/seasons/s_09_bright_sat.js",
  "./data/seasons/s_10_pentecost.js",
  "./data/seasons/s_11_tasbeha1.js",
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
  "./js/enhancements.js",
  "./js/hymns-osama.js",
  "./js/pro-features.js",
  "./js/view-bible.js",
  "./js/view-home.js",
  "./js/view-liturgy.js",
  "./js/view-more.js",
  "./js/view-prayers.js"
];

async function broadcast(msg) {
  try {
    const clients = await self.clients.matchAll({ includeUncontrolled: true, type: 'window' });
    for (const c of clients) c.postMessage(msg);
  } catch (e) {}
}

async function cleanResponse(resp) {
  if (!resp || !resp.redirected) return resp;
  const body = await resp.blob();
  return new Response(body, { status: resp.status, statusText: resp.statusText, headers: resp.headers });
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const total = PRECACHE_URLS.length;
    let done = 0;
    const BATCH = 4;
    await broadcast({ type: 'OFFLINE_PROGRESS', done: 0, total });
    for (let i = 0; i < total; i += BATCH) {
      const slice = PRECACHE_URLS.slice(i, i + BATCH);
      await Promise.all(slice.map(async (u) => {
        try {
          const fullUrl = new URL(u, self.registration.scope).href;
          const resp = await fetch(new Request(fullUrl, { cache: 'no-cache' }));
          if (resp && resp.ok) {
            const clean = await cleanResponse(resp.clone());
            await cache.put(fullUrl, clean);
            if (u === './index.html') await cache.put(self.registration.scope, clean.clone());
          }
        } catch (e) {}
        done++;
      }));
      await broadcast({ type: 'OFFLINE_PROGRESS', done, total });
    }
    await broadcast({ type: 'OFFLINE_READY', total });
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)));
    await self.clients.claim();
    await broadcast({ type: 'OFFLINE_READY', total: PRECACHE_URLS.length });
  })());
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || event.request.url.includes('workers.dev')) return;
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(req, { ignoreSearch: true });
    if (cached) return cached;
    if (req.mode === 'navigate') {
      try {
        const net = await fetch(req);
        if (net && net.ok) cache.put(new URL('./index.html', self.registration.scope).href, await cleanResponse(net.clone()));
        return net;
      } catch (e) {
        const fb = (await cache.match(new URL('./index.html', self.registration.scope).href, { ignoreSearch: true })) || (await cache.match(self.registration.scope, { ignoreSearch: true }));
        if (fb) return fb;
      }
    }
    try {
      const net = await fetch(req);
      if (net && net.ok) cache.put(req.url, await cleanResponse(net.clone()));
      return net;
    } catch (e) {
      return new Response('', { status: 503 });
    }
  })());
});
