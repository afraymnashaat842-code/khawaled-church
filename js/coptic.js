/* ============================================================
   محرك التقويم القبطي: التحويل بين الميلادي والقبطي، حساب عيد القيامة
   (الحساب الكنسي الشرقي)، الأصوام والأعياد المتحركة والثابتة.
   ============================================================ */
const CopticCal = (() => {
  const COPTIC_EPOCH = 103605; // RD لـ 1 توت سنة 1 للشهداء
  const UNIX_RD = 719163;      // RD لتاريخ 1970-01-01

  const MONTHS = ['توت','بابه','هاتور','كيهك','طوبه','أمشير','برمهات','برمودة','بشنس','بئونة','أبيب','مسرى','النسيء'];
  const WEEKDAYS = ['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
  const G_MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];

  // --- التحويلات ---
  const dateToFixed = (dt) => Math.round(Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate()) / 86400000) + UNIX_RD;
  const fixedToDate = (f) => { const u = new Date((f - UNIX_RD) * 86400000); return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate()); };
  const copticToFixed = (y, m, d) => COPTIC_EPOCH - 1 + 365 * (y - 1) + Math.floor(y / 4) + 30 * (m - 1) + d;
  const fixedToCoptic = (f) => {
    const year = Math.floor((4 * (f - COPTIC_EPOCH) + 1463) / 1461);
    const month = 1 + Math.floor((f - copticToFixed(year, 1, 1)) / 30);
    const day = f + 1 - copticToFixed(year, month, 1);
    return { year, month, day };
  };
  const toCoptic = (dt) => fixedToCoptic(dateToFixed(dt));
  const daysInCopticMonth = (y, m) => (m < 13 ? 30 : ((y % 4 === 3) ? 6 : 5));

  // --- عيد القيامة (الحساب الأرثوذكسي - التقويم اليولياني) ---
  const easterCache = {};
  function easterFixed(year) {
    if (easterCache[year]) return easterCache[year];
    const a = year % 4, b = year % 7, c = year % 19;
    const d = (19 * c + 15) % 30;
    const e = (2 * a + 4 * b - d + 34) % 7;
    const month = Math.floor((d + e + 114) / 31);
    const day = ((d + e + 114) % 31) + 1;
    // التحويل من اليولياني إلى الميلادي (+13 يوماً للفترة 1900-2099)
    const f = dateToFixed(new Date(year, month - 1, day)) + 13;
    easterCache[year] = f;
    return f;
  }

  // --- الأعياد الثابتة (شهر، يوم) ---
  // النوع: lord-major (أعياد سيدية كبرى) | lord-minor (سيدية صغرى) | virgin | cross | saint | angel | other
  const FIXED_FEASTS = [
    { m: 1, d: 1,  name: 'عيد النيروز (رأس السنة القبطية)', type: 'other', desc: 'بداية السنة القبطية - سنة الشهداء، ويُحتفل فيها بتذكار الشهداء.' },
    { m: 1, d: 2,  name: 'استشهاد يوحنا المعمدان', type: 'saint', desc: 'تذكار قطع رأس القديس يوحنا المعمدان.' },
    { m: 1, d: 17, name: 'عيد الصليب المجيد', type: 'cross', desc: 'تذكار ظهور الصليب المقدس للقديسة هيلانة وتكريس كنيسة القيامة.' },
    { m: 1, d: 26, name: 'بشارة زكريا بميلاد يوحنا المعمدان', type: 'saint', desc: '' },
    { m: 3, d: 12, name: 'عيد رئيس الملائكة ميخائيل', type: 'angel', desc: 'تذكار رئيس الملائكة الجليل ميخائيل.' },
    { m: 3, d: 15, name: 'استشهاد القديس مارمينا العجايبي', type: 'saint', desc: '' },
    { m: 3, d: 24, name: 'نياحة القديس الأنبا تكلا هيمانوت', type: 'saint', desc: '' },
    { m: 3, d: 29, name: 'القديسة كاترين', type: 'saint', desc: '' },
    { m: 4, d: 8,  name: 'القديسة بربارة', type: 'saint', desc: '' },
    { m: 4, d: 28, name: 'برمون الميلاد (صوم يوم واحد حتى الغروب)', type: 'lord-minor', desc: 'يوم الاستعداد لعيد الميلاد المجيد.' },
    { m: 4, d: 29, name: 'عيد الميلاد المجيد', type: 'lord-major', desc: 'ميلاد ربنا يسوع المسيح بالجسد في بيت لحم.' },
    { m: 5, d: 6,  name: 'عيد الختان', type: 'lord-minor', desc: 'ختان السيد المسيح بعد ثمانية أيام من ميلاده.' },
    { m: 5, d: 10, name: 'برمون عيد الغطاس (صوم حتى الغروب)', type: 'lord-minor', desc: '' },
    { m: 5, d: 11, name: 'عيد الغطاس المجيد (الظهور الإلهي)', type: 'lord-major', desc: 'عماد السيد المسيح في نهر الأردن وظهور الثالوث.' },
    { m: 5, d: 13, name: 'عيد عرس قانا الجليل', type: 'lord-minor', desc: 'أول معجزات السيد المسيح؛ وتذكار القديسة دميانة.' },
    { m: 5, d: 22, name: 'نياحة القديس الأنبا أنطونيوس أبي الرهبان', type: 'saint', desc: '' },
    { m: 6, d: 8,  name: 'عيد دخول السيد المسيح الهيكل', type: 'lord-major', desc: 'تقديم الطفل يسوع في الهيكل ولقاء سمعان الشيخ.' },
    { m: 7, d: 10, name: 'عيد الصليب (وجود الصليب)', type: 'cross', desc: '' },
    { m: 7, d: 27, name: 'نياحة القديس الأنبا مقار الكبير', type: 'saint', desc: '' },
    { m: 7, d: 29, name: 'عيد البشارة المجيد', type: 'lord-major', desc: 'بشارة الملاك جبرائيل للعذراء مريم بميلاد المسيح.' },
    { m: 7, d: 30, name: 'نياحة البابا كيرلس السادس', type: 'saint', desc: '' },
    { m: 8, d: 7,  name: 'نياحة البابا أثناسيوس الرسولي', type: 'saint', desc: '' },
    { m: 8, d: 23, name: 'استشهاد القديس مار جرجس', type: 'saint', desc: '' },
    { m: 8, d: 30, name: 'استشهاد القديس مرقس الرسول كاروز الديار المصرية', type: 'saint', desc: '' },
    { m: 9, d: 1,  name: 'ميلاد السيدة العذراء مريم', type: 'virgin', desc: '' },
    { m: 9, d: 14, name: 'نياحة القديس الأنبا باخوميوس أبي الشركة', type: 'saint', desc: '' },
    { m: 9, d: 24, name: 'عيد دخول السيد المسيح أرض مصر', type: 'lord-major', desc: 'تذكار قدوم العائلة المقدسة إلى مصر.' },
    { m: 10, d: 2, name: 'ميلاد يوحنا المعمدان', type: 'saint', desc: '' },
    { m: 11, d: 5, name: 'استشهاد القديسين بطرس وبولس الرسولين (عيد الرسل)', type: 'saint', desc: 'ينتهي صوم الرسل ويبدأ فرح العيد.' },
    { m: 11, d: 7, name: 'نياحة القديس الأنبا شنودة رئيس المتوحدين', type: 'saint', desc: '' },
    { m: 11, d: 8, name: 'نياحة القديس الأنبا بيشوي', type: 'saint', desc: '' },
    { m: 12, d: 13, name: 'عيد التجلي المجيد', type: 'lord-minor', desc: 'تجلي السيد المسيح على جبل ثابور.' },
    { m: 12, d: 16, name: 'عيد نياحة السيدة العذراء (صعود جسدها)', type: 'virgin', desc: 'ينتهي صوم العذراء.' },
  ];

  // تذكارات شهرية
  const MONTHLY = [
    { d: 12, name: 'تذكار رئيس الملائكة ميخائيل', type: 'angel' },
    { d: 21, name: 'تذكار السيدة العذراء مريم', type: 'virgin' },
    { d: 29, name: 'تذكار ميلاد السيد المسيح', type: 'lord-minor' },
  ];

  // أعياد وأيام متحركة (إزاحة بالأيام عن عيد القيامة)
  const MOVABLE = [
    { off: -69, name: 'بداية صوم يونان (نينوى)', type: 'fast' },
    { off: -67, name: 'نهاية صوم يونان', type: 'fast' },
    { off: -66, name: 'فصح يونان', type: 'other' },
    { off: -56, name: 'أحد الرفاع (بدء أسبوع الاستعداد للصوم الكبير)', type: 'other' },
    { off: -55, name: 'بداية الصوم الكبير', type: 'fast' },
    { off: -49, name: 'أحد الصوم الكبير الأول (الكنوز)', type: 'other' },
    { off: -42, name: 'الأحد الثاني من الصوم الكبير (الإبن الضال)', type: 'other' },
    { off: -35, name: 'الأحد الثالث من الصوم الكبير (السامرية)', type: 'other' },
    { off: -28, name: 'الأحد الرابع من الصوم الكبير (المخلع)', type: 'other' },
    { off: -21, name: 'الأحد الخامس من الصوم الكبير (التناصر)', type: 'other' },
    { off: -14, name: 'الأحد السادس من الصوم الكبير (المولود أعمى)', type: 'other' },
    { off: -8,  name: 'سبت لعازر', type: 'lord-minor' },
    { off: -7,  name: 'أحد الشعانين (دخول المسيح أورشليم)', type: 'lord-major', desc: 'بداية أسبوع الآلام.' },
    { off: -6,  name: 'إثنين البصخة', type: 'other' },
    { off: -5,  name: 'ثلاثاء البصخة', type: 'other' },
    { off: -4,  name: 'أربعاء البصخة', type: 'other' },
    { off: -3,  name: 'خميس العهد', type: 'lord-minor', desc: 'تأسيس سر الإفخارستيا وغسل الأرجل.' },
    { off: -2,  name: 'الجمعة العظيمة (الصلب)', type: 'lord-major' },
    { off: -1,  name: 'سبت الفرح (سبت النور)', type: 'lord-minor' },
    { off: 0,   name: 'عيد القيامة المجيد', type: 'lord-major', desc: 'قام المسيح من بين الأموات! حقاً قام!' },
    { off: 1,   name: 'إثنين شم النسيم / أسبوع الفصح', type: 'other' },
    { off: 7,   name: 'أحد توما (الحد الجديد)', type: 'lord-minor' },
    { off: 39,  name: 'عيد الصعود المجيد', type: 'lord-major', desc: 'صعود السيد المسيح إلى السماء بعد أربعين يوماً من القيامة.' },
    { off: 49,  name: 'عيد العنصرة (حلول الروح القدس)', type: 'lord-major', desc: 'حلول الروح القدس على التلاميذ - ميلاد الكنيسة.' },
    { off: 50,  name: 'بداية صوم الرسل', type: 'fast' },
  ];

  // أسماء أيام الصوم والأعياد للعرض
  function movableMap(year) {
    const e = easterFixed(year);
    const map = {};
    MOVABLE.forEach(it => { (map[e + it.off] = map[e + it.off] || []).push(it); });
    return map;
  }

  /** معلومات يوم كامل */
  function dayInfo(dt) {
    const f = dateToFixed(dt);
    const c = fixedToCoptic(f);
    const gy = dt.getFullYear();
    const wd = dt.getDay(); // 0=الأحد
    const info = { date: dt, fixed: f, coptic: c, weekday: wd, feasts: [], fast: null, notes: [] };

    // الأعياد الثابتة
    FIXED_FEASTS.filter(x => x.m === c.month && x.d === c.day).forEach(x => info.feasts.push(x));
    MONTHLY.forEach(x => {
      if (x.d !== c.day || c.month > 12) return;
      if (x.d === 29 && (c.month === 4 || c.month === 7)) return; // لها عيد خاص
      if (x.d === 12 && c.month === 3) return;
      info.feasts.push({ ...x, monthly: true });
    });

    // الأعياد المتحركة (نحسب لسنتي القيامة المحتملتين)
    [gy - 1, gy, gy + 1].forEach(y => {
      const m = movableMap(y)[f];
      if (m) m.forEach(x => { if (!info.feasts.includes(x)) info.feasts.push(x); });
    });

    // ---- الأصوام ----
    const E = easterFixed(gy);
    const Eprev = easterFixed(gy - 1);
    const copticYearStart = copticToFixed(c.year, 1, 1);
    let fast = null;
    const candidates = [E, Eprev, easterFixed(gy + 1)];
    for (const e of candidates) {
      if (f >= e - 69 && f <= e - 67) fast = { name: 'صوم يونان (نينوى)', level: 'strict', desc: 'صوم ثلاثة أيام انقطاعي.' };
      if (f >= e - 55 && f <= e - 1) fast = { name: (f >= e - 6 ? 'أسبوع الآلام (البصخة)' : 'الصوم الكبير'), level: f >= e - 6 ? 'strict' : 'lent', desc: 'صوم نباتي، انقطاع حتى الغروب.' };
      // صوم الرسل
      const apostlesEnd = copticToFixed(c.year, 11, 4);
      if (f >= e + 50 && f <= apostlesEnd && f - e <= 125) fast = { name: 'صوم الرسل', level: 'light', desc: 'صوم نباتي بعد الانقطاع.' };
    }
    if (c.month === 12 && c.day <= 15) fast = { name: 'صوم العذراء', level: 'light', desc: 'صوم نباتي لمدة خمسة عشر يوماً.' };
    if ((c.month === 3 && c.day >= 16) || (c.month === 4 && c.day <= 28)) fast = { name: 'صوم الميلاد', level: 'light', desc: 'صوم نباتي لمدة ثلاثة وأربعين يوماً.' };
    if ((c.month === 4 && c.day === 28) || (c.month === 5 && c.day === 10)) fast = { name: 'برمون ' + (c.month === 4 ? 'الميلاد' : 'الغطاس'), level: 'strict', desc: 'صوم انقطاعي حتى الغروب.' };

    // الأربعاء والجمعة
    if (!fast && (wd === 3 || wd === 5)) {
      let exempt = false;
      for (const e of candidates) if (f >= e && f <= e + 49) exempt = true;           // الخمسين المقدسة
      if ((c.month === 4 && c.day >= 29) || (c.month === 5 && c.day <= 10)) exempt = true; // الميلاد - الغطاس
      if (!exempt) fast = { name: (wd === 3 ? 'صوم الأربعاء' : 'صوم الجمعة'), level: 'weekly', desc: 'صوم انقطاعي حتى الساعة التاسعة ثم نباتي.' };
    }
    if (fast && fast.name === 'الصوم الكبير' && (wd === 0 || wd === 6)) fast = { ...fast, desc: 'صوم نباتي (يُسمح بالزيت في السبت والأحد).' };
    info.fast = fast;

    // الخمسين المقدسة
    for (const e of candidates) if (f >= e && f <= e + 49) info.notes.push('الخمسين المقدسة: لا صوم ولا سجود، والصلاة بالقيامة.');
    // الأحد
    if (wd === 0) info.notes.push('يوم الرب: يوم القداس والعبادة.');

    // السنكسار
    info.synaxarium = (typeof SYNAXARIUM !== 'undefined' && SYNAXARIUM[c.month + '-' + c.day]) || null;
    return info;
  }

  function fmtCoptic(c) { return `${c.day} ${MONTHS[c.month - 1]} ${c.year}`; }
  function fmtGreg(dt) { return `${dt.getDate()} ${G_MONTHS[dt.getMonth()]} ${dt.getFullYear()}`; }

  /** قائمة الأعياد الكبرى والأصوام لسنة ميلادية */
  function yearEvents(year) {
    const out = [];
    const start = dateToFixed(new Date(year, 0, 1)), end = dateToFixed(new Date(year, 11, 31));
    for (let f = start; f <= end; f++) {
      const info = dayInfo(fixedToDate(f));
      info.feasts.forEach(x => { if (!x.monthly) out.push({ date: info.date, fixed: f, coptic: info.coptic, ...x }); });
    }
    return out;
  }

  /** بدايات الأصوام لسنة ميلادية */
  function fastsOfYear(year) {
    const E = easterFixed(year);
    const g = (f) => fixedToDate(f);
    const cy = toCoptic(new Date(year, 5, 1)).year;
    return [
      { name: 'صوم يونان (نينوى)', from: g(E - 69), to: g(E - 67), days: 3 },
      { name: 'الصوم الكبير', from: g(E - 55), to: g(E - 1), days: 55 },
      { name: 'صوم الرسل', from: g(E + 50), to: g(copticToFixed(cy, 11, 4)), days: copticToFixed(cy, 11, 4) - (E + 50) + 1 },
      { name: 'صوم العذراء', from: g(copticToFixed(cy, 12, 1)), to: g(copticToFixed(cy, 12, 15)), days: 15 },
      { name: 'صوم الميلاد', from: g(copticToFixed(cy + 1, 3, 16)), to: g(copticToFixed(cy + 1, 4, 28)), days: 43 },
    ].map(x => ({ ...x, days: Math.max(0, x.days) }));
  }

  return { MONTHS, WEEKDAYS, G_MONTHS, dateToFixed, fixedToDate, toCoptic, copticToFixed, fixedToCoptic, daysInCopticMonth,
           easterFixed, dayInfo, fmtCoptic, fmtGreg, yearEvents, fastsOfYear, FIXED_FEASTS };
})();
