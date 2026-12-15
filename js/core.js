/* ============================================================
   core.js - المحرك الرئيسي، التخزين، الكتاب المقدس، البحث، الصوت، الموجّه
   ============================================================ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const store = {
  get(k, d) { try { const v = localStorage.getItem('cm_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('cm_' + k, JSON.stringify(v)); } catch (e) {} },
};

const settings = Object.assign({ theme: 'light', fs: 19, tashkeel: true, reminders: false, remindBefore: 0 }, store.get('settings', {}));
function saveSettings() { store.set('settings', settings); applySettings(); }
function applySettings() {
  document.documentElement.setAttribute('data-theme', settings.theme);
  document.documentElement.style.setProperty('--fs', settings.fs + 'px');
}

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2400);
}

/* ---------- الصوت (قراءة عربية بالنظام إن توفرت) ---------- */
function speakText(text) {
  if (!('speechSynthesis' in window)) { toast('القراءة الصوتية غير مدعومة هنا'); return; }
  window.speechSynthesis.cancel();
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return;
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = 'ar-EG';
  const voices = window.speechSynthesis.getVoices();
  const ar = voices.find(v => /^ar/i.test(v.lang));
  if (ar) u.voice = ar;
  u.rate = 0.92;
  u.onend = () => toast('انتهت القراءة الصوتية');
  window.speechSynthesis.speak(u);
  toast('🔊 جاري القراءة الصوتية...');
}
function stopSpeak() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  toast('⏹ تم إيقاف القراءة الصوتية');
}

/* ---------- الكتاب المقدس ---------- */
const BOOK_NAMES = ['التكوين','الخروج','اللاويين','العدد','التثنية','يشوع','القضاة','راعوث','صموئيل الأول','صموئيل الثاني','الملوك الأول','الملوك الثاني','أخبار الأيام الأول','أخبار الأيام الثاني','عزرا','نحميا','أستير','أيوب','المزامير','الأمثال','الجامعة','نشيد الأنشاد','إشعياء','إرميا','مراثي إرميا','حزقيال','دانيال','هوشع','يوئيل','عاموس','عوبديا','يونان','ميخا','ناحوم','حبقوق','صفنيا','حجي','زكريا','ملاخي','متى','مرقس','لوقا','يوحنا','أعمال الرسل','رومية','كورنثوس الأولى','كورنثوس الثانية','غلاطية','أفسس','فيلبي','كولوسي','تسالونيكي الأولى','تسالونيكي الثانية','تيموثاوس الأولى','تيموثاوس الثانية','تيطس','فليمون','العبرانيين','يعقوب','بطرس الأولى','بطرس الثانية','يوحنا الأولى','يوحنا الثانية','يوحنا الثالثة','يهوذا','رؤيا يوحنا'];
const hasBible = typeof BIBLE !== 'undefined' && Array.isArray(BIBLE) && BIBLE.length >= 66;

const stripTashkeel = (s) => String(s || '').replace(/[\u064B-\u065F\u0670\u0640]/g, '');
const dispVerse = (s) => settings.tashkeel ? s : stripTashkeel(s);
const normAr = (s) => stripTashkeel(s).replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');

function chapterCount(b) { return hasBible ? BIBLE[b].length : 0; }
function getChapter(b, c) { return hasBible && BIBLE[b] && BIBLE[b][c - 1] ? BIBLE[b][c - 1] : null; }

