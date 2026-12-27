/* ============================================================
   view-bible.js - الكتاب المقدس الكامل + علامة «وقفت هنا» + المزامير + القطمارس + البحث
   ============================================================ */
const OT_END = 39;
function needBible() {
  return `<div class="card warn"><b>نص الكتاب المقدس غير مثبّت بعد.</b><br>ضع ملف <code>data/ar_svd_raw.json</code> ثم شغّل <code>python tools/build_bible.py</code>.</div>`;
}

function getReadingPinSafe() {
  if (window.BibleProgress) return window.BibleProgress.getPin();
  const last = store.get('lastRead', null);
  return last ? { type: 'canon', b: last.b, c: last.c, cNum: last.c, v: null, title: `${BOOK_NAMES[last.b]} ${last.c}`, hash: `#/bible/${last.b}/${last.c}` } : null;
}

function decoratePinnedVerse(containerSel, pin, curHash) {
  const box = document.querySelector(containerSel);
  if (!box) return;
  // Ensure every canonical verse has data-v for auto-tracking & scrolling
  box.querySelectorAll('.v').forEach((el, idx) => {
    if (!el.dataset.v) {
      if (el.dataset.key) {
        const parts = el.dataset.key.split('.');
        if (parts[2]) el.dataset.v = parts[2];
      } else {
        el.dataset.v = String(idx + 1);
      }
    }
    el.classList.remove('pinned-v');
    const oldTag = el.querySelector('.pin-tag');
    if (oldTag) oldTag.remove();
  });
  if (pin && pin.hash === curHash && pin.v) {
    const target = box.querySelector(`.v[data-v="${pin.v}"]`);
    if (target) {
      target.classList.add('pinned-v');
      const tag = document.createElement('span');
      tag.className = 'pin-tag';
      tag.textContent = '📍 وقفت هنا';
      target.insertBefore(tag, target.firstChild);
    }
  }
}

