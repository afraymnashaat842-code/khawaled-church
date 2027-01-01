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

function buildCategories(ctx) {
  const { hour, doneN, year } = ctx;
  return [
    {
      id: 'prayers',
      ic: '🕯',
      title: 'الصلاة والأجبية والخلوة',
      short: 'الساعات السبع، استريك الأجبية، خلوتي، الاعتراف والمسبحة',
      desc: 'كل صلواتك اليومية في مكان واحد واضح وهادئ.',
      tone: 'mc-cat-gold',
      items: [
        [`agpeya/${hour.id}`, '⏰', `صلاة الآن: ${hour.name}`, 'افتح صلاة الساعة الحالية بضغطة واحدة'],
        ['agpeya', '🕯', 'كل ساعات الأجبية', 'السبع صلوات + الستار ونصف الليل'],
        ['tracker', '🔥', 'متابعة واستريك الأجبية ♾️', `أتممت اليوم ${doneN} من ${AGPEYA_HOURS.length} — سجل مفتوح`],
        ['v10-devotion', '🕊️', 'خلوتي الآن', 'خلوة هادئة ٣ أو ٧ أو ١٥ دقيقة', true],
        ['church-mode', '⛪', 'وضع الكنيسة (منع قفل الشاشة)', 'مظهر داكن هادئ منخفض السطوع للقداس والتسبحة', true],
        ['prayers', '🙏', 'صلوات وأدعية متنوعة', 'صلوات يومية وللمناسبات'],
        ['notes', '📝', 'مفكرة الصلاة والطلبات', 'سجّل طلباتك وتأملاتك الخاصة'],
        ['confession', '🔒', 'ركن الاعتراف وقائمة الصلاة', 'فحص ضمير + أسماء المرضى والراقدين'],
        ['beads', '📿', 'المسبحة وعدّاد كيرياليصون', 'صلاة يسوع و٤١ و٤٠٠ بضغطة واحدة'],
      ],
    },
    {
      id: 'liturgy',
      ic: '⛪',
      title: 'القداسات والكتب والهزّات',
      short: 'قداس اليوم، الخولاجي، موسوعة الهزّات، التسبحة والبصخة',
      desc: 'كل كتب الكنيسة القبطية وموسوعة الألحان بالهزّات المصوّرة في مكان واحد.',
      tone: 'mc-cat-burg',
      items: [
        ['hazzat', '🎼', 'موسوعة الألحان بالهزّات المصوّرة', '١١ موسماً كاملاً بالهزّات — حصري في رفيقي'],
        ['liturgy/today', '✨', 'قداس اليوم جاهز', 'كتاب واحد مجمّع مع قراءات وسنكسار اليوم'],
        ['liturgy/basil', '⛪', 'الخولاجي الكامل', 'الباسيلي • الغريغوري • الكيرلسي'],
        ['liturgy/bokhour', '🌅', 'رفع بخور عشية وباكر', 'الأواشي والمردات وطلبات البخور'],
        ['liturgy/fractions', '📜', 'صلوات القسمة', 'القسم السنوية والموسمية'],
        ['liturgy/rituals', '🪔', 'طقوس خاصة', 'اللقان والقنديل وصلوات السجدة'],
        ['tasbeha/annual', '🌟', 'التسبحة وكيهك', 'الإبصلمودية السنوية والكيهكية'],
        ['pascha', '✝️', 'أسبوع الآلام (البصخة)', 'صلوات وقراءات دلال البصخة'],
        ['hymns/madaeh', '🎶', 'المدائح والألحان والترانيم', 'مدائح العذراء والقديسين والألحان'],
      ],
    },
    {
      id: 'bible',
      ic: '📖',
      title: 'الكتاب المقدس والقراءات',
      short: 'العهدان، المزامير، القطمارس، خطة القراءة وبستان الرهبان',
      desc: 'اقرأ وفسّر وظلّل آيات الكتاب المقدس، وتابع قراءات اليوم.',
      tone: 'mc-cat-blue',
      items: [
        ['bible', '📖', 'الكتاب المقدس كاملاً', '٦٦ سفراً + تفسير آبائي وتظليل ملون'],
        ['bible/18/1', '🎵', 'سفر المزامير', '١٥٠ مزموراً جاهزة للقراءة والاستماع'],
        ['bible/dc', '📜', 'الأسفار القانونية الثانية', '٩ أسفار مكملة أوفلاين'],
        ['katamaros', '📑', 'قطمارس اليوم', 'قراءات اليوم كاملة بالترتيب'],
        ['v10-plan', '🗓️', 'خطة الغذاء اليومي', 'ختم الكتاب المقدس في عام أو عامين', true],
        ['v10-highlights', '🎨', 'آياتي المظلّلة', 'آياتك المصنّفة بـ ٤ ألوان روحية', true],
        ['topics', '📚', 'آيات بالموضوع', 'آيات للتعزية والرجاء والسلام'],
        ['cs-prophecies', '✨', 'خريطة النبوات المضيئة', 'نبوات العهد القديم ⇄ الجديد', true],
        ['patristic', '💬', 'بستان الرهبان', 'أقوال الآباء القديسين'],
      ],
    },
    {
      id: 'calendar',
      ic: '🗓',
      title: 'الأعياد والتقويم والعقيدة',
      short: 'السنكسار، التقويم، الأعياد، القديسين، العقيدة والقبطي',
      desc: 'التقويم القبطي والسنكسار وسير القديسين والعقيدة وتعلّم القبطي.',
      tone: 'mc-cat-olive',
      items: [
        ['synaxarium', '🕊', 'السنكسار الكامل', '١٣ شهراً — ٣٦٦ يوماً بالسير'],
        ['calendar', '🗓', 'التقويم ومحوّل التاريخ', 'تحويل ميلادي ⇄ قبطي'],
        [`feasts/${year}`, '🎉', 'الأعياد والأصوام', `كل أعياد وأصوام سنة ${year}`],
        ['birthday', '🕊️', 'قدّيسو يوم ميلادك', 'اعرف شفعاء يوم ميلادك القبطي'],
        ['saints', '👼', 'سير القديسين والشهداء', 'شفعاء الكنيسة وسيرهم'],
        ['doctrine', '✝️', 'العقيدة والأسرار السبعة', 'قانون الإيمان والأسرار والمجامع'],
        ['coptic', 'Ⲁ', 'تعلّم اللغة القبطية', 'الحروف والكلمات القبطية الكنسية'],
      ],
    },
    {
      id: 'tools',
      ic: '✨',
      title: 'أدوات رفيقي الذكية',
      short: 'المساعد الصوتي، المساعد الذكي، شازام، العائلة المقدسة، الكروت',
      desc: 'أدوات ذكية وتفاعلية صُمّمت لتسهّل استخدامك وتغني يومك الروحي.',
      tone: 'mc-cat-teal',
      items: [
        ['voice-assistant', '🎙', 'المساعد الصوتي', 'قول لي عايز إيه وأنا أفتحهولك فوراً', true],
        ['assistant', '🤖', 'المساعد الروحي الذكي', 'اسأل أي سؤال كتابي أو طقسي أو عقيدي'],
        ['ai-card', '✨', 'مصمّم كروت التهنئة بالذكاء الاصطناعي', 'خلفيات AI حيّة + تهنئة مخصصة بجودة HD للواتساب'],
        ['v10-shazam', '🎵', 'شازام قبطي', 'اسمع الترنيمة أو اللحن وهات اسمها', true],
        ['v10-road', '🎧', 'وضع الطريق الصوتي', 'استمع لإنجيل وسنكسار اليوم في الطريق', true],
        ['cs-holyfamily', '🗺️', 'رحلة العائلة المقدسة', '١٤ محطة مباركة في أرض مصر', true],
        ['cs-copticname', 'Ⲁ', 'اسمك بالقبطي', 'اكتب اسمك وصمّم خلفية موبايل HD', true],
        ['card', '🖼️', 'مصمّم كروت الآيات', 'صمّم كارت آية جاهز للواتساب'],
        ['quiz', '🎯', 'المسابقة الكنسية', 'اختبر معلوماتك الكنسية'],
        ['settings', '⚙️', 'الإعدادات وحجم الخط', 'كبر الخط، المظهر، والإشعارات'],
      ],
    },
  ];
}

