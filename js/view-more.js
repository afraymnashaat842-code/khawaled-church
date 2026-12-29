/* ============================================================
   view-more.js - شفيعا الكنيسة والقديسون + بستان الرهبان + العقيدة
   + اللغة القبطية + المسبحة الروحية + دليل الاعتراف + المتابعة + المفكرة + الإعدادات
   ============================================================ */

/* ---------------- 1. سير القديسين والشهداء ---------------- */
Views.saints = () => ({
  title: 'سير القديسين والشهداء',
  html: `
    <h2>★ من شفعاء الكنيسة القبطية الأرثوذكسية</h2>
    <div class="card patron-card" style="margin:0 0 16px">
      <span class="badge b-lord">كاروز الديار المصرية وأول بطاركة الإسكندرية</span>
      <h3 style="margin:8px 0 4px">القديس مارمرقس الرسول الإنجيلي 🦁</h3>
      <div class="muted" style="font-size:13.5px;margin-bottom:8px">📅 الأعياد: ٣٠ برمودة (عيد استشهاده) • ٣٠ بابة (تذكار تكريس كنيسته وظهور رأسه المقدسة)</div>
      <p class="prayer" style="font-size:var(--fs);margin:0">أحد السبعين رسولاً وكاتب الإنجيل الثاني، بشّر بالإيمان المسيحي في مصر وأسس كرسي الإسكندرية والمدرسة اللاهوتية بها، ورسم القديس إنيانوس أول أسقف للإسكندرية، وكتب القداس الإلهي الذي رتّبه لاحقاً البابا كيرلس عمود الدين، واستُشهد في الإسكندرية في ٣٠ برمودة سنة ٦٨م. بركة صلواته تكون معنا آمين.</p>
    </div>
    <h2>★ قديسون وشفعاء</h2>
    <div class="grid g2">${PATRONS.map(p => `<div class="card patron-card" style="margin:0">
      <span class="badge b-lord">${esc(p.title)}</span>
      <h3 style="margin:8px 0 4px">${esc(p.name)}</h3>
      <div class="muted" style="font-size:13.5px;margin-bottom:8px">📅 الأعياد: ${esc(p.feasts)}</div>
      <p class="prayer" style="font-size:var(--fs);margin:0">${esc(p.bio)}</p>
    </div>`).join('')}</div>

    <h2>سير القديسين والشهداء والآباء (${SAINTS.length})</h2>
    <input type="search" id="sf" placeholder="ابحث عن قديس أو شهيد أو أب..." style="width:100%;margin-bottom:14px">
    <div class="grid g2">${SAINTS.map(s => `<div class="card sitem" style="margin:0" data-t="${esc(s.name + ' ' + s.title + ' ' + s.desc)}"><h3 style="margin-top:0">${esc(s.name)}</h3><span class="badge b-saint">${esc(s.title)}</span><p>${esc(s.desc)}</p></div>`).join('')}</div>`,
  after: () => $('#sf').addEventListener('input', (e) => { const q = normAr(e.target.value); $$('.sitem').forEach(a => a.style.display = normAr(a.dataset.t).includes(q) ? '' : 'none'); }),
});