Views.bible = (bs, cs, ds) => {
  if (!hasBible) return { title: 'الكتاب المقدس', html: needBible() };
  const curPin = getReadingPinSafe();

  if (bs === undefined) {
    const links = (a, b) => BOOK_NAMES.slice(a, b).map((n, i) => {
      const bi = a + i;
      const tot = chapterCount(bi);
      const readCnt = window.BibleProgress ? window.BibleProgress.countReadInBook('canon', bi, tot) : 0;
      return `<a href="#/bible/${bi}">${n}<small class="muted" style="display:block;font-size:12px">${tot} إصحاح${readCnt ? ` · ✓ ${readCnt}` : ''}</small></a>`;
    }).join('');
    const bms = store.get('bookmarks', []);
    return {
      title: 'الكتاب المقدس (٦٦ سفراً كاملاً)',
      html: `
        <div class="card resume-banner">
          <div class="row" style="align-items:center;gap:8px">
            <div style="flex:1;min-width:180px">
              ${curPin
                ? `<div style="font-size:13px" class="muted">📍 آخر موضع قراءة محفوظ لك:</div><b style="font-size:16px">${esc(curPin.title)}</b>`
                : '<b>📖 الكتاب المقدس الكامل (٣١,١٠٢ آية بدون إنترنت)</b><div class="muted" style="font-size:13px">افتح أي إصحاح واضغط على الآية لحفظ مكانك «📍 وقفت هنا».</div>'}
            </div>
            <div class="row" style="gap:6px">
              ${curPin ? `<a class="btn gold" href="${curPin.hash}">📖 كمّل من حيث وقفت</a>` : ''}
              <a class="btn ghost sm" href="#/bible/bookmarks">⭐ المحفوظات (${bms.length})</a>
              <a class="btn ghost sm" href="#/topics">🔖 الموضوعات</a>
            </div>
          </div>
        </div>
        <h2>العهد القديم (٣٩ سفراً)</h2><div class="book-list">${links(0, OT_END)}</div>
        <h2>العهد الجديد (٢٧ سفراً)</h2><div class="book-list">${links(OT_END, 66)}</div>
        <h2>الأسفار القانونية الثانية (٩ أسفار — العهد القديم)</h2>
        ${(window.APP_EXTRAS && Array.isArray(window.APP_EXTRAS.deuterocanon) && window.APP_EXTRAS.deuterocanon.length)
          ? `<div class="book-list">${window.APP_EXTRAS.deuterocanon.map((bk, idx) => {
              const tot = bk.chapters.length;
              const readCnt = window.BibleProgress ? window.BibleProgress.countReadInBook('dc', idx, tot) : 0;
              return `<a href="#/bible/dc/${idx}">${esc(bk.name)}<small class="muted" style="display:block;font-size:12px">${tot} أصحاح${readCnt ? ` · ✓ ${readCnt}` : ''}</small></a>`;
            }).join('')}</div>`
          : `<div class="card muted">لتحميل النصوص الكاملة للأسفار القانونية الثانية التسعة أوفلاين، شغّل الأمر: <code dir="ltr">python tools\build_extras.py</code></div>`}
        <p class="muted" style="margin-top:20px">الكتاب المقدس الكامل المعتمد في الكنيسة القبطية الأرثوذكسية (٦٦ سفراً + الأسفار القانونية الثانية).</p>`,
    };
  }
  if (bs === 'bookmarks') {
    const bms = store.get('bookmarks', []);
    return {
      title: 'الآيات المحفوظة',
      html: `<a class="btn ghost sm" href="#/bible">‹ الكتاب المقدس</a>
        <div class="card" style="margin-top:12px">${bms.length ? bms.map(k => {
          const [b, c, v] = k.split('.').map(Number);
          const t = getChapter(b, c)?.[v - 1] || '';
          return `<div class="note-item"><div style="flex:1"><b><a href="#/bible/${b}/${c}">${BOOK_NAMES[b]} ${c}:${v}</a></b><div class="prayer">${esc(dispVerse(t))}</div></div>
            <button class="btn ghost sm" data-action="copyverse" data-key="${k}">📋</button>
            <button class="btn ghost sm" data-action="unbm" data-key="${k}">حذف</button></div>`;
        }).join('') : '<p class="muted">لم تحفظ آيات بعد. انقر على أي آية أثناء القراءة لحفظها أو تلوينها أو نسخها.</p>'}</div>`,
    };
  }
  if (bs === 'dc') {
    const dcList = (window.APP_EXTRAS && Array.isArray(window.APP_EXTRAS.deuterocanon)) ? window.APP_EXTRAS.deuterocanon : [];
    if (!dcList.length) {
      return {
        title: 'الأسفار القانونية الثانية',
        html: `<a class="btn ghost sm" href="#/bible">‹ الكتاب المقدس</a>
          <div class="card warn" style="margin-top:12px"><b>الأسفار القانونية الثانية غير محمّلة بعد.</b><br>شغّل الأمر <code dir="ltr">python tools\build_extras.py</code> لتحميل الـ ٩ أسفار كاملة أوفلاين.</div>`,
      };
    }
    const parts = [];
    if (cs !== undefined && cs !== '') parts.push(...String(cs).split(/[\/\-]/).filter(Boolean));
    if (ds !== undefined && ds !== '') parts.push(...String(ds).split(/[\/\-]/).filter(Boolean));

    if (!parts.length) {
      return {
        title: 'الأسفار القانونية الثانية (٩ أسفار)',
        html: `<a class="btn ghost sm" href="#/bible">‹ كل الكتاب المقدس</a>
          <h2>الأسفار القانونية الثانية (العهد القديم)</h2>
          <div class="book-list">${dcList.map((bk, idx) => `<a href="#/bible/dc/${idx}">${esc(bk.name)}<small class="muted" style="display:block;font-size:12px">${bk.chapters.length} أصحاح</small></a>`).join('')}</div>`,
      };
    }
    const di = Math.min(Math.max(0, Number(parts[0]) || 0), dcList.length - 1);
    const book = dcList[di];
    if (parts.length === 1) {
      const readCnt = window.BibleProgress ? window.BibleProgress.countReadInBook('dc', di, book.chapters.length) : 0;
      return {
        title: book.name,
        html: `<a class="btn ghost sm" href="#/bible/dc">‹ الأسفار القانونية الثانية</a>
          <h2>${esc(book.name)} (${book.chapters.length} أصحاحاً)${readCnt ? ` <small class="muted">— قرأت ${readCnt}</small>` : ''}</h2>
          <div class="chap-grid">${book.chapters.map((ch, idx) => {
            const cIdx = idx + 1;
            const isRd = window.BibleProgress && window.BibleProgress.isChapterRead('dc', di, cIdx);
            const isPn = curPin && curPin.type === 'dc' && curPin.b === di && curPin.c === cIdx;
            return `<a href="#/bible/dc/${di}-${cIdx}" class="${isRd ? 'chap-read' : ''} ${isPn ? 'chap-pinned' : ''}">${ch.c}</a>`;
          }).join('')}</div>`,
      };
    }
    const ci = Math.min(Math.max(1, Number(parts[1]) || 1), book.chapters.length);
    const chObj = book.chapters[ci - 1];
    const curHash = `#/bible/dc/${di}-${ci}`;
    const prevDc = ci > 1 ? `#/bible/dc/${di}-${ci - 1}` : (di > 0 ? `#/bible/dc/${di - 1}-${dcList[di - 1].chapters.length}` : null);
    const nextDc = ci < book.chapters.length ? `#/bible/dc/${di}-${ci + 1}` : (di < dcList.length - 1 ? `#/bible/dc/${di + 1}-1` : null);
    const isRead = window.BibleProgress ? window.BibleProgress.isChapterRead('dc', di, ci) : false;

    if (window.BibleProgress && (!curPin || curPin.hash !== curHash)) {
      window.BibleProgress.savePin({
        type: 'dc', b: di, c: ci, cNum: chObj.c, v: 1,
        title: `${book.name} — الإصحاح ${chObj.c}`,
        hash: curHash,
      }, false);
    }

    const versesHtml = `<div class="reader">${chObj.v.map((vt, vi) => `<span class="v" data-action="dc-verse" data-di="${di}" data-ci="${ci}" data-cnum="${chObj.c}" data-v="${vi + 1}"><sup class="vn">${vi + 1}</sup>${esc(dispVerse(vt))} </span>`).join('')}</div>`;
    return {
      title: `${book.name} ${chObj.c}`,
      html: `
        <div class="row" style="margin-bottom:10px;flex-wrap:wrap;gap:6px">
          <a class="btn ghost sm" href="#/bible/dc/${di}">‹ ${esc(book.name)}</a>
          <select id="dc-chsel">${book.chapters.map((ch, idx) => `<option value="${idx + 1}" ${idx + 1 === ci ? 'selected' : ''}>أصحاح ${ch.c}</option>`).join('')}</select>
          <span class="spacer"></span>
          <span class="fs-ctl">
            <button class="btn gold sm" data-action="pin-chapter" data-type="dc" data-b="${di}" data-c="${ci}" data-cnum="${chObj.c}" data-name="${esc(book.name)}">📍 وقفت هنا</button>
            <button class="btn ghost sm" data-action="tashkeel">${settings.tashkeel ? 'بـِتشكيل ✓' : 'بدون تشكيل'}</button>
            <button class="btn ghost sm" data-action="fs" data-d="-1">أ-</button>
            <button class="btn ghost sm" data-action="fs" data-d="1">أ+</button>
            <button class="btn ghost sm" data-action="speak" data-target="#dc-chap-body">🔊 استماع</button>
            <button class="btn ghost sm" data-action="stopspeak">⏹</button>
            <button class="btn ghost sm" data-action="print">🖨</button>
          </span>
        </div>
        <div id="dc-verse-bar" class="card verse-bar" style="display:none;padding:10px 14px;margin-bottom:10px">
          <div class="row">
            <b id="dc-vb-ref"></b>
            <span class="spacer"></span>
            <button class="btn gold sm" data-action="dc-vb-pin">📍 وقفت عند هذه الآية</button>
            <button class="btn ghost sm" data-action="dc-vb-copy">📋 نسخ</button>
          </div>
        </div>
        <div class="card"><h2 style="margin-top:0">${esc(book.name)} — الإصحاح ${chObj.c}</h2>
          <div id="dc-chap-body">${versesHtml}</div>
          <p class="muted" style="font-size:13px;margin-top:12px">انقر على أي آية لحفظ مكانك «📍 وقفت عند هذه الآية» أو لنسخها.</p>
        </div>
        <div class="row" style="gap:6px;flex-wrap:wrap">
          ${prevDc ? `<a class="btn ghost" href="${prevDc}">› الإصحاح السابق</a>` : ''}
          <button class="btn ${isRead ? 'gold' : 'ghost'}" data-action="toggle-chap-read" data-type="dc" data-b="${di}" data-c="${ci}">${isRead ? '✅ تم قراءة الإصحاح' : '☑️ علّم الإصحاح كمقروء'}</button>
          <span class="spacer"></span>
          ${nextDc ? `<a class="btn" href="${nextDc}">الإصحاح التالي ‹</a>` : ''}
        </div>`,
      after: () => {
        $('#dc-chsel').addEventListener('change', (e) => { location.hash = `#/bible/dc/${di}-${e.target.value}`; });
        const latestPin = getReadingPinSafe();
        decoratePinnedVerse('#dc-chap-body', latestPin, curHash);
        if (window.BibleProgress) {
          if (latestPin && latestPin.hash === curHash && latestPin.v && latestPin.v > 1) {
            window.BibleProgress.scrollToPinnedVerse('#dc-chap-body', latestPin.v);
          }
          window.BibleProgress.attachAutoVerseTracker({
            containerSel: '#dc-chap-body', type: 'dc', b: di, c: ci, cNum: chObj.c, bookName: book.name, hash: curHash,
          });
        }
      },
    };
  }

  const b = Number(bs);
  if (isNaN(b) || b < 0 || b > 65) return Views.bible();
  if (cs === undefined) {
    const tot = chapterCount(b);
    const readCnt = window.BibleProgress ? window.BibleProgress.countReadInBook('canon', b, tot) : 0;
    return {
      title: BOOK_NAMES[b],
      html: `<a class="btn ghost sm" href="#/bible">‹ كل الأسفار</a><h2>${BOOK_NAMES[b]} (${tot} إصحاحاً)${readCnt ? ` <small class="muted">— قرأت ${readCnt}</small>` : ''}</h2>
        <div class="chap-grid">${BIBLE[b].map((_, i) => {
          const cNum = i + 1;
          const isRd = window.BibleProgress && window.BibleProgress.isChapterRead('canon', b, cNum);
          const isPn = curPin && curPin.type === 'canon' && curPin.b === b && curPin.c === cNum;
          return `<a href="#/bible/${b}/${cNum}" class="${isRd ? 'chap-read' : ''} ${isPn ? 'chap-pinned' : ''}">${cNum}</a>`;
        }).join('')}</div>`,
    };
  }
  const c = Math.min(Math.max(1, Number(cs)), chapterCount(b));
  const curHash = `#/bible/${b}/${c}`;
  store.set('lastRead', { b, c });
  if (window.BibleProgress && (!curPin || curPin.hash !== curHash)) {
    window.BibleProgress.savePin({
      type: 'canon', b, c, cNum: c, v: 1,
      title: `${BOOK_NAMES[b]} — الإصحاح ${c}`,
      hash: curHash,
    }, false);
  }
  const prev = c > 1 ? `#/bible/${b}/${c - 1}` : (b > 0 ? `#/bible/${b - 1}/${chapterCount(b - 1)}` : null);
  const next = c < chapterCount(b) ? `#/bible/${b}/${c + 1}` : (b < 65 ? `#/bible/${b + 1}/1` : null);
  const isRead = window.BibleProgress ? window.BibleProgress.isChapterRead('canon', b, c) : false;

  return {
    title: `${BOOK_NAMES[b]} ${c}`,
    html: `
      <div class="row" style="margin-bottom:10px">
        <a class="btn ghost sm" href="#/bible/${b}">‹ ${BOOK_NAMES[b]}</a>
        <select id="chsel">${BIBLE[b].map((_, i) => `<option value="${i + 1}" ${i + 1 === c ? 'selected' : ''}>إصحاح ${i + 1}</option>`).join('')}</select>
        <span class="spacer"></span>
        <span class="fs-ctl">
          <button class="btn gold sm" data-action="pin-chapter" data-type="canon" data-b="${b}" data-c="${c}" data-cnum="${c}" data-name="${esc(BOOK_NAMES[b])}">📍 وقفت هنا</button>
          <button class="btn ghost sm" data-action="tashkeel" title="إظهار أو إخفاء التشكيل">${settings.tashkeel ? 'بـِتشكيل ✓' : 'بدون تشكيل'}</button>
          <button class="btn ghost sm" data-action="fs" data-d="-1">أ-</button>
          <button class="btn ghost sm" data-action="fs" data-d="1">أ+</button>
          <button class="btn ghost sm" data-action="speak" data-target="#chap-body">🔊 استماع</button>
          <button class="btn ghost sm" data-action="stopspeak">⏹</button>
          <button class="btn ghost sm" data-action="print">🖨</button>
        </span>
      </div>
      <div id="verse-bar" class="card verse-bar" style="display:none;padding:10px 14px;margin-bottom:10px">
        <div class="row">
          <b id="vb-ref"></b>
          <span class="spacer"></span>
          <button class="btn gold sm" data-action="vb-pin">📍 وقفت عند هذه الآية</button>
          <button class="btn ghost sm" data-action="vb-bm">⭐ حفظ</button>
          <button class="btn ghost sm" data-action="vb-copy">📋 نسخ</button>
          <span class="hl-dots">
            <button class="hl-dot hl-y" data-action="vb-hl" data-c="y" title="تمييز أصفر"></button>
            <button class="hl-dot hl-g" data-action="vb-hl" data-c="g" title="تمييز أخضر"></button>
            <button class="hl-dot hl-b" data-action="vb-hl" data-c="b" title="تمييز أزرق"></button>
            <button class="hl-dot hl-p" data-action="vb-hl" data-c="p" title="تمييز وردي"></button>
            <button class="hl-dot hl-none" data-action="vb-hl" data-c="" title="إزالة اللون">✕</button>
          </span>
        </div>
      </div>
      <div class="card"><h2 style="margin-top:0">${BOOK_NAMES[b]} — الإصحاح ${c}</h2>
        <div id="bible-audio-box" class="ba-box" aria-label="الاستماع الصوتي للإصحاح">
          <div class="ba-top">
            <div class="ba-title"><span>🎧 الاستماع بصوت بشري</span><span class="ba-pill">أونلاين فقط</span></div>
            ${next ? `<label class="ba-autonext"><input type="checkbox" id="ba-autonext"> <span>التالي تلقائياً</span></label>` : ''}
          </div>
          <div class="ba-controls">
            <button type="button" id="ba-play" class="ba-btn ba-btn-play">▶️ تشغيل القراءة الصوتية</button>
            <span id="ba-extra-ctrls" style="display:none;gap:6px;align-items:center;flex-wrap:wrap">
              <button type="button" id="ba-rw" class="ba-btn" title="ترجيع ١٠ ثواني">⏪ ١٠ث</button>
              <button type="button" id="ba-fw" class="ba-btn" title="تقديم ١٠ ثواني">١٠ث ⏩</button>
              <button type="button" id="ba-spd" class="ba-btn" title="سرعة القراءة">1x</button>
            </span>
            <button type="button" id="ba-fallback-tts" class="ba-btn" data-action="speak" data-target="#chap-body" style="display:none">🔊 قراءة آلية أوفلاين</button>
          </div>
          <div id="ba-prog-row" class="ba-progress-row" style="display:none">
            <input type="range" id="ba-range" class="ba-range" min="0" max="1000" value="0" aria-label="شريط تقدم الصوت">
            <span id="ba-time" class="ba-time">00:00 / 00:00</span>
          </div>
          <div class="ba-foot">
            <span id="ba-status" class="ba-status">اضغط تشغيل للاستماع للإصحاح بصوت واضح (القراءة النصية تعمل أوفلاين دائماً).</span>
          </div>
        </div>
        <div id="chap-body">${renderVerses({ b, c })}</div>
        <p class="muted" style="font-size:13px;margin-top:12px">انقر على أي آية لتحديد «📍 وقفت عند هذه الآية» أو لحفظها ⭐ أو تلوينها 🎨 أو نسخها 📋.</p>
      </div>
      <div class="row" style="gap:6px;flex-wrap:wrap">
        ${prev ? `<a class="btn ghost" href="${prev}">› الإصحاح السابق</a>` : ''}
        <button class="btn ${isRead ? 'gold' : 'ghost'}" data-action="toggle-chap-read" data-type="canon" data-b="${b}" data-c="${c}">${isRead ? '✅ تم قراءة الإصحاح' : '☑️ علّم الإصحاح كمقروء'}</button>
        <span class="spacer"></span>
        ${next ? `<a class="btn" href="${next}">الإصحاح التالي ‹</a>` : ''}
      </div>`,
    after: () => {
      initBibleAudioPlayer(b, c, next);
      $('#chsel').addEventListener('change', (e) => { location.hash = `#/bible/${b}/${e.target.value}`; });
      const latestPin = getReadingPinSafe();
      decoratePinnedVerse('#chap-body', latestPin, curHash);
      if (window.BibleProgress) {
        if (latestPin && latestPin.hash === curHash && latestPin.v && latestPin.v > 1) {
          window.BibleProgress.scrollToPinnedVerse('#chap-body', latestPin.v);
        }
        window.BibleProgress.attachAutoVerseTracker({
          containerSel: '#chap-body', type: 'canon', b, c, cNum: c, bookName: BOOK_NAMES[b], hash: curHash,
        });
      }
    },
  };
};