/** يرجع مصفوفة {c, n, t} لمرجع {b,c,v,v2,c2} */
function getVerses(ref) {
  if (!hasBible) return [];
  const out = [];
  const c1 = ref.c, c2 = ref.c2 || ref.c;
  for (let c = c1; c <= c2; c++) {
    const ch = getChapter(ref.b, c); if (!ch) continue;
    let from = 1, to = ch.length;
    if (ref.v && c === c1) from = ref.v;
    if (ref.v2 && c === c2) to = ref.v2;
    else if (ref.v && !ref.v2 && !ref.c2) to = ref.v;
    for (let v = from; v <= to; v++) if (ch[v - 1] != null) out.push({ c, n: v, t: ch[v - 1] });
  }
  return out;
}
function refLabel(ref) {
  let s = BOOK_NAMES[ref.b] + ' ' + ref.c;
  if (ref.v) {
    s += ':' + ref.v;
    if (ref.c2) s += '-' + ref.c2 + ':' + ref.v2;
    else if (ref.v2 && ref.v2 !== ref.v) s += '-' + ref.v2;
  }
  return s;
}
function renderVerses(ref, opts = {}) {
  const vs = getVerses(ref);
  if (!vs.length) return `<p class="warn">نص الكتاب المقدس غير متوفر في هذه النسخة (${esc(refLabel(ref))}).</p>`;
  const bms = new Set(store.get('bookmarks', []));
  const hls = store.get('highlights', {});
  let html = '<div class="reader">', lastC = vs[0].c;
  vs.forEach(v => {
    if (v.c !== lastC) { html += `<br><b>[${v.c}]</b> `; lastC = v.c; }
    const key = `${ref.b}.${v.c}.${v.n}`;
    const hc = hls[key] ? ' hl-' + hls[key] : '';
    html += `<span class="v${bms.has(key) ? ' bm' : ''}${hc}" data-key="${key}" data-action="verse"><span class="vn">${v.n}</span>${esc(dispVerse(v.t))} </span>`;
  });
  return html + '</div>';
}
function refBlock(ref, title) {
  return `<div><div class="psalm-title">${esc(title || refLabel(ref))}</div>${renderVerses(ref)}</div>`;
}

function bibleSearch(q, limit = 300) {
  if (!hasBible) return [];
  const nq = normAr(q.trim()); if (nq.length < 2) return [];
  const words = nq.split(/\s+/).filter(Boolean);
  const out = [];
  for (let b = 0; b < BIBLE.length; b++)
    for (let c = 0; c < BIBLE[b].length; c++)
      for (let v = 0; v < BIBLE[b][c].length; v++) {
        const t = normAr(BIBLE[b][c][v]);
        if (words.every(w => t.includes(w))) { out.push({ b, c: c + 1, v: v + 1, t: BIBLE[b][c][v] }); if (out.length >= limit) return out; }
      }
  return out;
}

/* تمييز كلمات البحث بدقة حتى مع وجود التشكيل الكامل */
function highlight(text, q) {
  const shown = dispVerse(text);
  const words = q.trim().split(/\s+/).filter(Boolean).map(w => normAr(w)).filter(Boolean);
  if (!words.length) return esc(shown);
  const map = [];
  let norm = '';
  for (let i = 0; i < shown.length; i++) {
    const ch = shown[i];
    if (/[\u064B-\u065F\u0670\u0640]/.test(ch)) continue;
    const nch = ch.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
    map.push(i);
    norm += nch;
  }
  const marks = new Array(shown.length).fill(false);
  words.forEach(w => {
    let idx = norm.indexOf(w);
    while (idx >= 0) {
      const startOrig = map[idx];
      const endNorm = idx + w.length - 1;
      let endOrig = map[endNorm];
      while (endOrig + 1 < shown.length && /[\u064B-\u065F\u0670\u0640]/.test(shown[endOrig + 1])) endOrig++;
      for (let k = startOrig; k <= endOrig; k++) marks[k] = true;
      idx = norm.indexOf(w, idx + w.length);
    }
  });
  let out = '', open = false;
  for (let i = 0; i < shown.length; i++) {
    if (marks[i] && !open) { out += '<mark>'; open = true; }
    if (!marks[i] && open) { out += '</mark>'; open = false; }
    out += esc(shown[i]);
  }
  return out + (open ? '</mark>' : '');
}

