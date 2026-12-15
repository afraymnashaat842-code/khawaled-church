/* ============================================================
   view-liturgy.js - الخولاجي والقداس + التسبحة المقدسة + أسبوع الآلام
   ============================================================ */

function renderRoleBlock(item, showCoptic) {
  const cls = item.role === 'priest' ? 'role-priest' : item.role === 'deacon' ? 'role-deacon' : 'role-people';
  const lbl = item.role === 'priest' ? 'الكاهن' : item.role === 'deacon' ? 'الشماس' : 'الشعب / جماعي';
  return `<details class="section lit-sec" open>
    <summary><span class="role-tag ${cls}">${lbl}</span> ${esc(item.title)}</summary>
    <div class="body">
      ${item.coptic && showCoptic ? `<div class="coptic-line">${esc(item.coptic)}</div>` : ''}
      <p class="prayer" style="white-space:pre-line">${esc(item.text)}</p>
    </div>
  </details>`;
}

/* ---------------- 1. الخولاجي والقداس الإلهي ---------------- */
Views.liturgy = (tab) => {
  tab = tab || 'basil';
  const L = window.LITURGY_BOOK || null;
  const showCoptic = store.get('lit_coptic', true);

  const tabs = [
    ['basil', 'القداس الباسيلي'],
    ['bokhour', 'رفع بخور عشية وباكر'],
    ['gregory', 'القداس الغريغوري'],
    ['cyril', 'القداس الكيرلسي'],
    ['fractions', 'صلوات القسم المقدسة'],
    ['rituals', '🕯 طقوس خاصة (اللقان والسجدة والقنديل)'],
    ['responses', 'مردات الشماس والشعب'],
  ];

  const toolbar = (titleText, subText) => `
    <div class="card row" style="flex-wrap:wrap;gap:8px">
      <div style="flex:1;min-width:220px">
        <b>⛪ ${esc(titleText)}</b>
        ${subText ? `<div class="muted" style="font-size:13.5px;margin-top:2px">${esc(subText)}</div>` : ''}
      </div>
      <div class="row" style="gap:6px;flex-wrap:wrap">
        <button class="btn ghost sm" data-action="lit-toggle-coptic">${showCoptic ? '👁 إخفاء القبطي المعرّب' : '👁 إظهار القبطي المعرّب'}</button>
        <button class="btn ghost sm" data-action="lit-toggle-all" data-open="1">📂 طيّ الكل</button>
        <button class="btn ghost sm" data-action="fs" data-d="-1">أ-</button>
        <button class="btn ghost sm" data-action="fs" data-d="1">أ+</button>
        <button class="btn ghost sm" data-action="print">🖨 طباعة</button>
      </div>
    </div>
    <input type="search" id="lit-q" placeholder="ابحث عن أي صلاة أو أوشية أو مرد في هذا القسم..." style="width:100%;margin-bottom:12px">`;

  const renderSections = (secs) =>
    (secs || []).map(sec => `<h2>${esc(sec.section)}</h2>` + (sec.items || []).map(it => renderRoleBlock(it, showCoptic)).join('')).join('');

  let content = '';
  if (tab === 'bokhour') {
    if (L && L.bokhour) {
      content = toolbar('رفع بخور عشية وباكر', 'الترتيب العملي الكامل لصلاة رفع البخور (الشكر، أرباع الناقوس، الأواشي، الذكصولوجيات، الإنجيل، والأواشي الصغار).')
        + renderSections(L.bokhour);
    } else {
      content = `<div class="card">تُرفع صلاة البخور مساءً (عشية) وصباحاً (باكر) قبل القداس الإلهي.</div>`
        + RAFA_BOKHOUR.map(it => renderRoleBlock(it, showCoptic)).join('');
    }
  } else if (tab === 'gregory') {
    if (L && L.gregory) {
      content = toolbar('القداس الغريغوري المقدس', 'للقديس غريغوريوس الثيئولوغوس — موجّه كله لله الابن، ويُصلى غالباً في الأعياد السيدية الكبرى.')
        + renderSections(L.gregory);
    } else {
      content = LITURGY_OTHER.map(x => `<div class="card"><h3 style="margin-top:0">⛪ ${esc(x.title)}</h3><p class="muted">${esc(x.desc)}</p><div class="verse" style="white-space:pre-wrap">${esc(x.excerpt)}</div></div>`).join('');
    }
  } else if (tab === 'cyril') {
    if (L && L.cyril) {
      content = toolbar('القداس الكيرلسي المقدس', 'لمارمرقس الرسول والبابا كيرلس عمود الدين — أقدم قداس قبطي ويُصلى كثيراً في الصوم الكبير وكيهك.')
        + renderSections(L.cyril);
    } else {
      content = LITURGY_OTHER.map(x => `<div class="card"><h3 style="margin-top:0">⛪ ${esc(x.title)}</h3><p class="muted">${esc(x.desc)}</p><div class="verse" style="white-space:pre-wrap">${esc(x.excerpt)}</div></div>`).join('');
    }
  } else if (tab === 'fractions') {
    if (L && L.fractions) {
      content = toolbar('صلوات القسم المقدسة', 'جميع صلوات القسم السنوية والموسمية والأعياد كاملة.')
        + renderSections(L.fractions);
    } else {
      content = `<div class="card muted">شغّل أداة <code dir="ltr">python tools\build_khulagi.py</code> لتحميل جميع صلوات القسم المقدسة أوفلاين.</div>`;
    }
  } else if (tab === 'rituals') {
    const rituals = (window.APP_EXTRAS && Array.isArray(window.APP_EXTRAS.rituals)) ? window.APP_EXTRAS.rituals : [];
    if (!rituals.length) {
      content = `<div class="card muted">لا توجد طقوس خاصة محمّلة بعد. تأكد من ربط <code dir="ltr">data/extras.js</code>.</div>`;
    } else {
      const rCats = [...new Set(rituals.map(r => r.cat))];
      content = toolbar('الطقوس والصلوات الكنسية الخاصة', 'صلاة اللقان الثلاثة (الغطاس، خميس العهد، الرسل)، صلاة السجدة، سر مسحة المرضى (القنديل العام)، تبريك المنازل، الإكليل، المعمودية، والتجنيز.')
        + rCats.map(rc => `<h2>🕯 ${esc(rc)}</h2>` + rituals.filter(r => r.cat === rc).map((r, ri) => `
          <details class="section lit-sec" open>
            <summary><b>${esc(r.title)}</b></summary>
            <div class="body">
              ${r.intro ? `<div class="card" style="margin:0 0 10px;background:rgba(212,175,55,.08)">📌 ${esc(r.intro)}</div>` : ''}
              ${(r.steps || []).map((st, si) => {
                const uid = `rit-${r.id}-${si}`;
                return `<div class="card" style="margin:8px 0">
                  <div class="row" style="gap:6px;margin-bottom:6px;flex-wrap:wrap">
                    <b style="flex:1">${esc(st.title)}</b>
                    <button class="btn ghost sm" data-action="copytxt" data-target="#${uid}">📋 نسخ</button>
                    <button class="btn ghost sm" data-action="speak" data-target="#${uid}">🔊 استماع</button>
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
    content = `<div class="card"><table class="list"><tr><th>الموضع</th><th>القبطي المعرّب</th><th>مرد الشعب</th></tr>`
      + resp.map(r => `<tr><td><b>${esc(r[0])}</b></td><td class="coptic-cell">${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')
      + `</table></div><h2>قانون الإيمان</h2><div class="card"><p class="prayer">${esc(COMMON.creed)}</p></div>`;
  } else {
    const basilSecs = (L && L.basil) ? L.basil : LITURGY_BASIL;
    content = toolbar('القداس الباسيلي المقدس — القديس باسيليوس الكبير', 'الترتيب العملي الكامل من تقديم الحمل حتى التناول والتسريح (مناسب للمتابعة جوه الكنيسة).')
      + renderSections(basilSecs);
  }

  return {
    title: 'الخولاجي والقداس الإلهي',
    html: `<div class="tabs">${tabs.map(([k, n]) => `<a class="${tab === k ? 'on' : ''}" href="#/liturgy/${k}">${n}</a>`).join('')}</div>${content}`,
    after: () => {
      const inp = $('#lit-q');
      if (inp) inp.addEventListener('input', (e) => {
        const q = normAr(e.target.value);
        $$('.lit-sec').forEach(el => { el.style.display = normAr(el.innerText).includes(q) ? '' : 'none'; });
      });
    },
  };
};

Actions['lit-toggle-coptic'] = () => {
  store.set('lit_coptic', !store.get('lit_coptic', true));
  route();
};
Actions['lit-toggle-all'] = (btn) => {
  const open = btn.dataset.open !== '1';
  btn.dataset.open = open ? '1' : '0';
  btn.textContent = open ? '📂 طيّ الكل' : '📂 فتح الكل';
  document.querySelectorAll('.lit-sec').forEach(el => { el.open = open; });
};

/* ---------------- 2. التسبحة المقدسة (الإبصلمودية وكيهك) ---------------- */
Views.tasbeha = (tab) => {
  const T = window.TASBEHA_BOOK || null;
  tab = tab || (T ? 'annual' : 'patrons');
  const tabs = [
    ['annual', '📖 الإبصلمودية السنوية'],
    ['kiahk', '🌙 الإبصلمودية الكيهكية'],
    ['dallal', '🕯 دلال شهر كيهك والمدائح'],
    ['patrons', '⭐ شفيعا الكنيسة والترتيب المختصر'],
  ];

  const renderTasbSections = (secs, prefix) => (secs || []).map((sec, si) => `
    <h2>${esc(sec.section)}</h2>
    ${(sec.items || []).map((it, ii) => {
      const uid = `${prefix}-${si}-${ii}`;
      return `<details class="section tasb-sec" data-t="${esc(it.title + ' ' + it.text)}">
        <summary>🌟 ${esc(it.title)}</summary>
        <div class="body">
          <div class="row" style="gap:6px;margin-bottom:8px;justify-content:flex-end">
            <button class="btn ghost sm" data-action="copytxt" data-target="#${uid}">📋 نسخ</button>
            <button class="btn ghost sm" data-action="speak" data-target="#${uid}">🔊 استماع</button>
            <button class="btn ghost sm" data-action="stopspeak">⏹</button>
          </div>
          <p class="prayer" id="${uid}" style="white-space:pre-line">${esc(it.text)}</p>
        </div>
      </details>`;
    }).join('')}`).join('');

  const quickCard = `
    <div class="card row" style="flex-wrap:wrap;gap:8px;margin-bottom:12px">
      <div style="flex:1;min-width:220px">
        <b>🌟 التسبحة المقدسة (الإبصلمودية السنوية وكيهك)</b>
        <div class="muted" style="font-size:13.5px;margin-top:2px">الهوسات الأربعة واللبش، الثيئوطوكيات اليومية، أرباع الناقوس، الذكصولوجيات، وتسابيح ومدائح كيهك.</div>
      </div>
      <div class="row" style="gap:6px;flex-wrap:wrap">
        <button class="btn ghost sm" data-action="tasb-toggle-all" data-open="0">📂 فتح الكل</button>
        <button class="btn ghost sm" data-action="fs" data-d="-1">أ-</button>
        <button class="btn ghost sm" data-action="fs" data-d="1">أ+</button>
        <button class="btn ghost sm" data-action="print">🖨 طباعة</button>
      </div>
    </div>
    <input type="search" id="tasb-q" placeholder="ابحث عن هوس أو ثيئوطوكية أو ذكصولوجية أو مديح..." style="width:100%;margin-bottom:12px">`;

  let body = '';
  if (tab === 'patrons' || !T) {
    body = TASBEHA.map((t, idx) => `<details class="section tasb-sec" data-t="${esc(t.title + ' ' + (t.text || ''))}" ${idx === 0 || t.id === 'doxo-patrons' ? 'open' : ''}>
      <summary>🌟 ${esc(t.title)}</summary>
      <div class="body">
        ${t.coptic ? `<div class="coptic-line">${esc(t.coptic)}</div>` : ''}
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

  return {
    title: 'التسبحة المقدسة (الإبصلمودية وكيهك)',
    html: `<div class="tabs">${tabs.map(([k, n]) => `<a class="${tab === k ? 'on' : ''}" href="#/tasbeha/${k}">${n}</a>`).join('')}</div>${quickCard}${body}`,
    after: () => {
      const inp = $('#tasb-q');
      if (inp) inp.addEventListener('input', (e) => {
        const q = normAr(e.target.value);
        $$('.tasb-sec').forEach(el => {
          const ok = !q || normAr(el.dataset.t).includes(q);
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
        <div class="row"><h3 style="margin:0">🕯 تسبحة البصخة: ثوك تى تى جوم (١٢ مرة في كل ساعة)</h3><span class="spacer"></span>
          <button class="btn ghost sm" data-action="fs" data-d="-1">أ-</button><button class="btn ghost sm" data-action="fs" data-d="1">أ+</button>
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

      <h2>طلبات البصخة المقدسة</h2>
      ${(P.litanies || []).map((l, i) => `<details class="section" ${i === 0 ? 'open' : ''}>
        <summary>🙏 ${esc(l.title)}</summary>
        <div class="body"><p class="prayer">${esc(l.text)}</p></div>
      </details>`).join('')}

      <h2>ألحان أسبوع الآلام والقيامة</h2>
      <div class="grid g2">${(P.hymns || []).map(h => `<div class="card" style="margin:0">
        <h3 style="margin-top:0">🎶 ${esc(h.title)}</h3>
        ${h.coptic ? `<div class="coptic-line">${esc(h.coptic)}</div>` : ''}
        <p class="prayer">${esc(h.text)}</p>
      </div>`).join('')}</div>`;
  } else {
    const day = (P.days || []).find(d => d.id === tab) || P.days[0];
    content = `
      <div class="card row" style="flex-wrap:wrap;gap:8px">
        <div style="flex:1;min-width:240px">
          <h3 style="margin:0 0 6px">✝ ${esc(day.name)}</h3>
          <p class="muted" style="margin:0;white-space:pre-line">${esc(day.summary || day.desc || '')}</p>
        </div>
        <div class="row" style="gap:6px;flex-wrap:wrap">
          <button class="btn gold sm" data-action="pascha-toggle-notes" data-open="0">💡 إظهار كل الشرح والتأملات</button>
          <button class="btn ghost sm" data-action="fs" data-d="-1">أ-</button>
          <button class="btn ghost sm" data-action="fs" data-d="1">أ+</button>
          <button class="btn ghost sm" data-action="print">🖨 طباعة</button>
        </div>
      </div>
      ${(day.hours || []).map((hr, idx) => {
        const list = hr.items || hr.readings || [];
        return `<details class="section" ${idx === 0 ? 'open' : ''}>
          <summary>🕯 ${esc(hr.name)} <span class="muted">(${list.length} فقرة)</span></summary>
          <div class="body">
            ${hr.intro ? `<p class="muted" style="margin-top:0;white-space:pre-line">📌 ${esc(hr.intro)}</p>` : ''}
            ${hr.extraLink ? `<p><a class="btn gold sm" href="${hr.extraLink.href}">${esc(hr.extraLink.text)}</a></p>` : ''}
            ${list.map(renderItem).join('')}
          </div>
        </details>`;
      }).join('')}`;
  }

  return {
    title: 'أسبوع الآلام (البصخة المقدسة)',
    html: `
      <div class="hero" style="background:linear-gradient(135deg,#2b0f18,#5a1324 60%,#1c1324)">
        <h2>✝ أسبوع الآلام المقدس (البصخة)</h2>
        <p style="margin:4px 0 0;opacity:.9">الترتيب الكامل لساعات البصخة النهارية والليلية، النبوات، العظات، الطروحات، والتأملات من أحد الشعانين حتى عيد القيامة المجيد.</p>
      </div>
      <div class="tabs">${tabs.map(([k, n]) => `<a class="${tab === k ? 'on' : ''}" href="#/pascha/${k}">${esc(n)}</a>`).join('')}</div>
      ${content}`,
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
  btn.textContent = open ? '🙈 إخفاء كل الشرح والتأملات' : '💡 إظهار كل الشرح والتأملات';
  document.querySelectorAll('.pascha-note').forEach(el => { el.open = open; });
};
