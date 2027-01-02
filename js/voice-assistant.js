/* ============================================================================
   js/voice-assistant.js — «🎙 المساعد الصوتي الذكي» لتطبيق رفيقي
   تقوله عايز إيه بالعامية أو الفصحى (أو تكتب) ويفتحهولك أو ينفّذهولك فوراً!
   يعمل أوفلاين ١٠٠٪ للأوامر والكتب والصلوات والأسفار والإعدادات + ربط بالمساعد الذكي AI
   ============================================================================ */
(function () {
  'use strict';

  var VOICE_TTS_KEY = 'rafiqi_voice_tts_on_v1';
  var VOICE_RECENT_KEY = 'rafiqi_voice_recent_cmds_v1';
  var VOICE_ENGINE_KEY = 'rafiqi_voice_engine_pref_v1';
  var VOICE_CMD_URL = 'https://khawaled-ai.afraymnashaat842.workers.dev/voice-cmd';
  var HIDDEN_FAB_ROUTES = { assistant: 1, 'ai-card': 1, beads: 1, notes: 1, card: 1 };

  function isIosOrSafariOrPwa() {
    var ua = navigator.userAgent || '';
    var isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var isSafari = /^((?!chrome|android).)*safari/i.test(ua);
    var isStandalone = Boolean((window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone);
    return isIos || isSafari || isStandalone;
  }

  function hasMediaRecorder() {
    return Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && typeof MediaRecorder !== 'undefined');
  }

  function pickVoiceMime() {
    if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') return '';
    var iosPrefs = ['audio/mp4', 'audio/aac', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'];
    var stdPrefs = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
    var list = isIosOrSafariOrPwa() ? iosPrefs : stdPrefs;
    for (var i = 0; i < list.length; i++) {
      try { if (MediaRecorder.isTypeSupported(list[i])) return list[i]; } catch (e) {}
    }
    return '';
  }

  function blobToBase64(blob) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onloadend = function () {
        var res = String(r.result || '');
        var idx = res.indexOf(',');
        resolve(idx !== -1 ? res.slice(idx + 1) : res);
      };
      r.onerror = function () { reject(new Error('read_failed')); };
      r.readAsDataURL(blob);
    });
  }

  function getPreferredEngine() {
    var srAvail = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
    var mrAvail = hasMediaRecorder();
    try {
      var saved = localStorage.getItem(VOICE_ENGINE_KEY);
      if (saved === 'smart' && mrAvail) return 'smart';
      if (saved === 'instant' && srAvail) return 'instant';
    } catch (e) {}
    if (isIosOrSafariOrPwa() && mrAvail) return 'smart';
    if (!srAvail && mrAvail) return 'smart';
    return srAvail ? 'instant' : 'smart';
  }

  function setPreferredEngine(mode) {
    try { localStorage.setItem(VOICE_ENGINE_KEY, mode === 'smart' ? 'smart' : 'instant'); } catch (e) {}
  }

  function loadRecentVoiceCmds() {
    try {
      var raw = localStorage.getItem(VOICE_RECENT_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.filter(function (x) { return typeof x === 'string' && x.trim(); }).slice(0, 3) : [];
    } catch (e) { return []; }
  }

  function saveRecentVoiceCmd(cmdText) {
    var clean = String(cmdText || '').trim();
    if (!clean) return;
    var list = loadRecentVoiceCmds().filter(function (x) { return x !== clean; });
    list.unshift(clean);
    try { localStorage.setItem(VOICE_RECENT_KEY, JSON.stringify(list.slice(0, 3))); } catch (e) {}
  }

  function syncVoiceFabRouteVisibility() {
    if (!document.body) return;
    var seg = (location.hash || '#/home').replace(/^#\/?/, '').split('/')[0].toLowerCase();
    document.body.classList.toggle('rfq-fab-route-hidden', Boolean(HIDDEN_FAB_ROUTES[seg]));
  }

  function escH(s) {
    return String(s || '').replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function normArVoice(s) {
    return String(s || '')
      .replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); })
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/[^\u0621-\u064Aa-zA-Z0-9\s]/g, ' ')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  function isTtsOn() {
    try { return localStorage.getItem(VOICE_TTS_KEY) !== 'off'; } catch (e) { return true; }
  }
  function setTtsOn(val) {
    try { localStorage.setItem(VOICE_TTS_KEY, val ? 'on' : 'off'); } catch (e) {}
  }

  function speakShort(text) {
    if (!isTtsOn() || !('speechSynthesis' in window) || !text) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(String(text));
      u.lang = 'ar-EG';
      u.rate = 1.02;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  function showToastMsg(msg) {
    if (typeof window.toast === 'function') {
      try { window.toast(msg); return; } catch (e) {}
    }
    var t = document.getElementById('toast');
    if (t) {
      t.textContent = msg;
      t.classList.add('show');
      clearTimeout(t._vTimer);
      t._vTimer = setTimeout(function () { t.classList.remove('show'); }, 3200);
    }
  }

  /* ---------- محلّل الأرقام العربية المنطوقة والمكتوبة (١ إلى ١٥٠) ---------- */
  var AR_NUM_ONES = {
    'واحد': 1, 'احد': 1, 'الاول': 1, 'اول': 1, 'الاولي': 1, 'اولي': 1,
    'اتنين': 2, 'اثنين': 2, 'اثنان': 2, 'تاني': 2, 'التاني': 2, 'ثاني': 2, 'الثاني': 2, 'التانيه': 2, 'الثانيه': 2,
    'تلاته': 3, 'ثلاثه': 3, 'تلات': 3, 'ثلاث': 3, 'تالت': 3, 'التالت': 3, 'ثالث': 3, 'الثالث': 3,
    'اربعه': 4, 'اربع': 4, 'رابع': 4, 'الرابع': 4,
    'خمسه': 5, 'خمس': 5, 'خامس': 5, 'الخامس': 5,
    'سته': 6, 'ست': 6, 'سادس': 6, 'السادس': 6,
    'سبعه': 7, 'سبع': 7, 'سابع': 7, 'السابع': 7,
    'تمانيه': 8, 'ثمانيه': 8, 'تمن': 8, 'ثمان': 8, 'تامن': 8, 'التامن': 8, 'ثامن': 8, 'الثامن': 8,
    'تسعه': 9, 'تسع': 9, 'تاسع': 9, 'التاسع': 9,
    'عشره': 10, 'عشر': 10, 'عاشر': 10, 'العاشر': 10,
    'حداشر': 11, 'احدي عشر': 11, 'احد عشر': 11, 'الحادي عشر': 11,
    'اتناشر': 12, 'اثناشر': 12, 'اثني عشر': 12, 'اثنا عشر': 12, 'الثاني عشر': 12,
    'تلتاشر': 13, 'ثلاثه عشر': 13, 'ثلاث عشر': 13, 'تلاتاشر': 13,
    'اربعتاشر': 14, 'اربعه عشر': 14,
    'خمستاشر': 15, 'خمسه عشر': 15,
    'ستاشر': 16, 'سته عشر': 16,
    'سبعتاشر': 17, 'سبعه عشر': 17,
    'تمنتاشر': 18, 'ثمانيه عشر': 18, 'تمانتاشر': 18,
    'تسعتاشر': 19, 'تسعه عشر': 19,
  };
  var AR_NUM_TENS = {
    'عشرين': 20, 'عشرون': 20,
    'تلاتين': 30, 'ثلاثين': 30, 'ثلاثون': 30,
    'اربعين': 40, 'اربعون': 40,
    'خمسين': 50, 'خمسون': 50,
    'ستين': 60, 'ستون': 60,
    'سبعين': 70, 'سبعون': 70,
    'تمانين': 80, 'ثمانين': 80, 'ثمانون': 80,
    'تسعين': 90, 'تسعون': 90,
  };

  function extractChapterNumber(normText) {
    // 1) أرقام مباشرة
    var mDig = normText.match(/\b(\d{1,3})\b/);
    if (mDig) {
      var n = parseInt(mDig[1], 10);
      if (n >= 1 && n <= 150) return n;
    }
    // 2) أرقام منطوقة بالعربي (مثال: ميه واحد وعشرين، واحد وتسعين، تلاتة وعشرين، تلتاشر)
    var s = ' ' + normText + ' ';
    var total = 0;
    var found = false;

    if (/\s(ميه|مايه|مائه|الميه|المائه)\s/.test(s)) {
      total += 100;
      found = true;
      s = s.replace(/\s(ميه|مايه|مائه|الميه|المائه)\s/, ' ');
    }

    // مركبات ١١-١٩ (كلمتين)
    var twoWordTeens = [
      ['احد عشر', 11], ['احدي عشر', 11], ['الحادي عشر', 11],
      ['اثنا عشر', 12], ['اثني عشر', 12], ['الثاني عشر', 12],
      ['ثلاثه عشر', 13], ['تلاته عشر', 13], ['الثالث عشر', 13],
      ['اربعه عشر', 14], ['الرابع عشر', 14],
      ['خمسه عشر', 15], ['الخامس عشر', 15],
      ['سته عشر', 16], ['السادس عشر', 16],
      ['سبعه عشر', 17], ['السابع عشر', 17],
      ['ثمانيه عشر', 18], ['تمانيه عشر', 18], ['الثامن عشر', 18],
      ['تسعه عشر', 19], ['التاسع عشر', 19],
    ];
    for (var ti = 0; ti < twoWordTeens.length; ti++) {
      if (s.indexOf(' ' + twoWordTeens[ti][0] + ' ') !== -1) {
        total += twoWordTeens[ti][1];
        found = true;
        return total;
      }
    }

    var words = s.trim().split(' ');
    var onesVal = 0;
    var tensVal = 0;
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      var wNoWaw = (w.length > 2 && w.charAt(0) === 'و') ? w.slice(1) : w;
      if (AR_NUM_TENS[wNoWaw]) {
        tensVal = AR_NUM_TENS[wNoWaw];
        found = true;
      } else if (AR_NUM_ONES[wNoWaw]) {
        if (!onesVal) onesVal = AR_NUM_ONES[wNoWaw];
        found = true;
      }
    }
    if (found) {
      var res = total + tensVal + onesVal;
      if (res >= 1 && res <= 150) return res;
    }
    return 0;
  }

  /* ---------- قاموس الـ ٦٦ سفراً مع أسمائهم الشائعة ---------- */
  var BIBLE_ALIAS_MAP = [
    // أسفار لها أجزاء أول/ثاني/ثالث (تُفحص قبل الأسماء المفردة)
    { idx: 8,  name: 'صموئيل الأول', max: 31, keys: ['صموئيل الاول', 'صمويل الاول', 'صموئيل 1', 'صمويل 1'] },
    { idx: 9,  name: 'صموئيل الثاني', max: 24, keys: ['صموئيل الثاني', 'صموئيل التاني', 'صمويل التاني', 'صموئيل 2'] },
    { idx: 10, name: 'الملوك الأول', max: 22, keys: ['ملوك الاول', 'الملوك الاول', 'ملوك اول', 'ملوك 1'] },
    { idx: 11, name: 'الملوك الثاني', max: 25, keys: ['ملوك الثاني', 'الملوك الثاني', 'ملوك التاني', 'ملوك 2'] },
    { idx: 12, name: 'أخبار الأيام الأول', max: 29, keys: ['اخبار الايام الاول', 'اخبار الاول', 'اخبار 1'] },
    { idx: 13, name: 'أخبار الأيام الثاني', max: 36, keys: ['اخبار الايام الثاني', 'اخبار الايام التاني', 'اخبار التاني', 'اخبار 2'] },
    { idx: 45, name: 'كورنثوس الأولى', max: 16, keys: ['كورنثوس الاولي', 'كورونثوس الاولي', 'كورنثوس 1', 'كورنثوس اول'] },
    { idx: 46, name: 'كورنثوس الثانية', max: 13, keys: ['كورنثوس الثانيه', 'كورنثوس التانيه', 'كورنثوس 2', 'كورنثوس تاني'] },
    { idx: 51, name: 'تسالونيكي الأولى', max: 5, keys: ['تسالونيكي الاولي', 'تسالونيكي 1'] },
    { idx: 52, name: 'تسالونيكي الثانية', max: 3, keys: ['تسالونيكي الثانيه', 'تسالونيكي التانيه', 'تسالونيكي 2'] },
    { idx: 53, name: 'تيموثاوس الأولى', max: 6, keys: ['تيموثاوس الاولي', 'تيموثاوس 1'] },
    { idx: 54, name: 'تيموثاوس الثانية', max: 4, keys: ['تيموثاوس الثانيه', 'تيموثاوس التانيه', 'تيموثاوس 2'] },
    { idx: 59, name: 'بطرس الأولى', max: 5, keys: ['بطرس الاولي', 'بطرس 1'] },
    { idx: 60, name: 'بطرس الثانية', max: 3, keys: ['بطرس الثانيه', 'بطرس التانيه', 'بطرس 2'] },
    { idx: 61, name: 'يوحنا الأولى', max: 5, keys: ['رساله يوحنا الاولي', 'يوحنا الاولي', 'يوحنا 1 رساله'] },
    { idx: 62, name: 'يوحنا الثانية', max: 1, keys: ['رساله يوحنا الثانيه', 'يوحنا الثانيه', 'يوحنا التانيه'] },
    { idx: 63, name: 'يوحنا الثالثة', max: 1, keys: ['رساله يوحنا الثالثه', 'يوحنا الثالثه', 'يوحنا التالته'] },
    // الأسفار المفردة
    { idx: 0,  name: 'التكوين', max: 50, keys: ['التكوين', 'تكوين'] },
    { idx: 1,  name: 'الخروج', max: 40, keys: ['الخروج', 'خروج'] },
    { idx: 2,  name: 'اللاويين', max: 27, keys: ['اللاويين', 'لاويين'] },
    { idx: 3,  name: 'العدد', max: 36, keys: ['سفر العدد', 'العدد'] },
    { idx: 4,  name: 'التثنية', max: 34, keys: ['التثنيه', 'تثنيه'] },
    { idx: 5,  name: 'يشوع', max: 24, keys: ['يشوع'] },
    { idx: 6,  name: 'القضاة', max: 21, keys: ['القضاه', 'قضاه'] },
    { idx: 7,  name: 'راعوث', max: 4, keys: ['راعوث'] },
    { idx: 14, name: 'عزرا', max: 10, keys: ['عزرا'] },
    { idx: 15, name: 'نحميا', max: 13, keys: ['نحميا'] },
    { idx: 16, name: 'أستير', max: 10, keys: ['استير'] },
    { idx: 17, name: 'أيوب', max: 42, keys: ['ايوب'] },
    { idx: 18, name: 'المزامير', max: 150, keys: ['المزامير', 'مزامير', 'مزمور', 'المزمور'] },
    { idx: 19, name: 'الأمثال', max: 31, keys: ['الامثال', 'امثال'] },
    { idx: 20, name: 'الجامعة', max: 12, keys: ['سفر الجامعه', 'الجامعه'] },
    { idx: 21, name: 'نشيد الأنشاد', max: 8, keys: ['نشيد الانشاد', 'نشيد الاناشيد'] },
    { idx: 22, name: 'إشعياء', max: 66, keys: ['اشعياء', 'اشعيا'] },
    { idx: 23, name: 'إرميا', max: 52, keys: ['ارميا', 'ارمياء'] },
    { idx: 24, name: 'مراثي إرميا', max: 5, keys: ['مراثي'] },
    { idx: 25, name: 'حزقيال', max: 48, keys: ['حزقيال'] },
    { idx: 26, name: 'دانيال', max: 12, keys: ['دانيال'] },
    { idx: 27, name: 'هوشع', max: 14, keys: ['هوشع'] },
    { idx: 28, name: 'يوئيل', max: 3, keys: ['يوئيل', 'يويل'] },
    { idx: 29, name: 'عاموس', max: 9, keys: ['عاموس'] },
    { idx: 30, name: 'عوبديا', max: 1, keys: ['عوبديا'] },
    { idx: 31, name: 'يونان', max: 4, keys: ['سفر يونان', 'يونان'] },
    { idx: 32, name: 'ميخا', max: 7, keys: ['ميخا'] },
    { idx: 33, name: 'ناحوم', max: 3, keys: ['ناحوم'] },
    { idx: 34, name: 'حبقوق', max: 3, keys: ['حبقوق'] },
    { idx: 35, name: 'صفنيا', max: 3, keys: ['صفنيا'] },
    { idx: 36, name: 'حجي', max: 2, keys: ['حجي'] },
    { idx: 37, name: 'زكريا', max: 14, keys: ['زكريا'] },
    { idx: 38, name: 'ملاخي', max: 4, keys: ['ملاخي'] },
    { idx: 39, name: 'متى', max: 28, keys: ['انجيل متي', 'متي'] },
    { idx: 40, name: 'مرقس', max: 16, keys: ['انجيل مرقس', 'مرقس'] },
    { idx: 41, name: 'لوقا', max: 24, keys: ['انجيل لوقا', 'لوقا'] },
    { idx: 65, name: 'رؤيا يوحنا', max: 22, keys: ['رؤيا يوحنا', 'سفر الرؤيا', 'الرؤيا', 'رويا يوحنا', 'سفر الرويا', 'الرويا'] },
    { idx: 42, name: 'يوحنا', max: 21, keys: ['انجيل يوحنا', 'يوحنا'] },
    { idx: 43, name: 'أعمال الرسل', max: 28, keys: ['اعمال الرسل', 'سفر الاعمال', 'الابركسيس'] },
    { idx: 44, name: 'رومية', max: 16, keys: ['روميه'] },
    { idx: 47, name: 'غلاطية', max: 6, keys: ['غلاطيه'] },
    { idx: 48, name: 'أفسس', max: 6, keys: ['افسس'] },
    { idx: 49, name: 'فيلبي', max: 4, keys: ['فيلبي'] },
    { idx: 50, name: 'كولوسي', max: 4, keys: ['كولوسي'] },
    { idx: 55, name: 'تيطس', max: 3, keys: ['تيطس'] },
    { idx: 56, name: 'فليمون', max: 1, keys: ['فليمون'] },
    { idx: 57, name: 'العبرانيين', max: 13, keys: ['العبرانيين', 'عبرانيين'] },
    { idx: 58, name: 'يعقوب', max: 5, keys: ['رساله يعقوب', 'يعقوب'] },
    { idx: 64, name: 'يهوذا', max: 1, keys: ['رساله يهوذا', 'يهوذا'] },
  ];

  function findAgpeyaHourId(pattern) {
    if (typeof AGPEYA_HOURS !== 'undefined' && Array.isArray(AGPEYA_HOURS)) {
      for (var i = 0; i < AGPEYA_HOURS.length; i++) {
        if (pattern.test(normArVoice(AGPEYA_HOURS[i].name + ' ' + AGPEYA_HOURS[i].id))) {
          return AGPEYA_HOURS[i];
        }
      }
    }
    return null;
  }

  function handoffToAiAssistant(questionText) {
    location.hash = '#/assistant';
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      var inp = document.getElementById('ai-input');
      var form = document.getElementById('ai-form');
      if (inp && form) {
        clearInterval(timer);
        inp.value = questionText;
        form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      } else if (tries > 25) {
        clearInterval(timer);
      }
    }, 100);
  }

  function searchLocalHymnsForVoice(q) {
    var nq = normArVoice(q)
      .replace(/^(افتح|هات|عايز|شغل|وريني|ابحث عن|دور علي|فين|لحن|ترنيمه|مديح|اللحن|الترنيمه)\s+/g, '')
      .trim();
    if (nq.length < 2) return [];
    var toks = nq.split(' ').filter(function (w) { return w.length >= 2; });
    if (!toks.length) return [];
    var hits = [];

    if (Array.isArray(window.OSAMA_HYMNS_INDEX)) {
      window.OSAMA_HYMNS_INDEX.forEach(function (meta) {
        (meta.titles || []).forEach(function (title, ti) {
          var nt = normArVoice(title);
          var score = nt.indexOf(nq) !== -1 ? 40 : 0;
          toks.forEach(function (tk) { if (nt.indexOf(tk) !== -1) score += 12; });
          if (score >= 12) {
            hits.push({
              score: score,
              title: title,
              sub: (meta.icon ? meta.icon + ' ' : '') + (meta.short || meta.title || 'موسوعة الهزّات'),
              href: '#/hazzat/' + meta.id + '/' + ti,
            });
          }
        });
      });
    }
    if (typeof getAllHymns === 'function') {
      try {
        getAllHymns().forEach(function (h) {
          var nt = normArVoice(h.title || '');
          var nb = normArVoice((h.text || '').slice(0, 200));
          var score = nt.indexOf(nq) !== -1 ? 35 : (nb.indexOf(nq) !== -1 ? 22 : 0);
          toks.forEach(function (tk) {
            if (nt.indexOf(tk) !== -1) score += 10;
            else if (nb.indexOf(tk) !== -1) score += 4;
          });
          if (score >= 12) {
            hits.push({
              score: score,
              title: h.title || '',
              sub: h.cat || 'مكتبة الألحان والترانيم',
              href: h.group === 'taraneem' ? '#/hymns/taraneem' : h.group === 'madaeh' ? '#/hymns/madaeh' : '#/hymns/alhan',
            });
          }
        });
      } catch (e) {}
    }
    hits.sort(function (a, b) { return b.score - a.score; });
    return hits.slice(0, 5);
  }

  function searchLocalMoodVerses(q) {
    var moods = window.BIBLE_MOODS || [];
    var nq = normArVoice(q);
    for (var i = 0; i < moods.length; i++) {
      var m = moods[i];
      for (var k = 0; k < (m.keys || []).length; k++) {
        var nk = normArVoice(m.keys[k]);
        if (nk && nq.indexOf(nk) !== -1) return m;
      }
    }
    return null;
  }

  /* ---------- محرك فهم وتنفيذ الأوامر الصوتية ---------- */
  function resolveVoiceCommand(rawText) {
    var orig = String(rawText || '').trim();
    var q = normArVoice(orig);
    if (!q) return null;

    // 1) أوامر تكبير وتصغير الخط والمظهر والصوت (مهمة جداً لكبار السن!)
    if (/(كبر|تكبير|وسع|زود).*(خط|كلام|كتابه)|الخط صغير|مش شايف/.test(q)) {
      return {
        label: '🔍 تكبير حجم الخط',
        say: 'حاضر، كبّرتلك الخط',
        exec: function () {
          if (typeof settings !== 'undefined' && typeof saveSettings === 'function') {
            settings.fs = Math.min(34, (Number(settings.fs) || 18) + 4);
            saveSettings();
            showToastMsg('🔍 تم تكبير الخط إلى ' + settings.fs);
          }
        },
      };
    }
    if (/(صغر|تصغير|قلل).*(خط|كلام|كتابه)/.test(q)) {
      return {
        label: '🔍 تصغير حجم الخط',
        say: 'حاضر، صغّرتلك الخط',
        exec: function () {
          if (typeof settings !== 'undefined' && typeof saveSettings === 'function') {
            settings.fs = Math.max(14, (Number(settings.fs) || 18) - 4);
            saveSettings();
            showToastMsg('🔍 تم تصغير الخط إلى ' + settings.fs);
          }
        },
      };
    }
    if (/(ليلي|داكن|اسود|مظلم|غماق|الليل)/.test(q) && !/نصف الليل|نص الليل/.test(q)) {
      return {
        label: '🌙 تفعيل الوضع الداكن (الليلي)',
        say: 'حاضر، فعّلت الوضع الليلي',
        exec: function () {
          if (typeof settings !== 'undefined' && typeof saveSettings === 'function') {
            settings.theme = 'dark';
            saveSettings();
            if (typeof route === 'function') route();
          }
        },
      };
    }
    if (/(فاتح|ابيض|نهاري|النهار)/.test(q) && /(وضع|لون|مظهر|خلف)/.test(q)) {
      return {
        label: '☀️ تفعيل الوضع الفاتح',
        say: 'حاضر، فعّلت الوضع الفاتح',
        exec: function () {
          if (typeof settings !== 'undefined' && typeof saveSettings === 'function') {
            settings.theme = 'light';
            saveSettings();
            if (typeof route === 'function') route();
          }
        },
      };
    }
    if (/(ورقي|مريح للعين|بيج)/.test(q)) {
      return {
        label: '📜 تفعيل الوضع الورقي المريح',
        say: 'حاضر، فعّلت الوضع الورقي المريح للعين',
        exec: function () {
          if (typeof settings !== 'undefined' && typeof saveSettings === 'function') {
            settings.theme = 'sepia';
            saveSettings();
            if (typeof route === 'function') route();
          }
        },
      };
    }
    if (/(وقف الصوت|اسكت|اوقف القراءه|كفايه قراءه)/.test(q)) {
      return {
        label: '⏹ إيقاف القراءة الصوتية',
        say: '',
        exec: function () {
          try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) {}
          showToastMsg('⏹ تم إيقاف الصوت');
        },
      };
    }
    if (/(اقرا الصفحه|اقرا بصوت|اسمعني الصفحه|شغل الصوت)/.test(q)) {
      return {
        label: '🔊 قراءة الصفحة الحالية بالصوت',
        say: '',
        exec: function () {
          var sp = document.querySelector('[data-action="speak"]');
          if (sp) sp.click();
          else if (typeof window.openRafiqiRoadMode === 'function') window.openRafiqiRoadMode();
          else showToastMsg('افتح صلاة أو قراءة أولاً للاستماع إليها');
        },
      };
    }

    // 2) ساعات الأجبية
    var agpChecks = [
      { re: /باكر|الصبح/, pat: /باكر|prime/, name: 'صلاة باكر' },
      { re: /الساعه التالته|الساعه الثالثه|التالته|الثالثه/, pat: /ثالث|terce|third/, name: 'صلاة الساعة الثالثة' },
      { re: /الساعه السادسه|السادسه/, pat: /سادس|sext|sixth/, name: 'صلاة الساعة السادسة' },
      { re: /الساعه التاسعه|التاسعه/, pat: /تاسع|none|ninth/, name: 'صلاة الساعة التاسعة' },
      { re: /الغروب|غروب/, pat: /غروب|vesper/, name: 'صلاة الغروب' },
      { re: /صلاه النوم|النوم|قبل النوم/, pat: /نوم|compline/, name: 'صلاة النوم' },
      { re: /الستار|ستار/, pat: /ستار|veil/, name: 'صلاة الستار' },
      { re: /نصف الليل|نص الليل/, pat: /نصف الليل|midnight/, name: 'صلاة نصف الليل' },
    ];
    for (var ai = 0; ai < agpChecks.length; ai++) {
      if (agpChecks[ai].re.test(q) && !/رفع بخور|عشيه|خلوه/.test(q)) {
        var foundH = findAgpeyaHourId(agpChecks[ai].pat);
        var hHref = foundH ? ('#/agpeya/' + foundH.id) : '#/agpeya';
        var hLbl = foundH ? foundH.name : agpChecks[ai].name;
        return {
          label: '🕯 ' + hLbl,
          say: 'حاضر، بفتحلك ' + hLbl,
          exec: function () { location.hash = hHref; },
        };
      }
    }
    if (/صلاه دلوقتي|صلاه الان|صلاه الساعه/.test(q)) {
      var curH = (typeof currentHour === 'function') ? currentHour() : null;
      return {
        label: '🕯 ' + (curH ? curH.name : 'الأجبية المقدسة'),
        say: 'حاضر، بفتحلك ' + (curH ? curH.name : 'الأجبية'),
        exec: function () { location.hash = curH ? ('#/agpeya/' + curH.id) : '#/agpeya'; },
      };
    }
    if (/اجبيه|الاجبيه/.test(q)) {
      return { label: '🕯 الأجبية المقدسة', say: 'حاضر، بفتحلك الأجبية المقدسة', exec: function () { location.hash = '#/agpeya'; } };
    }

    // 3) القداسات والطقوس والبصخة
    if (/الغريغوري|غريغوري/.test(q)) return { label: '⛪ القداس الغريغوري', say: 'حاضر، بفتحلك القداس الغريغوري', exec: function () { location.hash = '#/liturgy/gregory'; } };
    if (/الكيرلسي|كيرلسي/.test(q)) return { label: '⛪ القداس الكيرلسي', say: 'حاضر، بفتحلك القداس الكيرلسي', exec: function () { location.hash = '#/liturgy/cyril'; } };
    if (/الباسيلي|باسيلي/.test(q)) return { label: '⛪ القداس الباسيلي', say: 'حاضر، بفتحلك القداس الباسيلي', exec: function () { location.hash = '#/liturgy/basil'; } };
    if (/رفع بخور|عشيه/.test(q)) return { label: '🌅 رفع بخور عشية وباكر', say: 'حاضر، بفتحلك رفع البخور', exec: function () { location.hash = '#/liturgy/bokhour'; } };
    if (/القسمه|قسمه|صلوات القسمه/.test(q)) return { label: '📜 صلوات القسمة', say: 'حاضر، بفتحلك صلوات القسمة', exec: function () { location.hash = '#/liturgy/fractions'; } };
    if (/اللقان|لقان|القنديل|قنديل|السجده|سجده|طقوس خاصه/.test(q)) return { label: '🪔 الطقوس الخاصة (اللقان والقنديل والسجدة)', say: 'حاضر، بفتحلك الطقوس الخاصة', exec: function () { location.hash = '#/liturgy/rituals'; } };
    if (/البصخه|بصخه|اسبوع الالام|الجمعه العظيمه/.test(q)) return { label: '✝️ أسبوع الآلام (البصخة المقدسة)', say: 'حاضر، بفتحلك أسبوع الآلام', exec: function () { location.hash = '#/pascha'; } };
    if (/قداس|القداس|خولاجي|الخولاجي/.test(q)) return { label: '⛪ قداس اليوم جاهز', say: 'حاضر، بفتحلك قداس اليوم جاهز', exec: function () { location.hash = '#/liturgy/today'; } };

    // 4) الكتب والهزات والتسبحة والألحان
    if (/هزات|الهزات|موسوعه الالحان|الحان السنه/.test(q)) return { label: '🎼 موسوعة الألحان بالهزّات المصوّرة', say: 'حاضر، بفتحلك موسوعة الألحان بالهزّات', exec: function () { location.hash = '#/hazzat'; } };
    if (/كيهك|تسبحه كيهك/.test(q)) return { label: '🌟 التسبحة الكيهكية', say: 'حاضر، بفتحلك تسبحة كيهك', exec: function () { location.hash = '#/tasbeha/kiahk'; } };
    if (/تسبحه|التسبحه|ابصلموديه|الابصلموديه|هوس/.test(q)) return { label: '🌟 التسبحة المقدسة (الإبصلمودية)', say: 'حاضر، بفتحلك التسبحة المقدسة', exec: function () { location.hash = '#/tasbeha/annual'; } };
    if (/مدايح|المدايح|مدائح|المدائح|تماجيد/.test(q)) return { label: '📜 المدائح والتماجيد', say: 'حاضر، بفتحلك المدائح', exec: function () { location.hash = '#/hymns/madaeh'; } };
    if (/شازام|اعرف الترنيمه|اسم الترنيمه|اسمع الترنيمه/.test(q)) {
      return {
        label: '🎙 شازام قبطي (التعرّف على الترنيمة)',
        say: 'حاضر، بفتحلك شازام قبطي',
        exec: function () { if (typeof window.openRafiqiShazam === 'function') window.openRafiqiShazam(); },
      };
    }

    // كروت التهنئة بالذكاء الاصطناعي (قبل الأعياد وكروت الآيات حتى لا تتداخل مع «عيد الميلاد» أو «صمم كارت»)
    if (!/(كارت ايه|كروت الايات)/.test(q) && /(كارت عيد الميلاد|كارت تهن|كروت تهن|كارت معايد|كروت معايد|كارت بالذكاء|مصمم كروت التهن|صمم كارت)/.test(q)) {
      return {
        label: '✨ مصمّم كروت التهنئة بالذكاء الاصطناعي',
        say: 'حاضر، بفتحلك مصمّم كروت التهنئة بالذكاء الاصطناعي',
        exec: function () {
          if (typeof window.openAiCardStudio === 'function') window.openAiCardStudio();
          else location.hash = '#/ai-card';
        },
      };
    }

    // 5) القراءات والتقويم والسنكسار
    if (/قطمارس|القطمارس|قراءات اليوم|انجيل اليوم/.test(q)) return { label: '📑 قطمارس وقراءات اليوم', say: 'حاضر، بفتحلك قطمارس اليوم', exec: function () { location.hash = '#/katamaros'; } };
    if (/سنكسار|السنكسار|قديس اليوم/.test(q)) return { label: '🕊 السنكسار اليومي', say: 'حاضر، بفتحلك سنكسار اليوم', exec: function () { location.hash = '#/synaxarium'; } };
    if (/التقويم|تقويم|محول|حول تاريخ|النهارده كام قبطي|التاريخ القبطي/.test(q)) return { label: '🗓 التقويم القبطي ومحوّل التاريخ', say: 'حاضر، بفتحلك التقويم القبطي', exec: function () { location.hash = '#/calendar'; } };
    if (/الاصوام|اصوام|الصيام|الصوم امتي|صيامات/.test(q)) {
      var yrF = new Date().getFullYear();
      return { label: '🌿 جدول الأصوام الكنسية', say: 'حاضر، بفتحلك جدول الأصوام', exec: function () { location.hash = '#/feasts/' + yrF + '/fasts'; } };
    }
    if (/الاعياد|اعياد|امتي العيد|عيد القيامه|عيد الميلاد|مناسبات/.test(q)) {
      return { label: '🎉 جدول الأعياد والأصوام', say: 'حاضر، بفتحلك الأعياد والأصوام', exec: function () { location.hash = '#/feasts'; } };
    }

    // 6) الميزات الذكية والأدوات
    if (/(وضع الكنيسه|مود الكنيسه|امنع قفل الشاشه|منع قفل الشاشه)/.test(q)) {
      var cmOn = window.RafiqiChurchMode && typeof window.RafiqiChurchMode.isActive === 'function' && window.RafiqiChurchMode.isActive();
      return {
        label: cmOn ? '⛪ إيقاف وضع الكنيسة' : '⛪ تفعيل وضع الكنيسة (منع قفل الشاشة)',
        say: cmOn ? 'حاضر، أوقفت وضع الكنيسة' : 'حاضر، فعّلت وضع الكنيسة',
        exec: function () {
          if (window.RafiqiChurchMode && typeof window.RafiqiChurchMode.toggle === 'function') {
            window.RafiqiChurchMode.toggle();
          } else {
            showToastMsg('وضع الكنيسة غير متاح حالياً');
          }
        },
      };
    }
    if (/خلوتي|خلوه/.test(q)) return { label: '🕯 خلوتي الآن', say: 'حاضر، بفتحلك خلوتي الآن', exec: function () { if (typeof window.openRafiqiDevotion === 'function') window.openRafiqiDevotion(); } };
    if (/وضع الطريق|الطريق الصوتي|اسمع في العربيه|في الطريق/.test(q)) return { label: '🎧 وضع الطريق الصوتي', say: 'حاضر، بفتحلك وضع الطريق الصوتي', exec: function () { if (typeof window.openRafiqiRoadMode === 'function') window.openRafiqiRoadMode(); } };
    if (/الغذاء اليومي|خطه الكتاب|ختم الكتاب|ختم الانجيل|الكتاب في سنه|خطه القراءه/.test(q)) return { label: '📖 خطة الغذاء اليومي (ختم الكتاب المقدس)', say: 'حاضر، بفتحلك خطة الغذاء اليومي', exec: function () { if (typeof window.openRafiqiBiblePlan === 'function') window.openRafiqiBiblePlan(); } };
    if (/مظلله|التظليل|اياتي المظلله|ايات محفوظه/.test(q)) return { label: '🎨 آياتي المظلّلة', say: 'حاضر، بفتحلك آياتك المظلّلة', exec: function () { if (typeof window.openRafiqiHighlights === 'function') window.openRafiqiHighlights(); } };
    if (/اسمي بالقبطي|اسمك بالقبطي|خلفيه بالقبطي/.test(q)) return { label: 'Ⲁ اسمك بالقبطي', say: 'حاضر، بفتحلك اسمك بالقبطي', exec: function () { if (typeof window.csOpenCopticName === 'function') window.csOpenCopticName(); } };
    if (/العائله المقدسه|مسار العائله|رحله العائله/.test(q)) return { label: '🗺️ رحلة العائلة المقدسة في مصر', say: 'حاضر، بفتحلك رحلة العائلة المقدسة', exec: function () { if (typeof window.csOpenHolyFamily === 'function') window.csOpenHolyFamily(); } };
    if (/النبوات|خريطه النبوات/.test(q)) return { label: '✨ خريطة النبوات المضيئة', say: 'حاضر، بفتحلك خريطة النبوات', exec: function () { if (typeof window.csOpenProphecies === 'function') window.csOpenProphecies(); } };
    if (/المسبحه|مسبحه|كيرياليصون|كيرياليسون|يا رب ارحم|صلاه يسوع|ميطانيات/.test(q)) return { label: '📿 المسبحة وعدّاد كيرياليصون', say: 'حاضر، بفتحلك المسبحة الروحية', exec: function () { location.hash = '#/beads'; } };
    if (/الاعتراف|اعتراف|فحص الضمير|قائمه الصلاه|مرضي وراقدين/.test(q)) return { label: '🔒 ركن الاعتراف وقائمة الصلاة', say: 'حاضر، بفتحلك ركن الاعتراف', exec: function () { location.hash = '#/confession'; } };
    if (/متابعه الصلاه|استريك|سجل الصلاه|سجل الاجبيه/.test(q)) return { label: '🔥 متابعة واستريك الأجبية', say: 'حاضر، بفتحلك متابعة الصلاة', exec: function () { location.hash = '#/tracker'; } };
    if (/مفكره|طلبات صلاه|ملاحظاتي/.test(q)) return { label: '📝 مفكرة الصلاة والطلبات', say: 'حاضر، بفتحلك مفكرة الصلاة', exec: function () { location.hash = '#/notes'; } };
    if (/مسابقه|المسابقه|اسئله دينيه/.test(q)) return { label: '🎯 المسابقة الكنسية التفاعلية', say: 'حاضر، بفتحلك المسابقة الكنسية', exec: function () { location.hash = '#/quiz'; } };
    if (/كارت ايه|كروت الايات/.test(q)) return { label: '🖼️ مصمّم كروت الآيات', say: 'حاضر، بفتحلك مصمّم الكروت', exec: function () { location.hash = '#/card'; } };
    if (/ميلادي القبطي|يوم ميلادي|قديس ميلادي/.test(q)) return { label: '🕊️ قدّيسو يوم ميلادك القبطي', say: 'حاضر، بفتحلك قدّيسي يوم ميلادك', exec: function () { location.hash = '#/birthday'; } };
    if (/بستان الرهبان|اقوال الاباء|اباء/.test(q)) return { label: '💬 بستان الرهبان وأقوال الآباء', say: 'حاضر، بفتحلك بستان الرهبان', exec: function () { location.hash = '#/patristic'; } };
    if (/العقيده|عقيده|الاسرار السبعه|قانون الايمان|مجامع/.test(q)) return { label: '✝️ العقيدة الأرثوذكسية والأسرار السبعة', say: 'حاضر، بفتحلك العقيدة الأرثوذكسية', exec: function () { location.hash = '#/doctrine'; } };
    if (/اللغه القبطيه|تعلم القبطي|حروف قبطيه/.test(q)) return { label: 'Ⲁ تعلّم اللغة القبطية', say: 'حاضر، بفتحلك تعلّم اللغة القبطية', exec: function () { location.hash = '#/coptic'; } };
    if (/سير القديسين|القديسين|الشهداء/.test(q)) return { label: '👼 سير القديسين والشهداء', say: 'حاضر، بفتحلك سير القديسين', exec: function () { location.hash = '#/saints'; } };
    if (/اعدادات|الاعدادات/.test(q)) return { label: '⚙️ الإعدادات', say: 'حاضر، بفتحلك الإعدادات', exec: function () { location.hash = '#/settings'; } };
    if (/صلوات وادعيه|ادعيه|صلاه يوميه/.test(q)) return { label: '🙏 صلوات وأدعية متنوعة', say: 'حاضر، بفتحلك الصلوات والأدعية', exec: function () { location.hash = '#/prayers'; } };
    if (/ايات بالموضوع|مواضيع ايات/.test(q)) return { label: '📚 آيات بالموضوع', say: 'حاضر، بفتحلك الآيات بالموضوع', exec: function () { location.hash = '#/topics'; } };
    if (/الرئيسيه|الصفحه الرئيسيه|البدايه|ارجع للاول|ارجع للرئيسيه/.test(q)) return { label: '🏠 الصفحة الرئيسية', say: 'حاضر، رجعتك للرئيسية', exec: function () { location.hash = '#/home'; } };
    if (/القانونيه التانيه|القانونيه الثانيه|طوبيا|يهوديت|الحكمه|سيراخ|باروخ|المكابيين/.test(q)) {
      return { label: '📜 الأسفار القانونية الثانية', say: 'حاضر، بفتحلك الأسفار القانونية الثانية', exec: function () { location.hash = '#/bible/dc'; } };
    }

    // الألقاب الشعبية للمزامير
    if (/(الساكن في ستر العلي|في ستر العلي|ستر العلي)/.test(q)) {
      return { label: '📖 مزمور ٩١ (الساكن في ستر العلي)', say: 'حاضر، بفتحلك مزمور واحد وتسعين', exec: function () { location.hash = '#/bible/18/91'; } };
    }
    if (/(الرب راعي|الرب راعيا|الرب راعيي)/.test(q)) {
      return { label: '📖 مزمور ٢٣ (الرب راعيّ)', say: 'حاضر، بفتحلك مزمور ثلاثة وعشرين', exec: function () { location.hash = '#/bible/18/23'; } };
    }
    if (/(ارحمني يا الله|ارحمني يالله|مزمور التوبه)/.test(q)) {
      return { label: '📖 مزمور ٥١ (ارحمني يا الله)', say: 'حاضر، بفتحلك مزمور واحد وخمسين', exec: function () { location.hash = '#/bible/18/51'; } };
    }
    if (/(ارفع عيني الي الجبال|ارفع عيني للجبال|عيني الي الجبال|عيني للجبال)/.test(q)) {
      return { label: '📖 مزمور ١٢١ (أرفع عينيّ إلى الجبال)', say: 'حاضر، بفتحلك مزمور مية واحد وعشرين', exec: function () { location.hash = '#/bible/18/121'; } };
    }

    // 7) أسفار وإصحاحات الكتاب المقدس الـ ٦٦ (مع الأرقام المنطوقة والمكتوبة!)
    for (var bi = 0; bi < BIBLE_ALIAS_MAP.length; bi++) {
      var bk = BIBLE_ALIAS_MAP[bi];
      for (var ki = 0; ki < bk.keys.length; ki++) {
        var key = bk.keys[ki];
        if ((' ' + q + ' ').indexOf(' ' + key + ' ') !== -1 || q.indexOf(key) !== -1) {
          var rest = q.replace(key, ' ');
          var ch = extractChapterNumber(rest);
          if (!ch) ch = 1;
          if (ch > bk.max) ch = bk.max;
          var targetHash = '#/bible/' + bk.idx + '/' + ch;
          var niceLbl = bk.idx === 18 ? ('مزمور ' + ch) : ('سفر ' + bk.name + ' — إصحاح ' + ch);
          return {
            label: '📖 ' + niceLbl,
            say: 'حاضر، بفتحلك ' + niceLbl,
            exec: function () { location.hash = targetHash; },
          };
        }
      }
    }

    if (/الكتاب المقدس|الانجيل|انجيل/.test(q) && !/ايه|ايات|سوال|ليه|لماذا|ما معني|تفسير/.test(q)) {
      return { label: '📖 الكتاب المقدس', say: 'حاضر، بفتحلك الكتاب المقدس', exec: function () { location.hash = '#/bible'; } };
    }

    // 8) بحث عن لحن أو ترنيمة بالاسم
    if (/لحن|ترنيمه|ترانيم|مديح|الحان/.test(q)) {
      var hHits = searchLocalHymnsForVoice(orig);
      if (hHits.length) {
        return {
          label: '🎶 نتائج من الألحان والترانيم',
          say: 'لقيتلك ' + hHits[0].title,
          results: hHits,
        };
      }
      if (/ترانيم|ترنيمه/.test(q)) return { label: '🎶 مكتبة الترانيم', say: 'حاضر، بفتحلك مكتبة الترانيم', exec: function () { location.hash = '#/hymns/taraneem'; } };
      return { label: '⛪ مكتبة الألحان', say: 'حاضر، بفتحلك مكتبة الألحان', exec: function () { location.hash = '#/hymns/alhan'; } };
    }

    // 9) آيات حسب الحالة أو الموضوع (أوفلاين) + تحويل للمساعد الذكي AI
    var moodHit = searchLocalMoodVerses(orig);
    if (moodHit) {
      return {
        label: '📖 آيات عن: ' + moodHit.topic,
        say: 'لقيتلك آيات عن ' + moodHit.topic,
        mood: moodHit,
        aiQuestion: orig,
      };
    }

    // 10) لو سؤال مفتوح أو طلب مش مباشر: نحوّله بضغطة أو تلقائياً للمساعد الروحي الذكي
    return {
      label: '🤖 إرسال الطلب للمساعد الروحي الذكي',
      say: 'حاضر، بسأللك المساعد الروحي الذكي',
      aiQuestion: orig,
      autoAi: true,
    };
  }

  /* ---------- واجهة المساعد الصوتي (كبيرة وواضحة جداً لكبار السن) ---------- */
  var VOICE_QUICK_EXAMPLES = [
    { txt: 'افتح قداس اليوم', ic: '⛪' },
    { txt: 'افتح صلاة باكر', ic: '🕯' },
    { txt: 'اقرأ مزمور ٩١', ic: '📖' },
    { txt: 'قطمارس اليوم', ic: '📑' },
    { txt: 'موسوعة الهزّات', ic: '🎼' },
    { txt: 'سنكسار اليوم', ic: '🕊' },
    { txt: 'كبّر الخط', ic: '🔍' },
    { txt: 'الوضع الليلي', ic: '🌙' },
  ];

  function injectVoiceStyles() {
    if (document.getElementById('rfq-voice-styles')) return;
    var st = document.createElement('style');
    st.id = 'rfq-voice-styles';
    st.textContent = [
      '#rfq-voice-fab{position:fixed;left:14px;bottom:calc(74px + env(safe-area-inset-bottom,0px));z-index:9700;display:inline-flex;align-items:center;gap:7px;padding:11px 16px;border-radius:999px;border:2px solid #f0cf6b;background:linear-gradient(135deg,#5a1126,#8a1d3d);color:#fff8e7;font-family:inherit;font-size:14.5px;font-weight:900;cursor:pointer;box-shadow:0 10px 26px rgba(58,11,24,.45);transition:transform .15s ease,box-shadow .15s ease}',
      '#rfq-voice-fab:hover{transform:translateY(-2px)}',
      '#rfq-voice-fab:active{transform:scale(.95)}',
      '@media(min-width:901px){#rfq-voice-fab{bottom:20px;left:20px}}',
      '@media(max-width:900px){#rfq-voice-fab{width:46px;height:46px;padding:0;justify-content:center;border-radius:50%;left:12px;bottom:calc(74px + env(safe-area-inset-bottom,0px));font-size:20px}#rfq-voice-fab .rfq-vf-lbl{display:none}}',
      '#rfq-voice-backdrop{position:fixed;inset:0;z-index:11200;background:rgba(12,4,8,.76);backdrop-filter:blur(5px);display:flex;align-items:center;justify-content:center;padding:14px;direction:rtl;font-family:inherit}',
      '#rfq-voice-modal{width:min(96vw,580px);max-height:90vh;background:var(--card,#fffdf8);color:var(--ink,#221512);border:2px solid #d4af37;border-radius:22px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 22px 54px rgba(0,0,0,.5)}',
      '[data-theme="dark"] #rfq-voice-modal{background:#1b1218;color:#f7eee5}',
      '.rfq-vm-hdr{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px;background:linear-gradient(135deg,#4a0f1f,#751934);color:#fff8e7;border-bottom:2px solid #e5c158}',
      '.rfq-vm-hdr h2{margin:0;font-size:18px;font-weight:900;color:#ffe8a3}',
      '.rfq-vm-hdr p{margin:2px 0 0;font-size:12.5px;opacity:.92}',
      '.rfq-vm-close{border:1px solid rgba(255,229,153,.55);background:rgba(255,255,255,.15);color:#fff8e7;border-radius:999px;padding:6px 13px;font-family:inherit;font-size:13.5px;font-weight:800;cursor:pointer}',
      '.rfq-vm-body{padding:16px;overflow-y:auto;-webkit-overflow-scrolling:touch;flex:1}',
      '.rfq-vm-mic-wrap{text-align:center;margin-bottom:14px}',
      '.rfq-vm-mic{width:96px;height:96px;border-radius:50%;border:3px solid #e5c158;background:linear-gradient(135deg,#5a1126,#8c1f3f);color:#fff8e7;font-size:40px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 10px 28px rgba(90,17,38,.4);transition:transform .15s ease}',
      '.rfq-vm-mic:active{transform:scale(.94)}',
      '.rfq-vm-mic.listening{background:linear-gradient(135deg,#c0223b,#e03b54);animation:rfqVoicePulse 1.15s infinite}',
      '@keyframes rfqVoicePulse{0%{box-shadow:0 0 0 0 rgba(224,59,84,.65)}70%{box-shadow:0 0 0 22px rgba(224,59,84,0)}100%{box-shadow:0 0 0 0 rgba(224,59,84,0)}}',
      '.rfq-vm-status{margin-top:8px;font-size:15.5px;font-weight:900;line-height:1.4}',
      '.rfq-vm-form{display:flex;gap:8px;margin-bottom:12px}',
      '.rfq-vm-input{flex:1;padding:12px 14px;border-radius:14px;border:2px solid #d4af37;background:var(--bg,#fff);color:inherit;font-family:inherit;font-size:15.5px;font-weight:700}',
      '.rfq-vm-go{padding:11px 18px;border-radius:14px;border:0;background:linear-gradient(135deg,#e5c158,#c99a1e);color:#260710;font-family:inherit;font-size:15px;font-weight:900;cursor:pointer;white-space:nowrap}',
      '.rfq-vm-chips{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:8px}',
      '@media(min-width:520px){.rfq-vm-chips{grid-template-columns:repeat(4,minmax(0,1fr))}}',
      '.rfq-vm-chip{padding:10px 8px;border-radius:13px;border:1.5px solid rgba(197,155,39,.5);background:rgba(197,155,39,.1);color:inherit;font-family:inherit;font-size:13px;font-weight:800;cursor:pointer;text-align:center;line-height:1.35}',
      '.rfq-vm-chip:hover{background:rgba(197,155,39,.22)}',
      '.rfq-vm-res{margin-top:12px;padding:12px 14px;border-radius:14px;background:rgba(197,155,39,.13);border:1.5px solid #d4af37}',
      '.rfq-vm-engine{display:inline-flex;gap:4px;background:rgba(197,155,39,.14);border:1px solid rgba(197,155,39,.45);border-radius:999px;padding:3px;margin:0 auto 12px}',
      '.rfq-vm-eng-btn{appearance:none;border:0;background:transparent;color:inherit;border-radius:999px;padding:5px 12px;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer;white-space:nowrap}',
      '.rfq-vm-eng-btn.on{background:linear-gradient(135deg,#4a0f1f,#751934);color:#ffe8a3}',
      '.rfq-vm-wave{display:flex;align-items:center;justify-content:center;gap:5px;height:30px;margin:8px auto 4px}',
      '.rfq-vm-wave i{display:block;width:6px;height:8px;border-radius:999px;background:linear-gradient(180deg,#f2d38a,#c9314b);transition:height .09s ease}',
      '.rfq-vm-stop-btn{appearance:none;border:0;border-radius:999px;background:linear-gradient(135deg,#c0223b,#e03b54);color:#fff;font-family:inherit;font-size:14.5px;font-weight:900;padding:8px 20px;margin-top:6px;cursor:pointer;box-shadow:0 6px 16px rgba(192,34,59,.35)}',
      '.rfq-vm-ftr{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:10px 16px;border-top:1px solid rgba(197,155,39,.3)}',
    ].join('\n');
    document.head.appendChild(st);
  }

  function openRafiqiVoiceAssistant(autoListen, presetText) {
    injectVoiceStyles();
    var old = document.getElementById('rfq-voice-backdrop');
    if (old) old.remove();

    var SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition || null;
    var mrSupported = hasMediaRecorder();
    var engineMode = getPreferredEngine();
    var rec = null;
    var mediaStream = null;
    var mediaRec = null;
    var audioCtx = null;
    var waveRaf = null;
    var recCountdownTimer = null;
    var recAutoStopTimer = null;
    var recSecondsLeft = 6;
    var recChunks = [];
    var analyzingSmart = false;
    var listening = false;
    var spokenText = presetText ? String(presetText) : '';
    var finalCaptured = '';
    var safetyTimer = null;
    var stopFallbackTimer = null;
    var watchdogTimer = null;
    var didRun = false;
    var feedbackHtml = '';

    function clearVoiceTimers() {
      if (safetyTimer) { clearTimeout(safetyTimer); safetyTimer = null; }
      if (stopFallbackTimer) { clearTimeout(stopFallbackTimer); stopFallbackTimer = null; }
      if (watchdogTimer) { clearTimeout(watchdogTimer); watchdogTimer = null; }
      if (recCountdownTimer) { clearInterval(recCountdownTimer); recCountdownTimer = null; }
      if (recAutoStopTimer) { clearTimeout(recAutoStopTimer); recAutoStopTimer = null; }
    }

    function stopWaveAndStream() {
      if (waveRaf) { cancelAnimationFrame(waveRaf); waveRaf = null; }
      if (audioCtx) {
        try { audioCtx.close(); } catch (e) {}
        audioCtx = null;
      }
      if (mediaStream) {
        try { mediaStream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
        mediaStream = null;
      }
    }

    function abortListening() {
      clearVoiceTimers();
      listening = false;
      analyzingSmart = false;
      if (rec) {
        var r = rec;
        rec = null;
        try { r.onresult = null; r.onend = null; r.onerror = null; r.abort(); } catch (e) {}
      }
      if (mediaRec) {
        var mr = mediaRec;
        mediaRec = null;
        try { mr.onstop = null; mr.ondataavailable = null; if (mr.state !== 'inactive') mr.stop(); } catch (e) {}
      }
      stopWaveAndStream();
    }

    function finishSmartRecording() {
      if (recCountdownTimer) { clearInterval(recCountdownTimer); recCountdownTimer = null; }
      if (recAutoStopTimer) { clearTimeout(recAutoStopTimer); recAutoStopTimer = null; }
      if (mediaRec && mediaRec.state !== 'inactive') {
        try { mediaRec.stop(); } catch (e) {}
      } else {
        stopWaveAndStream();
        listening = false;
        render();
      }
    }

    function finishListening() {
      if (mediaRec) {
        finishSmartRecording();
        return;
      }
      if (safetyTimer) { clearTimeout(safetyTimer); safetyTimer = null; }
      if (watchdogTimer) { clearTimeout(watchdogTimer); watchdogTimer = null; }
      var activeRec = rec;
      if (!activeRec) {
        listening = false;
        render();
        return;
      }
      try { activeRec.stop(); } catch (e) {}
      if (stopFallbackTimer) clearTimeout(stopFallbackTimer);
      stopFallbackTimer = setTimeout(function () {
        stopFallbackTimer = null;
        if (didRun) return;
        listening = false;
        var textToRun = (finalCaptured || spokenText || '').trim();
        if (textToRun) {
          didRun = true;
          executeCommandText(textToRun);
        } else {
          render();
        }
      }, 650);
    }

    function startWaveMeter(stream) {
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
        var src = audioCtx.createMediaStreamSource(stream);
        var analyser = audioCtx.createAnalyser();
        analyser.fftSize = 64;
        src.connect(analyser);
        var data = new Uint8Array(analyser.frequencyBinCount);
        var bars = null;
        function tick() {
          if (!listening || !mediaRec) return;
          if (!bars) bars = modal.querySelectorAll('.rfq-vm-wave i');
          analyser.getByteFrequencyData(data);
          for (var i = 0; i < bars.length; i++) {
            var val = data[(i * 2) % data.length] || 0;
            var h = Math.max(7, Math.min(28, Math.round(7 + (val / 255) * 21)));
            bars[i].style.height = h + 'px';
          }
          waveRaf = requestAnimationFrame(tick);
        }
        waveRaf = requestAnimationFrame(tick);
      } catch (e) {}
    }

    async function sendSmartAudioToWorker(blob, actualMime) {
      analyzingSmart = true;
      listening = false;
      feedbackHtml = '';
      render();
      try {
        var b64 = await blobToBase64(blob);
        var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        var tmr = ctrl ? setTimeout(function () { ctrl.abort(); }, 22000) : null;
        var res = await fetch(VOICE_CMD_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ audioBase64: b64, mimeType: actualMime }),
          signal: ctrl ? ctrl.signal : undefined
        });
        if (tmr) clearTimeout(tmr);
        var raw = await res.text();
        var data = null;
        try { data = JSON.parse(raw); } catch (e) {}
        analyzingSmart = false;
        if (!bg.isConnected) return;

        if (!res.ok || !data || !data.ok) {
          var errMsg = (data && data.error) ? String(data.error) : ('HTTP ' + res.status);
          feedbackHtml = '<div class="rfq-vm-res">⚠️ تعذّر تحليل الصوت عبر الذكاء الاصطناعي (' + escH(errMsg) + '). يمكنك الكتابة بالأسفل أو تجربة المحرك الفوري.</div>';
          render();
          return;
        }
        if (data.audible === false || !String(data.transcript || '').trim()) {
          feedbackHtml = '<div class="rfq-vm-res">🔇 لم أسمع كلاماً واضحاً — قرّب المايك واضغط للتجربة مرة أخرى.</div>';
          render();
          return;
        }
        var txt = String(data.transcript).trim();
        spokenText = txt;
        executeCommandText(txt);
      } catch (e) {
        analyzingSmart = false;
        if (!bg.isConnected) return;
        feedbackHtml = '<div class="rfq-vm-res">🌐 تعذّر إرسال التسجيل الصوتي للسيرفر — تأكد من الإنترنت أو استخدم الكتابة/الأزرار الجاهزة.</div>';
        render();
      }
    }

    async function startSmartRecording(switchNote) {
      if (!mrSupported) {
        feedbackHtml = '<div class="rfq-vm-res">⚠️ التسجيل الذكي غير مدعوم على هذا المتصفح — اكتب طلبك بالأسفل أو اختر من الأزرار الجاهزة.</div>';
        render();
        return;
      }
      try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) {}
      abortListening();
      engineMode = 'smart';
      spokenText = '';
      finalCaptured = '';
      didRun = false;
      recChunks = [];
      recSecondsLeft = 6;
      feedbackHtml = switchNote ? ('<div class="rfq-vm-res" style="font-size:13px">' + escH(switchNote) + '</div>') : '';

      try {
        var stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
        });
        if (!bg.isConnected) {
          stream.getTracks().forEach(function (t) { t.stop(); });
          return;
        }
        mediaStream = stream;
        var mime = pickVoiceMime();
        var mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
        var actualMime = (mr.mimeType || mime || 'audio/webm').split(';')[0];
        mediaRec = mr;

        mr.ondataavailable = function (ev) {
          if (ev.data && ev.data.size > 0) recChunks.push(ev.data);
        };
        mr.onstop = function () {
          clearVoiceTimers();
          stopWaveAndStream();
          mediaRec = null;
          if (!bg.isConnected) return;
          if (!recChunks.length) {
            listening = false;
            feedbackHtml = '<div class="rfq-vm-res">🔇 لم يتم التقاط صوت — اضغط للتجربة مرة أخرى.</div>';
            render();
            return;
          }
          var blob = new Blob(recChunks, { type: actualMime });
          if (blob.size < 800) {
            listening = false;
            feedbackHtml = '<div class="rfq-vm-res">🔇 التسجيل قصير جداً — تكلّم بوضوح ثم اضغط «تم — نفّذ».</div>';
            render();
            return;
          }
          sendSmartAudioToWorker(blob, actualMime);
        };

        listening = true;
        mr.start(200);
        render();
        startWaveMeter(stream);

        recCountdownTimer = setInterval(function () {
          recSecondsLeft--;
          var st = modal.querySelector('#rfq-vm-status');
          if (st && listening && mediaRec) {
            st.textContent = '🔴 جاري التسجيل الذكي (' + Math.max(0, recSecondsLeft) + ' ث)... اضغط «تم — نفّذ»';
          }
          if (recSecondsLeft <= 0) finishSmartRecording();
        }, 1000);
        recAutoStopTimer = setTimeout(finishSmartRecording, 6200);
      } catch (e) {
        clearVoiceTimers();
        stopWaveAndStream();
        mediaRec = null;
        listening = false;
        feedbackHtml = '<div class="rfq-vm-res">⚠️ تعذّر الوصول للمايكروفون. اسمح بصلاحية المايك من المتصفح (أو افتح الرابط في Chrome / Safari).</div>';
        render();
      }
    }

    var bg = document.createElement('div');
    bg.id = 'rfq-voice-backdrop';
    bg.setAttribute('role', 'dialog');
    bg.setAttribute('aria-modal', 'true');
    bg.innerHTML = '<div id="rfq-voice-modal"></div>';
    document.body.appendChild(bg);
    document.body.style.overflow = 'hidden';
    document.body.classList.add('rfq-modal-open');

    var modal = bg.querySelector('#rfq-voice-modal');

    function closeAll() {
      abortListening();
      bg.remove();
      document.body.style.overflow = '';
      if (!document.querySelector('.v10-backdrop, #cs-modal-wrap.cs-open, #rfq-voice-backdrop, #card-modal-bg, #rfq-season-modal-bg')) {
        document.body.classList.remove('rfq-modal-open');
      }
    }

    function executeCommandText(txt) {
      var clean = String(txt || '').trim();
      if (!clean) return;
      spokenText = clean;
      var cmd = resolveVoiceCommand(clean);
      if (!cmd) return;
      saveRecentVoiceCmd(clean);

      if (cmd.exec) {
        if (cmd.say) speakShort(cmd.say);
        showToastMsg('✅ ' + cmd.label);
        closeAll();
        setTimeout(cmd.exec, 60);
        return;
      }

      if (cmd.results && cmd.results.length) {
        if (cmd.say) speakShort(cmd.say);
        feedbackHtml = '<div class="rfq-vm-res">'
          + '<div style="font-weight:900;margin-bottom:8px">🎶 ' + escH(cmd.label) + ':</div>'
          + cmd.results.map(function (it) {
            return '<a class="v10-resume-item" style="margin-bottom:6px" href="' + it.href + '" data-vgo="1"><div><b>' + escH(it.title) + '</b><small>' + escH(it.sub) + '</small></div><span>افتح ⬅</span></a>';
          }).join('')
          + '</div>';
        render();
        return;
      }

      if (cmd.mood) {
        if (cmd.say) speakShort(cmd.say);
        feedbackHtml = '<div class="rfq-vm-res">'
          + '<div style="font-weight:900;margin-bottom:6px">📖 آيات عن (' + escH(cmd.mood.topic) + '):</div>'
          + (cmd.mood.verses || []).slice(0, 3).map(function (v) {
            return '<div style="padding:6px 0;border-bottom:1px dashed rgba(197,155,39,.4);line-height:1.7">«' + escH(v[1]) + '» <small style="font-weight:800;opacity:.85">— ' + escH(v[0]) + '</small></div>';
          }).join('')
          + '<div style="margin-top:9px;display:flex;gap:8px;flex-wrap:wrap">'
          + '  <button type="button" class="rfq-vm-go" style="padding:8px 13px;font-size:13px" id="rfq-vm-ask-ai">🤖 اسأل المساعد الروحي الذكي أكثر</button>'
          + '</div></div>';
        render();
        var aiBtn = modal.querySelector('#rfq-vm-ask-ai');
        if (aiBtn) aiBtn.onclick = function () { closeAll(); handoffToAiAssistant(cmd.aiQuestion); };
        return;
      }

      if (cmd.autoAi && cmd.aiQuestion) {
        if (cmd.say) speakShort(cmd.say);
        closeAll();
        handoffToAiAssistant(cmd.aiQuestion);
      }
    }

    function startListening(langOverride, retriedNetwork) {
      if (engineMode === 'smart' || !SpeechRec || (isIosOrSafariOrPwa() && !langOverride && mrSupported)) {
        startSmartRecording();
        return;
      }
      try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) {}
      abortListening();
      spokenText = '';
      finalCaptured = '';
      didRun = false;
      feedbackHtml = '';

      try {
        var curRec = new SpeechRec();
        var started = false;
        rec = curRec;
        curRec.lang = langOverride || 'ar-EG';
        curRec.continuous = false;
        curRec.interimResults = true;
        listening = true;
        render();

        // Watchdog 1.4s: لو لم يطلق onstart تلقائياً نتحول بسلاسة للتسجيل الذكي
        watchdogTimer = setTimeout(function () {
          watchdogTimer = null;
          if (!started && listening && rec === curRec) {
            if (mrSupported) {
              startSmartRecording('🎯 تم التحويل تلقائياً إلى التسجيل الذكي (أكثر استقراراً على جهازك)');
            }
          }
        }, 1400);

        safetyTimer = setTimeout(function () {
          safetyTimer = null;
          if (listening && rec === curRec) finishListening();
        }, 10000);

        curRec.onstart = function () {
          started = true;
          if (watchdogTimer) { clearTimeout(watchdogTimer); watchdogTimer = null; }
        };

        curRec.onresult = function (ev) {
          var combined = '';
          for (var i = 0; i < ev.results.length; i++) {
            combined += ev.results[i][0].transcript + ' ';
            if (ev.results[i].isFinal) finalCaptured = combined.trim();
          }
          spokenText = combined.trim();
          var inp = modal.querySelector('#rfq-vm-inp');
          if (inp) inp.value = spokenText;
          var st = modal.querySelector('#rfq-vm-status');
          if (st && spokenText) st.textContent = '🗣️ سمعت: «' + spokenText + '»';
        };
        curRec.onerror = function (ev) {
          var errCode = (ev && ev.error) ? String(ev.error) : '';
          clearVoiceTimers();
          listening = false;
          if (rec === curRec) rec = null;

          if ((errCode === 'network' || errCode === 'service-not-allowed' || errCode === 'aborted') && mrSupported) {
            startSmartRecording('🎯 تم التحويل تلقائياً إلى التسجيل الذكي (/voice-cmd) لاستقرار أفضل');
            return;
          }
          if (errCode === 'network' && !retriedNetwork) {
            startListening('ar', true);
            return;
          }
          if (errCode === 'not-allowed' || errCode === 'service-not-allowed') {
            feedbackHtml = '<div class="rfq-vm-res">⚠️ تعذّر الوصول للمايكروفون. اسمح بصلاحية المايك من إعدادات المتصفح، وإذا كنت تفتح التطبيق من داخل واتساب أو فيسبوك فافتح الرابط في Chrome أو Safari.</div>';
          } else if (errCode === 'no-speech') {
            feedbackHtml = '<div class="rfq-vm-res">🔇 لم أسمع صوتاً — قرّب المايك واضغط للتجربة مرة أخرى.</div>';
          } else {
            feedbackHtml = '<div class="rfq-vm-res">تأكد من السماح بالمايكروفون وتكلّم بوضوح، أو اضغط أحد الأزرار الجاهزة بالأسفل.</div>';
          }
          render();
        };
        curRec.onend = function () {
          clearVoiceTimers();
          listening = false;
          if (rec === curRec) rec = null;
          if (didRun) return;
          var textToRun = (finalCaptured || spokenText || '').trim();
          if (textToRun) {
            didRun = true;
            executeCommandText(textToRun);
          } else {
            render();
          }
        };
        curRec.start();
      } catch (e) {
        clearVoiceTimers();
        listening = false;
        rec = null;
        if (mrSupported) {
          startSmartRecording('🎯 تم التحويل تلقائياً إلى التسجيل الذكي');
        } else {
          feedbackHtml = '<div class="rfq-vm-res">⚠️ يرجى السماح بصلاحية المايكروفون في المتصفح.</div>';
          render();
        }
      }
    }

    function render() {
      var ttsOn = isTtsOn();
      var recent = loadRecentVoiceCmds();
      var recentHtml = recent.length
        ? ('  <div style="font-size:13px;font-weight:800;margin-top:8px;opacity:.88">🕒 آخر أوامرك:</div>'
          + '  <div class="rfq-vm-chips" style="margin-bottom:8px">'
          + recent.map(function (c) {
              return '<button type="button" class="rfq-vm-chip" data-vq="' + escH(c) + '">↺ ' + escH(c) + '</button>';
            }).join('')
          + '  </div>')
        : '';

      var statusTxt = analyzingSmart
        ? '✨ جاري فهم أمرك بالذكاء الاصطناعي...'
        : listening
          ? (mediaRec ? ('🔴 جاري التسجيل الذكي (' + recSecondsLeft + ' ث)... اضغط «تم — نفّذ»') : '🔴 أنا سامعك الآن... اتكلم بوضوح')
          : (engineMode === 'smart' ? 'اضغط المايك وسجّل أمرك بدقة (AI)' : (SpeechRec ? 'اضغط على المايك وقول عايز إيه' : 'اكتب طلبك أو اضغط زر جاهز بالأسفل'));

      modal.innerHTML = ''
        + '<div class="rfq-vm-hdr">'
        + '  <div>'
        + '    <h2>🎙 المساعد الصوتي الهجين</h2>'
        + '    <p>افتح أي صلاة، مزمور، كارت عيد، أو وضع الكنيسة بصوتك فوراً</p>'
        + '  </div>'
        + '  <button type="button" class="rfq-vm-close" id="rfq-vm-x">✕ إغلاق</button>'
        + '</div>'
        + '<div class="rfq-vm-body">'
        + '  <div class="rfq-vm-mic-wrap">'
        + '    <div class="rfq-vm-engine" role="tablist" aria-label="محرك الصوت">'
        + '      <button type="button" class="rfq-vm-eng-btn' + (engineMode === 'instant' ? ' on' : '') + '" data-eng="instant" ' + (SpeechRec ? '' : 'disabled') + '>⚡ فوري</button>'
        + '      <button type="button" class="rfq-vm-eng-btn' + (engineMode === 'smart' ? ' on' : '') + '" data-eng="smart" ' + (mrSupported ? '' : 'disabled') + '>🎯 دقيق (AI)</button>'
        + '    </div><br>'
        + '    <button type="button" class="rfq-vm-mic ' + (listening ? 'listening' : '') + '" id="rfq-vm-mic" aria-label="تحدث الآن" ' + (analyzingSmart ? 'disabled' : '') + '>' + (analyzingSmart ? '⏳' : (listening ? '⏹' : '🎙')) + '</button>'
        + ((listening && mediaRec) ? '<div class="rfq-vm-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><button type="button" class="rfq-vm-stop-btn" id="rfq-vm-stop-go">⏹ تم — نفّذ</button>' : '')
        + '    <div class="rfq-vm-status" id="rfq-vm-status">' + statusTxt + '</div>'
        + '  </div>'
        + '  <form class="rfq-vm-form" id="rfq-vm-form">'
        + '    <input type="text" id="rfq-vm-inp" class="rfq-vm-input" value="' + escH(spokenText) + '" placeholder="مثال: الساكن في ستر العلي، صمم كارت، وضع الكنيسة...">'
        + '    <button type="submit" class="rfq-vm-go">نفّذ ⬅</button>'
        + '  </form>'
        +    feedbackHtml
        +    recentHtml
        + '  <div style="font-size:13px;font-weight:800;margin-top:8px;opacity:.85">👆 أو اضغط مباشرة على أي طلب جاهز:</div>'
        + '  <div class="rfq-vm-chips">'
        +      VOICE_QUICK_EXAMPLES.map(function (ex) {
          return '<button type="button" class="rfq-vm-chip" data-vq="' + escH(ex.txt) + '">' + ex.ic + '<br>' + escH(ex.txt) + '</button>';
        }).join('')
        + '  </div>'
        + '</div>'
        + '<div class="rfq-vm-ftr">'
        + '  <button type="button" class="btn ghost sm" id="rfq-vm-tts">' + (ttsOn ? '🔊 الرد الصوتي: شغّال' : '🔇 الرد الصوتي: صامت') + '</button>'
        + '  <a class="btn ghost sm" href="#/assistant" id="rfq-vm-chat">🤖 الدردشة الروحية</a>'
        + '</div>';

      modal.querySelector('#rfq-vm-x').onclick = closeAll;
      modal.querySelector('#rfq-vm-chat').onclick = closeAll;
      modal.querySelector('#rfq-vm-mic').onclick = function () {
        if (listening) finishListening();
        else startListening();
      };
      var stopGoBtn = modal.querySelector('#rfq-vm-stop-go');
      if (stopGoBtn) stopGoBtn.onclick = finishSmartRecording;
      modal.querySelectorAll('[data-eng]').forEach(function (btn) {
        btn.onclick = function () {
          var m = btn.getAttribute('data-eng');
          if (m === 'smart' && !mrSupported) return;
          if (m === 'instant' && !SpeechRec) return;
          abortListening();
          engineMode = m;
          setPreferredEngine(m);
          feedbackHtml = '';
          render();
        };
      });
      modal.querySelector('#rfq-vm-form').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var v = modal.querySelector('#rfq-vm-inp').value;
        executeCommandText(v);
      });
      modal.querySelectorAll('[data-vq]').forEach(function (b) {
        b.onclick = function () { executeCommandText(b.getAttribute('data-vq')); };
      });
      modal.querySelectorAll('[data-vgo]').forEach(function (a) {
        a.onclick = closeAll;
      });
      modal.querySelector('#rfq-vm-tts').onclick = function () {
        setTtsOn(!isTtsOn());
        render();
      };
    }

    bg.addEventListener('click', function (e) { if (e.target === bg) closeAll(); });
    render();
    if (presetText) {
      executeCommandText(presetText);
    } else if (autoListen && (SpeechRec || mrSupported)) {
      // تشغيل متزامن داخل نفس ضغطة المستخدم حتى لا يحظر iOS Safari / Android Chrome المايكروفون
      startListening();
    }
  }

  function ensureVoiceFab() {
    injectVoiceStyles();
    if (document.getElementById('rfq-voice-fab')) return;
    var fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'rfq-voice-fab';
    fab.setAttribute('aria-label', 'المساعد الصوتي — قول لي عايز إيه');
    fab.title = 'المساعد الصوتي — قول لي عايز إيه';
    fab.innerHTML = '<span>🎙</span><span class="rfq-vf-lbl">اطلب بصوتك</span>';
    fab.onclick = function () { openRafiqiVoiceAssistant(true); };
    document.body.appendChild(fab);
    syncVoiceFabRouteVisibility();
  }

  function cycleSeniorFontSize() {
    if (typeof settings === 'undefined' || typeof saveSettings !== 'function') return;
    var cur = Number(settings.fs) || 18;
    var next = cur < 21 ? 22 : (cur < 26 ? 27 : 18);
    settings.fs = next;
    saveSettings();
    var lbl = next >= 26 ? 'كبير جداً (مريح لكبار السن)' : next >= 22 ? 'كبير ومريح' : 'عادي';
    showToastMsg('🔍 حجم الخط الآن: ' + lbl + ' (' + next + ')');
  }

  function bootVoice() {
    window.openRafiqiVoiceAssistant = openRafiqiVoiceAssistant;
    window.rafiqiRunVoiceCommand = function (cmdText) { openRafiqiVoiceAssistant(false, cmdText); };
    window.rafiqiCycleSeniorFont = cycleSeniorFontSize;

    // ربط مباشر لأزرار الشريط العلوي وأي زر مساعد صوتي أو تكبير خط في التطبيق بالكامل
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-action="voice-assistant"], #rfq-top-voice, [data-action="senior-fs"], #rfq-top-fs') : null;
      if (!t) return;
      e.preventDefault();
      e.stopPropagation();
      if (t.id === 'rfq-top-fs' || t.getAttribute('data-action') === 'senior-fs') {
        cycleSeniorFontSize();
      } else {
        var preset = t.getAttribute('data-vq') || '';
        if (preset) openRafiqiVoiceAssistant(false, preset);
        else openRafiqiVoiceAssistant(true);
      }
    }, true);

    if (typeof Actions === 'object' && Actions) {
      Actions['voice-assistant'] = function (el) {
        var preset = el && el.dataset ? el.dataset.vq : '';
        if (preset) openRafiqiVoiceAssistant(false, preset);
        else openRafiqiVoiceAssistant(true);
      };
      Actions['senior-fs'] = cycleSeniorFontSize;
    }
    ensureVoiceFab();
    window.addEventListener('hashchange', syncVoiceFabRouteVisibility);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootVoice);
  } else {
    bootVoice();
  }
})();