let activeVerseKey = null;
let activeDcVerse = null;

Actions.tashkeel = () => { settings.tashkeel = !settings.tashkeel; saveSettings(); route(); };
Actions.verse = (t) => {
  const key = t.dataset.key;
  activeVerseKey = key;
  const bar = $('#verse-bar');
  if (!bar) {
    let bms = store.get('bookmarks', []);
    if (bms.includes(key)) { bms = bms.filter(x => x !== key); t.classList.remove('bm'); toast('أُلغي حفظ الآية'); }
    else { bms.push(key); t.classList.add('bm'); toast('⭐ حُفظت الآية في المحفوظات'); }
    store.set('bookmarks', bms);
    return;
  }
  $$('.reader .v.sel-v').forEach(x => x.classList.remove('sel-v'));
  t.classList.add('sel-v');
  const [b, c, v] = key.split('.').map(Number);
  $('#vb-ref').textContent = `${BOOK_NAMES[b]} ${c}:${v}`;
  bar.style.display = '';
};

Actions['vb-pin'] = () => {
  if (!activeVerseKey || !window.BibleProgress) return;
  const [b, c, v] = activeVerseKey.split('.').map(Number);
  const hash = `#/bible/${b}/${c}`;
  const pin = { type: 'canon', b, c, cNum: c, v, title: `${BOOK_NAMES[b]} — الإصحاح ${c} (آية ${v})`, hash };
  window.BibleProgress.savePin(pin, true);
  decoratePinnedVerse('#chap-body', pin, hash);
  toast(`📍 تم حفظ مكانك: ${BOOK_NAMES[b]} ${c}:${v}`);
};

Actions['dc-verse'] = (t) => {
  activeDcVerse = {
    di: Number(t.dataset.di),
    ci: Number(t.dataset.ci),
    cNum: Number(t.dataset.cnum),
    v: Number(t.dataset.v),
    el: t,
  };
  $$('#dc-chap-body .v.sel-v').forEach(x => x.classList.remove('sel-v'));
  t.classList.add('sel-v');
  const dcList = (window.APP_EXTRAS && window.APP_EXTRAS.deuterocanon) || [];
  const bk = dcList[activeDcVerse.di];
  const bar = $('#dc-verse-bar');
  if (bar && bk) {
    $('#dc-vb-ref').textContent = `${bk.name} ${activeDcVerse.cNum}:${activeDcVerse.v}`;
    bar.style.display = '';
  }
};

