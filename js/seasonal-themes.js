/* ============================================================================
   js/seasonal-themes.js — محرّك الهويات الموسمية الفاخرة (١٠ مواسم قبطية)
   مسرح SVG مخصص + مؤثرات حركة GPU-only + معرض معاينة للأعياد
   ============================================================================ */
(function () {
  'use strict';

  var PREF_KEY = 'rafiqi_season_theme_pref_v1';
  var FX_KEY = 'rafiqi_season_fx_enabled_v1';

  var READING_ROUTES = {
    bible: 1,
    agpeya: 1,
    liturgy: 1,
    khulagi: 1,
    tasbeha: 1,
    pascha: 1,
    katamaros: 1,
    synaxarium: 1,
    prayers: 1,
    hazzat: 1
  };

  function heroSvgChristmas() {
    return '<svg viewBox="0 0 600 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
      + '<defs>'
      + '  <radialGradient id="rfqXmasGlow" cx="15%" cy="32%" r="48%">'
      + '    <stop offset="0%" stop-color="#FFEBA0" stop-opacity="0.34"/>'
      + '    <stop offset="55%" stop-color="#F8D878" stop-opacity="0.10"/>'
      + '    <stop offset="100%" stop-color="#F8D878" stop-opacity="0"/>'
      + '  </radialGradient>'
      + '</defs>'
      + '<rect width="600" height="180" fill="url(#rfqXmasGlow)"/>'
      /* شريط أضواء كريسماس ناعمة (Fairy Lights) */
      + '<path d="M0,10 Q150,36 300,12 T600,14" fill="none" stroke="rgba(248,216,120,0.34)" stroke-width="1.3"/>'
      + '<circle class="rfq-svg-twinkle" cx="55" cy="21" r="3.4" fill="#FFE694"/>'
      + '<circle class="rfq-svg-twinkle-b" cx="130" cy="25" r="2.8" fill="#FFB8B8"/>'
      + '<circle class="rfq-svg-twinkle" cx="215" cy="20" r="3.4" fill="#FFE694"/>'
      + '<circle class="rfq-svg-twinkle-b" cx="305" cy="13" r="3.2" fill="#A6F0C6"/>'
      + '<circle class="rfq-svg-twinkle" cx="395" cy="21" r="3.4" fill="#FFE694"/>'
      + '<circle class="rfq-svg-twinkle-b" cx="475" cy="24" r="2.8" fill="#FFB8B8"/>'
      + '<circle class="rfq-svg-twinkle" cx="550" cy="18" r="3.4" fill="#FFE694"/>'
      /* نجم بيت لحم المشع بأشعة ذهبية دوّارة ببطء فائق */
      + '<g transform="translate(88, 62)">'
      + '  <g class="rfq-svg-spin" opacity="0.28">'
      + '    <line x1="0" y1="-58" x2="0" y2="58" stroke="#F8D878" stroke-width="1.4"/>'
      + '    <line x1="-58" y1="0" x2="58" y2="0" stroke="#F8D878" stroke-width="1.4"/>'
      + '    <line x1="-40" y1="-40" x2="40" y2="40" stroke="#F8D878" stroke-width="1"/>'
      + '    <line x1="40" y1="-40" x2="-40" y2="40" stroke="#F8D878" stroke-width="1"/>'
      + '  </g>'
      + '  <path d="M0,-28 L5,-6 L26,0 L5,6 L0,28 L-5,6 L-26,0 L-5,-6 Z" fill="#FFEBA0" opacity="0.48"/>'
      + '  <circle r="4.5" fill="#FFF7D6" opacity="0.72"/>'
      + '</g>'
      /* أغصان صنوبر ذهبية رقيقة في الزوايا العلوية */
      + '<g stroke="#E5B94C" stroke-width="1.3" fill="none" opacity="0.28">'
      + '  <path d="M600,6 C572,18 552,32 536,52"/>'
      + '  <path d="M582,15 L574,30 M568,24 L560,40 M554,34 L548,50 M578,12 L592,22 M562,21 L578,32"/>'
      + '  <path d="M0,174 C28,158 50,142 66,122"/>'
      + '  <path d="M18,162 L24,146 M34,152 L40,136 M50,140 L54,125"/>'
      + '</g>'
      + '</svg>';
  }

  function heroSvgKiahk() {
    return '<svg viewBox="0 0 600 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
      + '<path d="M20,180 Q20,38 300,18 Q580,38 580,180" fill="none" stroke="rgba(245,206,108,0.22)" stroke-width="2"/>'
      + '<circle class="rfq-svg-twinkle" cx="85" cy="48" r="2.3" fill="#FFF0BA"/>'
      + '<circle class="rfq-svg-twinkle-b" cx="190" cy="28" r="1.8" fill="#FFF0BA"/>'
      + '<circle class="rfq-svg-twinkle" cx="420" cy="30" r="2.2" fill="#FFF0BA"/>'
      + '<circle class="rfq-svg-twinkle-b" cx="520" cy="54" r="2" fill="#FFF0BA"/>'
      + '<g transform="translate(64,132)" opacity="0.45">'
      + '  <rect x="-5" y="0" width="10" height="44" rx="2" fill="#E8D8B5"/>'
      + '  <path class="rfq-svg-flame" d="M0,-18 C5,-10 5,-2 0,0 C-5,-2 -5,-10 0,-18 Z" fill="#FFD36B"/>'
      + '  <circle cx="0" cy="-9" r="14" fill="rgba(255,211,107,0.22)"/>'
      + '</g>'
      + '<g transform="translate(100,142)" opacity="0.38">'
      + '  <rect x="-4" y="0" width="8" height="36" rx="2" fill="#E8D8B5"/>'
      + '  <path class="rfq-svg-flame" d="M0,-15 C4,-8 4,-2 0,0 C-4,-2 -4,-8 0,-15 Z" fill="#FFD36B"/>'
      + '  <circle cx="0" cy="-8" r="12" fill="rgba(255,211,107,0.18)"/>'
      + '</g>'
      + '</svg>';
  }

  function heroSvgEpiphany() {
    return '<svg viewBox="0 0 600 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
      + '<circle class="rfq-svg-ripple" cx="92" cy="70" r="40" fill="none" stroke="rgba(230,242,250,0.22)" stroke-width="1.6"/>'
      + '<circle class="rfq-svg-ripple" cx="92" cy="70" r="66" fill="none" stroke="rgba(240,213,140,0.16)" stroke-width="1.3"/>'
      /* حمامة النور الرقيقة */
      + '<g transform="translate(92,66)" opacity="0.38" fill="#EEF8FF">'
      + '  <path d="M-24,-6 C-12,-18 2,-16 8,-4 C18,-10 26,-6 22,2 C14,8 4,10 -6,6 C-16,12 -24,6 -24,-6 Z"/>'
      + '  <path d="M-6,4 L-26,14 L-12,18 Z" opacity="0.8"/>'
      + '</g>'
      + '<path d="M0,152 Q150,140 300,152 T600,150" fill="none" stroke="rgba(230,242,250,0.22)" stroke-width="2"/>'
      + '<path d="M0,164 Q150,152 300,164 T600,162" fill="none" stroke="rgba(240,213,140,0.16)" stroke-width="1.5"/>'
      + '</svg>';
  }

  function heroSvgLent() {
    return '<svg viewBox="0 0 600 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
      + '<g transform="translate(76,84)" opacity="0.24">'
      + '  <rect x="-38" y="-44" width="76" height="88" rx="12" fill="none" stroke="#DFBE6F" stroke-width="1.6"/>'
      + '  <rect x="-4" y="-28" width="8" height="56" rx="2" fill="#DFBE6F"/>'
      + '  <rect x="-22" y="-12" width="44" height="8" rx="2" fill="#DFBE6F"/>'
      + '</g>'
      + '<path d="M0,26 Q150,6 300,26 T600,26" fill="none" stroke="rgba(223,190,111,0.16)" stroke-width="1.4"/>'
      + '</svg>';
  }

  function heroSvgPalmSunday() {
    return '<svg viewBox="0 0 600 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
      + '<g stroke="#F2D272" fill="none" stroke-width="1.8" opacity="0.28">'
      + '  <path d="M18,176 Q42,92 118,24"/>'
      + '  <path d="M36,138 Q16,120 10,98 M44,122 Q24,104 22,82 M56,104 Q38,86 38,64 M70,86 Q56,68 58,46 M86,68 Q78,50 84,32"/>'
      + '  <path d="M582,176 Q558,92 482,24"/>'
      + '  <path d="M564,138 Q584,120 590,98 M556,122 Q576,104 578,82 M544,104 Q562,86 562,64 M530,86 Q544,68 542,46"/>'
      + '</g>'
      + '</svg>';
  }

  function heroSvgPascha() {
    return '<svg viewBox="0 0 600 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
      + '<defs>'
      + '  <radialGradient id="rfqPaschaGlow" cx="13%" cy="50%" r="36%">'
      + '    <stop offset="0%" stop-color="#C89B4B" stop-opacity="0.22"/>'
      + '    <stop offset="100%" stop-color="#C89B4B" stop-opacity="0"/>'
      + '  </radialGradient>'
      + '</defs>'
      + '<rect width="600" height="180" fill="url(#rfqPaschaGlow)"/>'
      + '<g transform="translate(76,88)" opacity="0.34" fill="#C89B4B">'
      + '  <rect x="-4" y="-36" width="8" height="72" rx="1"/>'
      + '  <rect x="-22" y="-16" width="44" height="8" rx="1"/>'
      + '</g>'
      + '</svg>';
  }

  function heroSvgResurrection() {
    return '<svg viewBox="0 0 600 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
      + '<defs>'
      + '  <radialGradient id="rfqResGlow" cx="14%" cy="48%" r="48%">'
      + '    <stop offset="0%" stop-color="#FFF4D4" stop-opacity="0.36"/>'
      + '    <stop offset="100%" stop-color="#F2CA52" stop-opacity="0"/>'
      + '  </radialGradient>'
      + '</defs>'
      + '<rect width="600" height="180" fill="url(#rfqResGlow)"/>'
      + '<g transform="translate(82,84)">'
      + '  <g class="rfq-svg-spin" opacity="0.24" stroke="#FFF4D4" stroke-width="2">'
      + '    <line x1="0" y1="-64" x2="0" y2="64"/>'
      + '    <line x1="-64" y1="0" x2="64" y2="0"/>'
      + '    <line x1="-46" y1="-46" x2="46" y2="46"/>'
      + '    <line x1="46" y1="-46" x2="-46" y2="46"/>'
      + '  </g>'
      + '  <rect x="-5" y="-30" width="10" height="60" rx="2" fill="#FFF4D4" opacity="0.48"/>'
      + '  <rect x="-22" y="-12" width="44" height="10" rx="2" fill="#FFF4D4" opacity="0.48"/>'
      + '</g>'
      + '</svg>';
  }

  function heroSvgVirginMary() {
    var stars = '';
    for (var i = 0; i < 12; i++) {
      var ang = Math.PI + (Math.PI * i) / 11;
      var cx = (84 + Math.cos(ang) * 48).toFixed(1);
      var cy = (84 + Math.sin(ang) * 48).toFixed(1);
      stars += '<circle class="' + (i % 2 === 0 ? 'rfq-svg-twinkle' : 'rfq-svg-twinkle-b') + '" cx="' + cx + '" cy="' + cy + '" r="2.7" fill="#EBF3FF" opacity="0.65"/>';
    }
    return '<svg viewBox="0 0 600 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
      + '<circle cx="84" cy="84" r="48" fill="none" stroke="rgba(233,207,132,0.18)" stroke-width="1"/>'
      + stars
      + '<circle cx="84" cy="84" r="18" fill="rgba(235,243,255,0.10)"/>'
      + '</svg>';
  }

  function heroSvgNayrouz() {
    return '<svg viewBox="0 0 600 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
      + '<g transform="translate(80,86)" opacity="0.30">'
      + '  <circle r="38" fill="none" stroke="#F4CE6A" stroke-width="2.2" stroke-dasharray="6 5"/>'
      + '  <rect x="-4" y="-24" width="8" height="48" rx="2" fill="#F4CE6A"/>'
      + '  <rect x="-18" y="-10" width="36" height="8" rx="2" fill="#F4CE6A"/>'
      + '</g>'
      + '</svg>';
  }

  function heroSvgAnnual() {
    return '<svg viewBox="0 0 600 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
      + '<g stroke="rgba(229,193,88,0.20)" fill="none" stroke-width="1.3">'
      + '  <polygon points="48,18 68,38 48,58 28,38"/>'
      + '  <polygon points="552,122 572,142 552,162 532,142"/>'
      + '  <rect x="10" y="10" width="580" height="160" rx="14" stroke-dasharray="4 8"/>'
      + '</g>'
      + '</svg>';
  }

  var THEMES = [
    {
      id: 'christmas',
      name: 'عيد الميلاد والكريسماس',
      icon: '🎄',
      period: '٢٠ ديسمبر – ١٠ يناير',
      badgeText: '🎄 ميلاد مجيد ٢٠٢٧ — كل عام وأنتم بخير',
      ctaText: '✨ صمّم كارت العيد',
      ctaHref: '#/ai-card',
      swatch: 'linear-gradient(135deg, #5E0B1A 0%, #0F3826 100%)',
      fxType: 'christmas',
      heroSvg: heroSvgChristmas
    },
    {
      id: 'kiahk',
      name: 'ليالي كيهك المريمية',
      icon: '🕯',
      period: '١٠ – ١٩ ديسمبر',
      badgeText: '🕯 ليالي كيهك المباركة — تسبحة ٧ و٤',
      swatch: 'linear-gradient(135deg, #0A1836 0%, #183160 100%)',
      fxType: 'kiahk',
      heroSvg: heroSvgKiahk
    },
    {
      id: 'epiphany',
      name: 'عيد الغطاس المجيد',
      icon: '🕊️',
      period: '١٨ – ٢٠ يناير',
      badgeText: '🕊️ عيد الغطاس المجيد — الظهور الإلهي',
      swatch: 'linear-gradient(135deg, #0B3558 0%, #136A8A 100%)',
      fxType: 'epiphany',
      heroSvg: heroSvgEpiphany
    },
    {
      id: 'lent',
      name: 'الصوم الكبير ونينوى',
      icon: '✝️',
      period: 'الصوم الكبير • نينوى • البرامون',
      badgeText: '✝️ زمن الصوم المقدس — التوبة والصلاة',
      swatch: 'linear-gradient(135deg, #2C0E45 0%, #4E1D73 100%)',
      fxType: 'lent',
      heroSvg: heroSvgLent
    },
    {
      id: 'palm-sunday',
      name: 'أحد الشعانين المبارك',
      icon: '🌿',
      period: 'الأحد السابق للقيامة',
      badgeText: '🌿 أوصنا في الأعالي — مبارك الآتي باسم الرب',
      swatch: 'linear-gradient(135deg, #0E3E29 0%, #22613F 100%)',
      fxType: 'palm-sunday',
      heroSvg: heroSvgPalmSunday
    },
    {
      id: 'pascha',
      name: 'أسبوع الآلام (البصخة)',
      icon: '🩸',
      period: 'الإثنين حتى سبت النور',
      badgeText: '🕯 أسبوع الآلام المقدس — لك القوة والمجد',
      swatch: 'linear-gradient(135deg, #12080C 0%, #2C0B15 100%)',
      fxType: 'none',
      heroSvg: heroSvgPascha
    },
    {
      id: 'resurrection',
      name: 'عيد القيامة والخماسين',
      icon: '☀️',
      period: 'القيامة حتى عيد العنصرة',
      badgeText: '☀️ إخرستوس آنستي — أليثوس آنستي',
      swatch: 'linear-gradient(135deg, #5E1224 0%, #A87414 100%)',
      fxType: 'resurrection',
      heroSvg: heroSvgResurrection
    },
    {
      id: 'virgin-mary',
      name: 'صوم وعيد العذراء',
      icon: '💙',
      period: '٧ – ٢٢ أغسطس',
      badgeText: '💙 نهضة السيدة العذراء مريم أم النور',
      swatch: 'linear-gradient(135deg, #133466 0%, #26589B 100%)',
      fxType: 'virgin-mary',
      heroSvg: heroSvgVirginMary
    },
    {
      id: 'nayrouz',
      name: 'عيد النيروز والصليب',
      icon: '🌺',
      period: 'سبتمبر (الشهداء والصليب)',
      badgeText: '🌺 عيد النيروز المجيد — بركة الشهداء',
      swatch: 'linear-gradient(135deg, #610918 0%, #911428 100%)',
      fxType: 'nayrouz',
      heroSvg: heroSvgNayrouz
    },
    {
      id: 'annual',
      name: 'الطقس السنوي المعتاد',
      icon: '⛪',
      period: 'باقي أيام السنة القبطية',
      badgeText: '✝ رفيقي — رفيقك القبطي اليومي',
      swatch: 'linear-gradient(135deg, #4A0F1F 0%, #6E1830 100%)',
      fxType: 'none',
      heroSvg: heroSvgAnnual
    }
  ];

  function findTheme(id) {
    for (var i = 0; i < THEMES.length; i++) {
      if (THEMES[i].id === id) return THEMES[i];
    }
    return THEMES[THEMES.length - 1];
  }

  function startOfDay(d) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }
  function addDays(d, n) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  }
  function isNextYearLeap(y) {
    var ny = y + 1;
    return (ny % 4 === 0 && (ny % 100 !== 0 || ny % 400 === 0));
  }
  function getOrthodoxEaster(year) {
    var a = year % 4;
    var b = year % 7;
    var c = year % 19;
    var d = (19 * c + 15) % 30;
    var e = (2 * a + 4 * b - d + 34) % 7;
    var month = Math.floor((d + e + 114) / 31);
    var day = ((d + e + 114) % 31) + 1;
    var offset = (month === 3) ? (day - 1) : (31 + day - 1);
    return new Date(year, 2, 1 + offset + 13);
  }

  function resolveAutoThemeId(dateObj) {
    var now = startOfDay(dateObj || new Date());
    var y = now.getFullYear();
    var m = now.getMonth() + 1; // 1..12
    var d = now.getDate();

    // 1) الكريسماس وعيد الميلاد: 20 ديسمبر – 10 يناير
    if ((m === 12 && d >= 20) || (m === 1 && d <= 10)) return 'christmas';
    // 2) ليالي كيهك: 10 – 19 ديسمبر
    if (m === 12 && d >= 10 && d <= 19) return 'kiahk';
    // 3) عيد الغطاس: 18 – 20 يناير
    if (m === 1 && d >= 18 && d <= 20) return 'epiphany';
    // 4) صوم وعيد السيدة العذراء: 7 – 22 أغسطس
    if (m === 8 && d >= 7 && d <= 22) return 'virgin-mary';
    // 5) عيد النيروز وعيد الصليب: سبتمبر (مع إزاحة السنة الكبيسة)
    var leapAutumn = isNextYearLeap(y) ? 1 : 0;
    if (m === 9 && d >= (11 + leapAutumn) && d <= (29 + leapAutumn)) return 'nayrouz';

    var easter = getOrthodoxEaster(y);
    var inRange = function (a, b) {
      var sa = startOfDay(a).getTime();
      var sb = startOfDay(b).getTime();
      var tn = now.getTime();
      return tn >= sa && tn <= sb;
    };

    // 6) أسبوع الآلام (البصخة)
    if (inRange(addDays(easter, -6), addDays(easter, -1))) return 'pascha';
    // 7) أحد الشعانين
    if (inRange(addDays(easter, -7), addDays(easter, -7))) return 'palm-sunday';
    // 8) الصوم الكبير أو صوم نينوى أو برامون الغطاس
    if (inRange(addDays(easter, -69), addDays(easter, -67))) return 'lent';
    if (inRange(addDays(easter, -55), addDays(easter, -8))) return 'lent';
    var prevLeapJan = (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)) ? 1 : 0;
    var paramounEpiph = addDays(new Date(y, 0, 19 + prevLeapJan), -1);
    if (inRange(paramounEpiph, paramounEpiph)) return 'lent';
    // 9) عيد القيامة والخماسين
    if (inRange(easter, addDays(easter, 49))) return 'resurrection';

    return 'annual';
  }

  function getPref() {
    try {
      var v = localStorage.getItem(PREF_KEY);
      if (v && (v === 'auto' || THEMES.some(function (t) { return t.id === v; }))) return v;
    } catch (e) {}
    return 'auto';
  }

  function setPref(val) {
    var clean = (val === 'auto' || THEMES.some(function (t) { return t.id === val; })) ? val : 'auto';
    try { localStorage.setItem(PREF_KEY, clean); } catch (e) {}
    sync();
  }

  function isFxEnabled() {
    try { return localStorage.getItem(FX_KEY) !== 'off'; } catch (e) { return true; }
  }

  function setFxEnabled(on) {
    try { localStorage.setItem(FX_KEY, on ? 'on' : 'off'); } catch (e) {}
    sync();
  }

  function getActiveThemeId() {
    var pref = getPref();
    return pref === 'auto' ? resolveAutoThemeId(new Date()) : pref;
  }

  function isReadingRoute() {
    var seg = (location.hash || '#/home').replace(/^#\/?/, '').split('/')[0].toLowerCase();
    return Boolean(READING_ROUTES[seg]);
  }

  function prefersReducedMotion() {
    try { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
  }

  function escHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  /* ---------- طبقة المؤثرات الموسمية GPU-only (#rfq-season-fx) ---------- */
  function buildFxParticles(container, fxType) {
    if (!container) return;
    if (container.getAttribute('data-fx-type') === fxType) return;
    container.setAttribute('data-fx-type', fxType);
    container.textContent = '';
    if (!fxType || fxType === 'none') return;

    var count = fxType === 'christmas' ? 19 : (fxType === 'lent' ? 7 : 14);
    var frag = document.createDocumentFragment();

    for (var i = 0; i < count; i++) {
      var p = document.createElement('span');
      var cls = 'rfq-fx-p ';
      var size = 4 + ((i * 7) % 6);
      var left = ((i * 37 + 9) % 96) + 1;
      var dur = 9 + ((i * 5) % 9);
      var delay = -((i * 1.7) % dur).toFixed(2);
      var drift = ((i % 2 === 0 ? 1 : -1) * (14 + ((i * 9) % 30))) + 'px';
      var op = 0.45 + ((i % 4) * 0.11);
      var topStyle = '';

      if (fxType === 'christmas') {
        if (i % 4 === 0) {
          cls += 'rfq-fx-gold';
          size = 4 + (i % 4);
          op = 0.7;
          dur = 12 + (i % 7);
        } else if (i % 2 === 0) {
          cls += 'rfq-fx-snow'; // طبقة قريبة
          size = 6 + (i % 5);
          op = 0.68;
          dur = 10 + (i % 6);
        } else {
          cls += 'rfq-fx-snow'; // طبقة خلفية ناعمة
          size = 3 + (i % 3);
          op = 0.42;
          dur = 15 + (i % 7);
        }
      } else if (fxType === 'kiahk') {
        cls += 'rfq-fx-star';
        size = 3 + (i % 5);
        dur = 3.2 + (i % 4) * 0.8;
        delay = -(i * 0.65).toFixed(2);
        topStyle = 'top:' + (((i * 23 + 7) % 86) + 4) + '%;';
        op = 0.78;
      } else if (fxType === 'epiphany') {
        cls += 'rfq-fx-drop';
        size = 4 + (i % 4);
        dur = 9 + (i % 6);
        op = 0.56;
      } else if (fxType === 'lent') {
        cls += 'rfq-fx-incense';
        size = 78 + (i % 3) * 28;
        dur = 18 + (i % 4) * 3;
        op = 0.14;
      } else if (fxType === 'palm-sunday') {
        cls += 'rfq-fx-gold';
        size = 4 + (i % 4);
        dur = 13 + (i % 6);
        op = 0.5;
      } else if (fxType === 'resurrection') {
        cls += 'rfq-fx-spark';
        size = 4 + (i % 4);
        dur = 9 + (i % 6);
        op = 0.72;
      } else if (fxType === 'virgin-mary') {
        cls += 'rfq-fx-blue-star';
        size = 3 + (i % 5);
        dur = 3.6 + (i % 4) * 0.7;
        delay = -(i * 0.55).toFixed(2);
        topStyle = 'top:' + (((i * 29 + 11) % 86) + 4) + '%;';
        op = 0.74;
      } else if (fxType === 'nayrouz') {
        cls += 'rfq-fx-ruby';
        size = 4 + (i % 4);
        dur = 10 + (i % 6);
        op = 0.64;
      }

      p.className = cls;
      p.style.cssText = 'left:' + left + '%;width:' + size + 'px;height:' + size + 'px;'
        + topStyle
        + '--fx-dur:' + dur + 's;--fx-delay:' + delay + 's;--fx-drift:' + drift + ';--fx-op:' + op.toFixed(2) + ';';
      frag.appendChild(p);
    }

    container.appendChild(frag);
  }

  function ensureFxLayer() {
    var el = document.getElementById('rfq-season-fx');
    if (!el && document.body) {
      el = document.createElement('div');
      el.id = 'rfq-season-fx';
      el.setAttribute('aria-hidden', 'true');
      document.body.appendChild(el);
    }
    return el;
  }

  /* ---------- مسرح SVG والشارة داخل كارت الهيرو ---------- */
  function syncHeroStage(theme) {
    var hero = document.querySelector('#view .mc-hero');
    if (!hero) return;

    var stage = hero.querySelector('#rfq-hero-stage');
    if (!stage) {
      stage = document.createElement('div');
      stage.id = 'rfq-hero-stage';
      stage.setAttribute('aria-hidden', 'true');
      hero.insertBefore(stage, hero.firstChild);
    }
    if (stage.getAttribute('data-rfq-season') !== theme.id) {
      stage.setAttribute('data-rfq-season', theme.id);
      stage.innerHTML = theme.heroSvg ? theme.heroSvg() : '';
    }

    var ribbon = hero.querySelector('#rfq-season-ribbon');
    if (!ribbon) {
      ribbon = document.createElement('div');
      ribbon.id = 'rfq-season-ribbon';
      hero.appendChild(ribbon);
    }
    if (ribbon.getAttribute('data-rfq-season') !== theme.id) {
      ribbon.setAttribute('data-rfq-season', theme.id);
      ribbon.innerHTML = '<span class="rfq-season-pill">' + escHtml(theme.badgeText) + '</span>'
        + (theme.ctaHref ? ('<a class="rfq-season-cta" id="rfq-christmas-card-cta" href="' + escHtml(theme.ctaHref) + '">' + escHtml(theme.ctaText) + '</a>') : '');
    }
  }

  function syncCountdownThemeBtn(theme) {
    var btn = document.querySelector('#cs-countdown-card .cs-theme-toggle');
    if (!btn) return;
    var pref = getPref();
    btn.textContent = (pref === 'auto')
      ? ('🎨 ' + theme.icon + ' ألوان الموسم (تلقائي)')
      : ('🎨 ' + theme.icon + ' ' + theme.name);
  }

  function sync() {
    var activeId = getActiveThemeId();
    var theme = findTheme(activeId);
    document.documentElement.setAttribute('data-liturgical-theme', theme.id);

    var churchOn = Boolean(document.body && document.body.classList.contains('rfq-church-mode'));
    var readingOn = isReadingRoute();
    var fxPaused = !isFxEnabled() || prefersReducedMotion() || churchOn || readingOn;
    if (document.body) {
      document.body.classList.toggle('rfq-fx-paused', fxPaused);
      document.body.classList.toggle('rfq-reading-mode', readingOn);
    }

    var fxLayer = ensureFxLayer();
    buildFxParticles(fxLayer, theme.fxType || 'none');
    syncHeroStage(theme);
    syncCountdownThemeBtn(theme);
  }

  /* ---------- معرض معاينة الـ ١٠ مواسم ---------- */
  function renderGalleryHtml() {
    var pref = getPref();
    var activeId = getActiveThemeId();
    var autoId = resolveAutoThemeId(new Date());
    var fxOn = isFxEnabled();

    return '<div class="rfq-st-gallery">'
      + '  <div class="rfq-st-controls">'
      + '    <button type="button" class="rfq-st-auto-btn' + (pref === 'auto' ? ' on' : '') + '" data-st-pick="auto">✨ تلقائي حسب العيد اليوم (' + escHtml(findTheme(autoId).icon) + ' ' + escHtml(findTheme(autoId).name) + ')</button>'
      + '    <label class="rfq-st-fx-label"><input type="checkbox" data-st-fx="1" ' + (fxOn ? 'checked' : '') + '> المؤثرات الحركية</label>'
      + '  </div>'
      + '  <div class="rfq-st-grid">'
      + THEMES.map(function (t) {
          var isSelected = (pref === t.id) || (pref === 'auto' && activeId === t.id);
          return '<button type="button" class="rfq-st-card' + (isSelected ? ' on' : '') + '" data-st-pick="' + escHtml(t.id) + '">'
            + '  <span class="rfq-st-swatch" style="background:' + t.swatch + '">'
            + '    <span>' + t.icon + '</span>'
            + (isSelected ? '<span class="rfq-st-active-dot">✓ مفعّل</span>' : '')
            + '  </span>'
            + '  <span class="rfq-st-meta">'
            + '    <b>' + escHtml(t.name) + '</b>'
            + '    <small>' + escHtml(t.period) + '</small>'
            + '  </span>'
            + '</button>';
        }).join('')
      + '  </div>'
      + '</div>';
  }

  function bindGallery(container, onChange) {
    if (!container) return;
    container.querySelectorAll('[data-st-pick]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-st-pick');
        setPref(id);
        var active = findTheme(getActiveThemeId());
        if (typeof window.toast === 'function') {
          window.toast(id === 'auto'
            ? ('✨ تم تفعيل الوضع التلقائي: ' + active.icon + ' ' + active.name)
            : (active.icon + ' تم تفعيل مظهر: ' + active.name));
        }
        container.innerHTML = renderGalleryHtml();
        bindGallery(container, onChange);
        if (typeof onChange === 'function') onChange(id);
      });
    });
    var fxChk = container.querySelector('[data-st-fx]');
    if (fxChk) {
      fxChk.addEventListener('change', function () {
        setFxEnabled(Boolean(fxChk.checked));
        if (typeof window.toast === 'function') {
          window.toast(fxChk.checked ? '✨ تم تشغيل المؤثرات الموسمية' : 'تم إيقاف المؤثرات الحركية');
        }
      });
    }
  }

  function openGalleryModal() {
    var old = document.getElementById('rfq-season-modal-bg');
    if (old) old.remove();

    var bg = document.createElement('div');
    bg.id = 'rfq-season-modal-bg';
    bg.setAttribute('role', 'dialog');
    bg.setAttribute('aria-modal', 'true');
    bg.innerHTML = '<div id="rfq-season-modal">'
      + '  <div class="rfq-sm-hdr">'
      + '    <h2>🎨 معرض ثيمات الأعياد والمواسم القبطية</h2>'
      + '    <button type="button" class="rfq-sm-close" id="rfq-sm-x">✕ إغلاق</button>'
      + '  </div>'
      + '  <div class="rfq-sm-body" id="rfq-sm-body">' + renderGalleryHtml() + '</div>'
      + '</div>';
    document.body.appendChild(bg);
    document.body.classList.add('rfq-modal-open');

    var closeModal = function () {
      bg.remove();
      if (!document.querySelector('.v10-backdrop, #cs-modal-wrap.cs-open, #rfq-voice-backdrop, #card-modal-bg, #rfq-season-modal-bg')) {
        document.body.classList.remove('rfq-modal-open');
      }
    };

    bg.querySelector('#rfq-sm-x').addEventListener('click', closeModal);
    bg.addEventListener('click', function (e) { if (e.target === bg) closeModal(); });
    bindGallery(bg.querySelector('#rfq-sm-body'));
  }

  window.RafiqiSeasonalThemes = {
    THEMES: THEMES,
    resolveAutoThemeId: resolveAutoThemeId,
    getActiveThemeId: getActiveThemeId,
    getPref: getPref,
    setPref: setPref,
    isFxEnabled: isFxEnabled,
    setFxEnabled: setFxEnabled,
    sync: sync,
    renderGalleryHtml: renderGalleryHtml,
    bindGallery: bindGallery,
    openGalleryModal: openGalleryModal
  };

  function boot() {
    sync();
    window.addEventListener('hashchange', function () {
      setTimeout(sync, 40);
      setTimeout(sync, 200);
    });
    // مزامنة هادئة بعد حقن البطاقات في الرئيسية بدون مراقب ثقيل
    setTimeout(sync, 180);
    setTimeout(sync, 650);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
