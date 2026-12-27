/* ============================================================
   view-liturgy.js — الخولاجي والقداس الإلهي + التسبحة + البصخة
   تطوير عملي للصلاة داخل الكنيسة:
   - وضع صلاة عملي (يخفي السريات والصلوات البديلة) / النص الكامل
   - زر مستقل لإخفاء/إظهار الإرشادات الطقسية فوراً بدون فقدان موضع القراءة
   - عرض متزامن سطر بسطر للعربي والقبطي المعرّب (عمودين / تحت بعض / عربي / قبطي)
   - تحكم في حجم ونوع الخط (عادي / عريض للقداس / خط نسخ)
   - فهرس قفز سريع لمراحل القداس + تلوين أدوار الكاهن والشماس والشعب
   ============================================================ */

(function ensureLitProStyles() {
  if (document.getElementById('lit-pro-styles')) return;
  const st = document.createElement('style');
  st.id = 'lit-pro-styles';
  st.textContent = `
    .lit-sticky-bar {
      position: sticky;
      top: 0;
      z-index: 40;
      background: var(--card, #fff);
      border: 1.5px solid var(--gold, #c59b27);
      border-radius: 14px;
      padding: 10px 12px;
      margin-bottom: 12px;
      box-shadow: 0 6px 18px rgba(0,0,0,.10);
    }
    .lit-ctl-row {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      align-items: center;
    }
    .lit-seg {
      display: inline-flex;
      border: 1px solid var(--line, rgba(128,128,128,.3));
      border-radius: 999px;
      overflow: hidden;
      background: rgba(128,128,128,.06);
    }
    .lit-seg button {
      border: 0;
      background: transparent;
      color: inherit;
      padding: 5px 10px;
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
    }
    .lit-seg button.on {
      background: #4a0f1f;
      color: #f7e2a0;
    }
    .lit-jump-bar {
      display: flex;
      gap: 6px;
      overflow-x: auto;
      padding: 8px 2px 4px;
      margin-top: 6px;
      border-top: 1px dashed var(--line, rgba(128,128,128,.25));
      -webkit-overflow-scrolling: touch;
      scrollbar-width: thin;
    }
    .lit-jump-pill {
      flex: 0 0 auto;
      background: rgba(197,155,39,.13);
      color: inherit;
      border: 1px solid rgba(197,155,39,.5);
      border-radius: 999px;
      padding: 4px 11px;
      font-size: 12.5px;
      font-weight: 700;
      text-decoration: none;
      cursor: pointer;
      white-space: nowrap;
    }
    .lit-jump-pill:hover {
      background: #4a0f1f;
      color: #f7e2a0;
    }
    .lit-stage-hdr {
      margin: 18px 0 10px;
      padding: 9px 14px;
      border-radius: 12px;
      background: linear-gradient(135deg, #4a0f1f, #6e1830);
      color: #f7e2a0;
      font-size: 16.5px;
      font-weight: 800;
      scroll-margin-top: 115px;
      border-right: 4px solid #e5c158;
    }
    .lit-subhdr {
      margin: 12px 0 6px;
      padding: 4px 10px;
      border-right: 3px solid var(--gold, #c59b27);
      background: rgba(197,155,39,.10);
      border-radius: 6px;
      font-size: 13.5px;
      font-weight: 800;
      color: var(--ink, inherit);
    }
    .lit-bilingual {
      display: grid;
      grid-template-columns: 1fr;
      gap: 10px;
    }
    .lit-bilingual.cols-2 {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: 12px;
      align-items: start;
    }
    .lit-pair {
      display: grid;
      grid-template-columns: 1fr;
      gap: 6px;
      margin: 7px 0;
    }
    .lit-pair.cols-2 {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: 10px;
      align-items: stretch;
    }
    @media (max-width: 680px) {
      .lit-bilingual.cols-2,
      .lit-pair.cols-2 {
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        gap: 7px;
      }
      .lit-bilingual.cols-2 .lit-col-box,
      .lit-pair.cols-2 .lit-col-box {
        padding: 8px 9px;
      }
    }
    .lit-col-box {
      padding: 10px 12px;
      border-radius: 10px;
      background: rgba(128,128,128,.04);
      border: 1px solid var(--line, rgba(128,128,128,.18));
    }
    .lit-col-coptic {
      background: rgba(197,155,39,.08);
      border-color: rgba(197,155,39,.42);
    }
    .lit-col-lbl {
      font-size: 11.5px;
      font-weight: 800;
      opacity: .78;
      margin-bottom: 4px;
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .lit-line { margin: 4px 0; line-height: 1.85; }
    .lit-sp {
      display: inline-block;
      font-size: 12px;
      font-weight: 800;
      padding: 2px 9px;
      border-radius: 999px;
      margin: 10px 0 4px;
    }
    .lit-sp-priest { background: rgba(139,26,46,.16); color: #9c1b32; border: 1px solid rgba(139,26,46,.35); }
    .lit-sp-deacon { background: rgba(180,126,12,.18); color: #8c5a00; border: 1px solid rgba(180,126,12,.4); }
    .lit-sp-people { background: rgba(27,94,54,.16); color: #166135; border: 1px solid rgba(27,94,54,.35); }
    [data-theme="dark"] .lit-sp-priest { background: rgba(255,110,130,.2); color: #ff9eaa; }
    [data-theme="dark"] .lit-sp-deacon { background: rgba(229,193,88,.22); color: #f7e2a0; }
    [data-theme="dark"] .lit-sp-people { background: rgba(110,224,155,.2); color: #9cf2bc; }
    .lit-rubric {
      font-size: 0.86em;
      opacity: .80;
      font-style: italic;
      padding: 5px 10px;
      border-right: 3px solid rgba(197,155,39,.65);
      background: rgba(197,155,39,.07);
      border-radius: 6px;
      margin: 6px 0;
      line-height: 1.75;
    }
    .lit-hide-rubrics .lit-rubric {
      display: none !important;
    }
    .lit-secret-badge {
      display: inline-block;
      font-size: 11px;
      padding: 1px 7px;
      border-radius: 999px;
      background: rgba(128,128,128,.18);
      margin-right: 6px;
      font-weight: 700;
    }
    .lit-font-bold .prayer, .lit-font-bold .lit-line { font-weight: 700 !important; letter-spacing: 0.1px; }
    .lit-font-naskh .prayer, .lit-font-naskh .lit-line {
      font-family: "Traditional Arabic", "Amiri", "Arabic Typesetting", "Noto Naskh Arabic", Georgia, serif !important;
      line-height: 2.0 !important;
    }
    .lit-quick-link-box {
      background: rgba(197,155,39,.12);
      border: 1.5px dashed #c59b27;
      border-radius: 12px;
      padding: 10px 13px;
      margin-bottom: 12px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 13.5px;
    }
  `;
  document.head.appendChild(st);
})();