Actions['dc-vb-pin'] = () => {
  if (!activeDcVerse || !window.BibleProgress) return;
  const dcList = (window.APP_EXTRAS && window.APP_EXTRAS.deuterocanon) || [];
  const bk = dcList[activeDcVerse.di];
  if (!bk) return;
  const hash = `#/bible/dc/${activeDcVerse.di}-${activeDcVerse.ci}`;
  const pin = {
    type: 'dc', b: activeDcVerse.di, c: activeDcVerse.ci, cNum: activeDcVerse.cNum, v: activeDcVerse.v,
    title: `${bk.name} — الإصحاح ${activeDcVerse.cNum} (آية ${activeDcVerse.v})`, hash,
  };
  window.BibleProgress.savePin(pin, true);
  decoratePinnedVerse('#dc-chap-body', pin, hash);
  toast(`📍 تم حفظ مكانك: ${bk.name} ${activeDcVerse.cNum}:${activeDcVerse.v}`);
};

Actions['dc-vb-copy'] = () => {
  if (!activeDcVerse) return;
  const dcList = (window.APP_EXTRAS && window.APP_EXTRAS.deuterocanon) || [];
  const bk = dcList[activeDcVerse.di];
  const ch = bk && bk.chapters[activeDcVerse.ci - 1];
  const txt = ch && ch.v[activeDcVerse.v - 1];
  if (txt && navigator.clipboard) {
    navigator.clipboard.writeText(`«${dispVerse(txt)}» (${bk.name} ${activeDcVerse.cNum}:${activeDcVerse.v})`);
    toast('📋 نُسخت الآية مع الشاهد');
  }
};

Actions['pin-chapter'] = (t) => {
  if (!window.BibleProgress) return;
  const type = t.dataset.type || 'canon';
  const b = Number(t.dataset.b);
  const c = Number(t.dataset.c);
  const cNum = Number(t.dataset.cnum) || c;
  const name = t.dataset.name || '';
  const containerSel = type === 'dc' ? '#dc-chap-body' : '#chap-body';
  const hash = type === 'dc' ? `#/bible/dc/${b}-${c}` : `#/bible/${b}/${c}`;
  // Find currently visible verse at top of viewport
  let visV = 1;
  const box = document.querySelector(containerSel);
  if (box) {
    const targetY = Math.min(180, window.innerHeight * 0.28);
    for (const el of box.querySelectorAll('.v[data-v]')) {
      if (el.getBoundingClientRect().bottom >= targetY - 20) {
        visV = Number(el.dataset.v) || 1;
        break;
      }
    }
  }
  const pin = { type, b, c, cNum, v: visV, title: `${name} — الإصحاح ${cNum} (آية ${visV})`, hash };
  window.BibleProgress.savePin(pin, true);
  decoratePinnedVerse(containerSel, pin, hash);
  toast(`📍 تم حفظ مكانك: ${name} ${cNum}:${visV}`);
};

Actions['toggle-chap-read'] = (t) => {
  if (!window.BibleProgress) return;
  const ok = window.BibleProgress.toggleChapterRead(t.dataset.type || 'canon', Number(t.dataset.b), Number(t.dataset.c));
  t.textContent = ok ? '✅ تم قراءة الإصحاح' : '☑️ علّم الإصحاح كمقروء';
  t.className = ok ? 'btn gold' : 'btn ghost';
  toast(ok ? '✅ تم تسجيل قراءة الإصحاح' : 'تم إلغاء علامة القراءة');
};

Actions['vb-bm'] = () => {
  if (!activeVerseKey) return;
  let bms = store.get('bookmarks', []);
  const el = $(`.reader .v[data-key="${activeVerseKey}"]`);
  if (bms.includes(activeVerseKey)) { bms = bms.filter(x => x !== activeVerseKey); if (el) el.classList.remove('bm'); toast('أُلغي الحفظ'); }
  else { bms.push(activeVerseKey); if (el) el.classList.add('bm'); toast('⭐ حُفظت الآية'); }
  store.set('bookmarks', bms);
};
Actions['vb-hl'] = (t) => {
  if (!activeVerseKey) return;
  const col = t.dataset.c;
  const hls = store.get('highlights', {});
  const el = $(`.reader .v[data-key="${activeVerseKey}"]`);
  if (el) ['hl-y', 'hl-g', 'hl-b', 'hl-p'].forEach(k => el.classList.remove(k));
  if (col) { hls[activeVerseKey] = col; if (el) el.classList.add('hl-' + col); toast('🎨 تم التمييز'); }
  else { delete hls[activeVerseKey]; toast('تمت إزالة التمييز'); }
  store.set('highlights', hls);
};
Actions['vb-copy'] = () => {
  if (!activeVerseKey) return;
  const [b, c, v] = activeVerseKey.split('.').map(Number);
  const txt = getChapter(b, c)?.[v - 1] || '';
  if (navigator.clipboard) { navigator.clipboard.writeText(`«${dispVerse(txt)}» (${BOOK_NAMES[b]} ${c}:${v})`); toast('📋 نُسخت الآية مع الشاهد'); }
};
Actions.copyverse = (t) => {
  const [b, c, v] = t.dataset.key.split('.').map(Number);
  const txt = getChapter(b, c)?.[v - 1] || '';
  if (navigator.clipboard) { navigator.clipboard.writeText(`«${dispVerse(txt)}» (${BOOK_NAMES[b]} ${c}:${v})`); toast('📋 تم النسخ'); }
};
Actions.unbm = (t) => { store.set('bookmarks', store.get('bookmarks', []).filter(x => x !== t.dataset.key)); route(); };

/* ---------------- سفر المزامير ---------------- */
Views.psalms = () => {
  if (!hasBible) return { title: 'سفر المزامير', html: needBible() };
  return {
    title: 'سفر المزامير (١٥٠ مزموراً)',
    html: `<p class="muted">اختر المزمور (بالترقيم المطبوع في الكتاب المقدس العربي).</p>
      <div class="chap-grid">${Array.from({ length: 150 }, (_, i) => `<a href="#/bible/18/${i + 1}">${i + 1}</a>`).join('')}</div>
      <h2>مزامير مشهورة لكل حال</h2><div class="grid g3">${[
        [23, 'الرب راعيّ فلا يعوزني شيء'], [51, 'مزمور التوبة (ارحمني يا الله)'], [91, 'الساكن في ستر العلي'],
        [121, 'أرفع عينيّ إلى الجبال'], [103, 'باركي يا نفسي الرب'], [27, 'الرب نوري وخلاصي'],
        [46, 'الله لنا ملجأ وقوة'], [139, 'يا رب قد اختبرتني'], [150, 'سبحوا الله في قدسه'],
        [34, 'أبارك الرب في كل حين'], [119, 'سراج لرجلي كلامك'], [136, 'احمدوا الرب لأنه صالح'],
      ].map(([n, t]) => `<a class="card" style="margin:0;text-decoration:none;color:inherit" href="#/bible/18/${n}"><b>مزمور ${n}</b><div class="muted">${t}</div></a>`).join('')}</div>`,
  };
};

/* ---------------- فهرس الموضوعات الكتابية ---------------- */
Views.topics = (tid) => {
  if (!hasBible) return { title: 'فهرس الموضوعات', html: needBible() };
  const cur = BIBLE_TOPICS.find(x => x.id === tid) || BIBLE_TOPICS[0];
  return {
    title: 'فهرس موضوعات الكتاب المقدس',
    html: `
      <div class="tabs">${BIBLE_TOPICS.map(t => `<a class="${t.id === cur.id ? 'on' : ''}" href="#/topics/${t.id}">${esc(t.name)}</a>`).join('')}</div>
      <h2>${esc(cur.name)}</h2>
      ${cur.refs.map(r => `<div class="card"><div class="row" style="margin-bottom:6px"><b>${esc(refLabel(r))}</b><span class="spacer"></span><a class="btn ghost sm" href="#/bible/${r.b}/${r.c}">اقرأ الإصحاح</a></div>${renderVerses(r)}</div>`).join('')}`,
  };
};

/* ---------------- القطمارس اليومي الكامل والمواسم ---------------- */
const KAT_PARTS = [
  ['pr', '📜 نبوات الصوم الكبير', false],
  ['vp', '🕯 عشية — المزمور', false],
  ['vg', '🕯 عشية — الإنجيل المقدس', false],
  ['mp', '☀ باكر — المزمور', false],
  ['mg', '☀ باكر — الإنجيل المقدس', false],
  ['p',  '✉ القداس — البولس (رسائل بولس الرسول)', true],
  ['c',  '✉ القداس — الكاثوليكون (الرسائل الجامعة)', true],
  ['x',  '📖 القداس — الإبركسيس (أعمال الرسل)', true],
  ['lp', '🎵 القداس — المزمور', true],
  ['lg', '✝ القداس — الإنجيل المقدس', true],
];