/* ---------------- 2. بستان الرهبان وأقوال الآباء ---------------- */
Views.patristic = (fatherSel) => {
  const fathers = ['الكل', ...new Set(PATRISTIC_QUOTES.map(x => x.f))];
  const cur = fatherSel || 'الكل';
  const list = cur === 'الكل' ? PATRISTIC_QUOTES : PATRISTIC_QUOTES.filter(x => x.f === cur);
  return {
    title: 'بستان الرهبان وأقوال الآباء',
    html: `
      <div class="row" style="margin-bottom:12px">
        <select id="father-sel">${fathers.map(f => `<option value="${esc(f)}" ${f === cur ? 'selected' : ''}>${esc(f)}</option>`).join('')}</select>
        <input type="search" id="qf" placeholder="ابحث في أقوال الآباء..." style="flex:1;min-width:200px">
        <button class="btn gold" data-action="randquote">🎲 قول عشوائي</button>
      </div>
      <div id="rand-q-box"></div>
      <div class="grid g2">${list.map((x, i) => `<div class="card qitem" style="margin:0" data-t="${esc(x.f + ' ' + x.q)}">
        <div class="verse" id="qt-${i}">«${esc(x.q)}»<small>— ${esc(x.f)}</small></div>
        <div style="margin-top:8px"><button class="btn ghost sm" data-action="copytxt" data-target="#qt-${i}">📋 نسخ</button></div>
      </div>`).join('')}</div>`,
    after: () => {
      $('#father-sel').addEventListener('change', (e) => { location.hash = '#/patristic/' + encodeURIComponent(e.target.value); });
      $('#qf').addEventListener('input', (e) => { const q = normAr(e.target.value); $$('.qitem').forEach(a => a.style.display = normAr(a.dataset.t).includes(q) ? '' : 'none'); });
    },
  };
};
Actions.randquote = () => {
  const x = PATRISTIC_QUOTES[Math.floor(Math.random() * PATRISTIC_QUOTES.length)];
  $('#rand-q-box').innerHTML = `<div class="card" style="border-color:var(--gold)"><div class="verse">«${esc(x.q)}»<small>— ${esc(x.f)}</small></div></div>`;
};

/* ---------------- 3. العقيدة والأسرار السبعة والمجامع والقاموس ---------------- */
Views.doctrine = () => ({
  title: 'العقيدة الأرثوذكسية والأسرار السبعة',
  html: `
    <h2>قانون الإيمان النيقوي القسطنطيني</h2><div class="card"><p class="prayer">${COMMON.creed}</p></div>
    <h2>الأسرار السبعة المقدسة</h2><div class="grid g2">${SACRAMENTS.map(s => `<div class="card" style="margin:0">
      <h3 style="margin-top:0">${esc(s.name)}</h3><span class="badge b-lord">${esc(s.ref)}</span><p>${esc(s.desc)}</p></div>`).join('')}</div>
    <h2>المجامع المسكونية الثلاثة المعتمدة</h2>
    <div class="grid g3">${COUNCILS.map(c => `<div class="card" style="margin:0"><h3 style="margin-top:0">⛪ ${esc(c.name)}</h3><p>${esc(c.desc)}</p></div>`).join('')}</div>
    <h2>أسئلة وأجوبة في الإيمان الأرثوذكسي</h2>
    ${DOCTRINE.map(d => `<details class="section"><summary>${esc(d.q)}</summary><div class="body"><p>${esc(d.a)}</p></div></details>`).join('')}
    <h2>نصوص كتابية أساسية</h2>
    ${KEY_PASSAGES.map(k => `<details class="section"><summary>${esc(k.title)} <small class="muted">(${esc(refLabel(k.ref))})</small></summary><div class="body">${renderVerses(k.ref)}</div></details>`).join('')}
    <h2>قاموس المصطلحات الكنسية والطقسية (${GLOSSARY.length})</h2>
    <div class="card"><table class="list">${GLOSSARY.map(g => `<tr><td style="white-space:nowrap"><b>${esc(g[0])}</b></td><td>${esc(g[1])}</td></tr>`).join('')}</table></div>`,
});

/* ---------------- 4. تعلّم اللغة القبطية ---------------- */
Views.coptic = () => ({
  title: 'تعلّم اللغة القبطية',
  html: `
    <div class="card"><p>اللغة القبطية هي المرحلة الأخيرة من اللغة المصرية القديمة، وتُستخدم في قداسات وألحان الكنيسة القبطية الأرثوذكسية. تتكون أبجديتها من ٣٢ حرفاً (٢٤ حرفاً يونانياً + ٧ حروف ديموطيقية مصرية + سو للرقم ٦).</p></div>
    <h2>الأبجدية القبطية (٣٢ حرفاً)</h2>
    <div class="grid g4">${COPTIC_ALPHABET.map(([ch, name, pr]) => `<div class="card" style="margin:0;text-align:center;padding:12px">
      <div style="font-size:28px;font-weight:700;color:var(--accent2)">${esc(ch)}</div>
      <b>${esc(name)}</b><div class="muted" style="font-size:13px">النطق: ${esc(pr)}</div>
    </div>`).join('')}</div>
    <h2>أشهر العبارات والكلمات القبطية الكنسية</h2>
    <div class="card"><table class="list"><tr><th>بالقبطية</th><th>النطق بالعربي</th><th>المعنى</th></tr>
      ${COPTIC_PHRASES.map(p => `<tr><td style="font-size:19px;font-weight:600;color:var(--accent2)">${esc(p[0])}</td><td class="coptic-cell">${esc(p[1])}</td><td>${esc(p[2])}</td></tr>`).join('')}
    </table></div>`,
});