function renderSubTile([target, ic, title, sub, isAction], toneClass) {
  if (isAction) {
    return `<button type="button" class="mc-sub-card ${toneClass}" data-action="${esc(target)}">
      <span class="mc-sub-ic mc-cat-ic">${ic}</span>
      <b class="mc-sub-t">${esc(title)}</b>
      ${sub ? `<small class="mc-sub-s">${esc(sub)}</small>` : ''}
    </button>`;
  }
  return `<a class="mc-sub-card ${toneClass}" href="#/${esc(target)}">
    <span class="mc-sub-ic mc-cat-ic">${ic}</span>
    <b class="mc-sub-t">${esc(title)}</b>
    ${sub ? `<small class="mc-sub-s">${esc(sub)}</small>` : ''}
  </a>`;
}

Views.home = () => {
  const now = new Date(), info = CopticCal.dayInfo(now);
  const hour = currentHour();
  const tr = store.get('tracker', {})[todayKey()] || {};
  const vr = verseOfDay();
  const vs = getVerses(vr);
  const qd = quoteOfDay();
  const up = upcomingEvents(120, 1);
  const nextEv = up[0] || null;
  const doneN = AGPEYA_HOURS.filter(h => tr[h.id]).length;
  const donePct = Math.round(doneN * 100 / AGPEYA_HOURS.length);
  const agpStreak = (typeof calcAgpeyaStreak === 'function') ? calcAgpeyaStreak() : 0;
  const todayStories = getSynaxStories(info.coptic.month, info.coptic.day);
  const lastRead = (typeof window.v10GetLastRead === 'function') ? window.v10GetLastRead() : {};
  const resumeBook = lastRead.nt || lastRead.ot || null;
  const readingPin = window.BibleProgress ? window.BibleProgress.getPin() : null;
  const bibleResumeHref = resumeBook ? `#/bible/${resumeBook.b}/${resumeBook.c}` : (readingPin ? readingPin.hash : '#/bible');
  const bibleResumeSub = resumeBook ? `كمّل: ${resumeBook.name} ${resumeBook.c}` : (readingPin ? `كمّل: ${readingPin.title}` : '٦٦ سفراً + تفسير');
  const categories = buildCategories({ hour, doneN, year: now.getFullYear() });

  const synHtml = todayStories.length
    ? todayStories.slice(0, 3).map(st => st.b
        ? `<details class="mc-syn-item"><summary>• ${esc(st.t)}</summary><div class="prayer" style="margin-top:6px;white-space:pre-line;font-size:var(--fs)">${esc(cleanSynHtml(st.b))}</div></details>`
        : `<p class="mc-syn-plain">• ${esc(st.t)}</p>`).join('')
    : `<p class="mc-syn-plain">تذكار جميع الشهداء والقديسين الأبرار، صلواتهم تكون معنا آمين.</p>`;

  const catCardsHtml = categories.map(cat => `
    <a class="mc-cat-card ${cat.tone}" href="#/cat/${esc(cat.id)}">
      <div class="mc-cat-top">
        <span class="mc-cat-ic">${cat.ic}</span>
        <span class="mc-cat-cnt">${cat.items.length} خدمات</span>
      </div>
      <div class="mc-cat-body">
        <b class="mc-cat-title">${esc(cat.title)}</b>
        <small class="mc-cat-desc">${esc(cat.short)}</small>
      </div>
      <span class="mc-cat-go">افتح القسم ‹</span>
    </a>
  `).join('');

  const html = `<div class="mc-home rfq-clean-home">
  <!-- ١. بطاقة اليوم الهادئة والواضحة -->
  <div class="mc-hero rfq-hero-simple">
    <div class="mc-hero-top">
      <div>
        <div class="mc-hero-greet">${greeting()} ✝</div>
        <div class="mc-hero-church">${CopticCal.WEEKDAYS[now.getDay()]} • ${CopticCal.fmtCoptic(info.coptic)} • ${CopticCal.fmtGreg(now)}</div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;justify-content:flex-end">
        <button type="button" class="rfq-hero-cal-link rfq-church-btn" data-action="church-mode" style="cursor:pointer;font-family:inherit">⛪ وضع الكنيسة</button>
        <a class="rfq-hero-cal-link" href="#/feasts/${now.getFullYear()}">📅 الأعياد</a>
      </div>
    </div>
    <div class="mc-hero-badges">
      ${info.fast ? fastBadge(info.fast) : '<span class="badge b-feast">🍽 يوم إفطار</span>'}
      ${info.feasts.slice(0, 2).map(f => `<span class="badge ${badgeClass(f.type)}">${esc(f.name)}</span>`).join('')}
      ${nextEv ? `<a class="badge b-other" style="text-decoration:none" href="#/feasts/${now.getFullYear()}">🎉 القادم: ${esc(nextEv.f.name)} (${nextEv.i === 1 ? 'غداً' : 'بعد ' + nextEv.i + ' يوم'})</a>` : ''}
    </div>
  </div>

  <!-- شريط استريك الإنجيل المدمج -->
  <div id="mc-pills-slot" class="mc-pills-slot"></div>

  <!-- 🌟 بطاقة مصمّم كروت التهنئة بالذكاء الاصطناعي (تظهر مباشرة تحت عدّاد الصوم/المناسبات) -->
  <a class="rfq-ai-card-cta" id="rfq-home-ai-card" href="#/ai-card">
    <span class="rfq-aic-ic">✨</span>
    <span class="rfq-aic-txt">
      <span class="rfq-aic-badge">🎨 جديد • ذكاء اصطناعي + أوفلاين</span>
      <b>🌟 صمّم كارت عيد الميلاد بالذكاء الاصطناعي</b>
      <small>خلفيات فنية حيّة + تهنئة مخصصة لأحبابك + مشاركة فورية على واتساب</small>
    </span>
    <span class="rfq-aic-go">صمّم الآن ⬅</span>
  </a>

  <!-- ٢. المساعد الصوتي الكبير والواضح للجميع ولكبار السن -->
  <section class="rfq-voice-hero" aria-label="المساعد الصوتي">
    <button type="button" class="rfq-voice-main-btn" data-action="voice-assistant">
      <span class="rfq-vh-mic">🎙</span>
      <span class="rfq-vh-txt">
        <b>المساعد الصوتي — قول لي عايز إيه!</b>
        <small>اضغط واتكلم: «افتح صلاة باكر» أو «اقرأ مزمور ٩١» أو «كبّر الخط»</small>
      </span>
      <span class="rfq-vh-go">تكلّم ⬅</span>
    </button>
    <div class="rfq-voice-quick-row">
      <button type="button" class="rfq-vq-pill" data-action="voice-assistant" data-vq="افتح قداس اليوم">⛪ قداس اليوم</button>
      <button type="button" class="rfq-vq-pill" data-action="voice-assistant" data-vq="اقرأ مزمور 91">📖 مزمور ٩١</button>
      <button type="button" class="rfq-vq-pill" data-action="voice-assistant" data-vq="قطمارس اليوم">📑 قراءات اليوم</button>
      <button type="button" class="rfq-vq-pill" data-action="senior-fs">🔍 كبّر الخط</button>
    </div>
  </section>

  <!-- ٣. الصلوات والكتب الأساسية في مكان واحد واضح من بره خالص -->
  <div class="mc-sec-hdr">
    <span>📚 الصلوات والكتب الكنسية</span>
    <a class="mc-sec-more" href="#/cat/liturgy">كل الكتب ‹</a>
  </div>

  <div class="mc-bento-hero rfq-big-pair">
    <a class="mc-feat mc-feat-liturgy" href="#/liturgy/today">
      <div class="mc-feat-ic">⛪</div>
      <div class="mc-feat-body">
        <span class="mc-feat-tag">✨ جاهز بالترتيب</span>
        <b>القداس والخولاجي</b>
        <small>قداس اليوم كامل مع القراءات والسنكسار</small>
      </div>
    </a>
    <a class="mc-feat mc-feat-agpeya" href="#/agpeya/${hour.id}">
      <div class="mc-feat-ic">🕯</div>
      <div class="mc-feat-body">
        <span class="mc-feat-tag">صلاة الساعة الآن</span>
        <b>${esc(hour.name)}</b>
        <small>صلوات اليوم: ${doneN}/${AGPEYA_HOURS.length}${agpStreak > 0 ? ` • 🔥 ${agpStreak}` : ''}</small>
        <div class="mc-mini-prog"><i style="width:${donePct}%"></i></div>
      </div>
    </a>
  </div>

  <a class="mc-book-feat" href="#/hazzat">
    <div class="mc-book-feat-ic">🎼</div>
    <div class="mc-book-feat-body">
      <span class="mc-book-feat-badge">⭐ حصري في رفيقي • ١١ موسماً</span>
      <b>موسوعة الألحان بالهزّات المصوّرة</b>
      <small>كل ألحان السنة الكنسية مصوّرة بالهزّات بضغطة واحدة</small>
    </div>
    <span class="mc-book-feat-go">افتح ⬅</span>
  </a>

  <div class="rfq-books-6">
    <a class="rfq-book-card" href="${bibleResumeHref}">
      <span class="rfq-bk-ic">📖</span>
      <b>الكتاب المقدس</b>
      <small>${esc(bibleResumeSub)}</small>
    </a>
    <a class="rfq-book-card" href="#/katamaros">
      <span class="rfq-bk-ic">📑</span>
      <b>قراءات اليوم</b>
      <small>القطمارس اليومي</small>
    </a>
    <a class="rfq-book-card" href="#/synaxarium">
      <span class="rfq-bk-ic">🕊</span>
      <b>السنكسار</b>
      <small>قدّيسو اليوم</small>
    </a>
    <a class="rfq-book-card" href="#/tasbeha/annual">
      <span class="rfq-bk-ic">🌟</span>
      <b>التسبحة وكيهك</b>
      <small>الإبصلمودية كاملة</small>
    </a>
    <a class="rfq-book-card" href="#/pascha">
      <span class="rfq-bk-ic">✝️</span>
      <b>أسبوع الآلام</b>
      <small>دلال البصخة</small>
    </a>
    <a class="rfq-book-card" href="#/hymns/madaeh">
      <span class="rfq-bk-ic">🎶</span>
      <b>المدائح والترانيم</b>
      <small>مكتبة الألحان</small>
    </a>
  </div>

  <!-- ٤. اختصارات يومية سريعة (خلوة • طريق • شازام • خطة الكتاب) -->
  <div class="rfq-smart-strip">
    <button type="button" class="rfq-strip-btn" data-action="v10-devotion"><span>🕯</span><b>خلوتي الآن</b></button>
    <button type="button" class="rfq-strip-btn" data-action="v10-road"><span>🎧</span><b>وضع الطريق</b></button>
    <button type="button" class="rfq-strip-btn" data-action="v10-shazam"><span>🎵</span><b>شازام قبطي</b></button>
    <button type="button" class="rfq-strip-btn" data-action="v10-plan"><span>🗓️</span><b>خطة الكتاب</b></button>
  </div>

  <!-- ٥. كل أقسام التطبيق (٥ أبواب واضحة ومنظمة تماماً) -->
  <div class="mc-sec-hdr"><span>⊞ كل أقسام التطبيق</span></div>
  <div class="mc-cat-grid">
    ${catCardsHtml}
  </div>

  <!-- ٦. يومك الروحي (آية اليوم + سنكسار اليوم وقول أبوي) -->
  <div class="mc-sec-hdr"><span>🌅 يومك الروحي</span></div>
  <div class="mc-bento-daily">
    <div class="card mc-daily-card">
      <h3 style="margin-top:0">📖 آية اليوم</h3>
      ${vs.length ? `<div class="verse">${esc(dispVerse(vs.map(v => v.t).join(' ')))}<small>${esc(refLabel(vr))}</small></div>` :
        `<div class="verse">${esc(refLabel(vr))}</div>`}
      <div class="row" style="margin-top:10px;flex-wrap:wrap;gap:6px">
        <a class="btn ghost sm" href="#/bible/${vr.b}/${vr.c}">اقرأ الإصحاح</a>
        <a class="btn gold sm" href="#/katamaros">📑 قطمارس اليوم</a>
      </div>
    </div>

    <div class="card mc-daily-card">
      <h3 style="margin-top:0">🕊 سنكسار اليوم — ${info.coptic.day} ${CopticCal.MONTHS[info.coptic.month - 1]}</h3>
      ${synHtml}
      <div class="mc-quote-box">
        <span>💬 «${esc(qd.q)}»</span>
        <small>— ${esc(qd.f)}</small>
      </div>
      <div class="row" style="margin-top:10px;gap:6px;flex-wrap:wrap">
        <a class="btn ghost sm" href="#/synaxarium/${info.coptic.month}/${info.coptic.day}">السنكسار كاملاً ›</a>
        <a class="btn ghost sm" href="#/patristic">بستان الرهبان ›</a>
      </div>
    </div>
  </div>
</div>`;

  return { title: 'رفيقي — الرئيسية', html };
};

