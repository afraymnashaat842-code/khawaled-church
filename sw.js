/* sw.js — محرك الأوفلاين الكامل ١٠٠٪ (يشمل الـ ١١ موسماً كاملة للألحان) */
const CACHE_NAME = 'rafiqi-offline-v21';
const UPDATE_NOTE = 'تحديث رفيقي v14 — استوديو كروت عصري (Editorial/Glass)، ثيمات أعياد شاملة تغيّر كامل الأجواء، مساعد صوتي هجين (فوري + دقيق AI)، وتنظيم جديد للرئيسية والتنقل';
const PRECACHE_URLS = [
  "./index.html",
  "./creative-suite.js",
  "./js/ai-smart-upgrade.js",
  "./js/ai-assistant.js",
  "./data/qa-db.js",
  "./main.js",
  "./manifest.json",
  "./package.json",
  "./assets/icon.ico",
  "./assets/icon.png",
  "./assets/icon.svg",
  "./assets/intro.mp3",
  "./css/hymns-osama.css",
  "./css/seasonal-themes.css",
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
  "./js/view-prayers.js",
  "./js/push-reminders.js",
  "./js/v10-smart.js",
  "./js/voice-assistant.js",
  "./js/ai-card-studio.js",
  "./js/seasonal-themes.js",
  "./js/church-mode.js"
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
    await broadcast({ type: 'OFFLINE_READY', total: PRECACHE_URLS.length, version: CACHE_NAME, note: UPDATE_NOTE });
    await broadcast({ type: 'APP_UPDATED', version: CACHE_NAME, note: UPDATE_NOTE });
  })());
});

async function fetchWithTimeout(req, ms) {
  if (typeof AbortController === 'undefined') return fetch(req);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(req, { cache: 'no-cache', signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || req.url.includes('workers.dev')) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js')) return;
  const scopePath = new URL(self.registration.scope).pathname;
  const isHtmlNav = req.mode === 'navigate' || url.pathname === scopePath || url.pathname.endsWith('/index.html');

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);

    // فتح فوري لصفحة index.html من الكاش مع تحديثها في الخلفية بدون تأخير الإقلاع
    if (isHtmlNav) {
      const indexUrl = new URL('./index.html', self.registration.scope).href;
      const cachedPage = (await cache.match(indexUrl, { ignoreSearch: true })) || (await cache.match(self.registration.scope, { ignoreSearch: true }));
      const bgRefresh = fetchWithTimeout(req, 4000).then(async (net) => {
        if (net && net.ok) {
          const clean = await cleanResponse(net.clone());
          await cache.put(indexUrl, clean.clone());
          await cache.put(self.registration.scope, clean);
        }
        return net;
      }).catch(() => null);
      if (cachedPage) {
        event.waitUntil(bgRefresh);
        return cachedPage;
      }
      const netFirst = await bgRefresh;
      if (netFirst && netFirst.ok) return netFirst;
    }

    const cached = await cache.match(req, { ignoreSearch: true });
    if (cached) {
      const rangeHeader = req.headers.get('range');
      if (rangeHeader) {
        try {
          const buf = await cached.clone().arrayBuffer();
          const m = /bytes=(\d*)-(\d*)/.exec(rangeHeader);
          if (m) {
            const total = buf.byteLength;
            const start = m[1] ? parseInt(m[1], 10) : 0;
            const end = m[2] ? Math.min(parseInt(m[2], 10), total - 1) : total - 1;
            if (start <= end && start < total) {
              const sliced = buf.slice(start, end + 1);
              return new Response(sliced, {
                status: 206,
                statusText: 'Partial Content',
                headers: {
                  'Content-Type': cached.headers.get('Content-Type') || 'audio/mpeg',
                  'Content-Range': 'bytes ' + start + '-' + end + '/' + total,
                  'Accept-Ranges': 'bytes',
                  'Content-Length': String(sliced.byteLength)
                }
              });
            }
          }
        } catch (e) {}
      }
      return cached;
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

/* === إشعارات آية اليوم (محلي + نقر الإشعار + جاهزية Web Push) === */
let votdState = null;

self.addEventListener('message', (event) => {
  const d = event.data || {};
  if (d.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  if (d.type === 'VOTD_SYNC_CONFIG') {
    votdState = {
      enabled: Boolean(d.enabled),
      time: d.time || '08:00',
      dateKey: d.dateKey || '',
      verseText: d.verseText || '',
      verseRef: d.verseRef || ''
    };
  }
});

self.addEventListener('push', (event) => {
  let raw = {};
  try {
    raw = event.data ? event.data.json() : {};
  } catch (e) {
    raw = { body: event.data ? event.data.text() : '' };
  }
  const payload = (raw && raw.notification && typeof raw.notification === 'object') ? raw.notification : raw;
  const title = payload.title || '✝ آيتك الخاصة اليوم';
  const body = payload.body || 'افتح التطبيق لقراءة آيتك اليوم والحفاظ على الاستريك';
  const url = payload.navigate || payload.url || (raw && raw.url) || './index.html?votd=1';
  const tag = payload.tag || (raw && raw.tag) || ('votd-push-' + new Date().toISOString().slice(0, 10));
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: './icons/icon-192.png',
      badge: './icons/icon-192.png',
      dir: 'rtl',
      lang: 'ar',
      tag,
      renotify: true,
      data: { url }
    })
  );
});

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'votd-daily' && votdState && votdState.enabled && votdState.verseText) {
    event.waitUntil(
      self.registration.showNotification('✝ آيتك الخاصة اليوم — ' + votdState.verseRef, {
        body: '«' + votdState.verseText + '»',
        icon: './icons/icon-192.png',
        badge: './icons/icon-192.png',
        dir: 'rtl',
        lang: 'ar',
        tag: 'votd-' + (votdState.dateKey || new Date().toISOString().slice(0, 10)),
        data: { url: './index.html?votd=1' }
      })
    );
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const rawUrl = (event.notification.data && event.notification.data.url) || './index.html?votd=1';
  const targetUrlObj = new URL(rawUrl, self.registration.scope);
  const targetUrl = targetUrlObj.href;
  const targetHash = targetUrlObj.hash || '';
  const isVotd = targetUrlObj.searchParams.get('votd') === '1';
  event.waitUntil((async () => {
    const allClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of allClients) {
      if (c.url.startsWith(self.registration.scope)) {
        try { await c.focus(); } catch (e) {}
        if (targetHash) c.postMessage({ type: 'NAVIGATE_HASH', hash: targetHash });
        else if (isVotd) c.postMessage({ type: 'OPEN_VOTD' });
        return;
      }
    }
    if (self.clients.openWindow) {
      await self.clients.openWindow(targetUrl);
    }
  })());
});