/* ---------------- 5. المسبحة والعدّاد الروحي ---------------- */
const BEAD_PRESETS = [
  { id: 'jesus', name: 'صلاة يسوع', text: 'يا ربي يسوع المسيح ابن الله الحي ارحمني أنا الخاطئ', target: 33 },
  { id: 'jesus100', name: 'صلاة يسوع (١٠٠)', text: 'يا ربي يسوع المسيح ابن الله الحي ارحمني أنا الخاطئ', target: 100 },
  { id: 'kyrie41', name: 'كيرياليصون الأجبية (٤١)', text: 'يا رب ارحم (كيريي إليصون)', target: 41 },
  { id: 'kyrie400', name: 'كيرياليصون الجمعة العظيمة (٤٠٠)', text: 'يا رب ارحم (١٠٠ لكل جهة من الجهات الأربع)', target: 400 },
  { id: 'thok12', name: 'ثوك تى تى جوم (البصخة ١٢)', text: 'لك القوة والمجد والبركة والعزة إلى الأبد آمين', target: 12 },
  { id: 'metania', name: 'الميطانيات (السجود)', text: 'أخطأت يا رب سامحني — ارحمني أنا الخاطئ', target: 50 },
  { id: 'hail', name: 'السلام لكِ يا مريم', text: 'السلام لكِ يا مريم الممتلئة نعمة الرب معكِ', target: 12 },
];
Views.beads = () => {
  const st = store.get('beads', { preset: 'jesus', count: 0, today: 0, day: todayKey() });
  if (st.day !== todayKey()) { st.today = 0; st.day = todayKey(); store.set('beads', st); }
  const pr = BEAD_PRESETS.find(x => x.id === st.preset) || BEAD_PRESETS[0];
  const pct = Math.min(100, Math.round((st.count / pr.target) * 100));
  return {
    title: 'المسبحة والعدّاد الروحي',
    html: `
      <div class="tabs">${BEAD_PRESETS.map(p => `<button class="${p.id === pr.id ? 'on' : ''}" data-action="bead-preset" data-id="${p.id}">${esc(p.name)}</button>`).join('')}</div>
      <div class="card" style="text-align:center;padding:28px 20px">
        <h2 style="margin-top:0">${esc(pr.name)}</h2>
        <div class="verse" style="max-width:600px;margin:0 auto 20px">${esc(pr.text)}</div>
        <div class="bead-circle" data-action="bead-inc" title="اضغط أو استخدم مفتاح المسطرة Space">
          <div class="bead-num" id="bead-n">${st.count}</div>
          <div class="muted">من ${pr.target}</div>
        </div>
        <div class="progress" style="max-width:420px;margin:18px auto 8px"><i id="bead-bar" style="width:${pct}%"></i></div>
        <div class="muted" style="margin-bottom:14px">إجمالي صلواتك على المسبحة اليوم: <b id="bead-today">${st.today}</b> • يمكنك الضغط على مفتاح المسطرة (Space) للعدّ</div>
        <div class="row" style="justify-content:center">
          <button class="btn gold" data-action="bead-inc">✝ +١</button>
          <button class="btn ghost" data-action="bead-reset">إعادة العدّاد</button>
        </div>
      </div>`,
    after: () => {
      const onKey = (e) => {
        if (location.hash.startsWith('#/beads') && e.code === 'Space' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
          e.preventDefault(); Actions['bead-inc']();
        }
      };
      if (Views.beads._hk) document.removeEventListener('keydown', Views.beads._hk);
      Views.beads._hk = onKey;
      document.addEventListener('keydown', onKey);
    },
  };
};
Actions['bead-preset'] = (t) => {
  const st = store.get('beads', { preset: 'jesus', count: 0, today: 0, day: todayKey() });
  st.preset = t.dataset.id; st.count = 0; store.set('beads', st); route();
};
Actions['bead-inc'] = () => {
  const st = store.get('beads', { preset: 'jesus', count: 0, today: 0, day: todayKey() });
  if (st.day !== todayKey()) { st.today = 0; st.day = todayKey(); }
  const pr = BEAD_PRESETS.find(x => x.id === st.preset) || BEAD_PRESETS[0];
  st.count++; st.today++; store.set('beads', st);
  const n = $('#bead-n'), b = $('#bead-bar'), td = $('#bead-today');
  if (n) n.textContent = st.count;
  if (b) b.style.width = Math.min(100, Math.round((st.count / pr.target) * 100)) + '%';
  if (td) td.textContent = st.today;
  if (st.count === pr.target) toast(`أكملتَ ${pr.target} — ${pr.name} 🙏`);
};
Actions['bead-reset'] = () => {
  const st = store.get('beads', { preset: 'jesus', count: 0, today: 0, day: todayKey() });
  st.count = 0; store.set('beads', st); route();
};