/* ---------- الموجّه والصفحات ---------- */
const Views = {};
const NAV = [
  { id: 'home', t: 'الرئيسية', i: '🏠' },
  { sep: 'الصلوات والطقوس' },
  { id: 'agpeya', t: 'الأجبية (الساعات السبع)', i: '🕯' },
  { id: 'prayers', t: 'الصلوات والأدعية', i: '🙏' },
  { id: 'liturgy', t: 'الخولاجي والقداس', i: '⛪' },
  { id: 'tasbeha', t: 'التسبحة المقدسة وكيهك', i: '🌟' },
  { id: 'pascha', t: 'أسبوع الآلام (البصخة)', i: '✝️' },
  { id: 'hymns', t: 'الألحان والترانيم', i: '🎶' },
  { sep: 'الكتاب المقدس' },
  { id: 'bible', t: 'الكتاب المقدس (كامل)', i: '📖' },
  { id: 'psalms', t: 'سفر المزامير', i: '📜' },
  { id: 'topics', t: 'فهرس الموضوعات', i: '🔖' },
  { id: 'katamaros', t: 'القطمارس والمواسم', i: '📚' },
  { id: 'plan', t: 'الكتاب في سنة', i: '📅' },
  { sep: 'الكنيسة والتقويم' },
  { id: 'calendar', t: 'التقويم القبطي والمحوّل', i: '🗓' },
  { id: 'feasts', t: 'الأعياد والأصوام', i: '🎉' },
  { id: 'synaxarium', t: 'السنكسار اليومي', i: '🕊' },
  { id: 'saints', t: 'شفيعا الكنيسة والقديسون', i: '👼' },
  { id: 'patristic', t: 'بستان الرهبان والآباء', i: '💬' },
  { id: 'doctrine', t: 'العقيدة والأسرار السبعة', i: '✝' },
  { id: 'coptic', t: 'تعلّم اللغة القبطية', i: 'Ⲁ' },
  { sep: 'حياتي الروحية' },
  { id: 'beads', t: 'المسبحة والعدّاد الروحي', i: '📿' },
  { id: 'confession', t: 'دليل التوبة والاعتراف', i: '💛' },
  { id: 'tracker', t: 'متابعة الصلاة', i: '✅' },
  { id: 'notes', t: 'مفكرة الصلاة', i: '📝' },
  { id: 'settings', t: 'الإعدادات', i: '⚙' },
  { id: 'about', t: 'عن الكنيسة والتطبيق', i: 'ℹ' },
];

function buildNav() {
  $('#nav').innerHTML = NAV.map(n => n.sep ? `<div class="nav-sep">${n.sep}</div>` :
    `<a href="#/${n.id}" data-id="${n.id}"><span class="ic">${n.i}</span>${n.t}</a>`).join('');
}

function route() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  const hash = location.hash.replace(/^#\/?/, '') || 'home';
  const [name, ...params] = hash.split('/').map(decodeURIComponent);
  const view = Views[name] || Views.home;
  const res = view(...params);
  const main = $('#view');
  main.innerHTML = `<div class="container">${res.html}</div>`;
  $('#page-title').textContent = res.title || '';
  document.title = (res.title ? res.title + ' - ' : '') + 'كنيسة الملاك ميخائيل والأنبا شنودة';
  $$('#nav a').forEach(a => a.classList.toggle('active', a.dataset.id === (Views[name] ? name : 'home')));
  if (res.after) res.after(main);
  if (!res.keepScroll) main.scrollTop = 0;
  document.body.classList.remove('menu-open');
}

const Actions = {};
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-action]');
  if (!t) return;
  const fn = Actions[t.dataset.action];
  if (fn) fn(t, e);
});

Actions.speak = (t) => {
  const el = t.dataset.target ? $(t.dataset.target) : t.closest('.card, .container');
  if (el) speakText(el.innerText);
};
Actions.stopspeak = () => stopSpeak();
Actions.print = () => window.print();

function dayOfYear(d = new Date()) { return Math.floor((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(d.getFullYear(), 0, 0)) / 86400000); }
function todayKey(d = new Date()) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }

function badgeClass(type) {
  return ({ 'lord-major': 'b-lord', 'lord-minor': 'b-lord', virgin: 'b-virgin', saint: 'b-saint', angel: 'b-angel', cross: 'b-cross', fast: 'b-fast', other: 'b-other' })[type] || 'b-feast';
}
function fastBadge(f) {
  if (!f) return '';
  return `<span class="badge ${f.level === 'strict' ? 'b-strict' : 'b-fast'}">🌿 ${esc(f.name)}</span>`;
}