function getLitPrefs() {
  return {
    mode: store.get('lit_mode', 'practical'),     // 'practical' | 'full'
    rubrics: store.get('lit_rubrics', 'hide'),    // 'hide' | 'show'
    lang: store.get('lit_lang', 'both'),          // 'both' | 'ar' | 'coptic'
    cols: store.get('lit_cols', 'stack'),         // 'stack' | '2col'
    font: store.get('lit_font', 'normal'),        // 'normal' | 'bold' | 'naskh'
  };
}

function renderSpeakerBadge(role) {
  const who = role === 'priest' ? 'الكاهن' : role === 'deacon' ? 'الشماس' : 'الشعب';
  const cls = role === 'priest' ? 'lit-sp-priest' : role === 'deacon' ? 'lit-sp-deacon' : 'lit-sp-people';
  const ico = role === 'priest' ? '✝' : role === 'deacon' ? '🕯' : '🙏';
  return `<div><span class="lit-sp ${cls}">${ico} ${who}</span></div>`;
}

function formatPrayerLines(text, isCopticBox) {
  const lines = String(text || '').split('\n');
  let html = '';
  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i].trim();
    if (!ln) continue;
    const spMatch = ln.match(/^(الكاهن|الشماس|الشعب|المرتلون)\s*[:：]\s*(.*)$/);
    if (spMatch) {
      const who = spMatch[1];
      const rest = spMatch[2].trim();
      const role = who === 'الكاهن' ? 'priest' : who === 'الشماس' ? 'deacon' : 'people';
      html += renderSpeakerBadge(role);
      if (rest) html += `<div class="lit-line prayer">${esc(rest)}</div>`;
      continue;
    }
    const isRubric = !isCopticBox && /^(?:ثم ي|وهنا ي|يلتفت|يرشم|يبخر|يصعد|ينزل|وأثناء|وفي أيام|وفي حضور|ملحوظة|ملاحظة|تنبيه|هنا إن|في وجود)/.test(ln);
    if (isRubric) {
      html += `<div class="lit-rubric">📌 ${esc(ln)}</div>`;
    } else {
      html += `<div class="lit-line prayer">${esc(ln)}</div>`;
    }
  }
  return html;
}

function renderBlocksBody(blocks, prefs) {
  let html = '';
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (!Array.isArray(b) || !b.length) continue;
    const kind = b[0];
    if (kind === 'sp') {
      html += renderSpeakerBadge(b[1]);
    } else if (kind === 'h') {
      html += `<div class="lit-subhdr">✦ ${esc(b[1])}</div>`;
    } else if (kind === 'r') {
      html += `<div class="lit-rubric">📌 ${esc(b[1])}</div>`;
    } else if (kind === 'p') {
      const ar = (b[1] || '').trim();
      const co = (b[2] || '').trim();
      const hasCo = Boolean(co);
      const showAr = prefs.lang === 'both' || prefs.lang === 'ar' || !hasCo;
      const showCo = hasCo && (prefs.lang === 'both' || prefs.lang === 'coptic');
      const twoCol = showAr && showCo && prefs.cols === '2col';

      if (showAr && showCo) {
        html += `<div class="lit-pair ${twoCol ? 'cols-2' : ''}">
          <div class="lit-col-box">
            <div class="lit-col-lbl">📖 العربي</div>
            <div class="lit-line prayer">${esc(ar)}</div>
          </div>
          <div class="lit-col-box lit-col-coptic">
            <div class="lit-col-lbl">Ⲁ القبطي المعرّب</div>
            <div class="lit-line prayer">${esc(co)}</div>
          </div>
        </div>`;
      } else if (showCo) {
        html += `<div class="lit-pair"><div class="lit-col-box lit-col-coptic">
          <div class="lit-col-lbl">Ⲁ القبطي المعرّب</div>
          <div class="lit-line prayer">${esc(co)}</div>
        </div></div>`;
      } else if (ar) {
        html += `<div class="lit-pair"><div class="lit-col-box">
          <div class="lit-line prayer">${esc(ar)}</div>
        </div></div>`;
      }
    }
  }
  return html;
}