/* ---------------- صفحة عرض محتويات كل قسم (نظيفة ومرتبة بدون عناصر عشوائية) ---------------- */
Views.cat = (catId) => {
  const now = new Date();
  const hour = currentHour();
  const tr = store.get('tracker', {})[todayKey()] || {};
  const doneN = AGPEYA_HOURS.filter(h => tr[h.id]).length;
  const categories = buildCategories({ hour, doneN, year: now.getFullYear() });
  const cat = categories.find(c => c.id === catId) || categories[0];

  const switcherHtml = categories.map(c => `
    <a class="mc-cat-pill ${c.id === cat.id ? 'mc-on' : ''}" href="#/cat/${esc(c.id)}">
      <span>${c.ic}</span><span>${esc(c.title)}</span>
    </a>
  `).join('');

  const itemsHtml = cat.items.map(item => renderSubTile(item, cat.tone)).join('');

  const html = `<div class="mc-cat-page">
    <div class="mc-cat-switcher" aria-label="التنقل بين الأقسام">
      ${switcherHtml}
    </div>

    <div class="mc-cat-banner">
      <div class="mc-cat-banner-info">
        <span class="mc-cat-banner-ic">${cat.ic}</span>
        <div class="mc-cat-banner-txt">
          <h2>${esc(cat.title)}</h2>
          <p>${esc(cat.desc)}</p>
        </div>
      </div>
      <a class="mc-cat-back" href="#/home">🏠 الرئيسية</a>
    </div>

    <div class="mc-sub-grid" id="mc-cat-subgrid">
      ${itemsHtml}
    </div>
  </div>`;

  return {
    title: cat.title,
    html,
    after: () => {
      const activePill = document.querySelector('.mc-cat-pill.mc-on');
      if (activePill && activePill.scrollIntoView) {
        try { activePill.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); } catch (e) {}
      }
    },
  };
};

