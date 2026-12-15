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

  /* ---------------- 2. محرك الاستماع الصوتي العربي المُصلَح (موبايل + كمبيوتر) ---------------- */
  const TTS = {
    sessionId: 0,
    chunks: [],
    idx: 0,
    paused: false,
    speaking: false,
    startedAny: false,
    rate: Number(store.get('tts_rate', 0.95)) || 0.95,
    voices: [],
    watchdog: null,
    currentUtterance: null,
  };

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

  function pickArabicVoice() {
    const list = loadVoices();
    if (!list.length) return null;
    const isAr = (v) => /^ar\b/i.test(v.lang || '') || /arabic|العربية/i.test(v.name || '');
    const arList = list.filter(isAr);
    if (!arList.length) return null;
    return (
      arList.find(v => /ar[-_]EG/i.test(v.lang)) ||
      arList.find(v => /ar[-_]SA/i.test(v.lang)) ||
      arList.find(v => /google/i.test(v.name)) ||
      arList[0]
    );
  }

  function extractCleanSpeechText(targetSel) {
    const el = targetSel ? document.querySelector(targetSel) : null;
    if (!el) return '';
    const clone = el.cloneNode(true);
    // Remove verse numbers, buttons, badges, and hidden UI elements so speech flows naturally
    clone.querySelectorAll('.vn, .pin-tag, button, select, .badge, script, style').forEach(n => n.remove());
    let txt = (clone.innerText || clone.textContent || '').trim();
    // Remove Arabic diacritics (tashkeel) & tatweel — avoids garbled/silent playback on many Android TTS engines
    txt = txt.replace(/[\u064B-\u065F\u0670\u0640]/g, '');
    // Replace decorative symbols/emojis with pauses
    txt = txt.replace(/[✝️✝🕯⛪📜🕊🌟📖👼🎶🗓⭐📍🎨📋🔊⏹🖨🔥✨•▪▫►◄«»]/g, ' ');
    txt = txt.replace(/\s*\n+\s*/g, '.\n');
    txt = txt.replace(/[ \t]+/g, ' ').trim();
    return txt;
  }

  function splitIntoChunks(text, maxLen = 155) {
    const rawParts = text.split(/(?<=[\.\!\؟\?\؛\n])\s+/);
    const out = [];
    for (let part of rawParts) {
      part = part.trim();
      if (!part || !/[\u0600-\u06FFA-Za-z0-9]/.test(part)) continue;
      if (part.length <= maxLen) {
        out.push(part);
        continue;
      }
      // Split long sentences at commas or spaces
      const subParts = part.split(/(?<=[،,])\s+/);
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
    const rateLbl = TTS.rate <= 0.85 ? 'بطيء' : TTS.rate >= 1.15 ? 'سريع' : 'عادي';
    const cur = Math.min(TTS.idx + 1, TTS.chunks.length);
    bar.innerHTML = `
      <div class="tts-status">${TTS.paused ? '⏸ متوقف مؤقتاً' : '🔊 جاري القراءة'} (${cur} / ${TTS.chunks.length})</div>
      <div class="tts-btns">
        <button type="button" id="tts-rate-btn" title="تغيير سرعة القراءة">⚡ ${rateLbl}</button>
        <button type="button" id="tts-pause-btn">${TTS.paused ? '▶ استكمال' : '⏸ إيقاف مؤقت'}</button>
        <button type="button" id="tts-stop-btn" class="tts-stop">⏹ إيقاف</button>
      </div>`;
    bar.querySelector('#tts-stop-btn').onclick = () => stopSpeech(true);
    bar.querySelector('#tts-pause-btn').onclick = () => {
      if (!('speechSynthesis' in window)) return;
      if (TTS.paused) {
        TTS.paused = false;
        // Re-speak current chunk (more reliable on Android than speechSynthesis.resume())
        const sid = TTS.sessionId;
        speakChunk(sid);
      } else {
        TTS.paused = true;
        clearTimeout(TTS.watchdog);
        try { window.speechSynthesis.cancel(); } catch (e) {}
        renderTtsBar();
      }
    };
    bar.querySelector('#tts-rate-btn').onclick = () => {
      TTS.rate = TTS.rate <= 0.85 ? 0.95 : TTS.rate < 1.15 ? 1.18 : 0.80;
      store.set('tts_rate', TTS.rate);
      if (!TTS.paused && TTS.speaking) {
        try { window.speechSynthesis.cancel(); } catch (e) {}
        speakChunk(TTS.sessionId);
      } else {
        renderTtsBar();
      }
    };
  }

  function stopSpeech(showToastMsg) {
    TTS.sessionId++;
    TTS.speaking = false;
    TTS.paused = false;
    TTS.chunks = [];
    TTS.idx = 0;
    TTS.currentUtterance = null;
    clearTimeout(TTS.watchdog);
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
      toast('⚠️ لتشغيل الصوت العربي على الموبايل: افتح الإعدادات ← إمكانية الوصول ← تحويل النص إلى كلام ← واختر اللغة العربية (Google Speech).');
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
    const text = TTS.chunks[TTS.idx];
    const u = new SpeechSynthesisUtterance(text);
    const voice = pickArabicVoice();
    if (voice) {
      u.voice = voice;
      u.lang = voice.lang || 'ar-EG';
    } else {
      u.lang = 'ar-EG';
    }
    u.rate = TTS.rate;
    u.pitch = 1.0;
    u.volume = 1.0;

    // Keep reference to prevent Safari/Chrome GC bug dropping onend!
    TTS.currentUtterance = u;

    clearTimeout(TTS.watchdog);
    if (!TTS.startedAny) {
      TTS.watchdog = setTimeout(() => {
        if (sid === TTS.sessionId && !TTS.startedAny && !synth.speaking) {
          stopSpeech(false);
          showVoiceHelpToast();
        }
      }, 3200);
    }

    u.onstart = () => {
      if (sid !== TTS.sessionId) return;
      TTS.startedAny = true;
      clearTimeout(TTS.watchdog);
    };

    u.onend = () => {
      if (sid !== TTS.sessionId || TTS.paused) return;
      TTS.idx++;
      speakChunk(sid);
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
      // Try moving to next chunk on transient error
      TTS.idx++;
      if (TTS.idx < TTS.chunks.length) {
        setTimeout(() => speakChunk(sid), 120);
      } else {
        stopSpeech(false);
      }
    };

    try {
      synth.speak(u);
      // Chrome desktop/Android resume nudge if synth got stuck paused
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
    const cleanText = extractCleanSpeechText(sel);
    if (!cleanText) {
      if (typeof toast === 'function') toast('لا يوجد نص لقراءته هنا');
      return;
    }

    const synth = window.speechSynthesis;
    const wasActive = synth.speaking || synth.pending;

    // Reset state cleanly
    TTS.sessionId++;
    const sid = TTS.sessionId;
    TTS.chunks = splitIntoChunks(cleanText, 155);
    TTS.idx = 0;
    TTS.paused = false;
    TTS.speaking = true;
    TTS.startedAny = false;
    clearTimeout(TTS.watchdog);

    if (!TTS.chunks.length) return;

    if (wasActive) {
      try { synth.cancel(); } catch (e) {}
    }

    // Call speakChunk synchronously inside the user gesture for iOS Safari & Android Chrome compatibility
    speakChunk(sid);
  }

  // Override Actions.speak & Actions.stopspeak reliably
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
