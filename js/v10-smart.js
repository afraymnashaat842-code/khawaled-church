/* ============================================================================
   js/v10-smart.js — حزمة رفيقي الذكية (v10 الكاملة — تعمل أوفلاين ١٠٠٪)
   ١. واجهة بتفهم وقتك وموسمك على الرئيسية (#v10-smart-hub)
   ٢. «🕯 خلوتي الآن» — جلسة خلوة روحية موجهة (٣ / ٧ / ١٥ دقيقة) حسب حالتك
   ٣. «🎧 وضع الطريق (٥ دقايق صوتي)» — إنجيل اليوم + ملخص السنكسار + مزمور
   ٤. «🎙 شازام قبطي — المستوى ١» — التعرّف على الترانيم والألحان والمدائح بالصوت أو الكلمات
   ٥. «📖 كمّل القراءة» + «🎨 التظليل الملون للآيات (٤ تصنيفات)»
   ============================================================================ */
(function () {
  'use strict';

  var LAST_READ_KEY = 'rafiqi_last_read_v1';
  var HL_KEY = 'rafiqi_verse_hl_v1';
  var JOURNAL_KEY = 'rafiqi_devotion_journal_v1';

  /* ---------- أدوات مساعدة عامة ---------- */
  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function normArSmart(s) {
    return String(s || '')
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/[^\u0600-\u06FFa-zA-Z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase()
      .replace(/العدرا/g, 'العذراء')
      .replace(/سابني/g, 'سباني')
      .replace(/مدايح/g, 'مدائح')
      .replace(/يا\s+رب/g, 'يارب');
  }

  function readLS(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeLS(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {}
  }

  function showMsg(msg) {
    if (typeof toast === 'function') {
      toast(msg);
      return;
    }
    var old = document.getElementById('v10-toast');
    if (old) old.remove();
    var el = document.createElement('div');
    el.id = 'v10-toast';
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.remove(); }, 2800);
  }

  function isHomeRoute() {
    var h = (location.hash || '').toLowerCase();
    return h === '' || h === '#' || h === '#/' || h === '#home' || h === '#/home';
  }

  function parseBibleRoute() {
    var m = (location.hash || '').match(/^#\/bible\/(\d+)\/(\d+)/i);
    if (!m) return null;
    return { b: Number(m[1]), c: Number(m[2]) };
  }

  function getBookNameById(bIdx) {
    var arr = window.BIBLE_BOOKS || window.BOOKS || (typeof BIBLE_BOOKS !== 'undefined' ? BIBLE_BOOKS : null);
    if (Array.isArray(arr) && arr[bIdx]) {
      var item = arr[bIdx];
      return typeof item === 'string' ? item : (item.name || item.n || item.ar || ('سفر ' + (bIdx + 1)));
    }
    if (window.BIBLE && Array.isArray(window.BIBLE) && window.BIBLE[bIdx]) {
      var bk = window.BIBLE[bIdx];
      if (bk && (bk.name || bk.n)) return bk.name || bk.n;
    }
    var hEl = document.querySelector('#view h1, #view h2, #page-title');
    if (hEl) {
      var t = (hEl.textContent || '').replace(/إصحاح\s*[\d٠-٩]+/g, '').replace(/[—–\-|]/g, '').trim();
      if (t && t.length < 40 && t.indexOf('الكتاب المقدس') === -1) return t;
    }
    return 'سفر ' + (bIdx + 1);
  }

  /* ---------- حقن التنسيقات الخاصة بـ v10 ---------- */
  (function injectV10Styles() {
    if (document.getElementById('v10-smart-styles')) return;
    var st = document.createElement('style');
    st.id = 'v10-smart-styles';
    st.textContent = `
      #v10-smart-hub {
        margin: 0 0 14px;
        direction: rtl;
        font-family: inherit;
      }
      .v10-ctx-card {
        background: linear-gradient(135deg, #4a0f1f 0%, #6e1830 56%, #2f0914 100%);
        color: #fff6e0;
        border: 1.5px solid #e5c158;
        border-radius: 18px;
        padding: 14px 15px;
        box-shadow: 0 8px 24px rgba(74, 15, 31, .22);
        margin-bottom: 10px;
      }
      .v10-ctx-top {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }
      .v10-ctx-badge {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        background: rgba(229, 193, 88, .22);
        border: 1px solid rgba(229, 193, 88, .55);
        color: #ffe8a3;
        font-size: 11.5px;
        font-weight: 800;
        padding: 3px 10px;
        border-radius: 999px;
      }
      .v10-ctx-title {
        font-size: 16.5px;
        font-weight: 900;
        color: #ffe8a3;
        margin: 6px 0 3px;
        line-height: 1.35;
      }
      .v10-ctx-sub {
        font-size: 12.8px;
        color: rgba(255, 246, 224, .88);
        line-height: 1.55;
      }
      .v10-ctx-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 7px;
        margin-top: 10px;
      }
      .v10-btn-gold {
        border: 1.5px solid #ffe8a3;
        background: #e5c158;
        color: #2b0711;
        border-radius: 999px;
        padding: 7px 14px;
        font-family: inherit;
        font-size: 13px;
        font-weight: 900;
        cursor: pointer;
        text-decoration: none;
        display: inline-flex;
        align-items: center;
        gap: 5px;
      }
      .v10-btn-glass {
        border: 1px solid rgba(255, 232, 163, .45);
        background: rgba(255, 255, 255, .12);
        color: #fff6e0;
        border-radius: 999px;
        padding: 7px 12px;
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 800;
        cursor: pointer;
        text-decoration: none;
        display: inline-flex;
        align-items: center;
        gap: 5px;
      }
      .v10-btn-glass:hover, .v10-btn-gold:hover { filter: brightness(1.06); }
      .v10-quick-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
        margin-bottom: 10px;
      }
      .v10-qcard {
        display: flex;
        align-items: center;
        gap: 9px;
        padding: 10px 12px;
        border-radius: 14px;
        border: 1.5px solid var(--mc-line, var(--line, rgba(197, 155, 39, .35)));
        background: var(--mc-card, var(--card, #fff));
        color: inherit;
        text-align: right;
        cursor: pointer;
        font-family: inherit;
        box-shadow: 0 3px 10px rgba(0, 0, 0, .05);
        transition: transform .12s ease, border-color .15s ease;
      }
      .v10-qcard:active { transform: scale(.98); }
      .v10-qcard:hover { border-color: #c59b27; }
      .v10-qcard-ic {
        font-size: 22px;
        width: 38px;
        height: 38px;
        border-radius: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: rgba(197, 155, 39, .15);
        flex-shrink: 0;
      }
      .v10-qcard b { display: block; font-size: 13.5px; line-height: 1.3; }
      .v10-qcard small { display: block; font-size: 11.5px; opacity: .75; margin-top: 2px; }
      .v10-resume-box {
        background: var(--mc-card, var(--card, #fff));
        border: 1.5px solid var(--mc-line, var(--line, rgba(128, 128, 128, .25)));
        border-radius: 15px;
        padding: 10px 12px;
        margin-bottom: 4px;
      }
      .v10-resume-hdr {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 13px;
        font-weight: 800;
        margin-bottom: 8px;
      }
      .v10-resume-list {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
        gap: 7px;
      }
      .v10-resume-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 11px;
        border-radius: 12px;
        background: rgba(197, 155, 39, .10);
        border: 1px solid rgba(197, 155, 39, .38);
        color: inherit;
        text-decoration: none;
        font-weight: 700;
      }
      .v10-resume-item small { display: block; font-size: 11.5px; opacity: .78; font-weight: 600; }

      /* === مودال عام فخم لـ v10 === */
      .v10-backdrop {
        position: fixed;
        inset: 0;
        z-index: 10150;
        background: rgba(15, 6, 10, .76);
        backdrop-filter: blur(5px);
        -webkit-backdrop-filter: blur(5px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 10px;
        direction: rtl;
        box-sizing: border-box;
      }
      .v10-modal {
        width: min(96vw, 680px);
        max-height: 92vh;
        max-height: 92dvh;
        display: flex;
        flex-direction: column;
        background: var(--mc-card, var(--card, #fff));
        color: var(--mc-ink, var(--ink, #24141a));
        border: 2px solid #e5c158;
        border-radius: 20px;
        overflow: hidden;
        box-shadow: 0 20px 55px rgba(0, 0, 0, .52);
        box-sizing: border-box;
        font-family: inherit;
      }
      .v10-modal * { box-sizing: border-box; }
      .v10-m-hdr {
        background: linear-gradient(135deg, #4a0f1f, #6e1830);
        color: #fff6e0;
        padding: 13px 15px;
        border-bottom: 1.5px solid #e5c158;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-shrink: 0;
      }
      .v10-m-title { font-size: 16.5px; font-weight: 900; color: #ffe8a3; }
      .v10-m-sub { font-size: 12px; color: rgba(255, 246, 224, .86); margin-top: 2px; }
      .v10-m-close {
        border: 1px solid #ffe8a3;
        background: #e5c158;
        color: #2b0711;
        border-radius: 999px;
        padding: 5px 12px;
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 900;
        cursor: pointer;
        flex-shrink: 0;
      }
      .v10-m-body {
        flex: 1 1 auto;
        overflow-y: auto;
        padding: 15px;
        -webkit-overflow-scrolling: touch;
      }
      .v10-m-ftr {
        padding: 10px 14px;
        border-top: 1px solid var(--mc-line, rgba(128, 128, 128, .22));
        background: var(--mc-card-alt, rgba(197, 155, 39, .07));
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
        flex-shrink: 0;
      }

      /* === خلوتي الآن === */
      .v10-chip-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
        gap: 8px;
        margin: 8px 0 14px;
      }
      .v10-mood-btn {
        border: 1.5px solid var(--mc-line, rgba(128, 128, 128, .3));
        background: var(--mc-card-alt, rgba(128, 128, 128, .05));
        color: inherit;
        border-radius: 14px;
        padding: 11px 10px;
        font-family: inherit;
        font-size: 13.5px;
        font-weight: 800;
        cursor: pointer;
        text-align: center;
        transition: all .15s ease;
      }
      .v10-mood-btn.on {
        background: linear-gradient(135deg, #4a0f1f, #6e1830);
        color: #ffe8a3;
        border-color: #e5c158;
        box-shadow: 0 4px 12px rgba(74, 15, 31, .22);
      }
      .v10-dev-dots {
        display: flex;
        justify-content: center;
        gap: 6px;
        margin-bottom: 12px;
      }
      .v10-dev-dot {
        width: 26px;
        height: 6px;
        border-radius: 999px;
        background: rgba(197, 155, 39, .24);
        transition: background .2s ease;
      }
      .v10-dev-dot.on { background: #c59b27; }
      .v10-dev-card {
        background: var(--mc-card-alt, rgba(197, 155, 39, .07));
        border: 1.5px solid rgba(197, 155, 39, .45);
        border-radius: 16px;
        padding: 16px 15px;
        line-height: 1.95;
      }
      .v10-breath-ring {
        width: 94px;
        height: 94px;
        margin: 10px auto 14px;
        border-radius: 50%;
        background: radial-gradient(circle, rgba(229, 193, 88, .42), rgba(110, 24, 48, .22));
        border: 2px solid #e5c158;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 32px;
        animation: v10Breath 6s ease-in-out infinite;
      }
      @keyframes v10Breath {
        0%, 100% { transform: scale(.92); opacity: .82; }
        50% { transform: scale(1.1); opacity: 1; }
      }
      .v10-quote-box {
        padding: 12px 14px;
        border-radius: 12px;
        border-right: 4px solid #c59b27;
        background: rgba(197, 155, 39, .11);
        font-size: 16px;
        font-weight: 700;
        line-height: 1.9;
        margin: 10px 0;
      }
      .v10-textarea {
        width: 100%;
        min-height: 92px;
        padding: 10px 12px;
        border-radius: 12px;
        border: 1.5px solid var(--mc-line, rgba(128, 128, 128, .35));
        background: var(--mc-card, var(--card, #fff));
        color: inherit;
        font-family: inherit;
        font-size: 14.5px;
        line-height: 1.7;
        resize: vertical;
      }

      /* === وضع الطريق الصوتي === */
      .v10-road-big {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 12px;
        margin: 14px 0;
      }
      .v10-road-play {
        width: 78px;
        height: 78px;
        border-radius: 50%;
        border: 2.5px solid #e5c158;
        background: linear-gradient(135deg, #4a0f1f, #6e1830);
        color: #ffe8a3;
        font-size: 30px;
        cursor: pointer;
        box-shadow: 0 8px 22px rgba(74, 15, 31, .35);
      }
      .v10-road-nav {
        width: 54px;
        height: 54px;
        border-radius: 50%;
        border: 1.5px solid rgba(197, 155, 39, .6);
        background: var(--mc-card-alt, rgba(197, 155, 39, .12));
        color: inherit;
        font-size: 20px;
        font-weight: 900;
        cursor: pointer;
      }
      .v10-track-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 10px 12px;
        border-radius: 12px;
        border: 1.5px solid var(--mc-line, rgba(128, 128, 128, .25));
        margin-bottom: 7px;
        cursor: pointer;
      }
      .v10-track-row.on {
        border-color: #e5c158;
        background: rgba(197, 155, 39, .14);
      }

      /* === شازام قبطي === */
      .v10-mic-btn {
        width: 96px;
        height: 96px;
        border-radius: 50%;
        border: 3px solid #e5c158;
        background: linear-gradient(135deg, #4a0f1f, #7a1b36);
        color: #ffe8a3;
        font-size: 38px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 8px auto;
        box-shadow: 0 8px 24px rgba(74, 15, 31, .35);
        transition: transform .15s ease;
      }
      .v10-mic-btn.listening {
        animation: v10Pulse 1.35s ease-out infinite;
        background: linear-gradient(135deg, #a61c38, #c59b27);
      }
      @keyframes v10Pulse {
        0% { box-shadow: 0 0 0 0 rgba(229, 193, 88, .75); transform: scale(1); }
        70% { box-shadow: 0 0 0 22px rgba(229, 193, 88, 0); transform: scale(1.05); }
        100% { box-shadow: 0 0 0 0 rgba(229, 193, 88, 0); transform: scale(1); }
      }
      .v10-shazam-res {
        border: 1.5px solid var(--mc-line, rgba(128, 128, 128, .25));
        border-radius: 13px;
        padding: 10px 12px;
        margin-bottom: 8px;
        background: var(--mc-card-alt, rgba(128, 128, 128, .04));
      }
      .v10-shazam-res:hover { border-color: #c59b27; }

      /* === التظليل الملون للآيات (٤ ألوان مصنفة) === */
      #v10-bible-hl-bar {
        background: var(--mc-card, var(--card, #fff));
        border: 1.5px solid rgba(197, 155, 39, .55);
        border-radius: 14px;
        padding: 9px 11px;
        margin: 8px 0 12px;
        direction: rtl;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      .v10-hl-pill {
        border: 1.5px solid var(--mc-line, rgba(128, 128, 128, .32));
        background: transparent;
        color: inherit;
        border-radius: 999px;
        padding: 4px 10px;
        font-family: inherit;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 5px;
      }
      .v10-hl-pill.on {
        border-color: #c59b27;
        background: #4a0f1f;
        color: #ffe8a3;
      }
      .v10-hl-dot {
        width: 11px;
        height: 11px;
        border-radius: 50%;
        display: inline-block;
      }
      .v10-hl-hard { background: rgba(235, 87, 87, .20) !important; border-right: 3px solid #eb5757 !important; border-radius: 7px; padding: 3px 8px !important; }
      .v10-hl-fav  { background: rgba(39, 174, 96, .20) !important; border-right: 3px solid #27ae60 !important; border-radius: 7px; padding: 3px 8px !important; }
      .v10-hl-mem  { background: rgba(155, 81, 224, .20) !important; border-right: 3px solid #9b51e0 !important; border-radius: 7px; padding: 3px 8px !important; }
      .v10-hl-med  { background: rgba(45, 156, 219, .20) !important; border-right: 3px solid #2d9cdb !important; border-radius: 7px; padding: 3px 8px !important; }
      [data-theme="dark"] .v10-hl-hard { background: rgba(235, 87, 87, .28) !important; }
      [data-theme="dark"] .v10-hl-fav  { background: rgba(39, 174, 96, .28) !important; }
      [data-theme="dark"] .v10-hl-mem  { background: rgba(155, 81, 224, .28) !important; }
      [data-theme="dark"] .v10-hl-med  { background: rgba(45, 156, 219, .28) !important; }
      body.v10-hl-painting #view [data-v10-verse] { cursor: crosshair !important; }

      #v10-toast {
        position: fixed;
        top: 66px;
        bottom: auto;
        left: 50%;
        transform: translateX(-50%);
        z-index: 10950;
        background: #4a0f1f;
        color: #ffe8a3;
        border: 1.5px solid #e5c158;
        padding: 9px 16px;
        border-radius: 999px;
        font-size: 13.5px;
        font-weight: 800;
        box-shadow: 0 8px 22px rgba(0, 0, 0, .35);
      }
      @media (max-width: 520px) {
        .v10-quick-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .v10-qcard { padding: 9px 9px; gap: 7px; }
        .v10-qcard-ic { width: 32px; height: 32px; font-size: 18px; }
      }
    `;
    document.head.appendChild(st);
  })();

  /* ==========================================================================
     ١. بيانات «🕯 خلوتي الآن» الموثّقة أوفلاين (حسب الحالة النفسية والوقت)
     ========================================================================== */
  var DEVOTION_MOODS = {
    anxious: {
      id: 'anxious',
      label: '😰 قلقان وخايف',
      calmVerse: '«لاَ تَخَفْ لأَنِّي مَعَكَ. لاَ تَتَلَفَّتْ لأَنِّي إِلهُكَ. قَدْ أَيَّدْتُكَ وَأَعَنْتُكَ وَعَضَدْتُكَ بِيَمِينِ بِرِّي.» (إشعياء ٤١: ١٠)',
      psalmTitle: 'مزمور ٢٣ (الرب راعيّ)',
      psalmRef: { b: 18, c: 23, v: 1, v2: 6 },
      psalmFallback: 'الرَّبُّ رَاعِيَّ فَلاَ يُعْوِزُنِي شَيْءٌ. فِي مَرَاعٍ خُضْرٍ يُرْبِضُنِي. إِلَى مِيَاهِ الرَّاحَةِ يُورِدُنِي. يَرُدُّ نَفْسِي. يَهْدِينِي إِلَى سُبُلِ الْبِرِّ مِنْ أَجْلِ اسْمِهِ. أَيْضاً إِذَا سِرْتُ فِي وَادِي ظِلِّ الْمَوْتِ لاَ أَخَافُ شَرّاً، لأَنَّكَ أَنْتَ مَعِي.',
      gospelTitle: 'من إنجيل معلمنا متى (٦: ٢٥-٣٤)',
      gospelRef: { b: 39, c: 6, v: 25, v2: 34 },
      gospelFallback: 'لِذلِكَ أَقُولُ لَكُمْ: لاَ تَهْتَمُّوا لِحَيَاتِكُمْ بِمَا تَأْكُلُونَ وَبِمَا تَشْرَبُونَ... اُنْظُرُوا إِلَى طُيُورِ السَّمَاءِ: إِنَّهَا لاَ تَزْرَعُ وَلاَ تَحْصُدُ وَلاَ تَجْمَعُ إِلَى مَخَازِنَ، وَأَبُوكُمُ السَّمَاوِيُّ يَقُوتُهَا. أَلَسْتُمْ أَنْتُمْ بِالْحَرِيِّ أَفْضَلَ مِنْهَا؟',
      fatherQuote: '«اترك الأمر في يدي الله، فهو الذي يدبّر حياتك بحكمة ومحبة أعظم جداً مما تتخيل. لا تخف لأن الذي يرعاك لا ينعس ولا ينام.»',
      fatherSource: 'من تعاليم القديس يوحنا ذهبي الفم',
      prayer: 'يا رب يسوع المسيح، أضع أمامك كل قلق في قلبي وكل فكر يُتعبني اليوم. أعطني سلامك الذي يفوق كل عقل، واملأ قلبي ثقة أنك ضابط الكل وتعمل كل الأشياء للخير. آمين.',
    },
    stressed: {
      id: 'stressed',
      label: '😮‍💨 مضغوط وتعبان',
      calmVerse: '«تَعَالَوْا إِلَيَّ يَا جَمِيعَ الْمُتْعَبِينَ وَالثَّقِيلِي الأَحْمَالِ، وَأَنَا أُرِيحُكُمْ.» (متى ١١: ٢٨)',
      psalmTitle: 'مزمور ١٢١ (أرفع عينيّ إلى الجبال)',
      psalmRef: { b: 18, c: 121, v: 1, v2: 8 },
      psalmFallback: 'أَرْفَعُ عَيْنَيَّ إِلَى الْجِبَالِ، مِنْ حَيْثُ يَأْتِي عَوْنِي! مَعُونَتِي مِنْ عِنْدِ الرَّبِّ، صَانِعِ السَّمَاوَاتِ وَالأَرْضِ. لاَ يَدَعُ رِجْلَكَ تَزِلُّ. لاَ يَنْعَسُ حَافِظُكَ.',
      gospelTitle: 'من إنجيل معلمنا متى (١١: ٢٨-٣٠)',
      gospelRef: { b: 39, c: 11, v: 28, v2: 30 },
      gospelFallback: 'تَعَالَوْا إِلَيَّ يَا جَمِيعَ الْمُتْعَبِينَ وَالثَّقِيلِي الأَحْمَالِ، وَأَنَا أُرِيحُكُمْ. اِحْمِلُوا نِيرِي عَلَيْكُمْ وَتَعَلَّمُوا مِنِّي، لأَنِّي وَدِيعٌ وَمُتَوَاضِعُ الْقَلْبِ، فَتَجِدُوا رَاحَةً لِنُفُوسِكُمْ.',
      fatherQuote: '«حين تشتدّ عليك أتعاب اليوم، لا تنتظر حتى تنتهي المشغوليات لتصلي؛ بل ارفع قلبك لثوانٍ قائلاً: يا ربي يسوع المسيح أعِنّي، وستجد قوة جديدة تسندك.»',
      fatherSource: 'من بستان الرهبان',
      prayer: 'أيها الرب السند القوي، أنت تعلم تعبي وضغط يومي. جدّد قوتي، بارك وقتي، واجعلني أعمل بهدوء وسلام وأنا متكل عليك لا على قدرتي وحدها. آمين.',
    },
    sad: {
      id: 'sad',
      label: '🌧 متضايق أو حزين',
      calmVerse: '«قَرِيبٌ هُوَ الرَّبُّ مِنَ الْمُنْكَسِرِي الْقُلُوبِ، وَيُخَلِّصُ الْمُنْسَحِقِي الرُّوحِ.» (مزمور ٣٤: ١٨)',
      psalmTitle: 'مزمور ٣٤ (ذوقوا وانظروا ما أطيب الرب)',
      psalmRef: { b: 18, c: 34, v: 15, v2: 22 },
      psalmFallback: 'عَيْنَا الرَّبِّ نَحْوَ الصِّدِّيقِينَ، وَأُذُنَاهُ إِلَى صُرَاخِهِمْ... قَرِيبٌ هُوَ الرَّبُّ مِنَ الْمُنْكَسِرِي الْقُلُوبِ، وَيُخَلِّصُ الْمُنْسَحِقِي الرُّوحِ. كَثِيرَةٌ هِيَ بَلاَيَا الصِّدِّيقِ، وَمِنْ جَمِيعِهَا يُنَجِّيهِ الرَّبُّ.',
      gospelTitle: 'من إنجيل معلمنا يوحنا (١٤: ٢٧)',
      gospelRef: { b: 42, c: 14, v: 1, v2: 6 },
      gospelFallback: 'لاَ تَضْطَرِبْ قُلُوبُكُمْ. أَنْتُمْ تُؤْمِنُونَ بِاللهِ فَآمِنُوا بِي... سَلاَماً أَتْرُكُ لَكُمْ. سَلاَمِي أُعْطِيكُمْ. لاَ تَضْطَرِبْ قُلُوبُكُمْ وَلاَ تَرْهَبْ.',
      fatherQuote: '«الله لا يتركك أبداً في وسط الضيقة؛ قد يصمت قليلاً ليمتحن إيمانك، لكنه أقرب إليك وقت الدموع منه في أي وقت آخر.»',
      fatherSource: 'من أقوال القديس أوغسطينوس',
      prayer: 'يا محب البشر الصالح، عزِّ قلبي وامسح كل حزن وثقل داخلي. اذكرني برحمتك وافتح لي باب رجاء وفرح من عندك، لأنك وحدك معزّي النفوس الحزينة. آمين.',
    },
    thankful: {
      id: 'thankful',
      label: '🙌 بشكر ربنا',
      calmVerse: '«بَارِكِي يَا نَفْسِي الرَّبَّ، وَلاَ تَنْسَيْ كُلَّ حَسَنَاتِهِ.» (مزمور ١٠٣: ٢)',
      psalmTitle: 'مزمور ١٠٣ (باركي يا نفسي الرب)',
      psalmRef: { b: 18, c: 103, v: 1, v2: 8 },
      psalmFallback: 'بَارِكِي يَا نَفْسِي الرَّبَّ، وَكُلُّ مَا فِي بَاطِنِي لِيُبَارِكِ اسْمَهُ الْقُدُّوسَ. بَارِكِي يَا نَفْسِي الرَّبَّ، وَلاَ تَنْسَيْ كُلَّ حَسَنَاتِهِ. الَّذِي يَغْفِرُ جَمِيعَ ذُنُوبِكِ. الَّذِي يَشْفِي كُلَّ أَمْرَاضِكِ.',
      gospelTitle: 'من رسالة بولس الرسول الأولى إلى تسالونيكي (٥: ١٦-١٨)',
      gospelRef: { b: 51, c: 5, v: 16, v2: 24 },
      gospelFallback: 'اِفْرَحُوا كُلَّ حِينٍ. صَلُّوا بِلاَ انْقِطَاعٍ. اشْكُرُوا فِي كُلِّ شَيْءٍ، لأَنَّ هذِهِ هِيَ مَشِيئَةُ اللهِ فِي الْمَسِيحِ يَسُوعَ مِنْ جِهَتِكُمْ.',
      fatherQuote: '«ليس هناك عطية تزداد إلا بالشكر؛ والقلب الشاكر يرى يد الله حتى في أصغر تفاصيل يومه.»',
      fatherSource: 'من أقوال القديس مار إسحق السرياني',
      prayer: 'فلنشكر صانع الخيرات الرحوم الله، لأنه سترنا وأعاننا وحفظنا وقبلنا إليه وأشفق علينا وعضدنا وأتى بنا إلى هذه الساعة. لك المجد والشكر دائماً يا رب. آمين.',
    },
    sleep: {
      id: 'sleep',
      label: '🌙 قبل النوم',
      calmVerse: '«بِسَلاَمَةٍ أَضْطَجِعُ بَلْ أَيْضاً أَنَامُ، لأَنَّكَ أَنْتَ يَا رَبُّ مُنْفَرِداً فِي طُمَأْنِينَةٍ تُسَكِّنُنِي.» (مزمور ٤: ٨)',
      psalmTitle: 'مزمور ٩١ (الساكن في ستر العلي)',
      psalmRef: { b: 18, c: 91, v: 1, v2: 11 },
      psalmFallback: 'اَلسَّاكِنُ فِي سِتْرِ الْعَلِيِّ، فِي ظِلِّ الْقَدِيرِ يَبِيتُ. أَقُولُ لِلرَّبِّ: «مَلْجَإِي وَحِصْنِي. إِلهِي فَأَتَّكِلُ عَلَيْهِ»... لاَ تَخْشَى مِنْ خَوْفِ اللَّيْلِ، لأَنَّهُ يُوصِي مَلاَئِكَتَهُ بِكَ لِكَيْ يَحْفَظُوكَ فِي كُلِّ طُرُقِكَ.',
      gospelTitle: 'من صلاة النوم (لوقا ٢: ٢٩-٣٢)',
      gospelRef: { b: 41, c: 2, v: 29, v2: 32 },
      gospelFallback: 'الآنَ تُطْلِقُ عَبْدَكَ يَا سَيِّدُ حَسَبَ قَوْلِكَ بِسَلاَمٍ، لأَنَّ عَيْنَيَّ قَدْ أَبْصَرَتَا خَلاَصَكَ، الَّذِي أَعْدَدْتَهُ قُدَّامَ جَمِيعِ الشُّعُوبِ.',
      fatherQuote: '«اجعل آخر فكر يغفو عليه قلبك هو اسم يسوع، فتستيقظ نفسك في الصباح مملوءة سلاماً ونوراً.»',
      fatherSource: 'من أقوال القديس يوحنا الدرجي',
      prayer: 'هوذا أنا عتيد أن أقف أمام الديان العادل... أعطنا يا رب نوماً هادئاً بغير أحلام مزعجة، واحفظنا تحت ستر جناحيك وأيقظنا في الصباح لتمجيد اسمك القدوس. آمين.',
    },
    exam: {
      id: 'exam',
      label: '🎯 قبل امتحان أو شغل',
      calmVerse: '«أَسْتَطِيعُ كُلَّ شَيْءٍ فِي الْمَسِيحِ الَّذِي يُقَوِّينِي.» (فيلبي ٤: ١٣)',
      psalmTitle: 'مزمور ٢٧ (الرب نوري وخلاصي)',
      psalmRef: { b: 18, c: 27, v: 1, v2: 6 },
      psalmFallback: 'الرَّبُّ نُورِي وَخَلاَصِي، مِمَّنْ أَخَافُ؟ الرَّبُّ حِصْنُ حَيَاتِي، مِمَّنْ أَرْتَعِبُ؟... انْتَظِرِ الرَّبَّ. لِيَتَشَدَّدْ وَلْيَتَشَجَّعْ قَلْبُكَ، وَانْتَظِرِ الرَّبَّ.',
      gospelTitle: 'من رسالة يعقوب الرسول (١: ٥)',
      gospelRef: { b: 58, c: 1, v: 5, v2: 8 },
      gospelFallback: 'وَإِنَّمَا إِنْ كَانَ أَحَدُكُمْ تُعْوِزُهُ حِكْمَةٌ، فَلْيَطْلُبْ مِنَ اللهِ الَّذِي يُعْطِي الْجَمِيعَ بِسَخَاءٍ وَلاَ يُعَيِّرُ، فَسَيُعْطَى لَهُ.',
      fatherQuote: '«اعمل كل ما في وسعك بأمانة واجتهاد، واترك النتيجة بثقة كاملة لربنا؛ لأن الله يبارك التعب الأمين ويمنح الحكمة في وقتها.»',
      fatherSource: 'من أقوال القديس البابا كيرلس السادس',
      prayer: 'يا رب الحكمة والمعرفة، بارك ذهني وذاكرتي وعملي اليوم. أنر عقلي، ثبت تركيزي، وأبعد عني التشتت والارتباك، وليتمجد اسمك في كل خطوة أخطوها. آمين.',
    },
  };

  function closeV10Modal(id) {
    var el = document.getElementById(id);
    if (el) el.remove();
    if (!document.querySelector('.v10-backdrop')) {
      document.body.style.overflow = '';
    }
  }

  function renderRefOrFallback(ref, fallbackText) {
    if (ref && typeof hasBible !== 'undefined' && hasBible && typeof renderVerses === 'function') {
      try {
        var html = renderVerses(ref);
        if (html && html.replace(/<[^>]+>/g, '').trim().length > 20) return html;
      } catch (e) {}
    }
    return '<p class="prayer" style="margin:0;white-space:pre-line">' + escHtml(fallbackText || '') + '</p>';
  }

  function openRafiqiDevotion(presetMood) {
    closeV10Modal('v10-devotion-backdrop');
    var selectedDur = 7;
    var selectedMood = (presetMood && DEVOTION_MOODS[presetMood]) ? presetMood : 'anxious';
    var step = 0; // 0 = الإعداد، 1..5 = خطوات الخلوة

    var bg = document.createElement('div');
    bg.id = 'v10-devotion-backdrop';
    bg.className = 'v10-backdrop';
    bg.setAttribute('role', 'dialog');
    bg.setAttribute('aria-modal', 'true');
    bg.innerHTML = '<div class="v10-modal" id="v10-devotion-modal"></div>';
    document.body.appendChild(bg);
    document.body.style.overflow = 'hidden';

    var modal = bg.querySelector('#v10-devotion-modal');

    function getStepsList() {
      var m = DEVOTION_MOODS[selectedMood] || DEVOTION_MOODS.anxious;
      var steps = [
        {
          id: 'calm',
          title: '١. لحظة هدوء وتنفس مع الله',
          html: '<div class="v10-breath-ring">🕯</div>'
            + '<p style="text-align:center;margin:0 0 10px;font-weight:700">خذ نفساً عميقاً ببطء ٣ مرات، وأغمض عينيك لثوانٍ قائلاً في قلبك: «يا ربي يسوع المسيح، أنا بين يديك».</p>'
            + '<div class="v10-quote-box">' + escHtml(m.calmVerse) + '</div>',
        },
        {
          id: 'word',
          title: '٢. كلمة الله لك الآن',
          html: '<h4 style="margin:0 0 8px;color:var(--accent,#6e1830)">🎵 ' + escHtml(m.psalmTitle) + '</h4>'
            + '<div class="v10-dev-card" style="margin-bottom:10px">' + renderRefOrFallback(m.psalmRef, m.psalmFallback) + '</div>'
            + (selectedDur >= 7
              ? '<h4 style="margin:10px 0 8px;color:var(--accent,#6e1830)">✝ ' + escHtml(m.gospelTitle) + '</h4><div class="v10-dev-card">' + renderRefOrFallback(m.gospelRef, m.gospelFallback) + '</div>'
              : ''),
        },
        {
          id: 'father',
          title: '٣. صوت الآباء لحالتك',
          html: '<div class="v10-quote-box">' + escHtml(m.fatherQuote) + '</div>'
            + '<div class="muted" style="text-align:left;font-size:13px;font-weight:700">— ' + escHtml(m.fatherSource) + '</div>'
            + (selectedDur >= 15
              ? '<p class="muted" style="margin-top:12px;font-size:13.5px;line-height:1.8">💡 <b>تأمل لدقيقتين:</b> أعد قراءة الآية أو قول الأب ببطء، واسأل نفسك: ما هي الرسالة الوحيدة التي يريد الله أن أطمئن لها اليوم؟</p>'
              : ''),
        },
        {
          id: 'pray',
          title: '٤. صلاة قصيرة وقائمة صلاتك',
          html: '<div class="v10-dev-card" style="margin-bottom:12px"><p class="prayer" style="margin:0;white-space:pre-line">' + escHtml(m.prayer) + '</p></div>'
            + (typeof litTodayBuildPrayListPageHtml === 'function'
              ? litTodayBuildPrayListPageHtml()
              : ''),
        },
        {
          id: 'journal',
          title: '٥. سطر واحد لربنا (محفوظ على جهازك)',
          html: '<p style="margin:0 0 8px;font-weight:700">اكتب سطراً صغيراً من قلبك (شكر، طلبة، أو قرار بسيط) ليُحفظ في دفتر خلوتك الخاص:</p>'
            + '<textarea id="v10-dev-note" class="v10-textarea" placeholder="يا رب اليوم بشكرك على... أو بطلب منك..."></textarea>'
            + '<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">'
            + '<button type="button" class="v10-btn-gold" id="v10-dev-finish">✅ أتممتُ خلوتي واحفظ السطر</button>'
            + '</div>'
            + renderPastJournalHtml(),
        },
      ];
      return steps;
    }

    function renderPastJournalHtml() {
      var list = readLS(JOURNAL_KEY, []);
      if (!Array.isArray(list) || !list.length) return '';
      return '<div style="margin-top:14px;padding-top:10px;border-top:1px dashed var(--mc-line,rgba(128,128,128,.3))">'
        + '<b style="font-size:13px">📔 آخر سطور خلوتك:</b>'
        + list.slice(0, 4).map(function (it) {
          return '<div style="margin-top:6px;padding:8px 10px;border-radius:10px;background:rgba(197,155,39,.09);font-size:13px">'
            + '<div class="muted" style="font-size:11.5px">' + escHtml(it.date) + ' • ' + escHtml(it.mood || '') + '</div>'
            + '<div style="margin-top:2px">' + escHtml(it.text) + '</div></div>';
        }).join('') + '</div>';
    }

    function render() {
      var steps = getStepsList();
      if (step === 0) {
        var moodsHtml = Object.keys(DEVOTION_MOODS).map(function (k) {
          var mm = DEVOTION_MOODS[k];
          return '<button type="button" class="v10-mood-btn ' + (selectedMood === k ? 'on' : '') + '" data-dmood="' + k + '">' + escHtml(mm.label) + '</button>';
        }).join('');
        var dursHtml = [
          [3, '⚡ ٣ دقايق (سريعة)'],
          [7, '🕯 ٧ دقايق (متوازنة)'],
          [15, '🌿 ١٥ دقيقة (عميقة)'],
        ].map(function (d) {
          return '<button type="button" class="v10-mood-btn ' + (selectedDur === d[0] ? 'on' : '') + '" data-ddur="' + d[0] + '">' + d[1] + '</button>';
        }).join('');

        modal.innerHTML = ''
          + '<div class="v10-m-hdr">'
          + '  <div><div class="v10-m-title">🕯 خلوتي الآن</div><div class="v10-m-sub">جلسة هادئة موجهة مع الله بدون أي تشتت — أوفلاين بالكامل</div></div>'
          + '  <button type="button" class="v10-m-close" id="v10-dev-x">✕ إغلاق</button>'
          + '</div>'
          + '<div class="v10-m-body">'
          + '  <b style="font-size:14px">١. حاسس بإيه دلوقتي؟</b>'
          + '  <div class="v10-chip-grid">' + moodsHtml + '</div>'
          + '  <b style="font-size:14px">٢. معاك قد إيه وقت؟</b>'
          + '  <div class="v10-chip-grid">' + dursHtml + '</div>'
          + '</div>'
          + '<div class="v10-m-ftr">'
          + '  <span class="muted" style="font-size:12.5px">٥ خطوات هادئة: هدوء ← كلمة الله ← الآباء ← صلاة ← سطر لربنا</span>'
          + '  <button type="button" class="v10-btn-gold" id="v10-dev-start">🕯 ابدأ خلوتي الآن ⬅</button>'
          + '</div>';

        modal.querySelector('#v10-dev-x').onclick = function () { closeV10Modal('v10-devotion-backdrop'); };
        modal.querySelectorAll('[data-dmood]').forEach(function (b) {
          b.onclick = function () { selectedMood = b.getAttribute('data-dmood'); render(); };
        });
        modal.querySelectorAll('[data-ddur]').forEach(function (b) {
          b.onclick = function () { selectedDur = Number(b.getAttribute('data-ddur')) || 7; render(); };
        });
        modal.querySelector('#v10-dev-start').onclick = function () { step = 1; render(); };
        return;
      }

      var cur = steps[step - 1];
      var dotsHtml = steps.map(function (_, i) {
        return '<span class="v10-dev-dot ' + (i < step ? 'on' : '') + '"></span>';
      }).join('');

      modal.innerHTML = ''
        + '<div class="v10-m-hdr">'
        + '  <div><div class="v10-m-title">🕯 ' + escHtml(cur.title) + '</div><div class="v10-m-sub">' + escHtml(DEVOTION_MOODS[selectedMood].label) + ' • ' + selectedDur + ' دقايق (' + step + '/' + steps.length + ')</div></div>'
        + '  <button type="button" class="v10-m-close" id="v10-dev-x">✕</button>'
        + '</div>'
        + '<div class="v10-m-body">'
        + '  <div class="v10-dev-dots">' + dotsHtml + '</div>'
        +    cur.html
        + '</div>'
        + '<div class="v10-m-ftr">'
        + '  <button type="button" class="btn ghost sm" id="v10-dev-prev">' + (step === 1 ? '➡ تغيير الحالة' : '➡ الخطوة السابقة') + '</button>'
        + (step < steps.length
          ? '  <button type="button" class="v10-btn-gold" id="v10-dev-next">الخطوة التالية ⬅</button>'
          : '  <button type="button" class="btn ghost sm" id="v10-dev-done-x">إنهاء</button>')
        + '</div>';

      modal.querySelector('#v10-dev-x').onclick = function () { closeV10Modal('v10-devotion-backdrop'); };
      modal.querySelector('#v10-dev-prev').onclick = function () { step--; render(); };
      var nx = modal.querySelector('#v10-dev-next');
      if (nx) nx.onclick = function () { step++; render(); };
      var dx = modal.querySelector('#v10-dev-done-x');
      if (dx) dx.onclick = function () { closeV10Modal('v10-devotion-backdrop'); };

      var fin = modal.querySelector('#v10-dev-finish');
      if (fin) {
        fin.onclick = function () {
          var txt = (modal.querySelector('#v10-dev-note').value || '').trim();
          if (txt) {
            var list = readLS(JOURNAL_KEY, []);
            list.unshift({
              date: new Date().toLocaleDateString('ar-EG', { weekday: 'short', month: 'short', day: 'numeric' }),
              mood: DEVOTION_MOODS[selectedMood].label,
              text: txt,
            });
            writeLS(JOURNAL_KEY, list.slice(0, 60));
          }
          if (typeof store !== 'undefined' && store.get && typeof todayKey === 'function') {
            var tr = store.get('tracker', {});
            var k = todayKey();
            tr[k] = tr[k] || {};
            tr[k].devotion = true;
            store.set('tracker', tr);
          }
          showMsg('🌟 ربنا يبارك خلوتك اليوم — تم الحفظ بنجاح');
          closeV10Modal('v10-devotion-backdrop');
        };
      }
    }

    bg.addEventListener('click', function (e) {
      if (e.target === bg) closeV10Modal('v10-devotion-backdrop');
    });
    render();
  }

  /* ==========================================================================
     ٢. «🎧 ٥ دقايق مع رفيقي (وضع الطريق الصوتي)»
     ========================================================================== */
  function extractPlainVerses(refs, fallbackText) {
    if (Array.isArray(refs) && refs.length && typeof hasBible !== 'undefined' && hasBible && typeof renderVerses === 'function') {
      try {
        var tmp = document.createElement('div');
        tmp.innerHTML = refs.map(function (r) { return renderVerses(r); }).join('\n');
        var txt = (tmp.innerText || tmp.textContent || '').replace(/\s+/g, ' ').trim();
        if (txt.length > 25) return txt;
      } catch (e) {}
    }
    return fallbackText || '';
  }

  function buildRoadTracks() {
    var tracks = [];
    var b = (typeof litGetTodayReadingsBundle === 'function') ? litGetTodayReadingsBundle() : null;
    var rec = (b && b.sources && b.sources.length) ? b.sources[0].rec : null;
    var dayLabel = (b && b.copticLabel) ? b.copticLabel : 'اليوم';

    // ١) إنجيل اليوم
    var gospelTxt = '';
    if (rec && rec.lg && rec.lg.length) {
      gospelTxt = extractPlainVerses(rec.lg, '');
    } else if (rec && rec.mg && rec.mg.length) {
      gospelTxt = extractPlainVerses(rec.mg, '');
    }
    if (!gospelTxt) {
      gospelTxt = 'تَعَالَوْا إِلَيَّ يَا جَمِيعَ الْمُتْعَبِينَ وَالثَّقِيلِي الأَحْمَالِ، وَأَنَا أُرِيحُكُمْ. اِحْمِلُوا نِيرِي عَلَيْكُمْ وَتَعَلَّمُوا مِنِّي، لأَنِّي وَدِيعٌ وَمُتَوَاضِعُ الْقَلْبِ، فَتَجِدُوا رَاحَةً لِنُفُوسِكُمْ.';
    }
    tracks.push({
      icon: '✝',
      title: 'إنجيل اليوم (' + dayLabel + ')',
      text: 'مبارك الآتي باسم الرب إله القوات. ' + gospelTxt + ' والمجد لله دائماً أبدياً آمين.',
    });

    // ٢) ملخص سنكسار اليوم
    var synTxt = '';
    if (b && Array.isArray(b.stories) && b.stories.length) {
      synTxt = b.stories.map(function (st) {
        var cleanB = (typeof litCleanSynText === 'function') ? litCleanSynText(st.b || '') : String(st.b || '');
        var shortB = cleanB.length > 650 ? (cleanB.slice(0, 650) + '...') : cleanB;
        return st.t + '. ' + shortB;
      }).join(' ');
    } else {
      synTxt = 'تذكار جميع الشهداء والقديسين الأبرار في هذا اليوم المبارك، صلواتهم وشفاعتهم تكون معنا آمين.';
    }
    tracks.push({
      icon: '🕊',
      title: 'ملخص سنكسار اليوم',
      text: 'السنكسار المقدس ليوم ' + (b ? b.shortCoptic : 'اليوم') + '. ' + synTxt,
    });

    // ٣) مزمور قصير
    var psalmTxt = '';
    if (rec && rec.lp && rec.lp.length) {
      psalmTxt = extractPlainVerses(rec.lp, '');
    }
    if (!psalmTxt) {
      psalmTxt = 'الرب راعيّ فلا يعوزني شيء. في مراعٍ خضر يربضني، إلى مياه الراحة يوردني. يرد نفسي، يهديني إلى سبل البر من أجل اسمه. أيضاً إذا سرت في وادي ظل الموت لا أخاف شراً لأنك أنت معي. هللويا.';
    }
    tracks.push({
      icon: '🎵',
      title: 'مزمور اليوم للصلاة في الطريق',
      text: 'من مزامير أبينا داود النبي والملك بركته علينا آمين. ' + psalmTxt,
    });

    return tracks;
  }

  function openRafiqiRoadMode() {
    closeV10Modal('v10-road-backdrop');
    var tracks = buildRoadTracks();
    var idx = 0;
    var playing = false;
    var rate = 1.0;

    function stopAudio() {
      playing = false;
      try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) {}
    }

    var bg = document.createElement('div');
    bg.id = 'v10-road-backdrop';
    bg.className = 'v10-backdrop';
    bg.setAttribute('role', 'dialog');
    bg.setAttribute('aria-modal', 'true');
    bg.innerHTML = '<div class="v10-modal" id="v10-road-modal"></div>';
    document.body.appendChild(bg);
    document.body.style.overflow = 'hidden';

    var modal = bg.querySelector('#v10-road-modal');

    function playCurrent() {
      if (!('speechSynthesis' in window)) {
        showMsg('⚠️ متصفحك لا يدعم القراءة الصوتية التلقائية');
        return;
      }
      try { window.speechSynthesis.cancel(); } catch (e) {}
      var u = new SpeechSynthesisUtterance(tracks[idx].text);
      u.lang = 'ar-EG';
      u.rate = rate;
      try {
        var voices = window.speechSynthesis.getVoices() || [];
        var arVoice = voices.find(function (v) { return v.lang && v.lang.toLowerCase().indexOf('ar') === 0; });
        if (arVoice) u.voice = arVoice;
      } catch (e) {}
      u.onend = function () {
        if (!playing) return;
        if (idx < tracks.length - 1) {
          idx++;
          render();
          playCurrent();
        } else {
          playing = false;
          render();
          showMsg('✅ أتممتَ ٥ دقايق مع رفيقي — يومك مبارك ✝');
        }
      };
      u.onerror = function () {
        playing = false;
        render();
      };
      playing = true;
      render();
      window.speechSynthesis.speak(u);
    }

    function render() {
      var cur = tracks[idx];
      modal.innerHTML = ''
        + '<div class="v10-m-hdr">'
        + '  <div><div class="v10-m-title">🎧 ٥ دقايق مع رفيقي (وضع الطريق)</div><div class="v10-m-sub">استمع لإنجيل اليوم والسنكسار والمزمور في المواصلات أو السيارة</div></div>'
        + '  <button type="button" class="v10-m-close" id="v10-road-x">✕ إغلاق</button>'
        + '</div>'
        + '<div class="v10-m-body">'
        + '  <div class="v10-dev-card" style="text-align:center">'
        + '    <div style="font-size:34px;margin-bottom:4px">' + cur.icon + '</div>'
        + '    <b style="font-size:16px">' + escHtml(cur.title) + '</b>'
        + '    <div class="v10-road-big">'
        + '      <button type="button" class="v10-road-nav" id="v10-rd-prev" title="السابق"' + (idx === 0 ? ' disabled' : '') + '>⏮</button>'
        + '      <button type="button" class="v10-road-play" id="v10-rd-play" title="' + (playing ? 'إيقاف' : 'تشغيل') + '">' + (playing ? '⏹' : '▶') + '</button>'
        + '      <button type="button" class="v10-road-nav" id="v10-rd-next" title="التالي"' + (idx >= tracks.length - 1 ? ' disabled' : '') + '>⏭</button>'
        + '    </div>'
        + '    <div style="display:flex;justify-content:center;gap:6px;flex-wrap:wrap">'
        + [0.85, 1.0, 1.15].map(function (r) {
          return '<button type="button" class="v10-hl-pill ' + (rate === r ? 'on' : '') + '" data-rd-rate="' + r + '">سرعة ' + r + 'x</button>';
        }).join('')
        + '    </div>'
        + '  </div>'
        + '  <div style="margin-top:12px">'
        + tracks.map(function (t, i) {
          return '<div class="v10-track-row ' + (i === idx ? 'on' : '') + '" data-rd-idx="' + i + '">'
            + '  <span><b>' + (i + 1) + '. ' + t.icon + ' ' + escHtml(t.title) + '</b></span>'
            + '  <span class="muted" style="font-size:12px">' + (i === idx && playing ? '🔊 يُقرأ الآن' : 'تشغيل') + '</span>'
            + '</div>';
        }).join('')
        + '  </div>'
        + '  <details class="section" style="margin-top:10px"><summary>📖 عرض النص المقروء</summary><div class="body"><p class="prayer" style="margin:0;white-space:pre-line">' + escHtml(cur.text) + '</p></div></details>'
        + '</div>'
        + '<div class="v10-m-ftr">'
        + '  <span class="muted" style="font-size:12px">يعمل أوفلاين باستخدام قارئ الجهاز الصوتي</span>'
        + '  <button type="button" class="v10-btn-gold" id="v10-rd-close-btm">إغلاق</button>'
        + '</div>';

      var closeAll = function () { stopAudio(); closeV10Modal('v10-road-backdrop'); };
      modal.querySelector('#v10-road-x').onclick = closeAll;
      modal.querySelector('#v10-rd-close-btm').onclick = closeAll;
      modal.querySelector('#v10-rd-play').onclick = function () {
        if (playing) { stopAudio(); render(); }
        else playCurrent();
      };
      modal.querySelector('#v10-rd-prev').onclick = function () {
        if (idx > 0) { idx--; if (playing) playCurrent(); else render(); }
      };
      modal.querySelector('#v10-rd-next').onclick = function () {
        if (idx < tracks.length - 1) { idx++; if (playing) playCurrent(); else render(); }
      };
      modal.querySelectorAll('[data-rd-rate]').forEach(function (b) {
        b.onclick = function () {
          rate = Number(b.getAttribute('data-rd-rate')) || 1;
          if (playing) playCurrent(); else render();
        };
      });
      modal.querySelectorAll('[data-rd-idx]').forEach(function (row) {
        row.onclick = function () {
          idx = Number(row.getAttribute('data-rd-idx')) || 0;
          playCurrent();
        };
      });
    }

    bg.addEventListener('click', function (e) {
      if (e.target === bg) { stopAudio(); closeV10Modal('v10-road-backdrop'); }
    });
    render();
  }

  /* ==========================================================================
     ٣. «🎙 شازام قبطي — الهجين» (بصمة صوتية ACRCloud للموسيقى + Gemini للغناء الحي + يوتيوب)
     ========================================================================== */
  var SHAZAM_ENDPOINT = 'https://khawaled-ai.afraymnashaat842.workers.dev/shazam';

  function collectSearchableSongs() {
    var pool = [];
    if (typeof getAllHymns === 'function') {
      try {
        getAllHymns().forEach(function (h) {
          pool.push({
            title: h.title || '',
            cat: h.cat || h.occasion || '',
            group: h.group || 'alhan',
            text: h.text || '',
            coptic: h.coptic || '',
          });
        });
      } catch (e) {}
    } else if (window.HYMNS_LIB && Array.isArray(window.HYMNS_LIB)) {
      window.HYMNS_LIB.forEach(function (h) {
        pool.push({ title: h.title || '', cat: h.cat || '', group: 'alhan', text: h.text || '', coptic: h.coptic || '' });
      });
    }
    if (window.TASBEHA_BOOK) {
      ['annual', 'kiahk', 'dallal'].forEach(function (k) {
        (window.TASBEHA_BOOK[k] || []).forEach(function (sec) {
          (sec.items || []).forEach(function (it) {
            pool.push({
              title: it.title || '',
              cat: sec.section || 'التسبحة والمدائح',
              group: 'tasbeha',
              text: it.text || '',
              coptic: it.coptic || '',
            });
          });
        });
      });
    }
    if (Array.isArray(window.OSAMA_HYMNS_INDEX)) {
      window.OSAMA_HYMNS_INDEX.forEach(function (meta) {
        (meta.titles || []).forEach(function (t, ti) {
          pool.push({
            title: t || '',
            cat: (meta.icon ? meta.icon + ' ' : '') + (meta.short || meta.title || 'موسوعة الألحان'),
            group: 'hazzat',
            href: '#/hazzat/' + meta.id + '/' + ti,
            text: '',
            coptic: '',
          });
        });
      });
    }
    return pool;
  }

  function matchSongsFuzzy(rawQuery) {
    var q = normArSmart(rawQuery);
    if (!q || q.length < 2) return [];
    var tokens = q.split(' ').filter(function (w) { return w.length >= 2; });
    if (!tokens.length) tokens = [q];
    var bigrams = [];
    for (var bi = 0; bi < tokens.length - 1; bi++) {
      bigrams.push(tokens[bi] + ' ' + tokens[bi + 1]);
    }

    var pool = collectSearchableSongs();
    var scored = [];
    for (var i = 0; i < pool.length; i++) {
      var item = pool[i];
      var nTitle = normArSmart(item.title);
      var nBody = normArSmart(item.text + ' ' + item.coptic);
      if (!nTitle && !nBody) continue;

      var score = 0;
      if (nTitle.indexOf(q) !== -1) score += 65;
      if (nBody && nBody.indexOf(q) !== -1) score += 50;

      var matchedTokens = 0;
      for (var t = 0; t < tokens.length; t++) {
        var tok = tokens[t];
        var base = (tok.indexOf('ال') === 0 && tok.length > 4) ? tok.slice(2) : tok;
        var inT = nTitle.indexOf(tok) !== -1 || (base !== tok && nTitle.indexOf(base) !== -1);
        var inB = nBody && (nBody.indexOf(tok) !== -1 || (base !== tok && nBody.indexOf(base) !== -1));
        if (inT) { score += 16; matchedTokens++; }
        else if (inB) { score += 9; matchedTokens++; }
      }
      for (var g = 0; g < bigrams.length; g++) {
        if (nTitle.indexOf(bigrams[g]) !== -1) score += 28;
        else if (nBody && nBody.indexOf(bigrams[g]) !== -1) score += 22;
      }

      if (score > 0 && matchedTokens > 0) {
        var ratio = matchedTokens / tokens.length;
        var pct = Math.min(99, Math.max(22, Math.round(ratio * 65 + Math.min(34, score * 0.45))));
        scored.push({ item: item, score: score + ratio * 25, pct: pct });
      }
    }

    scored.sort(function (a, b) { return b.score - a.score; });
    return scored.slice(0, 6);
  }

  function pickAudioMimeType() {
    if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') return '';
    var candidates = [
      'audio/mp4',
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/ogg;codecs=opus',
      'audio/aac',
    ];
    for (var i = 0; i < candidates.length; i++) {
      try {
        if (MediaRecorder.isTypeSupported(candidates[i])) return candidates[i];
      } catch (e) {}
    }
    return '';
  }

  function blobToBase64(blob) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onloadend = function () {
        var res = String(reader.result || '');
        var comma = res.indexOf(',');
        resolve(comma !== -1 ? res.slice(comma + 1) : res);
      };
      reader.onerror = function () { reject(new Error('read_error')); };
      reader.readAsDataURL(blob);
    });
  }

  function buildYoutubeSearchUrl(q) {
    return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(String(q || '').trim());
  }

  function openRafiqiShazam() {
    closeV10Modal('v10-shazam-backdrop');
    var canRecord = Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && typeof MediaRecorder !== 'undefined');
    var mediaStream = null;
    var recorder = null;
    var chunks = [];
    var countdownTimer = null;
    var autoStopTimer = null;
    var meterRaf = null;
    var audioCtx = null;
    var secondsLeft = 0;
    var state = 'idle'; // 'idle' | 'recording' | 'analyzing'
    var statusNote = '';
    var transcript = '';
    var aiResult = null;
    var viewedItem = null;
    var activeReqId = 0;

    function stopMeter() {
      if (meterRaf) { cancelAnimationFrame(meterRaf); meterRaf = null; }
      if (audioCtx) {
        try { audioCtx.close(); } catch (e) {}
        audioCtx = null;
      }
    }

    function cleanupRecorder(discard) {
      clearInterval(countdownTimer);
      clearTimeout(autoStopTimer);
      countdownTimer = null;
      autoStopTimer = null;
      stopMeter();
      if (recorder) {
        try {
          if (discard) { recorder.ondataavailable = null; recorder.onstop = null; }
          if (recorder.state !== 'inactive') recorder.stop();
        } catch (e) {}
        if (discard) recorder = null;
      }
      if (mediaStream) {
        try { mediaStream.getTracks().forEach(function (tr) { tr.stop(); }); } catch (e) {}
        mediaStream = null;
      }
    }

    function startMeter(stream) {
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
        var src = audioCtx.createMediaStreamSource(stream);
        var analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        var data = new Uint8Array(analyser.frequencyBinCount);
        function tick() {
          if (state !== 'recording') return;
          analyser.getByteTimeDomainData(data);
          var sum = 0;
          for (var i = 0; i < data.length; i++) {
            var v = (data[i] - 128) / 128;
            sum += v * v;
          }
          var rms = Math.sqrt(sum / data.length);
          var pct = Math.min(100, Math.max(8, Math.round(rms * 380)));
          var fill = modal.querySelector('#v10-shz-meter-fill');
          if (fill) fill.style.width = pct + '%';
          meterRaf = requestAnimationFrame(tick);
        }
        meterRaf = requestAnimationFrame(tick);
      } catch (e) {}
    }

    var bg = document.createElement('div');
    bg.id = 'v10-shazam-backdrop';
    bg.className = 'v10-backdrop';
    bg.setAttribute('role', 'dialog');
    bg.setAttribute('aria-modal', 'true');
    bg.innerHTML = '<div class="v10-modal" id="v10-shazam-modal"></div>';
    document.body.appendChild(bg);
    document.body.style.overflow = 'hidden';

    var modal = bg.querySelector('#v10-shazam-modal');

    async function callShazamWorker(payload) {
      var myId = ++activeReqId;
      state = 'analyzing';
      statusNote = payload.audioBase64
        ? '🎵 جارٍ فحص البصمة الموسيقية وتحليل اللحن والكلمات...'
        : '✨ جارٍ البحث الذكي عن الترنيمة أو اللحن...';
      render();

      try {
        var ctrl = new AbortController();
        var tmr = setTimeout(function () { ctrl.abort(); }, 30000);
        var resp = await fetch(SHAZAM_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
          body: JSON.stringify(payload),
          signal: ctrl.signal,
        });
        clearTimeout(tmr);
        if (myId !== activeReqId) return;

        if (!resp.ok) {
          var errBody = '';
          try { errBody = await resp.text(); } catch (e) {}
          throw new Error('HTTP ' + resp.status + (errBody ? ' — ' + errBody.slice(0, 90) : ''));
        }
        var data = await resp.json();
        if (myId !== activeReqId) return;

        aiResult = data;
        state = 'idle';
        statusNote = '';
        if (data && data.found && !transcript.trim()) {
          transcript = data.title || data.heardLyrics || '';
        } else if (data && !data.found && data.heardLyrics && !transcript.trim()) {
          transcript = data.heardLyrics;
        }
        render();
      } catch (e) {
        if (myId !== activeReqId) return;
        state = 'idle';
        var msg = (e && e.name === 'AbortError')
          ? 'انتهت مهلة الاتصال — جرّب تاني أو تأكد من الإنترنت.'
          : 'تعذّر الاتصال بخدمة التعرّف الصوتي (' + ((e && e.message) ? e.message : 'خطأ شبكة') + ').';
        statusNote = '⚠️ ' + msg;
        render();
      }
    }

    async function startRecording() {
      if (!navigator.onLine) {
        showMsg('📴 أنت أوفلاين حالياً — اكتب أي جملة من الترنيمة بالأسفل للبحث في مكتبة رفيقي المحلية');
        return;
      }
      if (!canRecord) {
        showMsg('⚠️ تسجيل الصوت غير مدعوم في هذا المتصفح — اكتب أي جملة سمعتها واضغط «بحث ذكي»');
        return;
      }
      cleanupRecorder(true);
      aiResult = null;
      statusNote = '';
      chunks = [];

      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true },
        });
        var mime = pickAudioMimeType();
        recorder = mime
          ? new MediaRecorder(mediaStream, { mimeType: mime, audioBitsPerSecond: 64000 })
          : new MediaRecorder(mediaStream);
        var actualMime = (recorder.mimeType || mime || 'audio/webm').split(';')[0];

        recorder.ondataavailable = function (ev) {
          if (ev.data && ev.data.size > 0) chunks.push(ev.data);
        };

        recorder.onstop = async function () {
          cleanupRecorder(false);
          if (!chunks.length) {
            state = 'idle';
            statusNote = '⚠️ لم يتم التقاط صوت واضح — قرّب الموبايل من السماعة وجرّب مرة أخرى.';
            render();
            return;
          }
          var blob = new Blob(chunks, { type: actualMime });
          if (blob.size < 1400) {
            state = 'idle';
            statusNote = '⚠️ التسجيل قصير جداً — دعه يسمع ٦ إلى ١٠ ثوانٍ على الأقل.';
            render();
            return;
          }
          try {
            var b64 = await blobToBase64(blob);
            callShazamWorker({ audioBase64: b64, mimeType: actualMime });
          } catch (err) {
            state = 'idle';
            statusNote = '⚠️ تعذّر تجهيز ملف الصوت.';
            render();
          }
        };

        state = 'recording';
        secondsLeft = 10;
        recorder.start(250);
        render();
        startMeter(mediaStream);

        countdownTimer = setInterval(function () {
          secondsLeft--;
          var lbl = modal.querySelector('#v10-shz-state-lbl');
          if (lbl && state === 'recording') {
            lbl.textContent = '🔴 جارٍ الاستماع للموسيقى والغناء... (' + Math.max(0, secondsLeft) + ' ث) — اضغط ⏹ للتحليل الآن';
          }
          if (secondsLeft <= 0) {
            clearInterval(countdownTimer);
          }
        }, 1000);

        autoStopTimer = setTimeout(function () {
          if (recorder && recorder.state === 'recording') {
            try { recorder.stop(); } catch (e) {}
          }
        }, 10200);
      } catch (err) {
        cleanupRecorder(true);
        state = 'idle';
        statusNote = '⚠️ يرجى السماح بصلاحية المايكروفون في المتصفح (أو استخدم خانة البحث الذكي بالأسفل).';
        render();
      }
    }

    function stopAndAnalyzeNow() {
      clearInterval(countdownTimer);
      clearTimeout(autoStopTimer);
      if (recorder && recorder.state === 'recording') {
        try { recorder.stop(); } catch (e) {}
      } else {
        cleanupRecorder(true);
        state = 'idle';
        render();
      }
    }

    function renderAiResultCard() {
      if (!aiResult) return '';
      if (!aiResult.found) {
        var heard = aiResult.heardLyrics || '';
        var isInst = aiResult.audioType === 'instrumental';
        return '<div class="v10-dev-card" style="margin-bottom:12px;border-color:rgba(235,87,87,.5)">'
          + '<b>' + (isInst ? '🎹 سُمعت موسيقى فقط بدون مطابقة مؤكدة' : '🤔 لم نجد مطابقة مؤكدة لهذا المقطع') + '</b>'
          + (heard ? '<div class="muted" style="font-size:13px;margin-top:4px">الكلمات التي سُمعت: «' + escHtml(heard) + '»</div>' : '')
          + '<div class="muted" style="font-size:12.5px;margin-top:5px">' + escHtml(aiResult.note || 'قرّب الموبايل من مصدر الصوت أو سجّل ٨–١٠ ثوانٍ أثناء الغناء أو القرار.') + '</div>'
          + (heard ? '<div style="margin-top:8px"><a class="v10-btn-gold" style="padding:5px 12px;font-size:12px" target="_blank" rel="noopener noreferrer" href="' + buildYoutubeSearchUrl(heard + ' ترنيمة') + '">▶ ابحث بالكلمات على يوتيوب</a></div>' : '')
          + '</div>';
      }

      var ytQ = aiResult.youtubeQuery || ((aiResult.title || '') + ' ' + (aiResult.artist || '')).trim();
      var directYtId = aiResult.youtubeVideoId || (Array.isArray(aiResult.youtubeVideos) && aiResult.youtubeVideos[0] ? aiResult.youtubeVideos[0].videoId : '');
      var directYtUrl = directYtId ? ('https://www.youtube.com/watch?v=' + encodeURIComponent(directYtId)) : '';
      var isHymn = aiResult.type === 'لحن قبطي' || aiResult.type === 'تسبحة' || Boolean(aiResult.copticName);
      var sourceBadge = aiResult.source === 'acrcloud-music'
        ? '🎵 بصمة موسيقية (ACRCloud)'
        : aiResult.source === 'acrcloud-humming'
          ? '🎶 تطابق لحن (ACRCloud)'
          : ('✨ ' + (aiResult.type || 'تحليل ذكي'));

      var extraVideosHtml = '';
      if (Array.isArray(aiResult.youtubeVideos) && aiResult.youtubeVideos.length > 1) {
        extraVideosHtml = '<div style="margin-top:10px;padding-top:9px;border-top:1px dashed rgba(229,193,88,.45)">'
          + '<div style="font-size:12px;font-weight:800;margin-bottom:6px;color:#ffe8a3">🎬 نتائج يوتيوب إضافية:</div>'
          + aiResult.youtubeVideos.slice(0, 3).map(function (v) {
            return '<a class="v10-resume-item" style="margin-bottom:6px;background:rgba(255,255,255,.1);color:#fff6e0" target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/watch?v=' + encodeURIComponent(v.videoId || '') + '">'
              + '<div><b>▶ ' + escHtml(v.title || '') + '</b><small style="color:rgba(255,246,224,.8)">' + escHtml(v.channel || 'YouTube') + '</small></div>'
              + '<span>↗</span></a>';
          }).join('')
          + '</div>';
      }

      return '<div class="v10-ctx-card" style="margin-bottom:12px">'
        + '  <div class="v10-ctx-top">'
        + '    <span class="v10-ctx-badge">' + escHtml(sourceBadge) + (aiResult.confidence ? ' • ' + escHtml(aiResult.confidence) : '') + '</span>'
        + '  </div>'
        + '  <div class="v10-ctx-title">🎶 ' + escHtml(aiResult.title || '') + (aiResult.copticName ? ' (' + escHtml(aiResult.copticName) + ')' : '') + '</div>'
        + (aiResult.artist ? '<div class="v10-ctx-sub">🎤 المرنم / الكورال: <b>' + escHtml(aiResult.artist) + '</b></div>' : '')
        + (aiResult.album ? '<div class="v10-ctx-sub">💿 الألبوم: ' + escHtml(aiResult.album) + '</div>' : '')
        + (aiResult.occasion ? '<div class="v10-ctx-sub">⛪ المناسبة الطقسية: ' + escHtml(aiResult.occasion) + '</div>' : '')
        + (aiResult.heardLyrics ? '<div class="v10-ctx-sub" style="margin-top:4px;opacity:.92">📝 مقطع مسموع: «' + escHtml(aiResult.heardLyrics) + '»</div>' : '')
        + '  <div class="v10-ctx-actions">'
        + (directYtUrl
          ? '    <a class="v10-btn-gold" target="_blank" rel="noopener noreferrer" href="' + directYtUrl + '">▶ شغّل الفيديو المباشر على يوتيوب</a>'
            + '    <a class="v10-btn-glass" target="_blank" rel="noopener noreferrer" href="' + buildYoutubeSearchUrl(ytQ) + '">🔍 نتائج أخرى</a>'
          : '    <a class="v10-btn-gold" target="_blank" rel="noopener noreferrer" href="' + buildYoutubeSearchUrl(ytQ) + '">▶ اسمعها على يوتيوب</a>'
            + '    <a class="v10-btn-glass" target="_blank" rel="noopener noreferrer" href="' + buildYoutubeSearchUrl(isHymn ? ((aiResult.title || '') + ' المعلم إبراهيم عياد') : ((aiResult.title || '') + ' كلمات ترنيمة')) + '">' + (isHymn ? '⛪ بالمعلم إبراهيم عياد' : '🔍 يوتيوب بالكلمات') + '</a>')
        + (aiResult.spotifyUrl ? '    <a class="v10-btn-glass" target="_blank" rel="noopener noreferrer" href="' + aiResult.spotifyUrl + '">🎧 Spotify</a>' : '')
        + '  </div>'
        + extraVideosHtml
        + '</div>';
    }

    function updateResultsOnly() {
      var box = modal.querySelector('#v10-shz-results');
      if (!box) return;
      var queryForLocal = transcript.trim();
      if (aiResult && aiResult.found) {
        queryForLocal = [aiResult.title || '', aiResult.copticName || '', aiResult.heardLyrics || '', queryForLocal].join(' ').trim();
      } else if (aiResult && aiResult.heardLyrics) {
        queryForLocal = [aiResult.heardLyrics, queryForLocal].join(' ').trim();
      }
      var matches = matchSongsFuzzy(queryForLocal);
      var aiCard = renderAiResultCard();

      if (!queryForLocal && !aiCard) {
        box.innerHTML = '<div class="muted" style="text-align:center;font-size:13px;padding:8px 0">'
          + 'اضغط على المايك ودعه يسمع <b>٨–١٠ ثوانٍ</b> من أي ترنيمة أو موسيقى أو لحن قبطي — يطابقها أولاً بـ <b>البصمة الصوتية (ACRCloud)</b> ثم <b>الذكاء الاصطناعي</b> ومكتبة رفيقي.'
          + '</div>';
        return;
      }

      var localHtml = '';
      if (matches.length) {
        localHtml = '<div style="font-size:12.5px;font-weight:800;margin-bottom:7px">📖 مطابقات من مكتبة «رفيقي» المحلية:</div>'
          + matches.map(function (m, idx) {
            var ic = m.item.group === 'taraneem' ? '🎶' : m.item.group === 'madaeh' ? '📜' : m.item.group === 'tasbeha' ? '🌟' : m.item.group === 'hazzat' ? '🎵' : '⛪';
            var openCtrl = m.item.href
              ? '<a class="v10-btn-gold" style="padding:5px 12px;font-size:12px" href="' + m.item.href + '" data-shz-nav="1">🎵 افتح في موسوعة الألحان</a>'
              : '<button type="button" class="v10-btn-gold" style="padding:5px 12px;font-size:12px" data-shz-open="' + idx + '">📖 افتح الكلمات كاملة</button>';
            return '<div class="v10-shazam-res">'
              + '  <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:4px">'
              + '    <b style="flex:1">' + ic + ' ' + escHtml(m.item.title) + '</b>'
              + '    <span class="badge b-lord">تطابق ' + m.pct + '%</span>'
              + '  </div>'
              + '  <div class="muted" style="font-size:12.5px;margin-bottom:7px">' + escHtml((m.item.cat ? m.item.cat : '') + (m.item.text ? ' • ' + m.item.text.slice(0, 80) + '…' : '')) + '</div>'
              + '  <div class="row" style="gap:6px;flex-wrap:wrap">'
              +      openCtrl
              + '    <a class="btn ghost sm" target="_blank" rel="noopener noreferrer" href="' + buildYoutubeSearchUrl(m.item.title + (m.item.group === 'taraneem' ? ' ترنيمة' : ' لحن قبطي')) + '">▶ يوتيوب</a>'
              + '  </div>'
              + '</div>';
          }).join('');
      } else if (transcript.trim() && !aiCard) {
        localHtml = '<div class="v10-dev-card" style="text-align:center;font-size:13px">'
          + 'لم توجد مطابقة محلية لـ «' + escHtml(transcript) + '» داخل مكتبة رفيقي.'
          + '<div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:9px">'
          + '  <button type="button" class="v10-btn-gold" id="v10-shz-ask-ai" style="padding:6px 13px;font-size:12.5px">✨ ابحث عنها بالذكاء الاصطناعي</button>'
          + '  <a class="btn ghost sm" target="_blank" rel="noopener noreferrer" href="' + buildYoutubeSearchUrl(transcript + ' ترنيمة قبطية') + '">▶ ابحث على يوتيوب</a>'
          + '</div></div>';
      }

      box.innerHTML = aiCard + localHtml;

      box.querySelectorAll('[data-shz-open]').forEach(function (btn) {
        btn.onclick = function () {
          var mIdx = Number(btn.getAttribute('data-shz-open'));
          if (matches[mIdx]) {
            cleanupRecorder(true);
            viewedItem = matches[mIdx].item;
            render();
          }
        };
      });
      box.querySelectorAll('[data-shz-nav]').forEach(function (a) {
        a.onclick = function () {
          cleanupRecorder(true);
          closeV10Modal('v10-shazam-backdrop');
        };
      });
      var askAiBtn = box.querySelector('#v10-shz-ask-ai');
      if (askAiBtn) {
        askAiBtn.onclick = function () {
          if (!navigator.onLine) { showMsg('📴 يحتاج اتصال بالإنترنت'); return; }
          callShazamWorker({ textHint: transcript.trim() });
        };
      }
    }

    function render() {
      if (viewedItem) {
        modal.innerHTML = ''
          + '<div class="v10-m-hdr">'
          + '  <div><div class="v10-m-title">🎶 ' + escHtml(viewedItem.title) + '</div><div class="v10-m-sub">' + escHtml(viewedItem.cat || 'مكتبة الألحان والترانيم') + '</div></div>'
          + '  <button type="button" class="v10-m-close" id="v10-shz-x">✕</button>'
          + '</div>'
          + '<div class="v10-m-body">'
          + (viewedItem.coptic ? '<div class="lit-col-box lit-col-coptic" style="margin-bottom:10px"><div class="lit-col-lbl">Ⲁ القبطي المعرّب</div><p class="prayer" style="white-space:pre-line;margin:0">' + escHtml(viewedItem.coptic) + '</p></div>' : '')
          + '  <div class="lit-col-box"><div class="lit-col-lbl">📖 الكلمات بالعربي</div><p class="prayer" id="v10-shz-fulltxt" style="white-space:pre-line;margin:0">' + escHtml(viewedItem.text) + '</p></div>'
          + '</div>'
          + '<div class="v10-m-ftr">'
          + '  <button type="button" class="btn ghost sm" id="v10-shz-back">➡ رجوع للنتائج</button>'
          + '  <div class="row" style="gap:6px;flex-wrap:wrap">'
          + '    <a class="btn ghost sm" target="_blank" rel="noopener noreferrer" href="' + buildYoutubeSearchUrl(viewedItem.title + ' قبطي') + '">▶ يوتيوب</a>'
          + '    <button type="button" class="btn ghost sm" data-action="copytxt" data-target="#v10-shz-fulltxt">📋 نسخ</button>'
          + '    <button type="button" class="v10-btn-gold" id="v10-shz-done">إغلاق</button>'
          + '  </div>'
          + '</div>';
        modal.querySelector('#v10-shz-x').onclick = function () { closeV10Modal('v10-shazam-backdrop'); };
        modal.querySelector('#v10-shz-done').onclick = function () { closeV10Modal('v10-shazam-backdrop'); };
        modal.querySelector('#v10-shz-back').onclick = function () { viewedItem = null; render(); };
        return;
      }

      var micLabel = state === 'recording'
        ? ('🔴 جارٍ الاستماع للموسيقى والغناء... (' + Math.max(0, secondsLeft) + ' ث) — اضغط ⏹ للتحليل الآن')
        : state === 'analyzing'
          ? '⏳ جارٍ فحص البصمة الموسيقية وتحليل الصوت...'
          : (canRecord ? 'اضغط على المايك ليسجّل ١٠ ثوانٍ (موسيقى أو غناء حي أو لحن قبطي)' : 'اكتب أي جملة سمعتها بالأسفل للبحث الذكي');

      var meterHtml = state === 'recording'
        ? '<div style="width:180px;height:7px;margin:8px auto 2px;border-radius:999px;background:rgba(197,155,39,.22);overflow:hidden"><div id="v10-shz-meter-fill" style="width:12%;height:100%;background:linear-gradient(90deg,#c59b27,#e03b54);transition:width .08s linear"></div></div>'
        : '';

      modal.innerHTML = ''
        + '<div class="v10-m-hdr">'
        + '  <div><div class="v10-m-title">🎙 شازام قبطي — بصمة موسيقية + ذكاء اصطناعي</div><div class="v10-m-sub">يتعرّف على الترانيم من الموسيقى (ACRCloud) والألحان والغناء الحي (Gemini AI) مع يوتيوب</div></div>'
        + '  <button type="button" class="v10-m-close" id="v10-shz-x">✕ إغلاق</button>'
        + '</div>'
        + '<div class="v10-m-body">'
        + '  <div style="text-align:center;margin-bottom:12px">'
        + '    <button type="button" class="v10-mic-btn ' + (state === 'recording' ? 'listening' : '') + '" id="v10-shz-mic" ' + (state === 'analyzing' ? 'disabled' : '') + ' title="اضغط للتسجيل">' + (state === 'recording' ? '⏹' : state === 'analyzing' ? '⏳' : '🎙') + '</button>'
        +      meterHtml
        + '    <div id="v10-shz-state-lbl" style="font-size:13.5px;font-weight:800;margin-top:4px">' + escHtml(micLabel) + '</div>'
        + (statusNote ? '<div style="margin-top:6px;font-size:12.5px;color:#b83333;font-weight:700">' + escHtml(statusNote) + '</div>' : '')
        + '  </div>'
        + '  <div style="display:flex;gap:6px;margin-bottom:10px">'
        + '    <input type="search" id="v10-shz-inp" class="lrm-search-inp" style="margin:0;flex:1" value="' + escHtml(transcript) + '" placeholder="أو اكتب جملة سمعتها (مثال: سباني حبك، بيك إثرونوس)...">'
        + '    <button type="button" class="v10-btn-gold" id="v10-shz-text-ai" style="padding:7px 12px;font-size:12.5px;white-space:nowrap"' + (state === 'analyzing' ? ' disabled' : '') + '>✨ بحث ذكي</button>'
        + '  </div>'
        + '  <div id="v10-shz-results"></div>'
        + '</div>'
        + '<div class="v10-m-ftr">'
        + '  <span class="muted" style="font-size:12px">ACRCloud للموسيقى + Gemini للغناء الحي + مكتبة رفيقي أوفلاين</span>'
        + '  <a class="btn ghost sm" href="#/hymns" id="v10-shz-lib">🎶 مكتبة الألحان</a>'
        + '</div>';

      var closeAll = function () { activeReqId++; cleanupRecorder(true); closeV10Modal('v10-shazam-backdrop'); };
      modal.querySelector('#v10-shz-x').onclick = closeAll;
      modal.querySelector('#v10-shz-lib').onclick = closeAll;
      modal.querySelector('#v10-shz-mic').onclick = function () {
        if (state === 'recording') stopAndAnalyzeNow();
        else if (state === 'idle') startRecording();
      };
      var inp = modal.querySelector('#v10-shz-inp');
      inp.addEventListener('input', function () {
        transcript = inp.value;
        updateResultsOnly();
      });
      inp.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' && transcript.trim() && navigator.onLine) {
          ev.preventDefault();
          callShazamWorker({ textHint: transcript.trim() });
        }
      });
      modal.querySelector('#v10-shz-text-ai').onclick = function () {
        if (!transcript.trim()) { showMsg('اكتب جملة أو اسم الترنيمة الأول، أو اضغط المايك'); return; }
        if (!navigator.onLine) { showMsg('📴 أنت أوفلاين — النتائج بالأسفل من مكتبة رفيقي المحلية'); return; }
        callShazamWorker({ textHint: transcript.trim() });
      };
      updateResultsOnly();
    }

    bg.addEventListener('click', function (e) {
      if (e.target === bg) { activeReqId++; cleanupRecorder(true); closeV10Modal('v10-shazam-backdrop'); }
    });
    render();
  }

  /* ==========================================================================
     ٤. «📖 كمّل القراءة» + «🎨 التظليل الملون للآيات (٤ تصنيفات)»
     ========================================================================== */
  var HL_META = {
    hard: { label: 'آية صعبة', color: '#eb5757', cls: 'v10-hl-hard', ic: '🔴' },
    fav:  { label: 'آية مفضلة', color: '#27ae60', cls: 'v10-hl-fav',  ic: '🟢' },
    mem:  { label: 'آية للحفظ', color: '#9b51e0', cls: 'v10-hl-mem',  ic: '🟣' },
    med:  { label: 'آية للتأمل', color: '#2d9cdb', cls: 'v10-hl-med',  ic: '🔵' },
  };
  var activeBrush = ''; // '' | 'hard' | 'fav' | 'mem' | 'med' | 'clear'

  function trackLastReadBible() {
    var r = parseBibleRoute();
    if (!r) return;
    var data = readLS(LAST_READ_KEY, {});
    var side = r.b <= 38 ? 'ot' : 'nt';
    data[side] = {
      b: r.b,
      c: r.c,
      name: getBookNameById(r.b),
      ts: Date.now(),
    };
    writeLS(LAST_READ_KEY, data);
  }

  function getVerseElements(viewEl) {
    if (!viewEl) return [];
    var els = Array.from(viewEl.querySelectorAll('[data-action="verse"], .verse[data-v], .bible-verse, .v-row, p.v, div.verse'));
    if (!els.length) {
      els = Array.from(viewEl.querySelectorAll('.verse'));
    }
    return els.filter(function (el) {
      return el && !el.closest('#v10-bible-hl-bar, #bs-bible-done-wrap, #lit-readings-backdrop, .v10-backdrop');
    });
  }

  function applySavedHighlightsToChapter(viewEl, r) {
    var map = readLS(HL_KEY, {});
    var els = getVerseElements(viewEl);
    els.forEach(function (el, idx) {
      var vNum = el.getAttribute('data-v') || el.getAttribute('data-verse') || '';
      if (!vNum) {
        var sup = el.querySelector('sup, .vnum, .v-num, b');
        var m = sup ? (sup.textContent || '').match(/(\d+)/) : (el.textContent || '').trim().match(/^(\d+)/);
        vNum = m ? m[1] : String(idx + 1);
      }
      var vKey = r.b + ':' + r.c + ':' + vNum;
      el.setAttribute('data-v10-verse', vKey);
      el.classList.remove('v10-hl-hard', 'v10-hl-fav', 'v10-hl-mem', 'v10-hl-med');
      var rec = map[vKey];
      if (rec && HL_META[rec.cat]) {
        el.classList.add(HL_META[rec.cat].cls);
      }
    });
  }

  function renderBibleHighlightBar(viewEl) {
    var r = parseBibleRoute();
    var existing = document.getElementById('v10-bible-hl-bar');
    if (!r || !viewEl) {
      if (existing) existing.remove();
      activeBrush = '';
      document.body.classList.remove('v10-hl-painting');
      return;
    }

    trackLastReadBible();
    applySavedHighlightsToChapter(viewEl, r);

    var hlCount = Object.keys(readLS(HL_KEY, {})).length;
    var sig = r.b + '|' + r.c + '|' + activeBrush + '|' + hlCount;
    if (existing && existing.parentElement === viewEl && existing.getAttribute('data-v10-sig') === sig) {
      return;
    }
    if (!existing) {
      existing = document.createElement('div');
      existing.id = 'v10-bible-hl-bar';
      if (viewEl.firstElementChild && viewEl.firstElementChild.nextSibling) {
        viewEl.insertBefore(existing, viewEl.firstElementChild.nextSibling);
      } else {
        viewEl.insertBefore(existing, viewEl.firstChild);
      }
    }
    existing.setAttribute('data-v10-sig', sig);

    var pills = Object.keys(HL_META).map(function (k) {
      var m = HL_META[k];
      return '<button type="button" class="v10-hl-pill ' + (activeBrush === k ? 'on' : '') + '" data-v10-brush="' + k + '">'
        + '<span class="v10-hl-dot" style="background:' + m.color + '"></span>' + m.label + '</button>';
    }).join('');

    existing.innerHTML = ''
      + '<span style="font-size:12.5px;font-weight:800">🎨 تظليل الآيات:</span>'
      + pills
      + '<button type="button" class="v10-hl-pill ' + (activeBrush === 'clear' ? 'on' : '') + '" data-v10-brush="clear">✕ إزالة</button>'
      + (activeBrush ? '<button type="button" class="v10-hl-pill" data-v10-brush="">✅ إنهاء</button>' : '')
      + '<button type="button" class="v10-hl-pill" id="v10-open-hls" style="margin-right:auto">📑 المظلّلة (' + hlCount + ')</button>'
      + (activeBrush ? '<div style="width:100%;font-size:11.5px;opacity:.82">👆 اضغط على أي آية بالأسفل ' + (activeBrush === 'clear' ? 'لإزالة تظليلها' : 'لتظليلها كـ «' + HL_META[activeBrush].label + '»') + '</div>' : '');

    existing.querySelectorAll('[data-v10-brush]').forEach(function (btn) {
      btn.onclick = function () {
        var bVal = btn.getAttribute('data-v10-brush');
        activeBrush = (activeBrush === bVal) ? '' : bVal;
        document.body.classList.toggle('v10-hl-painting', Boolean(activeBrush));
        renderBibleHighlightBar(viewEl);
      };
    });
    var openBtn = existing.querySelector('#v10-open-hls');
    if (openBtn) openBtn.onclick = openRafiqiHighlights;
  }

  // اعتراض الضغط على الآية فقط عندما يكون وضع التظليل مفعّلاً
  document.addEventListener('click', function (e) {
    if (!activeBrush) return;
    var t = e.target && e.target.closest ? e.target.closest('[data-v10-verse]') : null;
    if (!t) return;
    var r = parseBibleRoute();
    if (!r) return;

    e.preventDefault();
    e.stopPropagation();

    var vKey = t.getAttribute('data-v10-verse');
    var map = readLS(HL_KEY, {});
    if (activeBrush === 'clear') {
      delete map[vKey];
      showMsg('تمت إزالة التظليل');
    } else if (HL_META[activeBrush]) {
      var parts = vKey.split(':');
      map[vKey] = {
        cat: activeBrush,
        b: Number(parts[0]),
        c: Number(parts[1]),
        v: parts[2] || '',
        book: getBookNameById(Number(parts[0])),
        text: (t.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 260),
        ts: Date.now(),
      };
      showMsg(HL_META[activeBrush].ic + ' تم التظليل: ' + HL_META[activeBrush].label);
    }
    writeLS(HL_KEY, map);
    renderBibleHighlightBar(document.getElementById('view'));
  }, true);

  function openRafiqiHighlights() {
    closeV10Modal('v10-hl-backdrop');
    var activeCat = 'all';

    var bg = document.createElement('div');
    bg.id = 'v10-hl-backdrop';
    bg.className = 'v10-backdrop';
    bg.setAttribute('role', 'dialog');
    bg.setAttribute('aria-modal', 'true');
    bg.innerHTML = '<div class="v10-modal" id="v10-hl-modal"></div>';
    document.body.appendChild(bg);
    document.body.style.overflow = 'hidden';

    var modal = bg.querySelector('#v10-hl-modal');

    function render() {
      var map = readLS(HL_KEY, {});
      var items = Object.keys(map).map(function (k) {
        return Object.assign({ key: k }, map[k]);
      }).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });

      var filtered = activeCat === 'all' ? items : items.filter(function (x) { return x.cat === activeCat; });

      var tabsHtml = '<button type="button" class="v10-hl-pill ' + (activeCat === 'all' ? 'on' : '') + '" data-hcat="all">الكل (' + items.length + ')</button>'
        + Object.keys(HL_META).map(function (k) {
          var cnt = items.filter(function (x) { return x.cat === k; }).length;
          return '<button type="button" class="v10-hl-pill ' + (activeCat === k ? 'on' : '') + '" data-hcat="' + k + '">'
            + '<span class="v10-hl-dot" style="background:' + HL_META[k].color + '"></span>' + HL_META[k].label + ' (' + cnt + ')</button>';
        }).join('');

      var listHtml = !filtered.length
        ? '<div class="muted" style="text-align:center;padding:24px 10px">لا توجد آيات مظلّلة في هذا التصنيف بعد.<br>افتح أي إصحاح في الكتاب المقدس واختر لوناً من شريط «🎨 تظليل الآيات» بالأعلى.</div>'
        : filtered.map(function (it) {
          var meta = HL_META[it.cat] || HL_META.fav;
          return '<div class="v10-shazam-res ' + meta.cls + '">'
            + '  <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:5px">'
            + '    <b style="flex:1">' + meta.ic + ' ' + escHtml(it.book || '') + ' ' + escHtml(it.c) + (it.v ? ':' + escHtml(it.v) : '') + '</b>'
            + '    <span class="badge b-other">' + meta.label + '</span>'
            + '  </div>'
            + '  <div style="font-size:14px;line-height:1.8;margin-bottom:8px">' + escHtml(it.text || '') + '</div>'
            + '  <div class="row" style="gap:6px">'
            + '    <a class="v10-btn-gold" style="padding:4px 11px;font-size:12px" href="#/bible/' + it.b + '/' + it.c + '" data-hl-go="1">📖 افتح الإصحاح</a>'
            + '    <button type="button" class="btn ghost sm" data-hl-del="' + escHtml(it.key) + '">🗑 حذف</button>'
            + '  </div>'
            + '</div>';
        }).join('');

      modal.innerHTML = ''
        + '<div class="v10-m-hdr">'
        + '  <div><div class="v10-m-title">🎨 آياتي المظلّلة والمصنّفة</div><div class="v10-m-sub">محفوظة على جهازك أوفلاين ومقسّمة لأربعة تصنيفات روحية</div></div>'
        + '  <button type="button" class="v10-m-close" id="v10-hl-x">✕ إغلاق</button>'
        + '</div>'
        + '<div class="v10-m-body">'
        + '  <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">' + tabsHtml + '</div>'
        +    listHtml
        + '</div>'
        + '<div class="v10-m-ftr">'
        + '  <a class="btn ghost sm" href="#/bible" id="v10-hl-bible">📖 افتح الكتاب المقدس</a>'
        + '  <button type="button" class="v10-btn-gold" id="v10-hl-done">إغلاق</button>'
        + '</div>';

      var closeAll = function () { closeV10Modal('v10-hl-backdrop'); };
      modal.querySelector('#v10-hl-x').onclick = closeAll;
      modal.querySelector('#v10-hl-done').onclick = closeAll;
      modal.querySelector('#v10-hl-bible').onclick = closeAll;
      modal.querySelectorAll('[data-hl-go]').forEach(function (a) { a.onclick = closeAll; });
      modal.querySelectorAll('[data-hcat]').forEach(function (b) {
        b.onclick = function () { activeCat = b.getAttribute('data-hcat'); render(); };
      });
      modal.querySelectorAll('[data-hl-del]').forEach(function (b) {
        b.onclick = function () {
          var k = b.getAttribute('data-hl-del');
          var m = readLS(HL_KEY, {});
          delete m[k];
          writeLS(HL_KEY, m);
          render();
          renderBibleHighlightBar(document.getElementById('view'));
        };
      });
    }

    bg.addEventListener('click', function (e) { if (e.target === bg) closeV10Modal('v10-hl-backdrop'); });
    render();
  }

  /* ==========================================================================
     ٤.٥. «📖 خطة الغذاء اليومي» (ختم الكتاب المقدس كاملاً في عام أو في عامين — أوفلاين ١٠٠٪)
     ========================================================================== */
  var PLAN_STORAGE_KEY = 'rafiqi_bible_plan_v1';
  var PLAN_BOOKS_66 = [
    ['التكوين', 50], ['الخروج', 40], ['اللاويين', 27], ['العدد', 36], ['التثنية', 34],
    ['يشوع', 24], ['القضاة', 21], ['راعوث', 4], ['صموئيل الأول', 31], ['صموئيل الثاني', 24],
    ['الملوك الأول', 22], ['الملوك الثاني', 25], ['أخبار الأيام الأول', 29], ['أخبار الأيام الثاني', 36],
    ['عزرا', 10], ['نحميا', 13], ['أستير', 10], ['أيوب', 42], ['المزامير', 150], ['الأمثال', 31],
    ['الجامعة', 12], ['نشيد الأنشاد', 8], ['إشعياء', 66], ['إرميا', 52], ['مراثي إرميا', 5],
    ['حزقيال', 48], ['دانيال', 12], ['هوشع', 14], ['يوئيل', 3], ['عاموس', 9], ['عوبديا', 1],
    ['يونان', 4], ['ميخا', 7], ['ناحوم', 3], ['حبقوق', 3], ['صفنيا', 3], ['حجي', 2], ['زكريا', 14], ['ملاخي', 4],
    ['متى', 28], ['مرقس', 16], ['لوقا', 24], ['يوحنا', 21], ['أعمال الرسل', 28], ['رومية', 16],
    ['كورنثوس الأولى', 16], ['كورنثوس الثانية', 13], ['غلاطية', 6], ['أفسس', 6], ['فيلبي', 4],
    ['كولوسي', 4], ['تسالونيكي الأولى', 5], ['تسالونيكي الثانية', 3], ['تيموثاوس الأولى', 6],
    ['تيموثاوس الثانية', 4], ['تيطس', 3], ['فليمون', 1], ['العبرانيين', 13], ['يعقوب', 5],
    ['بطرس الأولى', 5], ['بطرس الثانية', 3], ['يوحنا الأولى', 5], ['يوحنا الثانية', 1],
    ['يوحنا الثالثة', 1], ['يهوذا', 1], ['رؤيا يوحنا', 22],
  ];

  var _planOtFlat = null;
  var _planNtFlat = null;
  function ensurePlanFlatLists() {
    if (_planOtFlat && _planNtFlat) return;
    _planOtFlat = [];
    _planNtFlat = [];
    for (var b = 0; b < 39; b++) {
      for (var c = 1; c <= PLAN_BOOKS_66[b][1]; c++) _planOtFlat.push({ b: b, c: c, name: PLAN_BOOKS_66[b][0] });
    }
    for (var b2 = 39; b2 < 66; b2++) {
      for (var c2 = 1; c2 <= PLAN_BOOKS_66[b2][1]; c2++) _planNtFlat.push({ b: b2, c: c2, name: PLAN_BOOKS_66[b2][0] });
    }
  }

  function getPlanDayReadings(mode, dayNum) {
    ensurePlanFlatLists();
    var totalDays = mode === '2y' ? 730 : 365;
    var d = Math.max(1, Math.min(totalDays, Number(dayNum) || 1)) - 1;
    var otS = Math.floor((d * _planOtFlat.length) / totalDays);
    var otE = Math.floor(((d + 1) * _planOtFlat.length) / totalDays);
    var ntS = Math.floor((d * _planNtFlat.length) / totalDays);
    var ntE = Math.floor(((d + 1) * _planNtFlat.length) / totalDays);
    return {
      day: d + 1,
      totalDays: totalDays,
      ot: _planOtFlat.slice(otS, otE),
      nt: _planNtFlat.slice(ntS, ntE),
    };
  }

  function loadPlanState() {
    var def = { mode: '1y', done1y: {}, done2y: {} };
    var st = readLS(PLAN_STORAGE_KEY, def);
    if (!st || typeof st !== 'object') return def;
    if (st.mode !== '1y' && st.mode !== '2y') st.mode = '1y';
    if (!st.done1y || typeof st.done1y !== 'object') st.done1y = {};
    if (!st.done2y || typeof st.done2y !== 'object') st.done2y = {};
    return st;
  }

  function getNextUnreadDay(doneMap, totalDays) {
    for (var i = 1; i <= totalDays; i++) {
      if (!doneMap[String(i)]) return i;
    }
    return totalDays;
  }

  function openRafiqiBiblePlan() {
    closeV10Modal('v10-plan-backdrop');
    var st = loadPlanState();
    var curMode = st.mode;
    var curDay = getNextUnreadDay(curMode === '2y' ? st.done2y : st.done1y, curMode === '2y' ? 730 : 365);

    var bg = document.createElement('div');
    bg.id = 'v10-plan-backdrop';
    bg.className = 'v10-backdrop';
    bg.setAttribute('role', 'dialog');
    bg.setAttribute('aria-modal', 'true');
    bg.innerHTML = '<div class="v10-modal" id="v10-plan-modal"></div>';
    document.body.appendChild(bg);
    document.body.style.overflow = 'hidden';

    var modal = bg.querySelector('#v10-plan-modal');

    function renderGroupChips(items, icon, badgeLbl) {
      if (!items.length) return '';
      return '<div style="margin-bottom:10px">'
        + '<div style="font-size:12.5px;font-weight:800;margin-bottom:6px;opacity:.88">' + icon + ' ' + badgeLbl + '</div>'
        + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:7px">'
        + items.map(function (ch) {
          return '<a class="v10-resume-item" href="#/bible/' + ch.b + '/' + ch.c + '" data-plan-go="1">'
            + '<div><b>' + escHtml(ch.name) + '</b><small>إصحاح ' + ch.c + '</small></div>'
            + '<span>📖 ⬅</span></a>';
        }).join('')
        + '</div></div>';
    }

    function render() {
      st = loadPlanState();
      var totalDays = curMode === '2y' ? 730 : 365;
      var doneMap = curMode === '2y' ? st.done2y : st.done1y;
      var doneCount = Object.keys(doneMap).filter(function (k) { return doneMap[k]; }).length;
      var pct = Math.min(100, Math.round((doneCount * 100) / totalDays));
      var rd = getPlanDayReadings(curMode, curDay);
      var isDayDone = Boolean(doneMap[String(curDay)]);

      modal.innerHTML = ''
        + '<div class="v10-m-hdr">'
        + '  <div><div class="v10-m-title">📖 خطة الغذاء اليومي (ختم الكتاب المقدس)</div><div class="v10-m-sub">١١٨٩ إصحاحاً موزّعة بتوازن يومي — تعمل أوفلاين بالكامل</div></div>'
        + '  <button type="button" class="v10-m-close" id="v10-plan-x">✕ إغلاق</button>'
        + '</div>'
        + '<div class="v10-m-body">'
        + '  <div class="v10-chip-grid" style="margin-top:0;margin-bottom:12px">'
        + '    <button type="button" class="v10-mood-btn ' + (curMode === '1y' ? 'on' : '') + '" data-pmode="1y">🌟 خطة عام واحد (٣٦٥ يوماً)<br><small style="opacity:.82;font-weight:600">٣–٤ إصحاحات يومياً</small></button>'
        + '    <button type="button" class="v10-mood-btn ' + (curMode === '2y' ? 'on' : '') + '" data-pmode="2y">🌿 خطة عامين (٧٣٠ يوماً)<br><small style="opacity:.82;font-weight:600">١–٢ إصحاح يومياً بهدوء</small></button>'
        + '  </div>'
        + '  <div class="v10-dev-card" style="margin-bottom:12px">'
        + '    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">'
        + '      <b style="font-size:14px">📊 تقدّمك في الخطة: ' + doneCount + ' من ' + totalDays + ' يوماً</b>'
        + '      <span class="badge b-lord">' + pct + '% مكتمل</span>'
        + '    </div>'
        + '    <div style="height:8px;border-radius:999px;background:rgba(197,155,39,.22);overflow:hidden">'
        + '      <div style="height:100%;width:' + pct + '%;background:linear-gradient(90deg,#c59b27,#27ae60);border-radius:999px;transition:width .3s ease"></div>'
        + '    </div>'
        + '  </div>'
        + '  <div class="v10-dev-card">'
        + '    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px">'
        + '      <button type="button" class="btn ghost sm" id="v10-pl-prev"' + (curDay <= 1 ? ' disabled' : '') + '>➡ اليوم السابق</button>'
        + '      <div style="text-align:center">'
        + '        <b style="font-size:16px">📅 ورد اليوم رقم ' + curDay + '</b>'
        + '        <div class="muted" style="font-size:12px">' + (isDayDone ? '✅ مُتمّم بحمد الله' : 'اضغط على أي إصحاح للقراءة فوراً') + '</div>'
        + '      </div>'
        + '      <button type="button" class="btn ghost sm" id="v10-pl-next"' + (curDay >= totalDays ? ' disabled' : '') + '>اليوم التالي ⬅</button>'
        + '    </div>'
        +      renderGroupChips(rd.ot, '📜', 'العهد القديم')
        +      renderGroupChips(rd.nt, '✝', 'العهد الجديد')
        + '    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px;padding-top:10px;border-top:1px dashed rgba(197,155,39,.4)">'
        + '      <button type="button" class="' + (isDayDone ? 'btn ghost' : 'v10-btn-gold') + '" id="v10-pl-toggle">' + (isDayDone ? '✅ مُتمّم — اضغط لإلغاء العلامة' : '✅ أتممتُ ورد اليوم ' + curDay) + '</button>'
        + '      <div style="display:flex;align-items:center;gap:5px;margin-right:auto">'
        + '        <span class="muted" style="font-size:12px">انتقال ليوم:</span>'
        + '        <input type="number" id="v10-pl-jump" min="1" max="' + totalDays + '" value="' + curDay + '" style="width:68px;padding:4px 7px;border-radius:8px;border:1px solid rgba(197,155,39,.6);font-family:inherit;font-weight:700;text-align:center">'
        + '      </div>'
        + '    </div>'
        + '  </div>'
        + '</div>'
        + '<div class="v10-m-ftr">'
        + '  <button type="button" class="btn ghost sm" id="v10-pl-first-unread">🎯 اذهب لأقرب يوم غير مقروء</button>'
        + '  <button type="button" class="v10-btn-gold" id="v10-pl-close">إغلاق</button>'
        + '</div>';

      var closeAll = function () { closeV10Modal('v10-plan-backdrop'); };
      modal.querySelector('#v10-plan-x').onclick = closeAll;
      modal.querySelector('#v10-pl-close').onclick = closeAll;
      modal.querySelectorAll('[data-plan-go]').forEach(function (a) { a.onclick = closeAll; });

      modal.querySelectorAll('[data-pmode]').forEach(function (b) {
        b.onclick = function () {
          curMode = b.getAttribute('data-pmode');
          st.mode = curMode;
          writeLS(PLAN_STORAGE_KEY, st);
          curDay = getNextUnreadDay(curMode === '2y' ? st.done2y : st.done1y, curMode === '2y' ? 730 : 365);
          render();
        };
      });
      modal.querySelector('#v10-pl-prev').onclick = function () { if (curDay > 1) { curDay--; render(); } };
      modal.querySelector('#v10-pl-next').onclick = function () { if (curDay < totalDays) { curDay++; render(); } };
      modal.querySelector('#v10-pl-jump').addEventListener('change', function (ev) {
        var v = parseInt(ev.target.value, 10);
        if (v >= 1 && v <= totalDays) { curDay = v; render(); }
      });
      modal.querySelector('#v10-pl-first-unread').onclick = function () {
        curDay = getNextUnreadDay(curMode === '2y' ? st.done2y : st.done1y, totalDays);
        render();
      };
      modal.querySelector('#v10-pl-toggle').onclick = function () {
        var map = curMode === '2y' ? st.done2y : st.done1y;
        var k = String(curDay);
        if (map[k]) {
          delete map[k];
          showMsg('تم إلغاء علامة إتمام اليوم ' + curDay);
        } else {
          map[k] = 1;
          showMsg('🌟 مبارك! أتممت ورد اليوم ' + curDay + ' من خطة الغذاء اليومي');
          if (curDay < totalDays) curDay++;
        }
        writeLS(PLAN_STORAGE_KEY, st);
        render();
        scheduleV10();
      };
    }

    bg.addEventListener('click', function (e) { if (e.target === bg) closeV10Modal('v10-plan-backdrop'); });
    render();
  }

  /* ==========================================================================
     ٥. «واجهة بتفهم وقتك وموسمك» على الصفحة الرئيسية (#v10-smart-hub)
     ========================================================================== */
  function buildTimeContext() {
    var now = new Date();
    var hr = now.getHours();
    var dow = now.getDay(); // 0=الأحد
    var season = (typeof litDetectFractionSeason === 'function') ? litDetectFractionSeason().seasonLabel : 'الطقس السنوي';
    var copticDay = '';
    if (typeof CopticCal !== 'undefined' && typeof CopticCal.dayInfo === 'function') {
      try {
        var inf = CopticCal.dayInfo(now);
        copticDay = CopticCal.WEEKDAYS[dow] + ' — ' + CopticCal.fmtCoptic(inf.coptic);
      } catch (e) {}
    }

    if (dow === 0 && hr >= 5 && hr < 13) {
      return {
        badge: '⛪ صباح الأحد المبارك • ' + season,
        title: 'قداس اليوم جاهز بين يديك في كتاب واحد',
        sub: (copticDay ? copticDay + ' • ' : '') + 'تقديم الحمل + قراءات وسنكسار اليوم + الخولاجي + قائمة صلاتك + القسمة بالترتيب.',
        primaryHref: '#/liturgy/today',
        primaryLbl: '✨ افتح قداس اليوم جاهز',
        secHref: '#/liturgy/bokhour',
        secLbl: '🌅 رفع بخور باكر',
      };
    }
    if (hr >= 5 && hr < 12) {
      return {
        badge: '🌅 صباح الخير • ' + season,
        title: 'ابدأ يومك مع ربنا بصلاة باكر أو قراءات اليوم',
        sub: (copticDay ? copticDay + ' • ' : '') + 'خمس دقائق في الصباح تمنح يومك كله سلاماً وبركة.',
        primaryHref: '#/agpeya/prime',
        primaryLbl: '🕯 صلاة باكر',
        secHref: '#/katamaros',
        secLbl: '📑 قراءات اليوم',
      };
    }
    if (hr >= 12 && hr < 18) {
      return {
        badge: '☀️ وسط اليوم • ' + season,
        title: 'استراحة روحية قصيرة وسط زحمة اليوم',
        sub: (copticDay ? copticDay + ' • ' : '') + 'افصل ٣ دقائق مع «خلوتي الآن» أو صلِّ الساعة السادسة/التاسعة.',
        primaryHref: '#/agpeya/' + (hr < 15 ? 'sixth' : 'ninth'),
        primaryLbl: hr < 15 ? '🕯 الساعة السادسة' : '🕯 الساعة التاسعة',
        secHref: '#/liturgy/today',
        secLbl: '⛪ قداس اليوم جاهز',
      };
    }
    if (hr >= 18 && hr < 22) {
      return {
        badge: '🌆 مساء النور • ' + season,
        title: 'اختم يومك بشكر وهدوء مع صلاة الغروب',
        sub: (copticDay ? copticDay + ' • ' : '') + 'راجع يومك بهدوء واذكر أحباءك في صلاتك المسائية.',
        primaryHref: '#/agpeya/vespers',
        primaryLbl: '🕯 صلاة الغروب',
        secHref: '#/katamaros',
        secLbl: '📑 مزمور وإنجيل عشية',
      };
    }
    return {
      badge: '🌙 هدوء الليل • ' + season,
      title: 'سلّم يومك في يدي الله قبل النوم',
      sub: (copticDay ? copticDay + ' • ' : '') + 'صلِّ صلاة النوم أو ابدأ خلوة هادئة قبل النوم.',
      primaryHref: '#/agpeya/compline',
      primaryLbl: '🌙 صلاة النوم',
      secAction: 'devotion-sleep',
      secLbl: '🕯 خلوة قبل النوم',
    };
  }

  function renderHomeSmartHub(viewEl) {
    // في النسخة الموحّدة v12 تُعرض كل أدوات رفيقي بسلاسة من الصفحة الرئيسية المبسّطة بدون تكدّس بطاقات
    var existing = document.getElementById('v10-smart-hub');
    if (existing) existing.remove();
    return;
  }
  function _legacyRenderHomeSmartHubUnused(viewEl) {
    if (!viewEl) return;
    var existing = document.getElementById('v10-smart-hub');
    if (!isHomeRoute()) {
      if (existing) existing.remove();
      return;
    }

    var ctx = buildTimeContext();
    var lr = readLS(LAST_READ_KEY, {});
    var hlCount = Object.keys(readLS(HL_KEY, {})).length;
    var pstSig = loadPlanState(); var pMapSig = pstSig.mode === '2y' ? pstSig.done2y : pstSig.done1y; var pDoneSig = Object.keys(pMapSig).filter(function (k) { return pMapSig[k]; }).length;
    var sig = ctx.title + '|' + (lr.ot ? lr.ot.b + ':' + lr.ot.c : '') + '|' + (lr.nt ? lr.nt.b + ':' + lr.nt.c : '') + '|' + hlCount + '|' + pstSig.mode + ':' + pDoneSig;

    if (existing && existing.parentElement === viewEl && existing.getAttribute('data-v10-sig') === sig) {
      return;
    }
    if (!existing) {
      existing = document.createElement('section');
      existing.id = 'v10-smart-hub';
      existing.setAttribute('aria-label', 'رفيقي الذكي');
      var anchor = viewEl.querySelector('.mc-hero, .hero');
      if (anchor && anchor.parentElement === viewEl && anchor.nextSibling) {
        viewEl.insertBefore(existing, anchor.nextSibling);
      } else {
        viewEl.insertBefore(existing, viewEl.firstChild);
      }
    }
    existing.setAttribute('data-v10-sig', sig);

    var resumeCards = '';
    if (lr.ot || lr.nt) {
      resumeCards = '<div class="v10-resume-box">'
        + '<div class="v10-resume-hdr"><span>📖 كمّل القراءة من حيث توقفت</span><a href="#/bible" style="font-size:12px;color:var(--accent,#6e1830);text-decoration:none">كل الأسفار ›</a></div>'
        + '<div class="v10-resume-list">'
        + (lr.ot ? '<a class="v10-resume-item" href="#/bible/' + lr.ot.b + '/' + lr.ot.c + '"><div><b>📜 العهد القديم</b><small>' + escHtml(lr.ot.name) + ' — إصحاح ' + lr.ot.c + '</small></div><span>⬅</span></a>' : '')
        + (lr.nt ? '<a class="v10-resume-item" href="#/bible/' + lr.nt.b + '/' + lr.nt.c + '"><div><b>✝ العهد الجديد</b><small>' + escHtml(lr.nt.name) + ' — إصحاح ' + lr.nt.c + '</small></div><span>⬅</span></a>' : '')
        + '</div></div>';
    }

    existing.innerHTML = ''
      + '<div class="v10-ctx-card">'
      + '  <div class="v10-ctx-top"><span class="v10-ctx-badge">' + escHtml(ctx.badge) + '</span></div>'
      + '  <div class="v10-ctx-title">' + escHtml(ctx.title) + '</div>'
      + '  <div class="v10-ctx-sub">' + escHtml(ctx.sub) + '</div>'
      + '  <div class="v10-ctx-actions">'
      + '    <a class="v10-btn-gold" href="' + ctx.primaryHref + '">' + escHtml(ctx.primaryLbl) + '</a>'
      + (ctx.secAction
        ? '    <button type="button" class="v10-btn-glass" id="v10-ctx-sec">' + escHtml(ctx.secLbl) + '</button>'
        : '    <a class="v10-btn-glass" href="' + ctx.secHref + '">' + escHtml(ctx.secLbl) + '</a>')
      + '  </div>'
      + '</div>'
      + '<div class="v10-quick-grid">'
      + '  <button type="button" class="v10-qcard" id="v10-q-devotion"><span class="v10-qcard-ic">🕯</span><div><b>خلوتي الآن</b><small>٣ أو ٧ أو ١٥ دقيقة حسب حالتك</small></div></button>'
      + '  <button type="button" class="v10-qcard" id="v10-q-road"><span class="v10-qcard-ic">🎧</span><div><b>وضع الطريق</b><small>٥ دقايق صوتي: إنجيل وسنكسار</small></div></button>'
      + '  <button type="button" class="v10-qcard" id="v10-q-shazam"><span class="v10-qcard-ic">🎙</span><div><b>شازام قبطي</b><small>اسمع وهاتلي الترنيمة أو اللحن</small></div></button>'
      + '  <button type="button" class="v10-qcard" id="v10-q-hl"><span class="v10-qcard-ic">🎨</span><div><b>آياتي المظلّلة</b><small>' + (hlCount ? hlCount + ' آية مصنّفة بـ ٤ ألوان' : 'ظلّل آياتك بـ ٤ تصنيفات') + '</small></div></button>'
      + '</div>'
      + (function () {
        var pst = loadPlanState();
        var pTot = pst.mode === '2y' ? 730 : 365;
        var pMap = pst.mode === '2y' ? pst.done2y : pst.done1y;
        var pDone = Object.keys(pMap).filter(function (k) { return pMap[k]; }).length;
        var pNext = getNextUnreadDay(pMap, pTot);
        return '<button type="button" class="v10-qcard" id="v10-q-plan" style="width:100%;margin-bottom:10px;justify-content:space-between">'
          + '<div style="display:flex;align-items:center;gap:9px"><span class="v10-qcard-ic">📖</span><div><b>خطة الغذاء اليومي (' + (pst.mode === '2y' ? 'في عامين' : 'في عام') + ')</b><small>ورد اليوم ' + pNext + ' • أتممت ' + pDone + ' من ' + pTot + ' يوماً</small></div></div>'
          + '<span style="font-size:12.5px;font-weight:800;color:var(--accent,#6e1830)">افتح ⬅</span></button>';
      })()
      + resumeCards;

    existing.querySelector('#v10-q-devotion').onclick = function () { openRafiqiDevotion(); };
    existing.querySelector('#v10-q-road').onclick = openRafiqiRoadMode;
    existing.querySelector('#v10-q-shazam').onclick = openRafiqiShazam;
    existing.querySelector('#v10-q-hl').onclick = openRafiqiHighlights;
    var planBtn = existing.querySelector('#v10-q-plan');
    if (planBtn) planBtn.onclick = openRafiqiBiblePlan;
    var secBtn = existing.querySelector('#v10-ctx-sec');
    if (secBtn) secBtn.onclick = function () { openRafiqiDevotion('sleep'); };
  }

  /* ---------- التشغيل والمراقبة الخفيفة بدون تداخل ---------- */
  var scheduled = false;
  function refreshV10() {
    scheduled = false;
    var viewEl = document.getElementById('view');
    if (!viewEl) return;
    renderHomeSmartHub(viewEl);
    renderBibleHighlightBar(viewEl);
  }

  function scheduleV10() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(refreshV10, 110);
  }

  function bootV10() {
    window.openRafiqiDevotion = openRafiqiDevotion;
    window.openRafiqiRoadMode = openRafiqiRoadMode;
    window.openRafiqiShazam = openRafiqiShazam;
    window.openRafiqiHighlights = openRafiqiHighlights;
    window.openRafiqiBiblePlan = openRafiqiBiblePlan;
    window.v10GetLastRead = function () { return readLS(LAST_READ_KEY, {}); };
    window.v10GetHighlightsCount = function () { return Object.keys(readLS(HL_KEY, {})).length; };
    window.v10GetPlanSummary = function () {
      var st = loadPlanState();
      var tot = st.mode === '2y' ? 730 : 365;
      var map = st.mode === '2y' ? st.done2y : st.done1y;
      var done = Object.keys(map).filter(function (k) { return map[k]; }).length;
      return { mode: st.mode, total: tot, done: done, nextDay: getNextUnreadDay(map, tot) };
    };

    if (typeof Actions === 'object' && Actions) {
      Actions['v10-devotion'] = function () { openRafiqiDevotion(); };
      Actions['v10-road'] = openRafiqiRoadMode;
      Actions['v10-shazam'] = openRafiqiShazam;
      Actions['v10-highlights'] = openRafiqiHighlights;
      Actions['v10-plan'] = openRafiqiBiblePlan;
    }

    window.addEventListener('hashchange', scheduleV10);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (document.getElementById('lit-readings-backdrop')) return;
      var openModals = document.querySelectorAll('.v10-backdrop');
      if (!openModals.length) return;
      var top = openModals[openModals.length - 1];
      var closeBtn = top.querySelector('.v10-m-close');
      if (closeBtn) closeBtn.click();
      else closeV10Modal(top.id);
    });

    var viewEl = document.getElementById('view');
    if (viewEl && typeof MutationObserver !== 'undefined') {
      new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          var t = muts[i].target;
          if (t && t.closest && t.closest('#v10-smart-hub, #v10-bible-hl-bar, #bs-streak-card, #bs-bible-done-wrap, #acs-root, #rfq-home-ai-card, #rfq-season-fx, #rfq-hero-stage, #rfq-season-ribbon, #rfq-church-bar, #rfq-hero-countdown-slot')) continue;
          if (muts[i].type === 'childList') {
            var nodes = Array.prototype.slice.call(muts[i].addedNodes).concat(Array.prototype.slice.call(muts[i].removedNodes));
            if (nodes.length && nodes.every(function (n) {
              return n && n.nodeType === 1 && (n.id === 'v10-smart-hub' || n.id === 'v10-bible-hl-bar' || n.id === 'bs-streak-card' || n.id === 'bs-bible-done-wrap' || n.id === 'acs-root' || n.id === 'rfq-home-ai-card' || n.id === 'rfq-season-fx' || n.id === 'rfq-hero-stage' || n.id === 'rfq-season-ribbon' || n.id === 'rfq-church-bar' || n.id === 'rfq-hero-countdown-slot');
            })) continue;
          }
          scheduleV10();
          break;
        }
      }).observe(viewEl, { childList: true, subtree: true });
    }
    scheduleV10();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootV10);
  } else {
    bootV10();
  }
})();