Actions['cs-prophecies'] = () => { if (window.csOpenProphecies) window.csOpenProphecies(); else toast('✨ الميزة قيد التحميل، حاول بعد لحظة'); };
Actions['cs-holyfamily'] = () => { if (window.csOpenHolyFamily) window.csOpenHolyFamily(); else toast('🗺️ الميزة قيد التحميل، حاول بعد لحظة'); };
Actions['cs-copticname'] = () => { if (window.csOpenCopticName) window.csOpenCopticName(); else toast('Ⲁ الميزة قيد التحميل، حاول بعد لحظة'); };
Actions['cs-feasts'] = () => { if (window.csOpenFeasts) window.csOpenFeasts(); else location.hash = '#/feasts'; };
Actions['v10-plan'] = () => { if (typeof window.openRafiqiBiblePlan === 'function') window.openRafiqiBiblePlan(); else toast('📖 الميزة قيد التحميل، حاول بعد لحظة'); };
Actions['v10-devotion'] = () => { if (typeof window.openRafiqiDevotion === 'function') window.openRafiqiDevotion(); else toast('🕯 الميزة قيد التحميل'); };
Actions['v10-road'] = () => { if (typeof window.openRafiqiRoadMode === 'function') window.openRafiqiRoadMode(); else toast('🎧 الميزة قيد التحميل'); };
Actions['v10-shazam'] = () => { if (typeof window.openRafiqiShazam === 'function') window.openRafiqiShazam(); else toast('🎵 الميزة قيد التحميل'); };
Actions['v10-highlights'] = () => { if (typeof window.openRafiqiHighlights === 'function') window.openRafiqiHighlights(); else toast('🎨 الميزة قيد التحميل'); };
Actions['ls-deacon'] = () => {
  if (typeof window.lsOpenDeaconMode === 'function') window.lsOpenDeaconMode();
  else {
    const b = document.getElementById('ls-sidebar-deacon-btn');
    if (b) b.click();
    else toast('🔐 اضغط مطولاً على زر الصلاة الحالية بالأعلى لتفعيل وضع الشماس');
  }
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
    const isNotMajorLord = (e) => /دخول\s+السيد\s+المسيح\s+الهيكل|الجمعة\s+العظيمة/.test(String(e.name || ''));
    const major = ev.filter(e => e.type === 'lord-major' && !isNotMajorLord(e)), others = ev.filter(e => e.type !== 'lord-major' || isNotMajorLord(e));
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

