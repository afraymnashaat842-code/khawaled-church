/* ============================================================
   view-prayers.js - الأجبية الكاملة + الصلوات والأدعية + الألحان والترانيم
   ============================================================ */
function parseTrackerKey(k) {
  const m = String(k || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  return { y, m: mo, d, dayNum: Math.floor(Date.UTC(y, mo - 1, d) / 86400000) };
}

function calcAgpeyaStats() {
  const all = store.get('tracker', {});
  const totalH = AGPEYA_HOURS.length || 7;
  const activeDayNums = new Set();
  let totalPrayers = 0;
  let perfectDays = 0;

  for (const [k, rec] of Object.entries(all)) {
    if (!rec || typeof rec !== 'object') continue;
    const p = parseTrackerKey(k);
    if (!p) continue;
    const n = AGPEYA_HOURS.filter(h => rec[h.id]).length;
    if (n > 0) {
      activeDayNums.add(p.dayNum);
      totalPrayers += n;
      if (n >= totalH) perfectDays++;
    }
  }

  // الاستريك الحالي — مفتوح إلى ما لا نهاية بدون سقف ٣٦٥ يوماً
  const now = new Date();
  const todayNum = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  let cursor = activeDayNums.has(todayNum) ? todayNum : (activeDayNums.has(todayNum - 1) ? todayNum - 1 : -1);
  let streak = 0;
  if (cursor !== -1) {
    while (activeDayNums.has(cursor)) {
      streak++;
      cursor--;
    }
  }

  // أطول استريك على الإطلاق عبر كل السجل (مفتوح لما لا نهاية)
  const sortedNums = Array.from(activeDayNums).sort((a, b) => a - b);
  let bestStreak = 0;
  let run = 0;
  for (let i = 0; i < sortedNums.length; i++) {
    if (i === 0 || sortedNums[i] === sortedNums[i - 1] + 1) run++;
    else run = 1;
    if (run > bestStreak) bestStreak = run;
  }

  return {
    streak,
    bestStreak,
    totalDays: activeDayNums.size,
    totalPrayers,
    perfectDays,
  };
}

function calcAgpeyaStreak() {
  return calcAgpeyaStats().streak;
}

function fmtArabicDaysCount(n) {
  if (n <= 0) return 'ابدأ اليوم';
  if (n === 1) return 'يوم واحد';
  if (n === 2) return 'يومان';
  if (n <= 10) return n + ' أيام';
  return n + ' يوماً';
}

function markPrayed(id) {
  const t = store.get('tracker', {}); const k = todayKey();
  t[k] = t[k] || {}; t[k][id] = !t[k][id]; store.set('tracker', t);
  return t[k][id];
}

function renderLxxPsalms(list) {
  const parts = list.flatMap(n => psalmLxxToHebrew(n).map(x => ({ ...x, lxx: n })));
  return parts.map(p => `<div class="psalm-title">مزمور ${p.lxx}${p.p !== p.lxx ? ` <small class="muted">(بالكتاب المقدس: مزمور ${p.p})</small>` : ''}${p.f ? ` (${p.f}-${p.t})` : ''}</div>${renderVerses({ b: 18, c: p.p, v: p.f, v2: p.t })}`).join('');
}


/* تقسيم صلوات مقدمة باكر («هلم نسجد» و«أسألكم أنا الأسير في الرب» و«واحد هو الآب القدوس») كل صلاة في صفحة مستقلة */
function agpNormMatch(s) {
  return String(s || '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}

function agpSplitPrimeIntroPages(rawPages, hourId, hourName) {
  if (!Array.isArray(rawPages) || !rawPages.length) return rawPages || [];
  const isPrime = hourId === 'prime' || hourId === 'baker' || /باكر/.test(String(hourName || ''));
  if (!isPrime) return rawPages;

  const MARKERS = [
    {
      key: 'halomma',
      title: 'هلم نسجد ونسأل المسيح إلهنا',
      re: /^(?:(?:تسبحه\s+باكر|بدء\s+صلاه\s+باكر|هلم\s+نسجد)\s*[:\-–—]?\s*)?(?:(?:هلم|هلما|تعالوا)\s+نسجد|فلنسجد)(?:\s|$|[،,:؛.!])/,
      hdrRe: /^(?:تسبحه\s+باكر|هلم\s+نسجد)\s*[:\-–—]?$/,
    },
    {
      key: 'aseer',
      title: 'أسألكم أنا الأسير في الرب (أفسس ٤: ١-٥)',
      re: /(?:اسالكم|اطلب\s+اليكم|فاطلب\s+اليكم)\s+انا\s+الاسير\s+في\s+الرب/,
      hdrRe: /^(?:(?:فصل\s+)?من\s+رساله\s+معلمنا\s+بولس.*افسس|(?:رساله\s+)?افسس\s*[\d٤]|الاسير\s+في\s+الرب).*$/,
    },
    {
      key: 'wahed',
      title: 'واحد هو الآب القدوس',
      re: /^واحد\s+هو\s+الاب\s+القدوس/,
      hdrRe: /^(?:واحد\s+هو\s+الاب\s+القدوس|تسبحه\s+الثالوث)\s*[:\-–—]?$/,
    },
    {
      key: 'creed',
      title: 'بدء قانون الإيمان',
      re: /^(?:نعظمك\s+يا\s+ام\s+النور|بالحقيقه\s+نومن\s+باله\s+واحد)/,
      hdrRe: /^(?:بدء\s+قانون\s+الايمان|قانون\s+الايمان(?:\s+الارثوذكسي)?)\s*[:\-–—]?$/,
    },
  ];

  const out = [];
  for (let pi = 0; pi < rawPages.length; pi++) {
    const pg = rawPages[pi];
    if (!pg || typeof pg.text !== 'string') {
      out.push(pg);
      continue;
    }

    const lines = pg.text.split(/\r?\n/);
    const cuts = []; // { lineIdx, key, title }
    const seenKeys = new Set();

    for (let li = 0; li < lines.length; li++) {
      const nLine = agpNormMatch(lines[li]);
      if (!nLine) continue;

      for (let mi = 0; mi < MARKERS.length; mi++) {
        const mk = MARKERS[mi];
        if (seenKeys.has(mk.key)) continue;

        if (mk.re.test(nLine)) {
          // لو السطر الذي قبله مباشرة هو عنوان قصير تابع لنفس الصلاة نضمّه لبداية الصفحة الجديدة
          let startIdx = li;
          let prev = li - 1;
          while (prev >= 0 && !agpNormMatch(lines[prev])) prev--;
          if (prev >= 0 && mk.hdrRe && mk.hdrRe.test(agpNormMatch(lines[prev]))) {
            const lastCut = cuts.length ? cuts[cuts.length - 1].lineIdx : -1;
            if (prev > lastCut) startIdx = prev;
          }
          cuts.push({ lineIdx: startIdx, key: mk.key, title: mk.title });
          seenKeys.add(mk.key);
          break;
        }
      }
    }

    // نطبّق التقسيم فقط لو وُجد أكثر من قسم في نفس الصفحة، أو وُجد أحد الثلاثة بعد نص سابق في نفس الصفحة
    const hasLeadingText = cuts.length > 0 && lines.slice(0, cuts[0].lineIdx).some(l => agpNormMatch(l).length > 0);
    if (cuts.length === 0 || (cuts.length === 1 && !hasLeadingText)) {
      out.push(pg);
      continue;
    }

    if (hasLeadingText) {
      const leadText = lines.slice(0, cuts[0].lineIdx).join('\n').trim();
      if (leadText) {
        out.push({ ...pg, text: leadText });
      }
    }

    for (let ci = 0; ci < cuts.length; ci++) {
      const start = cuts[ci].lineIdx;
      const end = (ci + 1 < cuts.length) ? cuts[ci + 1].lineIdx : lines.length;
      const chunkText = lines.slice(start, end).join('\n').trim();
      if (chunkText) {
        out.push({
          ...pg,
          title: cuts[ci].title,
          text: chunkText,
        });
      }
    }
  }
  return out;
}

Views.agpeya = (id, svcIdx) => {
  const cur = currentHour();
  const book = window.AGPEYA_BOOK || null;

  if (!id) {
    const tr = store.get('tracker', {})[todayKey()] || {};
    const doneN = AGPEYA_HOURS.filter(h => tr[h.id]).length;
    const totalH = AGPEYA_HOURS.length;
    const donePct = Math.round((doneN * 100) / Math.max(1, totalH));
    const agpStats = calcAgpeyaStats();
    return {
      title: 'الأجبية المقدسة - صلوات الساعات السبع',
      html: `
        <div class="mc-hero" style="margin-bottom:12px">
          <div class="mc-hero-top">
            <div>
              <div class="mc-hero-greet">🕯 الأجبية المقدسة</div>
              <div class="mc-hero-church">«سبع مرات في النهار سبّحتك على أحكام عدلك» (مز ١١٩: ١٦٤) — نص سبعيني أرثوذكسي</div>
            </div>
            <div class="mc-hero-day">${doneN} / ${totalH} اليوم</div>
          </div>
          <div class="agp-streak-bar">
            <div class="agp-streak-top">
              <span>🔥 الاستريك: <b>${fmtArabicDaysCount(agpStats.streak)}</b>${agpStats.bestStreak > agpStats.streak ? ` <small style="opacity:.85">(الأفضل: ${agpStats.bestStreak})</small>` : ''}</span>
              <span>🕯 الإجمالي: <b>${agpStats.totalPrayers}</b> صلاة</span>
              <a class="agp-streak-link" href="#/tracker">♾️ السجل الكامل ‹</a>
            </div>
            <div class="agp-streak-prog"><i style="width:${donePct}%"></i></div>
            <div class="agp-streak-dots">${AGPEYA_HOURS.map(h => `<button type="button" class="agp-sdot ${tr[h.id] ? 'on' : ''}" data-action="agp-quick-mark" data-id="${h.id}" title="${esc(h.name)}">${tr[h.id] ? '✅' : '⭕'} ${esc(h.name.replace(/^صلاة\s+/, ''))}</button>`).join('')}</div>
          </div>
        </div>
        <div class="mc-hour-grid">${AGPEYA_HOURS.map(h => `<a class="mc-hour-sq ${h.id === cur.id ? 'mc-now' : ''} ${tr[h.id] ? 'mc-done' : ''}" href="#/agpeya/${h.id}">
          <div class="mc-hour-top">
            <span class="mc-hour-time">${esc(h.time)}</span>
            ${h.id === cur.id ? '<span class="mc-now-pill">الآن</span>' : (tr[h.id] ? '<span class="mc-done-pill">✅ تمّت</span>' : `<span class="muted" style="font-size:11.5px">${esc(h.ordinal)}</span>`)}
          </div>
          <b class="mc-hour-name">${tr[h.id] ? '✅ ' : '🕯 '}${esc(h.name)}</b>
          <small class="mc-hour-mys">${esc(h.mystery)}</small>
        </a>`).join('')}</div>
        <div class="mc-sec-hdr" style="margin-top:18px"><span>🙏 صلوات ملحق الأجبية</span></div>
        <div class="mc-bento-core">${AGPEYA_EXTRA.map(p => `<a class="mc-core mc-c-burg" href="#/agpeya/extra-${p.id}">
          <span class="mc-core-ic">🙏</span>
          <b>${esc(p.title)}</b>
          <small>${esc(p.text.slice(0, 48))}…</small>
        </a>`).join('')}</div>`,
    };
  }

  if (id.startsWith('extra-')) {
    const ex = AGPEYA_EXTRA.find(x => 'extra-' + x.id === id);
    if (ex) {
      return {
        title: ex.title,
        html: `<div class="card" id="pray-box"><div class="row"><h2 style="margin:0">${esc(ex.title)}</h2><span class="spacer"></span>
          ${window.ChurchWakeLock ? window.ChurchWakeLock.btnHtml() : ''}
          <button type="button" class="btn ghost sm rfq-church-btn" data-action="church-mode">⛪ وضع الكنيسة</button>
          <button class="btn ghost sm" data-action="fs" data-d="-1">أ-</button><button class="btn ghost sm" data-action="fs" data-d="1">أ+</button>
          <button class="btn ghost sm" data-action="speak" data-target="#pray-txt">🔊 استماع</button>
          <button class="btn ghost sm" data-action="stopspeak">⏹</button></div>
          <p class="prayer big" id="pray-txt">${esc(ex.text)}</p></div>
          <a class="btn ghost" href="#/agpeya">‹ العودة للأجبية</a>`,
      };
    }
  }

  const hMeta = AGPEYA_HOURS.find(x => x.id === id) || AGPEYA_HOURS[0];
  const hBook = book ? (book.hours.find(x => x.id === hMeta.id) || book.hours[0]) : null;
  const idx = AGPEYA_HOURS.indexOf(hMeta);
  const prev = AGPEYA_HOURS[idx - 1], next = AGPEYA_HOURS[idx + 1];
  const tr = store.get('tracker', {})[todayKey()] || {};
  const readMode = store.get('agp_mode', 'book'); // 'book' (swipe right=next, left=prev) | 'scroll'

  let pages = [];
  let svcTabsHtml = '';
  if (hMeta.id === 'midnight' && book && Array.isArray(book.midnight)) {
    const sIdx = Math.max(0, Math.min(book.midnight.length - 1, Number(svcIdx) || 0));
    pages = book.midnight[sIdx].pages || [];
    svcTabsHtml = `<div class="tabs" style="margin-bottom:10px">${book.midnight.map((s, i) =>
      `<a class="${i === sIdx ? 'on' : ''}" href="#/agpeya/midnight/${i}">${esc(s.name)}</a>`
    ).join('')}</div>`;
  } else if (hBook && Array.isArray(hBook.pages)) {
    pages = agpSplitPrimeIntroPages(hBook.pages, hMeta.id, hMeta.name);
  }

  const toolbarHtml = `<div class="card" style="margin-bottom:10px">
    <div class="row" style="flex-wrap:wrap;gap:6px">
      <span class="badge b-lord">${hMeta.time}</span>
      <b>${esc(hMeta.mystery)}</b>
      <span class="spacer"></span>
      <button class="btn ${readMode === 'book' ? 'gold' : 'ghost'} sm" data-action="agp-mode" data-v="book">📖 تقليب يمين/شمال</button>
      <button class="btn ${readMode === 'scroll' ? 'gold' : 'ghost'} sm" data-action="agp-mode" data-v="scroll">📜 تمرير</button>
      ${window.ChurchWakeLock ? window.ChurchWakeLock.btnHtml() : ''}
      <button type="button" class="btn ghost sm rfq-church-btn" data-action="church-mode">⛪ وضع الكنيسة</button>
      <button class="btn ghost sm" data-action="fs" data-d="-1">أ-</button>
      <button class="btn ghost sm" data-action="fs" data-d="1">أ+</button>
      <button class="btn ${tr[hMeta.id] ? 'gold' : 'ghost'} sm" data-action="prayed" data-id="${hMeta.id}">${tr[hMeta.id] ? '✅ مُسجَّلة اليوم' : '✅ أتممتُ الصلاة'}</button>
      <button class="btn ghost sm" data-action="print">🖨</button>
    </div>
  </div>`;

  const footerHtml = `<div class="row" style="margin-top:16px;flex-wrap:wrap;gap:8px">
    ${next ? `<a class="btn ghost" href="#/agpeya/${next.id}">‹ ${next.name}</a>` : ''}
    <button class="btn gold" data-action="prayed" data-id="${hMeta.id}">${tr[hMeta.id] ? '✅ مُسجَّلة اليوم' : '✅ أتممتُ هذه الصلاة'}</button>
    ${prev ? `<a class="btn ghost" href="#/agpeya/${prev.id}">${prev.name} ›</a>` : ''}
    <span class="spacer"></span><a class="btn ghost" href="#/agpeya">كل الساعات</a>
  </div>`;

  let kyrieAdded = false;
  const pagesHtml = pages.map((pg, i) => {
    const hasKyrie41 = /كيرياليسون|41\s*مرة|٤١\s*مرة/.test((pg.title || '') + ' ' + (pg.text || ''));
    const kyrieIdAttr = !kyrieAdded && hasKyrie41 ? ' id="kyrie-n"' : '';
    if (hasKyrie41) kyrieAdded = true;
    const kyrieWidget = hasKyrie41 ? `<div class="counter" style="margin:0 0 14px">
      <div class="n kyrie-n"${kyrieIdAttr}>0</div>
      <div>
        <div><b>يا رب ارحم (كيرياليسون)</b> — الهدف ٤١ مرة</div>
        <div class="row" style="margin-top:6px">
          <button type="button" class="btn gold" data-action="kyrie">✝ يا رب ارحم</button>
          <button type="button" class="btn ghost sm" data-action="kyrie-reset">إعادة</button>
        </div>
      </div>
    </div>` : '';
    return `<section class="card agp-page" data-pidx="${i}" style="margin:0 0 12px">
      <div class="row" style="margin-bottom:8px;gap:6px">
        <span class="badge b-saint">${i + 1} / ${pages.length}</span>
        <h3 style="margin:0;font-size:17px">${esc(pg.title)}</h3>
        <span class="spacer"></span>
        <button class="btn ghost sm" data-action="copytxt" data-target="#agp-t-${i}">📋</button>
        <button class="btn ghost sm" data-action="speak" data-target="#agp-t-${i}">🔊</button>
        <button class="btn ghost sm" data-action="stopspeak">⏹</button>
      </div>
      ${kyrieWidget}
      <p class="prayer big" id="agp-t-${i}" style="white-space:pre-line">${esc(pg.text)}</p>
    </section>`;
  }).join('');

  const jumpPills = `<div class="lit-jump-bar" style="margin-bottom:10px">${pages.map((pg, i) =>
    `<button type="button" class="lit-jump-pill agp-jbtn" data-pidx="${i}">${i + 1}. ${esc(pg.title.slice(0, 26))}</button>`
  ).join('')}</div>`;

  const html = `${svcTabsHtml}${toolbarHtml}${jumpPills}
    <div id="agp-book-wrap" data-mode="${readMode}">
      <div class="row" style="justify-content:space-between;margin-bottom:8px;gap:8px" id="agp-nav-row">
        <button type="button" class="btn gold sm" id="agp-prev">➡ الصفحة السابقة</button>
        <span class="badge b-lord" id="agp-counter">صفحة ١ / ${pages.length}</span>
        <button type="button" class="btn gold sm" id="agp-next">الصفحة التالية ⬅</button>
      </div>
      <div id="agp-pages">${pagesHtml}</div>
      <div class="row" style="justify-content:space-between;margin-top:10px;gap:8px" id="agp-nav-row-btm">
        <button type="button" class="btn ghost sm" id="agp-prev-btm">➡ الصفحة السابقة</button>
        <span class="badge b-lord" id="agp-counter-btm">صفحة ١ / ${pages.length}</span>
        <button type="button" class="btn gold sm" id="agp-next-btm">الصفحة التالية ⬅</button>
      </div>
    </div>
    ${footerHtml}`;

  return {
    title: 'الأجبية - ' + hMeta.name,
    html,
    after: () => {
      const wrap = $('#agp-book-wrap');
      const secEls = Array.from($$('.agp-page'));
      const jBtns = Array.from($$('.agp-jbtn'));
      const prevBtn = $('#agp-prev');
      const nextBtn = $('#agp-next');
      const prevBtnBtm = $('#agp-prev-btm');
      const nextBtnBtm = $('#agp-next-btm');
      const navRow = $('#agp-nav-row');
      const navRowBtm = $('#agp-nav-row-btm');
      let curP = 0;

      const showPage = (i, scrollTop) => {
        if (!secEls.length) return;
        curP = Math.max(0, Math.min(secEls.length - 1, i));
        const isBook = store.get('agp_mode', 'book') === 'book';
        if (navRow) navRow.style.display = isBook ? 'flex' : 'none';
        if (navRowBtm) navRowBtm.style.display = isBook ? 'flex' : 'none';
        secEls.forEach((el, idx) => { el.style.display = (!isBook || idx === curP) ? '' : 'none'; });
        jBtns.forEach((b, idx) => b.classList.toggle('on', isBook && idx === curP));
        const ctrText = `صفحة ${curP + 1} / ${secEls.length}`;
        const ctr = $('#agp-counter');
        const ctrBtm = $('#agp-counter-btm');
        if (ctr) ctr.textContent = ctrText;
        if (ctrBtm) ctrBtm.textContent = ctrText;
        if (prevBtn) prevBtn.disabled = curP === 0;
        if (nextBtn) nextBtn.disabled = curP >= secEls.length - 1;
        if (prevBtnBtm) prevBtnBtm.disabled = curP === 0;
        if (nextBtnBtm) nextBtnBtm.disabled = curP >= secEls.length - 1;
        if (scrollTop && wrap) wrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };

      if (prevBtn) prevBtn.addEventListener('click', () => showPage(curP - 1, true));
      if (nextBtn) nextBtn.addEventListener('click', () => showPage(curP + 1, true));
      if (prevBtnBtm) prevBtnBtm.addEventListener('click', () => showPage(curP - 1, true));
      if (nextBtnBtm) nextBtnBtm.addEventListener('click', () => showPage(curP + 1, true));
      jBtns.forEach(b => b.addEventListener('click', () => showPage(Number(b.dataset.pidx), true)));

      // Arabic RTL book swipe: swipe right (dx > 0) -> next page, swipe left (dx < 0) -> previous page
      let sx = 0, sy = 0;
      if (wrap) {
        wrap.addEventListener('touchstart', (e) => {
          if (!e.touches || !e.touches.length) return;
          sx = e.touches[0].clientX;
          sy = e.touches[0].clientY;
        }, { passive: true });
        wrap.addEventListener('touchend', (e) => {
          if (store.get('agp_mode', 'book') !== 'book') return;
          if (!e.changedTouches || !e.changedTouches.length) return;
          const dx = e.changedTouches[0].clientX - sx;
          const dy = e.changedTouches[0].clientY - sy;
          if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.4) {
            if (dx > 0) showPage(curP + 1, true);
            else showPage(curP - 1, true);
          }
        }, { passive: true });
      }
      showPage(0, false);
    },
  };
};

Actions['agp-mode'] = (btn) => { store.set('agp_mode', btn.dataset.v); route(); };

Actions.fs = (t) => { settings.fs = Math.max(14, Math.min(34, settings.fs + 2 * Number(t.dataset.d))); saveSettings(); };
Actions.kyrie = (t) => { const el = (t && t.closest && t.closest('.counter')?.querySelector('.kyrie-n')) || $('#kyrie-n'); if (!el) return; const n = (+el.textContent + 1); el.textContent = n; if (n === 41) toast('أكملتَ ٤١ مرة كيرياليصون 🙏'); };
Actions['kyrie-reset'] = (t) => { const el = (t && t.closest && t.closest('.counter')?.querySelector('.kyrie-n')) || $('#kyrie-n'); if (el) el.textContent = 0; };
Actions.prayed = (t) => {
  const id = t.dataset.id;
  const ok = markPrayed(id);
  document.querySelectorAll(`[data-action="prayed"][data-id="${id}"]`).forEach(btn => {
    btn.textContent = ok ? '✅ مُسجَّلة اليوم' : '✅ أتممتُ هذه الصلاة';
    btn.classList.toggle('gold', ok);
    btn.classList.toggle('ghost', !ok);
  });
  const tr = store.get('tracker', {})[todayKey()] || {};
  const doneN = AGPEYA_HOURS.filter(h => tr[h.id]).length;
  toast(ok ? `تم تسجيل الصلاة ✅ (${doneN}/${AGPEYA_HOURS.length} اليوم)` : 'تم إلغاء التسجيل');
};
Actions['agp-quick-mark'] = (t) => {
  const ok = markPrayed(t.dataset.id);
  const tr = store.get('tracker', {})[todayKey()] || {};
  const doneN = AGPEYA_HOURS.filter(h => tr[h.id]).length;
  toast(ok ? `✅ تم تسجيل الصلاة (${doneN}/${AGPEYA_HOURS.length} اليوم)` : 'تم إلغاء التسجيل');
  route();
};

/* ---------------- الصلوات والأدعية ---------------- */
Views.prayers = (cat, id) => {
  if (cat && id) {
    const c = PRAYER_CATEGORIES.find(x => x.id === cat), p = c && c.items.find(x => x.id === id);
    if (p) return {
      title: p.title,
      html: `<div class="card"><div class="row"><h2 style="margin:0">${esc(p.title)}</h2><span class="spacer"></span>
        <span class="fs-ctl">
          <button class="btn ghost sm" data-action="fs" data-d="-1">أ-</button>
          <button class="btn ghost sm" data-action="fs" data-d="1">أ+</button>
          <button class="btn ghost sm" data-action="speak" data-target="#pbody">🔊 استماع</button>
          <button class="btn ghost sm" data-action="stopspeak">⏹</button>
          <button class="btn ghost sm" data-action="copytxt" data-target="#pbody">📋 نسخ</button>
        </span></div>
        <p class="prayer big" id="pbody">${esc(p.text)}</p></div><a class="btn ghost" href="#/prayers">‹ كل الصلوات</a>`,
    };
  }
  return {
    title: 'الصلوات والأدعية',
    html: `
      <input type="search" id="pf" placeholder="ابحث في الصلوات والأدعية..." style="width:100%;margin-bottom:14px">
      ${PRAYER_CATEGORIES.map(c => `<div class="pcat"><h2>${c.icon} ${c.title}</h2><div class="grid g3">${c.items.map(p =>
        `<a class="card pitem" style="margin:0;text-decoration:none;color:inherit" href="#/prayers/${c.id}/${p.id}" data-t="${esc(p.title + ' ' + p.text)}"><b>${esc(p.title)}</b><div class="muted" style="font-size:13.5px;margin-top:4px">${esc(p.text.slice(0, 75))}…</div></a>`).join('')}</div></div>`).join('')}`,
    after: () => { $('#pf').addEventListener('input', (e) => { const q = normAr(e.target.value); $$('.pitem').forEach(a => a.style.display = normAr(a.dataset.t).includes(q) ? '' : 'none'); }); },
  };
};
Actions.copytxt = (t) => {
  const el = t.dataset.target ? $(t.dataset.target) : null;
  if (el && navigator.clipboard) { navigator.clipboard.writeText(el.innerText); toast('📋 تم النسخ'); }
};

/* ---------------- الألحان القبطية + الترانيم الروحية + المدائح (مقسّمة ومنظّمة) ---------------- */
function normalizeGroup(item) {
  if (item.group) return item.group;
  if (item.custom) return item.group || 'taraneem';
  const cat = item.cat || '';
  const id = item.id || '';
  if (id.startsWith('trn_') || cat.includes('ترانيم')) return 'taraneem';
  if (id.startsWith('madih_') || cat.includes('الدرة الأرثوذكسية')) return 'madaeh';
  return 'alhan';
}

function getAllHymns() {
  const base = (window.HYMNS_LIB && window.HYMNS_LIB.length) ? window.HYMNS_LIB : (typeof HYMNS !== 'undefined' ? HYMNS : []);
  const taraneem = (window.APP_EXTRAS && Array.isArray(window.APP_EXTRAS.taraneem)) ? window.APP_EXTRAS.taraneem : [];
  const custom = store.get('custom_hymns', []).map(h => ({ ...h, custom: true }));
  return [...custom, ...base, ...taraneem].map(h => ({ ...h, group: normalizeGroup(h) }));
}

const ALHAN_CAT_ORDER = [
  'شفيعا الكنيسة (الملاك ميخائيل والأنبا شنودة)',
  'ألحان القداس ورفع البخور',
  'أرباع الناقوس',
  'ألحان الأعياد والمواسم',
  'ألحان ومزامير البصخة',
  'ألحان الأكاليل والمعمودية والتجنيز',
  'ألحان التماجيد والآباء',
];

const TARANEEM_CAT_ORDER = [
  'شفيعا الكنيسة (الملاك ميخائيل والأنبا شنودة)',
  'السيدة العذراء مريم',
  'الصليب والقيامة',
  'التوبة والتسبيح والاجتماعات',
  'مدارس الأحد والأطفال',
  'القديسون والشهداء',
];

Views.hymns = (secSel, subSel) => {
  const all = getAllHymns();
  const favs = store.get('hymn_favs', {});
  const showCoptic = store.get('hymn_coptic', true);

  let sec = (secSel || 'alhan').trim();
  try { sec = decodeURIComponent(sec); } catch (e) {}
  if (!['alhan', 'taraneem', 'madaeh', 'fav'].includes(sec)) sec = 'alhan';

  let sub = subSel || 'الكل';
  try { sub = decodeURIComponent(sub); } catch (e) {}

  const alhanAll = all.filter(h => h.group === 'alhan');
  const taraneemAll = all.filter(h => h.group === 'taraneem');
  const madaehAll = all.filter(h => h.group === 'madaeh');
  const favAll = all.filter(h => favs[h.id || h.title]);

  const mainTabs = [
    ['alhan',    `⛪ الألحان القبطية (${alhanAll.length})`],
    ['taraneem', `🎶 الترانيم الروحية (${taraneemAll.length})`],
    ['madaeh',   `📜 مدائح الأعياد (${madaehAll.length})`],
    ['fav',      `⭐ المفضلة (${favAll.length})`],
  ];

  // Build clean sub-tabs for the active main section
  let pool = sec === 'taraneem' ? taraneemAll : sec === 'madaeh' ? madaehAll : sec === 'fav' ? favAll : alhanAll;
  let subTabs = [];

  if (sec === 'alhan') {
    const rareCnt = alhanAll.filter(h => h.rare).length;
    subTabs.push(['الكل', `الكل (${alhanAll.length})`]);
    if (rareCnt > 0) subTabs.push(['🔥 الصعبة والنادرة', `🔥 الألحان الصعبة والنادرة (${rareCnt})`]);
    const existingCats = [...new Set(alhanAll.map(h => h.cat || 'عام'))];
    const orderedCats = [
      ...ALHAN_CAT_ORDER.filter(c => existingCats.includes(c)),
      ...existingCats.filter(c => !ALHAN_CAT_ORDER.includes(c)),
    ];
    orderedCats.forEach(c => {
      const cnt = alhanAll.filter(h => (h.cat || 'عام') === c).length;
      subTabs.push([c, `${c} (${cnt})`]);
    });
  } else if (sec === 'taraneem') {
    subTabs.push(['الكل', `الكل (${taraneemAll.length})`]);
    const existingCats = [...new Set(taraneemAll.map(h => h.cat || 'عام'))];
    const orderedCats = [
      ...TARANEEM_CAT_ORDER.filter(c => existingCats.includes(c)),
      ...existingCats.filter(c => !TARANEEM_CAT_ORDER.includes(c)),
    ];
    orderedCats.forEach(c => {
      const cnt = taraneemAll.filter(h => (h.cat || 'عام') === c).length;
      subTabs.push([c, `${c} (${cnt})`]);
    });
  } else if (sec === 'madaeh') {
    subTabs.push(['الكل', `كل المدائح (${madaehAll.length})`]);
    const occs = [...new Set(madaehAll.map(h => (h.occasion || '').trim()).filter(Boolean))];
    occs.forEach(o => {
      const cnt = madaehAll.filter(h => (h.occasion || '').trim() === o).length;
      subTabs.push([o, `${o} (${cnt})`]);
    });
  }

  // Filter pool by selected sub-tab
  let list = pool;
  if (sec === 'alhan') {
    if (sub === '🔥 الصعبة والنادرة') list = pool.filter(h => h.rare);
    else if (sub !== 'الكل') list = pool.filter(h => (h.cat || 'عام') === sub);
  } else if (sec === 'taraneem') {
    if (sub !== 'الكل') list = pool.filter(h => (h.cat || 'عام') === sub);
  } else if (sec === 'madaeh') {
    if (sub !== 'الكل') list = pool.filter(h => (h.occasion || '').trim() === sub);
  }

  const occasions = sec === 'alhan' ? [...new Set(list.map(h => (h.occasion || '').trim()).filter(Boolean))] : [];
  const autoOpen = list.length <= 10;
  const hFont = store.get('lit_font', 'normal');
  const hCols = store.get('lit_cols', 'stack');
  const hFontCls = hFont === 'bold' ? 'lit-font-bold' : hFont === 'naskh' ? 'lit-font-naskh' : '';

  return {
    title: 'الألحان القبطية والترانيم والمدائح',
    html: `<div class="${hFontCls}">
      <div class="tabs" style="margin-bottom:8px">${mainTabs.map(([k, lbl]) => `<a class="${k === sec ? 'on' : ''}" href="#/hymns/${k}" style="font-weight:700">${esc(lbl)}</a>`).join('')}</div>

      ${subTabs.length > 1 ? `<div class="tabs" style="font-size:13.5px;margin-bottom:12px">${subTabs.map(([k, lbl]) => `<a class="${k === sub ? 'on' : ''}" href="#/hymns/${sec}/${encodeURIComponent(k)}">${esc(lbl)}</a>`).join('')}</div>` : ''}

      <div class="row" style="margin-bottom:12px;flex-wrap:wrap;gap:6px">
        <input type="search" id="hf" placeholder="${sec === 'taraneem' ? '🔍 ابحث باسم الترنيمة أو المديح (مثل: سباني حبك)...' : sec === 'madaeh' ? '🔍 ابحث في المدايح (مثل: سباني حبك، العليقة، يا مريم)...' : '🔍 ابحث باسم اللحن أو العيد بالعربي أو القبطي المعرّب...'}" style="flex:1;min-width:210px">
        ${occasions.length > 1 ? `<select id="hocc" style="max-width:220px"><option value="">📅 كل المناسبات والأعياد (${occasions.length})</option>${occasions.map(o => `<option value="${esc(o)}">${esc(o)}</option>`).join('')}</select>` : ''}
        <button class="btn ghost sm" data-action="hymn-toggle-all" data-open="${autoOpen ? '1' : '0'}">${autoOpen ? '📂 طيّ الكل' : '📂 فتح الكل'}</button>
        ${sec === 'alhan' ? `<button class="btn ghost sm" data-action="hymn-toggle-coptic">${showCoptic ? 'Ⲁ إخفاء القبطي' : 'Ⲁ إظهار القبطي'}</button>` : ''}
        ${sec === 'alhan' && showCoptic ? `<button class="btn ghost sm" data-action="lit-set-cols" data-v="${hCols === '2col' ? 'stack' : '2col'}">${hCols === '2col' ? 'تحت بعض' : 'عمودين'}</button>` : ''}
        <button type="button" class="btn gold sm" data-action="hymn-shazam" title="التعرّف على الترنيمة أو اللحن بالصوت أو الكلمات">🎙 اسمع الترنيمة/اللحن</button>
        <button class="btn ghost sm" data-action="hymn-toggle-add">➕ إضافة</button>
        <button class="btn ghost sm" data-action="fs" data-d="-1">أ-</button>
        <button class="btn ghost sm" data-action="fs" data-d="1">أ+</button>
        <button class="btn ghost sm" data-action="lit-font" data-v="${hFont === 'normal' ? 'bold' : hFont === 'bold' ? 'naskh' : 'normal'}">🔤 ${hFont === 'bold' ? 'عريض' : hFont === 'naskh' ? 'نسخ' : 'عادي'}</button>
      </div>

      <div class="card" id="add-hymn-box" style="display:none;border-color:var(--gold)">
        <h3 style="margin-top:0">➕ إضافة لحن أو ترنيمة جديدة (تُحفظ على جهازك)</h3>
        <div class="grid g2" style="margin-bottom:8px">
          <input type="text" id="nh-title" placeholder="عنوان اللحن أو الترنيمة *">
          <select id="nh-group">
            <option value="taraneem" ${sec === 'taraneem' ? 'selected' : ''}>🎶 ترنيمة روحية (اجتماعات ومدارس أحد)</option>
            <option value="alhan" ${sec === 'alhan' ? 'selected' : ''}>⛪ لحن قبطي</option>
            <option value="madaeh" ${sec === 'madaeh' ? 'selected' : ''}>📜 مديح كنسي</option>
          </select>
        </div>
        <div class="row" style="margin-bottom:8px">
          <input type="text" id="nh-occ" placeholder="الموضوع أو المناسبة (مثال: السيدة العذراء، القيامة، مدارس الأحد، نهضة...)" style="flex:1">
        </div>
        <textarea id="nh-coptic" rows="2" placeholder="القبطي المعرّب (اختياري)..." style="margin-bottom:8px"></textarea>
        <textarea id="nh-text" rows="4" placeholder="الكلمات بالعربي *..."></textarea>
        <div class="row" style="margin-top:8px">
          <button class="btn gold" data-action="hymn-save-custom">💾 حفظ</button>
          <button class="btn ghost" data-action="hymn-toggle-add">إلغاء</button>
        </div>
      </div>

      <div class="muted" id="hcount" style="font-size:13.5px;margin-bottom:8px">عرض <b>${list.length}</b> ${sec === 'taraneem' ? 'ترنيمة' : sec === 'madaeh' ? 'مديح' : 'لحن'}</div>

      ${!list.length ? `<div class="card muted">${sec === 'fav' ? 'لم تضف أي ألحان أو ترانيم إلى المفضلة بعد. اضغط على زر «☆ مفضلة» داخل أي لحن أو ترنيمة لحفظها هنا.' : 'لا توجد عناصر في هذا القسم حالياً.'}</div>` : `
      <div>${list.map((h, i) => {
        const hid = h.id || h.title;
        const isFav = !!favs[hid];
        const searchBlob = `${h.title} ${h.occasion || ''} ${h.cat || ''} ${h.coptic || ''} ${h.text}`;
        const icon = h.group === 'taraneem' ? '🎶' : h.group === 'madaeh' ? '📜' : '⛪';
        return `<details class="section hitem" data-t="${esc(searchBlob)}" data-occ="${esc((h.occasion || '').trim())}" ${autoOpen ? 'open' : ''}>
          <summary>
            <span>${icon} <b>${esc(h.title)}</b></span>
            ${h.occasion && h.occasion !== h.cat ? ` <span class="badge b-lord" style="margin-right:6px">${esc(h.occasion)}</span>` : ''}
            ${h.rare && h.group === 'alhan' ? ` <span class="badge b-saint">🔥 كبير/نادر</span>` : ''}
            ${isFav ? ` <span>⭐</span>` : ''}
          </summary>
          <div class="body">
            <div class="row" style="margin-bottom:8px;gap:6px;flex-wrap:wrap">
              <span class="badge b-other">${esc(h.cat || '')}</span>
              ${h.custom ? `<span class="badge b-saint">مُضاف يدوياً</span>` : ''}
              <span class="spacer"></span>
              <button class="btn ghost sm" data-action="hymn-fav" data-id="${esc(hid)}">${isFav ? '⭐ بالمفضلة' : '☆ مفضلة'}</button>
              <button class="btn ghost sm" data-action="copytxt" data-target="#hm-${i}">📋 نسخ</button>
              <button class="btn ghost sm" data-action="speak" data-target="#hm-${i}">🔊 استماع</button>
              <button class="btn ghost sm" data-action="stopspeak">⏹</button>
              ${h.id && !h.custom ? `<button class="btn ghost sm" data-action="hymn-audio" data-id="${esc(h.id)}" data-box="#haud-${i}">🎧 MP3</button>` : ''}
              ${h.custom ? `<button class="btn ghost sm" data-action="hymn-del-custom" data-id="${esc(h.id)}">🗑 حذف</button>` : ''}
            </div>
            ${h.coptic && showCoptic
              ? `<div class="lit-bilingual ${hCols === '2col' ? 'cols-2' : ''}">
                  <div class="lit-col-box"><div class="lit-col-lbl">📖 العربي</div><p class="prayer" id="hm-${i}" style="white-space:pre-line">${esc(h.text)}</p></div>
                  <div class="lit-col-box lit-col-coptic"><div class="lit-col-lbl">Ⲁ القبطي المعرّب</div><p class="prayer" style="white-space:pre-line">${esc(h.coptic)}</p></div>
                </div>`
              : `<p class="prayer" id="hm-${i}" style="white-space:pre-line">${esc(h.text)}</p>`}
            <div id="haud-${i}" style="margin:6px 0"></div>
          </div>
        </details>`;
      }).join('')}</div>`}</div>`,
    after: () => {
      const inp = $('#hf');
      const occSel = $('#hocc');
      const cntEl = $('#hcount');
      const unitLbl = sec === 'taraneem' ? 'ترنيمة' : sec === 'madaeh' ? 'مديح' : 'لحن';
      const smartNorm = (s) => normAr(s).replace(/سابني/g, 'سباني').replace(/العدرا/g, 'العذراء').replace(/مدايح/g, 'مدائح');
      const applyFilter = () => {
        const q = smartNorm(inp ? inp.value : '');
        const occ = occSel ? occSel.value : '';
        let shown = 0;
        $$('.hitem').forEach(a => {
          const okOcc = !occ || a.dataset.occ === occ;
          const okQ = !q || smartNorm(a.dataset.t).includes(q);
          const ok = okOcc && okQ;
          a.style.display = ok ? '' : 'none';
          if (ok) {
            shown++;
            if (q && shown <= 12) a.open = true;
          }
        });
        if (cntEl) cntEl.innerHTML = `عرض <b>${shown}</b> ${unitLbl}`;
      };
      if (inp) inp.addEventListener('input', applyFilter);
      if (occSel) occSel.addEventListener('change', applyFilter);
    },
  };
};

Actions['hymn-toggle-all'] = (btn) => {
  const open = btn.dataset.open !== '1';
  btn.dataset.open = open ? '1' : '0';
  btn.textContent = open ? '📂 طيّ الكل' : '📂 فتح الكل';
  $$('.hitem').forEach(el => { if (el.style.display !== 'none') el.open = open; });
};
Actions['hymn-fav'] = (t) => {
  const f = store.get('hymn_favs', {});
  const id = t.dataset.id;
  if (f[id]) { delete f[id]; toast('تمت الإزالة من المفضلة'); }
  else { f[id] = 1; toast('⭐ تمت الإضافة إلى المفضلة'); }
  store.set('hymn_favs', f);
  route();
};
Actions['hymn-toggle-coptic'] = () => {
  store.set('hymn_coptic', !store.get('hymn_coptic', true));
  route();
};
Actions['hymn-toggle-add'] = () => {
  const box = $('#add-hymn-box');
  if (box) box.style.display = box.style.display === 'none' ? 'block' : 'none';
};
Actions['hymn-save-custom'] = () => {
  const title = ($('#nh-title')?.value || '').trim();
  const text = ($('#nh-text')?.value || '').trim();
  if (!title || !text) { toast('اكتب العنوان والكلمات أولاً'); return; }
  const grp = $('#nh-group')?.value || 'taraneem';
  const occ = ($('#nh-occ')?.value || '').trim() || 'إضافات الكنيسة';
  const custom = store.get('custom_hymns', []);
  custom.unshift({
    id: 'custom_' + Date.now(),
    group: grp,
    title,
    cat: occ,
    occasion: occ,
    coptic: ($('#nh-coptic')?.value || '').trim(),
    text,
  });
  store.set('custom_hymns', custom);
  toast('✅ تم الحفظ بنجاح');
  location.hash = '#/hymns/' + grp;
  route();
};
Actions['hymn-del-custom'] = (t) => {
  if (!confirm('هل تريد حذف هذا العنصر؟')) return;
  const custom = store.get('custom_hymns', []).filter(x => x.id !== t.dataset.id);
  store.set('custom_hymns', custom);
  toast('تم الحذف');
  route();
};
Actions['hymn-audio'] = (t) => {
  const box = $(t.dataset.box);
  if (!box) return;
  if (box.innerHTML.trim()) { box.innerHTML = ''; return; }
  const src = `audio/hymns/${t.dataset.id}.mp3`;
  const aud = document.createElement('audio');
  aud.controls = true;
  aud.style.width = '100%';
  aud.src = src;
  aud.onerror = () => {
    box.innerHTML = `<div class="muted" style="font-size:13px;padding:6px 10px;border-radius:6px;background:rgba(212,175,55,.1)">🎧 لا يوجد ملف صوتي بعد — لتشغيله أوفلاين ضع ملف الصوت في المسار: <code dir="ltr">${esc(src)}</code></div>`;
  };
  box.appendChild(aud);
  aud.play().catch(() => {});
};

Actions['hymn-shazam'] = () => {
  if (typeof window.openRafiqiShazam === 'function') {
    window.openRafiqiShazam();
  } else if (typeof toast === 'function') {
    toast('جارٍ تحميل أداة التعرّف الصوتي...');
  }
};