function renderRoleBlock(item, prefs, idxId) {
  const cls = item.role === 'priest' ? 'role-priest' : item.role === 'deacon' ? 'role-deacon' : 'role-people';
  const lbl = item.role === 'priest' ? 'الكاهن' : item.role === 'deacon' ? 'الشماس' : 'الشعب';
  const hasBlocks = Array.isArray(item.blocks) && item.blocks.length > 0;
  const hasCo = hasBlocks
    ? Boolean(item.hasCo || item.blocks.some(b => b[0] === 'p' && b[2] && b[2].trim()))
    : Boolean(item.coptic && item.coptic.trim());

  let inner = '';
  if (hasBlocks) {
    inner = renderBlocksBody(item.blocks, prefs);
  } else {
    const showAr = prefs.lang === 'both' || prefs.lang === 'ar' || !hasCo;
    const showCo = hasCo && (prefs.lang === 'both' || prefs.lang === 'coptic');
    const twoCol = showAr && showCo && prefs.cols === '2col';

    if (showAr && showCo) {
      inner = `<div class="lit-bilingual ${twoCol ? 'cols-2' : ''}">
        <div class="lit-col-box">
          <div class="lit-col-lbl">📖 العربي</div>
          ${formatPrayerLines(item.text, false)}
        </div>
        <div class="lit-col-box lit-col-coptic">
          <div class="lit-col-lbl">Ⲁ القبطي المعرّب</div>
          ${formatPrayerLines(item.coptic, true)}
        </div>
      </div>`;
    } else if (showCo) {
      inner = `<div class="lit-col-box lit-col-coptic">
        <div class="lit-col-lbl">Ⲁ القبطي المعرّب</div>
        ${formatPrayerLines(item.coptic, true)}
      </div>`;
    } else {
      inner = `<div class="lit-col-box">${formatPrayerLines(item.text, false)}</div>`;
    }
  }

  return `<details class="section lit-sec ${item.secret ? 'lit-is-secret' : ''}" id="${idxId}" open>
    <summary>
      <span class="role-tag ${cls}">${lbl}</span>
      <b>${esc(item.title)}</b>
      ${item.secret ? '<span class="lit-secret-badge">سرية / اختيارية</span>' : ''}
      ${hasCo ? '<span class="lit-secret-badge" style="color:var(--gold,#b88a24)">Ⲁ قبطي</span>' : ''}
    </summary>
    <div class="body">${inner}</div>
  </details>`;
}

function buildFontControlHtml(prefs, targetPrefix) {
  return `
    <div class="lit-seg" title="حجم الخط">
      <button type="button" data-action="fs" data-d="-1">أ-</button>
      <button type="button" data-action="fs" data-d="1">أ+</button>
    </div>
    <div class="lit-seg" title="نوع الخط للقداس">
      <button type="button" class="${prefs.font === 'normal' ? 'on' : ''}" data-action="${targetPrefix}-font" data-v="normal">عادي</button>
      <button type="button" class="${prefs.font === 'bold' ? 'on' : ''}" data-action="${targetPrefix}-font" data-v="bold">عريض</button>
      <button type="button" class="${prefs.font === 'naskh' ? 'on' : ''}" data-action="${targetPrefix}-font" data-v="naskh">خط نسخ</button>
    </div>`;
}

