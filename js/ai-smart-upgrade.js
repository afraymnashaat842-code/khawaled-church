/* =====================================================================
   ترقية المساعد الروحي الذكي — كنيسة الملاك ميخائيل والأنبا شنودة بخوالد القارة
   - مزامنة تلقائية مع بنك الأسئلة السحابي (Cloudflare D1) للأوفلاين بدون تحديث GitHub
   - حد يومي (5 أسئلة ذكاء اصطناعي يومياً) مع استثناء الإجابات من بنك الأسئلة
   - تنسيق الآيات والتعليقات + نسخ + مشاركة نص واتساب + كارت صورة احترافي للواتساب والحالات
   ===================================================================== */
(function () {
  'use strict';

  const WORKER_URL = 'https://khawaled-ai.afraymnashaat842.workers.dev';
  const DAILY_LIMIT = 5;
  const QUOTA_KEY = 'khawaled_ai_quota_v1';
  const SYNC_DATA_KEY = 'khawaled_synced_qa_v2';
  const SYNC_TS_KEY = 'khawaled_synced_qa_ts_v2';
  const CHURCH_NAME = 'كنيسة الملاك ميخائيل والأنبا شنودة';
  const CHURCH_SUB = 'بخوالد — القارة';
  const CHURCH_SIGNATURE = '\n\n✝ من تطبيق كنيسة الملاك ميخائيل والأنبا شنودة — بخوالد القارة';

  const origFetch = window.fetch.bind(window);
  const BASE_DB_COUNT = Array.isArray(window.QA_DB) ? window.QA_DB.length : 0;

  function getTodayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function normalizeAr(str) {
    return String(str || '')
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/[^\u0600-\u06FFa-zA-Z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function getQuota() {
    const today = getTodayKey();
    try {
      const raw = JSON.parse(localStorage.getItem(QUOTA_KEY) || '{}');
      if (raw.date === today && typeof raw.used === 'number') {
        return raw;
      }
    } catch (_) {}
    return { date: today, used: 0 };
  }

  function incrementQuota() {
    const q = getQuota();
    q.used = Math.min(DAILY_LIMIT, q.used + 1);
    try {
      localStorage.setItem(QUOTA_KEY, JSON.stringify(q));
    } catch (_) {}
    updateQuotaUI();
    return q;
  }

  function getRemainingQuota() {
    return Math.max(0, DAILY_LIMIT - getQuota().used);
  }

  // ---------- إدارة بنك الأسئلة الأوفلاين المتزامن ----------
  function getTargetDbArray() {
    if (!Array.isArray(window.QA_DB)) window.QA_DB = [];
    return window.QA_DB;
  }

  function loadSyncedItems() {
    try {
      const arr = JSON.parse(localStorage.getItem(SYNC_DATA_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveSyncedItems(items) {
    try {
      const trimmed = items.slice(-1000);
      localStorage.setItem(SYNC_DATA_KEY, JSON.stringify(trimmed));
    } catch (_) {}
  }

  function toDbEntry(item) {
    const qText = item.q || item.question || '';
    const aText = item.a || item.answer || '';
    const catText = item.cat || item.category || 'سؤال روحي';
    const words = normalizeAr(qText).split(' ').filter(function (w) { return w.length >= 2; });
    return {
      cat: catText,
      q: qText,
      tags: words,
      keywords: words,
      a: aText,
      ref: 'بنك أسئلة الكنيسة الذكي (مُحدَّث تلقائياً)'
    };
  }

  function mergeIntoMemoryDb(items) {
    const db = getTargetDbArray();
    if (!items || !items.length) return 0;
    const existing = new Set(db.map(function (x) {
      return normalizeAr(x.q || x.question || '');
    }));
    let added = 0;
    for (const item of items) {
      const norm = normalizeAr(item.q || item.question || '');
      if (!norm || existing.has(norm)) continue;
      db.push(toDbEntry(item));
      existing.add(norm);
      added++;
    }
    return added;
  }

  function addSingleLearnedItem(qText, aText, catText) {
    const norm = normalizeAr(qText);
    if (!norm || norm.length < 6 || !aText || aText.length < 20) return false;
    const synced = loadSyncedItems();
    const exists = synced.some(function (it) { return normalizeAr(it.q) === norm; });
    if (!exists) {
      const newItem = { q: qText, a: aText, cat: catText || 'سؤال روحي', ts: Date.now() };
      synced.push(newItem);
      saveSyncedItems(synced);
      const added = mergeIntoMemoryDb([newItem]);
      updateQuotaUI();
      return added > 0;
    }
    return false;
  }

  let syncInProgress = false;

  async function syncFromCloud(forceFull) {
    if (!navigator.onLine || syncInProgress) return 0;
    syncInProgress = true;
    try {
      const current = loadSyncedItems();
      const since = (forceFull || current.length === 0)
        ? 0
        : (Number(localStorage.getItem(SYNC_TS_KEY) || '0') || 0);

      const syncUrl = `${WORKER_URL}/sync?since=${since}&_t=${Date.now()}`;
      const res = await origFetch(syncUrl, { method: 'GET' });
      if (!res.ok) return 0;
      const data = await res.json();
      if (data && Array.isArray(data.items) && data.items.length > 0) {
        const existing = new Set(current.map(function (x) { return normalizeAr(x.q); }));
        let maxTs = since;
        for (const it of data.items) {
          if (it.ts && it.ts > maxTs) maxTs = it.ts;
          const norm = normalizeAr(it.q);
          if (norm && !existing.has(norm)) {
            current.push(it);
            existing.add(norm);
          }
        }
        saveSyncedItems(current);
        const added = mergeIntoMemoryDb(current);
        if (maxTs > since) {
          localStorage.setItem(SYNC_TS_KEY, String(maxTs));
        }
        updateQuotaUI();
        return added;
      }
      updateQuotaUI();
      return 0;
    } catch (_) {
      return 0;
    } finally {
      syncInProgress = false;
    }
  }

  mergeIntoMemoryDb(loadSyncedItems());
  setTimeout(function () { syncFromCloud(false); }, 800);
  window.addEventListener('online', function () { setTimeout(function () { syncFromCloud(false); }, 800); });

  // ---------- اعتراض طلبات المساعد الذكي ----------
  let lastMeta = { fromBank: false, savedNew: false, lastQuestion: '' };

  window.fetch = async function (input, init) {
    const url = typeof input === 'string' ? input : (input && input.url ? input.url : '');
    const method = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();

    if (url.startsWith(WORKER_URL) && method === 'POST') {
      let userMessage = '';
      try {
        if (init && typeof init.body === 'string') {
          const parsed = JSON.parse(init.body);
          userMessage = parsed.message || parsed.question || parsed.query || '';
        }
      } catch (_) {}

      if (getRemainingQuota() <= 0) {
        lastMeta = { fromBank: false, savedNew: false, lastQuestion: userMessage };
        throw new Error('استنفدت رصيدك اليومي (5/5 أسئلة ذكاء اصطناعي) — يتجدد غداً تلقائياً');
      }

      const response = await origFetch(input, init);
      if (!response.ok) return response;

      try {
        const cloned = response.clone();
        const data = await cloned.json();
        if (data && data.reply) {
          let addedNow = false;
          if (data.cached) {
            lastMeta = { fromBank: true, savedNew: false, lastQuestion: userMessage };
          } else {
            incrementQuota();
            if (data.saved === true && userMessage) {
              addedNow = addSingleLearnedItem(userMessage, data.reply, data.category || 'سؤال روحي');
            }
            lastMeta = { fromBank: false, savedNew: addedNow || data.saved === true, lastQuestion: userMessage };
          }
          if (data.cached && userMessage) {
            addSingleLearnedItem(userMessage, data.reply, data.category || 'سؤال روحي');
          }
          if (data.saved === true) {
            setTimeout(function () { syncFromCloud(false); }, 1200);
          }
        }
      } catch (_) {}

      return response;
    }

    return origFetch(input, init);
  };

  // ---------- تنسيقات CSS ----------
  function injectStyles() {
    if (document.getElementById('ai-smart-upgrade-css')) return;
    const style = document.createElement('style');
    style.id = 'ai-smart-upgrade-css';
    style.textContent = [
      '.ai-quota-strip {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 8px;',
      '  margin: 8px 0 12px;',
      '  padding: 8px 14px;',
      '  border-radius: 12px;',
      '  background: #4a0f1f;',
      '  border: 1.5px solid #e5c158;',
      '  font-size: 13px;',
      '  color: #fff6e0;',
      '  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.12);',
      '}',
      '.ai-quota-pill {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 6px;',
      '  font-weight: 700;',
      '}',
      '.ai-quota-pill.exhausted {',
      '  color: #ffd08a;',
      '}',
      '.ai-sync-btn {',
      '  border: 1px solid rgba(229, 193, 88, 0.7);',
      '  background: rgba(255, 246, 224, 0.12);',
      '  color: #fff6e0;',
      '  border-radius: 999px;',
      '  padding: 2px 9px;',
      '  font-family: inherit;',
      '  font-size: 11.5px;',
      '  font-weight: 700;',
      '  cursor: pointer;',
      '}',
      '.ai-sync-btn:hover {',
      '  background: rgba(229, 193, 88, 0.28);',
      '}',
      '.ai-saved-note {',
      '  display: inline-block;',
      '  margin-top: 6px;',
      '  font-size: 11.5px;',
      '  font-weight: 700;',
      '  color: #1b6e3c;',
      '  background: rgba(27, 110, 60, 0.10);',
      '  padding: 2px 9px;',
      '  border-radius: 999px;',
      '}',
      '.ai-verse-quote {',
      '  margin: 8px 0;',
      '  padding: 9px 13px;',
      '  border-right: 4px solid #c99b2e;',
      '  background: rgba(201, 155, 46, 0.12);',
      '  border-radius: 8px;',
      '  font-weight: 600;',
      '  line-height: 1.8;',
      '}',
      '.ai-msg-actions {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  gap: 8px;',
      '  margin-top: 10px;',
      '  padding-top: 8px;',
      '  border-top: 1px dashed rgba(120, 90, 60, 0.28);',
      '}',
      '.ai-act-btn {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 5px;',
      '  padding: 6px 12px;',
      '  border-radius: 999px;',
      '  border: 1px solid rgba(122, 28, 52, 0.32);',
      '  background: rgba(122, 28, 52, 0.08);',
      '  color: inherit;',
      '  font-family: inherit;',
      '  font-size: 12.5px;',
      '  font-weight: 700;',
      '  cursor: pointer;',
      '  transition: transform .12s ease, background .15s ease;',
      '}',
      '.ai-act-btn:hover {',
      '  background: rgba(122, 28, 52, 0.16);',
      '  transform: translateY(-1px);',
      '}',
      '.ai-act-btn.wa {',
      '  border-color: rgba(37, 211, 102, 0.55);',
      '  background: rgba(37, 211, 102, 0.14);',
      '}',
      '.ai-act-btn.wa:hover {',
      '  background: rgba(37, 211, 102, 0.25);',
      '}',
      '.ai-act-btn.card {',
      '  border-color: rgba(201, 155, 46, 0.78);',
      '  background: linear-gradient(135deg, rgba(201, 155, 46, 0.24), rgba(122, 28, 52, 0.12));',
      '}',
      '.ai-act-btn.card:hover {',
      '  background: linear-gradient(135deg, rgba(201, 155, 46, 0.38), rgba(122, 28, 52, 0.20));',
      '}',
      '.qa-card-modal-backdrop {',
      '  position: fixed;',
      '  inset: 0;',
      '  z-index: 12000;',
      '  background: rgba(18, 6, 12, 0.78);',
      '  backdrop-filter: blur(4px);',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  padding: 14px;',
      '  direction: rtl;',
      '}',
      '.qa-card-modal {',
      '  width: 100%;',
      '  max-width: 520px;',
      '  max-height: 92vh;',
      '  overflow-y: auto;',
      '  background: #2b0913;',
      '  color: #fff6e0;',
      '  border: 2px solid #e5c158;',
      '  border-radius: 18px;',
      '  padding: 16px;',
      '  box-shadow: 0 18px 48px rgba(0,0,0,0.55);',
      '  font-family: inherit;',
      '}',
      '.qa-card-modal-head {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  margin-bottom: 10px;',
      '}',
      '.qa-card-modal-title {',
      '  font-size: 16px;',
      '  font-weight: 800;',
      '  color: #f7e2a0;',
      '}',
      '.qa-card-close {',
      '  border: 1px solid rgba(247, 226, 160, 0.4);',
      '  background: rgba(255,255,255,0.08);',
      '  color: #fff6e0;',
      '  width: 32px;',
      '  height: 32px;',
      '  border-radius: 50%;',
      '  font-size: 16px;',
      '  cursor: pointer;',
      '}',
      '.qa-card-themes {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  gap: 8px;',
      '  margin-bottom: 12px;',
      '  justify-content: center;',
      '}',
      '.qa-theme-chip {',
      '  border: 1.5px solid rgba(229, 193, 88, 0.45);',
      '  background: rgba(255, 255, 255, 0.07);',
      '  color: #fff6e0;',
      '  border-radius: 999px;',
      '  padding: 5px 12px;',
      '  font-family: inherit;',
      '  font-size: 12.5px;',
      '  font-weight: 700;',
      '  cursor: pointer;',
      '}',
      '.qa-theme-chip.active {',
      '  background: #e5c158;',
      '  color: #3a0b18;',
      '  border-color: #fff6e0;',
      '}',
      '.qa-card-preview-wrap {',
      '  display: flex;',
      '  justify-content: center;',
      '  background: rgba(0,0,0,0.28);',
      '  border-radius: 12px;',
      '  padding: 8px;',
      '  margin-bottom: 12px;',
      '}',
      '.qa-card-preview-img {',
      '  max-width: 100%;',
      '  max-height: 55vh;',
      '  height: auto;',
      '  border-radius: 10px;',
      '  box-shadow: 0 8px 24px rgba(0,0,0,0.45);',
      '}',
      '.qa-card-btns {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  gap: 8px;',
      '  justify-content: center;',
      '}',
      '.qa-card-action {',
      '  flex: 1 1 150px;',
      '  padding: 10px 14px;',
      '  border-radius: 12px;',
      '  border: 0;',
      '  font-family: inherit;',
      '  font-size: 13.5px;',
      '  font-weight: 800;',
      '  cursor: pointer;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  gap: 6px;',
      '}',
      '.qa-card-action.primary {',
      '  background: linear-gradient(135deg, #25d366, #1da851);',
      '  color: #ffffff;',
      '}',
      '.qa-card-action.gold {',
      '  background: linear-gradient(135deg, #e5c158, #c99b2e);',
      '  color: #3a0b18;',
      '}',
      '.qa-card-hint {',
      '  text-align: center;',
      '  font-size: 11.5px;',
      '  color: rgba(255, 246, 224, 0.8);',
      '  margin-top: 8px;',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  // =====================================================================
  // مولّد كارت السؤال والإجابة للواتساب والحالات (Canvas 100% أوفلاين)
  // =====================================================================
  const CARD_THEMES = {
    royal: {
      name: '🍷 عنابي ملكي',
      bgTop: '#4f1022',
      bgMid: '#340915',
      bgBot: '#21050d',
      cardBg: 'rgba(255, 249, 236, 0.96)',
      qBoxBg: '#5a1328',
      qBoxBorder: '#e5c158',
      qTextColor: '#fff6e0',
      qLabelColor: '#f5d273',
      bodyTextColor: '#2a161b',
      verseBg: 'rgba(201, 155, 46, 0.14)',
      verseBorder: '#c99b2e',
      verseTextColor: '#5c1226',
      accentGold: '#e5c158',
      headerText: '#fff6e0',
      subHeaderText: '#f3d47a',
      footerText: '#f7e2a0'
    },
    parchment: {
      name: '📜 رقّ هادئ',
      bgTop: '#f6ecd7',
      bgMid: '#efe0c1',
      bgBot: '#e5d1a7',
      cardBg: '#fffdf7',
      qBoxBg: '#4a0f1f',
      qBoxBorder: '#c99b2e',
      qTextColor: '#fff6e0',
      qLabelColor: '#f5d273',
      bodyTextColor: '#2c181d',
      verseBg: 'rgba(74, 15, 31, 0.06)',
      verseBorder: '#7a1c34',
      verseTextColor: '#4a0f1f',
      accentGold: '#b3831e',
      headerText: '#4a0f1f',
      subHeaderText: '#7a1c34',
      footerText: '#4a0f1f'
    },
    navy: {
      name: '🌌 كحلي وذهبي',
      bgTop: '#141f38',
      bgMid: '#0e172a',
      bgBot: '#090f1d',
      cardBg: 'rgba(252, 248, 240, 0.96)',
      qBoxBg: '#1b2b4d',
      qBoxBorder: '#e5c158',
      qTextColor: '#ffffff',
      qLabelColor: '#f5d273',
      bodyTextColor: '#1b2434',
      verseBg: 'rgba(27, 43, 77, 0.08)',
      verseBorder: '#c99b2e',
      verseTextColor: '#162442',
      accentGold: '#e5c158',
      headerText: '#fff6e0',
      subHeaderText: '#f3d47a',
      footerText: '#f7e2a0'
    }
  };

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function drawCopticCross(ctx, cx, cy, size, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = size * 0.14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.lineTo(0, size);
    ctx.moveTo(-size, 0);
    ctx.lineTo(size, 0);
    ctx.stroke();
    const tipR = size * 0.11;
    const tips = [[0, -size], [0, size], [-size, 0], [size, 0]];
    for (const pt of tips) {
      ctx.beginPath();
      ctx.arc(pt[0], pt[1], tipR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = size * 0.08;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawCornerOrnament(ctx, x, y, sx, sy, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx, sy);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 42);
    ctx.lineTo(0, 0);
    ctx.lineTo(42, 0);
    ctx.moveTo(10, 32);
    ctx.lineTo(10, 10);
    ctx.lineTo(32, 10);
    ctx.stroke();
    ctx.restore();
  }

  function wrapArabicParagraph(ctx, text, maxWidth) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const lines = [];
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const test = current + ' ' + words[i];
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
    return lines;
  }

  function buildCardBlocks(rawAnswer, questionText) {
    let cleaned = String(rawAnswer || '')
      .replace(/^أهلاً بك يا[\s\S]{0,130}?القارة\.?\s*/u, '')
      .replace(/^مرحباً بك يا[\s\S]{0,130}?القارة\.?\s*/u, '')
      .replace(/\*\*/g, '')
      .replace(/\r/g, '')
      .trim();

    const normQ = normalizeAr(questionText);
    const rawLines = cleaned.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
    const blocks = [];
    for (let i = 0; i < rawLines.length; i++) {
      const line = rawLines[i];
      // تجنب تكرار السؤال لو ظهر في أول سطر داخل الإجابة
      if (i <= 1 && normQ && normalizeAr(line) === normQ) continue;
      const isVerse =
        line.startsWith('«') ||
        line.startsWith('"') ||
        line.startsWith('>') ||
        (line.includes('«') && line.includes('»'));
      const cleanLine = line.replace(/^>\s*/, '').replace(/^\*\s*/, '• ');
      blocks.push({ text: cleanLine, isVerse: isVerse });
    }
    return blocks;
  }

  function renderQACardCanvas(questionText, answerText, themeKey) {
    const theme = CARD_THEMES[themeKey] || CARD_THEMES.royal;
    const W = 1080;
    const PAD = 64;
    const INNER_W = W - PAD * 2;
    const rawFont = getComputedStyle(document.body).fontFamily || 'Tahoma, Arial, sans-serif';
    const baseFont = rawFont.split('"').join('').split("'").join('');
    const FONT_STACK = `${baseFont}, "Segoe UI", Tahoma, Arial, sans-serif`;

    const measureCanvas = document.createElement('canvas');
    const mctx = measureCanvas.getContext('2d');
    mctx.direction = 'rtl';

    const cleanQ = String(questionText || 'فائدة روحية من المساعد الذكي').trim();
    const blocks = buildCardBlocks(answerText, cleanQ);

    const totalChars = blocks.reduce(function (sum, b) { return sum + b.text.length; }, 0);
    let bodyFontSize = 31;
    let bodyLineHeight = 52;
    if (totalChars > 550) { bodyFontSize = 27; bodyLineHeight = 45; }
    if (totalChars > 900) { bodyFontSize = 24; bodyLineHeight = 40; }

    mctx.font = `800 34px ${FONT_STACK}`;
    const qLines = wrapArabicParagraph(mctx, cleanQ, INNER_W - 84).slice(0, 4);
    const qLineHeight = 52;
    const qBoxH = 56 + qLines.length * qLineHeight + 28;

    const maxBodyLines = 26;
    const laidOutBlocks = [];
    let usedLines = 0;
    let truncated = false;

    for (const blk of blocks) {
      if (usedLines >= maxBodyLines) {
        truncated = true;
        break;
      }
      const bFont = blk.isVerse
        ? `700 ${bodyFontSize}px ${FONT_STACK}`
        : `500 ${bodyFontSize}px ${FONT_STACK}`;
      mctx.font = bFont;
      const availW = blk.isVerse ? (INNER_W - 110) : (INNER_W - 84);
      let lines = wrapArabicParagraph(mctx, blk.text, availW);
      if (usedLines + lines.length > maxBodyLines) {
        const allow = Math.max(1, maxBodyLines - usedLines);
        lines = lines.slice(0, allow);
        lines[lines.length - 1] = lines[lines.length - 1].replace(/\s+\S*$/, '') + '…';
        truncated = true;
      }
      usedLines += lines.length;
      laidOutBlocks.push({ lines: lines, isVerse: blk.isVerse, font: bFont });
    }

    let bodyH = 44;
    for (const lb of laidOutBlocks) {
      if (lb.isVerse) {
        bodyH += lb.lines.length * bodyLineHeight + 34 + 16;
      } else {
        bodyH += lb.lines.length * bodyLineHeight + 16;
      }
    }
    if (truncated) bodyH += 36;
    bodyH += 24;

    const headerH = 215;
    const footerH = 128;
    const gapBetween = 26;
    const H = Math.max(1080, headerH + qBoxH + gapBetween + bodyH + footerH + 40);

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.direction = 'rtl';

    // 1) الخلفية المتدرجة
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, theme.bgTop);
    grad.addColorStop(0.55, theme.bgMid);
    grad.addColorStop(1, theme.bgBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(W / 2, 130, 20, W / 2, 130, 520);
    glow.addColorStop(0, 'rgba(229, 193, 88, 0.16)');
    glow.addColorStop(1, 'rgba(229, 193, 88, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, 650);

    // 2) الإطار الذهبي المزدوج والزخارف الركنية
    ctx.strokeStyle = theme.accentGold;
    ctx.lineWidth = 4;
    roundRectPath(ctx, 26, 26, W - 52, H - 52, 26);
    ctx.stroke();

    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, 38, 38, W - 76, H - 76, 20);
    ctx.stroke();
    ctx.globalAlpha = 1;

    drawCornerOrnament(ctx, 48, 48, 1, 1, theme.accentGold);
    drawCornerOrnament(ctx, W - 48, 48, -1, 1, theme.accentGold);
    drawCornerOrnament(ctx, 48, H - 48, 1, -1, theme.accentGold);
    drawCornerOrnament(ctx, W - 48, H - 48, -1, -1, theme.accentGold);

    // 3) الهيدر
    drawCopticCross(ctx, W / 2, 86, 26, theme.accentGold);

    ctx.textAlign = 'center';
    ctx.fillStyle = theme.headerText;
    ctx.font = `800 32px ${FONT_STACK}`;
    ctx.fillText(CHURCH_NAME, W / 2, 152);

    ctx.fillStyle = theme.subHeaderText;
    ctx.font = `700 22px ${FONT_STACK}`;
    ctx.fillText(`${CHURCH_SUB}  •  المساعد الروحي والكتابي الذكي`, W / 2, 188);

    ctx.strokeStyle = theme.accentGold;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 220, 212);
    ctx.lineTo(W / 2 + 220, 212);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // 4) صندوق السؤال
    let curY = headerH + 18;
    roundRectPath(ctx, PAD, curY, INNER_W, qBoxH, 20);
    ctx.fillStyle = theme.qBoxBg;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = theme.qBoxBorder;
    ctx.stroke();

    ctx.textAlign = 'right';
    ctx.fillStyle = theme.qLabelColor;
    ctx.font = `800 22px ${FONT_STACK}`;
    ctx.fillText('✦ السؤال:', W - PAD - 34, curY + 40);

    ctx.fillStyle = theme.qTextColor;
    ctx.font = `800 34px ${FONT_STACK}`;
    let qy = curY + 86;
    for (const line of qLines) {
      ctx.fillText(line, W - PAD - 34, qy);
      qy += qLineHeight;
    }

    // 5) صندوق الإجابة
    curY += qBoxH + gapBetween;
    const cardBottomMax = H - footerH - 16;
    const finalBodyH = Math.max(bodyH, cardBottomMax - curY);

    roundRectPath(ctx, PAD, curY, INNER_W, finalBodyH, 22);
    ctx.fillStyle = theme.cardBg;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = theme.accentGold;
    ctx.stroke();

    let ty = curY + 56;
    ctx.textAlign = 'right';

    for (const lb of laidOutBlocks) {
      if (lb.isVerse) {
        const boxH = lb.lines.length * bodyLineHeight + 24;
        const bx = PAD + 30;
        const bw = INNER_W - 60;
        roundRectPath(ctx, bx, ty - bodyFontSize - 6, bw, boxH, 12);
        ctx.fillStyle = theme.verseBg;
        ctx.fill();
        ctx.fillStyle = theme.verseBorder;
        roundRectPath(ctx, bx + bw - 8, ty - bodyFontSize - 6, 8, boxH, 4);
        ctx.fill();

        ctx.fillStyle = theme.verseTextColor;
        ctx.font = lb.font;
        for (const line of lb.lines) {
          ctx.fillText(line, bx + bw - 26, ty + 4);
          ty += bodyLineHeight;
        }
        ty += 24;
      } else {
        ctx.fillStyle = theme.bodyTextColor;
        ctx.font = lb.font;
        for (const line of lb.lines) {
          ctx.fillText(line, W - PAD - 36, ty);
          ty += bodyLineHeight;
        }
        ty += 14;
      }
    }

    if (truncated) {
      ctx.fillStyle = theme.verseTextColor;
      ctx.font = `700 22px ${FONT_STACK}`;
      ctx.fillText('اقرأ الإجابة كاملة داخل تطبيق الكنيسة ✝', W - PAD - 36, ty + 6);
    }

    // 6) الفوتر السفلي
    const footY = H - 72;
    ctx.textAlign = 'center';
    ctx.fillStyle = theme.footerText;
    ctx.font = `700 24px ${FONT_STACK}`;
    ctx.fillText(`✝  تطبيق ${CHURCH_NAME} — ${CHURCH_SUB}  ✝`, W / 2, footY);

    ctx.globalAlpha = 0.78;
    ctx.font = `600 19px ${FONT_STACK}`;
    ctx.fillText('المسيح قام — بالحقيقة قام', W / 2, footY + 34);
    ctx.globalAlpha = 1;

    return canvas;
  }

  function openQACardModal(questionText, answerText) {
    const existing = document.getElementById('qa-card-modal-backdrop');
    if (existing) existing.remove();

    let currentTheme = 'royal';
    let currentCanvas = null;

    const backdrop = document.createElement('div');
    backdrop.id = 'qa-card-modal-backdrop';
    backdrop.className = 'qa-card-modal-backdrop';

    const modal = document.createElement('div');
    modal.className = 'qa-card-modal';

    const head = document.createElement('div');
    head.className = 'qa-card-modal-head';
    head.innerHTML = '<div class="qa-card-modal-title">🖼️ كارت السؤال والإجابة للمشاركة</div>';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'qa-card-close';
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', function () { backdrop.remove(); });
    head.appendChild(closeBtn);

    const themesBar = document.createElement('div');
    themesBar.className = 'qa-card-themes';

    const previewWrap = document.createElement('div');
    previewWrap.className = 'qa-card-preview-wrap';
    const previewImg = document.createElement('img');
    previewImg.className = 'qa-card-preview-img';
    previewImg.alt = 'كارت السؤال والإجابة';
    previewWrap.appendChild(previewImg);

    function refreshPreview() {
      currentCanvas = renderQACardCanvas(questionText, answerText, currentTheme);
      previewImg.src = currentCanvas.toDataURL('image/png');
    }

    Object.keys(CARD_THEMES).forEach(function (key) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'qa-theme-chip' + (key === currentTheme ? ' active' : '');
      chip.textContent = CARD_THEMES[key].name;
      chip.addEventListener('click', function () {
        currentTheme = key;
        themesBar.querySelectorAll('.qa-theme-chip').forEach(function (c) { c.classList.remove('active'); });
        chip.classList.add('active');
        refreshPreview();
      });
      themesBar.appendChild(chip);
    });

    const btnsRow = document.createElement('div');
    btnsRow.className = 'qa-card-btns';

    const shareImgBtn = document.createElement('button');
    shareImgBtn.type = 'button';
    shareImgBtn.className = 'qa-card-action primary';
    shareImgBtn.textContent = '📤 مشاركة الكارت (واتساب / حالة)';

    const downloadBtn = document.createElement('button');
    downloadBtn.type = 'button';
    downloadBtn.className = 'qa-card-action gold';
    downloadBtn.textContent = '⬇️ حفظ الصورة على الجهاز';

    const hint = document.createElement('div');
    hint.className = 'qa-card-hint';
    hint.textContent = 'الكارت جاهز بدقة عالية للنشر المباشر في محادثات أو حالات الواتساب';

    function triggerDownload() {
      if (!currentCanvas) return;
      const a = document.createElement('a');
      a.download = `khawaled-qa-${Date.now()}.png`;
      a.href = currentCanvas.toDataURL('image/png');
      document.body.appendChild(a);
      a.click();
      a.remove();
    }

    downloadBtn.addEventListener('click', function () {
      triggerDownload();
      downloadBtn.textContent = '✅ تم حفظ الصورة';
      setTimeout(function () { downloadBtn.textContent = '⬇️ حفظ الصورة على الجهاز'; }, 2200);
    });

    shareImgBtn.addEventListener('click', function () {
      if (!currentCanvas) return;
      currentCanvas.toBlob(async function (blob) {
        if (!blob) {
          triggerDownload();
          return;
        }
        const file = new File([blob], 'khawaled-qa-card.png', { type: 'image/png' });
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              files: [file],
              title: questionText || CHURCH_NAME,
              text: `${questionText ? '❓ ' + questionText + '\n' : ''}✝ ${CHURCH_NAME} — ${CHURCH_SUB}`
            });
            return;
          } catch (err) {
            if (err && err.name === 'AbortError') return;
          }
        }
        triggerDownload();
        shareImgBtn.textContent = '✅ تم تحميل الصورة — ابعتها على واتساب';
        hint.textContent = 'على الكمبيوتر: تم تنزيل الكارت في التنزيلات (Downloads) لإرساله مباشرة على واتساب، وعلى الموبايل يفتح المشاركة المباشرة لواتساب والحالة.';
        setTimeout(function () { shareImgBtn.textContent = '📤 مشاركة الكارت (واتساب / حالة)'; }, 3200);
      }, 'image/png');
    });

    btnsRow.appendChild(shareImgBtn);
    btnsRow.appendChild(downloadBtn);

    modal.appendChild(head);
    modal.appendChild(themesBar);
    modal.appendChild(previewWrap);
    modal.appendChild(btnsRow);
    modal.appendChild(hint);
    backdrop.appendChild(modal);

    backdrop.addEventListener('click', function (ev) {
      if (ev.target === backdrop) backdrop.remove();
    });

    document.body.appendChild(backdrop);
    refreshPreview();
  }

  // ---------- واجهة شريط الرصيد وبنك الأوفلاين ----------
  function findBanner(view) {
    const candidates = view.querySelectorAll('div, header, section');
    let best = null;
    let bestLen = Infinity;
    for (const el of candidates) {
      if (el.id === 'ai-quota-strip') continue;
      const txt = el.textContent || '';
      if (
        txt.includes('المساعد الروحي والكتابي الذكي') &&
        txt.includes('محادثة جديدة') &&
        !txt.includes('إرسال') &&
        txt.length < bestLen
      ) {
        best = el;
        bestLen = txt.length;
      }
    }
    return best;
  }

  function updateQuotaUI() {
    const view = document.getElementById('view');
    if (!view) return;
    let strip = document.getElementById('ai-quota-strip');

    if (!strip) {
      const banner = findBanner(view);
      if (!banner) return;
      strip = document.createElement('div');
      strip.id = 'ai-quota-strip';
      strip.className = 'ai-quota-strip';
      banner.insertAdjacentElement('afterend', strip);
    }

    const db = getTargetDbArray();
    const totalDb = db.length;
    const cloudAdded = Math.max(0, totalDb - BASE_DB_COUNT);
    const rem = getRemainingQuota();
    const quotaText = rem > 0
      ? `✨ متبقي لك ${rem} من ${DAILY_LIMIT} أسئلة ذكاء اصطناعي اليوم`
      : '⏳ انتهى رصيد الذكاء الاصطناعي اليومي (يتجدد غداً — الأوفلاين يعمل بكفاءة)';

    const cloudBadge = cloudAdded > 0 ? ` (+${cloudAdded} سحابي)` : '';

    strip.innerHTML =
      `<span class="ai-quota-pill ${rem === 0 ? 'exhausted' : ''}">${quotaText}</span>` +
      `<span class="ai-quota-pill">📚 بنك الأوفلاين: ${totalDb} سؤال${cloudBadge} <button type="button" id="ai-manual-sync-btn" class="ai-sync-btn" title="مزامنة الأسئلة الجديدة من السحابة">🔄 مزامنة</button></span>`;

    const syncBtn = document.getElementById('ai-manual-sync-btn');
    if (syncBtn) {
      syncBtn.addEventListener('click', async function () {
        syncBtn.textContent = '⏳ جاري...';
        syncBtn.disabled = true;
        await syncFromCloud(true);
        const btnNow = document.getElementById('ai-manual-sync-btn');
        if (btnNow) {
          btnNow.textContent = '✅ مُحدَّث';
          setTimeout(function () {
            const b2 = document.getElementById('ai-manual-sync-btn');
            if (b2) { b2.textContent = '🔄 مزامنة'; b2.disabled = false; }
          }, 1500);
        }
      });
    }
  }

  // ---------- استخراج السؤال والإجابة وتنسيق الفقاعة ----------
  function formatElementHtmlSafely(el) {
    if (!el || el.querySelector('button, a, input, textarea')) return;
    const html = el.innerHTML;
    if (!html.includes('&gt;') && html.indexOf('*') === -1) return;

    const lines = html.split(/<br\s*\/?>|\n/gi);
    let changed = false;
    const out = lines.map(function (line) {
      let s = line;
      const qm = s.match(/^\s*&gt;\s*(.+)$/);
      if (qm) {
        changed = true;
        s = `<div class="ai-verse-quote">${qm[1].trim()}</div>`;
      }
      const bolded = s.replace(/(^|[\s(>])\*([^*\n<>]{2,120})\*/g, '$1<strong>$2</strong>');
      if (bolded !== s) {
        changed = true;
        s = bolded;
      }
      return s;
    });

    if (changed) {
      el.innerHTML = out.join('<br>').replace(/(<br>)+(<div class="ai-verse-quote">)/g, '$2').replace(/(<\/div>)(<br>)+/g, '$1');
    }
  }

  function extractCleanText(bubble) {
    const clone = bubble.cloneNode(true);
    clone.querySelectorAll('.ai-msg-actions, .ai-saved-note, button').forEach(function (n) { n.remove(); });
    clone.querySelectorAll('br').forEach(function (br) { br.replaceWith('\n'); });
    clone.querySelectorAll('div, p, li').forEach(function (blk) { blk.append('\n'); });
    return (clone.textContent || '')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
      .replace(/^(?:✨\s*ذكاء اصطناعي أرثوذكسي مباشر|📚\s*بنك أسئلة الكنيسة الذكي[^\n]*|وضع الأوفلاين[^\n]*)\s*/u, '')
      .trim();
  }

  function isBotBadgeText(txt) {
    return (
      txt.includes('ذكاء اصطناعي أرثوذكسي مباشر') ||
      txt.includes('وضع الأوفلاين') ||
      txt.includes('بنك أسئلة الكنيسة الذكي')
    );
  }

  function countBotBadges(el) {
    let count = 0;
    const spans = el.querySelectorAll('div, span');
    for (const s of spans) {
      if (s.children.length > 0) continue;
      if (isBotBadgeText((s.textContent || '').trim())) count++;
    }
    return count;
  }

  function findQuestionForBubble(bubble) {
    // 1) البحث أولاً عن رسالة المستخدم السابقة مباشرة لفقاعة هذا الرد
    let node = bubble;
    for (let depth = 0; depth < 3 && node; depth++) {
      let prev = node.previousElementSibling;
      while (prev) {
        const txt = (prev.textContent || '').trim();
        if (txt && txt.length >= 3 && txt.length <= 300 && !isBotBadgeText(txt) && !prev.querySelector('.ai-msg-actions')) {
          return txt;
        }
        prev = prev.previousElementSibling;
      }
      node = node.parentElement;
    }

    // 2) السؤال المخزن وقت الإرسال إن وُجد
    if (bubble.dataset.aiQuestion) return bubble.dataset.aiQuestion;

    // 3) لو رد أوفلاين جواه عنوان السؤال بالـ bold
    const strong = bubble.querySelector('strong, b, h3, h4');
    if (strong) {
      const st = (strong.textContent || '').trim();
      if (st.length >= 6 && st.length <= 160) return st;
    }

    return lastMeta.lastQuestion || 'فائدة روحية من المساعد الذكي';
  }

  function polishBubble(bubble) {
    if (!bubble || bubble.dataset.aiPolished === '1') return;
    bubble.dataset.aiPolished = '1';

    if (lastMeta.lastQuestion) {
      bubble.dataset.aiQuestion = lastMeta.lastQuestion;
    }

    if (lastMeta.fromBank) {
      const badges = bubble.querySelectorAll('span, div');
      for (const b of badges) {
        if (b.children.length === 0 && b.textContent && b.textContent.includes('ذكاء اصطناعي أرثوذكسي مباشر')) {
          b.textContent = '📚 بنك أسئلة الكنيسة الذكي (بدون خصم من رصيدك)';
          break;
        }
      }
      lastMeta.fromBank = false;
    }

    if (!bubble.querySelector('button, a')) {
      formatElementHtmlSafely(bubble);
    } else {
      bubble.querySelectorAll('div, p').forEach(function (child) {
        formatElementHtmlSafely(child);
      });
    }

    if (lastMeta.savedNew && !bubble.querySelector('.ai-saved-note')) {
      const note = document.createElement('div');
      note.className = 'ai-saved-note';
      note.textContent = '💾 تم حفظ السؤال تلقائياً في بنك الأوفلاين لجميع المستخدمين';
      bubble.appendChild(note);
      lastMeta.savedNew = false;
    }

    if (!bubble.querySelector('.ai-msg-actions')) {
      const actions = document.createElement('div');
      actions.className = 'ai-msg-actions';

      const cardBtn = document.createElement('button');
      cardBtn.type = 'button';
      cardBtn.className = 'ai-act-btn card';
      cardBtn.textContent = '🖼️ كارت للمشاركة';

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'ai-act-btn';
      copyBtn.textContent = '📋 نسخ الإجابة';

      const waBtn = document.createElement('button');
      waBtn.type = 'button';
      waBtn.className = 'ai-act-btn wa';
      waBtn.textContent = '💬 مشاركة واتساب';

      cardBtn.addEventListener('click', function () {
        const qText = findQuestionForBubble(bubble);
        const aText = extractCleanText(bubble);
        openQACardModal(qText, aText);
      });

      copyBtn.addEventListener('click', async function () {
        const qText = findQuestionForBubble(bubble);
        const aText = extractCleanText(bubble);
        const prefix = (qText && qText !== 'فائدة روحية من المساعد الذكي') ? `❓ ${qText}\n\n` : '';
        const text = prefix + aText + CHURCH_SIGNATURE;
        try {
          await navigator.clipboard.writeText(text);
          copyBtn.textContent = '✅ تم النسخ';
        } catch (_) {
          const ta = document.createElement('textarea');
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
          copyBtn.textContent = '✅ تم النسخ';
        }
        setTimeout(function () { copyBtn.textContent = '📋 نسخ الإجابة'; }, 2000);
      });

      waBtn.addEventListener('click', function () {
        const qText = findQuestionForBubble(bubble);
        const aText = extractCleanText(bubble);
        const prefix = (qText && qText !== 'فائدة روحية من المساعد الذكي') ? `❓ *${qText}*\n\n` : '';
        const text = prefix + aText + CHURCH_SIGNATURE;
        window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener,noreferrer');
      });

      actions.appendChild(cardBtn);
      actions.appendChild(copyBtn);
      actions.appendChild(waBtn);
      bubble.appendChild(actions);
    }
  }

  let syncTriggeredOnView = false;

  function scanAndEnhanceView() {
    const view = document.getElementById('view');
    if (!view) return;
    if (!(view.textContent || '').includes('المساعد الروحي والكتابي الذكي')) return;

    injectStyles();
    updateQuotaUI();

    if (!syncTriggeredOnView) {
      syncTriggeredOnView = true;
      syncFromCloud(false);
    }

    const allEls = view.querySelectorAll('div, span');
    for (const el of allEls) {
      if (el.children.length > 0) continue;
      const t = (el.textContent || '').trim();
      if (isBotBadgeText(t)) {
        let bubble = el.parentElement;
        while (bubble && bubble !== view) {
          if (bubble.querySelector('input, textarea')) break;
          if (countBotBadges(bubble) > 1) break;
          const bLen = (bubble.textContent || '').trim().length;
          if (bLen > t.length + 12) {
            polishBubble(bubble);
            break;
          }
          bubble = bubble.parentElement;
        }
      }
    }
  }

  function initObserver() {
    const view = document.getElementById('view');
    if (!view) {
      setTimeout(initObserver, 300);
      return;
    }
    let timer = null;
    const obs = new MutationObserver(function () {
      clearTimeout(timer);
      timer = setTimeout(scanAndEnhanceView, 120);
    });
    obs.observe(view, { childList: true, subtree: true });
    scanAndEnhanceView();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initObserver);
  } else {
    initObserver();
  }
})();
