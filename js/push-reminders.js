/* ============================================================================
   push-reminders.js — إشعارات سحابية (Web Push) لآية اليوم ومنبّه صلوات الأجبية
   كنيسة الملاك ميخائيل والأنبا شنودة (khawaled-church)
   متصل بنفس السيرفر السحابي: church-push (Cloudflare Worker + KV)
   ============================================================================ */
(function () {
  'use strict';

  var WORKER_URL = 'https://church-push.afraymnashaat842.workers.dev';
  var CHURCH_ID = 'khawaled-church';
  var DEFAULT_VAPID_PUBLIC_KEY = 'BB-uszCUFdw1zJwEgXqEI1C6xljM6ag6KgyNjLIvlqeAD_Zzcnio2rifpHGWMGLBuHLIZJC1mFNeTHwXGjQFoqs';

  var SEED_KEY = 'church_votd_seed_v1';
  var VOTD_NOTIF_KEY = 'church_votd_notif_v1';
  var AGPEYA_REM_KEY = 'church_agpeya_reminders_v1';
  var LAST_ENDPOINT_KEY = 'church_push_last_endpoint_v1';
  var LAST_SYNC_SIG_KEY = 'church_push_last_sync_sig_v1';
  var LAST_VAPID_KEY = 'church_push_vapid_key_v1';

  var HOURS_DEF = [
    { id: 'prime',    name: 'صلاة باكر',       defTime: '06:00' },
    { id: 'terce',    name: 'الساعة الثالثة',  defTime: '09:00' },
    { id: 'sext',     name: 'الساعة السادسة',  defTime: '12:00' },
    { id: 'none',     name: 'الساعة التاسعة',  defTime: '15:00' },
    { id: 'vespers',  name: 'صلاة الغروب',     defTime: '17:00' },
    { id: 'compline', name: 'صلاة النوم',      defTime: '21:00' },
    { id: 'midnight', name: 'صلاة نصف الليل',  defTime: '23:30' }
  ];

  var cachedVapidKey = '';
  var cardExpanded = false;
  var statusText = '';
  var statusKind = ''; // '' | 'ok' | 'warn'
  var syncInFlight = false;
  var syncQueuedOpts = null;
  var refreshScheduled = false;

  function showToast(msg) {
    if (typeof window.toast === 'function') {
      try { window.toast(msg); return; } catch (e) {}
    }
    var el = document.getElementById('toast');
    if (el) {
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(el._cpTimer);
      el._cpTimer = setTimeout(function () { el.classList.remove('show'); }, 3600);
    }
  }

  function isInAppBrowser() {
    var ua = navigator.userAgent || '';
    var rx = /FBAN|FBAV|FB_IAB|Instagram|WhatsApp|Snapchat|Line\/|MicroMessenger|Twitter|TikTok|Bytedance|;\s*wv\)/i;
    return rx.test(ua);
  }

  function isIos() {
    var rx = /iPhone|iPad|iPod/i;
    return rx.test(navigator.userAgent || '');
  }

  function isIosBrowserNotStandalone() {
    var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
    return isIos() && !standalone;
  }

  function isAndroid() {
    var rx = /Android/i;
    return rx.test(navigator.userAgent || '');
  }

  function getInAppHelpMessage() {
    return '📲 أنت فاتح الرابط من داخل تطبيق تواصل — اضغط على التلات نقط (⋮) فوق واختر «فتح في Chrome» أو المتصفح لتفعيل الإشعارات.';
  }

  function getDeniedHelpMessage() {
    if (isIos()) {
      return '⚠️ الإشعارات محظورة — افتح إعدادات الآيفون ← الإشعارات ← التطبيق وفعّل «السماح بالإشعارات».';
    }
    if (isAndroid()) {
      return '⚠️ الإشعارات محظورة — اضغط علامة الإعدادات/القفل بجانب رابط الموقع ← الأذونات ← الإشعارات ← سماح (وتأكد من فتح إشعارات Chrome).';
    }
    return '⚠️ الإشعارات محظورة من المتصفح — اضغط علامة القفل بجانب الرابط واسمح بالإشعارات لهذا الموقع.';
  }

  function getUserSeed() {
    try {
      var s = localStorage.getItem(SEED_KEY);
      if (s && /^\d+$/.test(s)) return parseInt(s, 10);
    } catch (e) {}
    var seed = 0;
    try {
      if (window.crypto && crypto.getRandomValues) {
        var arr = new Uint32Array(1);
        crypto.getRandomValues(arr);
        seed = (arr[0] % 900000000) + 100000000;
      }
    } catch (e) {}
    if (!seed) seed = Math.floor(Math.random() * 900000000) + 100000000;
    try { localStorage.setItem(SEED_KEY, String(seed)); } catch (e) {}
    return seed;
  }

  function loadVotdPrefs() {
    try {
      var p = JSON.parse(localStorage.getItem(VOTD_NOTIF_KEY) || '{}');
      return {
        enabled: Boolean(p && p.enabled),
        time: (p && typeof p.time === 'string' && /^\d{2}:\d{2}$/.test(p.time)) ? p.time : '08:00'
      };
    } catch (e) {
      return { enabled: false, time: '08:00' };
    }
  }

  function loadAgpeyaPrefs() {
    var out = {};
    var saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(AGPEYA_REM_KEY) || '{}') || {};
    } catch (e) {
      saved = {};
    }
    for (var i = 0; i < HOURS_DEF.length; i++) {
      var h = HOURS_DEF[i];
      var e = saved[h.id];
      out[h.id] = {
        enabled: Boolean(e && e.enabled),
        time: (e && typeof e.time === 'string' && /^\d{2}:\d{2}$/.test(e.time)) ? e.time : h.defTime
      };
    }
    return out;
  }

  function saveAgpeyaPrefs(prefs) {
    try { localStorage.setItem(AGPEYA_REM_KEY, JSON.stringify(prefs)); } catch (e) {}
  }

  function countEnabledAgpeya(prefs) {
    var c = 0;
    for (var i = 0; i < HOURS_DEF.length; i++) {
      if (prefs[HOURS_DEF[i].id] && prefs[HOURS_DEF[i].id].enabled) c++;
    }
    return c;
  }

  function getTzMinutes() {
    return -new Date().getTimezoneOffset();
  }

  function fmtTzLabel(mins) {
    var sign = mins >= 0 ? '+' : '-';
    var abs = Math.abs(mins);
    var hh = Math.floor(abs / 60);
    var mm = abs % 60;
    return 'UTC' + sign + hh + (mm ? (':' + (mm < 10 ? '0' + mm : mm)) : '');
  }

  function urlBase64ToUint8Array(base64String) {
    var s = String(base64String || '').replace(/-/g, '+').replace(/_/g, '/');
    var pad = s.length % 4 ? '='.repeat(4 - (s.length % 4)) : '';
    var raw = atob(s + pad);
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  function uint8ToB64u(buf) {
    if (!buf) return '';
    var bytes = new Uint8Array(buf);
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function fetchWithTimeout(url, opts, ms) {
    opts = opts || {};
    if (typeof AbortController === 'undefined') return fetch(url, opts);
    var ctrl = new AbortController();
    var timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, ms || 8000);
    opts.signal = ctrl.signal;
    return fetch(url, opts).finally(function () { clearTimeout(timer); });
  }

  function getVapidPublicKey() {
    if (cachedVapidKey) return Promise.resolve(cachedVapidKey);
    return fetchWithTimeout(WORKER_URL + '/vapid-public-key', { cache: 'no-store' }, 5000)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && d.ok && d.publicKey) {
          cachedVapidKey = d.publicKey;
          try { localStorage.setItem(LAST_VAPID_KEY, d.publicKey); } catch (e) {}
          return cachedVapidKey;
        }
        throw new Error('no-key');
      })
      .catch(function () {
        var stored = '';
        try { stored = localStorage.getItem(LAST_VAPID_KEY) || ''; } catch (e) {}
        cachedVapidKey = stored || DEFAULT_VAPID_PUBLIC_KEY;
        return cachedVapidKey;
      });
  }

  function isPushSupported() {
    return ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window);
  }

  function ensurePushSubscription(askPermission) {
    if (isInAppBrowser()) {
      if (askPermission) showToast(getInAppHelpMessage());
      return Promise.resolve(null);
    }
    if (isIosBrowserNotStandalone()) {
      if (askPermission) showToast('📲 على الآيفون: اضغط مشاركة ← إضافة للشاشة الرئيسية ثم افتح التطبيق وفعّل الإشعارات.');
      return Promise.resolve(null);
    }
    if (!isPushSupported()) {
      if (askPermission) showToast('⚠️ هذا المتصفح لا يدعم الإشعارات السحابية.');
      return Promise.resolve(null);
    }
    if (Notification.permission === 'denied') {
      if (askPermission) showToast(getDeniedHelpMessage());
      return Promise.resolve(null);
    }

    var permPromise = Notification.permission === 'granted'
      ? Promise.resolve('granted')
      : (askPermission ? Notification.requestPermission() : Promise.resolve('default'));

    return permPromise.then(function (perm) {
      if (perm !== 'granted') {
        if (askPermission && perm === 'denied') showToast(getDeniedHelpMessage());
        else if (askPermission) showToast('لم يتم منح إذن الإشعارات');
        return null;
      }
      return Promise.all([navigator.serviceWorker.ready, getVapidPublicKey()]).then(function (res) {
        var reg = res[0];
        var pubKey = res[1];
        if (!reg || !reg.pushManager || !pubKey) return null;

        return reg.pushManager.getSubscription().then(function (existing) {
          if (existing) {
            var curKey = '';
            try {
              if (existing.options && existing.options.applicationServerKey) {
                curKey = uint8ToB64u(existing.options.applicationServerKey);
              }
            } catch (e) {}
            if (!curKey || curKey === pubKey) return existing;
            return existing.unsubscribe().catch(function () {}).then(function () {
              return reg.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(pubKey)
              });
            });
          }
          return reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(pubKey)
          });
        });
      });
    }).catch(function () {
      return null;
    });
  }

  function buildSyncSignature(endpoint, votd, prayers, tz, seed) {
    var activeHrs = [];
    for (var i = 0; i < HOURS_DEF.length; i++) {
      var id = HOURS_DEF[i].id;
      var h = prayers[id];
      if (h && h.enabled) activeHrs.push(id + '@' + h.time);
    }
    return [
      CHURCH_ID,
      endpoint || '',
      tz,
      seed,
      votd.enabled ? ('v:' + votd.time) : 'v:off',
      activeHrs.join(',')
    ].join('|');
  }

  function setCardStatus(text, kind) {
    statusText = text || '';
    statusKind = kind || '';
    var el = document.getElementById('agp-rem-status');
    if (el) {
      el.textContent = statusText;
      el.className = 'agp-rem-status' + (statusKind ? (' is-' + statusKind) : '');
    }
  }

  function doSyncToWorker(opts) {
    opts = opts || {};
    var votd = opts.votdOverride || loadVotdPrefs();
    var prayers = loadAgpeyaPrefs();
    var hasAny = Boolean(votd.enabled || countEnabledAgpeya(prayers) > 0);
    var tz = getTzMinutes();
    var seed = getUserSeed();

    if (!hasAny) {
      var lastEp = '';
      try { lastEp = localStorage.getItem(LAST_ENDPOINT_KEY) || ''; } catch (e) {}
      var clearLocal = function () {
        try {
          localStorage.removeItem(LAST_ENDPOINT_KEY);
          localStorage.removeItem(LAST_SYNC_SIG_KEY);
        } catch (e) {}
      };

      var epPromise = lastEp
        ? Promise.resolve(lastEp)
        : (isPushSupported()
          ? navigator.serviceWorker.ready.then(function (r) { return r.pushManager.getSubscription(); }).then(function (s) { return s ? s.endpoint : ''; }).catch(function () { return ''; })
          : Promise.resolve(''));

      return epPromise.then(function (ep) {
        if (!ep || navigator.onLine === false) {
          clearLocal();
          return { ok: true, removed: true };
        }
        return fetchWithTimeout(WORKER_URL + '/unsubscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint: ep })
        }, 7000).then(function () {
          clearLocal();
          setCardStatus('تم إيقاف الإشعارات السحابية', '');
          return { ok: true, removed: true };
        }).catch(function () {
          return { ok: false };
        });
      });
    }

    if (navigator.onLine === false) {
      setCardStatus('⚠️ لا يوجد اتصال — ستتم المزامنة تلقائياً عند عودة الإنترنت', 'warn');
      return Promise.resolve({ ok: false, offline: true });
    }

    return ensurePushSubscription(Boolean(opts.askPermission)).then(function (sub) {
      if (!sub || !sub.endpoint) {
        if (opts.askPermission) setCardStatus('⚠️ فعّل إذن الإشعارات لحفظ المواعيد على السيرفر', 'warn');
        return { ok: false, reason: 'no-sub' };
      }

      var sig = buildSyncSignature(sub.endpoint, votd, prayers, tz, seed);
      var prevSig = '';
      try { prevSig = localStorage.getItem(LAST_SYNC_SIG_KEY) || ''; } catch (e) {}
      if (!opts.force && prevSig === sig) {
        setCardStatus('☁️ متصل بالسحابة (' + fmtTzLabel(tz) + ') — تصلك المواعيد حتى والتطبيق مغلق', 'ok');
        return { ok: true, skipped: true };
      }

      var subJson = (typeof sub.toJSON === 'function') ? sub.toJSON() : {
        endpoint: sub.endpoint,
        keys: {
          p256dh: uint8ToB64u(sub.getKey && sub.getKey('p256dh')),
          auth: uint8ToB64u(sub.getKey && sub.getKey('auth'))
        }
      };

      var payload = {
        subscription: subJson,
        church: CHURCH_ID,
        seed: seed,
        tzMinutes: tz,
        votdEnabled: Boolean(votd.enabled),
        votdTime: votd.time || '08:00',
        prayerHours: prayers
      };

      return fetchWithTimeout(WORKER_URL + '/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }, 9000).then(function (r) {
        return r.json().then(function (d) { return { status: r.status, ok: r.ok, data: d }; });
      }).then(function (res) {
        if (res.ok && res.data && res.data.ok) {
          try {
            localStorage.setItem(LAST_ENDPOINT_KEY, sub.endpoint);
            localStorage.setItem(LAST_SYNC_SIG_KEY, sig);
          } catch (e) {}
          setCardStatus('☁️ تم الحفظ والمزامنة (' + fmtTzLabel(tz) + ') — تصلك المواعيد والتطبيق مغلق', 'ok');
          return res.data;
        }
        setCardStatus('⚠️ تعذر الحفظ على السيرفر (كود ' + res.status + ')', 'warn');
        return { ok: false, status: res.status };
      }).catch(function () {
        setCardStatus('⚠️ تعذر الاتصال بالسيرفر الآن — حاول مرة أخرى', 'warn');
        return { ok: false, network: true };
      });
    });
  }

  function syncToWorker(opts) {
    if (syncInFlight) {
      syncQueuedOpts = opts || {};
      return Promise.resolve({ ok: true, queued: true });
    }
    syncInFlight = true;
    return doSyncToWorker(opts).finally(function () {
      syncInFlight = false;
      if (syncQueuedOpts) {
        var next = syncQueuedOpts;
        syncQueuedOpts = null;
        syncToWorker(next);
      }
    });
  }

  function syncFromVotd(prefs) {
    var clean = {
      enabled: Boolean(prefs && prefs.enabled),
      time: (prefs && typeof prefs.time === 'string' && /^\d{2}:\d{2}$/.test(prefs.time)) ? prefs.time : '08:00'
    };
    return syncToWorker({ askPermission: clean.enabled, votdOverride: clean, force: false });
  }

  function sendTestPush(kind) {
    kind = kind === 'prayer' ? 'prayer' : 'votd';
    if (navigator.onLine === false) {
      if (kind === 'prayer') showToast('🟡 أنت غير متصل بالإنترنت — يتطلب اختبار السيرفر اتصالاً بالشبكة');
      return Promise.resolve(false);
    }

    return ensurePushSubscription(true).then(function (sub) {
      if (!sub || !sub.endpoint) return false;

      var subJson = (typeof sub.toJSON === 'function') ? sub.toJSON() : {
        endpoint: sub.endpoint,
        keys: {
          p256dh: uint8ToB64u(sub.getKey && sub.getKey('p256dh')),
          auth: uint8ToB64u(sub.getKey && sub.getKey('auth'))
        }
      };

      return fetchWithTimeout(WORKER_URL + '/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subscription: subJson,
          church: CHURCH_ID,
          kind: kind,
          seed: getUserSeed(),
          tzMinutes: getTzMinutes()
        })
      }, 10000).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) {
          if (r.ok && d && d.ok) {
            if (kind === 'prayer') {
              showToast('☁️ تم إرسال إشعار سحابي حقيقي لمنبّه الأجبية (كود ' + (d.status || 201) + ')');
              setCardStatus('✅ نجح الإرسال السحابي التجريبي (' + (d.provider || 'push') + ' ' + (d.status || 201) + ')', 'ok');
            } else {
              showToast('☁️ تم إرسال إشعار آيتك اليوم من السيرفر بنجاح!');
            }
            return true;
          }
          var errCode = (d && d.status) || r.status;
          if (kind === 'prayer') {
            showToast('⚠️ تعذر الإرسال من السيرفر (كود ' + errCode + ')');
            setCardStatus('⚠️ تعذر الإرسال التجريبي (كود ' + errCode + ')', 'warn');
          }
          return false;
        });
      }).catch(function () {
        if (kind === 'prayer') {
          showToast('⚠️ تأخر الاتصال بسيرفر الإشعارات — حاول مرة أخرى');
          setCardStatus('⚠️ تأخر الاتصال بسيرفر الإشعارات', 'warn');
        }
        return false;
      });
    });
  }

  /* =========================================================
     واجهة «منبّه مواعيد صلوات الأجبية» داخل صفحة #/agpeya
     ========================================================= */
  function injectStyles() {
    if (document.getElementById('agp-rem-style')) return;
    var st = document.createElement('style');
    st.id = 'agp-rem-style';
    st.textContent = [
      '#agp-reminder-card{margin:0 0 12px;border-radius:16px;background:var(--mc-card,#fff);color:var(--mc-ink,#24141a);border:1.5px solid var(--mc-gold,#c6972c);box-shadow:var(--mc-shadow,0 2px 12px rgba(42,16,24,.06));overflow:hidden;direction:rtl;font-family:inherit;box-sizing:border-box}',
      '#agp-reminder-card *{box-sizing:border-box}',
      '.agp-rem-hdr{width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;background:transparent;border:0;color:inherit;font-family:inherit;cursor:pointer;text-align:right}',
      '.agp-rem-hdr:hover{background:var(--mc-gold-soft,rgba(198,151,44,.12))}',
      '.agp-rem-hl{display:flex;align-items:center;gap:10px;min-width:0}',
      '.agp-rem-ic{width:38px;height:38px;border-radius:11px;background:var(--mc-gold-soft,rgba(198,151,44,.15));border:1px solid rgba(198,151,44,.4);display:inline-flex;align-items:center;justify-content:center;font-size:19px;flex-shrink:0}',
      '.agp-rem-ht b{display:block;font-size:14px;font-weight:800;line-height:1.25}',
      '.agp-rem-ht small{display:block;font-size:11.5px;color:var(--mc-muted,#6e5a60);margin-top:2px;line-height:1.3}',
      '.agp-rem-chev{font-size:13px;font-weight:800;opacity:.75;flex-shrink:0}',
      '.agp-rem-body{padding:0 14px 14px;border-top:1px solid var(--mc-line,rgba(138,102,42,.16))}',
      '.agp-rem-note{margin:10px 0;padding:8px 11px;border-radius:11px;background:rgba(229,193,88,.16);border:1px solid rgba(198,151,44,.5);font-size:12px;line-height:1.5;font-weight:700}',
      '.agp-rem-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:10px 0}',
      '@media (max-width:600px){.agp-rem-list{grid-template-columns:1fr}}',
      '.agp-rem-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:12px;border:1px solid var(--mc-line,rgba(138,102,42,.2));background:var(--mc-card-alt,#fdfbf6)}',
      '.agp-rem-row.is-on{border-color:var(--mc-gold,#c6972c);background:var(--mc-gold-soft,rgba(198,151,44,.12))}',
      '.agp-rem-lbl{display:flex;align-items:center;gap:8px;cursor:pointer;font-size:13px;font-weight:700;min-width:0;flex:1}',
      '.agp-rem-lbl input[type="checkbox"]{width:18px;height:18px;accent-color:#4a0f1f;cursor:pointer;flex-shrink:0}',
      '.agp-rem-time{border:1.5px solid var(--mc-gold,#c6972c);border-radius:999px;padding:4px 9px;background:var(--mc-card,#fff);color:var(--mc-ink,#24141a);font-family:inherit;font-size:12px;font-weight:700;flex-shrink:0}',
      '.agp-rem-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px}',
      '.agp-rem-btn-save{background:linear-gradient(135deg,#4a0f1f,#6e1830);color:#ffe8a3;border:1.5px solid #e5c158;border-radius:999px;padding:7px 14px;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer}',
      '.agp-rem-btn-test{background:var(--mc-gold-soft,rgba(198,151,44,.15));color:var(--mc-ink,#24141a);border:1.5px solid var(--mc-gold,#c6972c);border-radius:999px;padding:7px 13px;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer}',
      '.agp-rem-status{margin-top:9px;font-size:11.5px;color:var(--mc-muted,#6e5a60);line-height:1.45;font-weight:600}',
      '.agp-rem-status.is-ok{color:#166135}',
      '[data-theme="dark"] .agp-rem-status.is-ok{color:#8ce8b2}',
      '.agp-rem-status.is-warn{color:#9a3412}',
      '[data-theme="dark"] .agp-rem-status.is-warn{color:#fdba74}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function isAgpeyaMainRoute() {
    var h = (location.hash || '').toLowerCase().replace(/\?.*$/, '');
    return h === '#/agpeya' || h === '#/agpeya/' || h === '#agpeya';
  }

  function buildHintHtml() {
    if (isInAppBrowser()) return '<div class="agp-rem-note">' + getInAppHelpMessage() + '</div>';
    if (isIosBrowserNotStandalone()) return '<div class="agp-rem-note">📱 لمستخدمي الآيفون: اضغط زر المشاركة (Share) ← «إضافة إلى الشاشة الرئيسية»، وافتح التطبيق من الأيقونة لتفعيل إشعارات الأجبية.</div>';
    if (('Notification' in window) && Notification.permission === 'denied') {
      return '<div class="agp-rem-note">' + getDeniedHelpMessage() + '</div>';
    }
    return '';
  }

  function renderAgpeyaCard(force) {
    var viewEl = document.getElementById('view');
    if (!viewEl) return;
    var existing = document.getElementById('agp-reminder-card');

    if (!isAgpeyaMainRoute()) {
      if (existing) existing.remove();
      return;
    }
    var autoFocusRem = false;
    if (window._openAgpeyaRemCard) {
      window._openAgpeyaRemCard = false;
      cardExpanded = true;
      autoFocusRem = true;
      force = true;
    }

    var prefs = loadAgpeyaPrefs();
    var enabledCnt = countEnabledAgpeya(prefs);
    var perm = ('Notification' in window) ? Notification.permission : 'unsupported';
    var sig = [
      cardExpanded ? 1 : 0,
      enabledCnt,
      perm,
      statusText,
      statusKind,
      HOURS_DEF.map(function (h) { return (prefs[h.id].enabled ? '1' : '0') + prefs[h.id].time; }).join(',')
    ].join('|');

    if (existing && !force && existing.getAttribute('data-agp-sig') === sig) return;

    injectStyles();
    if (!existing) {
      existing = document.createElement('section');
      existing.id = 'agp-reminder-card';
      existing.setAttribute('aria-label', 'منبّه مواعيد صلوات الأجبية');
      var hero = viewEl.querySelector('.mc-hero');
      if (hero && hero.nextSibling) {
        viewEl.insertBefore(existing, hero.nextSibling);
      } else if (hero) {
        viewEl.appendChild(existing);
      } else {
        viewEl.insertBefore(existing, viewEl.firstChild);
      }
    }

    existing.setAttribute('data-agp-sig', sig);
    existing.textContent = '';

    var hdr = document.createElement('button');
    hdr.type = 'button';
    hdr.className = 'agp-rem-hdr';
    var subMsg = enabledCnt > 0
      ? ('مفعّل: ' + enabledCnt + ' ' + (enabledCnt === 1 ? 'صلاة' : (enabledCnt === 2 ? 'صلاتان' : 'صلوات')) + ' • تصلك حتى والتطبيق مغلق (' + fmtTzLabel(getTzMinutes()) + ')')
      : 'اضغط لضبط إشعارات يومية لمواعيد صلواتك';
    hdr.innerHTML = '<div class="agp-rem-hl">'
      + '<span class="agp-rem-ic">' + (enabledCnt > 0 ? '🔔' : '⏰') + '</span>'
      + '<div class="agp-rem-ht"><b>منبّه مواعيد صلوات الأجبية</b><small>' + subMsg + '</small></div>'
      + '</div>'
      + '<span class="agp-rem-chev">' + (cardExpanded ? '▴' : '▾') + '</span>';
    hdr.addEventListener('click', function () {
      cardExpanded = !cardExpanded;
      renderAgpeyaCard(true);
    });
    existing.appendChild(hdr);

    if (!cardExpanded) return;

    var body = document.createElement('div');
    body.className = 'agp-rem-body';

    var hintHtml = buildHintHtml();
    if (hintHtml) {
      var noteWrap = document.createElement('div');
      noteWrap.innerHTML = hintHtml;
      body.appendChild(noteWrap.firstChild);
    }

    var list = document.createElement('div');
    list.className = 'agp-rem-list';

    HOURS_DEF.forEach(function (h) {
      var cur = prefs[h.id];
      var row = document.createElement('div');
      row.className = 'agp-rem-row' + (cur.enabled ? ' is-on' : '');

      var lbl = document.createElement('label');
      lbl.className = 'agp-rem-lbl';
      var chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.checked = Boolean(cur.enabled);
      var span = document.createElement('span');
      span.textContent = h.name;
      lbl.appendChild(chk);
      lbl.appendChild(span);

      var tInp = document.createElement('input');
      tInp.type = 'time';
      tInp.className = 'agp-rem-time';
      tInp.value = cur.time;
      tInp.title = 'وقت التذكير لـ ' + h.name;

      chk.addEventListener('change', function () {
        var np = loadAgpeyaPrefs();
        np[h.id].enabled = chk.checked;
        np[h.id].time = tInp.value || h.defTime;
        saveAgpeyaPrefs(np);
        renderAgpeyaCard(true);
        syncToWorker({ askPermission: chk.checked, force: true }).then(function (r) {
          if (chk.checked && r && r.ok) showToast('🔔 تم تفعيل منبّه ' + h.name + ' الساعة ' + np[h.id].time);
          else if (!chk.checked) showToast('تم إيقاف منبّه ' + h.name);
        });
      });

      tInp.addEventListener('change', function () {
        var np = loadAgpeyaPrefs();
        np[h.id].time = tInp.value || h.defTime;
        saveAgpeyaPrefs(np);
        if (np[h.id].enabled) {
          syncToWorker({ askPermission: false, force: true }).then(function (r) {
            if (r && r.ok) showToast('⏰ تم تحديث موعد ' + h.name + ': ' + np[h.id].time);
          });
        }
      });

      row.appendChild(lbl);
      row.appendChild(tInp);
      list.appendChild(row);
    });

    body.appendChild(list);

    var actions = document.createElement('div');
    actions.className = 'agp-rem-actions';

    var saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'agp-rem-btn-save';
    saveBtn.textContent = '💾 حفظ ومزامنة المواعيد';
    saveBtn.addEventListener('click', function () {
      saveBtn.disabled = true;
      saveBtn.textContent = '⏳ جاري المزامنة...';
      syncToWorker({ askPermission: true, force: true }).then(function (r) {
        if (r && r.ok) showToast('✅ تم حفظ ومزامنة مواعيد الأجبية بنجاح');
      }).finally(function () {
        saveBtn.disabled = false;
        saveBtn.textContent = '💾 حفظ ومزامنة المواعيد';
      });
    });

    var testBtn = document.createElement('button');
    testBtn.type = 'button';
    testBtn.className = 'agp-rem-btn-test';
    testBtn.textContent = '🔔 جرّب الإشعار الآن';
    testBtn.addEventListener('click', function () {
      testBtn.disabled = true;
      testBtn.textContent = '⏳ جاري الإرسال...';
      sendTestPush('prayer').finally(function () {
        testBtn.disabled = false;
        testBtn.textContent = '🔔 جرّب الإشعار الآن';
      });
    });

    actions.appendChild(saveBtn);
    actions.appendChild(testBtn);
    body.appendChild(actions);

    var statusEl = document.createElement('div');
    statusEl.id = 'agp-rem-status';
    statusEl.className = 'agp-rem-status' + (statusKind ? (' is-' + statusKind) : '');
    statusEl.textContent = statusText || ('توقيت جهازك المكتشف: ' + fmtTzLabel(getTzMinutes()) + ' — الإشعارات تصلك عبر السيرفر حتى لو التطبيق مغلق.');
    body.appendChild(statusEl);

    existing.appendChild(body);
    if (autoFocusRem && existing.scrollIntoView) {
      setTimeout(function () { existing.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 100);
    }
  }

  function scheduleRender() {
    if (refreshScheduled) return;
    refreshScheduled = true;
    setTimeout(function () {
      refreshScheduled = false;
      renderAgpeyaCard(false);
    }, 80);
  }

  function init() {
    scheduleRender();

    var viewEl = document.getElementById('view');
    if (viewEl && 'MutationObserver' in window) {
      new MutationObserver(function (mutations) {
        for (var i = 0; i < mutations.length; i++) {
          var t = mutations[i].target;
          if (t && t.closest && t.closest('#agp-reminder-card')) continue;
          scheduleRender();
          break;
        }
      }).observe(viewEl, { childList: true, subtree: true });
    }

    window.addEventListener('hashchange', scheduleRender);

    // مزامنة صامتة تلقائية عند فتح التطبيق أو عودة الإنترنت إذا كان لدى المستخدم تذكيرات مفعلة وإذن ممنوح
    setTimeout(function () {
      if (!isPushSupported() || Notification.permission !== 'granted') return;
      var votd = loadVotdPrefs();
      var prayers = loadAgpeyaPrefs();
      if (votd.enabled || countEnabledAgpeya(prayers) > 0) {
        syncToWorker({ askPermission: false, force: false });
      }
    }, 2200);

    window.addEventListener('online', function () {
      if (!isPushSupported() || Notification.permission !== 'granted') return;
      var votd = loadVotdPrefs();
      var prayers = loadAgpeyaPrefs();
      if (votd.enabled || countEnabledAgpeya(prayers) > 0) {
        syncToWorker({ askPermission: false, force: false });
      }
    });

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', function (ev) {
        var d = ev && ev.data;
        if (d && d.type === 'NAVIGATE_HASH' && typeof d.hash === 'string' && d.hash.charAt(0) === '#') {
          location.hash = d.hash;
        }
      });
    }
  }

  window.ChurchPush = {
    syncFromVotd: syncFromVotd,
    syncToWorker: syncToWorker,
    sendTestPush: sendTestPush,
    isInAppBrowser: isInAppBrowser,
    isIosBrowserNotStandalone: isIosBrowserNotStandalone,
    getInAppHelpMessage: getInAppHelpMessage,
    getDeniedHelpMessage: getDeniedHelpMessage
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