/* ---------------- 6. دليل التوبة وفحص الضمير ---------------- */
Views.confession = () => {
  const checked = store.get('confcheck', {});
  return {
    title: 'دليل التوبة وفحص الضمير',
    html: `
      <div class="card warn"><b>خصوصية تامة ١٠٠٪:</b> اختياراتك هنا تُحفظ على جهازك فقط للاستعداد للقاء أب الاعتراف، ويمكنك مسحها بضغطة زر بعد الاعتراف.</div>
      ${CONFESSION_GUIDE.map((g, gi) => `<div class="card"><h3 style="margin-top:0">${esc(g.group)}</h3>
        ${g.items.map((it, ii) => { const k = gi + '-' + ii; return `<label class="check"><input type="checkbox" data-action="confchk" data-k="${k}" ${checked[k] ? 'checked' : ''}><span>${esc(it)}</span></label>`; }).join('')}
      </div>`).join('')}
      <div class="row" style="margin-bottom:16px">
        <button class="btn ghost" data-action="confclear">🗑 مسح جميع العلامات (بعد الاعتراف)</button>
        <a class="btn gold" href="#/agpeya/extra-before-conf">🙏 صلاة قبل الاعتراف</a>
        <a class="btn ghost" href="#/agpeya/extra-after-conf">🙏 صلاة بعد الاعتراف</a>
      </div>`,
  };
};
Actions.confchk = (t) => { const c = store.get('confcheck', {}); if (t.checked) c[t.dataset.k] = 1; else delete c[t.dataset.k]; store.set('confcheck', c); };
Actions.confclear = () => { store.set('confcheck', {}); toast('تم مسح قائمة فحص الضمير'); route(); };

/* ---------------- 7. متابعة الصلاة ---------------- */
Views.tracker = () => {
  const t = store.get('tracker', {});
  const days = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(d); }
  let streak = 0; for (let i = 0; i < 365; i++) { const d = new Date(); d.setDate(d.getDate() - i); const r = t[todayKey(d)]; if (r && Object.values(r).some(Boolean)) streak++; else break; }
  const tk = t[todayKey()] || {};
  return {
    title: 'متابعة الصلاة اليومية',
    html: `
      <div class="card"><h3 style="margin-top:0">صلوات الأجبية اليوم</h3><div class="row">${AGPEYA_HOURS.map(h => `<div class="hour-check ${tk[h.id] ? 'done' : ''}" data-action="trk" data-id="${h.id}">${tk[h.id] ? '✅' : '⭕'}<span>${h.name}</span></div>`).join('')}</div>
        <p class="muted">أيام متتالية بالصلاة: <b>${streak}</b> 🔥</p></div>
      <h2>سجل آخر ٧ أيام</h2><div class="card"><table class="list"><tr><th>اليوم</th><th>الصلوات</th><th>العدد</th></tr>${days.map(d => { const r = t[todayKey(d)] || {}; const n = AGPEYA_HOURS.filter(h => r[h.id]).length;
        return `<tr><td>${CopticCal.WEEKDAYS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}</td><td>${AGPEYA_HOURS.map(h => r[h.id] ? '✅' : '▫️').join(' ')}</td><td><b>${n}</b>/${AGPEYA_HOURS.length}</td></tr>`; }).join('')}</table></div>`,
  };
};
Actions.trk = (t) => { markPrayed(t.dataset.id); route(); };