const KAT_WEEKDAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const KAT_ORD_AR = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع'];

function renderKatReadings(obj) {
  if (!obj) return `<div class="card muted">لا توجد قراءات مسجلة لهذا اليوم.</div>`;
  let out = '';
  KAT_PARTS.forEach(([k, label, openDef]) => {
    const refs = obj[k];
    if (!refs || !refs.length) return;
    const refsSummary = refs.map(r => refLabel(r)).join(' + ');
    const body = refs.map(r => `
      <div style="margin-bottom:10px">
        <div class="row" style="margin-bottom:4px">
          <b>${esc(refLabel(r))}</b>
          <span class="spacer"></span>
          <a class="btn ghost sm" href="#/bible/${r.b}/${r.c}">افتح الإصحاح</a>
        </div>
        ${renderVerses(r)}
      </div>`).join('<hr style="border:0;border-top:1px solid var(--line);margin:10px 0">');
    out += `<details class="section kat-sec" ${openDef ? 'open' : ''}>
      <summary>${label} <small class="muted">(${esc(refsSummary)})</small></summary>
      <div class="body">${body}</div>
    </details>`;
  });
  return out || `<div class="card muted">لا توجد قراءات متاحة لهذا التحديد.</div>`;
}

Views.katamaros = (mode, key) => {
  if (!hasBible) return { title: 'القطمارس والمواسم', html: needBible() };
  const K = window.KATAMEROS_FULL || null;
  if (!K) {
    return {
      title: 'القطمارس وقراءات المواسم الكنسية',
      html: `<p class="muted">قراءات الإنجيل والمزمور للأعياد السيدية الكبرى وآحاد الصوم الكبير وآحاد الخمسين المقدسة.</p>`
        + KATAMAROS_SEASONS.map(sec => `<h2>${esc(sec.group)}</h2>` + sec.items.map(it => `<details class="section">
            <summary>📖 ${esc(it.name)} <small class="muted">(${esc(refLabel(it.gospel))})</small></summary>
            <div class="body">
              ${it.psalm ? refBlock(it.psalm, 'المزمور: ' + refLabel(it.psalm)) : ''}
              ${refBlock(it.gospel, 'الإنجيل المقدس: ' + refLabel(it.gospel))}
            </div>
          </details>`).join('')).join(''),
    };
  }

  const now = new Date(), todayInfo = CopticCal.dayInfo(now);
  mode = mode || 'today';
  const tabs = [
    ['today', '📅 قراءات اليوم'],
    ['annual', '📆 السنوي (٣٦٦ يوم)'],
    ['sundays', '☀️ الآحاد (٥٢ أحد)'],
    ['lent', '🌿 الصوم الكبير'],
    ['pentecost', '✨ الخماسين المقدسة'],
    ['seasons', '⭐ الأعياد الكبرى'],
  ];

  const controlsBar = `
    <div class="row" style="gap:6px;flex-wrap:wrap">
      <button class="btn ghost sm" data-action="kat-toggle-all" data-open="0">📂 فتح كل القراءات</button>
      <button class="btn ghost sm" data-action="fs" data-d="-1">أ-</button>
      <button class="btn ghost sm" data-action="fs" data-d="1">أ+</button>
      <button class="btn ghost sm" data-action="print">🖨 طباعة</button>
    </div>`;

  let content = '';
  let afterFn = null;

  if (mode === 'today' || mode === 'annual') {
    let m = todayInfo.coptic.month, d = todayInfo.coptic.day;
    if (key && /^\d+-\d+$/.test(key)) {
      const parts = key.split('-').map(Number);
      m = Math.min(13, Math.max(1, parts[0]));
      d = Math.min(m === 13 ? 6 : 30, Math.max(1, parts[1]));
    }
    const maxD = m === 13 ? 6 : 30;
    const isToday = (m === todayInfo.coptic.month && d === todayInfo.coptic.day);
    const rec = K.annual[m + '-' + d];
    const stories = (typeof getSynaxStories === 'function') ? getSynaxStories(m, d) : [];
    const sundayIdx = Math.min(5, Math.ceil(d / 7));
    const hasSunday = isToday && now.getDay() === 0 && K.sundays[m + '-' + sundayIdx];

    content = `
      <div class="card row" style="flex-wrap:wrap;gap:8px;margin-bottom:12px">
        <div class="row" style="gap:6px;flex-wrap:wrap;flex:1">
          <select id="kat-m">${CopticCal.MONTHS.map((mn, i) => `<option value="${i + 1}" ${i + 1 === m ? 'selected' : ''}>${mn}</option>`).join('')}</select>
          <select id="kat-d">${Array.from({ length: maxD }, (_, i) => `<option value="${i + 1}" ${i + 1 === d ? 'selected' : ''}>${i + 1}</option>`).join('')}</select>
          <a class="btn gold sm" href="#/katamaros/today">اليوم (${todayInfo.coptic.day} ${CopticCal.MONTHS[todayInfo.coptic.month - 1]})</a>
          ${hasSunday ? `<a class="btn ghost sm" href="#/katamaros/sundays/${m}-${sundayIdx}">☀️ قراءات أحد اليوم</a>` : ''}
        </div>
        ${controlsBar}
      </div>
      <div class="card" style="margin-bottom:12px">
        <h3 style="margin:0 0 4px">📜 قراءات يوم ${d} ${CopticCal.MONTHS[m - 1]} ${isToday ? '<span class="badge b-lord">اليوم</span>' : ''}</h3>
        ${rec && rec.n ? `<div class="muted" style="font-size:13.5px">${esc(rec.n)}</div>` : ''}
        ${stories.length ? `<div style="margin-top:8px"><a class="btn ghost sm" href="#/synaxarium/${m}/${d}">🕊 سنكسار اليوم: ${esc(stories[0].t)}</a></div>` : ''}
      </div>
      ${renderKatReadings(rec)}`;

    afterFn = () => {
      const go = () => {
        const nm = +$('#kat-m').value;
        const nd = Math.min(nm === 13 ? 6 : 30, +$('#kat-d').value);
        location.hash = `#/katamaros/annual/${nm}-${nd}`;
      };
      $('#kat-m').addEventListener('change', go);
      $('#kat-d').addEventListener('change', go);
    };
  } else if (mode === 'sundays') {
    let m = todayInfo.coptic.month, s = Math.min(4, Math.ceil(todayInfo.coptic.day / 7));
    if (key && /^\d+-\d+$/.test(key)) {
      const parts = key.split('-').map(Number);
      m = Math.min(13, Math.max(1, parts[0]));
      s = Math.min(5, Math.max(1, parts[1]));
    }
    const availS = [1, 2, 3, 4, 5].filter(x => K.sundays[m + '-' + x]);
    if (availS.length && !availS.includes(s)) s = availS[0];
    const rec = K.sundays[m + '-' + s];

    content = `
      <div class="card row" style="flex-wrap:wrap;gap:8px;margin-bottom:12px">
        <div class="row" style="gap:6px;flex-wrap:wrap;flex:1">
          <select id="ks-m">${CopticCal.MONTHS.map((mn, i) => `<option value="${i + 1}" ${i + 1 === m ? 'selected' : ''}>${mn}</option>`).join('')}</select>
          <select id="ks-s">${(availS.length ? availS : [1, 2, 3, 4]).map(x => `<option value="${x}" ${x === s ? 'selected' : ''}>الأحد ${KAT_ORD_AR[x - 1] || x}</option>`).join('')}</select>
        </div>
        ${controlsBar}
      </div>
      <div class="card" style="margin-bottom:12px">
        <h3 style="margin:0">☀️ الأحد ${KAT_ORD_AR[s - 1] || s} من شهر ${CopticCal.MONTHS[m - 1]}</h3>
        ${rec && rec.n ? `<div class="muted" style="font-size:13.5px;margin-top:4px">${esc(rec.n)}</div>` : ''}
      </div>
      ${renderKatReadings(rec)}`;

    afterFn = () => {
      const go = () => { location.hash = `#/katamaros/sundays/${$('#ks-m').value}-${$('#ks-s').value}`; };
      $('#ks-m').addEventListener('change', () => { location.hash = `#/katamaros/sundays/${$('#ks-m').value}-1`; });
      $('#ks-s').addEventListener('change', go);
    };
  } else if (mode === 'lent' || mode === 'pentecost') {
    const map = mode === 'lent' ? K.lent : K.pentecost;
    const keys = Object.keys(map).sort((a, b) => {
      const [aw, ad] = a.split('-').map(Number), [bw, bd] = b.split('-').map(Number);
      return aw !== bw ? aw - bw : ad - bd;
    });
    const weeks = [...new Set(keys.map(k => Number(k.split('-')[0])))];
    let curKey = (key && map[key]) ? key : (keys[0] || '1-0');
    let [w, d] = curKey.split('-').map(Number);
    const daysInW = keys.filter(k => Number(k.split('-')[0]) === w).map(k => Number(k.split('-')[1]));
    const rec = map[curKey];

    const weekLabel = (wk) => {
      if (mode === 'lent') return wk === 0 ? 'أسبوع الاستعداد (الرفاع)' : `الأسبوع ${KAT_ORD_AR[wk - 1] || wk} من الصوم الكبير`;
      return wk === 0 ? 'عيد القيامة المجيد' : `الأسبوع ${KAT_ORD_AR[wk - 1] || wk} من الخماسين`;
    };

    content = `
      <div class="card row" style="flex-wrap:wrap;gap:8px;margin-bottom:12px">
        <div class="row" style="gap:6px;flex-wrap:wrap;flex:1">
          <select id="kp-w">${weeks.map(wk => `<option value="${wk}" ${wk === w ? 'selected' : ''}>${weekLabel(wk)}</option>`).join('')}</select>
          <select id="kp-d">${daysInW.map(dy => `<option value="${dy}" ${dy === d ? 'selected' : ''}>${KAT_WEEKDAYS_AR[dy] || ('يوم ' + dy)}</option>`).join('')}</select>
        </div>
        ${controlsBar}
      </div>
      <div class="card" style="margin-bottom:12px">
        <h3 style="margin:0">${mode === 'lent' ? '🌿' : '✨'} ${weekLabel(w)} — ${KAT_WEEKDAYS_AR[d] || ''}</h3>
        ${rec && rec.n ? `<div class="muted" style="font-size:13.5px;margin-top:4px">${esc(rec.n)}</div>` : ''}
      </div>
      ${renderKatReadings(rec)}`;

    afterFn = () => {
      $('#kp-w').addEventListener('change', () => {
        const nw = Number($('#kp-w').value);
        const firstD = keys.find(k => Number(k.split('-')[0]) === nw) || `${nw}-0`;
        location.hash = `#/katamaros/${mode}/${firstD}`;
      });
      $('#kp-d').addEventListener('change', () => {
        location.hash = `#/katamaros/${mode}/${$('#kp-w').value}-${$('#kp-d').value}`;
      });
    };
  } else {
    content = KATAMAROS_SEASONS.map(sec => `<h2>${esc(sec.group)}</h2>` + sec.items.map(it => `<details class="section">
        <summary>📖 ${esc(it.name)} <small class="muted">(${esc(refLabel(it.gospel))})</small></summary>
        <div class="body">
          ${it.psalm ? refBlock(it.psalm, 'المزمور: ' + refLabel(it.psalm)) : ''}
          ${refBlock(it.gospel, 'الإنجيل المقدس: ' + refLabel(it.gospel))}
          <div style="margin-top:8px"><a class="btn ghost sm" href="#/bible/${it.gospel.b}/${it.gospel.c}">افتح الإصحاح كاملاً</a></div>
        </div>
      </details>`).join('')).join('');
  }

  return {
    title: 'القطمارس القبطي الكامل',
    html: `<div class="tabs">${tabs.map(([k, n]) => `<a class="${mode === k ? 'on' : ''}" href="#/katamaros/${k}">${n}</a>`).join('')}</div>${content}`,
    after: afterFn,
  };
};

