/* ============================================================================
   js/church-mode.js — «⛪ وضع الكنيسة (منع قفل الشاشة والتركيز)»
   مظهر داكن هادئ منخفض السطوع + تكبير الخط + Wake Lock + إخفاء المشتتات
   ============================================================================ */
(function () {
  'use strict';

  var SESSION_KEY = 'rafiqi_church_mode_active_v1';
  var active = false;
  var wakeSentinel = null;
  var wakeSupported = Boolean('wakeLock' in navigator && navigator.wakeLock && typeof navigator.wakeLock.request === 'function');

  function showToastMsg(msg) {
    if (typeof window.toast === 'function') {
      try { window.toast(msg); return; } catch (e) {}
    }
    var t = document.getElementById('toast');
    if (t) {
      t.textContent = msg;
      t.classList.add('show');
      clearTimeout(t._cmTimer);
      t._cmTimer = setTimeout(function () { t.classList.remove('show'); }, 3200);
    }
  }

  function injectStyles() {
    if (document.getElementById('rfq-church-mode-styles')) return;
    var st = document.createElement('style');
    st.id = 'rfq-church-mode-styles';
    st.textContent = [
      '/* شريط وضع الكنيسة الرفيع أعلى الشاشة */',
      '#rfq-church-bar{display:none;align-items:center;justify-content:space-between;gap:8px;padding:7px 12px;background:#260a14;color:#f5dfb0;border-bottom:1.5px solid rgba(212,175,55,.5);font-size:12.5px;font-weight:800;direction:rtl;line-height:1.35;z-index:8900;flex-shrink:0}',
      'body.rfq-church-mode #rfq-church-bar{display:flex}',
      '#rfq-church-bar .rfq-cb-exit{appearance:none;border:1px solid rgba(245,223,176,.55);background:rgba(255,255,255,.12);color:#fff6de;border-radius:999px;padding:4px 11px;font-family:inherit;font-size:12px;font-weight:800;cursor:pointer;white-space:nowrap;flex-shrink:0}',
      '#rfq-church-bar .rfq-cb-exit:active{transform:scale(.95)}',
      '/* وضع الكنيسة: سطوع منخفض وهادئ لا يزعج المصلّين */',
      'body.rfq-church-mode{--bg:#080608 !important;--mc-bg:#080608 !important;--card:#120d11 !important;--mc-card:#120d11 !important;--mc-card-alt:#181116 !important;--ink:#d8ccb8 !important;--mc-ink:#d8ccb8 !important;--muted:#988a7a !important;--mc-muted:#988a7a !important;--line:rgba(212,175,55,.16) !important;--mc-line:rgba(212,175,55,.16) !important;--gold:#cfa74f !important;--mc-gold:#cfa74f !important;background:#080608 !important;color:#d8ccb8 !important}',
      'body.rfq-church-mode #topbar{background:rgba(14,9,13,.96) !important;color:#d8ccb8 !important;border-bottom-color:rgba(207,167,79,.32) !important}',
      'body.rfq-church-mode #page-title{color:#e6cfa0 !important}',
      'body.rfq-church-mode #mc-bottom-nav{background:rgba(12,8,11,.97) !important;border-top-color:rgba(207,167,79,.28) !important}',
      'body.rfq-church-mode .mc-hero,body.rfq-church-mode #cs-countdown-card,body.rfq-church-mode #bs-streak-card,body.rfq-church-mode .rfq-ai-card-cta,body.rfq-church-mode .rfq-voice-hero,body.rfq-church-mode .mc-book-feat,body.rfq-church-mode .mc-feat{filter:brightness(.76) saturate(.84)}',
      'body.rfq-church-mode .prayer,body.rfq-church-mode .reader,body.rfq-church-mode .verse,body.rfq-church-mode .lit-ar{font-size:calc(var(--fs,19px) + 2px) !important;line-height:2.18 !important;color:#dfd4c2 !important}',
      'body.rfq-church-mode #rfq-voice-fab,body.rfq-church-mode #rfq-season-fx{display:none !important}',
      '/* إبراز زر وضع الكنيسة أثناء التفعيل */',
      '.rfq-church-btn{cursor:pointer}',
      '.rfq-church-btn.is-church-on{background:#cfa74f !important;color:#210811 !important;border-color:#f2d896 !important;font-weight:900 !important}',
      '@media(max-width:480px){#rfq-church-bar{font-size:11.5px;padding:6px 10px}}',
    ].join('\n');
    document.head.appendChild(st);
  }

  function ensureBar() {
    var bar = document.getElementById('rfq-church-bar');
    if (bar) return bar;
    var mainEl = document.getElementById('main');
    var topbar = document.getElementById('topbar');
    if (!mainEl) return null;

    bar = document.createElement('div');
    bar.id = 'rfq-church-bar';
    bar.setAttribute('role', 'status');
    bar.innerHTML = '<span class="rfq-cb-msg">⛪ وضع الكنيسة مفعّل — الشاشة لن تغلق • تأكد من الصامت</span>'
      + '<button type="button" class="rfq-cb-exit" id="rfq-church-exit">✕ إنهاء</button>';

    if (topbar && topbar.parentNode === mainEl && topbar.nextSibling) {
      mainEl.insertBefore(bar, topbar.nextSibling);
    } else if (topbar && topbar.parentNode === mainEl) {
      mainEl.appendChild(bar);
    } else {
      mainEl.insertBefore(bar, mainEl.firstChild);
    }

    var exitBtn = bar.querySelector('#rfq-church-exit');
    if (exitBtn) exitBtn.addEventListener('click', disable);
    return bar;
  }

  function updateBarText(hasLock) {
    var msgEl = document.querySelector('#rfq-church-bar .rfq-cb-msg');
    if (!msgEl) return;
    msgEl.textContent = hasLock
      ? '⛪ وضع الكنيسة مفعّل — الشاشة لن تغلق • تأكد من الصامت'
      : '⛪ وضع الكنيسة مفعّل — إضاءة هادئة للقراءة • تأكد من الصامت';
  }

  async function requestWakeLock() {
    if (!wakeSupported) {
      updateBarText(false);
      return false;
    }
    try {
      if (wakeSentinel) return true;
      wakeSentinel = await navigator.wakeLock.request('screen');
      wakeSentinel.addEventListener('release', function () {
        wakeSentinel = null;
      });
      updateBarText(true);
      return true;
    } catch (e) {
      wakeSentinel = null;
      updateBarText(false);
      return false;
    }
  }

  async function releaseWakeLock() {
    if (!wakeSentinel) return;
    var s = wakeSentinel;
    wakeSentinel = null;
    try { await s.release(); } catch (e) {}
  }

  function syncButtons() {
    document.querySelectorAll('.rfq-church-btn, [data-action="church-mode"]').forEach(function (btn) {
      btn.classList.toggle('is-church-on', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      if (btn.classList.contains('mc-sub-card')) return;
      btn.textContent = active ? '⛪ إنهاء وضع الكنيسة' : '⛪ وضع الكنيسة';
    });
  }

  function saveState() {
    try { sessionStorage.setItem(SESSION_KEY, active ? '1' : '0'); } catch (e) {}
  }

  function enable(quiet) {
    injectStyles();
    ensureBar();
    active = true;
    saveState();
    if (document.body) document.body.classList.add('rfq-church-mode');
    requestWakeLock();
    syncButtons();
    if (window.RafiqiSeasonalThemes && typeof window.RafiqiSeasonalThemes.sync === 'function') {
      window.RafiqiSeasonalThemes.sync();
    }
    if (!quiet) {
      showToastMsg(wakeSupported
        ? '⛪ تم تفعيل وضع الكنيسة — الشاشة لن تغلق • تأكد من الصامت'
        : '⛪ تم تفعيل وضع الكنيسة الهادئ • تأكد من الصامت');
    }
  }

  function disable(quiet) {
    active = false;
    saveState();
    if (document.body) document.body.classList.remove('rfq-church-mode');
    releaseWakeLock();
    syncButtons();
    if (window.RafiqiSeasonalThemes && typeof window.RafiqiSeasonalThemes.sync === 'function') {
      window.RafiqiSeasonalThemes.sync();
    }
    if (!quiet) showToastMsg('تم إنهاء وضع الكنيسة');
  }

  function toggle() {
    if (active) disable(false);
    else enable(false);
  }

  function boot() {
    injectStyles();
    ensureBar();

    try {
      if (sessionStorage.getItem(SESSION_KEY) === '1') {
        enable(true);
      }
    } catch (e) {}

    document.addEventListener('visibilitychange', function () {
      if (active && document.visibilityState === 'visible') {
        requestWakeLock();
      }
    });

    window.addEventListener('hashchange', function () {
      setTimeout(syncButtons, 60);
    });

    if (typeof Actions === 'object' && Actions) {
      Actions['church-mode'] = toggle;
    }
  }

  window.RafiqiChurchMode = {
    enable: function () { enable(false); },
    disable: function () { disable(false); },
    toggle: toggle,
    isActive: function () { return active; },
    syncButtons: syncButtons
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
