/* ============================================================
   hymns-osama.js — موسوعة ألحان السنة الكاملة (١١ موسماً — ٢٣٣٨ صفحة)
   تقسيمة ملمومة (٢–٥ أقسام لكل موسم) + عارض كتاب صفحة بصفحة + عرض ملء الشاشة + موبايل
   ============================================================ */
(function () {
  window.OSAMA_SEASONS = window.OSAMA_SEASONS || {};
  const loadedScripts = {};

  const SEASON_GROUPS = {
  "01_annual": [
    {
      "icon": "🕯️",
      "title": "رفع بخور عشية وباكر",
      "p1": 1,
      "p2": 64
    },
    {
      "icon": "⛪",
      "title": "ألحان القداس الباسيلي",
      "p1": 65,
      "p2": 184
    },
    {
      "icon": "📖",
      "title": "القداس الغريغوري والمردات والمدايح",
      "p1": 185,
      "p2": 258
    }
  ],
  "02_nayrouz": [
    {
      "icon": "🌿",
      "title": "ألحان عيد النيروز",
      "p1": 1,
      "p2": 37
    },
    {
      "icon": "✝️",
      "title": "ألحان عيدَي الصليب",
      "p1": 38,
      "p2": 118
    },
    {
      "icon": "📅",
      "title": "ألحان ٢٩ من الشهر القبطي",
      "p1": 119,
      "p2": 191
    }
  ],
  "03_kiahk_nativity": [
    {
      "icon": "🌟",
      "title": "ألحان شهر كيهك",
      "p1": 1,
      "p2": 88
    },
    {
      "icon": "🎄",
      "title": "ألحان عيد الميلاد المجيد",
      "p1": 89,
      "p2": 174
    }
  ],
  "04_epiphany": [
    {
      "icon": "🌆",
      "title": "عشية عيد الغطاس",
      "p1": 1,
      "p2": 29
    },
    {
      "icon": "💧",
      "title": "لقان عيد الغطاس المجيد",
      "p1": 30,
      "p2": 102
    },
    {
      "icon": "🌅",
      "title": "باكر عيد الغطاس المجيد",
      "p1": 103,
      "p2": 149
    },
    {
      "icon": "⛪",
      "title": "قداس عيد الغطاس المجيد",
      "p1": 150,
      "p2": 208
    }
  ],
  "05_great_lent": [
    {
      "icon": "🕯️",
      "title": "أيام الصوم الكبير وصوم نينوى",
      "p1": 1,
      "p2": 61
    },
    {
      "icon": "⛪",
      "title": "سبوت وآحاد الصوم الكبير",
      "p1": 62,
      "p2": 134
    }
  ],
  "06_palm_sunday": [
    {
      "icon": "🕊️",
      "title": "ألحان سبت لعازر",
      "p1": 1,
      "p2": 33
    },
    {
      "icon": "🌴",
      "title": "عشية وباكر أحد الشعانين",
      "p1": 34,
      "p2": 107
    },
    {
      "icon": "⛪",
      "title": "قداس أحد الشعانين والمدايح",
      "p1": 108,
      "p2": 164
    }
  ],
  "07_pascha": [
    {
      "icon": "✝️",
      "title": "ألحان أيام البصخة المقدسة",
      "p1": 1,
      "p2": 29
    },
    {
      "icon": "🍞",
      "title": "ترتيب وألحان خميس العهد",
      "p1": 30,
      "p2": 59
    },
    {
      "icon": "🕯️",
      "title": "ترتيب وألحان الجمعة العظيمة",
      "p1": 60,
      "p2": 93
    }
  ],
  "08_pascha_psalms": [
    {
      "icon": "📖",
      "title": "مزامير الاثنين (ليلة ويوم)",
      "p1": 1,
      "p2": 41
    },
    {
      "icon": "📖",
      "title": "مزامير الثلاثاء (ليلة ويوم)",
      "p1": 42,
      "p2": 71
    },
    {
      "icon": "📖",
      "title": "مزامير الأربعاء (ليلة ويوم)",
      "p1": 72,
      "p2": 97
    },
    {
      "icon": "📖",
      "title": "مزامير الخميس الكبير (ليلة ويوم)",
      "p1": 98,
      "p2": 131
    },
    {
      "icon": "📖",
      "title": "مزامير الجمعة العظيمة (ليلة ويوم)",
      "p1": 132,
      "p2": 169
    }
  ],
  "09_bright_sat": [
    {
      "icon": "🎶",
      "title": "التسابيح والمزمور ١٥١",
      "p1": 1,
      "p2": 88
    },
    {
      "icon": "🌅",
      "title": "باكر سبت الفرح",
      "p1": 89,
      "p2": 161
    },
    {
      "icon": "📜",
      "title": "الأبوغالمسيس وصلوات الساعات",
      "p1": 162,
      "p2": 241
    },
    {
      "icon": "⛪",
      "title": "قداس سبت الفرح",
      "p1": 242,
      "p2": 283
    }
  ],
  "10_pentecost": [
    {
      "icon": "✨",
      "title": "ألحان عيد القيامة المجيد",
      "p1": 1,
      "p2": 148
    },
    {
      "icon": "🕊️",
      "title": "ألحان أحد توما",
      "p1": 149,
      "p2": 170
    },
    {
      "icon": "☁️",
      "title": "ألحان عيد الصعود المجيد",
      "p1": 171,
      "p2": 236
    },
    {
      "icon": "🔥",
      "title": "ألحان عيد العنصرة",
      "p1": 237,
      "p2": 311
    }
  ],
  "11_tasbeha1": [
    {
      "icon": "🎶",
      "title": "التسبحة المقدسة",
      "p1": 1,
      "p2": 113
    },
    {
      "icon": "🕯️",
      "title": "ألحان صوم الآباء الرسل",
      "p1": 114,
      "p2": 248
    },
    {
      "icon": "💧",
      "title": "ألحان ولقان عيد الآباء الرسل",
      "p1": 249,
      "p2": 353
    }
  ]
};

  function getIndex() {
    return window.OSAMA_HYMNS_INDEX || [];
  }

  function loadSeasonScript(meta) {
    if (!meta) return Promise.reject(new Error('No season'));
    if (window.OSAMA_SEASONS[meta.id]) return Promise.resolve(window.OSAMA_SEASONS[meta.id]);
    if (loadedScripts[meta.id]) return loadedScripts[meta.id];

    loadedScripts[meta.id] = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = './' + meta.file;
      s.async = true;
      s.onload = () => {
        if (window.OSAMA_SEASONS[meta.id]) resolve(window.OSAMA_SEASONS[meta.id]);
        else reject(new Error('Season data missing'));
      };
      s.onerror = () => {
        delete loadedScripts[meta.id];
        reject(new Error('Failed loading ' + meta.file));
      };
      document.head.appendChild(s);
    });
    return loadedScripts[meta.id];
  }

  function getPageSrc(sid, pageNum) {
    const pad = String(pageNum).padStart(4, '0');
    return `./assets/hymns/${encodeURIComponent(sid)}/p${pad}.webp`;
  }

  function preloadPage(sid, p, minP, maxP) {
    if (p < minP || p > maxP) return;
    const im = new Image();
    im.src = getPageSrc(sid, p);
  }

  function findHymnAtPage(hymns, pageNum) {
    for (let i = 0; i < hymns.length; i++) {
      const h = hymns[i];
      if (pageNum >= Number(h.p1) && pageNum <= Number(h.p2)) return h;
    }
    return null;
  }

  /* ============================================================
     عارض صفحات الكتاب بملء الشاشة (Full-Page Projector للداتا شو والموبايل)
     ============================================================ */
  function openBookProjector(opts) {
    const old = document.getElementById('hz-book-projector');
    if (old) old.remove();

    const minP = Math.max(1, Number(opts.p1) || 1);
    const maxP = Math.max(minP, Number(opts.p2) || minP);
    let curPage = Math.min(maxP, Math.max(minP, Number(opts.startPage) || minP));
    let zoomLevel = 0; // 0 = احتواء الصفحة كاملة, 1 = 145%, 2 = 195%

    const overlay = document.createElement('div');
    overlay.id = 'hz-book-projector';
    overlay.className = 'hz-proj-overlay' + (opts.night ? ' hz-night' : '');
    overlay.setAttribute('dir', 'rtl');
    overlay.innerHTML = `
      <div class="hz-proj-bar">
        <div class="hz-proj-title" id="hzp-title">${esc(opts.title || '')}</div>
        <div class="hz-proj-controls">
          <button type="button" class="hz-pbtn" id="hzp-prev">◀ السابقة</button>
          <span class="hz-proj-counter" id="hzp-count"></span>
          <button type="button" class="hz-pbtn" id="hzp-next">التالية ▶</button>
          <button type="button" class="hz-pbtn" id="hzp-zoom">🔍 تكبير</button>
          <button type="button" class="hz-pbtn ${opts.night ? 'is-on' : ''}" id="hzp-night">🌙 ليلي</button>
          <button type="button" class="hz-pbtn" id="hzp-full">⛶ ملء الشاشة</button>
          <button type="button" class="hz-pbtn hz-pbtn-close" id="hzp-close">✕ خروج</button>
        </div>
      </div>
      <div class="hz-proj-stage" id="hzp-stage">
        <img class="hz-proj-img" id="hzp-img" alt="صفحة الكتاب">
      </div>`;

    document.body.appendChild(overlay);
    const prevBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const titleEl = overlay.querySelector('#hzp-title');
    const imgEl = overlay.querySelector('#hzp-img');
    const countEl = overlay.querySelector('#hzp-count');
    const prevBtn = overlay.querySelector('#hzp-prev');
    const nextBtn = overlay.querySelector('#hzp-next');
    const zoomBtn = overlay.querySelector('#hzp-zoom');
    const nightBtn = overlay.querySelector('#hzp-night');
    const fullBtn = overlay.querySelector('#hzp-full');
    const closeBtn = overlay.querySelector('#hzp-close');
    const stageEl = overlay.querySelector('#hzp-stage');

    function renderPage() {
      imgEl.src = getPageSrc(opts.sid, curPage);
      imgEl.alt = `صفحة ${curPage}`;
      const relIdx = curPage - minP + 1;
      const total = maxP - minP + 1;
      countEl.textContent = `${relIdx} / ${total} (ص ${curPage})`;

      const activeHymn = opts.hymns ? findHymnAtPage(opts.hymns, curPage) : null;
      titleEl.textContent = activeHymn ? `${opts.title} — ${activeHymn.t}` : (opts.title || '');

      prevBtn.disabled = curPage <= minP;
      nextBtn.disabled = curPage >= maxP;
      stageEl.scrollTop = 0;
      stageEl.scrollLeft = 0;

      preloadPage(opts.sid, curPage + 1, minP, maxP);
      preloadPage(opts.sid, curPage - 1, minP, maxP);
      if (typeof opts.onPageChange === 'function') opts.onPageChange(curPage);
    }

    function applyZoom() {
      stageEl.classList.remove('is-zoom-1', 'is-zoom-2');
      if (zoomLevel === 1) {
        stageEl.classList.add('is-zoom-1');
        zoomBtn.textContent = '🔍 145%';
      } else if (zoomLevel === 2) {
        stageEl.classList.add('is-zoom-2');
        zoomBtn.textContent = '📐 احتواء';
      } else {
        zoomBtn.textContent = '🔍 تكبير';
      }
    }

    function goNext() { if (curPage < maxP) { curPage++; renderPage(); } }
    function goPrev() { if (curPage > minP) { curPage--; renderPage(); } }

    function closeProjector() {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevBodyOverflow;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      overlay.remove();
    }

    function onKey(e) {
      if (e.key === 'Escape') closeProjector();
      else if (e.key === 'ArrowLeft') goNext();
      else if (e.key === 'ArrowRight') goPrev();
    }

    // سحب بالصباع على الموبايل لتقليب الصفحات
    let tx = 0, ty = 0;
    stageEl.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        tx = e.touches[0].clientX;
        ty = e.touches[0].clientY;
      }
    }, { passive: true });
    stageEl.addEventListener('touchend', (e) => {
      if (zoomLevel !== 0 || e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - tx;
      const dy = e.changedTouches[0].clientY - ty;
      if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.8) {
        if (dx > 0) goNext();
        else goPrev();
      }
    }, { passive: true });

    prevBtn.onclick = goPrev;
    nextBtn.onclick = goNext;
    zoomBtn.onclick = () => { zoomLevel = (zoomLevel + 1) % 3; applyZoom(); };
    nightBtn.onclick = () => {
      const on = overlay.classList.toggle('hz-night');
      nightBtn.classList.toggle('is-on', on);
    };
    fullBtn.onclick = () => {
      if (!document.fullscreenElement) overlay.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
    };
    closeBtn.onclick = closeProjector;
    document.addEventListener('keydown', onKey);

    renderPage();
  }

  /* ============================================================
     عرض الموسم بالأقسام الملمومة + عارض الكتاب صفحة بصفحة
     ============================================================ */
  function renderSeasonReader(container, season, focusIdx) {
    const hymns = season.hymns || [];
    const groups = SEASON_GROUPS[season.id] || [{ icon: season.icon || '📖', title: season.title, p1: 1, p2: season.pages || 1 }];

    // لو جاي من نتيجة بحث (focusIdx) نحدد القسم والصفحة تلقائياً
    let activeGroupIdx = 0;
    let initialPage = groups[0].p1;
    if (typeof focusIdx === 'number' && focusIdx >= 0 && focusIdx < hymns.length) {
      const targetP = Math.max(1, Number(hymns[focusIdx].p1) || 1);
      const foundG = groups.findIndex(g => targetP >= g.p1 && targetP <= g.p2);
      if (foundG >= 0) activeGroupIdx = foundG;
      initialPage = targetP;
    }

    let curPage = initialPage;
    let zoomPct = 100;
    let nightMode = false;

    container.innerHTML = `
      <div class="hz-groups-grid" id="hz-groups-grid">
        ${groups.map((g, gi) => {
          const countP = g.p2 - g.p1 + 1;
          return `
            <button type="button" class="hz-group-card ${gi === activeGroupIdx ? 'on' : ''}" data-gidx="${gi}">
              <span class="hz-gc-ic">${esc(g.icon)}</span>
              <span class="hz-gc-info">
                <b>${esc(g.title)}</b>
                <small>${countP} صفحة (ص ${g.p1}–${g.p2})</small>
              </span>
            </button>`;
        }).join('')}
      </div>

      <div class="hz-reader-shell" id="hz-reader-shell">
        <div class="hz-reader-head">
          <div class="hz-reader-meta">
            <h3 id="hz-r-gtitle" style="margin:0"></h3>
            <div class="hz-r-hymn-now" id="hz-r-hymn-now"></div>
          </div>
          <select id="hz-r-jump" class="hz-r-jump">
            <option value="">📑 انتقال سريع للحن داخل القسم...</option>
          </select>
        </div>

        <div class="hz-viewer-bar">
          <div class="row" style="gap:5px;flex-wrap:wrap">
            <button type="button" class="btn gold sm" id="hz-r-present">📺 عرض بملء الشاشة</button>
            <button type="button" class="btn ghost sm" id="hz-r-zin" title="تكبير">🔍+</button>
            <button type="button" class="btn ghost sm" id="hz-r-zout" title="تصغير">🔍-</button>
            <button type="button" class="btn ghost sm" id="hz-r-zreset" title="الحجم الطبيعي">↺ 100%</button>
            <button type="button" class="btn ghost sm" id="hz-r-night" title="وضع ليلي">🌙 ليلي</button>
          </div>
          <div class="hz-r-pager">
            <button type="button" class="btn ghost sm" id="hz-r-prev1">◀ السابقة</button>
            <span class="hz-r-counter" id="hz-r-cnt1"></span>
            <button type="button" class="btn ghost sm" id="hz-r-next1">التالية ▶</button>
          </div>
        </div>

        <div class="hz-book-stage" id="hz-r-stage">
          <div class="hz-book-inner" id="hz-r-inner">
            <figure class="hz-page-card">
              <img id="hz-r-img" alt="صفحة الكتاب" decoding="async">
            </figure>
          </div>
        </div>

        <div class="hz-bottom-pager">
          <button type="button" class="btn ghost" id="hz-r-prev2">◀ الصفحة السابقة</button>
          <span class="hz-r-counter" id="hz-r-cnt2"></span>
          <button type="button" class="btn gold" id="hz-r-next2">الصفحة التالية ▶</button>
        </div>
      </div>`;

    const gridEl = container.querySelector('#hz-groups-grid');
    const gTitleEl = container.querySelector('#hz-r-gtitle');
    const hymnNowEl = container.querySelector('#hz-r-hymn-now');
    const jumpSel = container.querySelector('#hz-r-jump');
    const stageEl = container.querySelector('#hz-r-stage');
    const innerEl = container.querySelector('#hz-r-inner');
    const imgEl = container.querySelector('#hz-r-img');
    const cnt1 = container.querySelector('#hz-r-cnt1');
    const cnt2 = container.querySelector('#hz-r-cnt2');
    const prev1 = container.querySelector('#hz-r-prev1');
    const next1 = container.querySelector('#hz-r-next1');
    const prev2 = container.querySelector('#hz-r-prev2');
    const next2 = container.querySelector('#hz-r-next2');
    const zIn = container.querySelector('#hz-r-zin');
    const zOut = container.querySelector('#hz-r-zout');
    const zReset = container.querySelector('#hz-r-zreset');
    const nightBtn = container.querySelector('#hz-r-night');
    const presentBtn = container.querySelector('#hz-r-present');

    function populateJumpMenu(g) {
      const subHymns = hymns.filter(h => {
        const p1 = Number(h.p1) || 0;
        return p1 >= g.p1 && p1 <= g.p2;
      });
      jumpSel.innerHTML = `<option value="">📑 انتقال سريع للحن داخل القسم (${subHymns.length})...</option>` +
        subHymns.map(h => `<option value="${h.p1}">ص ${h.p1} — ${esc(h.t.slice(0, 62))}</option>`).join('');
    }

    function updatePage(scrollTop) {
      const g = groups[activeGroupIdx];
      curPage = Math.min(g.p2, Math.max(g.p1, curPage));

      gTitleEl.textContent = `${g.icon} ${g.title}`;
      const activeHymn = findHymnAtPage(hymns, curPage);
      hymnNowEl.textContent = activeHymn ? `📖 ${activeHymn.t}` : `صفحة ${curPage} من الكتاب`;

      imgEl.src = getPageSrc(season.id, curPage);
      imgEl.alt = `${g.title} — صفحة ${curPage}`;

      const rel = curPage - g.p1 + 1;
      const tot = g.p2 - g.p1 + 1;
      const label = `${rel} / ${tot} (ص ${curPage})`;
      cnt1.textContent = label;
      cnt2.textContent = label;

      const atStart = curPage <= g.p1;
      const atEnd = curPage >= g.p2;
      prev1.disabled = prev2.disabled = atStart;
      next1.disabled = next2.disabled = atEnd;

      preloadPage(season.id, curPage + 1, g.p1, g.p2);
      preloadPage(season.id, curPage - 1, g.p1, g.p2);

      if (scrollTop) {
        const shell = container.querySelector('#hz-reader-shell');
        if (shell) shell.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }

    function selectGroup(gi, startAtPage) {
      activeGroupIdx = gi;
      const g = groups[gi];
      curPage = (typeof startAtPage === 'number' && startAtPage >= g.p1 && startAtPage <= g.p2) ? startAtPage : g.p1;
      gridEl.querySelectorAll('.hz-group-card').forEach((btn, idx) => {
        btn.classList.toggle('on', idx === gi);
      });
      populateJumpMenu(g);
      updatePage(false);
    }

    gridEl.querySelectorAll('.hz-group-card').forEach(btn => {
      btn.addEventListener('click', () => {
        selectGroup(Number(btn.dataset.gidx));
      });
    });

    jumpSel.onchange = () => {
      if (!jumpSel.value) return;
      curPage = Number(jumpSel.value);
      updatePage(false);
      jumpSel.value = '';
    };

    const goPrev = () => { curPage--; updatePage(true); };
    const goNext = () => { curPage++; updatePage(true); };
    prev1.onclick = goPrev;
    prev2.onclick = goPrev;
    next1.onclick = goNext;
    next2.onclick = goNext;

    function applyZoom() {
      innerEl.style.width = zoomPct + '%';
      zReset.textContent = `↺ ${zoomPct}%`;
    }
    zIn.onclick = () => { zoomPct = Math.min(220, zoomPct + 25); applyZoom(); };
    zOut.onclick = () => { zoomPct = Math.max(75, zoomPct - 25); applyZoom(); };
    zReset.onclick = () => { zoomPct = 100; applyZoom(); };

    nightBtn.onclick = () => {
      nightMode = !nightMode;
      stageEl.classList.toggle('hz-night', nightMode);
      nightBtn.classList.toggle('gold', nightMode);
      nightBtn.classList.toggle('ghost', !nightMode);
    };

    presentBtn.onclick = () => {
      const g = groups[activeGroupIdx];
      openBookProjector({
        sid: season.id,
        p1: g.p1,
        p2: g.p2,
        startPage: curPage,
        title: g.title,
        hymns: hymns,
        night: nightMode,
        onPageChange: (p) => {
          curPage = p;
          updatePage(false);
        },
      });
    };

    // سحب بالصباع على الموبايل لتقليب صفحات الكتاب
    let sx = 0, sy = 0;
    stageEl.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        sx = e.touches[0].clientX;
        sy = e.touches[0].clientY;
      }
    }, { passive: true });
    stageEl.addEventListener('touchend', (e) => {
      if (zoomPct !== 100 || e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.8) {
        const g = groups[activeGroupIdx];
        if (dx > 0 && curPage < g.p2) { curPage++; updatePage(false); }
        else if (dx < 0 && curPage > g.p1) { curPage--; updatePage(false); }
      }
    }, { passive: true });

    selectGroup(activeGroupIdx, initialPage);
    if (focusIdx >= 0) {
      setTimeout(() => {
        const shell = container.querySelector('#hz-reader-shell');
        if (shell) shell.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    }
  }

  function renderGlobalTitleHits(q) {
    const norm = typeof normAr === 'function' ? normAr : (s => String(s || '').toLowerCase());
    const nq = norm(q);
    if (!nq) return '';
    const hits = [];
    for (const meta of getIndex()) {
      (meta.titles || []).forEach((t, idx) => {
        if (norm(t).includes(nq) || norm(meta.title).includes(nq)) {
          hits.push({ meta, title: t, idx });
        }
      });
    }
    if (!hits.length) {
      return '<div class="card muted" style="text-align:center">لم يُعثر على لحن مطابق — جرّب كلمة أخرى.</div>';
    }
    const capped = hits.slice(0, 50);
    return `
      <div class="muted" style="font-size:13.5px;margin-bottom:8px">نتائج البحث في كل المواسم (${hits.length}${hits.length > 50 ? ' — أول ٥٠ نتيجة' : ''}):</div>
      ${capped.map(h => `
        <a class="hz-global-hit" href="#/hazzat/${esc(h.meta.id)}/${h.idx}">
          <span><b>${esc(h.title)}</b></span>
          <span class="hz-pg-tag">${esc(h.meta.icon)} ${esc(h.meta.short)}</span>
        </a>`).join('')}`;
  }

  Views.hazzat = (tab, itemIdxStr) => {
    const idxList = getIndex();
    if (!idxList.length) {
      return { title: 'موسوعة ألحان السنة الكاملة', html: '<div class="card">جاري تحميل فهرس الموسوعة...</div>' };
    }

    const alias = {
      annual: '01_annual', rituals: '01_annual', books: '01_annual', vespers: '01_annual', catechumens: '01_annual',
      nayrouz: '02_nayrouz', kiahk_nativity: '03_kiahk_nativity', epiphany: '04_epiphany',
      great_lent: '05_great_lent', palm_sunday: '06_palm_sunday', pascha: '07_pascha',
      pascha_psalms: '08_pascha_psalms', bright_sat: '09_bright_sat', pentecost: '10_pentecost',
      tasbeha: '11_tasbeha1',
    };
    const mapped = alias[tab] || tab;
    const activeMeta = idxList.find(s => s.id === mapped) || idxList[0];
    const focusIdx = itemIdxStr !== undefined && itemIdxStr !== '' ? Number(itemIdxStr) : -1;

    const pillsHtml = `
      <div class="season-pills">
        ${idxList.map(s => {
          const gCount = (SEASON_GROUPS[s.id] || []).length;
          return `
            <a class="season-pill ${s.id === activeMeta.id ? 'on' : ''}" href="#/hazzat/${esc(s.id)}">
              <span>${esc(s.icon)} ${esc(s.short)}</span>
              ${gCount ? `<small>(${gCount})</small>` : ''}
            </a>`;
        }).join('')}
      </div>`;

    return {
      title: `ألحان السنة — ${activeMeta.short}`,
      html: `
        <div class="hazzat-banner">
          <h2>🎶 موسوعة ألحان السنة الكاملة (${idxList.length} موسماً — ٢٣٣٨ صفحة)</h2>
          <p>كتب الألحان بالهزّات للدياكون أسامة لطفي مقسّمة بشكل منظّم ومريح للقراءة والعرض على الموبايل والشاشة الكبيرة.</p>
          <input type="search" id="hz-global-search" placeholder="🔍 ابحث باسم أي لحن في الـ ١١ موسماً (مثال: آجيوس، طاي شوري، إبؤرو، غولغوثا، كيهك، اللقان)..." style="width:100%;box-sizing:border-box;padding:9px 12px;border-radius:10px;border:1.5px solid #e5c158;background:#fff;color:#111;font-family:inherit;font-size:14.5px">
        </div>
        ${pillsHtml}
        <div id="hz-global-out" style="display:none"></div>
        <div id="hz-season-box">
          <div class="card" style="text-align:center;padding:24px">⏳ جاري فتح «${esc(activeMeta.title)}»...</div>
        </div>`,
      after: () => {
        const box = document.getElementById('hz-season-box');
        const gInp = document.getElementById('hz-global-search');
        const gOut = document.getElementById('hz-global-out');

        if (gInp && gOut && box) {
          gInp.addEventListener('input', () => {
            const q = gInp.value.trim();
            if (!q) {
              gOut.style.display = 'none';
              gOut.innerHTML = '';
              box.style.display = '';
            } else {
              box.style.display = 'none';
              gOut.style.display = '';
              gOut.innerHTML = renderGlobalTitleHits(q);
            }
          });
        }

        loadSeasonScript(activeMeta)
          .then(season => {
            const curBox = document.getElementById('hz-season-box');
            if (curBox) renderSeasonReader(curBox, season, focusIdx);
          })
          .catch(() => {
            const curBox = document.getElementById('hz-season-box');
            if (curBox) curBox.innerHTML = '<div class="card">⚠️ تعذّر تحميل بيانات هذا الموسم.</div>';
          });
      },
    };
  };

  function wireHazzatShortcuts() {
    const hash = location.hash || '#/home';

    if (!document.querySelector('a.hz-nav-link[href="#/hazzat"]')) {
      const sidebar = document.querySelector('aside, .sidebar, nav');
      if (sidebar) {
        const navContainer = sidebar.querySelector('nav') || sidebar;
        const hymnsLink = navContainer.querySelector('a[href="#/hymns"]') || navContainer.querySelector('a[href="#/liturgy"]');
        if (hymnsLink) {
          const a = document.createElement('a');
          a.href = '#/hazzat';
          const baseCls = (hymnsLink.className || '').replace(/\b(on|active)\b/g, '').trim();
          a.className = (baseCls ? baseCls + ' ' : '') + 'pro-nav-link hz-nav-link';
          a.innerHTML = '<span class="ic">🎶</span><span>موسوعة ألحان السنة الكاملة</span>';
          hymnsLink.insertAdjacentElement('afterend', a);
        }
      }
    }

    if (hash === '' || hash === '#' || hash === '#/' || hash.startsWith('#/home')) {
      const g4 = document.querySelector('.grid.g4');
      if (g4 && !g4.querySelector('a[href="#/hazzat"]')) {
        const a = document.createElement('a');
        a.className = 'tile';
        a.href = '#/hazzat';
        a.innerHTML = '<span class="ic">🎶</span><b>موسوعة ألحان السنة</b><small>١١ موسماً كاملاً بالهزّات</small>';
        const hymnsTile = g4.querySelector('a[href="#/hymns"]');
        if (hymnsTile) hymnsTile.insertAdjacentElement('afterend', a);
        else g4.appendChild(a);
      }
    }

    if (hash.startsWith('#/hymns') || hash.startsWith('#/liturgy')) {
      const viewEl = document.getElementById('view') || document.querySelector('main');
      if (viewEl && !viewEl.querySelector('#hz-quick-banner')) {
        const div = document.createElement('div');
        div.id = 'hz-quick-banner';
        div.className = 'hazzat-banner';
        div.innerHTML = `
          <h3>🎶 موسوعة ألحان السنة القبطية الكاملة (١١ موسماً — ٢٣٣٨ صفحة)</h3>
          <p>كل ألحان ومردات وطقوس السنة بالهزّات مقسّمة بشكل منظّم داخل التطبيق:</p>
          <div class="row" style="gap:6px;flex-wrap:wrap">
            <a class="btn gold sm" href="#/hazzat/01_annual">⛪ السنوي</a>
            <a class="btn ghost sm" href="#/hazzat/02_nayrouz" style="color:#fff6e0;border-color:#e5c158">🌿 النيروز</a>
            <a class="btn ghost sm" href="#/hazzat/03_kiahk_nativity" style="color:#fff6e0;border-color:#e5c158">🌟 كيهك والميلاد</a>
            <a class="btn ghost sm" href="#/hazzat/04_epiphany" style="color:#fff6e0;border-color:#e5c158">💧 الغطاس</a>
            <a class="btn ghost sm" href="#/hazzat/05_great_lent" style="color:#fff6e0;border-color:#e5c158">🕯️ الصوم الكبير</a>
            <a class="btn ghost sm" href="#/hazzat/06_palm_sunday" style="color:#fff6e0;border-color:#e5c158">🌴 الشعانين</a>
            <a class="btn ghost sm" href="#/hazzat/07_pascha" style="color:#fff6e0;border-color:#e5c158">✝️ البصخة</a>
            <a class="btn ghost sm" href="#/hazzat/10_pentecost" style="color:#fff6e0;border-color:#e5c158">🔥 الخماسين</a>
            <a class="btn ghost sm" href="#/hazzat/11_tasbeha1" style="color:#fff6e0;border-color:#e5c158">🎶 التسبحة</a>
          </div>`;
        viewEl.insertAdjacentElement('afterbegin', div);
      }
    }
  }

  let hzTimer = null;
  function scheduleWire() {
    clearTimeout(hzTimer);
    hzTimer = setTimeout(wireHazzatShortcuts, 50);
  }
  scheduleWire();
  document.addEventListener('DOMContentLoaded', scheduleWire);
  window.addEventListener('hashchange', scheduleWire);
  window.addEventListener('load', () => {
    scheduleWire();
    const target = document.getElementById('view') || document.querySelector('main') || document.body;
    if (target && typeof MutationObserver !== 'undefined') {
      const obs = new MutationObserver(scheduleWire);
      obs.observe(target, { childList: true, subtree: false });
    }
  });
})();