Actions['kat-toggle-all'] = (btn) => {
  const open = btn.dataset.open !== '1';
  btn.dataset.open = open ? '1' : '0';
  btn.textContent = open ? '📂 طيّ كل القراءات' : '📂 فتح كل القراءات';
  $$('.kat-sec').forEach(el => { el.open = open; });
};

/* ---------------- خطة قراءة الكتاب في سنة ---------------- */
Views.plan = () => {
  if (!hasBible) return { title: 'الكتاب في سنة', html: needBible() };
  const plan = buildYearPlan(BIBLE);
  const day = Math.min(dayOfYear(), 365);
  const done = store.get('plan', {});
  const today = plan[day - 1] || [];
  const doneCount = Object.keys(done).length;
  return {
    title: 'خطة قراءة الكتاب المقدس في سنة',
    html: `
      <div class="card"><h3 style="margin-top:0">قراءة اليوم (اليوم ${day} من ٣٦٥)</h3>
        <div class="row">${today.map(x => `<a class="btn ghost" href="#/bible/${x.b}/${x.c}">${BOOK_NAMES[x.b]} ${x.c}</a>`).join('')}
        <span class="spacer"></span><button class="btn gold" data-action="plandone" data-day="${day}">${done[day] ? '✅ تمت قراءة اليوم' : 'تسجيل إتمام القراءة'}</button></div>
        <div class="progress" style="margin-top:12px"><i style="width:${Math.round(doneCount / 3.65)}%"></i></div><div class="muted">أنجزت ${doneCount} يوماً من ٣٦٥</div></div>
      <p class="muted">الخطة تقرأ الكتاب المقدس كله بترتيبه في سنة كاملة (حوالي ٣ إلى ٤ إصحاحات يومياً).</p>
      <details class="section"><summary>عرض جدول الـ ٣٦٥ يوماً</summary><div class="body"><table class="list">${plan.map((p, i) => `<tr><td>${i + 1}</td><td>${p.map(x => `<a href="#/bible/${x.b}/${x.c}">${BOOK_NAMES[x.b]} ${x.c}</a>`).join('، ')}</td><td>${done[i + 1] ? '✅' : ''}</td></tr>`).join('')}</table></div></details>`,
  };
};
Actions.plandone = (t) => { const p = store.get('plan', {}); const d = t.dataset.day; if (p[d]) delete p[d]; else p[d] = 1; store.set('plan', p); route(); };

