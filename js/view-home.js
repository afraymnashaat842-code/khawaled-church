/* ============================================================
   view-home.js - الرئيسية + التقويم والمحوّل + الأعياد والأصوام + السنكسار الكامل
   ============================================================ */
function greeting() {
  const h = new Date().getHours();
  return h < 5 ? 'ليلة مباركة' : h < 12 ? 'صباح الخير والبركة' : h < 17 ? 'نهارك مبارك' : h < 21 ? 'مساء الخير والبركة' : 'ليلة مباركة';
}
function currentHour() {
  const h = new Date().getHours() + new Date().getMinutes() / 60;
  const list = AGPEYA_HOURS.filter(x => x.id !== 'midnight');
  let best = list[0];
  list.forEach(x => { if (h >= x.start - 0.5) best = x; });
  if (h >= 23.5 || h < 5.5) return AGPEYA_HOURS.find(x => x.id === 'midnight');
  return best;
}
function upcomingEvents(days = 120, max = 6) {
  const out = []; const start = CopticCal.dateToFixed(new Date());
  for (let i = 1; i <= days && out.length < max; i++) {
    const info = CopticCal.dayInfo(CopticCal.fixedToDate(start + i));
    info.feasts.filter(f => !f.monthly && ['lord-major', 'lord-minor', 'virgin', 'cross', 'saint', 'angel', 'other'].includes(f.type))
      .filter(f => (f.type !== 'saint' && f.type !== 'other') || i < 45)
      .forEach(f => out.push({ info, f, i }));
  }
  return out.slice(0, max);
}
function verseOfDay() {
  return VERSES_OF_THE_DAY[(dayOfYear() + new Date().getFullYear()) % VERSES_OF_THE_DAY.length];
}
function quoteOfDay() {
  return PATRISTIC_QUOTES[(dayOfYear() + new Date().getFullYear()) % PATRISTIC_QUOTES.length];
}

