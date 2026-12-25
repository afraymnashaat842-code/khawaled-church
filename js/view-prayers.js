/* ============================================================
   view-prayers.js - الأجبية الكاملة + الصلوات والأدعية + الألحان والترانيم
   ============================================================ */
function markPrayed(id) {
  const t = store.get('tracker', {}); const k = todayKey();
  t[k] = t[k] || {}; t[k][id] = !t[k][id]; store.set('tracker', t);
  return t[k][id];
}

function renderLxxPsalms(list) {
  const parts = list.flatMap(n => psalmLxxToHebrew(n).map(x => ({ ...x, lxx: n })));
  return parts.map(p => `<div class="psalm-title">مزمور ${p.lxx}${p.p !== p.lxx ? ` <small class="muted">(بالكتاب المقدس: مزمور ${p.p})</small>` : ''}${p.f ? ` (${p.f}-${p.t})` : ''}</div>${renderVerses({ b: 18, c: p.p, v: p.f, v2: p.t })}`).join('');
}

Views.agpeya = (id) => {
  const cur = currentHour();
  if (!id) {
    const tr = store.get('tracker', {})[todayKey()] || {};
    const doneN = AGPEYA_HOURS.filter(h => tr[h.id]).length;
    return {
      title: 'الأجبية المقدسة - صلوات الساعات السبع',
      html: `
        <div class="mc-hero" style="margin-bottom:12px">
          <div class="mc-hero-top">
            <div>
              <div class="mc-hero-greet">🕯 الأجبية المقدسة</div>
              <div class="mc-hero-church">«سبع مرات في النهار سبّحتك على أحكام عدلك» (مز ١١٩: ١٦٤)</div>
            </div>
            <div class="mc-hero-day">${doneN} / ${AGPEYA_HOURS.length} اليوم</div>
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
          <button class="btn ghost sm" data-action="fs" data-d="-1">أ-</button><button class="btn ghost sm" data-action="fs" data-d="1">أ+</button>
          <button class="btn ghost sm" data-action="speak" data-target="#pray-txt">🔊 استماع</button>
          <button class="btn ghost sm" data-action="stopspeak">⏹</button></div>
          <p class="prayer big" id="pray-txt">${esc(ex.text)}</p></div>
          <a class="btn ghost" href="#/agpeya">‹ العودة للأجبية</a>`,
      };
    }
  }
  const h = AGPEYA_HOURS.find(x => x.id === id) || AGPEYA_HOURS[0];
  const idx = AGPEYA_HOURS.indexOf(h);
  const prev = AGPEYA_HOURS[idx - 1], next = AGPEYA_HOURS[idx + 1];
  const tr = store.get('tracker', {})[todayKey()] || {};

  let body = `
    <div class="card"><div class="row"><span class="badge b-lord">${h.time}</span><b>${esc(h.mystery)}</b><span class="spacer"></span>
      <span class="fs-ctl">
        <button class="btn ghost sm" data-action="fs" data-d="-1">أ-</button>
        <button class="btn ghost sm" data-action="fs" data-d="1">أ+</button>
        <button class="btn ghost sm" data-action="print">🖨 طباعة</button>
      </span></div></div>

    <details class="section" open><summary>١. مقدمة الصلاة (أبانا الذي، صلاة الشكر، المزمور الخمسون)</summary><div class="body">
      <p class="prayer"><b>${COMMON.opening}</b>\n\n<b>الصلاة الربانية:</b>\n${COMMON.lords}\n\n<b>صلاة الشكر:</b>\n${COMMON.thanks}</p>
      <div class="psalm-title">المزمور الخمسون (بالكتاب المقدس: مزمور ٥١)</div>
      ${renderVerses({ b: 18, c: 51 })}
      ${h.hasMorningIntro ? `<hr style="border:0;border-top:1px solid var(--line);margin:14px 0"><p class="prayer"><b>تسبحة باكر:</b>\n${AGPEYA_COMMON.comeLetUsWorship}</p>${refBlock(h.pauline, 'فصل من رسالة معلمنا بولس الرسول إلى أهل أفسس (٤: ١-٥)')}` : ''}
    </div></details>`;

  if (h.watches) {
    h.watches.forEach((w, i) => {
      const pHtml = w.psalms.map(p => {
        if (p.lxx) return renderLxxPsalms([p.lxx]);
        return `<div class="psalm-title">${esc(p.title || ('مزمور ' + p.p))}</div>${renderVerses({ b: 18, c: p.p, v: p.f, v2: p.t })}`;
      }).join('');
      body += `<details class="section" ${i === 0 ? 'open' : ''}><summary>${i + 2}. ${esc(w.name)}</summary><div class="body">
        ${pHtml}
        ${refBlock(w.gospel, 'الإنجيل: ' + refLabel(w.gospel))}
        <p class="prayer"><b>والمجد لله دائماً.</b></p>
        <div class="psalm-title">القطعة</div>
        <p class="prayer">${esc(w.piece)}</p>
      </div></details>`;
    });
  } else {
    body += `<details class="section"><summary>٢. مزامير الساعة (${h.psalmsLXX.length} مزموراً)</summary><div class="body">
        ${renderLxxPsalms(h.psalmsLXX)}
      </div></details>
      <details class="section" open><summary>٣. الإنجيل المقدس: ${esc(refLabel(h.gospel))}</summary><div class="body">
        ${renderVerses(h.gospel)}
        <p class="prayer"><b>والمجد لله دائماً أبدياً آمين.</b></p>
      </div></details>
      <details class="section" open><summary>٤. القطع (${h.pieces.length})</summary><div class="body">
        ${h.pieces.map(pc => `<div class="psalm-title">${esc(pc.title)}</div><p class="prayer">${esc(pc.text)}</p>`).join('')}
      </div></details>`;
  }

  if (h.hasGloria) {
    body += `<details class="section"><summary>٥. تسبحة الملائكة والتريصاجيون وقانون الإيمان</summary><div class="body">
      <div class="psalm-title">تسبحة الملائكة (المجد لله في الأعالي)</div><p class="prayer">${AGPEYA_COMMON.gloriaInExcelsis}</p>
      <div class="psalm-title">التريصاجيون (قدوس الله)</div><p class="prayer">${COMMON.trisagion}</p>
      <div class="psalm-title">مقدمة قانون الإيمان</div><p class="prayer">${AGPEYA_COMMON.introCreed}</p>
      <div class="psalm-title">قانون الإيمان الأرثوذكسي</div><p class="prayer">${COMMON.creed}</p>
    </div></details>`;
  }

  body += `
    <details class="section"><summary>كيرياليصون ٤١ مرة + قدوس قدوس قدوس</summary><div class="body">
      <div class="counter"><div class="n" id="kyrie-n">0</div><div><div><b>يا رب ارحم (كيرياليصون)</b> — الهدف ٤١ مرة</div>
      <div class="row" style="margin-top:6px"><button class="btn gold" data-action="kyrie">✝ يا رب ارحم</button><button class="btn ghost sm" data-action="kyrie-reset">إعادة</button></div></div></div>
      <div class="psalm-title" style="margin-top:16px">قدوس قدوس قدوس</div>
      <p class="prayer">${AGPEYA_COMMON.holyHolyHoly}</p>
    </div></details>
    <details class="section" open><summary>التحليل الخاص بالساعة</summary><div class="body"><p class="prayer">${esc(h.absolution)}</p></div></details>
    <details class="section"><summary>طلبة تُتلى آخر كل ساعة (ارحمنا يا الله ثم ارحمنا)</summary><div class="body"><p class="prayer">${AGPEYA_COMMON.endOfEveryHour}\n\n${COMMON.lords}</p></div></details>
    <div class="row" style="margin-top:16px">
      ${next ? `<a class="btn ghost" href="#/agpeya/${next.id}">‹ ${next.name}</a>` : ''}
      <button class="btn gold" data-action="prayed" data-id="${h.id}">${tr[h.id] ? '✅ مُسجَّلة اليوم' : '✅ أتممتُ هذه الصلاة'}</button>
      ${prev ? `<a class="btn ghost" href="#/agpeya/${prev.id}">${prev.name} ›</a>` : ''}
      <span class="spacer"></span><a class="btn ghost" href="#/agpeya">كل الساعات</a>
    </div>`;

  return { title: 'الأجبية - ' + h.name, html: body };
};

Actions.fs = (t) => { settings.fs = Math.max(14, Math.min(34, settings.fs + 2 * Number(t.dataset.d))); saveSettings(); };
Actions.kyrie = () => { const el = $('#kyrie-n'); const n = (+el.textContent + 1); el.textContent = n; if (n === 41) toast('أكملتَ ٤١ مرة كيرياليصون 🙏'); };
Actions['kyrie-reset'] = () => { $('#kyrie-n').textContent = 0; };
Actions.prayed = (t) => {
  const ok = markPrayed(t.dataset.id);
  t.textContent = ok ? '✅ مُسجَّلة اليوم' : '✅ أتممتُ هذه الصلاة';
  toast(ok ? 'تم تسجيل الصلاة في سجل اليوم ✅' : 'تم إلغاء التسجيل');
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
        <button class="btn gold sm" data-action="hymn-toggle-add">➕ إضافة</button>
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