/* ---------------- البحث الشامل ---------------- */
Views.search = (q) => {
  q = q || '';
  const bible = hasBible ? bibleSearch(q, 200) : [];
  const nq = normAr(q);
  const prayers = q.length > 1 ? PRAYER_CATEGORIES.flatMap(c => c.items.filter(p => normAr(p.title + ' ' + p.text).includes(nq)).map(p => ({ c, p }))) : [];
  const saints = q.length > 1 ? SAINTS.filter(s => normAr(s.name + s.title + s.desc).includes(nq)) : [];
  const quotes = q.length > 1 ? PATRISTIC_QUOTES.filter(x => normAr(x.f + ' ' + x.q).includes(nq)) : [];


  const dcHits = [];
  if (q.length > 1 && window.APP_EXTRAS && Array.isArray(window.APP_EXTRAS.deuterocanon)) {
    window.APP_EXTRAS.deuterocanon.forEach((bk, di) => {
      bk.chapters.forEach((ch, ci) => {
        ch.v.forEach((vt, vi) => {
          if (dcHits.length < 60 && normAr(vt).includes(nq)) {
            dcHits.push({ di, ci: ci + 1, cNum: ch.c, vNum: vi + 1, bName: bk.name, t: vt });
          }
        });
      });
    });
  }


  const hymnHits = [];
  if (q.length > 1) {
    const allH = [
      ...((window.HYMNS_LIB && Array.isArray(window.HYMNS_LIB)) ? window.HYMNS_LIB : []),
      ...((window.APP_EXTRAS && Array.isArray(window.APP_EXTRAS.taraneem)) ? window.APP_EXTRAS.taraneem : []),
    ];
    for (const h of allH) {
      if (normAr((h.title || '') + ' ' + (h.coptic || '') + ' ' + (h.text || '')).includes(nq)) {
        hymnHits.push(h);
        if (hymnHits.length >= 40) break;
      }
    }
  }

  const syn = [];
  if (q.length > 1) {
    if (window.SYNAXARIUM_FULL) {
      for (const [k, arr] of Object.entries(window.SYNAXARIUM_FULL)) {
        for (const st of arr) {
          if (normAr(st.t + ' ' + st.b).includes(nq)) {
            syn.push([k, st.t]);
            if (syn.length >= 60) break;
          }
        }
        if (syn.length >= 60) break;
      }
    } else {
      Object.entries(SYNAXARIUM).filter(([, t]) => normAr(t).includes(nq)).forEach(x => syn.push(x));
    }
  }

  return {
    title: 'نتائج البحث: ' + q,
    html: `
      <div class="card"><b>«${esc(q)}»</b> — ${bible.length}${bible.length >= 200 ? '+' : ''} آية، ${prayers.length} صلاة، ${saints.length} قديس، ${quotes.length} قول أبوي، ${syn.length}${syn.length >= 60 ? '+' : ''} سيرة سنكسار${hymnHits.length ? `، ${hymnHits.length} لحن/ترنيمة` : ''}${dcHits.length ? `، ${dcHits.length} آية بالأسفار القانونية الثانية` : ''}</div>
      ${prayers.length ? `<h2>الصلوات والأدعية</h2><div class="card">${prayers.map(({ c, p }) => `<div class="search-hit"><a href="#/prayers/${c.id}/${p.id}"><b>${esc(p.title)}</b></a></div>`).join('')}</div>` : ''}
      ${saints.length ? `<h2>القديسون</h2><div class="card">${saints.map(s => `<div class="search-hit"><b>${esc(s.name)}</b> — ${esc(s.title)}<div class="muted">${esc(s.desc)}</div></div>`).join('')}</div>` : ''}
      ${quotes.length ? `<h2>بستان الرهبان</h2><div class="card">${quotes.map(x => `<div class="search-hit">«${esc(x.q)}» <small class="muted">— ${esc(x.f)}</small></div>`).join('')}</div>` : ''}
      ${syn.length ? `<h2>السنكسار الكامل</h2><div class="card">${syn.map(([k, t]) => { const [m, d] = k.split('-').map(Number); return `<div class="search-hit"><a href="#/synaxarium/${m}/${d}"><b>${d} ${CopticCal.MONTHS[m - 1]}</b></a>: ${esc(t)}</div>`; }).join('')}</div>` : ''}
      ${dcHits.length ? `<h2>الأسفار القانونية الثانية</h2><div class="card">${dcHits.map(r => `<div class="search-hit"><a href="#/bible/dc/${r.di}-${r.ci}"><b>${esc(r.bName)} ${r.cNum}:${r.vNum}</b></a><div class="prayer" style="font-size:var(--fs)">${highlight(r.t, q)}</div></div>`).join('')}</div>` : ''}
      ${hymnHits.length ? `<h2>الألحان والترانيم والمدائح</h2><div class="card">${hymnHits.map(h => `<div class="search-hit"><a href="#/hymns/${h.group || 'alhan'}"><b>${esc(h.title)}</b></a> <span class="badge b-other">${esc(h.cat || '')}</span></div>`).join('')}</div>` : ''}
      <h2>الكتاب المقدس</h2><div class="card">${bible.map(r => `<div class="search-hit"><a href="#/bible/${r.b}/${r.c}"><b>${BOOK_NAMES[r.b]} ${r.c}:${r.v}</b></a><div class="prayer" style="font-size:var(--fs)">${highlight(r.t, q)}</div></div>`).join('') || '<p class="muted">لا نتائج في الكتاب المقدس.</p>'}</div>`,
  };
};


/* ============================================================
   مشغّل الكتاب المقدس المسموع (أونلاين عبر Cloudflare Worker + Bible Brain API)
   ============================================================ */
const BIBLE_AUDIO_API = 'https://khawaled-ai.afraymnashaat842.workers.dev/bible-audio';
const BIBLE_USFM_CODES = [
  'GEN','EXO','LEV','NUM','DEU','JOS','JDG','RUT','1SA','2SA',
  '1KI','2KI','1CH','2CH','EZR','NEH','EST','JOB','PSA','PRO',
  'ECC','SNG','ISA','JER','LAM','EZK','DAN','HOS','JOL','AMO',
  'OBA','JON','MIC','NAM','HAB','ZEP','HAG','ZEC','MAL',
  'MAT','MRK','LUK','JHN','ACT','ROM','1CO','2CO','GAL','EPH',
  'PHP','COL','1TH','2TH','1TI','2TI','TIT','PHM','HEB','JAS',
  '1PE','2PE','1JN','2JN','3JN','JUD','REV',
];

const bibleAudioMemCache = Object.create(null);
let bibleAudioActive = null;
let bibleAudioAutoNextFlag = false;

function ensureBibleAudioStyles() {
  if (document.getElementById('bible-audio-styles')) return;
  const st = document.createElement('style');
  st.id = 'bible-audio-styles';
  st.textContent = `
    .ba-box {
      margin: 0 0 14px;
      padding: 12px 14px;
      border-radius: 14px;
      background: linear-gradient(135deg, rgba(88, 18, 38, 0.08), rgba(198, 151, 44, 0.12));
      border: 1.5px solid rgba(198, 151, 44, 0.55);
      direction: rtl;
    }
    [data-theme="dark"] .ba-box {
      background: linear-gradient(135deg, rgba(229, 193, 88, 0.10), rgba(122, 28, 55, 0.28));
      border-color: rgba(229, 193, 88, 0.45);
    }
    .ba-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }
    .ba-title {
      display: flex;
      align-items: center;
      gap: 7px;
      font-size: 13.5px;
      font-weight: 800;
    }
    .ba-pill {
      font-size: 11px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 999px;
      background: rgba(198, 151, 44, 0.22);
      color: inherit;
    }
    .ba-controls {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
      margin-top: 10px;
    }
    .ba-btn {
      border: 1px solid rgba(198, 151, 44, 0.5);
      background: rgba(255, 255, 255, 0.72);
      color: #2b0711;
      border-radius: 999px;
      padding: 6px 12px;
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 800;
      cursor: pointer;
      white-space: nowrap;
      transition: transform .12s ease, opacity .15s ease;
    }
    [data-theme="dark"] .ba-btn {
      background: rgba(255, 255, 255, 0.12);
      color: #fff6e0;
    }
    .ba-btn:active { transform: scale(.96); }
    .ba-btn:disabled { opacity: .6; cursor: wait; }
    .ba-btn-play {
      background: #4a0f1f !important;
      color: #ffe599 !important;
      border-color: #e5c158 !important;
      padding: 7px 15px;
    }
    .ba-progress-row {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 10px;
      direction: ltr;
    }
    .ba-range {
      flex: 1;
      accent-color: #c6972c;
      cursor: pointer;
      height: 6px;
    }
    .ba-time {
      font-size: 11.5px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      opacity: .82;
      min-width: 82px;
      text-align: center;
    }
    .ba-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      margin-top: 8px;
      font-size: 12px;
    }
    .ba-status {
      font-size: 12px;
      line-height: 1.5;
      opacity: .9;
    }
    .ba-autonext {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      user-select: none;
    }
  `;
  document.head.appendChild(st);
}

