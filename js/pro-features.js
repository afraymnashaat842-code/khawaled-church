/* ============================================================
   pro-features.js — ٥ ميزات احترافية في تطبيق رفيقي القبطي الأرثوذكسي
   ١. مصمّم كروت الآيات والأقوال (جاهز لحالات الواتساب)
   ٢. وضع العرض على الشاشة (الداتا شو) للشمامسة والاجتماعات
   ٣. قدّيسو يوم ميلادك القبطي (مع السنكسار والعد التنازلي)
   ٤. ركن تجهيز الاعتراف وقائمة الصلاة (خاص على جهازك ومقفول برقم سري)
   ٥. المسابقة الكنسية التفاعلية (الكتاب المقدس + الطقس + القديسون والشهداء + التاريخ)
   ============================================================ */
(function () {
  const CHURCH_FOOTER = 'تطبيق رفيقي — رفيقك القبطي اليومي';

  function cleanSynText(s) {
    return String(s || '')
      .replace(/<\s*\/\s*p\s*>\s*<\s*p[^>]*>/gi, '\n\n')
      .replace(/<\s*br\s*\/?\s*>/gi, '\n')
      .replace(/<\s*\/?\s*(?:p|div|span|b|strong|i|em|font)[^>]*>/gi, '')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&quot;/gi, '"')
      .replace(/&amp;/gi, '&')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  /* ============================================================
     ١. مصمّم كروت الآيات والأقوال (٨ تصاميم فنية + خلفية صورة من جهازك — أوفلاين ١٠٠٪)
     ============================================================ */
  const CARD_THEMES = [
    { id: 'arch',     name: '⛪ محراب قبطي',  style: 'arch',     bg1: '#4d0d1e', bg2: '#1f040b', border: '#e5c158', text: '#fff8ea', ref: '#f7e2a0', accent: '#e5c158' },
    { id: 'rays',     name: '✨ أشعة نور',     style: 'rays',     bg1: '#1b2b52', bg2: '#091124', border: '#f0cc69', text: '#ffffff', ref: '#ffe394', accent: '#f0cc69' },
    { id: 'stained',  name: '🎨 زجاج معشّق',   style: 'stained',  bg1: '#2a113b', bg2: '#120821', border: '#e5c158', text: '#fffaf0', ref: '#ffd97d', accent: '#e5c158' },
    { id: 'starry',   name: '🌌 سماء ونجوم',   style: 'starry',   bg1: '#0a1931', bg2: '#040a17', border: '#d4af37', text: '#f4f8ff', ref: '#f7df94', accent: '#f7df94' },
    { id: 'parch',    name: '📜 مخطوطة أثرية', style: 'parch',    bg1: '#f6ebd4', bg2: '#e4cfa3', border: '#8c5a18', text: '#2c170b', ref: '#6b1629', accent: '#8c5a18' },
    { id: 'emerald',  name: '🌿 أخضر زمردي',   style: 'vine',     bg1: '#0e4230', bg2: '#052017', border: '#e5c158', text: '#f5fff8', ref: '#f7e2a0', accent: '#e5c158' },
    { id: 'marble',   name: '🕊️ رخام هادي',    style: 'marble',   bg1: '#fdfbf7', bg2: '#efe7d8', border: '#b38b2d', text: '#2b1519', ref: '#6e172c', accent: '#b38b2d' },
    { id: 'sunset',   name: '🌅 غروب دافئ',    style: 'sunset',   bg1: '#7c2d23', bg2: '#2d0c16', border: '#f5cb6c', text: '#fff8ef', ref: '#ffe099', accent: '#f5cb6c' },
  ];

  const CARD_EMBLEMS = [
    { id: 'cross',  label: '✝ صليب قبطي',  glyph: '✝' },
    { id: 'ornate', label: '✦ صليب مزخرف', glyph: '✙' },
    { id: 'dove',   label: '🕊️ حمامة سلام', glyph: '🕊' },
    { id: 'none',   label: 'بدون رمز',     glyph: '' },
  ];

  const CARD_SIZES = {
    square: { label: 'مربع (فيسبوك/إنستجرام)', w: 1080, h: 1080 },
    status: { label: 'طولي (حالة واتساب)',     w: 1080, h: 1600 },
  };

  function wrapArabicText(ctx, text, maxWidth) {
    const paragraphs = String(text || '').replace(/\r/g, '').split('\n');
    const lines = [];
    for (const para of paragraphs) {
      const words = para.trim().split(/\s+/).filter(Boolean);
      if (!words.length) { lines.push(''); continue; }
      let cur = words[0];
      for (let i = 1; i < words.length; i++) {
        const test = cur + ' ' + words[i];
        if (ctx.measureText(test).width <= maxWidth) {
          cur = test;
        } else {
          lines.push(cur);
          cur = words[i];
        }
      }
      lines.push(cur);
    }
    return lines;
  }

  function drawCardArtwork(ctx, W, H, th) {
    // 1. Base gradient
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, th.bg1);
    grad.addColorStop(1, th.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    if (th.style === 'rays') {
      // Sunburst divine rays from top-center
      const cx = W / 2, cy = H * 0.14;
      for (let i = 0; i < 18; i++) {
        const a1 = (i * Math.PI * 2) / 18;
        const a2 = a1 + Math.PI / 36;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, Math.max(W, H) * 1.1, a1, a2);
        ctx.closePath();
        ctx.fillStyle = 'rgba(240, 204, 105, 0.06)';
        ctx.fill();
      }
    } else if (th.style === 'stained') {
      // Stained-glass geometric diamond mosaic
      const step = 120;
      const palette = ['rgba(229,193,88,0.08)', 'rgba(180,50,110,0.09)', 'rgba(70,130,220,0.08)', 'rgba(40,180,150,0.07)'];
      let k = 0;
      for (let y = 0; y < H + step; y += step) {
        for (let x = 0; x < W + step; x += step) {
          ctx.beginPath();
          ctx.moveTo(x, y - step / 2);
          ctx.lineTo(x + step / 2, y);
          ctx.lineTo(x, y + step / 2);
          ctx.lineTo(x - step / 2, y);
          ctx.closePath();
          ctx.fillStyle = palette[(k++) % palette.length];
          ctx.fill();
          ctx.strokeStyle = 'rgba(229,193,88,0.10)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
    } else if (th.style === 'starry') {
      // Deterministic starry night sky
      let seed = 1337;
      const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
      for (let i = 0; i < 95; i++) {
        const sx = rand() * W;
        const sy = rand() * H;
        const r = 1.2 + rand() * 2.8;
        ctx.fillStyle = `rgba(255, 240, 190, ${0.2 + rand() * 0.65})`;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (th.style === 'arch') {
      // Coptic sanctuary arch silhouette
      ctx.strokeStyle = 'rgba(229,193,88,0.28)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(95, H - 95);
      ctx.lineTo(95, 310);
      ctx.arc(W / 2, 310, W / 2 - 95, Math.PI, 0, false);
      ctx.lineTo(W - 95, H - 95);
      ctx.stroke();
    } else if (th.style === 'vine') {
      // Subtle botanical halo rings
      ctx.strokeStyle = 'rgba(229,193,88,0.14)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(W / 2, H * 0.45, W * 0.38, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(W / 2, H * 0.45, W * 0.43, 0, Math.PI * 2);
      ctx.stroke();
    } else if (th.style === 'marble' || th.style === 'parch') {
      // Soft diagonal paper/marble veins
      ctx.strokeStyle = 'rgba(140, 90, 24, 0.06)';
      ctx.lineWidth = 18;
      for (let i = -H; i < W + H; i += 190) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.bezierCurveTo(i + 120, H * 0.35, i - 100, H * 0.7, i + 180, H);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Soft center glow
    const rad = ctx.createRadialGradient(W / 2, H * 0.44, 40, W / 2, H * 0.44, W * 0.65);
    rad.addColorStop(0, 'rgba(229,193,88,0.13)');
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, W, H);
  }

  function drawVerseCard(canvas, text, ref, themeId, sizeKey, emblemId, customImg) {
    const th = CARD_THEMES.find(x => x.id === themeId) || CARD_THEMES[0];
    const emb = CARD_EMBLEMS.find(x => x.id === emblemId) || CARD_EMBLEMS[0];
    const sz = CARD_SIZES[sizeKey] || CARD_SIZES.square;
    canvas.width = sz.w;
    canvas.height = sz.h;
    const ctx = canvas.getContext('2d');
    const W = sz.w, H = sz.h;

    let textColor = th.text;
    let refColor = th.ref;
    let accentColor = th.accent;
    let borderColor = th.border;

    if (customImg) {
      // Cover-fit uploaded image + dark elegant veil for readability
      const imgRatio = customImg.width / customImg.height;
      const canRatio = W / H;
      let dw = W, dh = H, dx = 0, dy = 0;
      if (imgRatio > canRatio) {
        dw = H * imgRatio;
        dx = (W - dw) / 2;
      } else {
        dh = W / imgRatio;
        dy = (H - dh) / 2;
      }
      ctx.drawImage(customImg, dx, dy, dw, dh);
      ctx.fillStyle = 'rgba(18, 6, 12, 0.58)';
      ctx.fillRect(0, 0, W, H);
      textColor = '#ffffff';
      refColor = '#ffe49e';
      accentColor = '#f0cc69';
      borderColor = '#e5c158';
    } else {
      drawCardArtwork(ctx, W, H, th);
    }

    // Double ornamental border
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 8;
    ctx.strokeRect(36, 36, W - 72, H - 72);
    ctx.lineWidth = 2.5;
    ctx.strokeRect(54, 54, W - 108, H - 108);

    // Corner ornamental diamonds
    const corners = [[54, 54], [W - 54, 54], [54, H - 54], [W - 54, H - 54]];
    ctx.fillStyle = accentColor;
    corners.forEach(([cx, cy]) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-8, -8, 16, 16);
      ctx.restore();
    });

    // Top Emblem / Cross
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    if (emb.glyph) {
      ctx.fillStyle = accentColor;
      ctx.font = 'bold 84px "Segoe UI", Tahoma, sans-serif';
      ctx.fillText(emb.glyph, W / 2, 134);
    }

    // Ornamental top divider
    ctx.strokeStyle = accentColor;
    ctx.globalAlpha = 0.58;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W * 0.25, 198);
    ctx.lineTo(W * 0.75, 198);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Auto-fit main text
    const maxW = W - 180;
    const availH = H - 480;
    let fontSize = text.length > 260 ? 38 : text.length > 150 ? 46 : 56;
    let lines = [];
    while (fontSize >= 26) {
      ctx.font = `700 ${fontSize}px "Cairo", "Amiri", "Segoe UI", Tahoma, sans-serif`;
      lines = wrapArabicText(ctx, `« ${text.trim()} »`, maxW);
      const totalH = lines.length * (fontSize * 1.56);
      if (totalH <= availH) break;
      fontSize -= 3;
    }

    const lineH = fontSize * 1.56;
    const blockH = lines.length * lineH;
    const startY = 215 + (availH - blockH) / 2 + lineH / 2;

    ctx.save();
    if (customImg || (th.style !== 'parch' && th.style !== 'marble')) {
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 10;
    }
    ctx.fillStyle = textColor;
    ctx.font = `700 ${fontSize}px "Cairo", "Amiri", "Segoe UI", Tahoma, sans-serif`;
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, W / 2, startY + idx * lineH);
    });
    ctx.restore();

    // Reference badge
    if (ref && ref.trim()) {
      ctx.fillStyle = refColor;
      ctx.font = '700 36px "Cairo", "Segoe UI", Tahoma, sans-serif';
      ctx.fillText(`— ${ref.trim()} —`, W / 2, H - 196);
    }

    // Bottom divider + Church branding
    ctx.strokeStyle = accentColor;
    ctx.globalAlpha = 0.48;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W * 0.2, H - 140);
    ctx.lineTo(W * 0.8, H - 140);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.fillStyle = refColor;
    ctx.font = '700 28px "Cairo", "Segoe UI", Tahoma, sans-serif';
    ctx.fillText(CHURCH_FOOTER, W / 2, H - 96);
  }

  function openCardDesigner(initialText, initialRef) {
    const old = document.getElementById('card-modal-bg');
    if (old) old.remove();

    let curTheme = store.get('card_theme', 'arch');
    if (!CARD_THEMES.some(x => x.id === curTheme)) curTheme = 'arch';
    let curSize = store.get('card_size', 'status');
    let curEmblem = store.get('card_emblem', 'cross');
    let customImg = null;

    const bg = document.createElement('div');
    bg.id = 'card-modal-bg';
    bg.innerHTML = `
      <div id="card-modal">
        <div class="cm-head">
          <h3>🖼️ مصمّم كروت الآيات (٨ قوالب فنية)</h3>
          <button type="button" class="btn ghost sm" id="cm-close">✕ إغلاق</button>
        </div>
        <div class="cm-preview"><canvas id="cm-canvas"></canvas></div>
        <div class="cm-themes">
          ${CARD_THEMES.map(t => `<button type="button" class="cm-theme-btn ${t.id === curTheme ? 'active' : ''}" data-th="${t.id}" style="background:${t.bg1};color:${t.text}">${t.name}</button>`).join('')}
        </div>
        <div class="row" style="gap:6px;margin-bottom:8px;flex-wrap:wrap">
          ${CARD_EMBLEMS.map(e => `<button type="button" class="btn sm ${e.id === curEmblem ? 'gold' : 'ghost'}" data-emb="${e.id}">${e.label}</button>`).join('')}
        </div>
        <div class="row" style="gap:6px;margin-bottom:8px;flex-wrap:wrap">
          <button type="button" class="btn sm ${curSize === 'status' ? 'gold' : 'ghost'}" data-sz="status">📱 طولي (حالة واتساب)</button>
          <button type="button" class="btn sm ${curSize === 'square' ? 'gold' : 'ghost'}" data-sz="square">⬜ مربع (منشور)</button>
          <label class="btn ghost sm" style="cursor:pointer">📷 خلفية من جهازك<input type="file" id="cm-file" accept="image/*" style="display:none"></label>
          <button type="button" class="btn ghost sm" id="cm-clr-img" style="display:none">✕ إزالة الصورة</button>
        </div>
        <textarea id="cm-text" rows="3" placeholder="اكتب الآية أو القول الأبوي...">${esc(initialText || '')}</textarea>
        <input type="text" id="cm-ref" value="${esc(initialRef || '')}" placeholder="الشاهد أو اسم القديس (مثال: مزمور ٢٣: ١)">
        <div class="row" style="gap:8px;margin-top:6px">
          <button type="button" class="btn gold" id="cm-share" style="flex:1">📤 مشاركة على واتساب</button>
          <button type="button" class="btn ghost" id="cm-dl" style="flex:1">💾 حفظ الصورة (PNG)</button>
        </div>
      </div>`;
    document.body.appendChild(bg);

    const canvas = bg.querySelector('#cm-canvas');
    const txtEl = bg.querySelector('#cm-text');
    const refEl = bg.querySelector('#cm-ref');
    const clrImgBtn = bg.querySelector('#cm-clr-img');

    const redraw = () => drawVerseCard(canvas, txtEl.value, refEl.value, curTheme, curSize, curEmblem, customImg);
    redraw();

    txtEl.addEventListener('input', redraw);
    refEl.addEventListener('input', redraw);

    bg.querySelectorAll('.cm-theme-btn').forEach(b => {
      b.onclick = () => {
        curTheme = b.dataset.th;
        customImg = null;
        clrImgBtn.style.display = 'none';
        store.set('card_theme', curTheme);
        bg.querySelectorAll('.cm-theme-btn').forEach(x => x.classList.toggle('active', x === b));
        redraw();
      };
    });

    bg.querySelectorAll('[data-emb]').forEach(b => {
      b.onclick = () => {
        curEmblem = b.dataset.emb;
        store.set('card_emblem', curEmblem);
        bg.querySelectorAll('[data-emb]').forEach(x => {
          x.classList.toggle('gold', x === b);
          x.classList.toggle('ghost', x !== b);
        });
        redraw();
      };
    });

    bg.querySelectorAll('[data-sz]').forEach(b => {
      b.onclick = () => {
        curSize = b.dataset.sz;
        store.set('card_size', curSize);
        bg.querySelectorAll('[data-sz]').forEach(x => {
          x.classList.toggle('gold', x === b);
          x.classList.toggle('ghost', x !== b);
        });
        redraw();
      };
    });

    bg.querySelector('#cm-file').addEventListener('change', (ev) => {
      const f = ev.target.files && ev.target.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        const im = new Image();
        im.onload = () => {
          customImg = im;
          clrImgBtn.style.display = '';
          redraw();
        };
        im.src = reader.result;
      };
      reader.readAsDataURL(f);
    });

    clrImgBtn.onclick = () => {
      customImg = null;
      clrImgBtn.style.display = 'none';
      redraw();
    };

    const downloadPng = () => {
      const a = document.createElement('a');
      a.download = 'rafiqi-card.png';
      a.href = canvas.toDataURL('image/png');
      a.click();
      if (typeof toast === 'function') toast('💾 تم حفظ الكارت في الصور');
    };

    bg.querySelector('#cm-dl').onclick = downloadPng;
    bg.querySelector('#cm-share').onclick = async () => {
      try {
        const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
        const file = new File([blob], 'rafiqi-card.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: CHURCH_FOOTER,
            text: `«${txtEl.value.trim()}» ${refEl.value.trim() ? '(' + refEl.value.trim() + ')' : ''}`,
          });
          return;
        }
      } catch (e) {}
      downloadPng();
    };

    bg.querySelector('#cm-close').onclick = () => bg.remove();
    bg.addEventListener('click', (e) => { if (e.target === bg) bg.remove(); });
  }

  window.openVerseCardDesigner = openCardDesigner;

  /* ============================================================
     ٢. وضع العرض على الشاشة (الداتا شو / الشمامسة والاجتماعات)
     ============================================================ */
  function splitSlidesForProjector(rawText) {
    const cleaned = String(rawText || '').replace(/\r/g, '').trim();
    if (!cleaned) return [];
    // Split by double newline (stanzas) first
    let blocks = cleaned.split(/\n{2,}/).map(s => s.trim()).filter(Boolean);
    if (blocks.length <= 1) {
      // Split by lines into groups of 3-4 lines or ~220 chars
      const lines = cleaned.split('\n').map(s => s.trim()).filter(Boolean);
      blocks = [];
      let buf = [];
      let len = 0;
      for (const ln of lines) {
        if (buf.length >= 4 || (len + ln.length > 220 && buf.length > 0)) {
          blocks.push(buf.join('\n'));
          buf = [];
          len = 0;
        }
        buf.push(ln);
        len += ln.length;
      }
      if (buf.length) blocks.push(buf.join('\n'));
    }
    // Further break any very long block (> 320 chars) at sentence boundaries
    const slides = [];
    for (const b of blocks) {
      if (b.length <= 320) {
        slides.push(b);
      } else {
        const parts = b.split(/(?<=[\.\!\؟\؛\n])\s+/);
        let cur = '';
        for (const p of parts) {
          if ((cur + ' ' + p).trim().length <= 280) {
            cur = (cur + ' ' + p).trim();
          } else {
            if (cur) slides.push(cur);
            cur = p;
          }
        }
        if (cur) slides.push(cur);
      }
    }
    return slides.length ? slides : [cleaned];
  }

  function openProjector(title, rawText) {
    const slides = splitSlidesForProjector(rawText);
    if (!slides.length) {
      if (typeof toast === 'function') toast('لا يوجد نص للعرض');
      return;
    }
    const old = document.getElementById('proj-overlay');
    if (old) old.remove();

    let idx = 0;
    let fs = Number(store.get('proj_fs', 34)) || 34;
    let theme = store.get('proj_theme', 'dark'); // dark | navy | light

    const ov = document.createElement('div');
    ov.id = 'proj-overlay';
    const applyTheme = () => {
      ov.classList.remove('proj-light', 'proj-navy');
      if (theme === 'light') ov.classList.add('proj-light');
      else if (theme === 'navy') ov.classList.add('proj-navy');
    };
    applyTheme();

    ov.innerHTML = `
      <div class="proj-top">
        <div class="proj-title">📺 ${esc(title || CHURCH_FOOTER)}</div>
        <div class="row" style="gap:6px">
          <button type="button" class="proj-btn" id="pr-theme">🎨 اللون</button>
          <button type="button" class="proj-btn" id="pr-fm">أ-</button>
          <button type="button" class="proj-btn" id="pr-fp">أ+</button>
          <button type="button" class="proj-btn" id="pr-full">⛶ ملء الشاشة</button>
          <button type="button" class="proj-btn proj-close" id="pr-close">✕ خروج</button>
        </div>
      </div>
      <div class="proj-stage"><div class="proj-text" id="pr-text"></div></div>
      <div class="proj-foot">
        <button type="button" class="proj-btn" id="pr-prev">‹ السابق</button>
        <div style="font-weight:700;font-size:15px" id="pr-count"></div>
        <button type="button" class="proj-btn" id="pr-next">التالي ›</button>
      </div>`;
    document.body.appendChild(ov);

    const txtEl = ov.querySelector('#pr-text');
    const cntEl = ov.querySelector('#pr-count');

    const renderSlide = () => {
      txtEl.style.fontSize = fs + 'px';
      txtEl.textContent = slides[idx];
      cntEl.textContent = `شريحة ${idx + 1} من ${slides.length}`;
      ov.querySelector('#pr-prev').disabled = idx === 0;
      ov.querySelector('#pr-next').disabled = idx === slides.length - 1;
    };
    renderSlide();

    const goPrev = () => { if (idx > 0) { idx--; renderSlide(); } };
    const goNext = () => { if (idx < slides.length - 1) { idx++; renderSlide(); } };
    const closeProj = () => {
      document.removeEventListener('keydown', onKey);
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      ov.remove();
    };

    const onKey = (e) => {
      if (e.key === 'Escape') closeProj();
      else if (e.key === 'ArrowLeft' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); goNext(); }
      else if (e.key === 'ArrowRight' || e.key === 'PageUp') { e.preventDefault(); goPrev(); }
    };
    document.addEventListener('keydown', onKey);

    ov.querySelector('#pr-prev').onclick = goPrev;
    ov.querySelector('#pr-next').onclick = goNext;
    ov.querySelector('#pr-close').onclick = closeProj;
    ov.querySelector('#pr-fm').onclick = () => { fs = Math.max(20, fs - 4); store.set('proj_fs', fs); renderSlide(); };
    ov.querySelector('#pr-fp').onclick = () => { fs = Math.min(64, fs + 4); store.set('proj_fs', fs); renderSlide(); };
    ov.querySelector('#pr-theme').onclick = () => {
      theme = theme === 'dark' ? 'navy' : theme === 'navy' ? 'light' : 'dark';
      store.set('proj_theme', theme);
      applyTheme();
    };
    ov.querySelector('#pr-full').onclick = () => {
      if (!document.fullscreenElement && ov.requestFullscreen) {
        ov.requestFullscreen().catch(() => {});
      } else if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }

  /* ============================================================
     ٣. قدّيسو يوم ميلادك القبطي (#/birthday)
     ============================================================ */
  function nextCopticBirthdayDays(cMonth, cDay) {
    const today = new Date();
    const todayFixed = CopticCal.dateToFixed(today);
    const todayCop = CopticCal.toCoptic(today);
    for (let yr = todayCop.year; yr <= todayCop.year + 2; yr++) {
      const maxD = CopticCal.daysInCopticMonth(yr, cMonth);
      const targetFixed = CopticCal.copticToFixed(yr, cMonth, Math.min(cDay, maxD));
      if (targetFixed >= todayFixed) {
        return {
          daysLeft: targetFixed - todayFixed,
          nextDate: CopticCal.fixedToDate(targetFixed),
        };
      }
    }
    return null;
  }

  Views.birthday = () => {
    const saved = store.get('user_birthday', '');
    let resultHtml = '';

    if (saved && /^\d{4}-\d{2}-\d{2}$/.test(saved)) {
      const [y, m, d] = saved.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      const cop = CopticCal.toCoptic(dt);
      const stories = (typeof getSynaxStories === 'function') ? getSynaxStories(cop.month, cop.day) : [];
      const nextInfo = nextCopticBirthdayDays(cop.month, cop.day);
      const saintsSummary = stories.length ? stories.map(s => s.t).join(' • ') : 'تذكار جميع الشهداء والقديسين';
      const monthly = cop.month <= 12
        ? (cop.day === 12 ? '✨ يوافق تذكار رئيس الملائكة ميخائيل الشهري' : cop.day === 21 ? '✨ يوافق تذكار السيدة العذراء مريم الشهري' : cop.day === 29 ? '✨ يوافق تذكار البشارة والميلاد والقيامة الشهري' : '')
        : '';

      resultHtml = `
        <div class="card resume-banner">
          <div style="text-align:center">
            <div class="muted" style="font-size:13.5px">تاريخ ميلادك القبطي هو</div>
            <h2 style="margin:6px 0;color:var(--accent, #4a0f1f)">🕊️ ${CopticCal.fmtCoptic(cop)}</h2>
            ${monthly ? `<div style="margin:6px 0"><span class="badge b-lord">${monthly}</span></div>` : ''}
            ${nextInfo ? `<div class="muted" style="font-size:14px;margin-top:6px">${nextInfo.daysLeft === 0 ? '🎉 اليوم هو عيد ميلادك القبطي! كل سنة وأنت بخير وبركة' : `عيد ميلادك القبطي القادم بعد <b>${nextInfo.daysLeft}</b> يوماً (${CopticCal.fmtGreg(nextInfo.nextDate)})`}</div>` : ''}
            <div class="row" style="justify-content:center;gap:8px;margin-top:12px">
              <button class="btn gold sm" data-action="bday-card" data-cdate="${esc(CopticCal.fmtCoptic(cop))}" data-saints="${esc(saintsSummary.slice(0, 180))}">🖼️ صمّم كارت ميلادي القبطي</button>
              <a class="btn ghost sm" href="#/synaxarium/${cop.month}/${cop.day}">📖 افتح اليوم في السنكسار</a>
              <a class="btn ghost sm" href="#/katamaros/annual/${cop.month}-${cop.day}">📜 قراءات يوم ميلادي</a>
            </div>
          </div>
        </div>
        <h2>قدّيسو وشهداء يوم ميلادك (${cop.day} ${CopticCal.MONTHS[cop.month - 1]})</h2>
        ${stories.length ? stories.map((st, idx) => `
          <details class="section" ${idx === 0 ? 'open' : ''}>
            <summary><b>🕊️ ${esc(st.t)}</b></summary>
            <div class="body">
              ${st.b ? `<div class="prayer" style="white-space:pre-line">${esc(cleanSynText(st.b))}</div>` : '<p class="muted">صلواتهم وشفاعتهم تكون معنا آمين.</p>'}
            </div>
          </details>`).join('') : '<div class="card muted">تذكار جميع الشهداء والقديسين الأبرار، صلواتهم تكون معنا آمين.</div>'}`;
    }

    return {
      title: 'قدّيسو يوم ميلادك القبطي',
      html: `
        <div class="card">
          <h3 style="margin-top:0">🕊️ اكتشف تاريخ ميلادك القبطي وقدّيسي يوم ميلادك</h3>
          <p class="muted" style="font-size:14px">أدخل تاريخ ميلادك الميلادي ليعرض لك التطبيق تاريخك القبطي وسيرة القديسين والشهداء الذين تعيّد لهم الكنيسة في هذا اليوم (يُحفظ على جهازك فقط).</p>
          <div class="row" style="gap:8px;align-items:center">
            <input type="date" id="bday-inp" value="${esc(saved || '2000-01-01')}" style="flex:1;min-width:170px">
            <button class="btn gold" data-action="bday-calc">✨ احسب الآن</button>
          </div>
        </div>
        ${resultHtml}`,
    };
  };

  Actions['bday-calc'] = () => {
    const val = document.getElementById('bday-inp')?.value || '';
    if (!val) { if (typeof toast === 'function') toast('اختر تاريخ ميلادك أولاً'); return; }
    store.set('user_birthday', val);
    route();
  };
  Actions['bday-card'] = (t) => {
    const cdate = t.dataset.cdate || '';
    const saints = t.dataset.saints || '';
    openCardDesigner(`تاريخ ميلادي القبطي: ${cdate}\nشفعاء يوم ميلادي: ${saints}`, 'صلواتهم تكون معي آمين');
  };

  /* ============================================================
     ٤. ركن تجهيز الاعتراف وقائمة الصلاة (#/confession) — خاص ومقفول بـ PIN
     ============================================================ */
  const EXAM_GROUPS = [
    {
      title: 'أولاً: علاقتي مع الله والصلاة',
      items: [
        'التكاسل عن صلاة باكر والنوم أو الوقوف في الصلاة بذهن شارد',
        'إهمال قراءة الكتاب المقدس اليومية أو التأمل فيه',
        'عدم شكر الله وقت الضيق أو التذمر على تدبيره',
        'الحلفان باسم الله أو التهاون في ذكر اسمه القدوس',
      ],
    },
    {
      title: 'ثانياً: الكنيسة والأسرار والأصوام',
      items: [
        'التأخر عن القداس الإلهي أو الكلام والانشغال بالموبايل داخل الكنيسة',
        'عدم الالتزام بالأصوام الكنسية (الأربعاء والجمعة والأصوام الكبيرة) بغير عذر',
        'إهمال التناول أو التقدم للأسرار بغير استعداد وتوبة',
        'التقصير في العشور والعطاء للفقراء والمحتاجين',
      ],
    },
    {
      title: 'ثالثاً: علاقتي مع الأسرة والآخرين',
      items: [
        'الغضب السريع أو القسوة في التعامل مع الوالدين أو الزوج/الزوجة أو الأبناء',
        'الإدانة والنميمة ونقل الكلام عن الآخرين',
        'الخصام أو عدم المسامحة وحمل الضغينة في القلب',
        'الكذب أو المبالغة أو عدم الأمانة في العمل والدراسة',
      ],
    },
    {
      title: 'رابعاً: الفكر والقلب والحواس',
      items: [
        'الأفكار الشريرة أو عدم حفظ العين والسمع والموبايل في الطهارة',
        'الغيرة أو الحسد أو الكبرياء وحب المديح',
        'تضييع الوقت فيما لا ينفع على الإنترنت والهاتف',
      ],
    },
  ];

  let confUnlocked = false;

  Views.confession = (tab) => {
    tab = tab || 'exam';
    const savedPin = store.get('conf_pin', '');
    if (savedPin && !confUnlocked) {
      return {
        title: 'ركن الاعتراف وقائمة الصلاة (مغلق)',
        html: `
          <div class="card pin-box">
            <div style="font-size:42px;margin-bottom:6px">🔒</div>
            <h3 style="margin:4px 0">هذا القسم خاص ومقفول برقم سري</h3>
            <p class="muted" style="font-size:13.5px">بياناتك محفوظة على جهازك فقط ولا تُرسل لأي مكان.</p>
            <div style="margin:12px 0">
              <input type="password" inputmode="numeric" maxlength="6" id="conf-pin-enter" class="pin-input" placeholder="••••">
            </div>
            <button class="btn gold" data-action="conf-unlock" style="width:100%">🔓 فتح القسم</button>
          </div>`,
      };
    }

    const tabsHtml = `
      <div class="tabs">
        <a class="${tab === 'exam' ? 'on' : ''}" href="#/confession/exam">📝 تجهيز الاعتراف</a>
        <a class="${tab === 'praylist' ? 'on' : ''}" href="#/confession/praylist">🙏 قائمة الصلاة (مرضى وراقدين)</a>
        <a class="${tab === 'lock' ? 'on' : ''}" href="#/confession/lock">🔒 قفل برقم سري</a>
      </div>`;

    let body = '';
    if (tab === 'exam') {
      const checks = store.get('conf_checks', {});
      const notes = store.get('conf_notes', '');
      const checkedCount = Object.values(checks).filter(Boolean).length;
      body = `
        <div class="card">
          <div class="row" style="justify-content:space-between;align-items:center">
            <b>🕯️ فحص الضمير قبل الاعتراف (محدد: ${checkedCount})</b>
            <button class="btn ghost sm" data-action="conf-clear-all">🗑 مسح الكل بعد الاعتراف</button>
          </div>
          <p class="muted" style="font-size:13.5px;margin:6px 0 0">علّم النقاط التي تريد تذكّرها أمام أب اعترافك — كل ما تكتبه محفوظ على جهازك فقط.</p>
        </div>
        ${EXAM_GROUPS.map((g, gi) => `
          <details class="section" ${gi === 0 ? 'open' : ''}>
            <summary><b>${esc(g.title)}</b></summary>
            <div class="body">
              ${g.items.map((it, ii) => {
                const k = `${gi}_${ii}`;
                return `<label class="exam-item"><input type="checkbox" data-action="conf-chk" data-k="${k}" ${checks[k] ? 'checked' : ''}><span>${esc(it)}</span></label>`;
              }).join('')}
            </div>
          </details>`).join('')}
        <div class="card">
          <h3 style="margin-top:0">✍️ ملاحظات شخصية لأب الاعتراف</h3>
          <textarea id="conf-notes" rows="5" placeholder="اكتب هنا أي مواقف أو أسئلة روحية تريد طرحها على أب اعترافك..." style="width:100%">${esc(notes)}</textarea>
          <div class="row" style="margin-top:8px">
            <button class="btn gold" data-action="conf-save-notes">💾 حفظ الملاحظات</button>
          </div>
        </div>`;
    } else if (tab === 'praylist') {
      const plist = store.get('conf_praylist', { sick: [], departed: [], special: [] });
      const sections = [
        ['sick', '🏥 المرضى والمتضايقين (لأوشية المرضى)'],
        ['departed', '🕊️ الراقدين (لأوشية الراقدين والترحيم)'],
        ['special', '🙏 طلبات صلاة خاصة (عائلتي، خدمتي، امتحانات...)'],
      ];
      body = `
        <div class="card">
          <h3 style="margin-top:0">➕ إضافة اسم أو طلبة صلاة</h3>
          <div class="row" style="gap:6px">
            <select id="pl-cat">
              <option value="sick">🏥 مريض / متضايق</option>
              <option value="departed">🕊️ راقد (ترحيم)</option>
              <option value="special">🙏 طلبة خاصة</option>
            </select>
            <input type="text" id="pl-name" placeholder="اكتب الاسم أو الطلبة..." style="flex:1;min-width:160px">
            <button class="btn gold" data-action="pl-add">➕ إضافة</button>
          </div>
        </div>
        ${sections.map(([k, title]) => {
          const arr = plist[k] || [];
          return `<div class="card">
            <h3 style="margin-top:0">${title} (${arr.length})</h3>
            ${arr.length ? arr.map((nm, idx) => `<div class="pray-name-row"><span>• ${esc(nm)}</span><button class="btn ghost sm" data-action="pl-del" data-cat="${k}" data-i="${idx}">✕</button></div>`).join('') : '<div class="muted" style="font-size:13.5px">لم تُضف أسماء هنا بعد.</div>'}
          </div>`;
        }).join('')}`;
    } else {
      body = `
        <div class="card pin-box">
          <h3 style="margin-top:0">🔒 حماية خصوصية ركن الاعتراف</h3>
          <p class="muted" style="font-size:13.5px">${savedPin ? 'القسم مقفول حالياً برقم سري. يمكنك تغييره أو إلغاؤه من هنا.' : 'يمكنك وضع رقم سري (من ٤ أرقام) حتى لا يفتح أحد ملاحظات اعترافك على موبايلك.'}</p>
          <input type="password" inputmode="numeric" maxlength="6" id="conf-new-pin" class="pin-input" placeholder="••••">
          <div class="row" style="justify-content:center;gap:8px;margin-top:12px">
            <button class="btn gold" data-action="conf-set-pin">💾 حفظ الرقم السري</button>
            ${savedPin ? '<button class="btn ghost" data-action="conf-rm-pin">🔓 إلغاء القفل</button>' : ''}
          </div>
        </div>`;
    }

    return {
      title: 'ركن الاعتراف وقائمة الصلاة',
      html: tabsHtml + body,
    };
  };

  Actions['conf-unlock'] = () => {
    const val = (document.getElementById('conf-pin-enter')?.value || '').trim();
    if (val === store.get('conf_pin', '')) {
      confUnlocked = true;
      window._litPrayUnlocked = true;
      route();
    } else {
      if (typeof toast === 'function') toast('❌ الرقم السري غير صحيح');
    }
  };
  Actions['conf-set-pin'] = () => {
    const val = (document.getElementById('conf-new-pin')?.value || '').trim();
    if (val.length < 4) { if (typeof toast === 'function') toast('اكتب ٤ أرقام على الأقل'); return; }
    store.set('conf_pin', val);
    confUnlocked = true;
    window._litPrayUnlocked = true;
    if (typeof toast === 'function') toast('🔒 تم تفعيل القفل بالرقم السري');
    route();
  };
  Actions['conf-rm-pin'] = () => {
    store.set('conf_pin', '');
    confUnlocked = false;
    window._litPrayUnlocked = false;
    if (typeof toast === 'function') toast('🔓 تم إلغاء القفل');
    route();
  };
  Actions['conf-chk'] = (t) => {
    const c = store.get('conf_checks', {});
    c[t.dataset.k] = !!t.checked;
    store.set('conf_checks', c);
  };
  Actions['conf-save-notes'] = () => {
    const val = document.getElementById('conf-notes')?.value || '';
    store.set('conf_notes', val);
    if (typeof toast === 'function') toast('💾 تم حفظ ملاحظات الاعتراف على جهازك');
  };
  Actions['conf-clear-all'] = () => {
    if (!confirm('هل أتممت الاعتراف وتريد مسح العلامات والملاحظات؟')) return;
    store.set('conf_checks', {});
    store.set('conf_notes', '');
    if (typeof toast === 'function') toast('✅ تم مسح القائمة — مباركة توبتك');
    route();
  };
  Actions['pl-add'] = () => {
    const cat = document.getElementById('pl-cat')?.value || 'sick';
    const name = (document.getElementById('pl-name')?.value || '').trim();
    if (!name) { if (typeof toast === 'function') toast('اكتب الاسم أولاً'); return; }
    const plist = store.get('conf_praylist', { sick: [], departed: [], special: [] });
    plist[cat] = plist[cat] || [];
    plist[cat].push(name);
    store.set('conf_praylist', plist);
    route();
  };
  Actions['pl-del'] = (t) => {
    const plist = store.get('conf_praylist', { sick: [], departed: [], special: [] });
    const arr = plist[t.dataset.cat] || [];
    arr.splice(Number(t.dataset.i), 1);
    store.set('conf_praylist', plist);
    route();
  };

  /* ============================================================
     ٥. المسابقة الكنسية التفاعلية (#/quiz) — ٤٠ سؤال قبطي أرثوذكسي
     ============================================================ */
  const QUIZ_BANK = [
    // القديسون والشهداء والملائكة في الكنيسة القبطية
    { cat: 'patrons', q: 'ما هو اللقب الأشهر للقديس مارمرقس الرسول في الكنيسة القبطية الأرثوذكسية؟', opts: ['عمود الدين', 'كاروز الديار المصرية وناظر الإله الإنجيلي', 'أبو الرهبان', 'حامي الإيمان'], a: 1, exp: 'يُلقّب القديس مارمرقس الرسول بكاروز الديار المصرية وناظر الإله الإنجيلي، وهو مؤسس كرسي الإسكندرية.' },
    { cat: 'patrons', q: 'ما هو الرمز الإنجيلي الذي يُرسم بجانب القديس مارمرقس في الأيقونات القبطية؟', opts: ['النسر', 'الأسد', 'الثور', 'وجه إنسان'], a: 1, exp: 'يُرمز للقديس مارمرقس بالأسد، لأنه افتتح إنجيله بـ «صوت صارخ في البرية».' },
    { cat: 'patrons', q: 'ما معنى اسم رئيس الملائكة الجليل «ميخائيل» باللغة العبرية؟', opts: ['قوة الله', 'من مثل الله', 'شفاء الله', 'سلام الله'], a: 1, exp: 'ميخائيل (مي-كا-إيل) معناه «من مثل الله»، وتعيّد له الكنيسة في ١٢ من كل شهر قبطي.' },
    { cat: 'patrons', q: 'بماذا يُلقّب الشهيد العظيم مارجرجس الروماني في الكنيسة القبطية؟', opts: ['أمير الشهداء', 'العجائبي', 'رئيس المتوحدين', 'كوكب البرية'], a: 0, exp: 'يُلقّب مارجرجس بأمير الشهداء لما احتمله من عذابات عظيمة بثبات وإيمان لمدة سبع سنوات.' },
    { cat: 'patrons', q: 'ما هو اللقب الذي اشتهِر به الشهيد العظيم مارمينا الذي يقع ديره الشهير في مريوط؟', opts: ['أبو الرهبان', 'العجائبي', 'عمود الدين', 'الذهبي الفم'], a: 1, exp: 'يُلقّب مارمينا بالعجائبي لكثرة المعجزات التي أجراها الله بشفاعته في مريوط والعالم كله.' },
    { cat: 'patrons', q: 'في أي يوم من كل شهر قبطي تعيّد الكنيسة بتذكار السيدة العذراء مريم؟', opts: ['يوم ١٢', 'يوم ٢١', 'يوم ٢٩', 'يوم ١٥'], a: 1, exp: 'تعيّد الكنيسة القبطية بتذكار السيدة العذراء مريم في يوم ٢١ من كل شهر قبطي.' },
    { cat: 'patrons', q: 'من هو القديس الذي اشتهِر بالتوبة القوية وكان رئيساً لعصابة قبل أن يصبح أباً قديساً في برية شيهيت؟', opts: ['الأنبا موسى الأسود', 'الأنبا بيشوي', 'الأنبا مقار', 'الأنبا صموئيل'], a: 0, exp: 'القديس القوي الأنبا موسى الأسود، وهو نموذج عظيم لعمل النعمة والتوبة الصادقة.' },
    { cat: 'patrons', q: 'أي قديسة شهيدة قبطية استُشهدت مع أربعين عذراء في براري بلقاس؟', opts: ['القديسة مهرائيل', 'القديسة دميانة', 'القديسة بربارة', 'القديسة مارينا'], a: 1, exp: 'الشهيدة العظيمة القديسة دميانة والأربعين عذراء، ويقع ديرها الشهير في براري بلقاس بالدقهلية.' },
    { cat: 'patrons', q: 'من هو القديس الذي يُلقّب بـ «حبيب مخلصنا الصالح» والأنبا بيشوي الرجل الكامل؟', opts: ['الأنبا بيشوي', 'الأنبا بولا', 'الأنبا شنودة', 'الأنبا أرسانيوس'], a: 0, exp: 'الأنبا بيشوي حبيب مخلصنا الصالح، واشتُهر بمحبته العميقة للرب وببقاء جسده سالماً بديره بوادي النطرون.' },
    { cat: 'patrons', q: 'أي قديس معاصر يُعرف بـ «رجل الصلاة» وبنى الكاتدرائية المرقسية بالعباسية؟', opts: ['البابا كيرلس الخامس', 'البابا كيرلس السادس', 'البابا بطرس الجاولي', 'البابا ديمتريوس'], a: 1, exp: 'القديس البابا كيرلس السادس البطريرك الـ ١١٦، واشتُهر بحياة الصلاة المستمرة والمذبح اليومي.' },

    // الكتاب المقدس
    { cat: 'bible', q: 'كم عدد أسفار الكتاب المقدس القانونية الأولى (العهد القديم والجديد)؟', opts: ['٦٦ سفراً', '٧٣ سفراً', '٣٩ سفراً', '٢٧ سفراً'], a: 0, exp: 'العهد القديم ٣٩ سفراً والعهد الجديد ٢٧ سفراً (الإجمالي ٦٦ سفراً)، وتُضاف إليها الأسفار القانونية الثانية.' },
    { cat: 'bible', q: 'ما هو أطول إصحاح (مزمور) في الكتاب المقدس كله؟', opts: ['مزمور ٥١', 'مزمور ٩١', 'مزمور ١١٩', 'مزمور ١٥٠'], a: 2, exp: 'مزمور ١١٩ يتكون من ١٧٦ آية مقسّمة على ٢٢ قطعة بحروف الأبجدية العبرية.' },
    { cat: 'bible', q: 'من هو الإنجيلي الذي كتب أيضاً سفر أعمال الرسل؟', opts: ['القديس متى', 'القديس مرقس', 'القديس لوقا', 'القديس يوحنا'], a: 2, exp: 'القديس لوقا الطبيب هو كاتب الإنجيل الثالث وسفر أعمال الرسل.' },
    { cat: 'bible', q: 'ما هي أول معجزة صنعها السيد المسيح وفقاً لإنجيل يوحنا؟', opts: ['إقامة لعازر', 'تحويل الماء إلى خمر في قانا الجليل', 'إشباع الجموع', 'المشي على الماء'], a: 1, exp: '«هذه بداية الآيات فعلها يسوع في قانا الجليل وأظهر مجده» (يوحنا ٢: ١١).' },
    { cat: 'bible', q: 'كم عدد الأسفار القانونية الثانية (مع التتمات) المعتمدة في الكنيسة القبطية؟', opts: ['٥ أسفار', '٧ أسفار', '٩ أسفار (مع التتمات)', '١٢ سفراً'], a: 2, exp: 'طوبيا، يهوديت، تتمة أستير، الحكمة، يشوع بن سيراخ، باروخ، تتمة دانيال، والمكابيين الأول والثاني.' },
    { cat: 'bible', q: 'في أي مدينة دُعي التلاميذ «مسيحيين» أولاً؟', opts: ['أورشليم', 'أنطاكية', 'الإسكندرية', 'روما'], a: 1, exp: '«ودُعي التلاميذ مسيحيين في أنطاكية أولاً» (أعمال الرسل ١١: ٢٦).' },
    { cat: 'bible', q: 'من هو النبي الذي ابتلعه الحوت ثلاثة أيام وثلاث ليالٍ؟', opts: ['إيليا النبي', 'يونان النبي', 'دانيال النبي', 'حزقيال النبي'], a: 1, exp: 'يونان النبي، وأشار السيد المسيح إلى ذلك كرمز لقيامته في اليوم الثالث (متى ١٢: ٤٠).' },
    { cat: 'bible', q: 'ما هو أقصر سفر في العهد الجديد من حيث عدد الآيات؟', opts: ['رسالة يهوذا', 'رسالة فليمون', 'رسالة يوحنا الثانية', 'رسالة بطرس الثانية'], a: 2, exp: 'رسالة يوحنا الثانية تتكون من ١٣ آية فقط.' },
    { cat: 'bible', q: 'من هو تلميذ السيد المسيح الذي بشّر بمصر وأسس كرسي الإسكندرية؟', opts: ['القديس بطرس', 'القديس بولس', 'القديس مرقس الرسول', 'القديس أندراوس'], a: 2, exp: 'القديس مارمرقس الرسول كاروز الديار المصرية وأول بطاركة الإسكندرية.' },
    { cat: 'bible', q: 'ما اسم الملاك الذي بشّر السيدة العذراء مريم بميلاد السيد المسيح؟', opts: ['الملاك ميخائيل', 'الملاك غبريال', 'الملاك رافائيل', 'الملاك سوريال'], a: 1, exp: '«أُرسل جبرائيل الملاك من الله إلى مدينة من الجليل اسمها ناصرة» (لوقا ١: ٢٦).' },

    // الطقس والألحان والأعياد
    { cat: 'ritual', q: 'كم عدد أسرار الكنيسة القبطية الأرثوذكسية؟', opts: ['٥ أسرار', '٧ أسرار', '٩ أسرار', '٣ أسرار'], a: 1, exp: 'الأسرار السبعة: المعمودية، الميرون، الإفخارستيا، التوبة والاعتراف، مسحة المرضى، الزيجة، والكهنوت.' },
    { cat: 'ritual', q: 'ما هي الثلاثة قداسات المستخدمة في الكنيسة القبطية الأرثوذكسية؟', opts: ['الباسيلي والغريغوري والكيرلسي', 'الباسيلي والمرقسي واليوحناوي', 'الكيرلسي والذهبي الفم والغريغوري', 'الباسيلي فقط'], a: 0, exp: 'القداس الباسيلي (الأكثر شيوعاً)، والقداس الغريغوري (للأعياد السيدية)، والقداس الكيرلسي (للصوم الكبير وكيهك).' },
    { cat: 'ritual', q: 'في أي ثلاثة أعياد/مناسبات تُصلى صلاة «اللقان» في الكنيسة القبطية؟', opts: ['الميلاد والقيامة والصعود', 'الغطاس وخميس العهد وعيد الرسل', 'الشعانين والعنصرة والصليب', 'النيروز وكيهك والغطاس'], a: 1, exp: 'يُصلى اللقان ثلاث مرات في السنة: عيد الغطاس، خميس العهد، وعيد الرسل (٥ أبيب).' },
    { cat: 'ritual', q: 'كم عدد أيام شهر «النسئ» (الشهر الصغير) في التقويم القبطي؟', opts: ['٣٠ يوماً', '١٥ يوماً', '٥ أيام (أو ٦ في السنة الكبيسة)', '٧ أيام'], a: 2, exp: 'السنة القبطية ١٢ شهراً × ٣٠ يوماً + شهر النسئ ٥ أيام في السنة البسيطة و٦ أيام في السنة الكبيسة.' },
    { cat: 'ritual', q: 'كم مرة نُردّد «كيرياليصون» (يا رب ارحم) في كل ساعة من ساعات الأجبية؟', opts: ['١٢ مرة', '٤١ مرة', '٥٠ مرة', '٣٣ مرة'], a: 1, exp: '٤١ مرة: ٣٩ جلدة التي جلدها الرب + إكليل الشوك + طعنة الحربة في جنبه.' },
    { cat: 'ritual', q: 'في أي عيد تُصلى «صلاة السجدة» في الكنيسة القبطية؟', opts: ['عيد القيامة', 'عيد العنصرة (حلول الروح القدس)', 'الجمعة العظيمة', 'عيد الصعود'], a: 1, exp: 'تُصلى السجدات الثلاث عصر أحد العنصرة لأنها أول مرة يعود فيها السجود بعد الخماسين المقدسة.' },
    { cat: 'ritual', q: 'ما هو اللحن الشهير الذي يُقال في الساعة الثانية عشرة من الجمعة العظيمة أثناء الدفنة؟', opts: ['إبؤورو', 'غولغوثا', 'طون سينا', 'إي بارثينوس'], a: 1, exp: 'لحن «غولغوثا» (الجلجثة) يُرنّم في ختام الجمعة العظيمة بتأمل مؤثر في دفن السيد المسيح.' },
    { cat: 'ritual', q: 'ما معنى كلمة «هوس» في التسبحة المقدسة؟', opts: ['مزمور', 'تسبحة', 'صلاة', 'بركة'], a: 1, exp: '«هوس» كلمة قبطية معناها «تسبحة»، والهوسات الأربعة هي التسابيح الرئيسية في الإبصلمودية.' },
    { cat: 'ritual', q: 'ما هو أول شهر في السنة القبطية (سنة الشهداء)؟', opts: ['بابه', 'كيهك', 'توت', 'برمهات'], a: 2, exp: 'يبدأ التقويم القبطي بشهر «توت» في عيد النيروز (١١ سبتمبر، أو ١٢ في السنة الكبيسة).' },
    { cat: 'ritual', q: 'أي شهر قبطي يُعرف بالشهر المريمي وتُصلى فيه التسبحة الكيهكية؟', opts: ['هاتور', 'كيهك', 'طوبة', 'مسرى'], a: 1, exp: 'شهر كيهك يُعرف بالشهر المريمي أو شهر التسبيح استعداداً لعيد الميلاد المجيد.' },

    // تاريخ الكنيسة والآباء
    { cat: 'history', q: 'من هو البابا الملقّب بـ «حامي الإيمان» وبطل مجمع نيقية ٣٢٥م؟', opts: ['البابا أثناسيوس الرسولي', 'البابا بطرس خاتم الشهداء', 'البابا ديمتريوس الكرام', 'البابا كيرلس السادس'], a: 0, exp: 'القديس أثناسيوس الرسولي البطريرك الـ ٢٠، واجه بدعة آريوس وكتب قانون الإيمان في مجمع نيقية.' },
    { cat: 'history', q: 'من هو مؤسس الرهبنة التوحدية في العالم كله؟', opts: ['الأنبا باخوميوس', 'الأنبا أنطونيوس الكبير', 'الأنبا مقار الكبير', 'الأنبا بولا'], a: 1, exp: 'القديس العظيم الأنبا أنطونيوس الملقّب بكوكب البرية وأبو الرهبان.' },
    { cat: 'history', q: 'بأي سنة ميلادية يبدأ «تقويم الشهداء» القبطي؟', opts: ['سنة ١ ميلادية', 'سنة ٧٠ ميلادية', 'سنة ٢٨٤ ميلادية', 'سنة ٣٢٥ ميلادية'], a: 2, exp: 'يبدأ عام ٢٨٤م وهو عام تولّي الإمبراطور دقلديانوس الذي اضطهد المسيحيين، تخليداً لذكرى الشهداء.' },
    { cat: 'history', q: 'من هو القديس الذي أسس «نظام الشركة» في الرهبنة القبطية؟', opts: ['الأنبا باخوميوس', 'الأنبا أنطونيوس', 'الأنبا موسى الأسود', 'الأنبا أرسانيوس'], a: 0, exp: 'الأنبا باخوميوس أب الشركة الرهبانية، ووضع قوانين حياة الشركة في صعيد مصر.' },
    { cat: 'history', q: 'من هو البطريرك القبطي الذي شَهدت مصر في عهده معجزة نقل جبل المقطم؟', opts: ['البابا إبرام بن زرعة', 'البابا كيرلس الرابع', 'البابا شنودة الثالث', 'البابا بنيامين'], a: 0, exp: 'البابا إبرام بن زرعة البطريرك الـ ٦٢ بمشاركة القديس سمعان الخراز.' },
    { cat: 'history', q: 'من هو البابا الملقّب بـ «أبو الإصلاح» في الكنيسة القبطية؟', opts: ['البابا كيرلس الرابع', 'البابا كيرلس الخامس', 'البابا كيرلس السادس', 'البابا ديسقورس'], a: 0, exp: 'البابا كيرلس الرابع البطريرك الـ ١١٠، أنشأ المدارس القبطية وأدخل أول مطبعة أهلية في مصر.' },
  ];

  const QUIZ_CATS = [
    ['all',     '🌟 كل الأقسام'],
    ['patrons', '👼 القديسون والشهداء'],
    ['bible',   '📖 الكتاب المقدس'],
    ['ritual',  '⛪ الطقس والألحان'],
    ['history', '🕊️ تاريخ الكنيسة والآباء'],
  ];

  let quizState = null;

  function startQuiz(cat) {
    let pool = cat === 'all' ? [...QUIZ_BANK] : QUIZ_BANK.filter(x => x.cat === cat);
    // Shuffle
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    pool = pool.slice(0, Math.min(10, pool.length));
    quizState = { cat, list: pool, idx: 0, score: 0, answered: false, picked: -1 };
    route();
  }

  Views.quiz = (catSel) => {
    const best = store.get('quiz_best', 0);
    if (!quizState) {
      return {
        title: 'المسابقة الكنسية التفاعلية',
        html: `
          <div class="card resume-banner" style="text-align:center">
            <div style="font-size:40px">🎯</div>
            <h2 style="margin:6px 0">المسابقة القبطية التفاعلية</h2>
            <p class="muted">اختبر معلوماتك في الكتاب المقدس والطقس القبطي وسير القديسين وتاريخ الكنيسة — تعمل بدون إنترنت!</p>
            <div style="margin:10px 0"><span class="quiz-score-pill">🏆 أعلى نتيجة لك: ${best} / ١٠</span></div>
          </div>
          <h3>اختر موضوع المسابقة للبدء (١٠ أسئلة):</h3>
          <div class="grid g2">
            ${QUIZ_CATS.map(([k, lbl]) => {
              const cnt = k === 'all' ? QUIZ_BANK.length : QUIZ_BANK.filter(x => x.cat === k).length;
              return `<button type="button" class="card" style="text-align:right;cursor:pointer;border:1.5px solid var(--gold,#d4af37)" data-action="quiz-start" data-cat="${k}">
                <b style="font-size:16px">${lbl}</b>
                <div class="muted" style="font-size:13px;margin-top:4px">بنك أسئلة: ${cnt} سؤال</div>
              </button>`;
            }).join('')}
          </div>`,
      };
    }

    if (quizState.idx >= quizState.list.length) {
      const total = quizState.list.length;
      const sc = quizState.score;
      if (sc > best) store.set('quiz_best', sc);
      const pct = Math.round((sc * 100) / Math.max(1, total));
      const msg = pct >= 90 ? 'ممتاز جداً! معلوماتك الكنسية رائعة 🌟' : pct >= 70 ? 'أحسنت! نتيجة جميلة 👏' : 'بداية طيبة! جرّب مرة أخرى لتتعلم أكثر 📖';
      return {
        title: 'نتيجة المسابقة الكنسية',
        html: `
          <div class="card resume-banner" style="text-align:center;padding:24px 16px">
            <div style="font-size:48px">${pct >= 80 ? '🏆' : '🌟'}</div>
            <h2>نتيجتك: ${sc} من ${total} (${pct}%)</h2>
            <p style="font-size:16px">${msg}</p>
            <div class="row" style="justify-content:center;gap:8px;margin-top:14px">
              <button class="btn gold" data-action="quiz-start" data-cat="${quizState.cat}">🔄 جولة جديدة</button>
              <button class="btn ghost" data-action="quiz-share" data-sc="${sc}" data-tot="${total}">🖼️ كارت النتيجة</button>
              <button class="btn ghost" data-action="quiz-reset">📚 تغيير القسم</button>
            </div>
          </div>`,
      };
    }

    const qObj = quizState.list[quizState.idx];
    return {
      title: 'المسابقة الكنسية التفاعلية',
      html: `
        <div class="card">
          <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:10px">
            <span class="quiz-score-pill">السؤال ${quizState.idx + 1} من ${quizState.list.length}</span>
            <span class="quiz-score-pill">النقاط: ${quizState.score} ⭐</span>
            <button class="btn ghost sm" data-action="quiz-reset">✕ إنهاء</button>
          </div>
          <h3 style="margin:8px 0 14px;line-height:1.6">${esc(qObj.q)}</h3>
          <div>
            ${qObj.opts.map((opt, oi) => {
              let cls = 'quiz-opt';
              if (quizState.answered) {
                if (oi === qObj.a) cls += ' q-ok';
                else if (oi === quizState.picked) cls += ' q-bad';
              }
              return `<button type="button" class="${cls}" data-action="quiz-ans" data-i="${oi}" ${quizState.answered ? 'disabled' : ''}>${['أ', 'ب', 'ج', 'د'][oi]}) ${esc(opt)}</button>`;
            }).join('')}
          </div>
          ${quizState.answered ? `
            <div class="card" style="margin-top:10px;background:rgba(212,175,55,.1);border-color:var(--gold,#d4af37)">
              <b>${quizState.picked === qObj.a ? '✅ إجابة صحيحة!' : '❌ إجابة غير صحيحة'}</b>
              <div style="margin-top:4px;font-size:14.5px">${esc(qObj.exp)}</div>
            </div>
            <div class="row" style="margin-top:10px;justify-content:flex-end">
              <button class="btn gold" data-action="quiz-next">${quizState.idx + 1 === quizState.list.length ? '🏆 عرض النتيجة' : 'السؤال التالي ‹'}</button>
            </div>` : ''}
        </div>`,
    };
  };

  Actions['quiz-start'] = (t) => startQuiz(t.dataset.cat || 'all');
  Actions['quiz-reset'] = () => { quizState = null; route(); };
  Actions['quiz-ans'] = (t) => {
    if (!quizState || quizState.answered) return;
    const picked = Number(t.dataset.i);
    quizState.answered = true;
    quizState.picked = picked;
    if (picked === quizState.list[quizState.idx].a) quizState.score++;
    route();
  };
  Actions['quiz-next'] = () => {
    if (!quizState) return;
    quizState.idx++;
    quizState.answered = false;
    quizState.picked = -1;
    route();
  };
  Actions['quiz-share'] = (t) => {
    openCardDesigner(`حصلت على ${t.dataset.sc} من ${t.dataset.tot} في المسابقة القبطية التفاعلية! 🏆`, 'اختبر معلوماتك الكنسية على تطبيق رفيقي');
  };

  /* ============================================================
     صفحة مصمّم الكروت المستقلة (#/card)
     ============================================================ */
  Views.card = () => ({
    title: 'مصمّم كروت الآيات والأقوال',
    html: `
      <div class="card" style="text-align:center">
        <div style="font-size:40px">🖼️</div>
        <h2 style="margin:6px 0">مصمّم كروت الآيات والأقوال الأبوية</h2>
        <p class="muted">اصنع كارتاً أنيقاً لمشاركته على حالة الواتساب أو فيسبوك بدون إنترنت، أو اضغط زر «🖼️ كارت» بجانب أي آية في الكتاب المقدس.</p>
        <button class="btn gold" data-action="open-blank-card">✨ ابدأ تصميم كارت جديد</button>
      </div>`,
  });
  Actions['open-blank-card'] = () => openCardDesigner('الرب راعيّ فلا يعوزني شيء', 'مزمور ٢٣: ١');

  /* ============================================================
     الربط التلقائي الذكي في كل صفحات التطبيق (بدون تعديل ملفات الواجهات!)
     ============================================================ */
  function enhanceCurrentPage() {
    const hash = location.hash || '#/home';

    // 1. Inject «📺 عرض» (Data Show) button next to every Speak button across Hymns, Liturgy, Bible, Tasbeha, Prayers!
    document.querySelectorAll('button[data-action="speak"][data-target]').forEach(btn => {
      if (btn.dataset.projAdded) return;
      btn.dataset.projAdded = '1';
      const pb = document.createElement('button');
      pb.type = 'button';
      pb.className = 'btn ghost sm';
      pb.textContent = '📺 عرض';
      pb.title = 'عرض النص بشاشة كاملة على الداتا شو أو الشاشة الكبيرة';
      pb.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const target = document.querySelector(btn.dataset.target);
        if (!target) return;
        const clone = target.cloneNode(true);
        clone.querySelectorAll('.pin-tag, button, select').forEach(n => n.remove());
        // Try to find nearest heading or summary for title
        let title = document.title || CHURCH_FOOTER;
        const det = btn.closest('details');
        if (det && det.querySelector('summary')) {
          title = det.querySelector('summary').innerText.trim();
        } else {
          const card = btn.closest('.card');
          const h = card && card.querySelector('h2, h3');
          if (h) title = h.innerText.trim();
        }
        openProjector(title, clone.innerText || clone.textContent || '');
      };
      btn.insertAdjacentElement('afterend', pb);
    });

    // 2. Inject «🖼️ كارت» button inside Bible verse selection bars (#verse-bar and #dc-verse-bar)
    const vBarRow = document.querySelector('#verse-bar .row');
    if (vBarRow && !vBarRow.querySelector('#pro-vb-card')) {
      const cb = document.createElement('button');
      cb.type = 'button';
      cb.id = 'pro-vb-card';
      cb.className = 'btn ghost sm';
      cb.textContent = '🖼️ كارت';
      cb.onclick = () => {
        const sel = document.querySelector('#chap-body .v.sel-v');
        if (!sel) { if (typeof toast === 'function') toast('اختر آية أولاً'); return; }
        const ref = document.getElementById('vb-ref')?.textContent || '';
        const clone = sel.cloneNode(true);
        clone.querySelectorAll('.vn, .pin-tag').forEach(n => n.remove());
        openCardDesigner(clone.innerText.trim(), ref);
      };
      vBarRow.appendChild(cb);
    }

    const dcBarRow = document.querySelector('#dc-verse-bar .row');
    if (dcBarRow && !dcBarRow.querySelector('#pro-dc-card')) {
      const cb = document.createElement('button');
      cb.type = 'button';
      cb.id = 'pro-dc-card';
      cb.className = 'btn ghost sm';
      cb.textContent = '🖼️ كارت';
      cb.onclick = () => {
        const sel = document.querySelector('#dc-chap-body .v.sel-v');
        if (!sel) return;
        const ref = document.getElementById('dc-vb-ref')?.textContent || '';
        const clone = sel.cloneNode(true);
        clone.querySelectorAll('.vn, .pin-tag').forEach(n => n.remove());
        openCardDesigner(clone.innerText.trim(), ref);
      };
      dcBarRow.appendChild(cb);
    }

    // 3. On Home page: add the 4 new tiles into .grid.g4 + «🖼️ كارت» next to Verse of Day & Quote of Day
    if (hash === '' || hash === '#' || hash === '#/' || hash.startsWith('#/home')) {
      const g4 = document.querySelector('.grid.g4');
      if (g4 && !g4.querySelector('a[href="#/birthday"]')) {
        const newTiles = [
          ['birthday',   '🕊️', 'قدّيسو ميلادك',      'اعرف شفعاء يوم ميلادك القبطي'],
          ['confession', '🔒', 'الاعتراف وقائمة الصلاة', 'فحص ضمير + مرضى وراقدين'],
          ['quiz',       '🎯', 'المسابقة الكنسية',    'أسئلة تفاعلية للشباب والأطفال'],
          ['card',       '🖼️', 'مصمّم كروت الآيات',  'كروت جاهزة لحالة الواتساب'],
        ];
        newTiles.forEach(([id, ic, t, s]) => {
          const a = document.createElement('a');
          a.className = 'tile';
          a.href = '#/' + id;
          a.innerHTML = `<span class="ic">${ic}</span><b>${t}</b><small>${s}</small>`;
          g4.appendChild(a);
        });
      }

      // Add «🖼️ كارت» button to every .verse card on home (آية اليوم + قول أبوي لليوم)
      document.querySelectorAll('.card .verse').forEach((vEl, idx) => {
        const card = vEl.closest('.card');
        if (!card || card.querySelector('.pro-home-card-btn')) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn ghost sm pro-home-card-btn';
        btn.textContent = '🖼️ صمّم كارت';
        btn.style.marginTop = '6px';
        btn.onclick = () => {
          const sm = vEl.querySelector('small');
          const ref = sm ? sm.innerText.replace(/^[—\-\s]+/, '').trim() : '';
          const clone = vEl.cloneNode(true);
          clone.querySelectorAll('small').forEach(n => n.remove());
          const txt = clone.innerText.replace(/^[«"\s]+|[»"\s]+$/g, '').trim();
          openCardDesigner(txt, ref);
        };
        const row = card.querySelector('.row');
        if (row) row.appendChild(btn);
        else card.appendChild(btn);
      });
    }
  }

  // Inject links into the exact sidebar menu list (above footer, matching existing link styles)
  function injectSidebarLinks() {
    if (document.querySelector('a.pro-nav-link[href="#/quiz"]')) return;
    const sidebar = document.querySelector('aside, .sidebar, nav');
    if (!sidebar) return;
    const navContainer = sidebar.querySelector('nav') || sidebar;
    const existingLinks = navContainer.querySelectorAll('a[href^="#/"]');
    if (!existingLinks.length) return;
    const lastLink = existingLinks[existingLinks.length - 1];
    const parent = lastLink.parentNode;
    const linkClass = (lastLink.className || '').replace(/\b(on|active)\b/g, '').trim();

    const existingGroupHdr = parent.querySelector('.nav-group, .menu-label, .sec-lbl, small, h4');
    if (existingGroupHdr && !parent.querySelector('.pro-nav-hdr')) {
      const hdr = existingGroupHdr.cloneNode(false);
      hdr.className = (existingGroupHdr.className || '') + ' pro-nav-hdr';
      hdr.textContent = 'ميزات إضافية';
      lastLink.insertAdjacentElement('afterend', hdr);
    }

    const anchorEl = parent.querySelector('.pro-nav-hdr') || lastLink;
    const items = [
      ['#/birthday',   '🕊️', 'قدّيسو يوم ميلادك'],
      ['#/quiz',       '🎯', 'المسابقة الكنسية'],
      ['#/confession', '🔒', 'الاعتراف وقائمة الصلاة'],
      ['#/card',       '🖼️', 'مصمّم كروت الآيات'],
    ];

    let cursor = anchorEl;
    items.forEach(([href, ic, label]) => {
      const a = document.createElement('a');
      a.href = href;
      a.className = (linkClass ? linkClass + ' ' : '') + 'pro-nav-link';
      a.innerHTML = `<span class="ic">${ic}</span><span>${label}</span>`;
      cursor.insertAdjacentElement('afterend', a);
      cursor = a;
    });
  }

  // Observe view container updates so enhancements apply immediately after every route()
  let enhTimer = null;
  let isEnhancing = false;
  function scheduleEnhance() {
    if (isEnhancing) return;
    clearTimeout(enhTimer);
    enhTimer = setTimeout(() => {
      isEnhancing = true;
      try {
        injectSidebarLinks();
        enhanceCurrentPage();
      } finally {
        isEnhancing = false;
      }
    }, 35);
  }

  // Run immediately if DOM is already ready, plus on DOMContentLoaded, load, and hashchange
  scheduleEnhance();
  document.addEventListener('DOMContentLoaded', scheduleEnhance);
  window.addEventListener('hashchange', scheduleEnhance);
  window.addEventListener('load', () => {
    scheduleEnhance();
    const target = document.getElementById('view') || document.querySelector('main') || document.body;
    if (target && typeof MutationObserver !== 'undefined') {
      const obs = new MutationObserver(scheduleEnhance);
      obs.observe(target, { childList: true, subtree: true });
    }
  });
})();
