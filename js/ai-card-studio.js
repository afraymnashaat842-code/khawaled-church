/* ============================================================================
   js/ai-card-studio.js — «✨ مصمّم كروت التهنئة بالذكاء الاصطناعي» لتطبيق رفيقي
   النظام الهجين: Cloudflare Workers AI للخلفية + Gemini للتهنئة + HTML5 Canvas HD
   ============================================================================ */
(function () {
  'use strict';

  var WORKER_BASE = 'https://khawaled-ai.afraymnashaat842.workers.dev';
  var CARD_AI_URL = WORKER_BASE + '/card-ai';
  var SENDER_STORAGE_KEY = 'rafiqi_ai_card_sender_v1';
  var COOLDOWN_STORAGE_KEY = 'rafiqi_ai_card_cd_until';
  var COOLDOWN_MS = 8000;
  var CANVAS_W = 1080;
  var CANVAS_H = 1440;
  var DEFAULT_OCCASION = 'عيد الميلاد المجيد ٢٠٢٧';

  var OFFLINE_THEMES = [
    {
      id: 'nativity_night',
      name: '⭐ ليل الميلاد الملكي',
      tone: 'dark',
      bg1: '#0b1633',
      bg2: '#1b2f61',
      bg3: '#081024',
      glow: 'rgba(244, 212, 120, 0.24)',
      border: '#e5c158',
      accent: '#f4d478',
      stars: true
    },
    {
      id: 'coptic_burgundy',
      name: '✝ خمري قبطي مذهب',
      tone: 'dark',
      bg1: '#4a0f1f',
      bg2: '#6e1830',
      bg3: '#24060e',
      glow: 'rgba(240, 200, 105, 0.22)',
      border: '#e5c158',
      accent: '#f4d478',
      arch: true
    },
    {
      id: 'kiahk_candles',
      name: '🕯 دفء ليالي كيهك',
      tone: 'dark',
      bg1: '#1c1410',
      bg2: '#3d2415',
      bg3: '#140d0a',
      glow: 'rgba(255, 196, 102, 0.28)',
      border: '#dfba5c',
      accent: '#ffd889',
      candles: true
    },
    {
      id: 'ivory_manuscript',
      name: '📜 مخطوطة قبطية عاجية',
      tone: 'light',
      bg1: '#fbf4e4',
      bg2: '#f3e5c6',
      bg3: '#ead5ab',
      glow: 'rgba(255, 252, 240, 0.55)',
      border: '#9f7622',
      accent: '#6e1830',
      parchment: true
    }
  ];

  var BG_SUGGESTIONS = [
    {
      id: 'star',
      label: '⭐ نجم المشرق الذهبي',
      tone: 'dark',
      prompt: 'نجم المشرق الذهبي المتألق في سماء ليل هادئة مع إطار قبطي ذهبي زخرفي'
    },
    {
      id: 'kiahk',
      label: '🕯 شموع ليالي كيهك',
      tone: 'dark',
      prompt: 'شموع ليالي كيهك المضيئة الدافئة داخل كنيسة قبطية أرثوذكسية بإضاءة ذهبية هادئة'
    },
    {
      id: 'bethlehem',
      label: '🏛 مغارة بيت لحم الهادئة',
      tone: 'dark',
      prompt: 'مغارة بيت لحم الهادئة ليلاً بنور سماوي دافئ ونجمة متألقة وإطار قبطي أنيق'
    },
    {
      id: 'manuscript',
      label: '📜 مخطوطة قبطية عاجية',
      tone: 'light',
      prompt: 'مخطوطة قبطية عاجية فاتحة مزخرفة بأوراق ذهب رقيقة وزخارف كنسية هادئة'
    }
  ];

  var RELATIONS = ['لأبونا', 'لأسرتي', 'لأمي أو أبي', 'لصاحبي', 'لشخص غالي', 'للجميع'];
  var STYLES = ['روحي قبطي', 'دافئ عامي', 'مختصر لواتساب'];

  var OFFLINE_GREETINGS = [
    {
      label: '✝ لأبونا',
      text: 'قدس أبونا الحبيب، كل عام وقدسك بخير وسلام ونعمة. ليبارك الرب خدمتك ويمتعك بالصحة وطول العمر، واذكرنا في صلواتك المقدسة في هذا العيد المجيد.'
    },
    {
      label: '🏠 لأسرتي',
      text: 'أهلي وأحبابي الغاليين، عيد ميلاد مجيد سعيد عليكم جميعاً! ربنا يملأ بيتنا بالفرح والبركة والسلام، ويديم محبتنا ويفرح قلوبنا دائماً.'
    },
    {
      label: '❤️ لأمي أو أبي',
      text: 'أغلى الناس على قلبي، كل سنة وأنت بخير وصحة وعافية. ربنا يبارك عمرك ويديمك نور وبركة في حياتنا، عيد ميلاد مجيد مليان سلام وفرح.'
    },
    {
      label: '🤝 لصاحبي',
      text: 'كل سنة وأنت طيب يا أغلى صديق! أتمنى لك عيد ميلاد مجيد وسنة جديدة مليانة نجاح وفرح وسلام وبركة من رب المجد يسوع.'
    },
    {
      label: '🌟 روحي قبطي',
      text: 'المجد لله في الأعالي وعلى الأرض السلام وبالناس المسرة. كل عام وأنتم بخير بمناسبة عيد الميلاد المجيد، أشرق نور المسيح في قلوبكم وبيوتكم بالسلام والفرح.'
    },
    {
      label: '💬 مختصر لواتساب',
      text: 'عيد ميلاد مجيد وسنة جديدة سعيدة! كل عام وأنتم بخير وبركة وسلام في رب المجد يسوع ✝✨'
    }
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
    themeId: 'nativity_night',
    aiBgImg: null,
    aiBgTone: 'dark',
    bgPrompt: BG_SUGGESTIONS[0].prompt,
    bgTone: BG_SUGGESTIONS[0].tone,
    relation: RELATIONS[1],
    recipient: '',
    style: STYLES[0],
    occasion: DEFAULT_OCCASION,
    greeting: OFFLINE_GREETINGS[4].text,
    sender: readSender(),
    loadingBg: false,
    loadingText: false
  };

  function getActiveTheme() {
    for (var i = 0; i < OFFLINE_THEMES.length; i++) {
      if (OFFLINE_THEMES[i].id === state.themeId) return OFFLINE_THEMES[i];
    }
    return OFFLINE_THEMES[0];
  }

  /* ---------- أدوات الرسم على HTML5 Canvas HD ---------- */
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

  function drawDiamond(ctx, cx, cy, size, fill) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = fill;
    ctx.fillRect(-size / 2, -size / 2, size, size);
    ctx.restore();
  }

  function drawOfflineBackdrop(ctx, W, H, th) {
    var grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, th.bg1);
    grad.addColorStop(0.52, th.bg2);
    grad.addColorStop(1, th.bg3);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // هالة نور علوية ناعمة
    var rad = ctx.createRadialGradient(W / 2, H * 0.24, 30, W / 2, H * 0.34, W * 0.72);
    rad.addColorStop(0, th.glow);
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, W, H);

    // هالة سفلية خفيفة للتوازن البصري
    var rad2 = ctx.createRadialGradient(W / 2, H * 0.85, 20, W / 2, H * 0.85, W * 0.55);
    rad2.addColorStop(0, th.tone === 'light' ? 'rgba(184, 134, 42, 0.14)' : 'rgba(229, 193, 88, 0.10)');
    rad2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rad2;
    ctx.fillRect(0, 0, W, H);

    if (th.stars) {
      var pts = [
        [140, 180, 2.5], [220, 130, 1.8], [310, 260, 2], [790, 150, 2.6], [900, 210, 1.8],
        [940, 340, 2.4], [120, 420, 1.6], [960, 560, 1.9], [160, 1210, 1.8], [910, 1180, 2.1],
        [260, 1080, 1.4], [830, 1040, 1.5], [190, 740, 1.5], [900, 780, 1.7]
      ];
      ctx.save();
      pts.forEach(function (p) {
        ctx.fillStyle = 'rgba(255, 236, 173, 0.55)';
        ctx.beginPath();
        ctx.arc(p[0], p[1], p[2], 0, Math.PI * 2);
        ctx.fill();
      });
      // نجمة المشرق الخفيفة أعلى المنتصف
      ctx.strokeStyle = 'rgba(244, 212, 120, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W / 2, 100); ctx.lineTo(W / 2, 290);
      ctx.moveTo(W / 2 - 95, 195); ctx.lineTo(W / 2 + 95, 195);
      ctx.moveTo(W / 2 - 58, 137); ctx.lineTo(W / 2 + 58, 253);
      ctx.moveTo(W / 2 + 58, 137); ctx.lineTo(W / 2 - 58, 253);
      ctx.stroke();
      ctx.restore();
    }

    if (th.arch) {
      ctx.save();
      ctx.strokeStyle = 'rgba(244, 212, 120, 0.16)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(W / 2, 420, 390, Math.PI, 0, false);
      ctx.lineTo(W / 2 + 390, H - 105);
      ctx.moveTo(W / 2 - 390, 420);
      ctx.lineTo(W / 2 - 390, H - 105);
      ctx.stroke();
      ctx.restore();
    }

    if (th.candles) {
      ctx.save();
      var orbs = [[180, 1220, 180], [900, 1220, 180], [540, 195, 220]];
      orbs.forEach(function (o) {
        var g = ctx.createRadialGradient(o[0], o[1], 10, o[0], o[1], o[2]);
        g.addColorStop(0, 'rgba(255, 204, 110, 0.20)');
        g.addColorStop(1, 'rgba(255, 180, 70, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      });
      ctx.restore();
    }

    if (th.parchment) {
      ctx.save();
      ctx.strokeStyle = 'rgba(130, 88, 24, 0.10)';
      ctx.lineWidth = 2;
      for (var y = 130; y < H - 120; y += 64) {
        ctx.beginPath();
        ctx.moveTo(110, y);
        ctx.lineTo(W - 110, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // صليب مائي خفيف جداً في الخلفية
    ctx.save();
    ctx.fillStyle = th.tone === 'light' ? 'rgba(110, 24, 48, 0.045)' : 'rgba(244, 212, 120, 0.045)';
    ctx.fillRect(W / 2 - 18, H * 0.36, 36, 400);
    ctx.fillRect(W / 2 - 135, H * 0.36 + 110, 270, 36);
    ctx.restore();
  }

  function wrapRtlLines(ctx, text, maxW) {
    var paragraphs = String(text || '').replace(/\r/g, '').split('\n');
    var lines = [];

    paragraphs.forEach(function (para) {
      var trimmed = para.trim();
      if (!trimmed) {
        lines.push('');
        return;
      }
      var words = trimmed.split(/\s+/);
      var current = '';

      words.forEach(function (word) {
        var candidate = current ? (current + ' ' + word) : word;
        if (ctx.measureText(candidate).width <= maxW) {
          current = candidate;
          return;
        }
        if (current) {
          lines.push(current);
          current = '';
        }
        // إذا كانت كلمة واحدة أطول من العرض المتاح، نقسّمها بأمان
        if (ctx.measureText(word).width <= maxW) {
          current = word;
        } else {
          var chunk = '';
          for (var i = 0; i < word.length; i++) {
            var nextChunk = chunk + word[i];
            if (ctx.measureText(nextChunk).width <= maxW) {
              chunk = nextChunk;
            } else {
              if (chunk) lines.push(chunk);
              chunk = word[i];
            }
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

  function fitSingleLineFontSize(ctx, text, maxW, startSize, minSize, family, weight) {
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
        new Promise(function (resolve) { setTimeout(resolve, 1200); })
      ]);
    }
    return fontReadyPromise;
  }

  async function renderCardCanvas(canvas, curState) {
    if (!canvas) return;
    await waitForFonts();

    var W = CANVAS_W;
    var H = CANVAS_H;
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;

    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var th = getActiveTheme();
    var hasAiBg = Boolean(curState.aiBgImg && curState.aiBgImg.width > 0);
    var tone = hasAiBg ? (curState.aiBgTone === 'light' ? 'light' : 'dark') : th.tone;

    ctx.clearRect(0, 0, W, H);

    // 1) الخلفية (AI أو أوفلاين)
    if (hasAiBg) {
      var img = curState.aiBgImg;
      var scale = Math.max(W / img.width, H / img.height);
      var dw = img.width * scale;
      var dh = img.height * scale;
      var dx = (W - dw) / 2;
      var dy = (H - dh) / 2;
      ctx.drawImage(img, dx, dy, dw, dh);
    } else {
      drawOfflineBackdrop(ctx, W, H, th);
    }

    // 2) الإطار القبطي الذهبي المزدوج
    var outerBorder = hasAiBg ? (tone === 'light' ? '#a67c22' : '#e5c158') : th.border;
    ctx.save();
    ctx.strokeStyle = outerBorder;
    ctx.lineWidth = 6;
    ctx.strokeRect(32, 32, W - 64, H - 64);
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.85;
    ctx.strokeRect(50, 50, W - 100, H - 100);
    ctx.globalAlpha = 1;
    drawDiamond(ctx, 50, 50, 18, outerBorder);
    drawDiamond(ctx, W - 50, 50, 18, outerBorder);
    drawDiamond(ctx, 50, H - 50, 18, outerBorder);
    drawDiamond(ctx, W - 50, H - 50, 18, outerBorder);
    ctx.restore();

    // 3) طبقة التباين الذكية (Smart Scrim) فوق خلفيات الـ AI لضمان وضوح النص 100%
    if (hasAiBg) {
      var sx = 76, sy = 105, sw = W - 152, sh = H - 210, sr = 34;
      ctx.save();
      roundedRectPath(ctx, sx, sy, sw, sh, sr);
      var scrimGrad = ctx.createLinearGradient(0, sy, 0, sy + sh);
      if (tone === 'light') {
        scrimGrad.addColorStop(0, 'rgba(255, 251, 242, 0.80)');
        scrimGrad.addColorStop(0.5, 'rgba(252, 245, 228, 0.86)');
        scrimGrad.addColorStop(1, 'rgba(246, 236, 214, 0.90)');
      } else {
        scrimGrad.addColorStop(0, 'rgba(18, 7, 13, 0.62)');
        scrimGrad.addColorStop(0.5, 'rgba(13, 5, 10, 0.70)');
        scrimGrad.addColorStop(1, 'rgba(10, 4, 8, 0.78)');
      }
      ctx.fillStyle = scrimGrad;
      ctx.fill();

      ctx.strokeStyle = tone === 'light' ? 'rgba(176, 133, 38, 0.85)' : 'rgba(229, 193, 88, 0.80)';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      roundedRectPath(ctx, sx + 12, sy + 12, sw - 24, sh - 24, sr - 8);
      ctx.strokeStyle = tone === 'light' ? 'rgba(176, 133, 38, 0.28)' : 'rgba(229, 193, 88, 0.28)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    // ألوان النصوص حسب الـ tone الفعّال
    var mainColor = tone === 'light' ? '#2b1018' : '#fffdf7';
    var accentColor = tone === 'light' ? '#7a1932' : '#f4d478';
    var subColor = tone === 'light' ? '#4a0f1f' : '#ffe9ad';
    var footerColor = tone === 'light' ? 'rgba(74, 15, 31, 0.86)' : 'rgba(255, 236, 179, 0.92)';
    var ruleColor = tone === 'light' ? 'rgba(140, 98, 22, 0.58)' : 'rgba(244, 212, 120, 0.58)';

    var serifFont = '"Amiri", "Cairo", "Traditional Arabic", "Segoe UI", Tahoma, serif';
    var uiFont = '"Cairo", "Amiri", "Segoe UI", Tahoma, sans-serif';

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';

    // 4-1) صليب قبطي رقيق ✝ + عنوان المناسبة
    ctx.save();
    if (tone === 'dark') {
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 12;
    }
    ctx.fillStyle = accentColor;
    ctx.font = '700 76px "Segoe UI", Tahoma, serif';
    ctx.fillText('✝', W / 2, 195);
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = ruleColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 260, 195); ctx.lineTo(W / 2 - 72, 195);
    ctx.moveTo(W / 2 + 72, 195); ctx.lineTo(W / 2 + 260, 195);
    ctx.stroke();
    drawDiamond(ctx, W / 2 - 268, 195, 10, accentColor);
    drawDiamond(ctx, W / 2 + 268, 195, 10, accentColor);
    ctx.restore();

    var occText = (curState.occasion || '').trim() || DEFAULT_OCCASION;
    var occSize = fitSingleLineFontSize(ctx, occText, 820, 48, 28, serifFont, '700');
    ctx.save();
    if (tone === 'dark') {
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 10;
    }
    ctx.fillStyle = accentColor;
    ctx.font = '700 ' + occSize + 'px ' + serifFont;
    ctx.fillText(occText, W / 2, 288);
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = ruleColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W * 0.24, 348);
    ctx.lineTo(W * 0.76, 348);
    ctx.stroke();
    drawDiamond(ctx, W / 2, 348, 11, accentColor);
    ctx.restore();

    // 4-2) نص التهنئة مع RTL word-wrap ذكي وتصغير تلقائي للخط
    var senderText = (curState.sender || '').trim();
    var greetingText = (curState.greeting || '').trim() || OFFLINE_GREETINGS[4].text;
    var boxTop = 388;
    var boxBottom = senderText ? 1082 : 1175;
    var availH = boxBottom - boxTop;
    var maxW = 816;

    var gSize = greetingText.length > 220 ? 40 : (greetingText.length > 130 ? 48 : 56);
    var lines = [];
    var lineH = gSize * 1.62;

    while (gSize >= 26) {
      ctx.font = '700 ' + gSize + 'px ' + serifFont;
      lines = wrapRtlLines(ctx, greetingText, maxW);
      lineH = gSize * 1.62;
      if (lines.length * lineH <= availH) break;
      gSize -= 2;
    }

    var blockH = lines.length * lineH;
    var startY = boxTop + (availH - blockH) / 2 + lineH / 2;

    ctx.save();
    if (tone === 'dark') {
      ctx.shadowColor = 'rgba(0,0,0,0.58)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 2;
    }
    ctx.fillStyle = mainColor;
    ctx.font = '700 ' + gSize + 'px ' + serifFont;
    lines.forEach(function (ln, idx) {
      if (ln) ctx.fillText(ln, W / 2, startY + idx * lineH);
    });
    ctx.restore();

    // 4-3) اسم المُرسِل: «من: [الاسم]»
    if (senderText) {
      var fullSender = 'من: ' + senderText;
      var sSize = fitSingleLineFontSize(ctx, fullSender, 780, 38, 24, uiFont, '700');
      var pillW = Math.min(820, Math.max(260, ctx.measureText(fullSender).width + 86));
      var pillH = 74;
      var pillX = (W - pillW) / 2;
      var pillY = 1116;

      ctx.save();
      roundedRectPath(ctx, pillX, pillY, pillW, pillH, 37);
      ctx.fillStyle = tone === 'light' ? 'rgba(110, 24, 48, 0.09)' : 'rgba(244, 212, 120, 0.14)';
      ctx.fill();
      ctx.strokeStyle = ruleColor;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = subColor;
      ctx.font = '700 ' + sSize + 'px ' + uiFont;
      ctx.fillText(fullSender, W / 2, pillY + pillH / 2 + 2);
      ctx.restore();
    }

    // 4-4) توقيع التطبيق أسفل الكارت
    ctx.save();
    ctx.strokeStyle = ruleColor;
    ctx.lineWidth = 1.8;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 190, 1230);
    ctx.lineTo(W / 2 + 190, 1230);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.fillStyle = footerColor;
    ctx.font = '700 28px ' + uiFont;
    ctx.fillText('✝ صُمّم بتطبيق رفيقي', W / 2, 1280);
    ctx.restore();
  }

  /* ---------- استدعاء Cloudflare Worker (/card-ai) ---------- */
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
      var data = null;
      try { data = await res.json(); } catch (e) {}
      if (!res.ok || !data || !data.ok) {
        var msg = (data && data.error) ? String(data.error) : '';
        if (!msg) {
          if (res.status === 429) {
            msg = 'وصلت للحد اليومي للذكاء الاصطناعي مؤقتاً — يمكنك المتابعة بالخلفيات والتهاني الجاهزة أوفلاين.';
          } else {
            msg = 'تعذّر الاتصال بخدمة الذكاء الاصطناعي حالياً — يمكنك الاستمرار بالخيارات الجاهزة أوفلاين.';
          }
        }
        return { ok: false, status: res.status, error: msg };
      }
      return data;
    } catch (e) {
      var isAbort = e && e.name === 'AbortError';
      return {
        ok: false,
        status: 0,
        error: isAbort
          ? 'استغرق الطلب وقتاً أطول من المعتاد — يمكنك المحاولة مرة أخرى أو استخدام الخلفيات الجاهزة.'
          : 'لا يوجد اتصال بالإنترنت حالياً — يمكنك التصميم بحرية كاملة بالخلفيات والتهاني الجاهزة أوفلاين.'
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

  /* ---------- تنسيقات الواجهة المريحة لكبار السن ---------- */
  function injectStyles() {
    if (document.getElementById('ai-card-studio-styles')) return;
    var st = document.createElement('style');
    st.id = 'ai-card-studio-styles';
    st.textContent = [
      '#acs-root{direction:rtl;max-width:1080px;margin:0 auto;font-family:inherit;color:var(--ink,#241f1a)}',
      '.acs-hero{background:linear-gradient(135deg,#4a0f1f 0%,#751833 58%,#2b0711 100%);color:#fff8e7;border:2px solid #e5c158;border-radius:20px;padding:16px 18px;margin-bottom:14px;box-shadow:0 10px 26px rgba(74,15,31,.22)}',
      '.acs-hero h2{margin:0 0 4px;font-size:21px;font-weight:900;color:#ffe8a3}',
      '.acs-hero p{margin:0;font-size:14.5px;line-height:1.6;color:rgba(255,248,231,.9)}',
      '.acs-grid{display:grid;grid-template-columns:1fr;gap:14px;align-items:start}',
      '@media(min-width:900px){.acs-grid{grid-template-columns:420px 1fr}.acs-preview-col{position:sticky;top:14px}}',
      '.acs-panel{background:var(--card,#fffdf8);border:1.5px solid var(--line,#e5dccb);border-radius:18px;padding:15px;box-shadow:var(--shadow,0 2px 10px rgba(40,30,10,.08));margin-bottom:12px}',
      '.acs-panel-title{font-size:17px;font-weight:900;color:var(--accent,#6e1830);margin:0 0 10px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}',
      'html[data-theme="dark"] .acs-panel-title{color:#f4d478}',
      '.acs-canvas-wrap{position:relative;border-radius:16px;overflow:hidden;border:2px solid #d4af37;background:#16080d;aspect-ratio:3/4;max-width:420px;margin:0 auto 12px;box-shadow:0 12px 30px rgba(0,0,0,.28)}',
      '.acs-canvas-wrap canvas{display:block;width:100%;height:100%}',
      '.acs-loading-ov{position:absolute;inset:0;background:rgba(16,6,10,.76);backdrop-filter:blur(4px);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;color:#ffe8a3;text-align:center;padding:18px;font-size:16px;font-weight:800;z-index:3}',
      '.acs-loading-ov[hidden]{display:none !important}',
      '.acs-spinner{width:46px;height:46px;border-radius:50%;border:4px solid rgba(244,212,120,.28);border-top-color:#f4d478;animation:acsSpin .9s linear infinite}',
      '@keyframes acsSpin{to{transform:rotate(360deg)}}',
      '.acs-primary-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
      '@media(max-width:400px){.acs-primary-actions{grid-template-columns:1fr}}',
      '.acs-btn{appearance:none;border-radius:14px;border:1.5px solid var(--line,#d8c8a6);background:var(--bg,#f6f1e7);color:var(--ink,#241f1a);font-family:inherit;font-size:15px;font-weight:800;min-height:46px;padding:10px 14px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;text-align:center;line-height:1.3;transition:transform .12s ease,filter .15s ease,border-color .15s ease}',
      '.acs-btn:active{transform:scale(.97)}',
      '.acs-btn:disabled{opacity:.65;cursor:not-allowed}',
      '.acs-btn-wa{background:linear-gradient(135deg,#1d8a4b,#126b37);border-color:#26a85d;color:#fff;box-shadow:0 6px 16px rgba(29,138,75,.28)}',
      '.acs-btn-gold{background:linear-gradient(135deg,#f0cf6b,#c99a1e);border-color:#b8860b;color:#260710;font-weight:900;box-shadow:0 6px 16px rgba(201,154,30,.28)}',
      '.acs-btn-burg{background:linear-gradient(135deg,#5a1126,#841b39);border-color:#d4af37;color:#ffe8a3;font-weight:900}',
      '.acs-btn-full{width:100%}',
      '.acs-label{display:block;font-size:15px;font-weight:800;margin:12px 0 6px;color:var(--ink,#241f1a)}',
      '.acs-label:first-of-type{margin-top:0}',
      '.acs-input,.acs-textarea{width:100%;border-radius:13px;border:1.8px solid #d4b978;background:var(--bg,#fff);color:var(--ink,#241f1a);font-family:inherit;font-size:15.5px;line-height:1.6;padding:11px 13px;box-sizing:border-box}',
      '.acs-input:focus,.acs-textarea:focus{outline:none;border-color:#8b1e2d;box-shadow:0 0 0 3px rgba(212,175,55,.25)}',
      'html[data-theme="dark"] .acs-input,html[data-theme="dark"] .acs-textarea{background:#121724;border-color:#5f4f28;color:#f5efe2}',
      '.acs-chips{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:8px}',
      '.acs-chip{appearance:none;border:1.5px solid var(--line,#d8c8a6);background:var(--bg,#f6f1e7);color:var(--ink,#241f1a);border-radius:999px;min-height:42px;padding:7px 13px;font-family:inherit;font-size:14.5px;font-weight:800;cursor:pointer;line-height:1.3}',
      '.acs-chip:hover{border-color:#c9a227}',
      '.acs-chip.on{background:linear-gradient(135deg,#4a0f1f,#751833);color:#ffe8a3;border-color:#e5c158}',
      '.acs-theme-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:8px}',
      '.acs-theme-btn{appearance:none;border:2px solid transparent;border-radius:13px;min-height:48px;padding:9px 10px;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer;text-align:center;box-shadow:0 3px 10px rgba(0,0,0,.12)}',
      '.acs-theme-btn.on{border-color:#e5c158;box-shadow:0 0 0 3px rgba(229,193,88,.35)}',
      '.acs-preset-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin-top:8px}',
      '@media(min-width:560px){.acs-preset-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}',
      '.acs-status{margin-top:9px;padding:10px 12px;border-radius:12px;font-size:14px;font-weight:700;line-height:1.55}',
      '.acs-status[hidden]{display:none !important}',
      '.acs-status.ok{background:#e7f6ec;color:#146c35;border:1px solid #a9deb9}',
      '.acs-status.warn{background:#fdf1dc;color:#7a4b00;border:1px solid #e7c687}',
      '.acs-status.err{background:#fde6e8;color:#8b1e2d;border:1px solid #eab0b8}',
      'html[data-theme="dark"] .acs-status.ok{background:#122e1d;color:#98ebb5;border-color:#26633d}',
      'html[data-theme="dark"] .acs-status.warn{background:#332610;color:#ffd98a;border-color:#785a20}',
      'html[data-theme="dark"] .acs-status.err{background:#38141c;color:#ffb4c0;border-color:#7c2a3a}',
      '.acs-offline-note{font-size:13px;opacity:.8;margin-top:6px;line-height:1.5}'
    ].join('\n');
    document.head.appendChild(st);
  }

  /* ---------- بناء الواجهة وربط الأحداث ---------- */
  function renderAiCardView() {
    injectStyles();

    var html = ''
      + '<div id="acs-root">'
      + '  <div class="acs-hero">'
      + '    <h2>✨ مصمّم كروت التهنئة بالذكاء الاصطناعي</h2>'
      + '    <p>اصنع كارت تهنئة فخم بجودة HD (١٠٨٠×١٤٤٠) جاهز للواتساب — خلفيات حيّة بالذكاء الاصطناعي وتهنئة مخصصة بأحبابك، مع بدائل أوفلاين جاهزة دائماً.</p>'
      + '  </div>'
      + '  <div class="acs-grid">'
      + '    <div class="acs-preview-col">'
      + '      <div class="acs-panel">'
      + '        <div class="acs-canvas-wrap">'
      + '          <canvas id="acs-canvas" width="1080" height="1440" aria-label="معاينة كارت التهنئة"></canvas>'
      + '          <div class="acs-loading-ov" id="acs-bg-loading" hidden>'
      + '            <div class="acs-spinner"></div>'
      + '            <div>جاري رسم الخلفية بالذكاء الاصطناعي...</div>'
      + '            <small style="opacity:.85;font-weight:600">قد يستغرق الأمر بضع ثوانٍ</small>'
      + '          </div>'
      + '        </div>'
      + '        <div class="acs-primary-actions">'
      + '          <button type="button" class="acs-btn acs-btn-wa" id="acs-share-wa">📤 مشاركة على واتساب</button>'
      + '          <button type="button" class="acs-btn acs-btn-gold" id="acs-download-hd">⬇️ حفظ الكارت HD</button>'
      + '        </div>'
      + '        <div class="acs-offline-note" style="text-align:center">الكارت يُرسم بدقة عالية 1080×1440 مع إطار ذهبي وتوقيع «✝ صُمّم بتطبيق رفيقي»</div>'
      + '      </div>'
      + '    </div>'
      + '    <div class="acs-controls-col">'
      + '      <!-- أ) الخلفية الحيّة بالـ AI + الثيمات الأوفلاين -->'
      + '      <div class="acs-panel">'
      + '        <h3 class="acs-panel-title"><span>🎨 ١. الخلفية</span><button type="button" class="btn ghost sm" id="acs-reset-offline" ' + (state.aiBgImg ? '' : 'hidden') + '>العودة للخلفيات الجاهزة</button></h3>'
      + '        <label class="acs-label" for="acs-bg-prompt">اوصف الخلفية اللي في خيالك:</label>'
      + '        <textarea id="acs-bg-prompt" class="acs-textarea" rows="2" placeholder="مثلاً: نجم المشرق وإطار قبطي ذهبي، أو شموع ليالي كيهك وكنيسة مضيئة...">' + escHtml(state.bgPrompt) + '</textarea>'
      + '        <div class="acs-label" style="font-size:14px">اقتراحات سريعة بضغطة واحدة:</div>'
      + '        <div class="acs-chips" id="acs-bg-suggestions">'
      + BG_SUGGESTIONS.map(function (s) {
          var isOn = state.bgPrompt === s.prompt && state.bgTone === s.tone;
          return '<button type="button" class="acs-chip' + (isOn ? ' on' : '') + '" data-bg-sug="' + escHtml(s.id) + '">' + escHtml(s.label) + '</button>';
        }).join('')
      + '        </div>'
      + '        <button type="button" class="acs-btn acs-btn-burg acs-btn-full" id="acs-gen-bg">🎨 ولّد خلفية جديدة بالـ AI</button>'
      + '        <div class="acs-status" id="acs-bg-status" hidden></div>'
      + '        <div class="acs-label" style="margin-top:14px;font-size:14.5px">خلفيات قبطية جاهزة أوفلاين (تعمل بدون إنترنت):</div>'
      + '        <div class="acs-theme-grid" id="acs-offline-themes">'
      + OFFLINE_THEMES.map(function (t) {
          var active = !state.aiBgImg && state.themeId === t.id;
          var txtCol = t.tone === 'light' ? '#3a101d' : '#fff6e0';
          return '<button type="button" class="acs-theme-btn' + (active ? ' on' : '') + '" data-theme-id="' + escHtml(t.id) + '" style="background:linear-gradient(135deg,' + t.bg1 + ',' + t.bg2 + ');color:' + txtCol + '">' + escHtml(t.name) + '</button>';
        }).join('')
      + '        </div>'
      + '      </div>'
      + '      <!-- ب) التهنئة المخصصة بـ Gemini + الرسائل الجاهزة -->'
      + '      <div class="acs-panel">'
      + '        <h3 class="acs-panel-title"><span>✨ ٢. نص التهنئة</span></h3>'
      + '        <div class="acs-label">بتبعت الكارت لمين؟</div>'
      + '        <div class="acs-chips" id="acs-relations">'
      + RELATIONS.map(function (r) {
          return '<button type="button" class="acs-chip' + (state.relation === r ? ' on' : '') + '" data-rel="' + escHtml(r) + '">' + escHtml(r) + '</button>';
        }).join('')
      + '        </div>'
      + '        <label class="acs-label" for="acs-recipient">اسم المُهدى إليه (اختياري):</label>'
      + '        <input type="text" id="acs-recipient" class="acs-input" value="' + escHtml(state.recipient) + '" placeholder="مثلاً: أبونا بيشوي أو مينا أو تيتا...">'
      + '        <div class="acs-label">الأسلوب:</div>'
      + '        <div class="acs-chips" id="acs-styles">'
      + STYLES.map(function (s) {
          return '<button type="button" class="acs-chip' + (state.style === s ? ' on' : '') + '" data-style="' + escHtml(s) + '">' + escHtml(s) + '</button>';
        }).join('')
      + '        </div>'
      + '        <label class="acs-label" for="acs-occasion">المناسبة:</label>'
      + '        <input type="text" id="acs-occasion" class="acs-input" value="' + escHtml(state.occasion) + '" placeholder="عيد الميلاد المجيد ٢٠٢٧">'
      + '        <button type="button" class="acs-btn acs-btn-gold acs-btn-full" id="acs-gen-text" style="margin-top:12px">✨ اكتبلي تهنئة بالذكاء الاصطناعي</button>'
      + '        <div class="acs-status" id="acs-text-status" hidden></div>'
      + '        <label class="acs-label" for="acs-greeting" style="margin-top:14px">نص التهنئة (يمكنك تعديله يدوياً في أي وقت):</label>'
      + '        <textarea id="acs-greeting" class="acs-textarea" rows="4" placeholder="اكتب التهنئة هنا...">' + escHtml(state.greeting) + '</textarea>'
      + '        <div class="acs-label" style="font-size:14px">أو اختر رسالة معايدة قبطية جاهزة أوفلاين بضغطة واحدة:</div>'
      + '        <div class="acs-preset-grid" id="acs-offline-greetings">'
      + OFFLINE_GREETINGS.map(function (g, idx) {
          return '<button type="button" class="acs-btn" style="min-height:42px;font-size:13.5px;padding:7px 9px" data-gr-idx="' + idx + '">' + escHtml(g.label) + '</button>';
        }).join('')
      + '        </div>'
      + '      </div>'
      + '      <!-- ج) اسم المرسل -->'
      + '      <div class="acs-panel">'
      + '        <h3 class="acs-panel-title"><span>✍️ ٣. توقيعك (يُحفظ تلقائياً)</span></h3>'
      + '        <label class="acs-label" for="acs-sender">اسم المُرسِل (يظهر أسفل الكارت: من: [الاسم]):</label>'
      + '        <input type="text" id="acs-sender" class="acs-input" value="' + escHtml(state.sender) + '" placeholder="اكتب اسمك أو اسم أسرتك...">'
      + '      </div>'
      + '    </div>'
      + '  </div>'
      + '</div>';

    return {
      title: 'مصمّم كروت التهنئة بالذكاء الاصطناعي',
      html: html,
      after: bindStudioEvents
    };
  }

  function bindStudioEvents() {
    var root = document.getElementById('acs-root');
    if (!root) return;

    var canvas = root.querySelector('#acs-canvas');
    var bgLoading = root.querySelector('#acs-bg-loading');
    var bgPromptEl = root.querySelector('#acs-bg-prompt');
    var genBgBtn = root.querySelector('#acs-gen-bg');
    var bgStatusEl = root.querySelector('#acs-bg-status');
    var resetOfflineBtn = root.querySelector('#acs-reset-offline');
    var recipientEl = root.querySelector('#acs-recipient');
    var occasionEl = root.querySelector('#acs-occasion');
    var genTextBtn = root.querySelector('#acs-gen-text');
    var textStatusEl = root.querySelector('#acs-text-status');
    var greetingEl = root.querySelector('#acs-greeting');
    var senderEl = root.querySelector('#acs-sender');
    var shareBtn = root.querySelector('#acs-share-wa');
    var dlBtn = root.querySelector('#acs-download-hd');

    var redrawRaf = null;
    function scheduleRedraw() {
      if (redrawRaf) cancelAnimationFrame(redrawRaf);
      redrawRaf = requestAnimationFrame(function () {
        redrawRaf = null;
        renderCardCanvas(canvas, state);
      });
    }

    function setStatus(el, kind, msg) {
      if (!el) return;
      if (!msg) {
        el.hidden = true;
        el.textContent = '';
        return;
      }
      el.className = 'acs-status ' + kind;
      el.textContent = msg;
      el.hidden = false;
    }

    function syncThemeButtons() {
      root.querySelectorAll('[data-theme-id]').forEach(function (b) {
        b.classList.toggle('on', !state.aiBgImg && b.getAttribute('data-theme-id') === state.themeId);
      });
      if (resetOfflineBtn) resetOfflineBtn.hidden = !state.aiBgImg;
    }

    // عدّاد فترة الانتظار 8 ثوانٍ لتوليد الخلفية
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
      var remMs = getCooldownUntil() - Date.now();
      if (remMs > 0) {
        var secs = Math.ceil(remMs / 1000);
        genBgBtn.disabled = true;
        genBgBtn.textContent = '⏳ انتظر ' + secs + ' ث...';
        if (!cdTimer) {
          cdTimer = setInterval(updateBgCooldownUI, 350);
        }
      } else {
        if (cdTimer) { clearInterval(cdTimer); cdTimer = null; }
        genBgBtn.disabled = false;
        genBgBtn.textContent = '🎨 ولّد خلفية جديدة بالـ AI';
      }
    }

    // رسم مبدئي فوري
    scheduleRedraw();
    updateBgCooldownUI();
    if (bgLoading) bgLoading.hidden = !state.loadingBg;

    // وصف الخلفية
    bgPromptEl.addEventListener('input', function () {
      state.bgPrompt = bgPromptEl.value;
      root.querySelectorAll('[data-bg-sug]').forEach(function (b) {
        var sid = b.getAttribute('data-bg-sug');
        var sug = BG_SUGGESTIONS.find(function (x) { return x.id === sid; });
        b.classList.toggle('on', Boolean(sug && sug.prompt === state.bgPrompt.trim()));
      });
    });

    // أزرار اقتراحات الخلفية السريعة
    root.querySelectorAll('[data-bg-sug]').forEach(function (b) {
      b.addEventListener('click', function () {
        var sid = b.getAttribute('data-bg-sug');
        var sug = BG_SUGGESTIONS.find(function (x) { return x.id === sid; });
        if (!sug) return;
        state.bgPrompt = sug.prompt;
        state.bgTone = sug.tone;
        bgPromptEl.value = sug.prompt;
        root.querySelectorAll('[data-bg-sug]').forEach(function (x) { x.classList.toggle('on', x === b); });
      });
    });

    // الخلفيات القبطية الجاهزة أوفلاين
    root.querySelectorAll('[data-theme-id]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.themeId = b.getAttribute('data-theme-id');
        state.aiBgImg = null;
        syncThemeButtons();
        setStatus(bgStatusEl, '', '');
        scheduleRedraw();
      });
    });

    if (resetOfflineBtn) {
      resetOfflineBtn.addEventListener('click', function () {
        state.aiBgImg = null;
        syncThemeButtons();
        setStatus(bgStatusEl, 'ok', 'تم الرجوع إلى الخلفيات القبطية الجاهزة.');
        scheduleRedraw();
      });
    }

    // زر توليد خلفية بالذكاء الاصطناعي (action: "bg")
    genBgBtn.addEventListener('click', async function () {
      if (state.loadingBg || getCooldownUntil() > Date.now()) return;
      var promptVal = (bgPromptEl.value || '').trim();
      if (!promptVal) {
        promptVal = BG_SUGGESTIONS[0].prompt;
        bgPromptEl.value = promptVal;
      }
      state.bgPrompt = promptVal;

      if (navigator.onLine === false) {
        setStatus(bgStatusEl, 'warn', 'أنت غير متصل بالإنترنت حالياً — يمكنك اختيار أي خلفية قبطية جاهزة أوفلاين بالأسفل وإكمال الكارت فوراً.');
        return;
      }

      state.loadingBg = true;
      if (bgLoading) bgLoading.hidden = false;
      setStatus(bgStatusEl, '', '');
      updateBgCooldownUI();

      var res = await postCardAi({
        action: 'bg',
        prompt: promptVal,
        tone: state.bgTone || 'dark'
      }, 35000);

      state.loadingBg = false;
      setCooldown(COOLDOWN_MS);

      if (bgLoading && bgLoading.isConnected) bgLoading.hidden = true;

      if (!res.ok || !res.dataURI) {
        if (bgStatusEl && bgStatusEl.isConnected) {
          setStatus(bgStatusEl, res.status === 429 ? 'warn' : 'err', res.error || 'تعذّر توليد الخلفية حالياً — يمكنك المتابعة بالخلفيات الجاهزة أوفلاين.');
        }
        updateBgCooldownUI();
        return;
      }

      try {
        var img = await loadImageFromDataUri(res.dataURI);
        state.aiBgImg = img;
        state.aiBgTone = (res.tone === 'light' || res.tone === 'dark') ? res.tone : (state.bgTone || 'dark');
        if (root.isConnected) {
          syncThemeButtons();
          setStatus(bgStatusEl, 'ok', '✅ تم توليد الخلفية وتطبيق طبقة التباين الذكية لضمان وضوح النص!');
          scheduleRedraw();
        }
      } catch (e) {
        if (bgStatusEl && bgStatusEl.isConnected) {
          setStatus(bgStatusEl, 'err', 'تعذّر عرض الصورة المولّدة — يمكنك المحاولة مجدداً أو المتابعة بالخلفيات الجاهزة.');
        }
      }
      updateBgCooldownUI();
    });

    // أزرار «بتبعت الكارت لمين؟»
    root.querySelectorAll('[data-rel]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.relation = b.getAttribute('data-rel');
        root.querySelectorAll('[data-rel]').forEach(function (x) { x.classList.toggle('on', x === b); });
      });
    });

    // أزرار «الأسلوب»
    root.querySelectorAll('[data-style]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.style = b.getAttribute('data-style');
        root.querySelectorAll('[data-style]').forEach(function (x) { x.classList.toggle('on', x === b); });
      });
    });

    recipientEl.addEventListener('input', function () { state.recipient = recipientEl.value; });
    occasionEl.addEventListener('input', function () { state.occasion = occasionEl.value; scheduleRedraw(); });
    greetingEl.addEventListener('input', function () { state.greeting = greetingEl.value; scheduleRedraw(); });
    senderEl.addEventListener('input', function () {
      state.sender = senderEl.value;
      saveSender(state.sender);
      scheduleRedraw();
    });

    // رسائل المعايدة الجاهزة أوفلاين
    root.querySelectorAll('[data-gr-idx]').forEach(function (b) {
      b.addEventListener('click', function () {
        var idx = parseInt(b.getAttribute('data-gr-idx'), 10);
        var preset = OFFLINE_GREETINGS[idx];
        if (!preset) return;
        state.greeting = preset.text;
        greetingEl.value = preset.text;
        setStatus(textStatusEl, 'ok', 'تم وضع تهنئة جاهزة — يمكنك تعديل أي كلمة فيها بحرية.');
        scheduleRedraw();
      });
    });

    // زر توليد التهنئة بالذكاء الاصطناعي (action: "text")
    genTextBtn.addEventListener('click', async function () {
      if (state.loadingText) return;
      if (navigator.onLine === false) {
        setStatus(textStatusEl, 'warn', 'لا يوجد اتصال بالإنترنت — اختر أي رسالة معايدة جاهزة أوفلاين بالأسفل أو اكتب رسالتك.');
        return;
      }

      state.loadingText = true;
      genTextBtn.disabled = true;
      genTextBtn.textContent = '⏳ جاري كتابة التهنئة...';
      setStatus(textStatusEl, '', '');

      var res = await postCardAi({
        action: 'text',
        recipient: (recipientEl.value || '').trim(),
        relation: state.relation || 'للجميع',
        style: state.style || 'روحي قبطي',
        occasion: (occasionEl.value || '').trim() || DEFAULT_OCCASION
      }, 22000);

      state.loadingText = false;
      if (genTextBtn.isConnected) {
        genTextBtn.disabled = false;
        genTextBtn.textContent = '✨ اكتبلي تهنئة بالذكاء الاصطناعي';
      }

      if (!res.ok || !res.greeting) {
        if (textStatusEl && textStatusEl.isConnected) {
          setStatus(textStatusEl, res.status === 429 ? 'warn' : 'err', res.error || 'تعذّر توليد التهنئة الآن — يمكنك اختيار إحدى الرسائل الجاهزة أوفلاين.');
        }
        return;
      }

      state.greeting = String(res.greeting).trim();
      if (greetingEl && greetingEl.isConnected) {
        greetingEl.value = state.greeting;
        setStatus(textStatusEl, 'ok', '✨ تم كتابة التهنئة وتحديث الكارت — يمكنك تعديلها يدوياً كما تحب!');
        scheduleRedraw();
      }
    });

    // تصدير وحفظ ومشاركة الكارت HD
    function exportPngBlob() {
      return renderCardCanvas(canvas, state).then(function () {
        return new Promise(function (resolve) {
          try {
            canvas.toBlob(function (blob) { resolve(blob || null); }, 'image/png');
          } catch (e) {
            resolve(null);
          }
        });
      });
    }

    function downloadBlobOrFallback(blob) {
      var fileName = 'rafiqi-greeting-card.png';
      try {
        if (blob) {
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url;
          a.download = fileName;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
          return true;
        }
      } catch (e) {}
      try {
        var dataUrl = canvas.toDataURL('image/png');
        var a2 = document.createElement('a');
        a2.href = dataUrl;
        a2.download = fileName;
        document.body.appendChild(a2);
        a2.click();
        a2.remove();
        return true;
      } catch (e) {
        return false;
      }
    }

    dlBtn.addEventListener('click', async function () {
      dlBtn.disabled = true;
      var blob = await exportPngBlob();
      var ok = downloadBlobOrFallback(blob);
      dlBtn.disabled = false;
      showToastMsg(ok ? '⬇️ تم حفظ الكارت بجودة HD (PNG)!' : 'تعذّر حفظ الصورة، حاول مرة أخرى');
    });

    shareBtn.addEventListener('click', async function () {
      shareBtn.disabled = true;
      var blob = await exportPngBlob();
      shareBtn.disabled = false;

      var occ = (state.occasion || DEFAULT_OCCASION).trim();
      var msg = (state.greeting || '').trim();
      var snd = (state.sender || '').trim();
      var shareText = occ + '\n\n' + msg + (snd ? ('\n\n— من: ' + snd) : '') + '\n✝ صُمّم بتطبيق رفيقي';

      if (blob && typeof File === 'function' && navigator.share && navigator.canShare) {
        try {
          var pngFile = new File([blob], 'rafiqi-greeting-card.png', { type: 'image/png' });
          if (navigator.canShare({ files: [pngFile] })) {
            await navigator.share({
              files: [pngFile],
              title: occ,
              text: shareText
            });
            return;
          }
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }

      // Fallback تلقائي للأجهزة غير الداعمة لمشاركة الملفات مباشرة
      downloadBlobOrFallback(blob);
      showToastMsg('⬇️ تم حفظ الكارت HD — جاري فتح واتساب لإرسال الصورة والتهنئة');
      try {
        window.open('https://wa.me/?text=' + encodeURIComponent(shareText), '_blank', 'noopener,noreferrer');
      } catch (e) {}
    });
  }

  /* ---------- تسجيل المسار وتصدير الدالة العامة ---------- */
  window.openAiCardStudio = function () {
    var cur = (location.hash || '').replace(/^#\/?/, '').split('/')[0];
    if (cur === 'ai-card') {
      if (typeof route === 'function') route();
    } else {
      location.hash = '#/ai-card';
    }
  };

  if (typeof Views === 'object' && Views) {
    Views['ai-card'] = renderAiCardView;
  }
  if (typeof Actions === 'object' && Actions) {
    Actions['ai-card'] = function () { window.openAiCardStudio(); };
  }

  // إذا فُتح التطبيق مباشرة على الرابط #/ai-card قبل تحميل هذا الملف
  if ((location.hash || '').replace(/^#\/?/, '').split('/')[0] === 'ai-card' && typeof route === 'function') {
    route();
  }
})();