function cleanSynHtml(s) {
  return String(s || '')
    .replace(/<\s*\/\s*p\s*>\s*<\s*p[^>]*>/gi, '\n\n')
    .replace(/<\s*br\s*\/?\s*>/gi, '\n')
    .replace(/<\s*\/?\s*(?:p|div|span|b|strong|i|em|font)[^>]*>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function getSynaxStories(month, day) {
  const key = month + '-' + day;
  if (window.SYNAXARIUM_FULL && Array.isArray(window.SYNAXARIUM_FULL[key]) && window.SYNAXARIUM_FULL[key].length) {
    return window.SYNAXARIUM_FULL[key];
  }
  const fallback = (typeof SYNAXARIUM !== 'undefined' && SYNAXARIUM[key]) ? SYNAXARIUM[key] : null;
  return fallback ? [{ t: fallback, b: '' }] : [];
}

Views.home = () => {
  const now = new Date(), info = CopticCal.dayInfo(now);
  const hour = currentHour();
  const tr = store.get('tracker', {})[todayKey()] || {};
  const vr = verseOfDay();
  const vs = getVerses(vr);
  const qd = quoteOfDay();
  const up = upcomingEvents(120, 6);
  const doneN = AGPEYA_HOURS.filter(h => tr[h.id]).length;
  const todayStories = getSynaxStories(info.coptic.month, info.coptic.day);
  const readingPin = window.BibleProgress ? window.BibleProgress.getPin() : null;

  const synHtml = todayStories.length
    ? todayStories.map(st => st.b
        ? `<details style="margin:6px 0"><summary style="cursor:pointer;font-weight:600">• ${esc(st.t)}</summary><div class="prayer" style="margin-top:6px;white-space:pre-line;font-size:var(--fs)">${esc(cleanSynHtml(st.b))}</div></details>`
        : `<p class="prayer" style="font-size:var(--fs);margin:6px 0">• ${esc(st.t)}</p>`).join('')
    : `<p class="prayer" style="font-size:var(--fs);margin:6px 0">تذكار جميع الشهداء والقديسين الأبرار، صلواتهم تكون معنا آمين.</p>`;

  const html = `
  <div class="hero">
    <h2>${greeting()} ✝</h2>
    <div style="opacity:.92;font-size:16px;margin-bottom:4px">كنيسة رئيس الملائكة ميخائيل والأنبا شنودة رئيس المتوحدين — بخوالد القارة</div>
    <div style="opacity:.8">${CopticCal.WEEKDAYS[now.getDay()]}</div>
    <div class="dates">
      <div><small>التاريخ الميلادي</small><b>${CopticCal.fmtGreg(now)}</b></div>
      <div><small>التاريخ القبطي</small><b>${CopticCal.fmtCoptic(info.coptic)}</b></div>
    </div>
    <div style="margin-top:12px">
      ${info.fast ? fastBadge(info.fast) : '<span class="badge b-feast">🍽 يوم إفطار (لا صوم اليوم)</span>'}
      ${info.feasts.map(f => `<span class="badge ${badgeClass(f.type)}">${esc(f.name)}</span>`).join('')}
      ${info.notes.map(n => `<div class="muted" style="color:#ffe9a8;font-size:14px;margin-top:4px">• ${esc(n)}</div>`).join('')}
      ${info.fast ? `<div style="font-size:14px;opacity:.88;margin-top:4px">${esc(info.fast.desc)}</div>` : ''}
    </div>
  </div>

  ${readingPin ? `<div class="card resume-banner">
    <div class="row" style="align-items:center;gap:8px">
      <div style="flex:1;min-width:160px">
        <div class="muted" style="font-size:13px">📍 آخر مكان وقفت عنده في قراءة الكتاب المقدس:</div>
        <b style="font-size:16.5px">${esc(readingPin.title)}</b>
      </div>
      <a class="btn gold" href="${readingPin.hash}">📖 كمّل القراءة من هنا</a>
    </div>
  </div>` : ''}

  <div class="grid g2">
    <div class="card">
      <h3 style="margin-top:0">🕯 صلاة الساعة الآن: ${esc(hour.name)}</h3>
      <p class="muted">${esc(hour.mystery)}</p>
      <div class="row"><a class="btn gold" href="#/agpeya/${hour.id}">ابدأ الصلاة الآن</a><a class="btn ghost" href="#/agpeya">كل ساعات الأجبية</a></div>
      <hr style="border:0;border-top:1px solid var(--line);margin:14px 0">
      <div class="row" style="justify-content:space-between"><b>صلواتك اليوم</b><span class="muted">${doneN} / ${AGPEYA_HOURS.length}</span></div>
      <div class="progress" style="margin:8px 0"><i style="width:${Math.round(doneN * 100 / AGPEYA_HOURS.length)}%"></i></div>
      <a class="muted" href="#/tracker">متابعة الصلاة اليومية ›</a>
    </div>
    <div class="card">
      <h3 style="margin-top:0">📖 آية اليوم</h3>
      ${vs.length ? `<div class="verse">${esc(dispVerse(vs.map(v => v.t).join(' ')))}<small>${esc(refLabel(vr))}</small></div>` :
        `<div class="verse">${esc(refLabel(vr))}</div>`}
      <div class="row" style="margin-top:10px;flex-wrap:wrap;gap:6px">
        <a class="btn ghost sm" href="#/bible/${vr.b}/${vr.c}">اقرأ الإصحاح كاملاً</a>
        <a class="btn gold sm" href="#/katamaros">📜 قراءات القطمارس اليوم</a>
        <a class="btn ghost sm" href="#/topics">آيات حسب الموضوع</a>
      </div>
    </div>
  </div>

  <div class="grid g2">
    <div class="card" style="margin:0">
      <h3 style="margin-top:0">💬 قول أبوي لليوم</h3>
      <div class="verse">«${esc(qd.q)}»<small>— ${esc(qd.f)}</small></div>
      <div style="margin-top:10px"><a class="btn ghost sm" href="#/patristic">المزيد من بستان الرهبان ›</a></div>
    </div>
    <div class="card" style="margin:0">
      <h3 style="margin-top:0">🕊 سنكسار اليوم — ${info.coptic.day} ${CopticCal.MONTHS[info.coptic.month - 1]}</h3>
      ${synHtml}
      <div class="row" style="margin-top:10px;gap:6px;flex-wrap:wrap">
        <a class="btn ghost sm" href="#/synaxarium/${info.coptic.month}/${info.coptic.day}">اقرأ السنكسار كاملاً ›</a>
        <a class="btn ghost sm" href="#/katamaros/annual/${info.coptic.month}-${info.coptic.day}">قراءات اليوم ›</a>
      </div>
    </div>
  </div>

  <h2>الأعياد والمناسبات القادمة</h2>
  <div class="grid g3">
    ${up.map(({ info: i, f, i: n }) => `<div class="card" style="margin:0"><span class="badge ${badgeClass(f.type)}">${n === 1 ? 'غداً' : 'بعد ' + n + ' يوم'}</span>
      <h3 style="margin:6px 0">${esc(f.name)}</h3><div class="muted">${CopticCal.fmtGreg(i.date)}<br>${CopticCal.fmtCoptic(i.coptic)}</div></div>`).join('')}
  </div>

  <h2>أقسام الموسوعة القبطية</h2>
  <div class="grid g4">
    ${[['agpeya', '🕯', 'الأجبية الكاملة', 'الصلوات السبع + القطع'],
      ['liturgy', '⛪', 'الخولاجي والقداس', 'الباسيلي والغريغوري والكيرلسي'],
      ['katamaros', '📜', 'القطمارس اليومي', 'قراءات الـ ٣٦٦ يوماً والمواسم'],
      ['synaxarium', '🕊', 'السنكسار الكامل', 'سير القديسين لـ ١٣ شهراً'],
      ['tasbeha', '🌟', 'التسبحة وكيهك', 'الهوسات وذكصولوجيات'],
      ['pascha', '✝️', 'أسبوع الآلام', 'البصخة والجمعة العظيمة'],
      ['bible', '📖', 'الكتاب المقدس', '٦٦ سفراً كاملاً'],
      ['saints', '👼', 'شفيعا الكنيسة', 'الملاك ميخائيل والأنبا شنودة'],
      ['liturgy/rituals', '🕯', 'طقوس خاصة', 'اللقان والسجدة والقنديل'],
      ['bible/dc', '📜', 'الأسفار القانونية الثانية', '٩ أسفار مكملة للعهد القديم'],
      ['hymns', '🎶', 'الألحان والترانيم', 'الألحان الصعبة ومدارس الأحد'],
      ['calendar', '🗓', 'التقويم والمحوّل', 'ميلادي ⇄ قبطي'],
      ['birthday', '🕊️', 'قدّيسو ميلادك', 'اعرف شفعاء يوم ميلادك القبطي'],
      ['quiz', '🎯', 'المسابقة الكنسية', 'أسئلة تفاعلية للشباب والأطفال'],
      ['confession', '🔒', 'الاعتراف وقائمة الصلاة', 'فحص ضمير + مرضى وراقدين'],
      ['card', '🖼️', 'مصمّم كروت الآيات', 'كروت جاهزة لحالة الواتساب']]
      .map(([id, ic, t, s]) => `<a class="tile" href="#/${id}"><span class="ic">${ic}</span><b>${t}</b><small>${s}</small></a>`).join('')}
  </div>`;
  return { title: 'الرئيسية', html };
};

/* ---------------- التقويم القبطي + محوّل التاريخ ---------------- */
Views.calendar = (ym, dsel) => {
  const now = new Date();
  let [y, m] = (ym || `${now.getFullYear()}-${now.getMonth() + 1}`).split('-').map(Number);
  const first = new Date(y, m - 1, 1), daysIn = new Date(y, m, 0).getDate();
  const prev = m === 1 ? `${y - 1}-12` : `${y}-${m - 1}`, next = m === 12 ? `${y + 1}-1` : `${y}-${m + 1}`;
  let cells = '';
  for (let i = 0; i < first.getDay(); i++) cells += '<div></div>';
  const selDay = dsel ? Number(dsel) : (y === now.getFullYear() && m === now.getMonth() + 1 ? now.getDate() : 1);
  for (let d = 1; d <= daysIn; d++) {
    const dt = new Date(y, m - 1, d), info = CopticCal.dayInfo(dt);
    const cl = ['d'];
    if (info.fast) cl.push(info.fast.level === 'strict' ? 'strict' : 'fast');
    if (info.feasts.some(f => !f.monthly)) cl.push('feast');
    if (dt.getDay() === 0) cl.push('sun');
    if (dt.toDateString() === now.toDateString()) cl.push('today');
    if (d === selDay) cl.push('sel');
    const c = info.coptic;
    const feast = info.feasts.find(f => !f.monthly) || info.feasts[0];
    cells += `<div class="${cl.join(' ')}" data-action="calday" data-y="${y}" data-m="${m}" data-d="${d}">
      <span class="g">${d}</span><span class="c">${c.day === 1 ? CopticCal.MONTHS[c.month - 1] + ' ' : ''}${c.day}</span>
      ${feast ? `<span class="e">${esc(feast.name)}</span>` : (info.fast ? `<span class="e" style="color:#b26a00">${esc(info.fast.name)}</span>` : '')}</div>`;
  }
  const sel = CopticCal.dayInfo(new Date(y, m - 1, selDay));
  const nowC = CopticCal.toCoptic(now);
  const pad = (n) => String(n).padStart(2, '0');
  const todayIso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

  const html = `
  <div class="row" style="margin-bottom:12px">
    <a class="btn ghost" href="#/calendar/${prev}">‹ السابق</a>
    <h2 style="margin:0;min-width:190px;text-align:center">${CopticCal.G_MONTHS[m - 1]} ${y}</h2>
    <a class="btn ghost" href="#/calendar/${next}">التالي ›</a>
    <a class="btn" href="#/calendar">اليوم</a>
    <span class="spacer"></span>
    <a class="btn ghost" href="#/feasts/${y}">الأعياد والأصوام لسنة ${y}</a>
  </div>
  <div class="legend"><span><i style="background:rgba(242,153,50,.4)"></i>صوم</span><span><i style="background:rgba(190,40,60,.4)"></i>صوم انقطاعي</span><span><i style="background:#2e7d4f"></i>عيد</span><span><i style="outline:3px solid var(--gold)"></i>اليوم</span></div>
  <div class="cal">${CopticCal.WEEKDAYS.map(w => `<div class="h">${w}</div>`).join('')}${cells}</div>
  <div class="card" id="day-detail" style="margin-top:16px">${dayDetail(sel)}</div>

  <h2>🔄 محوّل التاريخ (ميلادي ⇄ قبطي)</h2>
  <div class="grid g2">
    <div class="card" style="margin:0">
      <h3 style="margin-top:0">من ميلادي إلى قبطي</h3>
      <div class="row">
        <input type="date" id="conv-g" value="${todayIso}">
        <button class="btn gold" data-action="conv-g2c">تحويل</button>
      </div>
      <div id="conv-g-res" style="margin-top:10px"></div>
    </div>
    <div class="card" style="margin:0">
      <h3 style="margin-top:0">من قبطي إلى ميلادي</h3>
      <div class="row">
        <input type="number" id="conv-cd" min="1" max="30" value="${nowC.day}" style="width:72px" title="اليوم">
        <select id="conv-cm">${CopticCal.MONTHS.map((mn, i) => `<option value="${i + 1}" ${i + 1 === nowC.month ? 'selected' : ''}>${mn}</option>`).join('')}</select>
        <input type="number" id="conv-cy" min="1" max="2500" value="${nowC.year}" style="width:92px" title="السنة للشهداء">
        <button class="btn gold" data-action="conv-c2g">تحويل</button>
      </div>
      <div id="conv-c-res" style="margin-top:10px"></div>
    </div>
  </div>`;
  return { title: 'التقويم القبطي ومحوّل التاريخ', html, keepScroll: true };
};
function dayDetail(info) {
  const stories = getSynaxStories(info.coptic.month, info.coptic.day);
  const synTitles = stories.length ? stories.map(s => `• ${esc(s.t)}`).join('<br>') : (info.synaxarium ? esc(info.synaxarium) : '');
  return `<h3 style="margin-top:0">${CopticCal.WEEKDAYS[info.weekday]} ${CopticCal.fmtGreg(info.date)} — ${CopticCal.fmtCoptic(info.coptic)}</h3>
   ${info.fast ? `<p>${fastBadge(info.fast)} <span class="muted">${esc(info.fast.desc)}</span></p>` : '<p class="muted">لا صوم في هذا اليوم.</p>'}
   ${info.feasts.map(f => `<p><span class="badge ${badgeClass(f.type)}">${esc(f.name)}</span> <span class="muted">${esc(f.desc || '')}</span></p>`).join('')}
   ${info.notes.map(n => `<p class="muted">• ${esc(n)}</p>`).join('')}
   ${synTitles ? `<p class="prayer" style="font-size:var(--fs)">🕊 <b>السنكسار:</b><br>${synTitles}</p>` : ''}
   <div class="row" style="margin-top:10px;gap:8px;flex-wrap:wrap">
     <a class="btn gold sm" href="#/synaxarium/${info.coptic.month}/${info.coptic.day}">🕊 قراءة سنكسار هذا اليوم كاملاً</a>
     <a class="btn ghost sm" href="#/katamaros/annual/${info.coptic.month}-${info.coptic.day}">📜 قراءات القطمارس لهذا اليوم</a>
   </div>`;
}
Actions.calday = (t) => {
  $$('.cal .d.sel').forEach(x => x.classList.remove('sel')); t.classList.add('sel');
  $('#day-detail').innerHTML = dayDetail(CopticCal.dayInfo(new Date(+t.dataset.y, +t.dataset.m - 1, +t.dataset.d)));
};
Actions['conv-g2c'] = () => {
  const val = $('#conv-g').value; if (!val) return;
  const [y, m, d] = val.split('-').map(Number);
  const info = CopticCal.dayInfo(new Date(y, m - 1, d));
  $('#conv-g-res').innerHTML = `<div class="verse"><b>${CopticCal.WEEKDAYS[info.weekday]} — ${CopticCal.fmtCoptic(info.coptic)}</b>
    ${info.fast ? '<br>' + fastBadge(info.fast) : ''}
    ${info.feasts.map(f => '<br><span class="badge ' + badgeClass(f.type) + '">' + esc(f.name) + '</span>').join('')}</div>`;
};
Actions['conv-c2g'] = () => {
  const cy = +$('#conv-cy').value, cm = +$('#conv-cm').value;
  const maxD = CopticCal.daysInCopticMonth(cy, cm);
  const cd = Math.min(Math.max(1, +$('#conv-cd').value), maxD);
  const dt = CopticCal.fixedToDate(CopticCal.copticToFixed(cy, cm, cd));
  const info = CopticCal.dayInfo(dt);
  $('#conv-c-res').innerHTML = `<div class="verse"><b>${CopticCal.WEEKDAYS[info.weekday]} — ${CopticCal.fmtGreg(dt)}</b>
    ${info.fast ? '<br>' + fastBadge(info.fast) : ''}
    ${info.feasts.map(f => '<br><span class="badge ' + badgeClass(f.type) + '">' + esc(f.name) + '</span>').join('')}</div>`;
};

/* ---------------- الأعياد والأصوام ---------------- */
Views.feasts = (yearStr, tab) => {
  const year = Number(yearStr) || new Date().getFullYear();
  tab = tab || 'feasts';
  const today = CopticCal.dateToFixed(new Date());
  const head = `<div class="row" style="margin-bottom:12px"><a class="btn ghost" href="#/feasts/${year - 1}/${tab}">‹ ${year - 1}</a><h2 style="margin:0">${year}</h2><a class="btn ghost" href="#/feasts/${year + 1}/${tab}">${year + 1} ›</a>
    <span class="spacer"></span><div class="tabs" style="margin:0"><a class="${tab === 'feasts' ? 'on' : ''}" href="#/feasts/${year}/feasts">الأعياد</a><a class="${tab === 'fasts' ? 'on' : ''}" href="#/feasts/${year}/fasts">الأصوام</a></div></div>`;
  let body = '';
  if (tab === 'fasts') {
    body = `<div class="grid g2">${CopticCal.fastsOfYear(year).map(f => `<div class="card"><h3 style="margin-top:0">🌿 ${f.name}</h3>
      <p>من <b>${CopticCal.fmtGreg(f.from)}</b><br>إلى <b>${CopticCal.fmtGreg(f.to)}</b></p><p class="muted">${f.days} يوماً · ${CopticCal.fmtCoptic(CopticCal.toCoptic(f.from))}</p></div>`).join('')}</div>
      <div class="card"><b>الصوم الأسبوعي:</b> الأربعاء (تذكار التشاور لتسليم السيد المسيح) والجمعة (تذكار الصلب)، ما عدا الخمسين المقدسة وفترة عيدي الميلاد والغطاس.</div>`;
  } else {
    const ev = CopticCal.yearEvents(year).filter(e => ['lord-major', 'lord-minor', 'virgin', 'cross', 'other', 'angel', 'saint'].includes(e.type));
    const major = ev.filter(e => e.type === 'lord-major'), others = ev.filter(e => e.type !== 'lord-major');
    const tbl = (arr) => `<table class="list"><tr><th>المناسبة</th><th>ميلادي</th><th>قبطي</th><th></th></tr>${arr.map(e => {
      const diff = e.fixed - today;
      return `<tr><td><span class="badge ${badgeClass(e.type)}">${esc(e.name)}</span><div class="muted" style="font-size:13px">${esc(e.desc || '')}</div></td><td>${CopticCal.WEEKDAYS[e.date.getDay()]} ${CopticCal.fmtGreg(e.date)}</td><td>${CopticCal.fmtCoptic(e.coptic)}</td>
      <td class="muted">${diff === 0 ? 'اليوم' : diff > 0 ? 'بعد ' + diff + ' يوم' : ''}</td></tr>`;
    }).join('')}</table>`;
    body = `<h2>الأعياد السيدية الكبرى</h2><div class="card">${tbl(major)}</div><h2>الأعياد السيدية الصغرى وأعياد العذراء والملائكة والقديسين</h2><div class="card">${tbl(others)}</div>`;
  }
  return { title: 'الأعياد والأصوام', html: head + body };
};

/* ---------------- السنكسار الكامل (١٣ شهراً — ٣٦٦ يوماً) ---------------- */
Views.synaxarium = (mm, dd) => {
  const info = CopticCal.dayInfo(new Date());
  const month = Number(mm) || info.coptic.month;
  const focusDay = Number(dd) || (month === info.coptic.month ? info.coptic.day : 0);
  const maxD = month === 13 ? 6 : 30;
  const hasFull = !!(window.SYNAXARIUM_FULL && Object.keys(window.SYNAXARIUM_FULL).length);

  let blocks = '';
  for (let d = 1; d <= maxD; d++) {
    const stories = getSynaxStories(month, d);
    const monthly = month <= 12 ? (d === 12 ? 'تذكار رئيس الملائكة ميخائيل' : d === 21 ? 'تذكار السيدة العذراء مريم' : d === 29 ? 'تذكار البشارة والميلاد والقيامة' : '') : '';
    const isToday = info.coptic.month === month && info.coptic.day === d;
    const isOpen = (focusDay === d);
    const summaryTitles = stories.map(s => s.t).join(' • ') || monthly || 'تذكار القديسين';
    const searchBlob = `${d} ${CopticCal.MONTHS[month - 1]} ${monthly} ` + stories.map(s => s.t + ' ' + s.b).join(' ');

    const bodyHtml = stories.map((st, idx) => `
      <div class="card" style="margin:8px 0">
        <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:6px">
          <h3 style="margin:0;flex:1">🕊 ${esc(st.t)}</h3>
          ${st.b ? `<button class="btn ghost sm" data-action="copytxt" data-target="#syn-${month}-${d}-${idx}">📋 نسخ</button>
          <button class="btn ghost sm" data-action="speak" data-target="#syn-${month}-${d}-${idx}">🔊 استماع</button>
          <button class="btn ghost sm" data-action="stopspeak">⏹</button>` : ''}
        </div>
        ${st.b ? `<div class="prayer" id="syn-${month}-${d}-${idx}" style="white-space:pre-line">${esc(cleanSynHtml(st.b))}</div>` : ''}
      </div>`).join('');

    blocks += `<details class="section syn-row" id="synday-${d}" data-t="${esc(searchBlob)}" ${isOpen ? 'open' : ''}>
      <summary style="${isToday ? 'color:var(--gold);font-weight:700' : ''}">
        <span><b>${d} ${CopticCal.MONTHS[month - 1]}</b>${isToday ? ' <span class="badge b-lord">اليوم</span>' : ''}</span>
        <span class="muted" style="font-weight:400;margin-right:8px">— ${esc(summaryTitles.slice(0, 110))}${summaryTitles.length > 110 ? '…' : ''}</span>
      </summary>
      <div class="body">
        ${monthly ? `<div style="margin-bottom:8px"><span class="badge b-saint">✨ ${esc(monthly)}</span></div>` : ''}
        ${bodyHtml || '<p class="muted">لا توجد سيرة مسجلة لهذا اليوم.</p>'}
        <div style="margin-top:8px"><a class="btn ghost sm" href="#/katamaros/annual/${month}-${d}">📜 قراءات القطمارس ليوم ${d} ${CopticCal.MONTHS[month - 1]}</a></div>
      </div>
    </details>`;
  }

  return {
    title: 'السنكسار اليومي الكامل',
    html: `
      <div class="tabs">${CopticCal.MONTHS.map((n, i) => `<a class="${month === i + 1 ? 'on' : ''}" href="#/synaxarium/${i + 1}">${n}</a>`).join('')}</div>
      <div class="card row" style="flex-wrap:wrap;gap:8px;margin-bottom:12px">
        <div style="flex:1;min-width:220px">
          <b>🕊 السنكسار القبطي — شهر ${CopticCal.MONTHS[month - 1]}</b>
          <div class="muted" style="font-size:13px">${hasFull ? 'السنكسار الكامل لـ ٣٦٦ يوماً بالسير والتفاصيل (أوفلاين)' : 'مختصر السنكسار'}</div>
        </div>
        <div class="row" style="gap:6px;flex-wrap:wrap">
          <a class="btn gold sm" href="#/synaxarium/${info.coptic.month}/${info.coptic.day}">📅 سنكسار اليوم</a>
          <button class="btn ghost sm" data-action="syn-toggle-all" data-open="0">📂 فتح كل أيام الشهر</button>
          <button class="btn ghost sm" data-action="fs" data-d="-1">أ-</button>
          <button class="btn ghost sm" data-action="fs" data-d="1">أ+</button>
        </div>
      </div>
      <input type="search" id="synf" placeholder="ابحث في سير قديسي شهر ${CopticCal.MONTHS[month - 1]} (أو استخدم البحث الشامل أعلى الصفحة للبحث في كل السنة)..." style="width:100%;margin-bottom:12px">
      ${blocks}`,
    after: () => {
      const inp = $('#synf');
      if (inp) inp.addEventListener('input', (e) => {
        const q = normAr(e.target.value);
        $$('.syn-row').forEach(r => {
          const match = !q || normAr(r.dataset.t).includes(q);
          r.style.display = match ? '' : 'none';
          if (q && match) r.open = true;
        });
      });
      if (focusDay) {
        const el = $('#synday-' + focusDay);
        if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
      }
    },
  };
};

Actions['syn-toggle-all'] = (btn) => {
  const open = btn.dataset.open !== '1';
  btn.dataset.open = open ? '1' : '0';
  btn.textContent = open ? '📂 طيّ كل أيام الشهر' : '📂 فتح كل أيام الشهر';
  $$('.syn-row').forEach(el => { el.open = open; });
};

