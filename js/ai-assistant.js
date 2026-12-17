/* ============================================================
   ai-assistant.js — المساعد الروحي والكتابي الذكي (هجين: Gemini AI أونلاين + أوفلاين ١٠٠٪)
   ============================================================ */
(function () {
  const WORKER_URL = 'https://khawaled-ai.afraymnashaat842.workers.dev';
  const HISTORY_KEY = 'khawaled_ai_chat_history_v2';
  const MAX_HISTORY = 80;

  const STOP = new Set([
    'هل','ما','ماهو','ماهي','كيف','لماذا','ليه','ازاي','امتى','متى','فين','اين',
    'في','من','على','الي','إلى','عن','مع','او','أو','و','ان','أن','انا','أنا','هو','هي',
    'التي','الذي','هذا','هذه','ذلك','تلك','يا','كل','بعد','قبل','بين','جدا','جداً',
    'ممكن','عايز','اريد','هات','اعطيني','اديني','قولي','قلي'
  ]);

  const SYNONYMS = {
    'صيام': 'صوم', 'بنصوم': 'صوم', 'نصوم': 'صوم', 'اصوم': 'صوم',
    'بنصلي': 'صلاة', 'نصلي': 'صلاة', 'اصلي': 'صلاة', 'الصلوات': 'صلاة',
    'العذرا': 'العذراء', 'العدرا': 'العذراء', 'ستنا': 'العذراء',
    'ترنيمة': 'ترانيم',
    'ابونا': 'الكاهن', 'الاب': 'الكاهن', 'القسيس': 'الكاهن',
    'اتعمد': 'المعمودية', 'تعميد': 'المعمودية', 'المعموديه': 'المعمودية',
    'اتناول': 'التناول', 'تتناول': 'التناول', 'القداس': 'قداس',
  };

  function loadHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  }

  function saveHistory(arr) {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(arr.slice(-MAX_HISTORY))); } catch {}
  }

  function norm(s) {
    return String(s || '')
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/[^\u0621-\u064Aa-zA-Z0-9\s]/g, ' ')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  function tokenize(s) {
    const words = norm(s).split(' ').filter(w => w.length >= 2 && !STOP.has(w));
    const expanded = [];
    for (const w of words) {
      expanded.push(w);
      if (w.startsWith('ال') && w.length > 4) expanded.push(w.slice(2));
      if (SYNONYMS[w]) expanded.push(norm(SYNONYMS[w]));
    }
    return [...new Set(expanded)];
  }

  function isAskingForVerse(nq) {
    return /\b(ايه|ايات|مزمور|تعزيه|معزيه|تعزيني|شاهد)\b/.test(nq);
  }

  function searchQA(query) {
    const db = window.QA_DB || [];
    const nq = norm(query);
    const verseReq = isAskingForVerse(nq);
    const ignore = new Set(['لحن', 'الحان', 'الالحان']);
    if (verseReq) {
      ignore.add('ايه'); ignore.add('ايات'); ignore.add('انجيل'); ignore.add('الانجيل');
      ignore.add('الكتاب'); ignore.add('المقدس');
    }
    const qToks = tokenize(query).filter(t => !ignore.has(t));
    if (!qToks.length) return [];

    const scored = db.map(item => {
      const nTitle = norm(item.q);
      const nTags = norm((item.tags || []).join(' '));
      const nAns = norm(item.a);
      const nCat = norm(item.cat || '');
      let score = 0;

      if (nq.length >= 4 && nTitle.includes(nq)) score += 12;
      for (const tok of qToks) {
        if (nTitle.includes(tok)) score += 4.5;
        if (nTags.includes(tok)) score += 4.0;
        if (nCat.includes(tok)) score += 2.0;
        if (nAns.includes(tok)) score += 1.2;
      }
      const matchedCount = qToks.filter(t => nTitle.includes(t) || nTags.includes(t) || nAns.includes(t)).length;
      score += (matchedCount / qToks.length) * 5;
      return { item, score, matchedCount };
    });

    const minScore = verseReq ? 9.5 : 6.5;
    return scored
      .filter(x => x.score >= minScore && x.matchedCount >= 1)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
  }

  function searchMoods(query) {
    const moods = window.BIBLE_MOODS || [];
    const nq = norm(query);
    const qToks = tokenize(query);
    const hits = [];
    for (const m of moods) {
      let s = 0;
      for (const k of m.keys) {
        const nk = norm(k);
        if (nq.includes(nk) || qToks.includes(nk)) s += 5;
      }
      if (s > 0) hits.push({ mood: m, score: s });
    }
    if (!hits.length && isAskingForVerse(nq) && moods.length) {
      return [{ mood: moods[0], score: 3 }];
    }
    return hits.sort((a, b) => b.score - a.score).slice(0, 2);
  }

  function searchHymns(query) {
    const idx = window.OSAMA_HYMNS_INDEX || [];
    const nq = norm(query);
    const wantsHymn = /لحن|الحان|مرد|توزيع|ذكصولوج|ابصال|موسم|كيهك|نيروز|غطاس|شعانين|بصخ|خماسين|تسبح|اجيوس|طاي شوري|ابؤرو|ناقوس|ارباع|هيتين|ابركسيس/.test(nq);
    if (!wantsHymn || !idx.length) return [];

    const rawToks = norm(query).split(' ').filter(w => w.length >= 2 && !STOP.has(w) && !['لحن','الحان','الالحان','فين','عايز','ممكن'].includes(w));
    if (!rawToks.length) return [];

    const scored = [];
    for (const meta of idx) {
      const mNorm = norm(meta.short + ' ' + meta.title);
      if (rawToks.some(t => mNorm.includes(t))) {
        scored.push({ score: 8, title: `${meta.icon} ${meta.title}`, href: `#/hazzat/${meta.id}`, tag: meta.short });
      }
      (meta.titles || []).forEach((t, i) => {
        const nt = norm(t);
        let hits = 0;
        for (const tk of rawToks) {
          const base = tk.startsWith('ال') && tk.length > 4 ? tk.slice(2) : tk;
          if (nt.includes(tk) || nt.includes(base)) hits++;
        }
        if (hits > 0 && (hits / rawToks.length) >= 0.5) {
          scored.push({
            score: hits * 5 + (hits / rawToks.length) * 6,
            title: t,
            href: `#/hazzat/${meta.id}/${i}`,
            tag: `${meta.icon} ${meta.short}`
          });
        }
      });
    }
    return scored.sort((a, b) => b.score - a.score).slice(0, 6);
  }

  function renderHymnsBlock(hymnHits) {
    if (!hymnHits.length) return '';
    return `
      <div class="ai-hymns-card">
        <div style="font-weight:800;color:#5c1327;margin-bottom:6px">🎶 روابط مباشرة من موسوعة الألحان:</div>
        ${hymnHits.map(h => `<a class="ai-hymn-link" href="${h.href}"><span>${esc(h.title)}</span><small>${esc(h.tag)}</small></a>`).join('')}
      </div>`;
  }

  function formatAiText(text) {
    let safe = esc(text || '');
    safe = safe.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    safe = safe.replace(/\n/g, '<br>');
    return safe;
  }

  function buildOfflineReplyHtml(query, reasonBadge) {
    const nq = norm(query);
    const verseReq = isAskingForVerse(nq);
    const qaHits = searchQA(query);
    const moodHits = searchMoods(query);
    const hymnHits = searchHymns(query);

    let parts = [];
    if (reasonBadge) {
      parts.push(`<div class="ai-mode-badge offline">📴 ${esc(reasonBadge)}</div>`);
    }
    if (hymnHits.length) parts.push(renderHymnsBlock(hymnHits));

    if (!qaHits.length && !moodHits.length && !hymnHits.length) {
      parts.push(`
        <div>لم أجد إجابة مطابقة في وضع الأوفلاين. عند توفر الإنترنت سيرد عليك الذكاء الاصطناعي فوراً، أو يمكنك البحث في <a href="#/bible" style="font-weight:700;color:#7a1830">📖 الكتاب المقدس</a> أو <a href="#/hazzat" style="font-weight:700;color:#7a1830">🎶 موسوعة الألحان</a>.</div>`);
      return parts.join('');
    }

    const renderVerses = () => {
      if (!moodHits.length) return;
      const m = moodHits[0].mood;
      parts.push(`
        <div class="ai-verse-card">
          <div style="font-weight:800;color:#5c1327;margin-bottom:6px">📖 آيات من الكتاب المقدس لـ (${esc(m.topic)}):</div>
          ${m.verses.map(([ref, txt]) => `
            <div class="ai-v-item">
              <div>«${esc(txt)}»</div>
              <small>— ${esc(ref)}</small>
            </div>`).join('')}
          <div style="margin-top:6px"><a href="#/bible" style="font-size:12.5px;font-weight:800;color:#7a1830;text-decoration:none">📖 فتح الكتاب المقدس كاملاً ◀</a></div>
        </div>`);
    };

    const renderQA = () => {
      if (!qaHits.length) return;
      const top = qaHits[0].item;
      parts.push(`
        <div class="ai-ans-card">
          <div class="ai-cat-tag">✝️ ${esc(top.cat)}</div>
          <div class="ai-q-echo">${esc(top.q)}</div>
          <div class="ai-ans-body">${esc(top.a)}</div>
          ${top.ref ? `<div class="ai-ref">📖 الشاهد / المرجع: ${esc(top.ref)}</div>` : ''}
        </div>`);
    };

    if (verseReq) { renderVerses(); renderQA(); }
    else { renderQA(); renderVerses(); }
    return parts.join('');
  }

  async function askSmartAssistant(query, historyArr) {
    const hymnHits = searchHymns(query);

    if (!navigator.onLine || !WORKER_URL) {
      return {
        html: buildOfflineReplyHtml(query, 'وضع الأوفلاين (بدون إنترنت)'),
        plain: query,
      };
    }

    try {
      // إرسال آخر 6 رسائل كسياق للمحادثة
      const recent = [];
      for (const m of historyArr.slice(-8)) {
        const txt = m.plain || (m.role === 'user' ? m.content : '');
        if (!txt) continue;
        const r = m.role === 'user' ? 'user' : 'model';
        if (recent.length && recent[recent.length - 1].role === r) continue;
        recent.push({ role: r, text: txt });
      }
      if (recent.length && recent[recent.length - 1].role === 'user') recent.pop();

      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 18000);
      const res = await fetch(WORKER_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify({ message: query, history: recent }),
        signal: ctrl.signal,
      });
      clearTimeout(timer);

      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (!data || !data.reply) throw new Error('Empty reply');

      const hymnsHtml = renderHymnsBlock(hymnHits);
      const html = `
        <div class="ai-mode-badge online">✨ ذكاء اصطناعي أرثوذكسي مباشر</div>
        ${hymnsHtml}
        <div class="ai-ans-body">${formatAiText(data.reply)}</div>`;
      return { html, plain: data.reply };
    } catch (e) {
      const errMsg = (e && e.message) ? e.message : String(e || 'error');
      return {
        html: buildOfflineReplyHtml(query, 'وضع الأوفلاين التلقائي — ' + errMsg),
        plain: '',
      };
    }
  }

  const QUICK_PROMPTS = [
    'هات آية عن الإخلاص والأمانة من الإنجيل',
    'هات آية معزية من الإنجيل',
    'لماذا نصوم يومي الأربعاء والجمعة؟',
    'ما هي أسرار الكنيسة السبعة؟',
    'كيف أعرف مشيئة الله في قرار مهم؟',
    'لحن أرباع الناقوس',
  ];

  Views.assistant = () => {
    const isOnline = navigator.onLine;
    return {
      title: 'المساعد الروحي والكتابي الذكي',
      html: `
        <style>
          .ai-wrap{display:flex;flex-direction:column;gap:10px;max-width:860px;margin:0 auto;text-align:right}
          .ai-head{background:linear-gradient(135deg,#4a0f1f,#2a0712);color:#fff6e0;padding:14px 16px;border-radius:14px;border:1.5px solid #d4af37;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;text-align:right}
          .ai-head h2{margin:0 0 4px;font-size:18px;color:#f7e2a0}
          .ai-head p{margin:0;font-size:13px;opacity:.92}
          .ai-clear-btn{appearance:none;border:1px solid #e5c158;background:rgba(255,255,255,.1);color:#fff6e0;padding:7px 12px;border-radius:10px;font-family:inherit;font-size:12.5px;font-weight:700;cursor:pointer}
          .ai-clear-btn:hover{background:rgba(212,175,55,.25)}
          .ai-chips{display:flex;gap:6px;flex-wrap:wrap}
          .ai-sug-chip{appearance:none;border:1px solid #d8c59e;background:#fcf8ef;color:#4a0f1f;border-radius:20px;padding:6px 11px;font-family:inherit;font-size:12.5px;font-weight:700;cursor:pointer;text-align:right}
          .ai-sug-chip:hover{background:#f3e6c8}
          .ai-chat{background:var(--card,#fff);border:1px solid var(--line,#e2d5be);border-radius:14px;padding:12px;min-height:300px;max-height:56vh;overflow-y:auto;display:flex;flex-direction:column;gap:10px;text-align:right}
          .ai-msg{max-width:92%;padding:10px 13px;border-radius:14px;line-height:1.75;font-size:14.5px;text-align:right}
          .ai-msg.user{align-self:flex-start;background:#4a0f1f;color:#fff6e0;border-bottom-right-radius:4px}
          .ai-msg.bot{align-self:flex-end;background:#faf6ed;color:#241510;border:1px solid #e7dac0;border-bottom-left-radius:4px;width:96%}
          .ai-mode-badge{display:inline-block;font-size:11px;font-weight:800;padding:2px 8px;border-radius:8px;margin-bottom:6px}
          .ai-mode-badge.online{background:#e7f6ec;color:#146c35;border:1px solid #b7e4c7}
          .ai-mode-badge.offline{background:#f4eee1;color:#7a5200;border:1px solid #e2cfa0}
          .ai-cat-tag{display:inline-block;font-size:11.5px;font-weight:800;background:#4a0f1f;color:#f7e2a0;padding:2px 8px;border-radius:8px;margin-bottom:5px}
          .ai-q-echo{font-weight:800;color:#4a0f1f;margin-bottom:5px;font-size:15px}
          .ai-ans-body{font-size:14.5px;line-height:1.85}
          .ai-ref{margin-top:7px;font-size:12.5px;font-weight:700;color:#7a5200;background:rgba(212,175,55,.15);padding:4px 8px;border-radius:8px;display:inline-block}
          .ai-verse-card,.ai-hymns-card{margin-top:6px;margin-bottom:6px;background:#fff;border:1px solid #e5d6b5;border-right:4px solid #d4af37;border-radius:10px;padding:9px 11px;text-align:right}
          .ai-v-item{padding:5px 0;border-bottom:1px dashed #eee}
          .ai-v-item:last-child{border-bottom:0}
          .ai-v-item small{color:#7a5200;font-weight:700}
          .ai-hymn-link{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 10px;border-radius:8px;background:#fcf8ef;border:1px solid #eadcc0;text-decoration:none;color:#2a0712;font-weight:700;font-size:13.5px;margin-top:5px}
          .ai-hymn-link:hover{background:#f3e6c8}
          .ai-form{display:flex;gap:8px}
          .ai-form input{flex:1;padding:11px 13px;border-radius:12px;border:1.5px solid #d4af37;font-family:inherit;font-size:14.5px;text-align:right}
          .ai-form button{padding:10px 18px;border-radius:12px;border:0;background:#4a0f1f;color:#f7e2a0;font-family:inherit;font-weight:800;font-size:14.5px;cursor:pointer}
          .ai-form button:disabled{opacity:.6;cursor:wait}
        </style>
        <div class="ai-wrap">
          <div class="ai-head">
            <div>
              <h2>🤖 المساعد الروحي والكتابي الذكي ${isOnline ? '✨' : '📴'}</h2>
              <p>يعمل بذكاء اصطناعي أرثوذكسي مباشر عند وجود الإنترنت، ويحوّل تلقائياً للأوفلاين بدون إنترنت — ومحادثاتك محفوظة دائماً.</p>
            </div>
            <button type="button" class="ai-clear-btn" id="ai-clear-btn">🗑️ محادثة جديدة</button>
          </div>
          <div class="ai-chips" id="ai-quick-chips">
            ${QUICK_PROMPTS.map(q => `<button type="button" class="ai-sug-chip" data-q="${esc(q)}">${esc(q)}</button>`).join('')}
          </div>
          <div class="ai-chat" id="ai-chat"></div>
          <form class="ai-form" id="ai-form">
            <input type="text" id="ai-input" placeholder="اسأل أي سؤال روحي أو كتابي أو اطلب آية عن أي موضوع..." autocomplete="off" />
            <button type="submit" id="ai-send-btn">إرسال ◀</button>
          </form>
        </div>`,
      after: () => {
        const chat = document.getElementById('ai-chat');
        const form = document.getElementById('ai-form');
        const inp = document.getElementById('ai-input');
        const sendBtn = document.getElementById('ai-send-btn');
        const clearBtn = document.getElementById('ai-clear-btn');

        let history = loadHistory();
        let busy = false;

        function appendMsgToDOM(role, content) {
          const el = document.createElement('div');
          el.className = 'ai-msg ' + role;
          if (role === 'user') el.textContent = content;
          else el.innerHTML = content;
          chat.appendChild(el);
          return el;
        }

        function renderAllHistory() {
          chat.innerHTML = '';
          appendMsgToDOM('bot', '✝️ سلام ونعمة! أنا مساعدك الروحي والكتابي الذكي. اسألني أي سؤال في الكتاب المقدس أو العقيدة أو الطقوس أو اطلب آية عن أي موضوع، ومحادثتنا محفوظة دائماً.');
          for (const m of history) appendMsgToDOM(m.role, m.content);
          chat.scrollTop = chat.scrollHeight;
        }

        async function ask(q) {
          const text = String(q || '').trim();
          if (!text || busy) return;
          busy = true;
          sendBtn.disabled = true;

          appendMsgToDOM('user', text);
          const loadingEl = appendMsgToDOM('bot', '⏳ جاري التفكير والبحث في الكتاب المقدس...');
          chat.scrollTop = chat.scrollHeight;

          const res = await askSmartAssistant(text, history);
          loadingEl.innerHTML = res.html;

          history.push({ role: 'user', content: text, plain: text });
          history.push({ role: 'bot', content: res.html, plain: res.plain });
          saveHistory(history);

          busy = false;
          sendBtn.disabled = false;
          chat.scrollTop = chat.scrollHeight;
        }

        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const v = inp.value;
          inp.value = '';
          ask(v);
        });

        clearBtn.addEventListener('click', () => {
          history = [];
          saveHistory(history);
          renderAllHistory();
        });

        document.querySelectorAll('#ai-quick-chips .ai-sug-chip').forEach(btn => {
          btn.addEventListener('click', () => ask(btn.dataset.q));
        });

        renderAllHistory();
      },
    };
  };

  function wireAssistantLinks() {
    const hash = location.hash || '#/home';
    if (!document.querySelector('a.ai-nav-link[href="#/assistant"]')) {
      const sidebar = document.querySelector('aside, .sidebar, nav');
      if (sidebar) {
        const navContainer = sidebar.querySelector('nav') || sidebar;
        const refLink = navContainer.querySelector('a[href="#/hazzat"]') || navContainer.querySelector('a[href="#/bible"]');
        if (refLink) {
          const a = document.createElement('a');
          a.href = '#/assistant';
          const baseCls = (refLink.className || '').replace(/\b(on|active)\b/g, '').trim();
          a.className = (baseCls ? baseCls + ' ' : '') + 'pro-nav-link ai-nav-link';
          a.innerHTML = '<span class="ic">🤖</span><span>المساعد الروحي الذكي</span>';
          refLink.insertAdjacentElement('afterend', a);
        }
      }
    }
    if (hash === '' || hash === '#' || hash === '#/' || hash.startsWith('#/home')) {
      const g4 = document.querySelector('.grid.g4');
      if (g4 && !g4.querySelector('a[href="#/assistant"]')) {
        const a = document.createElement('a');
        a.className = 'tile';
        a.href = '#/assistant';
        a.innerHTML = '<span class="ic">🤖</span><b>المساعد الروحي الذكي</b><small>ذكاء اصطناعي + أوفلاين</small>';
        g4.insertAdjacentElement('afterbegin', a);
      }
    }
  }

  let t = null;
  const sched = () => { clearTimeout(t); t = setTimeout(wireAssistantLinks, 60); };
  sched();
  document.addEventListener('DOMContentLoaded', sched);
  window.addEventListener('hashchange', sched);
  window.addEventListener('load', () => {
    sched();
    const target = document.getElementById('view') || document.querySelector('main') || document.body;
    if (target && typeof MutationObserver !== 'undefined') {
      new MutationObserver(sched).observe(target, { childList: true, subtree: false });
    }
  });
})();