/* ---------------- 8. مفكرة الصلاة ---------------- */
Views.notes = () => {
  const notes = store.get('notes', []);
  return {
    title: 'مفكرة الصلاة والطلبات',
    html: `
      <div class="card"><h3 style="margin-top:0">طلبة جديدة / تأمل روحي</h3><textarea id="note-text" placeholder="اكتب طلبتك أو تأملك هنا..."></textarea>
        <div class="row" style="margin-top:8px"><select id="note-kind"><option>طلبة</option><option>شكر</option><option>تأمل</option><option>ملاحظة اعتراف (خاص)</option></select><button class="btn gold" data-action="addnote">حفظ</button></div></div>
      <div class="card">${notes.length ? notes.map((n, i) => `<div class="note-item"><div style="flex:1"><span class="badge b-other">${esc(n.kind)}</span> <small class="muted">${esc(n.date)}</small><div class="prayer" style="font-size:var(--fs)">${esc(n.text)}</div></div>
        <button class="btn ghost sm" data-action="delnote" data-i="${i}">${n.done ? '✅ استُجيبت' : 'استُجيبت؟'}</button><button class="btn ghost sm" data-action="rmnote" data-i="${i}">🗑</button></div>`).join('') : '<p class="muted">لا توجد ملاحظات بعد.</p>'}</div>
      <p class="muted">تُحفظ ملاحظاتك محلياً على جهازك فقط.</p>`,
  };
};
Actions.addnote = () => { const t = $('#note-text').value.trim(); if (!t) return; const n = store.get('notes', []); n.unshift({ text: t, kind: $('#note-kind').value, date: CopticCal.fmtGreg(new Date()) }); store.set('notes', n); route(); };
Actions.rmnote = (t) => { const n = store.get('notes', []); n.splice(+t.dataset.i, 1); store.set('notes', n); route(); };
Actions.delnote = (t) => { const n = store.get('notes', []); n[+t.dataset.i].done = !n[+t.dataset.i].done; store.set('notes', n); route(); };

/* ---------------- 9. الإعدادات ---------------- */
function getUnifiedPushSummary() {
  let votdOn = false, votdTime = '08:00', agpCount = 0;
  try {
    const v = JSON.parse(localStorage.getItem('church_votd_notif_v1') || '{}');
    if (v && v.enabled) { votdOn = true; votdTime = v.time || '08:00'; }
  } catch (e) {}
  try {
    const a = JSON.parse(localStorage.getItem('church_agpeya_reminders_v1') || '{}');
    if (a && typeof a === 'object') {
      agpCount = Object.values(a).filter(x => x && x.enabled).length;
    }
  } catch (e) {}
  const perm = ('Notification' in window) ? Notification.permission : 'unsupported';
  return { votdOn, votdTime, agpCount, perm };
}

