/* ============================================================================
   js/ai-card-studio.js — «✨ استوديو كروت التهنئة العصري» (Rafiqi v14)
   Instagram / Editorial Quality • Film Grain • Mesh Gradients • Workers AI + Gemini
   ============================================================================ */
(function () {
  'use strict';

  var WORKER_BASE = 'https://khawaled-ai.afraymnashaat842.workers.dev';
  var CARD_AI_URL = WORKER_BASE + '/card-ai';
  var SENDER_STORAGE_KEY = 'rafiqi_ai_card_sender_v1';
  var COOLDOWN_STORAGE_KEY = 'rafiqi_ai_card_cd_until';
  var SIG_PREF_KEY = 'rafiqi_ai_card_sig_on_v1';
  var COOLDOWN_MS = 8000;
  var DEFAULT_OCCASION = 'عيد الميلاد المجيد ٢٠٢٧';

  var FORMATS = {
    post:  { id: 'post',  label: '📱 بوست (4:5)',  w: 1080, h: 1350, ratio: '4 / 5' },
    story: { id: 'story', label: '📲 ستوري (9:16)', w: 1080, h: 1920, ratio: '9 / 16' }
  };

  var LAYOUTS = [
    { id: 'editorial', label: '✦ Editorial Minimal', desc: 'بسيط وجريء' },
    { id: 'glass',     label: '◈ Glass Card',        desc: 'بطاقة زجاجية' },
    { id: 'magazine',  label: '▣ Magazine',          desc: 'مجلة كلاسيك مودرن' }
  ];

  var BG_STYLES = [
    {
      id: 'editorial-dark',
      label: '🖤 فخم مينيمال',
      tone: 'dark',
      preview: 'radial-gradient(circle at 25% 20%, #3a3442, #141218 58%, #0a090d)',
      promptHint: 'فخم مينيمال داكن مع إضاءة دافئة خافتة ومساحات هادئة ناعمة',
      mesh: { base: '#0c0b0f', blobs: [['18%','22%','rgba(116,96,128,0.42)',0.62],['82%','76%','rgba(182,138,76,0.28)',0.58],['50%','52%','rgba(44,36,52,0.48)',0.7]] }
    },
    {
      id: 'cozy-winter',
      label: '✨ أضواء شتوية دافئة',
      tone: 'dark',
      preview: 'radial-gradient(circle at 72% 18%, #6d261e, #1b3629 58%, #0a1410)',
      promptHint: 'أضواء شتوية دافئة وبوكيه ذهبي ناعم في ليل صنوبري هادئ',
      mesh: { base: '#0b1411', blobs: [['20%','24%','rgba(168,52,48,0.44)',0.58],['80%','18%','rgba(232,184,92,0.34)',0.50],['56%','82%','rgba(24,78,56,0.52)',0.65]] }
    },
    {
      id: 'warm-cream',
      label: '🤍 كريمي عصري',
      tone: 'light',
      preview: 'radial-gradient(circle at 25% 20%, #fffdf8, #f2e5d3 60%, #e4d1ba)',
      promptHint: 'خلفية كريمية عصرية بملمس كتان ناعم وظلال شمس دافئة هادئة',
      mesh: { base: '#f5ede0', blobs: [['22%','18%','rgba(255,252,245,0.92)',0.62],['84%','28%','rgba(224,189,150,0.46)',0.58],['36%','86%','rgba(214,175,160,0.36)',0.64]] }
    },
    {
      id: 'glass-aurora',
      label: '🌌 شفق ليلي حالم',
      tone: 'dark',
      preview: 'radial-gradient(circle at 30% 25%, #2f4d88, #24194b 55%, #090b1a)',
      promptHint: 'شفق ليلي حالم بتدرّجات نيلية وبنفسجية وفيروزية ناعمة وزجاجية',
      mesh: { base: '#090b18', blobs: [['18%','26%','rgba(58,128,186,0.44)',0.58],['78%','22%','rgba(128,74,184,0.42)',0.55],['52%','80%','rgba(38,158,162,0.28)',0.62]] }
    },
    {
      id: 'warm-watercolor',
      label: '🎨 ألوان مائية هادئة',
      tone: 'light',
      preview: 'radial-gradient(circle at 22% 24%, #fce7dc, #f4eee7 55%, #dfe8e6)',
      promptHint: 'ضربات ألوان مائية باستيل دافئة بين العاجي والخوخي والرمادي المريمي',
      mesh: { base: '#f7f2ec', blobs: [['20%','24%','rgba(242,190,168,0.48)',0.58],['80%','30%','rgba(182,212,208,0.46)',0.56],['48%','86%','rgba(232,208,166,0.44)',0.60]] }
    },
    {
      id: 'neo-coptic',
      label: '✝️ قبطي مودرن',
      tone: 'dark',
      preview: 'radial-gradient(circle at 28% 20%, #7d1d3a, #3a0c1c 56%, #14060b)',
      promptHint: 'جمال قبطي مودرن بمخملي عنابي عميق وتوهج معماري ذهبي رقيق وبسيط',
      mesh: { base: '#16060b', blobs: [['24%','20%','rgba(146,32,64,0.52)',0.62],['78%','72%','rgba(218,170,74,0.28)',0.52],['50%','48%','rgba(86,18,40,0.44)',0.68]] }
    }
  ];

  var RELATIONS = ['لأبونا', 'لأسرتي', 'لأمي أو أبي', 'لصاحبي', 'لشخص غالي', 'للجميع'];
  var TEXT_STYLES = ['مصري طبيعي وقريب', 'شيك ومختصر', 'دافي من القلب', 'وقور وكنسي'];

  var OFFLINE_GREETINGS = [
    { label: '✨ مصري شيك', text: 'كل سنة وإنت طيب وبخير يا رب. عيد ميلاد مجيد عليك وعلى كل اللي بتحبهم، والسنة الجديدة تكون كلها هدوء وضحك وستر وبركة من عند ربنا.' },
    { label: '❤️ لأمي أو أبي', text: 'كل سنة وإنت أغلى نعمة في حياتنا. ربنا يديمك لينا بصحة وراحة بال، ويملأ بيتنا دايماً ببركتك وضحكتك. عيد ميلاد مجيد يا حبيبي.' },
    { label: '🏠 لأسرتي', text: 'يا أغلى ناس في الدنيا، عيد ميلاد مجيد علينا كلنا. ربنا يخليكم لبعض ويديم اللمة الحلوة والسلام في بيتنا سنة ورا سنة.' },
    { label: '🤝 لصاحبي', text: 'كل سنة وإنت طيب يا صاحبي! أتمنالك عيد حلو وسنة جديدة مليانة خطوات ناجحة، وناس طيبة، وسلام يفضل في قلبك على طول.' },
    { label: '🤍 لشخص غالي', text: 'في وسط زحمة الأيام، حبيت أقولك كل سنة وإنت بخير وفرحان. عيد ميلاد مجيد عليك، ودايماً ربنا مسهّل لك طريقك ومطمن قلبك.' },
    { label: '✝️ لأبونا', text: 'قدس أبونا الغالي، كل سنة وقدسك بألف خير وصحة. ربنا يبارك خدمتك الحلوة ويفرح قلبك بشعبك، واذكرنا دايماً في صلواتك.' },
    { label: '💬 ستوري قصير', text: 'عيد ميلاد مجيد وسنة جديدة أهدى وأحلى لينا كلنا ✨' },
    { label: '🕊 وقور وكنسي', text: 'المجد لله في الأعالي، وعلى الأرض السلام وبالناس المسرة. ميلاد مجيد مبارك يملأ قلوبكم وبيوتكم بنور المسيح وفرحه الدائم.' }
  ];

  function escHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function showToastMsg(msg) {
    if (typeof window.toast === 'function') {
      try { window.toast(msg); return; } catch (e) {}
    }
    var t = document.getElementById('toast');
    if (t) {
      t.textContent = msg;
      t.classList.add('show');
      clearTimeout(t._acsTimer);
      t._acsTimer = setTimeout(function () { t.classList.remove('show'); }, 3200);
    }
  }

  function readSender() {
    try { return localStorage.getItem(SENDER_STORAGE_KEY) || ''; } catch (e) { return ''; }
  }
  function saveSender(val) {
    try { localStorage.setItem(SENDER_STORAGE_KEY, String(val || '').trim()); } catch (e) {}
  }
  function readSigPref() {
    try { return localStorage.getItem(SIG_PREF_KEY) !== 'off'; } catch (e) { return true; }
  }
  function saveSigPref(on) {
    try { localStorage.setItem(SIG_PREF_KEY, on ? 'on' : 'off'); } catch (e) {}
  }

  var memCooldownUntil = 0;
  function getCooldownUntil() {
    var stored = 0;
    try { stored = parseInt(sessionStorage.getItem(COOLDOWN_STORAGE_KEY) || '0', 10) || 0; } catch (e) {}
    return Math.max(memCooldownUntil, stored);
  }
  function setCooldown(ms) {
    var until = Date.now() + ms;
    memCooldownUntil = until;
    try { sessionStorage.setItem(COOLDOWN_STORAGE_KEY, String(until)); } catch (e) {}
    return until;
  }

  var state = {
    formatId: 'post',
    layoutId: 'editorial',
    styleId: 'cozy-winter',
    bgPrompt: BG_STYLES[1].promptHint,
    aiBgImg: null,
    aiBgTone: 'dark',
    aiBgSource: '',
    relation: RELATIONS[1],
    recipient: '',
    textStyle: TEXT_STYLES[0],
    occasion: DEFAULT_OCCASION,
    greeting: OFFLINE_GREETINGS[0].text,
    aiOptions: [],
    sender: readSender(),
    showSignature: readSigPref(),
    loadingBg: false,
    loadingText: false
  };

  function getActiveStyle() {
    for (var i = 0; i < BG_STYLES.length; i++) {
      if (BG_STYLES[i].id === state.styleId) return BG_STYLES[i];
    }
    return BG_STYLES[0];
  }

  function getActiveFormat() {
    return FORMATS[state.formatId] || FORMATS.post;
  }

  /* ---------- Film Grain (ملمس فوتوغرافي ناعم جداً) ---------- */
  var grainPatternCanvas = null;
  function getGrainTile() {
    if (grainPatternCanvas) return grainPatternCanvas;
    var c = document.createElement('canvas');
    c.width = 160;
    c.height = 160;
    var g = c.getContext('2d');
    if (g) {
      var img = g.createImageData(160, 160);
      var d = img.data;
      for (var i = 0; i < d.length; i += 4) {
        var v = (Math.random() * 255) | 0;
        d[i] = v; d[i + 1] = v; d[i + 2] = v; d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    }
    grainPatternCanvas = c;
    return c;
  }

  function roundedRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function drawMeshBackdrop(ctx, W, H, styleObj) {
    var m = styleObj.mesh;
    ctx.fillStyle = m.base;
    ctx.fillRect(0, 0, W, H);

    var maxDim = Math.max(W, H);
    m.blobs.forEach(function (b) {
      var cx = (parseFloat(b[0]) / 100) * W;
      var cy = (parseFloat(b[1]) / 100) * H;
      var col = b[2];
      var rad = b[3] * maxDim;
      var gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      gr.addColorStop(0, col);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, W, H);
    });

    // إضاءة زجاجية رقيقة جداً في الأعلى (بدون إطارات قديمة!)
    if (styleObj.id === 'glass-aurora' || styleObj.id === 'cozy-winter') {
      var orb = ctx.createRadialGradient(W * 0.78, H * 0.14, 10, W * 0.78, H * 0.14, W * 0.42);
      orb.addColorStop(0, 'rgba(255,244,210,0.16)');
      orb.addColorStop(1, 'rgba(255,244,210,0)');
      ctx.fillStyle = orb;
      ctx.fillRect(0, 0, W, H);
    }
    if (styleObj.id === 'neo-coptic') {
      ctx.save();
      ctx.strokeStyle = 'rgba(244, 212, 128, 0.14)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W / 2, H * 0.11);
      ctx.lineTo(W / 2, H * 0.21);
      ctx.moveTo(W / 2 - 42, H * 0.155);
      ctx.lineTo(W / 2 + 42, H * 0.155);
      ctx.stroke();
      ctx.restore();
    }
  }

  function wrapRtlLines(ctx, text, maxW) {
    var paragraphs = String(text || '').replace(/\r/g, '').split('\n');
    var lines = [];
    paragraphs.forEach(function (para) {
      var trimmed = para.trim();
      if (!trimmed) { lines.push(''); return; }
      var words = trimmed.split(/\s+/);
      var current = '';
      words.forEach(function (word) {
        var candidate = current ? (current + ' ' + word) : word;
        if (ctx.measureText(candidate).width <= maxW) {
          current = candidate;
          return;
        }
        if (current) { lines.push(current); current = ''; }
        if (ctx.measureText(word).width <= maxW) {
          current = word;
        } else {
          var chunk = '';
          for (var i = 0; i < word.length; i++) {
            var nextChunk = chunk + word[i];
            if (ctx.measureText(nextChunk).width <= maxW) chunk = nextChunk;
            else { if (chunk) lines.push(chunk); chunk = word[i]; }
          }
          current = chunk;
        }
      });
      if (current) lines.push(current);
    });
    while (lines.length && lines[lines.length - 1] === '') lines.pop();
    while (lines.length && lines[0] === '') lines.shift();
    return lines.length ? lines : [''];
  }

  function fitSingleLine(ctx, text, maxW, startSize, minSize, family, weight) {
    var sz = startSize;
    while (sz >= minSize) {
      ctx.font = weight + ' ' + sz + 'px ' + family;
      if (ctx.measureText(text).width <= maxW) break;
      sz -= 2;
    }
    return sz;
  }

  var fontReadyPromise = null;
  function waitForFonts() {
    if (!document.fonts || !document.fonts.ready) return Promise.resolve();
    if (!fontReadyPromise) {
      fontReadyPromise = Promise.race([
        document.fonts.ready.catch(function () {}),
        new Promise(function (resolve) { setTimeout(resolve, 1100); })
      ]);
    }
    return fontReadyPromise;
  }

  async function renderCardCanvas(canvas, curState) {
    if (!canvas) return;
    await waitForFonts();

    var fmt = getActiveFormat();
    var W = fmt.w;
    var H = fmt.h;
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;

    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var styleObj = getActiveStyle();
    var hasAiBg = Boolean(curState.aiBgImg && curState.aiBgImg.width > 0);
    var tone = hasAiBg ? (curState.aiBgTone === 'light' ? 'light' : 'dark') : styleObj.tone;

    ctx.clearRect(0, 0, W, H);

    // 1) الخلفية (AI Cover-fit أو Modern Mesh Gradient)
    if (hasAiBg) {
      var img = curState.aiBgImg;
      var sc = Math.max(W / img.width, H / img.height);
      var dw = img.width * sc;
      var dh = img.height * sc;
      ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    } else {
      drawMeshBackdrop(ctx, W, H, styleObj);
    }

    // 2) لمسة Film Grain فوتوغرافية ناعمة جداً
    try {
      var pat = ctx.createPattern(getGrainTile(), 'repeat');
      if (pat) {
        ctx.save();
        ctx.globalAlpha = tone === 'light' ? 0.032 : 0.048;
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
    } catch (e) {}

    var isLight = tone === 'light';
    var sansFont = '"Cairo", "Tajawal", "Segoe UI", Tahoma, sans-serif';
    var serifFont = '"Amiri", "Traditional Arabic", "Cairo", serif';

    var inkPrimary = isLight ? '#1f1816' : '#f8f5ef';
    var inkMuted = isLight ? 'rgba(31,24,22,0.68)' : 'rgba(248,245,239,0.78)';
    var inkAccent = isLight ? '#6e1d30' : '#f2d38a';
    var hairline = isLight ? 'rgba(31,24,22,0.18)' : 'rgba(255,255,255,0.22)';
    var sigColor = isLight ? 'rgba(31,24,22,0.38)' : 'rgba(255,255,255,0.38)';

    var occText = (curState.occasion || '').trim() || DEFAULT_OCCASION;
    var greetingText = (curState.greeting || '').trim() || OFFLINE_GREETINGS[0].text;
    var senderText = (curState.sender || '').trim();
    var padX = 96;
    var isStory = fmt.id === 'story';

    ctx.direction = 'rtl';
    ctx.textBaseline = 'middle';

    if (curState.layoutId === 'editorial') {
      /* === قالب 1: Editorial Minimal === */
      var scrimG = ctx.createLinearGradient(0, 0, 0, H);
      if (isLight) {
        scrimG.addColorStop(0, 'rgba(252,248,242,0.12)');
        scrimG.addColorStop(0.38, 'rgba(252,248,242,0.58)');
        scrimG.addColorStop(1, 'rgba(246,238,226,0.86)');
      } else {
        scrimG.addColorStop(0, 'rgba(10,10,14,0.16)');
        scrimG.addColorStop(0.38, 'rgba(10,10,14,0.54)');
        scrimG.addColorStop(1, 'rgba(8,8,12,0.86)');
      }
      ctx.fillStyle = scrimG;
      ctx.fillRect(0, 0, W, H);

      var kickerY = isStory ? 410 : 250;
      ctx.textAlign = 'right';
      ctx.fillStyle = inkAccent;
      var kSize = fitSingleLine(ctx, occText, W - padX * 2, 34, 22, sansFont, '700');
      ctx.font = '700 ' + kSize + 'px ' + sansFont;
      ctx.fillText('✝  ' + occText, W - padX, kickerY);

      // خط رفيع عصري تحت العنوان
      ctx.fillStyle = inkAccent;
      ctx.fillRect(W - padX - 88, kickerY + 38, 88, 3);

      var topG = kickerY + 95;
      var botG = H - (senderText ? (isStory ? 350 : 250) : (isStory ? 260 : 180));
      var maxW = W - padX * 2;
      var availH = botG - topG;

      var fSz = greetingText.length > 180 ? 44 : (greetingText.length > 100 ? 52 : 60);
      var lines = [];
      var lh = fSz * 1.66;
      while (fSz >= 28) {
        ctx.font = '600 ' + fSz + 'px ' + sansFont;
        lines = wrapRtlLines(ctx, greetingText, maxW);
        lh = fSz * 1.66;
        if (lines.length * lh <= availH) break;
        fSz -= 2;
      }
      var blockH = lines.length * lh;
      var startY = topG + (availH - blockH) * 0.45 + lh / 2;

      ctx.save();
      if (!isLight) { ctx.shadowColor = 'rgba(0,0,0,0.38)'; ctx.shadowBlur = 16; }
      ctx.fillStyle = inkPrimary;
      ctx.font = '600 ' + fSz + 'px ' + sansFont;
      lines.forEach(function (ln, idx) {
        if (ln) ctx.fillText(ln, W - padX, startY + idx * lh);
      });
      ctx.restore();

      if (senderText) {
        var lineY = H - (isStory ? 268 : 196);
        ctx.strokeStyle = hairline;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(padX, lineY);
        ctx.lineTo(W - padX, lineY);
        ctx.stroke();

        ctx.fillStyle = inkMuted;
        var sSz = fitSingleLine(ctx, senderText, maxW, 34, 22, sansFont, '700');
        ctx.font = '700 ' + sSz + 'px ' + sansFont;
        ctx.fillText('— ' + senderText, W - padX, lineY + 52);
      }

    } else if (curState.layoutId === 'glass') {
      /* === قالب 2: Glass Card (بطاقة زجاجية عصرية) === */
      var gx = 78;
      var gw = W - gx * 2;
      var gh = isStory ? 1160 : 940;
      var gy = Math.round((H - gh) / 2);

      ctx.save();
      roundedRectPath(ctx, gx, gy, gw, gh, 38);
      if (isLight) {
        ctx.fillStyle = 'rgba(255, 252, 247, 0.74)';
      } else {
        ctx.fillStyle = 'rgba(18, 18, 24, 0.48)';
      }
      ctx.shadowColor = isLight ? 'rgba(40, 26, 16, 0.14)' : 'rgba(0, 0, 0, 0.36)';
      ctx.shadowBlur = 44;
      ctx.shadowOffsetY = 18;
      ctx.fill();
      ctx.shadowBlur = 0;

      // حد زجاجي رفيع جداً
      ctx.strokeStyle = isLight ? 'rgba(36, 24, 20, 0.12)' : 'rgba(255, 255, 255, 0.24)';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // لمعة زجاجية علوية ناعمة
      var shine = ctx.createLinearGradient(0, gy, 0, gy + 180);
      shine.addColorStop(0, isLight ? 'rgba(255,255,255,0.46)' : 'rgba(255,255,255,0.10)');
      shine.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = shine;
      ctx.fill();
      ctx.restore();

      ctx.textAlign = 'center';
      // micro-pill للمناسبة
      ctx.font = '700 26px ' + sansFont;
      var pillW = Math.min(gw - 100, ctx.measureText(occText).width + 64);
      var pillH = 54;
      var pillY = gy + 74;
      ctx.save();
      roundedRectPath(ctx, (W - pillW) / 2, pillY, pillW, pillH, 27);
      ctx.fillStyle = isLight ? 'rgba(110, 29, 48, 0.09)' : 'rgba(255, 255, 255, 0.11)';
      ctx.fill();
      ctx.strokeStyle = isLight ? 'rgba(110, 29, 48, 0.22)' : 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = inkAccent;
      var oSz = fitSingleLine(ctx, occText, pillW - 36, 26, 20, sansFont, '700');
      ctx.font = '700 ' + oSz + 'px ' + sansFont;
      ctx.fillText(occText, W / 2, pillY + pillH / 2 + 1);

      var gTop = pillY + pillH + 54;
      var gBot = gy + gh - (senderText ? 156 : 86);
      var gMaxW = gw - 120;
      var gAvailH = gBot - gTop;

      var gf = greetingText.length > 180 ? 40 : (greetingText.length > 100 ? 48 : 54);
      var gLines = [];
      var gLh = gf * 1.68;
      while (gf >= 26) {
        ctx.font = '600 ' + gf + 'px ' + sansFont;
        gLines = wrapRtlLines(ctx, greetingText, gMaxW);
        gLh = gf * 1.68;
        if (gLines.length * gLh <= gAvailH) break;
        gf -= 2;
      }
      var gStartY = gTop + (gAvailH - gLines.length * gLh) / 2 + gLh / 2;
      ctx.fillStyle = inkPrimary;
      ctx.font = '600 ' + gf + 'px ' + sansFont;
      gLines.forEach(function (ln, idx) {
        if (ln) ctx.fillText(ln, W / 2, gStartY + idx * gLh);
      });

      if (senderText) {
        ctx.strokeStyle = hairline;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(W / 2 - 70, gy + gh - 124);
        ctx.lineTo(W / 2 + 70, gy + gh - 124);
        ctx.stroke();

        ctx.fillStyle = inkMuted;
        var gs = fitSingleLine(ctx, senderText, gMaxW, 30, 20, sansFont, '700');
        ctx.font = '700 ' + gs + 'px ' + sansFont;
        ctx.fillText(senderText, W / 2, gy + gh - 78);
      }

    } else {
      /* === قالب 3: Magazine / Classic Modern === */
      var mScrim = ctx.createLinearGradient(0, 0, 0, H);
      if (isLight) {
        mScrim.addColorStop(0, 'rgba(255,251,244,0.36)');
        mScrim.addColorStop(0.5, 'rgba(255,251,244,0.68)');
        mScrim.addColorStop(1, 'rgba(255,251,244,0.44)');
      } else {
        mScrim.addColorStop(0, 'rgba(10,10,14,0.36)');
        mScrim.addColorStop(0.5, 'rgba(10,10,14,0.68)');
        mScrim.addColorStop(1, 'rgba(10,10,14,0.48)');
      }
      ctx.fillStyle = mScrim;
      ctx.fillRect(0, 0, W, H);

      ctx.textAlign = 'center';
      var topBadgeY = isStory ? 340 : 210;
      ctx.fillStyle = inkAccent;
      var mbSz = fitSingleLine(ctx, occText, W - 220, 30, 20, sansFont, '700');
      ctx.font = '700 ' + mbSz + 'px ' + sansFont;
      ctx.fillText('✝   ' + occText + '   ✝', W / 2, topBadgeY);

      ctx.strokeStyle = hairline;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(W * 0.36, topBadgeY + 42);
      ctx.lineTo(W * 0.64, topBadgeY + 42);
      ctx.stroke();

      var mTop = topBadgeY + 90;
      var mBot = H - (senderText ? (isStory ? 360 : 240) : (isStory ? 260 : 170));
      var mMaxW = W - 210;
      var mAvailH = mBot - mTop;

      var mf = greetingText.length > 180 ? 46 : (greetingText.length > 100 ? 56 : 64);
      var mLines = [];
      var mLh = mf * 1.62;
      while (mf >= 28) {
        ctx.font = '700 ' + mf + 'px ' + serifFont;
        mLines = wrapRtlLines(ctx, greetingText, mMaxW);
        mLh = mf * 1.62;
        if (mLines.length * mLh <= mAvailH) break;
        mf -= 2;
      }
      var mStartY = mTop + (mAvailH - mLines.length * mLh) / 2 + mLh / 2;

      ctx.save();
      if (!isLight) { ctx.shadowColor = 'rgba(0,0,0,0.42)'; ctx.shadowBlur = 14; }
      ctx.fillStyle = inkPrimary;
      ctx.font = '700 ' + mf + 'px ' + serifFont;
      mLines.forEach(function (ln, idx) {
        if (ln) ctx.fillText(ln, W / 2, mStartY + idx * mLh);
      });
      ctx.restore();

      if (senderText) {
        ctx.fillStyle = inkMuted;
        var ms = fitSingleLine(ctx, senderText, mMaxW, 34, 22, serifFont, '700');
        ctx.font = '700 ' + ms + 'px ' + serifFont;
        ctx.fillText('— ' + senderText, W / 2, H - (isStory ? 275 : 175));
      }
    }

    // 3) توقيع هادئ وراقٍ في الأسفل مع خيار إخفائه
    if (curState.showSignature) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.direction = 'ltr';
      ctx.fillStyle = sigColor;
      ctx.font = '600 22px ' + sansFont;
      ctx.fillText('Rafiqi • رفيقي', W / 2, H - (isStory ? 96 : 60));
      ctx.restore();
    }
  }

  /* ---------- استدعاء Cloudflare Worker بدون أي إخفاء صامت للأخطاء ---------- */
  async function postCardAi(payload, timeoutMs) {
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, timeoutMs) : null;
    try {
      var res = await fetch(CARD_AI_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: ctrl ? ctrl.signal : undefined
      });
      var rawText = await res.text();
      var data = null;
      try { data = JSON.parse(rawText); } catch (e) {}
      if (!res.ok || !data || !data.ok) {
        var code = (data && data.code) ? (' [' + data.code + ']') : (' [HTTP ' + res.status + ']');
        var srvMsg = (data && data.error) ? String(data.error) : (rawText ? rawText.slice(0, 140) : 'استجابة غير متوقعة من السيرفر');
        return { ok: false, status: res.status, code: (data && data.code) || '', error: srvMsg + code };
      }
      return data;
    } catch (e) {
      var isAbort = e && e.name === 'AbortError';
      return {
        ok: false,
        status: 0,
        code: isAbort ? 'TIMEOUT' : 'NETWORK',
        error: isAbort
          ? 'انتهت مهلة الاتصال بالسيرفر [TIMEOUT] — حاول مرة أخرى أو استخدم الخلفيات العصرية الجاهزة.'
          : ('تعذّر الاتصال بالسيرفر [NETWORK]: ' + (e && e.message ? e.message : 'تأكد من الإنترنت'))
      };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function loadImageFromDataUri(dataUri) {
    return new Promise(function (resolve, reject) {
      var im = new Image();
      im.onload = function () { resolve(im); };
      im.onerror = function () { reject(new Error('invalid_image')); };
      im.src = dataUri;
    });
  }

  /* ---------- التنسيقات العصرية ---------- */
  function injectStyles() {
    if (document.getElementById('ai-card-studio-styles')) return;
    var st = document.createElement('style');
    st.id = 'ai-card-studio-styles';
    st.textContent = [
      '#acs-root{direction:rtl;max-width:1080px;margin:0 auto;font-family:inherit;color:var(--ink,#241f1a)}',
      '.acs-hero{background:linear-gradient(135deg,#18141c 0%,#3a1224 58%,#102920 100%);color:#fff8ee;border:1.5px solid rgba(240,210,130,.48);border-radius:20px;padding:15px 17px;margin-bottom:14px;box-shadow:0 10px 28px rgba(0,0,0,.18)}',
      '.acs-hero h2{margin:0 0 3px;font-size:19.5px;font-weight:900;color:#f8dfa0}',
      '.acs-hero p{margin:0;font-size:13.5px;line-height:1.55;color:rgba(255,248,238,.86)}',
      '.acs-grid{display:grid;grid-template-columns:1fr;gap:14px;align-items:start}',
      '@media(min-width:900px){.acs-grid{grid-template-columns:410px 1fr}.acs-preview-col{position:sticky;top:14px}}',
      '.acs-panel{background:var(--card-surface,var(--card,#fffdf8));border:1px solid var(--card-border,var(--line,#e5dccb));border-radius:18px;padding:14px;box-shadow:var(--shadow,0 4px 16px rgba(20,14,10,.06));margin-bottom:12px}',
      '.acs-panel-title{font-size:15.5px;font-weight:900;color:var(--ink,#24141a);margin:0 0 10px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}',
      '.acs-canvas-wrap{position:relative;border-radius:18px;overflow:hidden;border:1px solid rgba(212,175,55,.42);background:#0c0b0f;aspect-ratio:4/5;max-width:400px;margin:0 auto 10px;box-shadow:0 14px 36px rgba(0,0,0,.26);transition:aspect-ratio .22s ease}',
      '.acs-canvas-wrap canvas{display:block;width:100%;height:100%}',
      '.acs-ai-badge{position:absolute;top:10px;right:10px;z-index:2;background:rgba(12,12,16,.72);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border:1px solid rgba(244,212,120,.65);color:#ffe9ad;border-radius:999px;padding:4px 10px;font-size:11.5px;font-weight:800}',
      '.acs-ai-badge[hidden]{display:none !important}',
      '.acs-loading-ov{position:absolute;inset:0;background:rgba(10,10,14,.76);backdrop-filter:blur(6px);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#f8dfa0;text-align:center;padding:18px;font-size:15px;font-weight:800;z-index:3}',
      '.acs-loading-ov[hidden]{display:none !important}',
      '.acs-spinner{width:40px;height:40px;border-radius:50%;border:3.5px solid rgba(248,223,160,.25);border-top-color:#f8dfa0;animation:acsSpin .85s linear infinite}',
      '@keyframes acsSpin{to{transform:rotate(360deg)}}',
      '.acs-seg-row{display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap}',
      '.acs-seg-btn{flex:1 1 auto;appearance:none;border:1.5px solid var(--line,#d8c8a6);background:var(--bg,#f6f1e7);color:var(--ink,#241f1a);border-radius:12px;padding:8px 10px;font-family:inherit;font-size:13px;font-weight:800;cursor:pointer;text-align:center}',
      '.acs-seg-btn.on{background:var(--btn-grad,linear-gradient(135deg,#24141a,#581226));color:#fff6de;border-color:transparent}',
      '.acs-primary-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
      '.acs-btn{appearance:none;border-radius:13px;border:1px solid var(--line,#d8c8a6);background:var(--bg,#f6f1e7);color:var(--ink,#241f1a);font-family:inherit;font-size:14px;font-weight:800;min-height:44px;padding:9px 12px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;text-align:center;line-height:1.3}',
      '.acs-btn:active{transform:scale(.97)}',
      '.acs-btn:disabled{opacity:.6;cursor:not-allowed}',
      '.acs-btn-wa{background:linear-gradient(135deg,#1d8a4b,#126b37);border-color:transparent;color:#fff}',
      '.acs-btn-gold{background:linear-gradient(135deg,#f0cf6b,#c99a1e);border-color:transparent;color:#210810;font-weight:900}',
      '.acs-btn-dark{background:var(--btn-grad,linear-gradient(135deg,#1e1924,#581226));border-color:rgba(240,210,130,.5);color:#fff6de;font-weight:900}',
      '.acs-btn-full{width:100%}',
      '.acs-label{display:block;font-size:13.5px;font-weight:800;margin:10px 0 6px}',
      '.acs-input,.acs-textarea{width:100%;border-radius:12px;border:1.5px solid var(--line,#d4c4a4);background:var(--bg,#fff);color:var(--ink,#241f1a);font-family:inherit;font-size:14.5px;line-height:1.6;padding:10px 12px;box-sizing:border-box}',
      'html[data-theme="dark"] .acs-input,html[data-theme="dark"] .acs-textarea{background:#121319;border-color:rgba(255,255,255,.16);color:#f5efe2}',
      '.acs-style-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:10px}',
      '@media(min-width:560px){.acs-style-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}',
      '.acs-style-pill{appearance:none;border:2px solid transparent;border-radius:13px;padding:10px 8px;min-height:50px;font-family:inherit;font-size:13px;font-weight:800;cursor:pointer;text-align:center;box-shadow:0 3px 10px rgba(0,0,0,.10);transition:transform .12s ease,border-color .15s ease}',
      '.acs-style-pill.on{border-color:#e5c158;box-shadow:0 0 0 3px rgba(229,193,88,.32)}',
      '.acs-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}',
      '.acs-chip{appearance:none;border:1px solid var(--line,#d8c8a6);background:var(--bg,#f6f1e7);color:var(--ink,#241f1a);border-radius:999px;min-height:38px;padding:6px 12px;font-family:inherit;font-size:13px;font-weight:800;cursor:pointer}',
      '.acs-chip.on{background:var(--btn-grad,linear-gradient(135deg,#24141a,#581226));color:#ffeec2;border-color:transparent}',
      '.acs-ai-opts{display:flex;flex-direction:column;gap:7px;margin:9px 0 6px}',
      '.acs-ai-opts[hidden]{display:none !important}',
      '.acs-opt-card{appearance:none;border:1.5px solid var(--line,#d8c8a6);background:rgba(212,175,55,.08);color:var(--ink,#241f1a);border-radius:12px;padding:9px 11px;font-family:inherit;font-size:13px;line-height:1.55;text-align:right;cursor:pointer}',
      '.acs-opt-card.on{border-color:#c99a1e;background:rgba(212,175,55,.18);font-weight:700}',
      '.acs-preset-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:6px}',
      '@media(min-width:560px){.acs-preset-grid{grid-template-columns:repeat(4,minmax(0,1fr))}}',
      '.acs-status{margin-top:8px;padding:9px 11px;border-radius:11px;font-size:13px;font-weight:700;line-height:1.5;word-break:break-word}',
      '.acs-status[hidden]{display:none !important}',
      '.acs-status.ok{background:#e7f6ec;color:#146c35;border:1px solid #a9deb9}',
      '.acs-status.warn{background:#fdf1dc;color:#7a4b00;border:1px solid #e7c687}',
      '.acs-status.err{background:#fde6e8;color:#8b1e2d;border:1px solid #eab0b8}',
      'html[data-theme="dark"] .acs-status.ok{background:#122e1d;color:#98ebb5;border-color:#26633d}',
      'html[data-theme="dark"] .acs-status.warn{background:#332610;color:#ffd98a;border-color:#785a20}',
      'html[data-theme="dark"] .acs-status.err{background:#38141c;color:#ffb4c0;border-color:#7c2a3a}',
      '.acs-sig-row{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;margin-top:10px;cursor:pointer}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function renderAiCardView() {
    injectStyles();
    var fmt = getActiveFormat();

    var html = ''
      + '<div id="acs-root">'
      + '  <div class="acs-hero">'
      + '    <h2>✨ استوديو كروت التهنئة العصري</h2>'
      + '    <p>تصميم Editorial / Glass بمستوى Instagram وStory مع كلام مصري طبيعي و3 خيارات بالذكاء الاصطناعي وخلفيات Mesh وFilm Grain ناعم.</p>'
      + '  </div>'
      + '  <div class="acs-grid">'
      + '    <div class="acs-preview-col">'
      + '      <div class="acs-panel">'
      + '        <div class="acs-seg-row" id="acs-formats">'
      + Object.keys(FORMATS).map(function (k) {
          var f = FORMATS[k];
          return '<button type="button" class="acs-seg-btn' + (state.formatId === f.id ? ' on' : '') + '" data-fmt="' + f.id + '">' + escHtml(f.label) + '</button>';
        }).join('')
      + '        </div>'
      + '        <div class="acs-canvas-wrap" id="acs-canvas-wrap" style="aspect-ratio:' + fmt.ratio + '">'
      + '          <canvas id="acs-canvas" width="' + fmt.w + '" height="' + fmt.h + '" aria-label="معاينة كارت التهنئة"></canvas>'
      + '          <div class="acs-ai-badge" id="acs-ai-badge" ' + (state.aiBgImg ? '' : 'hidden') + '>✨ خلفية مولّدة الآن بالـ AI</div>'
      + '          <div class="acs-loading-ov" id="acs-bg-loading" hidden>'
      + '            <div class="acs-spinner"></div>'
      + '            <div>جاري توليد خلفية فنية بالـ AI...</div>'
      + '          </div>'
      + '        </div>'
      + '        <div class="acs-seg-row" id="acs-layouts">'
      + LAYOUTS.map(function (l) {
          return '<button type="button" class="acs-seg-btn' + (state.layoutId === l.id ? ' on' : '') + '" data-layout="' + l.id + '" title="' + escHtml(l.desc) + '">' + escHtml(l.label) + '</button>';
        }).join('')
      + '        </div>'
      + '        <div class="acs-primary-actions">'
      + '          <button type="button" class="acs-btn acs-btn-wa" id="acs-share-wa">📤 مشاركة واتساب</button>'
      + '          <button type="button" class="acs-btn acs-btn-gold" id="acs-download-hd">⬇️ حفظ HD</button>'
      + '        </div>'
      + '        <label class="acs-sig-row"><input type="checkbox" id="acs-show-sig" ' + (state.showSignature ? 'checked' : '') + '> إظهار التوقيع الهادئ (Rafiqi • رفيقي)</label>'
      + '      </div>'
      + '    </div>'
      + '    <div class="acs-controls-col">'
      + '      <div class="acs-panel">'
      + '        <h3 class="acs-panel-title"><span>🎨 ١. الستايل البصري والخلفية</span><button type="button" class="btn ghost sm" id="acs-reset-mesh" ' + (state.aiBgImg ? '' : 'hidden') + '>استخدم Mesh جاهز</button></h3>'
      + '        <div class="acs-style-grid" id="acs-bg-styles">'
      + BG_STYLES.map(function (s) {
          var active = state.styleId === s.id;
          var txtCol = s.tone === 'light' ? '#241a16' : '#f8f5ef';
          return '<button type="button" class="acs-style-pill' + (active ? ' on' : '') + '" data-style-id="' + escHtml(s.id) + '" style="background:' + s.preview + ';color:' + txtCol + '">' + escHtml(s.label) + '</button>';
        }).join('')
      + '        </div>'
      + '        <label class="acs-label" for="acs-bg-prompt">وصف إضافي للخلفية (اختياري):</label>'
      + '        <textarea id="acs-bg-prompt" class="acs-textarea" rows="2" placeholder="مثلاً: ضوء شموع دافئ، خلفية شتوية ناعمة، شفق ليلي هادئ...">' + escHtml(state.bgPrompt) + '</textarea>'
      + '        <button type="button" class="acs-btn acs-btn-dark acs-btn-full" id="acs-gen-bg" style="margin-top:8px">✨ ولّد خلفية جديدة بالـ AI</button>'
      + '        <div class="acs-status" id="acs-bg-status" hidden></div>'
      + '      </div>'
      + '      <div class="acs-panel">'
      + '        <h3 class="acs-panel-title"><span>💬 ٢. تهنئة بشرية طبيعية</span></h3>'
      + '        <div class="acs-label">بتبعت الكارت لمين؟</div>'
      + '        <div class="acs-chips" id="acs-relations">'
      + RELATIONS.map(function (r) {
          return '<button type="button" class="acs-chip' + (state.relation === r ? ' on' : '') + '" data-rel="' + escHtml(r) + '">' + escHtml(r) + '</button>';
        }).join('')
      + '        </div>'
      + '        <label class="acs-label" for="acs-recipient">الاسم (اختياري):</label>'
      + '        <input type="text" id="acs-recipient" class="acs-input" value="' + escHtml(state.recipient) + '" placeholder="مثال: مينا، تيتا، أبونا بيشوي...">'
      + '        <div class="acs-label">الأسلوب:</div>'
      + '        <div class="acs-chips" id="acs-text-styles">'
      + TEXT_STYLES.map(function (s) {
          return '<button type="button" class="acs-chip' + (state.textStyle === s ? ' on' : '') + '" data-tstyle="' + escHtml(s) + '">' + escHtml(s) + '</button>';
        }).join('')
      + '        </div>'
      + '        <label class="acs-label" for="acs-occasion">المناسبة:</label>'
      + '        <input type="text" id="acs-occasion" class="acs-input" value="' + escHtml(state.occasion) + '" placeholder="عيد الميلاد المجيد ٢٠٢٧">'
      + '        <button type="button" class="acs-btn acs-btn-gold acs-btn-full" id="acs-gen-text" style="margin-top:10px">✨ اكتبلي 3 خيارات تهنئة طبيعية</button>'
      + '        <div class="acs-status" id="acs-text-status" hidden></div>'
      + '        <div class="acs-ai-opts" id="acs-ai-options" hidden></div>'
      + '        <label class="acs-label" for="acs-greeting">نص التهنئة (قابل للتعديل بحرية):</label>'
      + '        <textarea id="acs-greeting" class="acs-textarea" rows="3">' + escHtml(state.greeting) + '</textarea>'
      + '        <div class="acs-label">أو اختار من 8 رسائل بشرية جاهزة أوفلاين:</div>'
      + '        <div class="acs-preset-grid">'
      + OFFLINE_GREETINGS.map(function (g, idx) {
          return '<button type="button" class="acs-btn" style="min-height:40px;font-size:12.5px;padding:6px 8px" data-gr-idx="' + idx + '">' + escHtml(g.label) + '</button>';
        }).join('')
      + '        </div>'
      + '      </div>'
      + '      <div class="acs-panel">'
      + '        <h3 class="acs-panel-title"><span>✍️ ٣. اسم المُرسِل (يُحفظ تلقائياً)</span></h3>'
      + '        <input type="text" id="acs-sender" class="acs-input" value="' + escHtml(state.sender) + '" placeholder="اكتب اسمك أو اسم أسرتك...">'
      + '      </div>'
      + '    </div>'
      + '  </div>'
      + '</div>';

    return {
      title: 'استوديو الكروت',
      html: html,
      after: bindStudioEvents
    };
  }

  function bindStudioEvents() {
    var root = document.getElementById('acs-root');
    if (!root) return;

    var canvas = root.querySelector('#acs-canvas');
    var canvasWrap = root.querySelector('#acs-canvas-wrap');
    var aiBadge = root.querySelector('#acs-ai-badge');
    var bgLoading = root.querySelector('#acs-bg-loading');
    var bgPromptEl = root.querySelector('#acs-bg-prompt');
    var genBgBtn = root.querySelector('#acs-gen-bg');
    var bgStatusEl = root.querySelector('#acs-bg-status');
    var resetMeshBtn = root.querySelector('#acs-reset-mesh');
    var recipientEl = root.querySelector('#acs-recipient');
    var occasionEl = root.querySelector('#acs-occasion');
    var genTextBtn = root.querySelector('#acs-gen-text');
    var textStatusEl = root.querySelector('#acs-text-status');
    var aiOptsEl = root.querySelector('#acs-ai-options');
    var greetingEl = root.querySelector('#acs-greeting');
    var senderEl = root.querySelector('#acs-sender');
    var sigChk = root.querySelector('#acs-show-sig');
    var shareBtn = root.querySelector('#acs-share-wa');
    var dlBtn = root.querySelector('#acs-download-hd');

    var rafId = null;
    function scheduleRedraw() {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(function () {
        rafId = null;
        renderCardCanvas(canvas, state);
      });
    }

    function setStatus(el, kind, msg) {
      if (!el) return;
      if (!msg) { el.hidden = true; el.textContent = ''; return; }
      el.className = 'acs-status ' + kind;
      el.textContent = msg;
      el.hidden = false;
    }

    function syncAiBadge() {
      if (aiBadge) {
        var show = Boolean(state.aiBgImg && (state.aiBgSource === 'workers-ai' || state.aiBgSource));
        aiBadge.hidden = !show;
        if (show) {
          aiBadge.textContent = state.aiBgSource === 'workers-ai'
            ? '✨ خلفية مولّدة الآن بالـ AI'
            : ('✨ خلفية AI (' + state.aiBgSource + ')');
        }
      }
      if (resetMeshBtn) resetMeshBtn.hidden = !state.aiBgImg;
    }

    function renderAiOptions() {
      if (!aiOptsEl) return;
      if (!state.aiOptions || !state.aiOptions.length) {
        aiOptsEl.hidden = true;
        aiOptsEl.textContent = '';
        return;
      }
      aiOptsEl.hidden = false;
      aiOptsEl.innerHTML = state.aiOptions.map(function (opt, idx) {
        var isActive = String(opt || '').trim() === String(state.greeting || '').trim();
        return '<button type="button" class="acs-opt-card' + (isActive ? ' on' : '') + '" data-ai-opt="' + idx + '"><b>خيار ' + (idx + 1) + ':</b> ' + escHtml(opt) + '</button>';
      }).join('');
      aiOptsEl.querySelectorAll('[data-ai-opt]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var idx = parseInt(btn.getAttribute('data-ai-opt'), 10);
          var picked = state.aiOptions[idx];
          if (!picked) return;
          state.greeting = String(picked).trim();
          greetingEl.value = state.greeting;
          renderAiOptions();
          scheduleRedraw();
        });
      });
    }

    var cdTimer = null;
    function updateBgCooldownUI() {
      if (!genBgBtn || !genBgBtn.isConnected) {
        if (cdTimer) { clearInterval(cdTimer); cdTimer = null; }
        return;
      }
      if (state.loadingBg) {
        genBgBtn.disabled = true;
        genBgBtn.textContent = '⏳ جاري توليد الخلفية...';
        return;
      }
      var rem = getCooldownUntil() - Date.now();
      if (rem > 0) {
        genBgBtn.disabled = true;
        genBgBtn.textContent = '⏳ انتظر ' + Math.ceil(rem / 1000) + ' ث...';
        if (!cdTimer) cdTimer = setInterval(updateBgCooldownUI, 350);
      } else {
        if (cdTimer) { clearInterval(cdTimer); cdTimer = null; }
        genBgBtn.disabled = false;
        genBgBtn.textContent = '✨ ولّد خلفية جديدة بالـ AI';
      }
    }

    scheduleRedraw();
    syncAiBadge();
    renderAiOptions();
    updateBgCooldownUI();
    if (bgLoading) bgLoading.hidden = !state.loadingBg;

    // تنسيق الأبعاد 4:5 أو Story 9:16
    root.querySelectorAll('[data-fmt]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.formatId = b.getAttribute('data-fmt');
        var fmt = getActiveFormat();
        if (canvasWrap) canvasWrap.style.aspectRatio = fmt.ratio;
        root.querySelectorAll('[data-fmt]').forEach(function (x) { x.classList.toggle('on', x === b); });
        scheduleRedraw();
      });
    });

    // القوالب الثلاثة (Editorial / Glass / Magazine)
    root.querySelectorAll('[data-layout]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.layoutId = b.getAttribute('data-layout');
        root.querySelectorAll('[data-layout]').forEach(function (x) { x.classList.toggle('on', x === b); });
        scheduleRedraw();
      });
    });

    // الـ 6 ستايلات البصرية (Mesh Gradient فوري أوفلاين + يضبط ستايل طلب AI)
    root.querySelectorAll('[data-style-id]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.styleId = b.getAttribute('data-style-id');
        var s = getActiveStyle();
        state.aiBgImg = null;
        state.aiBgSource = '';
        state.bgPrompt = s.promptHint;
        bgPromptEl.value = s.promptHint;
        root.querySelectorAll('[data-style-id]').forEach(function (x) { x.classList.toggle('on', x === b); });
        syncAiBadge();
        setStatus(bgStatusEl, '', '');
        scheduleRedraw();
      });
    });

    if (resetMeshBtn) {
      resetMeshBtn.addEventListener('click', function () {
        state.aiBgImg = null;
        state.aiBgSource = '';
        syncAiBadge();
        setStatus(bgStatusEl, 'ok', 'تم الرجوع إلى خلفية Mesh Gradient العصرية الأوفلاين.');
        scheduleRedraw();
      });
    }

    bgPromptEl.addEventListener('input', function () { state.bgPrompt = bgPromptEl.value; });

    // توليد خلفية AI (ممنوع الإخفاء الصامت للأخطاء!)
    genBgBtn.addEventListener('click', async function () {
      if (state.loadingBg || getCooldownUntil() > Date.now()) return;
      var styleObj = getActiveStyle();
      var promptVal = (bgPromptEl.value || '').trim() || styleObj.promptHint;
      state.bgPrompt = promptVal;

      if (navigator.onLine === false) {
        setStatus(bgStatusEl, 'warn', 'أنت غير متصل بالإنترنت [OFFLINE] — يمكنك المتابعة بخلفيات Mesh العصرية الجاهزة.');
        return;
      }

      state.loadingBg = true;
      if (bgLoading) bgLoading.hidden = false;
      setStatus(bgStatusEl, '', '');
      updateBgCooldownUI();

      var res = await postCardAi({
        action: 'bg',
        style: styleObj.id,
        tone: styleObj.tone,
        prompt: promptVal
      }, 38000);

      state.loadingBg = false;
      setCooldown(COOLDOWN_MS);
      if (bgLoading && bgLoading.isConnected) bgLoading.hidden = true;

      if (!res.ok || !res.dataURI) {
        if (bgStatusEl && bgStatusEl.isConnected) {
          setStatus(bgStatusEl, res.status === 429 ? 'warn' : 'err', '⚠️ تعذّر توليد خلفية AI: ' + (res.error || 'خطأ غير معروف') + ' — يمكنك الاستمرار بخلفية Mesh الجاهزة.');
        }
        updateBgCooldownUI();
        return;
      }

      try {
        var img = await loadImageFromDataUri(res.dataURI);
        state.aiBgImg = img;
        state.aiBgTone = (res.tone === 'light' || res.tone === 'dark') ? res.tone : styleObj.tone;
        state.aiBgSource = res.source || 'workers-ai';
        if (root.isConnected) {
          syncAiBadge();
          setStatus(bgStatusEl, 'ok', state.aiBgSource === 'workers-ai'
            ? '✨ تم توليد خلفية حقيقية الآن عبر Workers AI!'
            : ('تم تحميل الخلفية (المصدر: ' + state.aiBgSource + ')'));
          scheduleRedraw();
        }
      } catch (e) {
        if (bgStatusEl && bgStatusEl.isConnected) {
          setStatus(bgStatusEl, 'err', '⚠️ وصلت بيانات صورة غير صالحة من السيرفر [INVALID_IMAGE].');
        }
      }
      updateBgCooldownUI();
    });

    // أزرار العلاقة والأسلوب
    root.querySelectorAll('[data-rel]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.relation = b.getAttribute('data-rel');
        root.querySelectorAll('[data-rel]').forEach(function (x) { x.classList.toggle('on', x === b); });
      });
    });
    root.querySelectorAll('[data-tstyle]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.textStyle = b.getAttribute('data-tstyle');
        root.querySelectorAll('[data-tstyle]').forEach(function (x) { x.classList.toggle('on', x === b); });
      });
    });

    recipientEl.addEventListener('input', function () { state.recipient = recipientEl.value; });
    occasionEl.addEventListener('input', function () { state.occasion = occasionEl.value; scheduleRedraw(); });
    greetingEl.addEventListener('input', function () { state.greeting = greetingEl.value; scheduleRedraw(); });
    senderEl.addEventListener('input', function () { state.sender = senderEl.value; saveSender(state.sender); scheduleRedraw(); });
    sigChk.addEventListener('change', function () { state.showSignature = Boolean(sigChk.checked); saveSigPref(state.showSignature); scheduleRedraw(); });

    // الرسائل البشرية الجاهزة أوفلاين
    root.querySelectorAll('[data-gr-idx]').forEach(function (b) {
      b.addEventListener('click', function () {
        var idx = parseInt(b.getAttribute('data-gr-idx'), 10);
        var preset = OFFLINE_GREETINGS[idx];
        if (!preset) return;
        state.greeting = preset.text;
        greetingEl.value = preset.text;
        renderAiOptions();
        scheduleRedraw();
      });
    });

    // توليد 3 خيارات تهنئة طبيعية بالذكاء الاصطناعي
    genTextBtn.addEventListener('click', async function () {
      if (state.loadingText) return;
      if (navigator.onLine === false) {
        setStatus(textStatusEl, 'warn', 'أنت أوفلاين — اختر أي رسالة من الـ 8 رسائل الطبيعية بالأسفل.');
        return;
      }

      state.loadingText = true;
      genTextBtn.disabled = true;
      genTextBtn.textContent = '⏳ جاري كتابة 3 خيارات...';
      setStatus(textStatusEl, '', '');

      var res = await postCardAi({
        action: 'text',
        recipient: (recipientEl.value || '').trim(),
        relation: state.relation || 'للجميع',
        style: state.textStyle || TEXT_STYLES[0],
        occasion: (occasionEl.value || '').trim() || DEFAULT_OCCASION,
        nonce: Date.now()
      }, 24000);

      state.loadingText = false;
      if (genTextBtn.isConnected) {
        genTextBtn.disabled = false;
        genTextBtn.textContent = '✨ اكتبلي 3 خيارات تهنئة طبيعية';
      }

      if (!res.ok || (!res.greeting && !(Array.isArray(res.options) && res.options.length))) {
        if (textStatusEl && textStatusEl.isConnected) {
          setStatus(textStatusEl, res.status === 429 ? 'warn' : 'err', '⚠️ ' + (res.error || 'تعذّر توليد التهنئة حالياً.'));
        }
        return;
      }

      var opts = Array.isArray(res.options)
        ? res.options.map(function (x) { return String(x || '').trim(); }).filter(Boolean).slice(0, 3)
        : [];
      var primary = String(res.greeting || opts[0] || '').trim();
      if (!opts.length && primary) opts = [primary];

      state.aiOptions = opts;
      state.greeting = primary;
      if (root.isConnected) {
        greetingEl.value = primary;
        renderAiOptions();
        setStatus(textStatusEl, 'ok', opts.length > 1 ? '✨ اختر من الخيارات الثلاثة بالأسفل أو عدّل بحرية!' : '✨ تم تحديث التهنئة بنجاح!');
        scheduleRedraw();
      }
    });

    function exportPngBlob() {
      return renderCardCanvas(canvas, state).then(function () {
        return new Promise(function (resolve) {
          try { canvas.toBlob(function (b) { resolve(b || null); }, 'image/png'); } catch (e) { resolve(null); }
        });
      });
    }

    function downloadPng(blob) {
      var fname = state.formatId === 'story' ? 'rafiqi-story.png' : 'rafiqi-card.png';
      try {
        if (blob) {
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url; a.download = fname;
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
          return true;
        }
      } catch (e) {}
      try {
        var a2 = document.createElement('a');
        a2.href = canvas.toDataURL('image/png'); a2.download = fname;
        document.body.appendChild(a2); a2.click(); a2.remove();
        return true;
      } catch (e) { return false; }
    }

    dlBtn.addEventListener('click', async function () {
      dlBtn.disabled = true;
      var ok = downloadPng(await exportPngBlob());
      dlBtn.disabled = false;
      showToastMsg(ok ? '⬇️ تم حفظ الكارت HD بنجاح!' : 'تعذّر حفظ الصورة');
    });

    shareBtn.addEventListener('click', async function () {
      shareBtn.disabled = true;
      var blob = await exportPngBlob();
      shareBtn.disabled = false;

      var occ = (state.occasion || DEFAULT_OCCASION).trim();
      var shareText = occ + '\n\n' + (state.greeting || '').trim() + (state.sender.trim() ? ('\n— ' + state.sender.trim()) : '');

      if (blob && typeof File === 'function' && navigator.share && navigator.canShare) {
        try {
          var fname = state.formatId === 'story' ? 'rafiqi-story.png' : 'rafiqi-card.png';
          var file = new File([blob], fname, { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: occ, text: shareText });
            return;
          }
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      downloadPng(blob);
      showToastMsg('⬇️ تم حفظ الكارت HD — جاري فتح واتساب للمشاركة');
      try { window.open('https://wa.me/?text=' + encodeURIComponent(shareText), '_blank', 'noopener,noreferrer'); } catch (e) {}
    });
  }

  window.openAiCardStudio = function () {
    var cur = (location.hash || '').replace(/^#\/?/, '').split('/')[0];
    if (cur === 'ai-card') { if (typeof route === 'function') route(); }
    else location.hash = '#/ai-card';
  };

  if (typeof Views === 'object' && Views) Views['ai-card'] = renderAiCardView;
  if (typeof Actions === 'object' && Actions) Actions['ai-card'] = function () { window.openAiCardStudio(); };

  if ((location.hash || '').replace(/^#\/?/, '').split('/')[0] === 'ai-card' && typeof route === 'function') {
    route();
  }
})();