function fmtAudioTime(sec) {
  if (!isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

function stopActiveBibleAudio() {
  if (bibleAudioActive) {
    try { bibleAudioActive.pause(); } catch (e) {}
    try { bibleAudioActive.src = ''; } catch (e) {}
    bibleAudioActive = null;
  }
}

window.addEventListener('hashchange', stopActiveBibleAudio);

function initBibleAudioPlayer(bookIdx, chapNum, nextHash) {
  ensureBibleAudioStyles();
  stopActiveBibleAudio();

  const box = document.getElementById('bible-audio-box');
  if (!box) return;
  const usfm = BIBLE_USFM_CODES[bookIdx];
  if (!usfm) return;

  const SPEEDS = [1, 1.25, 1.5, 0.85];
  let savedSpeed = 1;
  let autoNext = false;
  try {
    const sp = parseFloat(localStorage.getItem('ba_speed') || '1');
    if (SPEEDS.includes(sp)) savedSpeed = sp;
    autoNext = localStorage.getItem('ba_autonext') === '1';
  } catch (e) {}

  const audio = new Audio();
  audio.preload = 'none';
  audio.setAttribute('playsinline', '');
  audio.playbackRate = savedSpeed;
  bibleAudioActive = audio;

  const playBtn = box.querySelector('#ba-play');
  const rwBtn = box.querySelector('#ba-rw');
  const fwBtn = box.querySelector('#ba-fw');
  const spdBtn = box.querySelector('#ba-spd');
  const rangeEl = box.querySelector('#ba-range');
  const timeEl = box.querySelector('#ba-time');
  const statusEl = box.querySelector('#ba-status');
  const progRow = box.querySelector('#ba-prog-row');
  const extraCtrls = box.querySelector('#ba-extra-ctrls');
  const autoChk = box.querySelector('#ba-autonext');
  const fallbackBtn = box.querySelector('#ba-fallback-tts');

  let loadedUrl = '';
  let loading = false;
  let seeking = false;

  if (spdBtn) spdBtn.textContent = savedSpeed + 'x';
  if (autoChk) autoChk.checked = autoNext;

  function setStatus(msg, showFallback) {
    if (statusEl) statusEl.textContent = msg;
    if (fallbackBtn) fallbackBtn.style.display = showFallback ? '' : 'none';
  }

  function syncPlayBtn() {
    if (!playBtn) return;
    if (loading) {
      playBtn.disabled = true;
      playBtn.textContent = '⏳ جاري تحميل الصوت...';
    } else if (!loadedUrl) {
      playBtn.disabled = false;
      playBtn.textContent = '▶️ تشغيل القراءة الصوتية';
    } else if (audio.paused) {
      playBtn.disabled = false;
      playBtn.textContent = '▶️ تشغيل';
    } else {
      playBtn.disabled = false;
      playBtn.textContent = '⏸ إيقاف مؤقت';
    }
  }

  function showLoadedControls() {
    if (progRow) progRow.style.display = 'flex';
    if (extraCtrls) extraCtrls.style.display = 'inline-flex';
  }

  function fetchWithTimeoutLocal(url, ms) {
    if (typeof AbortController === 'undefined') return fetch(url);
    const ctrl = new AbortController();
    const t = setTimeout(() => { try { ctrl.abort(); } catch (e) {} }, ms || 9000);
    return fetch(url, { cache: 'no-store', signal: ctrl.signal }).finally(() => clearTimeout(t));
  }

  async function loadAndPlay() {
    if (loading) return;
    if (loadedUrl) {
      if (audio.paused) {
        try {
          await audio.play();
          setStatus('🎧 جاري الاستماع...', false);
        } catch (e) {
          setStatus('اضغط ▶️ مرة أخرى لبدء التشغيل', false);
        }
      } else {
        audio.pause();
        setStatus('⏸ متوقف مؤقتاً', false);
      }
      syncPlayBtn();
      return;
    }

    if (navigator.onLine === false) {
      setStatus('🟡 الاستماع الصوتي يحتاج إنترنت — القراءة النصية شغالة أوفلاين ١٠٠٪', true);
      return;
    }

    const cacheKey = usfm + ':' + chapNum;
    loading = true;
    syncPlayBtn();
    setStatus('⏳ جاري جلب الصوت الواضح للإصحاح...', false);

    try {
      let data = bibleAudioMemCache[cacheKey];
      if (!data) {
        const apiUrl = `${BIBLE_AUDIO_API}?book=${encodeURIComponent(usfm)}&chapter=${encodeURIComponent(chapNum)}`;
        const resp = await fetchWithTimeoutLocal(apiUrl, 9000);
        data = await resp.json().catch(() => ({ ok: false }));
        if (resp.ok && data && data.ok && data.url) {
          bibleAudioMemCache[cacheKey] = data;
        }
      }

      if (bibleAudioActive !== audio) return;

      if (!data || !data.ok || !data.url) {
        loading = false;
        syncPlayBtn();
        if (data && data.code === 'NO_KEY') {
          setStatus('⚙️ خدمة الصوت تحتاج تفعيل مفتاح Bible Brain في الـ Worker أولاً — يمكنك استخدام القراءة الآلية مؤقتاً.', true);
        } else if (data && data.code === 'NOT_FOUND') {
          setStatus('⚠️ لم يُعثر على تسجيل صوتي لهذا الإصحاح حالياً — يمكنك استخدام القراءة الآلية.', true);
        } else {
          setStatus('⚠️ تعذر تحميل الصوت الآن — تأكد من الاتصال أو استخدم القراءة الآلية.', true);
        }
        return;
      }

      loadedUrl = data.url;
      audio.src = loadedUrl;
      audio.playbackRate = savedSpeed;
      showLoadedControls();
      loading = false;

      try {
        await audio.play();
        const label = data.bibleName ? `🎧 ${data.bibleName}` : '🎧 جاري الاستماع...';
        setStatus(label, false);
      } catch (playErr) {
        setStatus('✅ تم تجهيز الصوت — اضغط ▶️ لبدء التشغيل', false);
      }
      syncPlayBtn();
    } catch (err) {
      if (bibleAudioActive !== audio) return;
      loading = false;
      syncPlayBtn();
      setStatus('🟡 تعذر الاتصال بخدمة الصوت الآن — القراءة النصية متاحة أوفلاين.', true);
    }
  }

  audio.addEventListener('play', syncPlayBtn);
  audio.addEventListener('pause', syncPlayBtn);
  audio.addEventListener('loadedmetadata', () => {
    if (timeEl) timeEl.textContent = `${fmtAudioTime(audio.currentTime)} / ${fmtAudioTime(audio.duration)}`;
  });
  audio.addEventListener('timeupdate', () => {
    if (!seeking && rangeEl && isFinite(audio.duration) && audio.duration > 0) {
      rangeEl.value = String(Math.round((audio.currentTime / audio.duration) * 1000));
    }
    if (timeEl) timeEl.textContent = `${fmtAudioTime(audio.currentTime)} / ${fmtAudioTime(audio.duration)}`;
  });
  audio.addEventListener('error', () => {
    loadedUrl = '';
    loading = false;
    syncPlayBtn();
    setStatus('⚠️ حدث خطأ أثناء تشغيل الملف الصوتي — جرّب مرة أخرى أو استخدم القراءة الآلية.', true);
  });
  audio.addEventListener('ended', () => {
    syncPlayBtn();
    setStatus('✅ انتهى الاستماع للإصحاح', false);
    if (autoChk && autoChk.checked && nextHash) {
      bibleAudioAutoNextFlag = true;
      location.hash = nextHash;
    }
  });

  if (playBtn) playBtn.addEventListener('click', loadAndPlay);
  if (rwBtn) rwBtn.addEventListener('click', () => {
    if (!loadedUrl) return;
    audio.currentTime = Math.max(0, audio.currentTime - 10);
  });
  if (fwBtn) fwBtn.addEventListener('click', () => {
    if (!loadedUrl) return;
    audio.currentTime = Math.min(audio.duration || audio.currentTime + 10, audio.currentTime + 10);
  });
  if (spdBtn) spdBtn.addEventListener('click', () => {
    const nextIdx = (SPEEDS.indexOf(savedSpeed) + 1) % SPEEDS.length;
    savedSpeed = SPEEDS[nextIdx];
    audio.playbackRate = savedSpeed;
    spdBtn.textContent = savedSpeed + 'x';
    try { localStorage.setItem('ba_speed', String(savedSpeed)); } catch (e) {}
  });
  if (rangeEl) {
    rangeEl.addEventListener('input', () => {
      seeking = true;
      if (isFinite(audio.duration) && audio.duration > 0 && timeEl) {
        const preview = (Number(rangeEl.value) / 1000) * audio.duration;
        timeEl.textContent = `${fmtAudioTime(preview)} / ${fmtAudioTime(audio.duration)}`;
      }
    });
    rangeEl.addEventListener('change', () => {
      if (isFinite(audio.duration) && audio.duration > 0) {
        audio.currentTime = (Number(rangeEl.value) / 1000) * audio.duration;
      }
      seeking = false;
    });
  }
  if (autoChk) {
    autoChk.addEventListener('change', () => {
      try { localStorage.setItem('ba_autonext', autoChk.checked ? '1' : '0'); } catch (e) {}
    });
  }

  if (bibleAudioAutoNextFlag) {
    bibleAudioAutoNextFlag = false;
    setTimeout(loadAndPlay, 220);
  }
}