Views.settings = () => {
  const ps = getUnifiedPushSummary();
  const permBadge = ps.perm === 'granted'
    ? '<span class="badge b-feast">✅ إذن الإشعارات مفعّل</span>'
    : ps.perm === 'denied'
      ? '<span class="badge b-strict">⚠️ الإشعارات محظورة من المتصفح</span>'
      : '<span class="badge b-other">🔔 لم يُطلب الإذن بعد</span>';

  return {
    title: 'الإعدادات',
    html: `
      <div class="card"><h3 style="margin-top:0">المظهر والخط</h3><div class="row">
        ${[['light', '☀ فاتح'], ['sepia', '📜 ورقي مريح'], ['dark', '🌙 داكن']].map(([k, n]) => `<button class="btn ${settings.theme === k ? 'gold' : 'ghost'}" data-action="theme" data-v="${k}">${n}</button>`).join('')}</div>
        <h3>حجم الخط: <span id="fsv">${settings.fs}</span>px</h3><input type="range" id="fsr" min="14" max="34" step="1" value="${settings.fs}" style="width:260px">
        <label class="check" style="margin-top:10px"><input type="checkbox" id="tsh" ${settings.tashkeel ? 'checked' : ''}> إظهار التشكيل الكامل في آيات الكتاب المقدس</label></div>
      <div class="card"><h3 style="margin-top:0">🎵 صوت الترحيب عند فتح التطبيق</h3>
        <label class="check" style="margin:6px 0 10px"><input type="checkbox" id="rafiqi-intro-chk" ${(typeof window.rafiqiIntroAudio === 'object' ? window.rafiqiIntroAudio.isEnabled() : localStorage.getItem('rafiqi_intro_sound') !== 'off') ? 'checked' : ''}> تشغيل مقطع «يسوع رفيقي» عند فتح التطبيق</label>
        <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
          <button type="button" class="btn gold" data-action="test-intro-audio">▶️ تجربة الصوت</button>
          <span class="muted" style="font-size:12.5px">يمكنك إيقافه في أي وقت أثناء وجودك داخل الكنيسة.</span>
        </div>
      </div>
      <div class="card"><h3 style="margin-top:0">🔔 الإشعارات السحابية (تعمل والتطبيق مغلق)</h3>
        <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:8px">
          ${permBadge}
          <span class="badge b-other">🕯 منبّه الأجبية: ${ps.agpCount > 0 ? `${ps.agpCount} صلوات مفعّلة` : 'غير مفعّل'}</span>
          <span class="badge b-other">✨ آية اليوم: ${ps.votdOn ? `مفعّلة (${ps.votdTime})` : 'غير مفعّلة'}</span>
        </div>
        <p class="muted" style="margin:6px 0 10px">تم توحيد جميع التذكيرات في نظام الإشعارات السحابي لتصلك مواعيد صلوات الأجبية وآية اليوم تلقائياً بتوقيت جهازك.</p>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <button type="button" class="btn gold" data-action="open-agpeya-rem">🕯 ضبط منبّه صلوات الأجبية</button>
          <a class="btn ghost" href="#/home">✨ ضبط إشعار آية اليوم</a>
        </div>
      </div>
      <div class="card"><h3 style="margin-top:0">النسخ الاحتياطي وتحديثات التطبيق</h3><div class="row" style="gap:8px;flex-wrap:wrap">
        <button class="btn gold" data-action="check-app-update">🔄 فحص وجود تحديثات</button>
        <button class="btn ghost" data-action="export">⬇ تصدير نسخة احتياطية</button>
        <label class="btn ghost" style="cursor:pointer">⬆ استيراد نسخة<input type="file" id="imp" accept=".json" hidden></label>
        <button class="btn ghost" data-action="wipe">🗑 مسح كل البيانات</button></div></div>`,
    after: () => {
      $('#fsr').addEventListener('input', (e) => { settings.fs = +e.target.value; $('#fsv').textContent = settings.fs; saveSettings(); });
      $('#tsh').addEventListener('change', (e) => { settings.tashkeel = e.target.checked; saveSettings(); toast(settings.tashkeel ? 'تم تفعيل التشكيل' : 'تم إخفاء التشكيل'); });
      const introChk = $('#rafiqi-intro-chk');
      if (introChk) introChk.addEventListener('change', (e) => {
        const on = !!e.target.checked;
        if (window.rafiqiIntroAudio && typeof window.rafiqiIntroAudio.setEnabled === 'function') window.rafiqiIntroAudio.setEnabled(on);
        else try { localStorage.setItem('rafiqi_intro_sound', on ? 'on' : 'off'); } catch (err) {}
        toast(on ? '🎵 تم تفعيل صوت الترحيب عند الفتح' : '🔇 تم إيقاف صوت الترحيب عند الفتح');
      });
      $('#imp').addEventListener('change', (e) => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { try { const o = JSON.parse(t); Object.entries(o).forEach(([k, v]) => localStorage.setItem(k, v)); toast('تم الاستيراد بنجاح'); setTimeout(() => location.reload(), 600); } catch (x) { toast('ملف غير صالح'); } }); });
    },
  };
};
Actions['test-intro-audio'] = () => {
  if (window.rafiqiIntroAudio && typeof window.rafiqiIntroAudio.playTest === 'function') {
    const playing = window.rafiqiIntroAudio.playTest();
    toast(playing ? '🎵 جاري تشغيل: يسوع رفيقي' : '⏹ تم إيقاف الصوت');
  } else {
    try { new Audio('./assets/intro.mp3').play(); } catch (e) {}
  }
};
Actions['open-agpeya-rem'] = () => {
  window._openAgpeyaRemCard = true;
  location.hash = '#/agpeya';
};
Actions['check-app-update'] = () => {
  if (typeof window.pwaCheckUpdateManual === 'function') window.pwaCheckUpdateManual();
  else toast('ℹ️ فحص التحديثات يعمل على الرابط المباشر للتطبيق');
};
Actions.theme = (t) => { settings.theme = t.dataset.v; saveSettings(); route(); };
Actions.export = () => {
  const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('cm_')) o[k] = localStorage.getItem(k); }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(o)], { type: 'application/json' })); a.download = 'rafiqi-backup.json'; a.click();
};
Actions.wipe = () => { if (confirm('هل تريد حذف كل بياناتك المحفوظة؟')) { Object.keys(localStorage).filter(k => k.startsWith('cm_')).forEach(k => localStorage.removeItem(k)); location.reload(); } };

