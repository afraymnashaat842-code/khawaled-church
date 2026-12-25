/* ============================================================
   enhancements.js — إصلاح الاستماع الصوتي العربي (موبايل وكمبيوتر) + محرك متابعة القراءة
   ============================================================ */
(function () {
  /* ---------------- 1. محرك متابعة القراءة («وقفت فين؟») ---------------- */
  const PIN_KEY = 'bible_reading_pin';
  const READ_KEY = 'bible_read_chapters';

  function getPin() {
    const pin = store.get(PIN_KEY, null);
    if (pin && pin.hash) return pin;
    // Fallback to legacy lastRead so existing users immediately see their place
    const old = store.get('lastRead', null);
    if (old && typeof old.b === 'number' && typeof old.c === 'number' && typeof BOOK_NAMES !== 'undefined') {
      return {
        type: 'canon',
        b: old.b,
        c: old.c,
        cNum: old.c,
        v: null,
        title: `${BOOK_NAMES[old.b]} — الإصحاح ${old.c}`,
        hash: `#/bible/${old.b}/${old.c}`,
        manual: false,
        at: Date.now(),
      };
    }
    return null;
  }

  function savePin(pinObj, isManual) {
    const cur = store.get(PIN_KEY, null);
    // If user explicitly pinned a verse manually in a chapter, auto-scroll in another chapter
    // still updates lastRead, while manual pin updates reading_pin immediately.
    if (isManual) {
      store.set(PIN_KEY, { ...pinObj, manual: true, at: Date.now() });
      return;
    }
    // Auto-update if no manual pin yet OR user is reading the same chapter or opened a new chapter
    store.set(PIN_KEY, { ...pinObj, manual: !!(cur && cur.manual && cur.hash === pinObj.hash), at: Date.now() });
  }

  function getReadMap() {
    return store.get(READ_KEY, {});
  }

  function chapterKey(type, b, c) {
    return `${type}.${b}.${c}`;
  }

  function isChapterRead(type, b, c) {
    return !!getReadMap()[chapterKey(type, b, c)];
  }

  function toggleChapterRead(type, b, c) {
    const map = getReadMap();
    const k = chapterKey(type, b, c);
    if (map[k]) {
      delete map[k];
      store.set(READ_KEY, map);
      return false;
    }
    map[k] = Date.now();
    store.set(READ_KEY, map);
    return true;
  }

  function countReadInBook(type, b, totalChapters) {
    const map = getReadMap();
    let cnt = 0;
    for (let i = 1; i <= totalChapters; i++) {
      if (map[chapterKey(type, b, i)]) cnt++;
    }
    return cnt;
  }

  function scrollToPinnedVerse(containerSel, verseNum) {
    if (!verseNum) return;
    setTimeout(() => {
      const container = document.querySelector(containerSel);
      if (!container) return;
      const el = container.querySelector(`.v[data-v="${verseNum}"]`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('pin-flash');
        setTimeout(() => el.classList.remove('pin-flash'), 2600);
      }
    }, 120);
  }

  let scrollTimer = null;
  let activeScrollCleanup = null;

  function attachAutoVerseTracker(opts) {
    // opts: { containerSel, type, b, c, cNum, bookName, hash }
    if (activeScrollCleanup) {
      activeScrollCleanup();
      activeScrollCleanup = null;
    }
    const onScroll = () => {
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => {
        const box = document.querySelector(opts.containerSel);
        if (!box) return;
        const verses = box.querySelectorAll('.v[data-v]');
        if (!verses.length) return;
        const targetY = Math.min(180, window.innerHeight * 0.28);
        let bestV = null;
        for (const el of verses) {
          const r = el.getBoundingClientRect();
          if (r.bottom >= targetY - 20) {
            bestV = Number(el.dataset.v) || null;
            break;
          }
        }
        if (bestV) {
          // Only auto-update verse if user didn't explicitly pin a specific verse in THIS same chapter
          const cur = store.get(PIN_KEY, null);
          if (cur && cur.manual && cur.hash === opts.hash) return;
          savePin({
            type: opts.type,
            b: opts.b,
            c: opts.c,
            cNum: opts.cNum,
            v: bestV,
            title: `${opts.bookName} — الإصحاح ${opts.cNum} (آية ${bestV})`,
            hash: opts.hash,
          }, false);
        }
      }, 450);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    activeScrollCleanup = () => {
      clearTimeout(scrollTimer);
      window.removeEventListener('scroll', onScroll);
    };
  }

  window.BibleProgress = {
    getPin,
    savePin,
    isChapterRead,
    toggleChapterRead,
    countReadInBook,
    scrollToPinnedVerse,
    attachAutoVerseTracker,
  };

  /* ---------------- 2. محرك الاستماع الصوتي العربي المُطوّر (نبرة وقورة + تحسين المخارج) ---------------- */
  const TONE_PRESETS = {
    reverent: { id: 'reverent', label: '⛪ وقورة',  rate: 0.86, pitch: 0.84, pauseMs: 230 },
    meditate: { id: 'meditate', label: '🕯️ تأمل',   rate: 0.78, pitch: 0.80, pauseMs: 310 },
    natural:  { id: 'natural',  label: '📖 طبيعية', rate: 0.94, pitch: 0.96, pauseMs: 150 },
  };
  const TONE_ORDER = ['reverent', 'meditate', 'natural'];

  // قاموس تصحيح نطق الكلمات الكنسية والقبطية لتحسين المخارج أثناء القراءة فقط
  const LITURGICAL_DICT = [
    [/كيرياليصون|كرياليصون|كيرياليسون/g, 'كِيرْيَالِيسُون'],
    [/هلليلويا|الليلويا|هللويا/g, 'هَلِّيلُويَا'],
    [/أجيوس|اجيوس/g, 'آجِيُوس'],
    [/إبؤورو|ابؤورو/g, 'إِبْؤُورُو'],
    [/أوصنا|اوصنا/g, 'أُوصَنَّا'],
    [/ثيؤطوكوس|ثيئوطوكوس/g, 'ثِيؤُطُوكُوس'],
    [/ثيؤطوكية|ثيئوطوكية/g, 'ثِيؤُطُوكِيَّة'],
    [/ذكصولوجية|ذوكصولوجية/g, 'ذُكْصُولُوجِيَّة'],
    [/الإبصلمودية|الابصلمودية/g, 'الإِبْصَلْمُودِيَّة'],
    [/إبصلمودية|ابصلمودية/g, 'إِبْصَلْمُودِيَّة'],
    [/القطمارس/g, 'القَطَمَارِس'],
    [/السنكسار/g, 'السِّنِكْسَار'],
    [/الأجبية|الاجبية/g, 'الأَجْبِيَّة'],
    [/الخولاجي/g, 'الخُولَاجِي'],
    [/البصخة/g, 'البَصْخَة'],
    [/الإبركسيس|الابركسيس/g, 'الإِبْرَكْسِيس'],
    [/الكاثوليكون/g, 'الكَاثُولِيكُون'],
    [/الأنبا|الانبا/g, 'الأَنْبَا'],
    [/ميخائيل/g, 'مِيخَائِيل'],
    [/شنودة/g, 'شِنُودَة'],
    [/(آمين|أمين)(?=[\s\.\!\؟\n]|$)/g, 'آمِين.'],
    [/(^|\s)الرب(?=\s|[\.\،\؟\!]|$)/g, '$1الرَّبّ'],
    [/(^|\s)المسيح(?=\s|[\.\،\؟\!]|$)/g, '$1المَسِيح'],
    [/(^|\s)القدوس(?=\s|[\.\،\؟\!]|$)/g, '$1القُدُّوس'],
    [/(^|\s)القديس(?=\s|[\.\،\؟\!]|$)/g, '$1القِدِّيس'],
    [/(^|\s)الملاك(?=\s|[\.\،\؟\!]|$)/g, '$1المَلَاك'],
    [/(^|\s)أورشليم|اورشليم/g, '$1أُورُشَلِيم'],
    [/(^|\s)صهيون/g, '$1صِهْيَوْن'],
    [/(^|\s)داود/g, '$1دَاوُد'],
    [/(^|\s)إسحق|اسحق/g, '$1إِسْحَاق'],
    [/(^|\s)يوحنا/g, '$1يُوحَنَّا'],
    [/(^|\s)مرقس/g, '$1مُرْقُس'],
    [/(^|\s)لوقا/g, '$1لُوقَا'],
    [/(^|\s)متى(?=\s|[\.\،\؟\!]|$)/g, '$1مَتَّى'],
    [/(^|\s)بولس/g, '$1بُولُس'],
    [/(^|\s)بطرس/g, '$1بُطْرُس'],
    [/(^|\s)الثالوث/g, '$1الثَّالُوث'],
    [/(^|\s)العذراء/g, '$1العَذْرَاء'],
    [/(^|\s)مزمور/g, '$1مَزْمُور'],
    [/(^|\s)تسبحة/g, '$1تَسْبِحَة'],
    [/مارجرجس/g, 'مَارِ جِرْجِس'],
    [/مارمينا/g, 'مَارِ مِينَا'],
    [/مارمرقس/g, 'مَارِ مُرْقُس'],
    [/إفخارستيا|افخارستيا/g, 'إِفْخَارِسْتِيَّا'],
  ];

  const TTS = {
    sessionId: 0,
    chunks: [],
    idx: 0,
    paused: false,
    speaking: false,
    startedAny: false,
    tone: store.get('tts_tone', 'reverent'),
    keepTashkeel: store.get('tts_keep_tashkeel', true),
    voiceName: store.get('tts_voice_name', ''),
    voices: [],
    watchdog: null,
    pauseTimer: null,
    currentUtterance: null,
    lastTargetSel: null,
  };
  if (!TONE_PRESETS[TTS.tone]) TTS.tone = 'reverent';

  function loadVoices() {
    if (!('speechSynthesis' in window)) return [];
    try {
      const v = window.speechSynthesis.getVoices();
      if (v && v.length) TTS.voices = v;
    } catch (e) {}
    return TTS.voices;
  }

  if ('speechSynthesis' in window) {
    loadVoices();
    if (typeof window.speechSynthesis.addEventListener === 'function') {
      window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    } else {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }

  function getArabicVoices() {
    const list = loadVoices();
    return list.filter(v => /^ar\b/i.test(v.lang || '') || /arabic|العربية/i.test(v.name || ''));
  }

  function scoreArabicVoice(v) {
    const name = (v.name || '').toLowerCase();
    const lang = (v.lang || '').toLowerCase();
    let score = 0;

    // 0. تثبيت صوت جمال (المغرب — Jamal Morocco) كخيار افتراضي أول
    if (/jamal|جمال/i.test(name) && (/^ar[-_]ma/i.test(lang) || /morocco|المغرب/i.test(name))) score += 250;
    else if (/jamal|جمال/i.test(name)) score += 180;

    // 1. أولوية عالية للأصوات الذكورية الرخيمة والطبيعية (Neural / Online / Male)
    if (/natural|neural|online|enhanced|premium/i.test(name)) score += 35;
    if (/shakir|hamed|naayf|maged|tarik|bassel|hamdan|laith|moaz|male|رجل|ذكر/i.test(name)) score += 45;
    if (/salma|hoda|zariyah|laila|mariam|fatima|female|أنثى/i.test(name)) score -= 20;

    // 2. أولوية للعربية الفصحى لدقة المخارج مع التشكيل
    if (/^ar[-_]ma/i.test(lang)) score += 25;
    else if (/^ar[-_]sa/i.test(lang) || /^ar[-_]xa/i.test(lang)) score += 20;
    else if (/^ar[-_]eg/i.test(lang)) score += 14;
    else if (/^ar/i.test(lang)) score += 10;

    if (/google/i.test(name)) score += 12;
    if (/microsoft/i.test(name)) score += 10;
    return score;
  }

  function pickArabicVoice() {
    const arList = getArabicVoices();
    if (!arList.length) return null;
    if (TTS.voiceName) {
      const exact = arList.find(v => v.name === TTS.voiceName);
      if (exact) return exact;
    }
    const sorted = [...arList].sort((a, b) => scoreArabicVoice(b) - scoreArabicVoice(a));
    return sorted[0] || null;
  }

  function enhanceArabicPronunciation(rawTxt) {
    let txt = String(rawTxt || '');
    // إزالة التطويل (ـ) وعلامات التحكم غير المرئية فقط
    txt = txt.replace(/[\u0640\u200B-\u200F\uFEFF]/g, '');

    if (!TTS.keepTashkeel) {
      txt = txt.replace(/[\u064B-\u065F\u0670]/g, '');
    }

    // إزالة الأرقام داخل أقواس أو رموز الزخرفة مع الحفاظ على سكتات النطق
    txt = txt.replace(/[✝️✝🕯⛪📜🕊🌟📖👼🎶🗓⭐📍🎨📋🔊⏹🖨🔥✨•▪▫►◄📺🖼️🔒🎯]/g, ' ');
    txt = txt.replace(/[«»""]/g, ' ');
    txt = txt.replace(/\(\s*\d+\s*\)|\[\s*\d+\s*\]/g, ' ');

    // تطبيق قاموس المخارج الكنسية
    for (const [rx, rep] of LITURGICAL_DICT) {
      txt = txt.replace(rx, rep);
    }

    // تحسين الوقفات عند الفواصل وعلامات الترقيم
    txt = txt.replace(/\s*:\s*/g, '، ');
    txt = txt.replace(/\s*\n+\s*/g, '.\n');
    txt = txt.replace(/\.{2,}/g, '.');
    txt = txt.replace(/[ \t]+/g, ' ').trim();
    return txt;
  }

  function extractCleanSpeechText(targetSel) {
    const el = targetSel ? document.querySelector(targetSel) : null;
    if (!el) return '';
    const clone = el.cloneNode(true);

    // إزالة أرقام الآيات والأزرار والشارات
    clone.querySelectorAll('.vn, .pin-tag, button, select, .badge, script, style').forEach(n => n.remove());

    // إضافة سكتة واضحة بعد كل آية أو فقرة لتنفس القارئ
    clone.querySelectorAll('.v, p, li, h2, h3').forEach(n => {
      n.appendChild(document.createTextNode('\n'));
    });

    const raw = (clone.innerText || clone.textContent || '').trim();
    return enhanceArabicPronunciation(raw);
  }

  function splitIntoChunks(text, maxLen = 145) {
    const rawParts = text.replace(/([\.\!\؟\?\؛\n])\s+/g, '$1\u0001').split('\u0001');
    const out = [];
    for (let part of rawParts) {
      part = part.trim().replace(/^\.+/, '').trim();
      if (!part || !/[\u0600-\u06FFA-Za-z0-9]/.test(part)) continue;
      if (part.length <= maxLen) {
        out.push(part);
        continue;
      }
      const subParts = part.replace(/([،,])\s+/g, '$1\u0001').split('\u0001');
      let buf = '';
      for (const sp of subParts) {
        if ((buf + ' ' + sp).trim().length <= maxLen) {
          buf = (buf + ' ' + sp).trim();
        } else {
          if (buf) out.push(buf);
          if (sp.length <= maxLen) {
            buf = sp;
          } else {
            const words = sp.split(/\s+/);
            buf = '';
            for (const w of words) {
              if ((buf + ' ' + w).trim().length <= maxLen) {
                buf = (buf + ' ' + w).trim();
              } else {
                if (buf) out.push(buf);
                buf = w;
              }
            }
          }
        }
      }
      if (buf) out.push(buf);
    }
    return out;
  }

  function removeTtsBar() {
    const old = document.getElementById('tts-bar');
    if (old) old.remove();
  }

  function renderTtsBar() {
    let bar = document.getElementById('tts-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'tts-bar';
      document.body.appendChild(bar);
    }
    const preset = TONE_PRESETS[TTS.tone] || TONE_PRESETS.reverent;
    const cur = Math.min(TTS.idx + 1, TTS.chunks.length);
    const arVoices = getArabicVoices();
    const activeVoice = pickArabicVoice();

    const voiceSelectHtml = arVoices.length > 1
      ? `<select id="tts-voice-sel" title="اختيار صوت القارئ" style="max-width:155px;padding:4px 6px;border-radius:8px;border:1px solid rgba(229,193,88,.6);background:#2a0712;color:#fff6e0;font-size:12.5px;font-family:inherit">
          ${arVoices.map(v => {
            const shortName = v.name.replace(/Microsoft |Google |Online \(Natural\) |Arabic /gi, '').slice(0, 22);
            const sel = activeVoice && activeVoice.name === v.name ? 'selected' : '';
            return `<option value="${esc(v.name)}" ${sel}>🎙️ ${esc(shortName || v.lang)}</option>`;
          }).join('')}
        </select>`
      : '';

    bar.innerHTML = `
      <div class="tts-status">${TTS.paused ? '⏸ متوقف مؤقتاً' : '🔊 جاري القراءة'} (${cur} / ${TTS.chunks.length})</div>
      <div class="tts-btns">
        ${voiceSelectHtml}
        <button type="button" id="tts-tone-btn" title="تغيير نبرة القراءة">${preset.label}</button>
        <button type="button" id="tts-tash-btn" title="تفعيل التشكيل لدقة المخارج">${TTS.keepTashkeel ? 'بالتشكيل ✓' : 'بدون تشكيل'}</button>
        <button type="button" id="tts-pause-btn">${TTS.paused ? '▶ استكمال' : '⏸ إيقاف مؤقت'}</button>
        <button type="button" id="tts-stop-btn" class="tts-stop">⏹ إيقاف</button>
      </div>`;

    bar.querySelector('#tts-stop-btn').onclick = () => stopSpeech(true);

    bar.querySelector('#tts-pause-btn').onclick = () => {
      if (!('speechSynthesis' in window)) return;
      if (TTS.paused) {
        TTS.paused = false;
        speakChunk(TTS.sessionId);
      } else {
        TTS.paused = true;
        clearTimeout(TTS.watchdog);
        clearTimeout(TTS.pauseTimer);
        try { window.speechSynthesis.cancel(); } catch (e) {}
        renderTtsBar();
      }
    };

    bar.querySelector('#tts-tone-btn').onclick = () => {
      const nextIdx = (TONE_ORDER.indexOf(TTS.tone) + 1) % TONE_ORDER.length;
      TTS.tone = TONE_ORDER[nextIdx];
      store.set('tts_tone', TTS.tone);
      if (typeof toast === 'function') toast('🎙️ النبرة: ' + TONE_PRESETS[TTS.tone].label);
      if (!TTS.paused && TTS.speaking) {
        clearTimeout(TTS.pauseTimer);
        try { window.speechSynthesis.cancel(); } catch (e) {}
        speakChunk(TTS.sessionId);
      } else {
        renderTtsBar();
      }
    };

    bar.querySelector('#tts-tash-btn').onclick = () => {
      TTS.keepTashkeel = !TTS.keepTashkeel;
      store.set('tts_keep_tashkeel', TTS.keepTashkeel);
      if (TTS.lastTargetSel) {
        const cleanText = extractCleanSpeechText(TTS.lastTargetSel);
        if (cleanText) {
          const prevIdx = TTS.idx;
          TTS.chunks = splitIntoChunks(cleanText, 145);
          TTS.idx = Math.min(prevIdx, Math.max(0, TTS.chunks.length - 1));
        }
      }
      if (!TTS.paused && TTS.speaking) {
        clearTimeout(TTS.pauseTimer);
        try { window.speechSynthesis.cancel(); } catch (e) {}
        speakChunk(TTS.sessionId);
      } else {
        renderTtsBar();
      }
    };

    const vsel = bar.querySelector('#tts-voice-sel');
    if (vsel) {
      vsel.onchange = () => {
        TTS.voiceName = vsel.value;
        store.set('tts_voice_name', TTS.voiceName);
        if (!TTS.paused && TTS.speaking) {
          clearTimeout(TTS.pauseTimer);
          try { window.speechSynthesis.cancel(); } catch (e) {}
          speakChunk(TTS.sessionId);
        }
      };
    }
  }

  function stopSpeech(showToastMsg) {
    TTS.sessionId++;
    TTS.speaking = false;
    TTS.paused = false;
    TTS.chunks = [];
    TTS.idx = 0;
    TTS.currentUtterance = null;
    clearTimeout(TTS.watchdog);
    clearTimeout(TTS.pauseTimer);
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
    removeTtsBar();
    if (showToastMsg && typeof toast === 'function') {
      toast('⏹ تم إيقاف الاستماع');
    }
  }

  function showVoiceHelpToast() {
    if (typeof toast === 'function') {
      toast('⚠️ لتحسين الصوت العربي على الموبايل: افتح الإعدادات ← إمكانية الوصول ← تحويل النص إلى كلام ← واختر اللغة العربية (Google Speech).');
    }
  }

  function speakChunk(sid) {
    if (sid !== TTS.sessionId || TTS.paused) return;
    if (TTS.idx >= TTS.chunks.length) {
      stopSpeech(false);
      if (typeof toast === 'function') toast('✅ انتهت القراءة الصوتية');
      return;
    }

    renderTtsBar();
    const synth = window.speechSynthesis;
    const preset = TONE_PRESETS[TTS.tone] || TONE_PRESETS.reverent;
    const text = TTS.chunks[TTS.idx];
    const u = new SpeechSynthesisUtterance(text);
    const voice = pickArabicVoice();
    if (voice) {
      u.voice = voice;
      u.lang = voice.lang || 'ar-SA';
    } else {
      u.lang = 'ar-SA';
    }
    u.rate = preset.rate;
    u.pitch = preset.pitch;
    u.volume = 1.0;

    TTS.currentUtterance = u;

    clearTimeout(TTS.watchdog);
    if (!TTS.startedAny) {
      TTS.watchdog = setTimeout(() => {
        if (sid === TTS.sessionId && !TTS.startedAny && !synth.speaking) {
          stopSpeech(false);
          showVoiceHelpToast();
        }
      }, 3500);
    }

    u.onstart = () => {
      if (sid !== TTS.sessionId) return;
      TTS.startedAny = true;
      clearTimeout(TTS.watchdog);
    };

    u.onend = () => {
      if (sid !== TTS.sessionId || TTS.paused) return;
      TTS.idx++;
      // سكتة تنفس طبيعية بين الآيات والجمل
      TTS.pauseTimer = setTimeout(() => speakChunk(sid), preset.pauseMs || 200);
    };

    u.onerror = (ev) => {
      if (sid !== TTS.sessionId || TTS.paused) return;
      const err = (ev && ev.error) || '';
      if (err === 'canceled' || err === 'interrupted') return;
      clearTimeout(TTS.watchdog);
      if (!TTS.startedAny && (err === 'language-unavailable' || err === 'voice-unavailable' || err === 'synthesis-unavailable' || err === 'not-allowed')) {
        stopSpeech(false);
        showVoiceHelpToast();
        return;
      }
      TTS.idx++;
      if (TTS.idx < TTS.chunks.length) {
        TTS.pauseTimer = setTimeout(() => speakChunk(sid), 140);
      } else {
        stopSpeech(false);
      }
    };

    try {
      synth.speak(u);
      if (synth.paused) synth.resume();
    } catch (e) {
      stopSpeech(false);
      showVoiceHelpToast();
    }
  }

  function startSpeech(targetEl) {
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      if (typeof toast === 'function') {
        toast('⚠️ متصفح هذا الجهاز لا يدعم القراءة الصوتية — جرّب فتح التطبيق من Google Chrome.');
      }
      return;
    }

    const sel = targetEl && targetEl.dataset ? targetEl.dataset.target : null;
    TTS.lastTargetSel = sel;
    const cleanText = extractCleanSpeechText(sel);
    if (!cleanText) {
      if (typeof toast === 'function') toast('لا يوجد نص لقراءته هنا');
      return;
    }

    const synth = window.speechSynthesis;
    const wasActive = synth.speaking || synth.pending;

    TTS.sessionId++;
    const sid = TTS.sessionId;
    TTS.chunks = splitIntoChunks(cleanText, 145);
    TTS.idx = 0;
    TTS.paused = false;
    TTS.speaking = true;
    TTS.startedAny = false;
    clearTimeout(TTS.watchdog);
    clearTimeout(TTS.pauseTimer);

    if (!TTS.chunks.length) return;

    if (wasActive) {
      try { synth.cancel(); } catch (e) {}
    }

    speakChunk(sid);
  }

  function wireSpeechActions() {
    if (typeof Actions === 'object' && Actions) {
      Actions.speak = (t) => startSpeech(t);
      Actions.stopspeak = () => stopSpeech(true);
    }
  }
  wireSpeechActions();
  window.addEventListener('load', wireSpeechActions);
  window.addEventListener('hashchange', () => {
    if (TTS.speaking || TTS.paused) stopSpeech(false);
    if (activeScrollCleanup) {
      activeScrollCleanup();
      activeScrollCleanup = null;
    }
  });
})();