/* ---------------- 1. الخولاجي والقداس الإلهي ---------------- */
Views.liturgy = (tab) => {
  tab = tab || 'basil';
  const L = window.LITURGY_BOOK || null;
  const prefs = getLitPrefs();

  const tabs = [
    ['basil', '🍞 القداس الباسيلي'],
    ['gregory', '✝ القداس الغريغوري'],
    ['cyril', '🕯 القداس الكيرلسي'],
    ['bokhour', '🌅 رفع بخور عشية وباكر'],
    ['fractions', '📜 صلوات القسم'],
    ['responses', '🎵 مردات الشماس والشعب'],
    ['rituals', '🕯 طقوس خاصة'],
  ];

  const renderToolbar = (titleText, subText, stages, showModeFilter) => {
    const jumpHtml = (stages && stages.length > 1)
      ? `<div class="lit-jump-bar">
          ${stages.map((s, si) => `<button type="button" class="lit-jump-pill" data-action="lit-jump" data-target="lit-stg-${si}">${esc(s.section)}</button>`).join('')}
        </div>`
      : '';

    return `<div class="lit-sticky-bar">
      <div class="lit-ctl-row" style="justify-content:space-between;margin-bottom:7px">
        <div style="min-width:180px;flex:1">
          <b style="font-size:15.5px">⛪ ${esc(titleText)}</b>
          ${subText ? `<div class="muted" style="font-size:12.5px;margin-top:1px">${esc(subText)}</div>` : ''}
        </div>
        <button class="btn ghost sm" data-action="lit-toggle-all" data-open="1">📂 طيّ الكل</button>
        <button class="btn ghost sm" data-action="print">🖨</button>
      </div>
      <div class="lit-ctl-row">
        ${showModeFilter ? `<div class="lit-seg" title="فلتر التركيز أثناء الصلاة">
          <button type="button" class="${prefs.mode === 'practical' ? 'on' : ''}" data-action="lit-set-mode" data-v="practical">🙏 صلاة عملية</button>
          <button type="button" class="${prefs.mode === 'full' ? 'on' : ''}" data-action="lit-set-mode" data-v="full">📖 كامل (بالسريات)</button>
        </div>` : ''}
        <div class="lit-seg" title="إظهار أو إخفاء الإرشادات الطقسية">
          <button type="button" class="${prefs.rubrics === 'hide' ? 'on' : ''}" data-action="lit-set-rubrics" data-v="hide">🚫 بدون إرشادات</button>
          <button type="button" class="${prefs.rubrics === 'show' ? 'on' : ''}" data-action="lit-set-rubrics" data-v="show">📌 إرشادات طقسية</button>
        </div>
        <div class="lit-seg" title="لغة العرض">
          <button type="button" class="${prefs.lang === 'both' ? 'on' : ''}" data-action="lit-set-lang" data-v="both">عربي + قبطي</button>
          <button type="button" class="${prefs.lang === 'ar' ? 'on' : ''}" data-action="lit-set-lang" data-v="ar">عربي فقط</button>
          <button type="button" class="${prefs.lang === 'coptic' ? 'on' : ''}" data-action="lit-set-lang" data-v="coptic">قبطي معرّب</button>
        </div>
        ${prefs.lang === 'both' ? `<div class="lit-seg" title="تخطيط العربي والقبطي">
          <button type="button" class="${prefs.cols === 'stack' ? 'on' : ''}" data-action="lit-set-cols" data-v="stack">تحت بعض</button>
          <button type="button" class="${prefs.cols === '2col' ? 'on' : ''}" data-action="lit-set-cols" data-v="2col">عمودين</button>
        </div>` : ''}
        ${buildFontControlHtml(prefs, 'lit')}
      </div>
      ${jumpHtml}
    </div>
    <input type="search" id="lit-q" placeholder="🔍 ابحث سريعاً عن أي صلاة أو أوشية أو مرد في هذا القداس..." style="width:100%;margin-bottom:12px">`;
  };

  const renderStages = (secs) => {
    let hiddenCount = 0;
    const html = (secs || []).map((sec, si) => {
      const items = (sec.items || []).filter(it => {
        if (prefs.mode === 'practical' && it.secret) { hiddenCount++; return false; }
        return true;
      });
      if (!items.length) return '';
      return `<h2 class="lit-stage-hdr" id="lit-stg-${si}">${esc(sec.section)}</h2>`
        + items.map((it, ii) => renderRoleBlock(it, prefs, `lit-item-${si}-${ii}`)).join('');
    }).join('');
    const note = hiddenCount > 0
      ? `<div class="muted" style="font-size:12.5px;margin-bottom:10px">✨ وضع <b>الصلاة العملية</b> أخفى <b>${hiddenCount}</b> صلاة سرية/بديلة لعدم التشتت أثناء القداس — اضغط «📖 كامل (بالسريات)» بالأعلى لإظهارها.</div>`
      : '';
    return note + html;
  };

  let content = '';
  if (tab === 'bokhour') {
    const secs = (L && L.bokhour) ? L.bokhour : [{ section: 'رفع بخور عشية وباكر', items: RAFA_BOKHOUR }];
    content = renderToolbar('رفع بخور عشية وباكر', 'مرتب حسب خطوات الصلاة الفعلية في الكنيسة.', secs, true)
      + renderStages(secs);
  } else if (tab === 'gregory') {
    if (L && L.gregory) {
      const preNote = `<div class="lit-quick-link-box">
        <span>📌 <b>تنبيه طقسي:</b> القداس الغريغوري يبدأ عملياً من <b>صلاة الصلح</b> بعد قانون الإيمان؛ أما تقديم الحمل والقراءات فمشتركة مع الباسيلي.</span>
        <a class="btn gold sm" href="#/liturgy/basil">⬅ افتح تقديم الحمل والقراءات</a>
      </div>`;
      content = renderToolbar('القداس الغريغوري المقدس', 'موجّه كله لله الابن — مُقسّم لـ ٥ مراحل واضحة مع القبطي المعرّب.', L.gregory, true)
        + preNote
        + renderStages(L.gregory);
    } else {
      content = LITURGY_OTHER.map(x => `<div class="card"><h3 style="margin-top:0">⛪ ${esc(x.title)}</h3><p class="muted">${esc(x.desc)}</p><div class="verse" style="white-space:pre-wrap">${esc(x.excerpt)}</div></div>`).join('');
    }
  } else if (tab === 'cyril') {
    if (L && L.cyril) {
      const preNote = `<div class="lit-quick-link-box">
        <span>📌 <b>تنبيه طقسي:</b> يبدأ القداس الكيرلسي من <b>صلاة الصلح</b> بعد قانون الإيمان (تقديم الحمل والقراءات في الباسيلي).</span>
        <a class="btn gold sm" href="#/liturgy/basil">⬅ افتح تقديم الحمل والقراءات</a>
      </div>`;
      content = renderToolbar('القداس الكيرلسي المقدس', 'لمارمرقس الرسول والبابا كيرلس عمود الدين — مُقسّم لـ ٤ مراحل.', L.cyril, true)
        + preNote
        + renderStages(L.cyril);
    } else {
      content = LITURGY_OTHER.map(x => `<div class="card"><h3 style="margin-top:0">⛪ ${esc(x.title)}</h3><p class="muted">${esc(x.desc)}</p><div class="verse" style="white-space:pre-wrap">${esc(x.excerpt)}</div></div>`).join('');
    }
  } else if (tab === 'fractions') {
    const secs = (L && L.fractions) ? L.fractions : [];
    content = secs.length
      ? renderToolbar('صلوات القسم المقدسة', 'جميع صلوات القسم السنوية والموسمية والأعياد — ابحث باسم الموسم أو العيد.', secs, false) + renderStages(secs)
      : `<div class="card muted">لا توجد صلوات قسم محمّلة حالياً.</div>`;
  } else if (tab === 'rituals') {
    const rituals = (window.APP_EXTRAS && Array.isArray(window.APP_EXTRAS.rituals)) ? window.APP_EXTRAS.rituals : [];
    if (!rituals.length) {
      content = `<div class="card muted">لا توجد طقوس خاصة محمّلة بعد.</div>`;
    } else {
      const rCats = [...new Set(rituals.map(r => r.cat))];
      content = renderToolbar('الطقوس والصلوات الكنسية الخاصة', 'اللقان الثلاثة، السجدة، القنديل العام، تبريك المنازل، الإكليل، المعمودية، والتجنيز.', [], false)
        + rCats.map(rc => `<h2 class="lit-stage-hdr">🕯 ${esc(rc)}</h2>` + rituals.filter(r => r.cat === rc).map((r) => `
          <details class="section lit-sec" open>
            <summary><b>${esc(r.title)}</b></summary>
            <div class="body">
              ${r.intro ? `<div class="lit-rubric">📌 ${esc(r.intro)}</div>` : ''}
              ${(r.steps || []).map((st, si) => {
                const uid = `rit-${r.id}-${si}`;
                return `<div class="card" style="margin:8px 0">
                  <div class="row" style="gap:6px;margin-bottom:6px;flex-wrap:wrap">
                    <b style="flex:1">${esc(st.title)}</b>
                    <button class="btn ghost sm" data-action="copytxt" data-target="#${uid}">📋 نسخ</button>
                    <button class="btn ghost sm" data-action="speak" data-target="#${uid}">🔊</button>
                    <button class="btn ghost sm" data-action="stopspeak">⏹</button>
                  </div>
                  <p class="prayer" id="${uid}" style="white-space:pre-line">${esc(st.text)}</p>
                </div>`;
              }).join('')}
            </div>
          </details>`).join('')).join('');
    }
  } else if (tab === 'responses') {
    const resp = (L && L.responses) ? L.responses : [
      ['الرب مع جميعكم', 'أو كيريوس ميتا بانتون إيمون', 'ومع روحك أيضاً (كي ميتا تو إبنفماتوس سو)'],
      ['ارفعوا قلوبكم', 'آنو إيمون تاس كارذياس', 'هي عند الرب (إيخومين بروس تون كيريون)'],
      ['فلنشكر الرب', 'إفخارستيسومين تو كيريو', 'مستحق وعادل (أكسيون كيه ذيكيون)'],
    ];
    content = `<div class="lit-sticky-bar"><div class="lit-ctl-row" style="justify-content:space-between"><b>🎵 مردات الشماس والشعب السريعة (عربي + قبطي معرّب)</b><div class="lit-ctl-row">${buildFontControlHtml(prefs, 'lit')}</div></div></div>`
      + `<div class="card"><table class="list"><tr><th>الموضع</th><th>القبطي المعرّب</th><th>مرد الشعب</th></tr>`
      + resp.map(r => `<tr><td><b>${esc(r[0])}</b></td><td class="coptic-cell">${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')
      + `</table></div><h2 class="lit-stage-hdr">✝ قانون الإيمان الأرثوذكسي</h2><div class="card"><p class="prayer">${esc(COMMON.creed)}</p></div>`;
  } else {
    const basilSecs = (L && L.basil) ? L.basil : LITURGY_BASIL;
    content = renderToolbar('القداس الباسيلي المقدس', 'الخولاجي الكامل — مُقسّم لـ ٦ مراحل من تقديم الحمل حتى التوزيع مع القبطي المعرّب.', basilSecs, true)
      + renderStages(basilSecs);
  }

  const fontCls = prefs.font === 'bold' ? 'lit-font-bold' : prefs.font === 'naskh' ? 'lit-font-naskh' : '';
  const rubricCls = prefs.rubrics === 'hide' ? 'lit-hide-rubrics' : '';
  return {
    title: 'الخولاجي والقداس الإلهي',
    html: `<div id="lit-root" class="${fontCls} ${rubricCls}"><div class="tabs">${tabs.map(([k, n]) => `<a class="${tab === k ? 'on' : ''}" href="#/liturgy/${k}">${n}</a>`).join('')}</div>${content}</div>`,
    after: () => {
      const inp = $('#lit-q');
      if (inp) inp.addEventListener('input', (e) => {
        const q = normAr(e.target.value);
        $$('.lit-sec').forEach(el => {
          const ok = !q || normAr(el.innerText).includes(q);
          el.style.display = ok ? '' : 'none';
          if (q && ok) el.open = true;
        });
      });
    },
  };
};

Actions['lit-set-mode'] = (btn) => { store.set('lit_mode', btn.dataset.v); route(); };
Actions['lit-set-rubrics'] = (btn) => {
  const v = btn.dataset.v === 'show' ? 'show' : 'hide';
  store.set('lit_rubrics', v);
  const root = document.getElementById('lit-root');
  if (root) {
    root.classList.toggle('lit-hide-rubrics', v === 'hide');
    document.querySelectorAll('[data-action="lit-set-rubrics"]').forEach(b => {
      b.classList.toggle('on', b.dataset.v === v);
    });
  } else {
    route();
  }
};
Actions['lit-set-lang'] = (btn) => { store.set('lit_lang', btn.dataset.v); route(); };
Actions['lit-set-cols'] = (btn) => { store.set('lit_cols', btn.dataset.v); route(); };
Actions['lit-font'] = (btn) => { store.set('lit_font', btn.dataset.v); route(); };
Actions['lit-toggle-coptic'] = () => {
  const cur = store.get('lit_lang', 'both');
  store.set('lit_lang', cur === 'ar' ? 'both' : 'ar');
  route();
};
Actions['lit-toggle-all'] = (btn) => {
  const open = btn.dataset.open !== '1';
  btn.dataset.open = open ? '1' : '0';
  btn.textContent = open ? '📂 طيّ الكل' : '📂 فتح الكل';
  document.querySelectorAll('.lit-sec').forEach(el => { if (el.style.display !== 'none') el.open = open; });
};
Actions['lit-jump'] = (btn) => {
  const el = document.getElementById(btn.dataset.target);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

/* ---------------- 2. التسبحة المقدسة (الإبصلمودية وكيهك + القبطي المعرّب + المدائح) ---------------- */
Views.tasbeha = (tab) => {
  const T = window.TASBEHA_BOOK || null;
  const prefs = getLitPrefs();
  tab = tab || (T ? 'annual' : 'patrons');
  const tabs = [
    ['annual', '📖 الإبصلمودية السنوية'],
    ['kiahk', '🌙 الإبصلمودية الكيهكية'],
    ['dallal', '🕯 دلال كيهك والمدائح الكاملة'],
    ['patrons', '⭐ شفيعا الكنيسة والمختصر'],
  ];

  const renderTasbItem = (it, uid) => {
    const hasCo = Boolean(it.coptic && it.coptic.trim());
    const showAr = prefs.lang === 'both' || prefs.lang === 'ar' || !hasCo;
    const showCo = hasCo && (prefs.lang === 'both' || prefs.lang === 'coptic');
    const twoCol = showAr && showCo && prefs.cols === '2col';
    let inner = '';
    if (showAr && showCo) {
      inner = `<div class="lit-bilingual ${twoCol ? 'cols-2' : ''}">
        <div class="lit-col-box"><div class="lit-col-lbl">📖 العربي</div><p class="prayer" id="${uid}" style="white-space:pre-line">${esc(it.text)}</p></div>
        <div class="lit-col-box lit-col-coptic"><div class="lit-col-lbl">Ⲁ القبطي المعرّب</div><p class="prayer" style="white-space:pre-line">${esc(it.coptic)}</p></div>
      </div>`;
    } else if (showCo) {
      inner = `<div class="lit-col-box lit-col-coptic"><div class="lit-col-lbl">Ⲁ القبطي المعرّب</div><p class="prayer" id="${uid}" style="white-space:pre-line">${esc(it.coptic)}</p></div>`;
    } else {
      inner = `<p class="prayer" id="${uid}" style="white-space:pre-line">${esc(it.text)}</p>`;
    }
    return `<details class="section tasb-sec" data-t="${esc(it.title + ' ' + (it.coptic || '') + ' ' + it.text)}">
      <summary>🌟 <b>${esc(it.title)}</b> ${hasCo ? '<span class="lit-secret-badge" style="color:var(--gold,#b88a24)">Ⲁ قبطي</span>' : ''}</summary>
      <div class="body">
        <div class="row" style="gap:6px;margin-bottom:8px;justify-content:flex-end">
          <button class="btn ghost sm" data-action="copytxt" data-target="#${uid}">📋 نسخ</button>
          <button class="btn ghost sm" data-action="speak" data-target="#${uid}">🔊 استماع</button>
          <button class="btn ghost sm" data-action="stopspeak">⏹</button>
        </div>
        ${inner}
      </div>
    </details>`;
  };

  const renderTasbSections = (secs, prefix) => (secs || []).map((sec, si) => `
    <h2 class="lit-stage-hdr" id="tasb-stg-${si}">${esc(sec.section)}</h2>
    ${(sec.items || []).map((it, ii) => renderTasbItem(it, `${prefix}-${si}-${ii}`)).join('')}`).join('');

  const activeSecs = (tab === 'kiahk' && T) ? T.kiahk : (tab === 'dallal' && T) ? T.dallal : (tab === 'annual' && T) ? T.annual : [];
  const jumpHtml = activeSecs.length > 1
    ? `<div class="lit-jump-bar">${activeSecs.map((s, si) => `<button type="button" class="lit-jump-pill" data-action="lit-jump" data-target="tasb-stg-${si}">${esc(s.section)}</button>`).join('')}</div>`
    : '';

  const quickCard = `
    <div class="lit-sticky-bar">
      <div class="lit-ctl-row" style="justify-content:space-between;margin-bottom:7px">
        <div style="flex:1;min-width:190px">
          <b>🌟 التسبحة المقدسة ومدائح كيهك</b>
          <div class="muted" style="font-size:12.5px;margin-top:1px">الهوسات الأربعة، الثيئوطوكيات، الذكصولوجيات، ومدائح السيدة العذراء كاملة.</div>
        </div>
        <button class="btn ghost sm" data-action="tasb-toggle-all" data-open="0">📂 فتح الكل</button>
        <button class="btn ghost sm" data-action="print">🖨</button>
      </div>
      <div class="lit-ctl-row">
        <div class="lit-seg">
          <button type="button" class="${prefs.lang === 'both' ? 'on' : ''}" data-action="lit-set-lang" data-v="both">عربي + قبطي</button>
          <button type="button" class="${prefs.lang === 'ar' ? 'on' : ''}" data-action="lit-set-lang" data-v="ar">عربي فقط</button>
          <button type="button" class="${prefs.lang === 'coptic' ? 'on' : ''}" data-action="lit-set-lang" data-v="coptic">قبطي معرّب</button>
        </div>
        ${prefs.lang === 'both' ? `<div class="lit-seg">
          <button type="button" class="${prefs.cols === 'stack' ? 'on' : ''}" data-action="lit-set-cols" data-v="stack">تحت بعض</button>
          <button type="button" class="${prefs.cols === '2col' ? 'on' : ''}" data-action="lit-set-cols" data-v="2col">عمودين</button>
        </div>` : ''}
        ${buildFontControlHtml(prefs, 'lit')}
      </div>
      ${jumpHtml}
    </div>
    <input type="search" id="tasb-q" placeholder="🔍 ابحث عن هوس أو ثيئوطوكية أو مديح (مثل: سباني حبك، العليقة، يا مريم)..." style="width:100%;margin-bottom:12px">`;

  let body = '';
  if (tab === 'patrons' || !T) {
    body = TASBEHA.map((t, idx) => `<details class="section tasb-sec" data-t="${esc(t.title + ' ' + (t.text || ''))}" ${idx === 0 || t.id === 'doxo-patrons' ? 'open' : ''}>
      <summary>🌟 ${esc(t.title)}</summary>
      <div class="body">
        ${t.coptic && prefs.lang !== 'ar' ? `<div class="coptic-line">${esc(t.coptic)}</div>` : ''}
        ${t.ref ? refBlock(t.ref, refLabel(t.ref)) : ''}
        ${t.refs ? t.refs.map(r => refBlock(r, refLabel(r))).join('') : ''}
        ${t.text ? `<p class="prayer">${esc(t.text)}</p>` : ''}
      </div>
    </details>`).join('');
  } else if (tab === 'kiahk') {
    body = renderTasbSections(T.kiahk, 'tk');
  } else if (tab === 'dallal') {
    body = renderTasbSections(T.dallal, 'td');
  } else {
    body = renderTasbSections(T.annual, 'ta');
  }

  const fontCls = prefs.font === 'bold' ? 'lit-font-bold' : prefs.font === 'naskh' ? 'lit-font-naskh' : '';
  return {
    title: 'التسبحة المقدسة (الإبصلمودية وكيهك)',
    html: `<div class="${fontCls}"><div class="tabs">${tabs.map(([k, n]) => `<a class="${tab === k ? 'on' : ''}" href="#/tasbeha/${k}">${n}</a>`).join('')}</div>${quickCard}${body}</div>`,
    after: () => {
      const inp = $('#tasb-q');
      if (inp) inp.addEventListener('input', (e) => {
        const q = normAr(e.target.value).replace(/سابني/g, 'سباني').replace(/العدرا/g, 'العذراء');
        $$('.tasb-sec').forEach(el => {
          const blob = normAr(el.dataset.t).replace(/العدرا/g, 'العذراء');
          const ok = !q || blob.includes(q);
          el.style.display = ok ? '' : 'none';
          if (q && ok) el.open = true;
        });
      });
    },
  };
};

Actions['tasb-toggle-all'] = (btn) => {
  const open = btn.dataset.open !== '1';
  btn.dataset.open = open ? '1' : '0';
  btn.textContent = open ? '📂 طيّ الكل' : '📂 فتح الكل';
  $$('.tasb-sec').forEach(el => { el.open = open; });
};

/* ---------------- 3. أسبوع الآلام (البصخة المقدسة) ---------------- */
Views.pascha = (tab) => {
  tab = tab || 'overview';
  const P = window.PASCHA_BOOK || (typeof PASCHA_FULL !== 'undefined' ? PASCHA_FULL : PASCHA_DATA);
  const prefs = getLitPrefs();
  const tabs = [
    ['overview', '🕯 التسبحة والطلبات والألحان'],
    ...(P.days || []).map(d => [d.id, d.tab || d.name]),
  ];

  const KIND_META = {
    prophecy: { icon: '📜', label: 'نبوة' },
    sermon:   { icon: '🎙', label: 'عظة' },
    epistle:  { icon: '✉',  label: 'رسالة' },
    psalm:    { icon: '🎵', label: 'مزمور' },
    gospel:   { icon: '✝',  label: 'إنجيل' },
    tarh:     { icon: '🕯', label: 'طرح' },
    prayer:   { icon: '🙏', label: 'تسبحة / صلاة' },
  };

  const renderItem = (it) => {
    if (it.ref) return refBlock(it.ref, `${it.title} — ${refLabel(it.ref)}`);
    const m = KIND_META[it.kind] || { icon: '📖', label: 'قراءة' };
    return `<div class="card" style="margin:10px 0">
      <div class="row" style="margin-bottom:6px">
        <b>${m.icon} ${esc(it.title)}</b>
        <span class="spacer"></span>
        <span class="muted" style="font-size:.82em">${m.label}</span>
      </div>
      <div class="prayer" style="white-space:pre-line">${esc(it.text || '')}</div>
      ${it.note ? `<details class="pascha-note" style="margin-top:10px;padding:8px 12px;border-radius:8px;background:rgba(212,175,55,.09);border-right:3px solid #c59b27">
        <summary style="cursor:pointer;font-weight:700;font-size:.92em">💡 شرح وتأمل روحي</summary>
        <div class="muted" style="margin-top:6px;white-space:pre-line;line-height:1.8">${esc(it.note)}</div>
      </details>` : ''}
    </div>`;
  };

  let content = '';
  if (tab === 'overview') {
    content = `
      <div class="card">
        <div class="row" style="flex-wrap:wrap;gap:6px"><h3 style="margin:0">🕯 تسبحة البصخة: ثوك تى تى جوم (١٢ مرة في كل ساعة)</h3><span class="spacer"></span>
          ${buildFontControlHtml(prefs, 'lit')}
          <button class="btn ghost sm" data-action="print">🖨 طباعة</button></div>
        <div class="coptic-line" style="margin-top:10px">${esc(P.thokTeTiGom.coptic)}</div>
        <p class="prayer">${esc(P.thokTeTiGom.arabic)}</p>
        <div class="counter">
          <div class="n" id="thok-n">0</div>
          <div>
            <div><b>عدّاد ثوك تى تى جوم</b> (الهدف: ١٢ مرة)</div>
            <div class="row" style="margin-top:6px">
              <button class="btn gold" data-action="thok">✝ ثوك تى تى جوم</button>
              <button class="btn ghost sm" data-action="thok-reset">إعادة</button>
              <a class="btn ghost sm" href="#/beads">عدّاد كيرياليصون ٤٠٠ للجمعة العظيمة ›</a>
            </div>
          </div>
        </div>
      </div>

      ${P.tarhResponse ? `<div class="card"><h3 style="margin-top:0">📜 مرد الطرح الثابت (بحري وقبلي)</h3><p class="prayer">${esc(P.tarhResponse)}</p></div>` : ''}

      <h2 class="lit-stage-hdr">طلبات البصخة المقدسة</h2>
      ${(P.litanies || []).map((l, i) => `<details class="section" ${i === 0 ? 'open' : ''}>
        <summary>🙏 ${esc(l.title)}</summary>
        <div class="body"><p class="prayer">${esc(l.text)}</p></div>
      </details>`).join('')}

      <h2 class="lit-stage-hdr">ألحان أسبوع الآلام والقيامة</h2>
      <div class="grid g2">${(P.hymns || []).map(h => `<div class="card" style="margin:0">
        <h3 style="margin-top:0">🎶 ${esc(h.title)}</h3>
        ${h.coptic ? `<div class="coptic-line">${esc(h.coptic)}</div>` : ''}
        <p class="prayer">${esc(h.text)}</p>
      </div>`).join('')}</div>`;
  } else {
    const day = (P.days || []).find(d => d.id === tab) || P.days[0];
    content = `
      <div class="lit-sticky-bar">
        <div class="lit-ctl-row" style="justify-content:space-between">
          <div style="flex:1;min-width:200px">
            <b style="font-size:15.5px">✝ ${esc(day.name)}</b>
            <div class="muted" style="font-size:12.5px;margin-top:2px">${esc(day.summary || day.desc || '')}</div>
          </div>
          <div class="lit-ctl-row">
            <button class="btn gold sm" data-action="pascha-toggle-notes" data-open="0">💡 الشرح والتأملات</button>
            ${buildFontControlHtml(prefs, 'lit')}
            <button class="btn ghost sm" data-action="print">🖨</button>
          </div>
        </div>
      </div>
      ${(day.hours || []).map((hr, idx) => {
        const list = hr.items || hr.readings || [];
        return `<details class="section" ${idx === 0 ? 'open' : ''}>
          <summary>🕯 ${esc(hr.name)} <span class="muted">(${list.length} فقرة)</span></summary>
          <div class="body">
            ${hr.intro ? `<p class="lit-rubric">📌 ${esc(hr.intro)}</p>` : ''}
            ${hr.extraLink ? `<p><a class="btn gold sm" href="${hr.extraLink.href}">${esc(hr.extraLink.text)}</a></p>` : ''}
            ${list.map(renderItem).join('')}
          </div>
        </details>`;
      }).join('')}`;
  }

  const fontCls = prefs.font === 'bold' ? 'lit-font-bold' : prefs.font === 'naskh' ? 'lit-font-naskh' : '';
  return {
    title: 'أسبوع الآلام (البصخة المقدسة)',
    html: `<div class="${fontCls}">
      <div class="hero" style="background:linear-gradient(135deg,#2b0f18,#5a1324 60%,#1c1324)">
        <h2>✝ أسبوع الآلام المقدس (البصخة)</h2>
        <p style="margin:4px 0 0;opacity:.9">الترتيب الكامل لساعات البصخة النهارية والليلية، النبوات، العظات، الطروحات، والتأملات من أحد الشعانين حتى عيد القيامة المجيد.</p>
      </div>
      <div class="tabs">${tabs.map(([k, n]) => `<a class="${tab === k ? 'on' : ''}" href="#/pascha/${k}">${esc(n)}</a>`).join('')}</div>
      ${content}</div>`,
  };
};
Actions.thok = () => {
  const el = $('#thok-n'); const n = +el.textContent + 1; el.textContent = n;
  if (n === 12) toast('أكملتَ ١٢ مرة: لك القوة والمجد ✝');
};
Actions['thok-reset'] = () => { $('#thok-n').textContent = 0; };
Actions['pascha-toggle-notes'] = (btn) => {
  const open = btn.dataset.open !== '1';
  btn.dataset.open = open ? '1' : '0';
  btn.textContent = open ? '🙈 إخفاء الشرح والتأملات' : '💡 الشرح والتأملات';
  document.querySelectorAll('.pascha-note').forEach(el => { el.open = open; });
};