/* ---------------- 10. عن تطبيق رفيقي ---------------- */
Views.about = () => ({
  title: 'عن تطبيق رفيقي',
  html: `
    <div class="card"><h2 style="margin-top:0">رفيقي — رفيقك القبطي اليومي ✝</h2>
      <p><b>تطبيق قبطي أرثوذكسي شامل لكل مسيحي في كل مكان</b></p>
      <p>يعمل بالكامل <b>بدون إنترنت</b> على الموبايل والكمبيوتر، صُمّم ليكون رفيقك اليومي داخل الكنيسة وفي خلوتك اليومية، ويضم:</p>
      <ul>
        <li><b>الأجبية المقدسة الكاملة</b> (الساعات السبع + الستار + نصف الليل بـ ٣ خدمات + القطع والتحاليل + منبّه مواعيد الصلاة السحابي).</li>
        <li><b>الخولاجي والقداس الإلهي</b> (رفع بخور عشية وباكر + القداس الباسيلي + الغريغوري والكيرلسي + نافذة قراءات اليوم السريعة + صلوات القسمة الموسمية + قائمة المرضى والراقدين + زر إبقاء الشاشة مضيئة).</li>
        <li><b>التسبحة المقدسة (الإبصلمودية وكيهك)</b> والذكصولوجيات والألحان والمدائح الكنسية الكاملة.</li>
        <li><b>أسبوع الآلام (البصخة المقدسة)</b> مع عدّاد ثوك تى تى جوم والألحان والقراءات.</li>
        <li><b>الكتاب المقدس كاملاً (٦٦ سفراً + الأسفار القانونية الثانية)</b> بالتشكيل الكامل، مع التفسير الآبائي، استريك القراءة اليومية، القطمارس، وخطة الكتاب في سنة.</li>
        <li><b>التقويم القبطي ومحوّل التاريخ</b> (ميلادي ⇄ قبطي) والأعياد والأصوام والسنكسار لـ ٣٦٦ يوماً.</li>
        <li><b>بستان الرهبان وأقوال الآباء</b>، العقيدة والأسرار السبعة، تعلّم اللغة القبطية، المسبحة الروحية، ركن الاعتراف وقائمة الصلاة، مصمّم كروت الآيات، والمسابقة القبطية التفاعلية.</li>
      </ul>
      <div style="margin-top:14px;padding:10px 14px;border-radius:12px;background:rgba(197,155,39,.12);border-right:3px solid var(--gold,#c59b27);font-size:13.5px">
        <b>تطوير وبرمجة:</b> أفرايم نشأت • اذكرونا في صلواتكم ✝
      </div>
    </div>
    <div class="card"><h3 style="margin-top:0">اختصارات لوحة المفاتيح</h3><p><b>Ctrl + K</b> للبحث الشامل · <b>Ctrl + D</b> لتبديل المظهر · <b>Space</b> للعدّ في المسبحة الروحية</p></div>`,
});
