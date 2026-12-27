/* ============================================================
   js/push-reminders.js — إشعارات Web Push السحابية الحقيقية
   آية اليوم + منبّه مواعيد صلوات الأجبية (تعمل والتطبيق مغلق)
   ============================================================ */
(function () {
  'use strict';

  const WORKER_URL = 'https://church-push.afraymnashaat842.workers.dev';
  const VAPID_PUBLIC_KEY = 'BB-uszCUFdw1zJwEgXqEI1C6xljM6ag6KgyNjLIvlqeAD_Zzcnio2rifpHGWMGLBuHLIZJC1mFNeTHwXGjQFoqs';
  const SEED_KEY = 'church_votd_seed_v1';
  const VOTD_NOTIF_KEY = 'church_votd_notif_v1';
  const PRAYER_REM_KEY = 'church_agpeya_reminders_v1';

  const DEFAULT_PRAYERS = [
    { id: 'prime',    name: 'صلاة باكر',       defaultTime: '06:00' },
    { id: 'terce',    name: 'الساعة الثالثة',  defaultTime: '09:00' },
    { id: 'sext',     name: 'الساعة السادسة',  defaultTime: '12:00' },
    { id: 'none',     name: 'الساعة التاسعة',  defaultTime: '15:00' },
    { id: 'vespers',  name: 'صلاة الغروب',     defaultTime: '17:00' },
    { id: 'compline', name: 'صلاة النوم',      defaultTime: '21:00' },
    { id: 'midnight', name: 'صلاة نصف الليل',  defaultTime: '00:00' },
  ];

  function detectChurchId() {
    const h = (location.href || '').toLowerCase();
    const t = (document.title || '');
    if (h.includes('stmark') || t.includes('الكويت') || t.includes('مارمرقس')) return 'stmark-kw';
    return 'khawaled-church';
  }

  function showMsg(msg) {
    if (typeof window.toast === 'function') {
      try { window.toast(msg); return; } catch (e) {}
    }
    const el = document.getElementById('toast');
    if (el) {
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(el._prT);
      el._prT = setTimeout(() => el.classList.remove('show'), 3200);
    }
  }

  function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(base64);
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  function isIosNotStandalone() {
    const ua = navigator.userAgent || '';
    const isIos = /iPhone|iPad|iPod/i.test(ua);
    const standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
    return isIos && !standalone;
  }

  function loadVotdPrefs() {
    try {
      const p = JSON.parse(localStorage.getItem(VOTD_NOTIF_KEY) || '{}');
      return {
        enabled: Boolean(p.enabled),
        time: (typeof p.time === 'string' && /^\d{2}:\d{2}$/.test(p.time)) ? p.time : '08:00',
      };
    } catch (e) {
      return { enabled: false, time: '08:00' };
    }
  }

  function loadPrayerReminders() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(PRAYER_REM_KEY) || '{}') || {}; } catch (e) {}
    const out = {};
    for (const h of DEFAULT_PRAYERS) {
      const cur = saved[h.id] || {};
      out[h.id] = {
        enabled: Boolean(cur.enabled),
        time: (typeof cur.time === 'string' && /^\d{2}:\d{2}$/.test(cur.time)) ? cur.time : h.defaultTime,
      };
    }
    return out;
  }

  function savePrayerReminders(map) {
    try { localStorage.setItem(PRAYER_REM_KEY, JSON.stringify(map)); } catch (e) {}
  }

  function getUserSeed() {
    try {
      const s = localStorage.getItem(SEED_KEY);
      if (s && /^\d+$/.test(s)) return Number(s);
    } catch (e) {}
    return 123456789;
  }

  function countEnabledPrayers(map) {
    return Object.values(map || loadPrayerReminders()).filter(x => x && x.enabled).length;
  }

  let cachedSub = null;

  async function ensurePushSubscription(askPermission) {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      return { ok: false, reason: 'unsupported' };
    }
    if (isIosNotStandalone()) {
      return { ok: false, reason: 'ios-browser' };
    }
    if (Notification.permission === 'denied') {
      return { ok: false, reason: 'denied' };
    }
    if (Notification.permission !== 'granted') {
      if (!askPermission) return { ok: false, reason: 'no-permission' };
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') return { ok: false, reason: 'denied' };
    }

    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      });
    }
    cachedSub = sub;
    return { ok: true, subscription: sub };
  }

  async function syncWithServer(opts) {
    opts = opts || {};
    const votd = opts.votd || loadVotdPrefs();
    const prayers = opts.prayers || loadPrayerReminders();
    const anyEnabled = votd.enabled || countEnabledPrayers(prayers) > 0;

    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return { ok: false, reason: 'unsupported' };
    if (navigator.onLine === false) return { ok: false, reason: 'offline' };

    try {
      const reg = await navigator.serviceWorker.ready;
      if (!anyEnabled) {
        const existing = await reg.pushManager.getSubscription();
        if (existing) {
          await fetch(WORKER_URL + '/unsubscribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ endpoint: existing.endpoint }),
          }).catch(() => {});
          await existing.unsubscribe().catch(() => {});
          cachedSub = null;
        }
        return { ok: true, removed: true };
      }

      const res = await ensurePushSubscription(Boolean(opts.askPermission));
      if (!res.ok) return res;

      const payload = {
        subscription: res.subscription.toJSON(),
        church: detectChurchId(),
        seed: getUserSeed(),
        tzMinutes: -new Date().getTimezoneOffset(),
        votdEnabled: Boolean(votd.enabled),
        votdTime: votd.time || '08:00',
        prayerHours: prayers,
      };

      const resp = await fetch(WORKER_URL + '/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!resp.ok) return { ok: false, reason: 'server-' + resp.status };
      const data = await resp.json();
      return { ok: Boolean(data && data.ok), data };
    } catch (e) {
      return { ok: false, reason: 'network' };
    }
  }

  async function sendTestPush(kind) {
    if (isIosNotStandalone()) {
      showMsg('📲 على الآيفون: أضف التطبيق للشاشة الرئيسية أولاً لتشغيل الإشعارات');
      return false;
    }
    if (navigator.onLine === false) {
      showMsg('⚠️ يلزم اتصال بالإنترنت لتجربة الإشعار السحابي');
      return false;
    }
    const res = await ensurePushSubscription(true);
    if (!res.ok) {
      if (res.reason === 'denied') showMsg('⚠️ الإشعارات محظورة من إعدادات المتصفح');
      else showMsg('⚠️ فعّل إذن الإشعارات أولاً');
      return false;
    }
    try {
      const resp = await fetch(WORKER_URL + '/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subscription: res.subscription.toJSON(),
          seed: getUserSeed(),
          tzMinutes: -new Date().getTimezoneOffset(),
          kind: kind || 'votd',
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (resp.ok && data.ok) {
        showMsg('🔔 تم إرسال إشعار سحابي حقيقي لجهازك!');
        return true;
      }
      showMsg('⚠️ تعذر الإرسال من السيرفر — تأكد من تفعيل Worker الإشعارات');
      return false;
    } catch (e) {
      showMsg('⚠️ تعذر الاتصال بسيرفر الإشعارات');
      return false;
    }
  }

  /* ---------------- واجهة منبّه صلوات الأجبية داخل صفحة الأجبية الرئيسية ---------------- */
  let panelOpen = false;

  function renderAgpeyaReminderCard() {
    const hash = (location.hash || '').replace(/\?.*$/, '');
    if (hash !== '#/agpeya' && hash !== '#/agpeya/') return;
    const view = document.getElementById('view');
    if (!view) return;
    if (document.getElementById('agp-rem-card')) return;

    const prayers = loadPrayerReminders();
    const activeCount = countEnabledPrayers(prayers);

    const card = document.createElement('section');
    card.id = 'agp-rem-card';
    card.className = 'card';
    card.style.cssText = 'margin:12px 0;border:1.5px solid var(--mc-gold, #d4af37);direction:rtl';

    const draw = () => {
      const cur = loadPrayerReminders();
      const cnt = countEnabledPrayers(cur);
      const iosNote = isIosNotStandalone()
        ? '<div class="muted" style="font-size:12px;margin-top:8px">📲 لمستخدمي الآيفون: أضف التطبيق للشاشة الرئيسية (مشاركة ← إضافة للشاشة الرئيسية) ثم فعّل الإشعارات.</div>'
        : '';

      card.innerHTML = `
        <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <div>
            <b>🔔 منبّه مواعيد صلوات الأجبية</b>
            <div class="muted" style="font-size:12.5px;margin-top:2px">${cnt > 0 ? ('مفعّل لـ ' + cnt + ' صلوات — يصلك الإشعار حتى لو التطبيق مغلق') : 'اضبط مواعيد صلواتك ليصلك تنبيه في وقتها حتى لو التطبيق مغلق'}</div>
          </div>
          <button type="button" class="btn ${cnt > 0 ? 'gold' : 'ghost'} sm" id="agp-rem-toggle">${panelOpen ? '▴ إخفاء الإعدادات' : (cnt > 0 ? '⚙ تعديل المواعيد (' + cnt + ')' : '🔔 ضبط المنبّه')}</button>
        </div>
        ${panelOpen ? `
          <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--mc-line, rgba(212,175,55,.25))">
            <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:10px">
              <button type="button" class="btn ghost sm" id="agp-rem-basic">🌅 باكر والنوم فقط</button>
              <button type="button" class="btn ghost sm" id="agp-rem-all">✅ تفعيل السبع صلوات</button>
              <button type="button" class="btn ghost sm" id="agp-rem-off">🔕 إيقاف الكل</button>
            </div>
            <div style="display:grid;gap:8px">
              ${DEFAULT_PRAYERS.map(h => {
                const st = cur[h.id];
                return `<div class="row" style="justify-content:space-between;align-items:center;gap:8px;padding:7px 10px;border-radius:10px;background:var(--mc-card-alt, rgba(212,175,55,.07));border:1px solid var(--mc-line, rgba(212,175,55,.2))">
                  <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:700;font-size:14px">
                    <input type="checkbox" class="agp-rem-chk" data-id="${h.id}" ${st.enabled ? 'checked' : ''} style="width:18px;height:18px">
                    <span>🕯 ${h.name}</span>
                  </label>
                  <input type="time" class="agp-rem-time" data-id="${h.id}" value="${st.time}" style="padding:4px 8px;border-radius:8px;border:1px solid var(--mc-gold, #d4af37);font-family:inherit;font-size:13px;font-weight:700">
                </div>`;
              }).join('')}
            </div>
            <div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap">
              <button type="button" class="btn gold" id="agp-rem-save" style="flex:1">💾 حفظ وتفعيل الإشعارات</button>
              <button type="button" class="btn ghost sm" id="agp-rem-test">🔔 جرّب الإشعار الآن</button>
            </div>
            ${iosNote}
          </div>` : ''}
      `;

      const tog = card.querySelector('#agp-rem-toggle');
      if (tog) tog.onclick = () => { panelOpen = !panelOpen; draw(); };

      const applyPreset = (ids) => {
        const next = loadPrayerReminders();
        for (const h of DEFAULT_PRAYERS) next[h.id].enabled = ids.includes(h.id);
        savePrayerReminders(next);
        draw();
      };
      const bBasic = card.querySelector('#agp-rem-basic');
      if (bBasic) bBasic.onclick = () => applyPreset(['prime', 'compline']);
      const bAll = card.querySelector('#agp-rem-all');
      if (bAll) bAll.onclick = () => applyPreset(DEFAULT_PRAYERS.map(h => h.id));
      const bOff = card.querySelector('#agp-rem-off');
      if (bOff) bOff.onclick = async () => {
        applyPreset([]);
        await syncWithServer({ prayers: loadPrayerReminders(), askPermission: false });
        showMsg('🔕 تم إيقاف منبّه مواعيد الأجبية');
      };

      const bSave = card.querySelector('#agp-rem-save');
      if (bSave) bSave.onclick = async () => {
        const next = loadPrayerReminders();
        card.querySelectorAll('.agp-rem-chk').forEach(c => {
          if (next[c.dataset.id]) next[c.dataset.id].enabled = c.checked;
        });
        card.querySelectorAll('.agp-rem-time').forEach(inp => {
          if (next[inp.dataset.id] && inp.value) next[inp.dataset.id].time = inp.value;
        });
        savePrayerReminders(next);
        const enCnt = countEnabledPrayers(next);
        bSave.disabled = true;
        bSave.textContent = '⏳ جاري الحفظ...';
        const res = await syncWithServer({ prayers: next, askPermission: enCnt > 0 });
        bSave.disabled = false;
        if (res.ok) {
          showMsg(enCnt > 0 ? ('✅ تم حفظ وتفعيل منبّه ' + enCnt + ' صلوات بنجاح') : '🔕 تم إيقاف المنبّه');
          panelOpen = false;
          draw();
        } else if (res.reason === 'ios-browser') {
          showMsg('📲 على الآيفون: أضف التطبيق للشاشة الرئيسية أولاً لتشغيل الإشعارات');
          draw();
        } else if (res.reason === 'denied') {
          showMsg('⚠️ الإشعارات محظورة من إعدادات المتصفح — اسمح بها للموقع أولاً');
          draw();
        } else {
          showMsg('⚠️ تم حفظ المواعيد محلياً، وتعذر ربط السيرفر الآن (تأكد من الاتصال)');
          draw();
        }
      };

      const bTest = card.querySelector('#agp-rem-test');
      if (bTest) bTest.onclick = () => sendTestPush('prayer');
    };

    draw();
    const hero = view.querySelector('.mc-hero');
    if (hero && hero.nextSibling) view.insertBefore(card, hero.nextSibling);
    else view.insertBefore(card, view.firstChild);
  }

  window.ChurchPush = {
    sync: (opts) => syncWithServer(opts),
    syncFromVotd: (prefs) => syncWithServer({ votd: prefs, askPermission: Boolean(prefs && prefs.enabled) }),
    sendTestPush,
    isSubscribed: () => Boolean(cachedSub) || (typeof Notification !== 'undefined' && Notification.permission === 'granted'),
  };

  function scheduleInject() {
    setTimeout(renderAgpeyaReminderCard, 60);
  }

  window.addEventListener('hashchange', scheduleInject);
  window.addEventListener('load', () => {
    scheduleInject();
    // Silent background re-sync on app open if user already enabled any reminder
    const votd = loadVotdPrefs();
    if (votd.enabled || countEnabledPrayers() > 0) {
      setTimeout(() => syncWithServer({ askPermission: false }), 2500);
    }
    const viewEl = document.getElementById('view');
    if (viewEl && typeof MutationObserver !== 'undefined') {
      new MutationObserver(() => {
        if (!document.getElementById('agp-rem-card')) scheduleInject();
      }).observe(viewEl, { childList: true });
    }
  });
})();
