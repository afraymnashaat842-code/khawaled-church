/* ============================================================
   view-liturgy.js — الخولاجي والقداس الإلهي + التسبحة + البصخة
   تطوير عملي للصلاة داخل الكنيسة:
   - وضع صلاة عملي (يخفي السريات والصلوات البديلة) / النص الكامل
   - زر مستقل لإخفاء/إظهار الإرشادات الطقسية فوراً بدون فقدان موضع القراءة
   - عرض متزامن سطر بسطر للعربي والقبطي المعرّب (عمودين / تحت بعض / عربي / قبطي)
   - تحكم في حجم ونوع الخط (عادي / عريض للقداس / خط نسخ)
   - فهرس قفز سريع لمراحل القداس + تلوين أدوار الكاهن والشماس والشعب
   ============================================================ */

(function ensureLitProStyles() {
  if (document.getElementById('lit-pro-styles')) return;
  const st = document.createElement('style');
  st.id = 'lit-pro-styles';
  st.textContent = `
    .lit-sticky-bar {
      position: sticky;
      top: 0;
      z-index: 40;
      background: var(--card, #fff);
      border: 1.5px solid var(--gold, #c59b27);
      border-radius: 14px;
      padding: 10px 12px;
      margin-bottom: 12px;
      box-shadow: 0 6px 18px rgba(0,0,0,.10);
    }
    .lit-ctl-row {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      align-items: center;
    }
    .lit-seg {
      display: inline-flex;
      border: 1px solid var(--line, rgba(128,128,128,.3));
      border-radius: 999px;
      overflow: hidden;
      background: rgba(128,128,128,.06);
    }
    .lit-seg button {
      border: 0;
      background: transparent;
      color: inherit;
      padding: 5px 10px;
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
    }
    .lit-seg button.on {
      background: #4a0f1f;
      color: #f7e2a0;
    }
    .lit-jump-bar {
      display: flex;
      gap: 6px;
      overflow-x: auto;
      padding: 8px 2px 4px;
      margin-top: 6px;
      border-top: 1px dashed var(--line, rgba(128,128,128,.25));
      -webkit-overflow-scrolling: touch;
      scrollbar-width: thin;
    }
    .lit-jump-pill {
      flex: 0 0 auto;
      background: rgba(197,155,39,.13);
      color: inherit;
      border: 1px solid rgba(197,155,39,.5);
      border-radius: 999px;
      padding: 4px 11px;
      font-size: 12.5px;
      font-weight: 700;
      text-decoration: none;
      cursor: pointer;
      white-space: nowrap;
    }
    .lit-jump-pill:hover {
      background: #4a0f1f;
      color: #f7e2a0;
    }
    .lit-stage-hdr {
      margin: 18px 0 10px;
      padding: 9px 14px;
      border-radius: 12px;
      background: linear-gradient(135deg, #4a0f1f, #6e1830);
      color: #f7e2a0;
      font-size: 16.5px;
      font-weight: 800;
      scroll-margin-top: 115px;
      border-right: 4px solid #e5c158;
    }
    .lit-subhdr {
      margin: 12px 0 6px;
      padding: 4px 10px;
      border-right: 3px solid var(--gold, #c59b27);
      background: rgba(197,155,39,.10);
      border-radius: 6px;
      font-size: 13.5px;
      font-weight: 800;
      color: var(--ink, inherit);
    }
    .lit-bilingual {
      display: grid;
      grid-template-columns: 1fr;
      gap: 10px;
    }
    .lit-bilingual.cols-2 {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: 12px;
      align-items: start;
    }
    .lit-pair {
      display: grid;
      grid-template-columns: 1fr;
      gap: 6px;
      margin: 7px 0;
    }
    .lit-pair.cols-2 {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: 10px;
      align-items: stretch;
    }
    @media (max-width: 680px) {
      .lit-bilingual.cols-2,
      .lit-pair.cols-2 {
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        gap: 7px;
      }
      .lit-bilingual.cols-2 .lit-col-box,
      .lit-pair.cols-2 .lit-col-box {
        padding: 8px 9px;
      }
    }
    .lit-col-box {
      padding: 10px 12px;
      border-radius: 10px;
      background: rgba(128,128,128,.04);
      border: 1px solid var(--line, rgba(128,128,128,.18));
    }
    .lit-col-coptic {
      background: rgba(197,155,39,.08);
      border-color: rgba(197,155,39,.42);
    }
    .lit-col-lbl {
      font-size: 11.5px;
      font-weight: 800;
      opacity: .78;
      margin-bottom: 4px;
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .lit-line { margin: 4px 0; line-height: 1.85; }
    .lit-sp {
      display: inline-block;
      font-size: 12px;
      font-weight: 800;
      padding: 2px 9px;
      border-radius: 999px;
      margin: 10px 0 4px;
    }
    .lit-sp-priest { background: rgba(139,26,46,.16); color: #9c1b32; border: 1px solid rgba(139,26,46,.35); }
    .lit-sp-deacon { background: rgba(180,126,12,.18); color: #8c5a00; border: 1px solid rgba(180,126,12,.4); }
    .lit-sp-people { background: rgba(27,94,54,.16); color: #166135; border: 1px solid rgba(27,94,54,.35); }
    [data-theme="dark"] .lit-sp-priest { background: rgba(255,110,130,.2); color: #ff9eaa; }
    [data-theme="dark"] .lit-sp-deacon { background: rgba(229,193,88,.22); color: #f7e2a0; }
    [data-theme="dark"] .lit-sp-people { background: rgba(110,224,155,.2); color: #9cf2bc; }
    .lit-rubric {
      font-size: 0.86em;
      opacity: .80;
      font-style: italic;
      padding: 5px 10px;
      border-right: 3px solid rgba(197,155,39,.65);
      background: rgba(197,155,39,.07);
      border-radius: 6px;
      margin: 6px 0;
      line-height: 1.75;
    }
    .lit-hide-rubrics .lit-rubric {
      display: none !important;
    }
    .lit-secret-badge {
      display: inline-block;
      font-size: 11px;
      padding: 1px 7px;
      border-radius: 999px;
      background: rgba(128,128,128,.18);
      margin-right: 6px;
      font-weight: 700;
    }
    .lit-font-bold .prayer, .lit-font-bold .lit-line { font-weight: 700 !important; letter-spacing: 0.1px; }
    .lit-font-naskh .prayer, .lit-font-naskh .lit-line {
      font-family: "Traditional Arabic", "Amiri", "Arabic Typesetting", "Noto Naskh Arabic", Georgia, serif !important;
      line-height: 2.0 !important;
    }
    .lit-quick-link-box {
      background: rgba(197,155,39,.12);
      border: 1.5px dashed #c59b27;
      border-radius: 12px;
      padding: 10px 13px;
      margin-bottom: 12px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 13.5px;
    }
    .lit-rd-trigger {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      white-space: nowrap;
    }
    .lit-readings-inline {
      background: linear-gradient(135deg, rgba(74, 15, 31, .07), rgba(197, 155, 39, .15));
      border: 1.5px solid #c59b27;
      border-radius: 14px;
      padding: 11px 13px;
      margin: 10px 0 14px;
      direction: rtl;
    }
    [data-theme="dark"] .lit-readings-inline {
      background: linear-gradient(135deg, rgba(229, 193, 88, .12), rgba(110, 24, 48, .32));
    }
    .lit-ri-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      margin-bottom: 8px;
      font-size: 13.5px;
    }
    .lit-ri-btns {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .lit-ri-btn {
      border: 1.5px solid rgba(197, 155, 39, .65);
      background: var(--card, #fff);
      color: var(--ink, inherit);
      border-radius: 999px;
      padding: 6px 12px;
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 800;
      cursor: pointer;
      white-space: nowrap;
      transition: transform .12s ease, background .15s ease;
    }
    .lit-ri-btn:hover {
      background: #4a0f1f;
      color: #f7e2a0;
      border-color: #e5c158;
    }
    .lit-ri-btn:active { transform: scale(.96); }
    .lit-ri-btn.is-primary {
      background: #4a0f1f;
      color: #f7e2a0;
      border-color: #e5c158;
    }
    /* === نافذة القراءات السريعة فوق الخولاجي === */
    #lit-readings-backdrop {
      position: fixed;
      inset: 0;
      z-index: 10200;
      background: rgba(15, 6, 10, .72);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 12px;
      direction: rtl;
      box-sizing: border-box;
    }
    #lit-readings-modal {
      width: min(96vw, 760px);
      max-height: 90vh;
      max-height: 90dvh;
      display: flex;
      flex-direction: column;
      background: var(--mc-card, var(--card, #fff));
      color: var(--mc-ink, var(--ink, #24141a));
      border: 2px solid #e5c158;
      border-radius: 18px;
      box-shadow: 0 18px 48px rgba(0, 0, 0, .48);
      overflow: hidden;
      font-family: inherit;
      box-sizing: border-box;
    }
    #lit-readings-modal * { box-sizing: border-box; }
    .lrm-header {
      background: linear-gradient(135deg, #4a0f1f, #6e1830);
      color: #fff6e0;
      padding: 12px 14px;
      border-bottom: 1.5px solid #e5c158;
      flex-shrink: 0;
    }
    .lrm-top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }
    .lrm-title {
      font-size: 16px;
      font-weight: 800;
      color: #ffe8a3;
      line-height: 1.35;
    }
    .lrm-sub {
      font-size: 12px;
      color: rgba(255, 246, 224, .88);
      margin-top: 2px;
      line-height: 1.4;
    }
    .lrm-top-ctls {
      display: flex;
      align-items: center;
      gap: 5px;
      flex-shrink: 0;
    }
    .lrm-hbtn {
      border: 1px solid rgba(255, 232, 163, .55);
      background: rgba(255, 255, 255, .14);
      color: #fff6e0;
      border-radius: 999px;
      padding: 5px 10px;
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 800;
      cursor: pointer;
      white-space: nowrap;
    }
    .lrm-hbtn-close {
      background: #e5c158;
      color: #2b0711;
      border-color: #ffe8a3;
      padding: 5px 12px;
    }
    .lrm-sources {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 8px;
    }
    .lrm-src-btn {
      border: 1px solid rgba(255, 232, 163, .45);
      background: rgba(0, 0, 0, .22);
      color: #fff6e0;
      border-radius: 999px;
      padding: 4px 11px;
      font-family: inherit;
      font-size: 11.5px;
      font-weight: 700;
      cursor: pointer;
    }
    .lrm-src-btn.on {
      background: #e5c158;
      color: #2b0711;
      border-color: #fff6e0;
    }
    .lrm-tabs {
      display: flex;
      gap: 6px;
      overflow-x: auto;
      padding: 9px 12px;
      background: var(--mc-card-alt, rgba(197, 155, 39, .08));
      border-bottom: 1px solid var(--mc-line, rgba(128, 128, 128, .22));
      flex-shrink: 0;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: thin;
    }
    .lrm-tab {
      flex: 0 0 auto;
      border: 1.5px solid var(--mc-line, rgba(128, 128, 128, .3));
      background: var(--mc-card, var(--card, #fff));
      color: inherit;
      border-radius: 999px;
      padding: 6px 12px;
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 800;
      cursor: pointer;
      white-space: nowrap;
    }
    .lrm-tab.on {
      background: #4a0f1f;
      color: #ffe8a3;
      border-color: #e5c158;
    }
    .lrm-body {
      flex: 1 1 auto;
      overflow-y: auto;
      padding: 14px 16px;
      -webkit-overflow-scrolling: touch;
    }
    .lrm-sec-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      flex-wrap: wrap;
      margin-bottom: 10px;
      padding-bottom: 8px;
      border-bottom: 1px dashed var(--mc-line, rgba(128, 128, 128, .25));
    }
    .lrm-reading-card {
      background: var(--mc-card-alt, rgba(128, 128, 128, .04));
      border: 1px solid var(--mc-line, rgba(128, 128, 128, .2));
      border-radius: 13px;
      padding: 12px 14px;
      margin-bottom: 12px;
    }
    .lrm-reading-card h4 {
      margin: 0 0 8px;
      font-size: 15px;
      color: var(--accent, #6e1830);
    }
    [data-theme="dark"] .lrm-reading-card h4 { color: #ffe599; }
    .lrm-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      flex-wrap: wrap;
      padding: 9px 12px;
      border-top: 1px solid var(--mc-line, rgba(128, 128, 128, .22));
      background: var(--mc-card-alt, rgba(197, 155, 39, .07));
      flex-shrink: 0;
    }
    .lrm-fbtn {
      border: 1.5px solid var(--mc-line, rgba(128, 128, 128, .32));
      background: var(--mc-card, var(--card, #fff));
      color: inherit;
      border-radius: 999px;
      padding: 6px 12px;
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 800;
      cursor: pointer;
      text-decoration: none;
      white-space: nowrap;
    }
    .lrm-fbtn:disabled { opacity: .4; cursor: default; }
    .lrm-fbtn-gold {
      background: #4a0f1f;
      color: #ffe8a3;
      border-color: #e5c158;
    }
    @media (max-width: 560px) {
      #lit-readings-backdrop { padding: 6px; }
      #lit-readings-modal { width: 100%; max-height: 94vh; max-height: 94dvh; border-radius: 14px; }
      .lrm-body { padding: 11px 12px; }
      .lrm-title { font-size: 14.5px; }
    }
    .lit-praylist-inline {
      background: linear-gradient(135deg, rgba(27, 94, 54, .07), rgba(197, 155, 39, .14));
      border: 1.5px dashed #1b5e36;
      border-radius: 14px;
      padding: 10px 13px;
      margin: 10px 0 14px;
      direction: rtl;
    }
    [data-theme="dark"] .lit-praylist-inline {
      background: linear-gradient(135deg, rgba(98, 214, 148, .12), rgba(229, 193, 88, .10));
      border-color: #67e69b;
    }
    .lit-frac-inline {
      background: linear-gradient(135deg, rgba(88, 18, 38, .08), rgba(197, 155, 39, .16));
      border: 1.5px solid #c59b27;
      border-radius: 14px;
      padding: 10px 13px;
      margin: 10px 0 14px;
      direction: rtl;
    }
    [data-theme="dark"] .lit-frac-inline {
      background: linear-gradient(135deg, rgba(229, 193, 88, .13), rgba(110, 24, 48, .30));
    }
    .lrm-pray-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 11px;
      border-radius: 10px;
      background: var(--mc-card, var(--card, #fff));
      border: 1px solid var(--mc-line, rgba(128,128,128,.22));
      margin-bottom: 6px;
      font-size: 14.5px;
      font-weight: 700;
    }
    .lrm-pray-del {
      border: 1px solid rgba(180,40,60,.35);
      background: rgba(180,40,60,.1);
      color: inherit;
      border-radius: 8px;
      padding: 3px 8px;
      font-size: 12px;
      cursor: pointer;
    }
    .lrm-pray-add {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      margin-bottom: 12px;
    }
    .lrm-pray-add input, .lrm-pray-add select {
      padding: 7px 10px;
      border-radius: 10px;
      border: 1.5px solid var(--mc-line, rgba(128,128,128,.35));
      background: var(--mc-card, var(--card, #fff));
      color: inherit;
      font-family: inherit;
      font-size: 13.5px;
    }
    .lrm-pray-add input { flex: 1; min-width: 150px; }
    .lrm-litany-quote {
      padding: 8px 11px;
      border-radius: 10px;
      background: rgba(197, 155, 39, .12);
      border-right: 3px solid #c59b27;
      font-size: 13px;
      line-height: 1.65;
      margin-bottom: 10px;
    }
    .lrm-frac-rec {
      border: 1.5px solid #e5c158 !important;
      background: rgba(229, 193, 88, .12) !important;
    }
    .lrm-search-inp {
      width: 100%;
      padding: 8px 12px;
      border-radius: 10px;
      border: 1.5px solid var(--mc-line, rgba(128,128,128,.35));
      background: var(--mc-card, var(--card, #fff));
      color: inherit;
      font-family: inherit;
      font-size: 13.5px;
      margin-bottom: 10px;
    }

    .lit-jump-pill.on {
      background: #4a0f1f;
      color: #f7e2a0;
      border-color: #e5c158;
    }
    /* === مقدمات القطمارس الطقسية (على طراز القطمارس القبطي) === */
    .lit-kat-banner {
      text-align: center;
      font-weight: 800;
      font-size: 1.02em;
      line-height: 1.85;
      color: #9c1b32;
      background: rgba(139, 26, 46, .07);
      border: 1.5px solid rgba(197, 155, 39, .45);
      border-radius: 13px;
      padding: 11px 14px;
      margin: 6px 0 12px;
    }
    [data-theme="dark"] .lit-kat-banner {
      color: #f08a8a;
      background: rgba(240, 138, 138, .09);
      border-color: rgba(240, 138, 138, .32);
    }
    .lit-kat-sec-title {
      text-align: center;
      font-weight: 800;
      font-size: 1.12em;
      color: #9e6b00;
      margin: 4px 0 6px;
    }
    [data-theme="dark"] .lit-kat-sec-title {
      color: #f0b857;
    }
    .lit-kat-intro {
      text-align: center;
      font-weight: 800;
      font-size: 0.96em;
      line-height: 1.85;
      color: #9c1b32;
      margin: 4px 0 10px;
      padding: 6px 10px;
      border-radius: 9px;
      background: rgba(139, 26, 46, .05);
    }
    [data-theme="dark"] .lit-kat-intro {
      color: #ee8686;
      background: rgba(238, 134, 134, .07);
    }
    .lit-kat-closing {
      text-align: center;
      font-weight: 800;
      font-size: 0.94em;
      line-height: 1.7;
      color: #9e6b00;
      margin: 10px 0 2px;
      padding-top: 8px;
      border-top: 1px dashed rgba(197, 155, 39, .42);
    }
    [data-theme="dark"] .lit-kat-closing {
      color: #f0c26c;
    }
    /* === وضع الصفحات والتقليب يمين/شمال في الخولاجي === */
    .lit-book-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      flex-wrap: wrap;
      margin-bottom: 8px;
      padding: 8px 10px;
      border-radius: 12px;
      background: var(--card, #fff);
      border: 1px solid var(--line, rgba(128,128,128,.24));
    }
    .lit-page-select {
      flex: 1 1 170px;
      min-width: 140px;
      max-width: 100%;
      padding: 6px 10px;
      border-radius: 999px;
      border: 1.5px solid rgba(197,155,39,.55);
      background: var(--card, #fff);
      color: inherit;
      font-family: inherit;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
    }
    .lit-progress-track {
      height: 5px;
      border-radius: 999px;
      background: rgba(197, 155, 39, .18);
      overflow: hidden;
      margin-bottom: 10px;
    }
    .lit-progress-fill {
      height: 100%;
      background: linear-gradient(90deg, #6e1830, #e5c158);
      border-radius: 999px;
      transition: width .22s ease;
    }
    .lit-page-card {
      background: var(--card, #fff);
      border: 1.5px solid var(--line, rgba(128,128,128,.24));
      border-radius: 16px;
      padding: 14px 15px;
      margin-bottom: 12px;
      box-shadow: 0 4px 14px rgba(0,0,0,.06);
      animation: litFadeIn .18s ease;
    }
    @keyframes litFadeIn {
      from { opacity: .45; transform: translateY(3px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    .lit-page-stage-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      padding: 7px 11px;
      margin: -4px -4px 10px;
      border-radius: 10px;
      background: linear-gradient(135deg, #4a0f1f, #6e1830);
      color: #f7e2a0;
      font-size: 13px;
      font-weight: 800;
      border-right: 4px solid #e5c158;
    }
    .lit-page-hdr {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 10px;
      padding-bottom: 8px;
      border-bottom: 1px dashed var(--line, rgba(128,128,128,.25));
    }
    .lit-page-hdr h3 {
      margin: 0;
      font-size: 17px;
      flex: 1 1 180px;
      line-height: 1.45;
    }
    .lit-book-btm {
      display: flex;
      align-items: stretch;
      justify-content: space-between;
      gap: 8px;
      margin-top: 12px;
      flex-wrap: wrap;
    }
    .lit-book-btm .btn {
      flex: 1 1 140px;
      justify-content: center;
      text-align: center;
      padding: 10px 12px;
      font-weight: 800;
    }
    .lit-swipe-hint {
      text-align: center;
      font-size: 12px;
      opacity: .72;
      margin-top: 7px;
    }
    .lit-search-results {
      background: var(--card, #fff);
      border: 1.5px solid var(--gold, #c59b27);
      border-radius: 12px;
      padding: 8px;
      margin: -6px 0 12px;
      max-height: 260px;
      overflow-y: auto;
      display: none;
    }
    .lit-sr-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      width: 100%;
      text-align: right;
      border: 0;
      background: transparent;
      color: inherit;
      padding: 7px 10px;
      border-radius: 8px;
      cursor: pointer;
      font-family: inherit;
      font-size: 13.5px;
    }
    .lit-sr-item:hover {
      background: rgba(197, 155, 39, .15);
    }


    /* === قداس اليوم الجاهز في كتاب واحد (v10) === */
    .lit-today-banner {
      background: linear-gradient(135deg, #4a0f1f 0%, #6e1830 58%, #3c0b19 100%);
      color: #fff6e0;
      border: 1.5px solid #e5c158;
      border-radius: 16px;
      padding: 13px 14px;
      margin-bottom: 12px;
      box-shadow: 0 8px 22px rgba(74, 15, 31, .22);
    }
    .lit-today-top {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 9px;
    }
    .lit-today-title {
      font-size: 16.5px;
      font-weight: 900;
      color: #ffe8a3;
      line-height: 1.35;
    }
    .lit-today-meta {
      font-size: 12.5px;
      color: rgba(255, 246, 224, .9);
      margin-top: 2px;
      line-height: 1.5;
    }
    .lit-today-controls {
      display: flex;
      flex-wrap: wrap;
      gap: 7px;
      align-items: center;
      padding-top: 8px;
      border-top: 1px dashed rgba(229, 193, 88, .42);
    }
    .lit-today-seg {
      display: inline-flex;
      border: 1px solid rgba(229, 193, 88, .55);
      border-radius: 999px;
      overflow: hidden;
      background: rgba(0, 0, 0, .2);
    }
    .lit-today-seg button {
      border: 0;
      background: transparent;
      color: #fff6e0;
      padding: 5px 11px;
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 800;
      cursor: pointer;
      white-space: nowrap;
    }
    .lit-today-seg button.on {
      background: #e5c158;
      color: #2b0711;
    }
    .lit-today-frac-sel {
      flex: 1 1 200px;
      min-width: 170px;
      max-width: 100%;
      padding: 5px 10px;
      border-radius: 999px;
      border: 1px solid rgba(229, 193, 88, .65);
      background: rgba(0, 0, 0, .28);
      color: #fff6e0;
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
    }
    .lit-today-frac-sel option {
      background: #2b0711;
      color: #fff6e0;
    }
    .lit-today-frac-inline-sel {
      flex: 1 1 210px;
      min-width: 160px;
      max-width: 100%;
      padding: 6px 11px;
      border-radius: 999px;
      border: 1.5px solid rgba(197, 155, 39, .65);
      background: var(--card, #fff);
      color: inherit;
      font-family: inherit;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
    }
    .lit-today-auto-badge {
      display: inline-block;
      font-size: 11px;
      padding: 2px 9px;
      border-radius: 999px;
      background: linear-gradient(135deg, #4a0f1f, #6e1830);
      color: #ffe8a3;
      border: 1px solid #e5c158;
      font-weight: 800;
    }
    .lit-page-card.is-today-auto {
      border-color: #c59b27;
      box-shadow: 0 6px 20px rgba(197, 155, 39, .15);
    }
    .lit-today-plist-box {
      background: linear-gradient(135deg, rgba(27, 94, 54, .06), rgba(197, 155, 39, .12));
      border: 1.5px solid rgba(197, 155, 39, .55);
      border-radius: 13px;
      padding: 12px 13px;
    }
    .lit-today-plist-group {
      margin-bottom: 11px;
    }
    .lit-today-plist-group h4 {
      margin: 0 0 6px;
      font-size: 14.5px;
      color: var(--accent, #6e1830);
    }
    [data-theme="dark"] .lit-today-plist-group h4 {
      color: #ffe599;
    }
    .lit-today-plist-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .lit-today-plist-chip {
      display: inline-flex;
      align-items: center;
      padding: 5px 12px;
      border-radius: 999px;
      background: var(--card, #fff);
      border: 1px solid var(--line, rgba(128,128,128,.28));
      font-size: 14px;
      font-weight: 700;
    }
    .tabs a.lit-tab-today {
      border-color: #c59b27 !important;
      font-weight: 800 !important;
    }
    .tabs a.lit-tab-today:not(.on) {
      background: rgba(197, 155, 39, .14) !important;
    }

    .wake-lock-btn.is-on {
      background: #e5c158 !important;
      color: #2b0711 !important;
      border-color: #c59b27 !important;
    }
  `;
  document.head.appendChild(st);
})();

function getLitPrefs() {
  return {
    view: store.get('lit_view', 'book'),          // 'book' (صفحات تقليب) | 'scroll' (عرض الكل)
    mode: store.get('lit_mode', 'practical'),     // 'practical' | 'full'
    rubrics: store.get('lit_rubrics', 'hide'),    // 'hide' | 'show'
    lang: store.get('lit_lang', 'both'),          // 'both' | 'ar' | 'coptic'
    cols: store.get('lit_cols', 'stack'),         // 'stack' | '2col'
    font: store.get('lit_font', 'normal'),        // 'normal' | 'bold' | 'naskh'
  };
}

function renderSpeakerBadge(role) {
  const who = role === 'priest' ? 'الكاهن' : role === 'deacon' ? 'الشماس' : 'الشعب';
  const cls = role === 'priest' ? 'lit-sp-priest' : role === 'deacon' ? 'lit-sp-deacon' : 'lit-sp-people';
  const ico = role === 'priest' ? '✝' : role === 'deacon' ? '🕯' : '🙏';
  return `<div><span class="lit-sp ${cls}">${ico} ${who}</span></div>`;
}

function formatPrayerLines(text, isCopticBox) {
  const lines = String(text || '').split('\n');
  let html = '';
  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i].trim();
    if (!ln) continue;
    const spMatch = ln.match(/^(الكاهن|الشماس|الشعب|المرتلون)\s*[:：]\s*(.*)$/);
    if (spMatch) {
      const who = spMatch[1];
      const rest = spMatch[2].trim();
      const role = who === 'الكاهن' ? 'priest' : who === 'الشماس' ? 'deacon' : 'people';
      html += renderSpeakerBadge(role);
      if (rest) html += `<div class="lit-line prayer">${esc(rest)}</div>`;
      continue;
    }
    const isRubric = !isCopticBox && /^(?:ثم ي|وهنا ي|يلتفت|يرشم|يبخر|يصعد|ينزل|وأثناء|وفي أيام|وفي حضور|ملحوظة|ملاحظة|تنبيه|هنا إن|في وجود)/.test(ln);
    if (isRubric) {
      html += `<div class="lit-rubric">📌 ${esc(ln)}</div>`;
    } else {
      html += `<div class="lit-line prayer">${esc(ln)}</div>`;
    }
  }
  return html;
}

function renderBlocksBody(blocks, prefs) {
  let html = '';
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (!Array.isArray(b) || !b.length) continue;
    const kind = b[0];
    if (kind === 'sp') {
      html += renderSpeakerBadge(b[1]);
    } else if (kind === 'h') {
      html += `<div class="lit-subhdr">✦ ${esc(b[1])}</div>`;
    } else if (kind === 'r') {
      html += `<div class="lit-rubric">📌 ${esc(b[1])}</div>`;
    } else if (kind === 'p') {
      const ar = (b[1] || '').trim();
      const co = (b[2] || '').trim();
      const hasCo = Boolean(co);
      const showAr = prefs.lang === 'both' || prefs.lang === 'ar' || !hasCo;
      const showCo = hasCo && (prefs.lang === 'both' || prefs.lang === 'coptic');
      const twoCol = showAr && showCo && prefs.cols === '2col';

      if (showAr && showCo) {
        html += `<div class="lit-pair ${twoCol ? 'cols-2' : ''}">
          <div class="lit-col-box">
            <div class="lit-col-lbl">📖 العربي</div>
            <div class="lit-line prayer">${esc(ar)}</div>
          </div>
          <div class="lit-col-box lit-col-coptic">
            <div class="lit-col-lbl">Ⲁ القبطي المعرّب</div>
            <div class="lit-line prayer">${esc(co)}</div>
          </div>
        </div>`;
      } else if (showCo) {
        html += `<div class="lit-pair"><div class="lit-col-box lit-col-coptic">
          <div class="lit-col-lbl">Ⲁ القبطي المعرّب</div>
          <div class="lit-line prayer">${esc(co)}</div>
        </div></div>`;
      } else if (ar) {
        html += `<div class="lit-pair"><div class="lit-col-box">
          <div class="lit-line prayer">${esc(ar)}</div>
        </div></div>`;
      }
    }
  }
  return html;
}

function renderRoleBlock(item, prefs, idxId) {
  if (item && item._customHtml) {
    const cls = item.role === 'priest' ? 'role-priest' : item.role === 'deacon' ? 'role-deacon' : 'role-people';
    const lbl = item._roleLabel || (item.role === 'priest' ? 'الكاهن' : item.role === 'deacon' ? 'الشماس' : 'الشعب');
    return `<details class="section lit-sec lit-is-today-auto" id="${idxId}" open>
      <summary>
        <span class="role-tag ${cls}">${esc(lbl)}</span>
        <b>${esc(item.title)}</b>
        ${item._autoBadge ? `<span class="lit-today-auto-badge">${esc(item._autoBadge)}</span>` : ''}
      </summary>
      <div class="body">${item._customHtml}</div>
    </details>`;
  }
  const cls = item.role === 'priest' ? 'role-priest' : item.role === 'deacon' ? 'role-deacon' : 'role-people';
  const lbl = item.role === 'priest' ? 'الكاهن' : item.role === 'deacon' ? 'الشماس' : 'الشعب';
  const hasBlocks = Array.isArray(item.blocks) && item.blocks.length > 0;
  const hasCo = hasBlocks
    ? Boolean(item.hasCo || item.blocks.some(b => b[0] === 'p' && b[2] && b[2].trim()))
    : Boolean(item.coptic && item.coptic.trim());

  let inner = '';
  if (hasBlocks) {
    inner = renderBlocksBody(item.blocks, prefs);
  } else {
    const showAr = prefs.lang === 'both' || prefs.lang === 'ar' || !hasCo;
    const showCo = hasCo && (prefs.lang === 'both' || prefs.lang === 'coptic');
    const twoCol = showAr && showCo && prefs.cols === '2col';

    if (showAr && showCo) {
      inner = `<div class="lit-bilingual ${twoCol ? 'cols-2' : ''}">
        <div class="lit-col-box">
          <div class="lit-col-lbl">📖 العربي</div>
          ${formatPrayerLines(item.text, false)}
        </div>
        <div class="lit-col-box lit-col-coptic">
          <div class="lit-col-lbl">Ⲁ القبطي المعرّب</div>
          ${formatPrayerLines(item.coptic, true)}
        </div>
      </div>`;
    } else if (showCo) {
      inner = `<div class="lit-col-box lit-col-coptic">
        <div class="lit-col-lbl">Ⲁ القبطي المعرّب</div>
        ${formatPrayerLines(item.coptic, true)}
      </div>`;
    } else {
      inner = `<div class="lit-col-box">${formatPrayerLines(item.text, false)}</div>`;
    }
  }

  return `<details class="section lit-sec ${item.secret ? 'lit-is-secret' : ''}" id="${idxId}" open>
    <summary>
      <span class="role-tag ${cls}">${lbl}</span>
      <b>${esc(item.title)}</b>
      ${item.secret ? '<span class="lit-secret-badge">سرية / اختيارية</span>' : ''}
      ${hasCo ? '<span class="lit-secret-badge" style="color:var(--gold,#b88a24)">Ⲁ قبطي</span>' : ''}
    </summary>
    <div class="body">${inner}</div>
  </details>`;
}

function buildFontControlHtml(prefs, targetPrefix) {
  return `
    <div class="lit-seg" title="حجم الخط">
      <button type="button" data-action="fs" data-d="-1">أ-</button>
      <button type="button" data-action="fs" data-d="1">أ+</button>
    </div>
    <div class="lit-seg" title="نوع الخط للقداس">
      <button type="button" class="${prefs.font === 'normal' ? 'on' : ''}" data-action="${targetPrefix}-font" data-v="normal">عادي</button>
      <button type="button" class="${prefs.font === 'bold' ? 'on' : ''}" data-action="${targetPrefix}-font" data-v="bold">عريض</button>
      <button type="button" class="${prefs.font === 'naskh' ? 'on' : ''}" data-action="${targetPrefix}-font" data-v="naskh">خط نسخ</button>
    </div>`;
}


/* ============================================================
   محرك القراءات اليومية السريع داخل الخولاجي (البولس • الكاثوليكون • الإبركسيس • السنكسار • الإنجيل)
   يعمل أوفلاين ١٠٠٪ ويعود لنفس سطر الصلاة عند الإغلاق بدون فقدان التمرير
   ============================================================ */
function litCleanSynText(s) {
  if (typeof cleanSynHtml === 'function') return cleanSynHtml(s);
  return String(s || '')
    .replace(/<\s*\/\s*p\s*>\s*<\s*p[^>]*>/gi, '\n\n')
    .replace(/<\s*br\s*\/?\s*>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function litGetSynaxToday(m, d) {
  if (typeof getSynaxStories === 'function') return getSynaxStories(m, d);
  const key = m + '-' + d;
  if (window.SYNAXARIUM_FULL && Array.isArray(window.SYNAXARIUM_FULL[key])) return window.SYNAXARIUM_FULL[key];
  if (typeof SYNAXARIUM !== 'undefined' && SYNAXARIUM[key]) return [{ t: SYNAXARIUM[key], b: '' }];
  return [];
}

function litGetTodayReadingsBundle() {
  const now = new Date();
  const hasCal = typeof CopticCal !== 'undefined' && typeof CopticCal.dayInfo === 'function';
  const info = hasCal ? CopticCal.dayInfo(now) : null;
  const m = info ? info.coptic.month : 1;
  const d = info ? info.coptic.day : 1;
  const dow = now.getDay(); // 0=الأحد .. 6=السبت
  const K = window.KATAMEROS_FULL || null;
  const copticLabel = info
    ? `${CopticCal.WEEKDAYS[dow]} — ${CopticCal.fmtCoptic(info.coptic)}`
    : 'قراءات اليوم';
  const shortCoptic = info ? `${d} ${CopticCal.MONTHS[m - 1]}` : 'اليوم';
  const stories = litGetSynaxToday(m, d);
  const sources = [];
  let paschaNotice = false;

  if (K) {
    // 1) الكشف التلقائي عن الصوم الكبير أو البصخة أو الخماسين المقدسة
    let easterFixed = null;
    if (hasCal && typeof CopticCal.yearEvents === 'function') {
      try {
        const evs = CopticCal.yearEvents(now.getFullYear()) || [];
        const eObj = evs.find(x => x && x.type === 'lord-major' && String(x.name || '').indexOf('القيامة') !== -1);
        if (eObj && typeof eObj.fixed === 'number') easterFixed = eObj.fixed;
      } catch (e) {}
    }

    const todayFixed = (hasCal && typeof CopticCal.dateToFixed === 'function') ? CopticCal.dateToFixed(now) : null;
    const diffEaster = (easterFixed !== null && todayFixed !== null) ? (todayFixed - easterFixed) : null;

    if (diffEaster !== null && diffEaster >= -56 && diffEaster <= -8 && K.lent) {
      const wk = Math.floor((diffEaster + 56) / 7);
      const lKey = `${wk}-${dow}`;
      if (K.lent[lKey]) {
        sources.push({ id: 'lent', label: '🌿 الصوم الكبير', rec: K.lent[lKey] });
      }
    } else if (diffEaster !== null && diffEaster >= -7 && diffEaster <= -1) {
      paschaNotice = true;
    } else if (diffEaster !== null && diffEaster >= 0 && diffEaster <= 49 && K.pentecost) {
      let pKey = '';
      if (diffEaster === 0) {
        pKey = K.pentecost['0-0'] ? '0-0' : '1-0';
      } else if (K.pentecost['0-1']) {
        pKey = `${Math.floor(diffEaster / 7)}-${dow}`;
      } else {
        pKey = `${Math.floor((diffEaster - 1) / 7) + 1}-${dow}`;
      }
      if (K.pentecost[pKey]) {
        sources.push({ id: 'pentecost', label: '✨ الخماسين المقدسة', rec: K.pentecost[pKey] });
      }
    }

    // 2) قراءات آحاد الشهور القبطية (إذا كان اليوم أحداً ولم يكن عيداً سيدياً كبيراً ثابتاً)
    const isMajorLordFeast = Boolean(info && Array.isArray(info.feasts) && info.feasts.some(f => f && f.type === 'lord-major'));
    if (dow === 0 && K.sundays) {
      const sundayIdx = Math.min(5, Math.ceil(d / 7));
      const sRec = K.sundays[`${m}-${sundayIdx}`];
      if (sRec) {
        const sObj = { id: 'sunday', label: '☀️ أحد اليوم', rec: sRec };
        if (isMajorLordFeast) sources.push(sObj);
        else sources.unshift(sObj);
      }
    }

    // 3) قراءات القطمارس السنوي ليوم اليوم
    const aRec = K.annual && K.annual[`${m}-${d}`];
    if (aRec) {
      const aObj = { id: 'annual', label: `📆 السنوي (${shortCoptic})`, rec: aRec };
      if (isMajorLordFeast && sources.length && sources[0].id === 'sunday') sources.unshift(aObj);
      else sources.push(aObj);
    }
  }

  return { m, d, dow, info, copticLabel, shortCoptic, stories, sources, paschaNotice };
}

function litBuildInlineReadingsCard(tab) {
  const b = litGetTodayReadingsBundle();
  const isBokhour = tab === 'bokhour';
  const primaryRec = b.sources.length ? b.sources[0].rec : null;
  const occText = primaryRec && primaryRec.n ? ` — ${esc(primaryRec.n)}` : '';

  if (isBokhour) {
    return `<div class="lit-readings-inline">
      <div class="lit-ri-head">
        <b>📖 قراءات اليوم (${esc(b.shortCoptic)})${occText}</b>
        <span class="muted" style="font-size:12px">تُفتح فوق الصلاة وترجعك لنفس السطر</span>
      </div>
      <div class="lit-ri-btns">
        <button type="button" class="lit-ri-btn is-primary" data-action="lit-readings" data-part="bokhour" data-ctx="bokhour">🌅 مزمور وإنجيل عشية وباكر</button>
        <button type="button" class="lit-ri-btn" data-action="lit-readings" data-part="syn" data-ctx="bokhour">🕊 السنكسار</button>
        <button type="button" class="lit-ri-btn" data-action="lit-readings" data-part="x" data-ctx="bokhour">📖 الإبركسيس</button>
        <button type="button" class="lit-ri-btn" data-action="lit-readings" data-part="gospel" data-ctx="bokhour">✝ إنجيل القداس</button>
      </div>
    </div>`;
  }

  return `<div class="lit-readings-inline">
    <div class="lit-ri-head">
      <b>📖 قراءات قداس اليوم (${esc(b.shortCoptic)})${occText}</b>
      <span class="muted" style="font-size:12px">تُفتح في نافذة سريعة بدون ما تضيع مكانك</span>
    </div>
    <div class="lit-ri-btns">
      <button type="button" class="lit-ri-btn" data-action="lit-readings" data-part="p" data-ctx="${esc(tab)}">✉ البولس</button>
      <button type="button" class="lit-ri-btn" data-action="lit-readings" data-part="c" data-ctx="${esc(tab)}">✉ الكاثوليكون</button>
      <button type="button" class="lit-ri-btn is-primary" data-action="lit-readings" data-part="x" data-ctx="${esc(tab)}">📖 الإبركسيس</button>
      <button type="button" class="lit-ri-btn" data-action="lit-readings" data-part="syn" data-ctx="${esc(tab)}">🕊 السنكسار</button>
      <button type="button" class="lit-ri-btn is-primary" data-action="lit-readings" data-part="gospel" data-ctx="${esc(tab)}">✝ المزمور والإنجيل</button>
    </div>
  </div>`;
}


/* ============================================================
   المقدمات والختامات الطقسية للقطمارس (العشية • باكر • البولس • الكاثوليكون • الإبركسيس • القداس)
   ============================================================ */
window.CopticLitIntros = (function () {
  const EVANGELISTS = {
    39: 'متى',
    40: 'مرقس',
    41: 'لوقا',
    42: 'يوحنا',
  };

  const PAULINE_NAMES = {
    44: 'إلى أهل رومية',
    45: 'الأولى إلى أهل كورنثوس',
    46: 'الثانية إلى أهل كورنثوس',
    47: 'إلى أهل غلاطية',
    48: 'إلى أهل أفسس',
    49: 'إلى أهل فيلبي',
    50: 'إلى أهل كولوسي',
    51: 'الأولى إلى أهل تسالونيكي',
    52: 'الثانية إلى أهل تسالونيكي',
    53: 'الأولى إلى تلميذه تيموثاوس',
    54: 'الثانية إلى تلميذه تيموثاوس',
    55: 'إلى تلميذه تيطس',
    56: 'إلى فليمون',
    57: 'إلى العبرانيين',
  };

  const CATHOLIC_NAMES = {
    58: 'يعقوب الرسول',
    59: 'بطرس الرسول الأولى',
    60: 'بطرس الرسول الثانية',
    61: 'يوحنا الرسول الأولى',
    62: 'يوحنا الرسول الثانية',
    63: 'يوحنا الرسول الثالثة',
    64: 'يهوذا الرسول',
  };

  function norm(s) {
    return String(s || '')
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه');
  }

  function detectEvangelist(ref, labelText) {
    if (ref && EVANGELISTS[ref.b]) return EVANGELISTS[ref.b];
    const n = norm(labelText);
    if (/متي/.test(n)) return 'متى';
    if (/مرقس/.test(n)) return 'مرقس';
    if (/لوقا/.test(n)) return 'لوقا';
    if (/يوحنا/.test(n) && !/الاولي|الثانيه|الثالثه|١|٢|٣|1|2|3|رساله/.test(n)) return 'يوحنا';
    return '';
  }

  function detectPauline(ref, labelText) {
    if (ref && PAULINE_NAMES[ref.b]) return PAULINE_NAMES[ref.b];
    const n = norm(labelText);
    if (/روميه/.test(n)) return PAULINE_NAMES[44];
    if (/كورنثوس.*(?:2|٢|ثاني)/.test(n) || /(?:2|٢)\s*كورنثوس/.test(n)) return PAULINE_NAMES[46];
    if (/كورنثوس/.test(n)) return PAULINE_NAMES[45];
    if (/غلاطيه/.test(n)) return PAULINE_NAMES[47];
    if (/افسس/.test(n)) return PAULINE_NAMES[48];
    if (/فيلبي/.test(n)) return PAULINE_NAMES[49];
    if (/كولوسي/.test(n)) return PAULINE_NAMES[50];
    if (/تسالونيكي.*(?:2|٢|ثاني)/.test(n) || /(?:2|٢)\s*تسالونيكي/.test(n)) return PAULINE_NAMES[52];
    if (/تسالونيكي/.test(n)) return PAULINE_NAMES[51];
    if (/تيموثاوس.*(?:2|٢|ثاني)/.test(n) || /(?:2|٢)\s*تيموثاوس/.test(n)) return PAULINE_NAMES[54];
    if (/تيموثاوس/.test(n)) return PAULINE_NAMES[53];
    if (/تيطس/.test(n)) return PAULINE_NAMES[55];
    if (/فليمون/.test(n)) return PAULINE_NAMES[56];
    if (/عبراني/.test(n)) return PAULINE_NAMES[57];
    return '';
  }

  function detectCatholic(ref, labelText) {
    if (ref && CATHOLIC_NAMES[ref.b]) return CATHOLIC_NAMES[ref.b];
    const n = norm(labelText);
    if (/يعقوب/.test(n)) return CATHOLIC_NAMES[58];
    if (/بطرس.*(?:2|٢|ثاني)/.test(n) || /(?:2|٢)\s*بطرس/.test(n)) return CATHOLIC_NAMES[60];
    if (/بطرس/.test(n)) return CATHOLIC_NAMES[59];
    if (/يوحنا.*(?:3|٣|ثالث)/.test(n) || /(?:3|٣)\s*يوحنا/.test(n)) return CATHOLIC_NAMES[63];
    if (/يوحنا.*(?:2|٢|ثاني)/.test(n) || /(?:2|٢)\s*يوحنا/.test(n)) return CATHOLIC_NAMES[62];
    if (/يوحنا/.test(n)) return CATHOLIC_NAMES[61];
    if (/يهوذا/.test(n)) return CATHOLIC_NAMES[64];
    return '';
  }

  function formatRefNums(ref, labelText) {
    if (ref && ref.c) {
      if (ref.v && ref.v2 && ref.v !== ref.v2) return `( ${ref.c} : ${ref.v} - ${ref.v2} )`;
      if (ref.v) return `( ${ref.c} : ${ref.v} )`;
      return `( ${ref.c} )`;
    }
    const m = String(labelText || '').match(/([\d٠-٩]+)\s*[:：]\s*([\d٠-٩]+(?:\s*[-–—،,]\s*[\d٠-٩]+)?)/);
    if (m) return `( ${m[1]} : ${m[2]} )`;
    return '';
  }

  function gospelStandBanner(evangelist) {
    const evPart = evangelist
      ? `فصلٌ من بشارةِ معلمنا مار ${evangelist} البشيرِ والتلميذِ الطاهرِ بركاتُه على جميعِنا آمين.`
      : 'فصلٌ من البشارةِ المقدسةِ بركاتُها على جميعِنا آمين.';
    return `قفوا بخوفٍ أمامَ اللهِ وانصتوا لسماعِ الإنجيلِ المقدس. ${evPart}`;
  }

  function psalmIntro(ref, labelText) {
    const nums = formatRefNums(ref, labelText);
    return `من مزاميرِ أبينا داودَ النبيِّ والملكِ بركتُه علينا آمين${nums ? ' ' + nums : ''}`;
  }

  function gospelIntro(ref, labelText) {
    const nums = formatRefNums(ref, labelText);
    return `مباركٌ الآتي باسمِ الربِّ إلهِ القوات، ربُّنا وإلهُنا ومخلّصُنا وملكُنا كلُّنا يسوعُ المسيحُ ابنُ اللهِ الحيِّ الذي له المجدُ الدائمُ إلى الأبدِ آمين${nums ? ' ' + nums : ''}`;
  }

  function paulineIntro(ref, labelText) {
    const ep = detectPauline(ref, labelText);
    const nums = formatRefNums(ref, labelText);
    return `بولسُ عبدُ ربنا يسوعَ المسيحِ المدعو رسولاً، المفرزُ لبشرى الله — فصلٌ من رسالةِ معلمنا بولسَ الرسولِ${ep ? ' ' + ep : ''} بركتُه على جميعِنا آمين${nums ? ' ' + nums : ''}`;
  }

  function catholicIntro(ref, labelText) {
    const ca = detectCatholic(ref, labelText);
    const nums = formatRefNums(ref, labelText);
    return `الكاثوليكون — فصلٌ من رسالةِ معلمنا ${ca || 'الرسول'} بركتُه على جميعِنا آمين${nums ? ' ' + nums : ''}`;
  }

  function actsIntro(ref, labelText) {
    const nums = formatRefNums(ref, labelText);
    return `الإبركسيس — فصلٌ من أعمالِ آبائنا الرسلِ الأطهارِ المشمولين بنعمةِ الروحِ القدسِ بركتُهم المقدسةُ فلتكن معنا آمين${nums ? ' ' + nums : ''}`;
  }

  const CLOSINGS = {
    psalm: 'هللويا.',
    gospel: 'والمجدُ للهِ دائماً أبدياً آمين.',
    pauline: 'نعمةُ اللهِ الآبِ فلتكن مع جميعِكم يا آبائي وإخوتي آمين.',
    catholic: 'لا تحبوا العالم ولا الأشياء التي في العالم، لأن العالم يمضي وشهوته معه، أما من يصنع مشيئة الله فيثبت إلى الأبد. آمين.',
    acts: 'لم تزل كلمةُ الربِّ تنمو وتزداد وتعتز وتثبت في بيعةِ اللهِ المقدسةِ. آمين.',
  };

  return {
    detectEvangelist,
    detectPauline,
    detectCatholic,
    formatRefNums,
    gospelStandBanner,
    psalmIntro,
    gospelIntro,
    paulineIntro,
    catholicIntro,
    actsIntro,
    CLOSINGS,
  };
})();

function litRenderRefsHtml(refs, titlePrefix, kind) {
  if (!refs || !refs.length) return '';
  const canRender = (typeof hasBible !== 'undefined' && hasBible && typeof renderVerses === 'function');
  const CI = window.CopticLitIntros;
  return refs.map(r => {
    const lbl = (typeof refLabel === 'function') ? refLabel(r) : '';
    const hdr = titlePrefix ? `${titlePrefix} — ${lbl}` : lbl;
    const versesHtml = canRender
      ? renderVerses(r)
      : `<div class="muted">نص الكتاب المقدس غير متاح حالياً (${esc(lbl)}).</div>`;

    let introHtml = '';
    let closingHtml = '';
    if (CI && kind) {
      let introTxt = '';
      if (kind === 'psalm') introTxt = CI.psalmIntro(r, lbl);
      else if (kind === 'gospel') introTxt = CI.gospelIntro(r, lbl);
      else if (kind === 'pauline') introTxt = CI.paulineIntro(r, lbl);
      else if (kind === 'catholic') introTxt = CI.catholicIntro(r, lbl);
      else if (kind === 'acts') introTxt = CI.actsIntro(r, lbl);
      if (introTxt) introHtml = `<div class="lit-kat-intro">${esc(introTxt)}</div>`;
      if (CI.CLOSINGS[kind]) {
        const alreadyHas = kind === 'psalm' && /هللويا/.test(versesHtml);
        if (!alreadyHas) closingHtml = `<div class="lit-kat-closing">${esc(CI.CLOSINGS[kind])}</div>`;
      }
    }

    return `<div class="lrm-reading-card">
      <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:6px">
        <h4 style="margin:0;flex:1">${esc(hdr)}</h4>
        <a class="lrm-fbtn lrm-open-chap" href="#/bible/${r.b}/${r.c}" style="font-size:11.5px;padding:3px 9px">افتح الإصحاح</a>
      </div>
      ${introHtml}
      ${versesHtml}
      ${closingHtml}
    </div>`;
  }).join('');
}

function litRenderGospelPairHtml(psalmRefs, gospelRefs, psalmTitle, gospelTitle) {
  const hasP = Array.isArray(psalmRefs) && psalmRefs.length > 0;
  const hasG = Array.isArray(gospelRefs) && gospelRefs.length > 0;
  if (!hasP && !hasG) return '';
  let banner = '';
  if (hasG && window.CopticLitIntros) {
    const firstG = gospelRefs[0];
    const gLbl = (typeof refLabel === 'function') ? refLabel(firstG) : '';
    const ev = window.CopticLitIntros.detectEvangelist(firstG, gLbl);
    banner = `<div class="lit-kat-banner">${esc(window.CopticLitIntros.gospelStandBanner(ev))}</div>`;
  }
  return banner
    + (hasP ? litRenderRefsHtml(psalmRefs, psalmTitle, 'psalm') : '')
    + (hasG ? litRenderRefsHtml(gospelRefs, gospelTitle, 'gospel') : '');
}


let litModalKeyHandler = null;
let litModalHashHandler = null;

function closeLiturgyReadingsModal() {
  const bg = document.getElementById('lit-readings-backdrop');
  if (bg) bg.remove();
  if (litModalKeyHandler) {
    document.removeEventListener('keydown', litModalKeyHandler);
    litModalKeyHandler = null;
  }
  if (litModalHashHandler) {
    window.removeEventListener('hashchange', litModalHashHandler);
    litModalHashHandler = null;
  }
  document.body.style.overflow = '';
}

function openLiturgyReadingsModal(initialPart, contextTab) {
  closeLiturgyReadingsModal();

  const bundle = litGetTodayReadingsBundle();
  let srcIdx = 0;
  let activePart = initialPart || (contextTab === 'bokhour' ? 'bokhour' : 'p');
  let modalSpoke = false;

  const bg = document.createElement('div');
  bg.id = 'lit-readings-backdrop';
  bg.setAttribute('role', 'dialog');
  bg.setAttribute('aria-modal', 'true');
  bg.setAttribute('aria-label', 'قراءات اليوم الليتورجية');

  const modal = document.createElement('div');
  modal.id = 'lit-readings-modal';
  const prefs = getLitPrefs();
  if (prefs.font === 'bold') modal.classList.add('lit-font-bold');
  else if (prefs.font === 'naskh') modal.classList.add('lit-font-naskh');

  bg.appendChild(modal);
  document.body.appendChild(bg);
  document.body.style.overflow = 'hidden';

  const getTabsForRec = (rec) => {
    const list = [];
    if (rec && rec.pr && rec.pr.length) list.push({ id: 'pr', label: '📜 النبوات' });
    if (rec && ((rec.vp && rec.vp.length) || (rec.vg && rec.vg.length) || (rec.mp && rec.mp.length) || (rec.mg && rec.mg.length))) {
      if (contextTab === 'bokhour') list.unshift({ id: 'bokhour', label: '🌅 عشية وباكر' });
      else list.push({ id: 'bokhour', label: '🌅 عشية وباكر' });
    }
    if (rec && rec.p && rec.p.length) list.push({ id: 'p', label: '✉ البولس' });
    if (rec && rec.c && rec.c.length) list.push({ id: 'c', label: '✉ الكاثوليكون' });
    if (rec && rec.x && rec.x.length) list.push({ id: 'x', label: '📖 الإبركسيس' });
    list.push({ id: 'syn', label: '🕊 السنكسار' });
    if (rec && ((rec.lp && rec.lp.length) || (rec.lg && rec.lg.length))) {
      list.push({ id: 'gospel', label: '✝ المزمور والإنجيل' });
    }
    if (rec) list.push({ id: 'all', label: '📋 الكل' });
    return list;
  };

  const renderPartHtml = (partId, rec) => {
    if (partId === 'syn') {
      if (!bundle.stories.length) {
        return `<div class="lrm-reading-card"><p class="muted" style="margin:0">تذكار جميع الشهداء والقديسين الأبرار ليوم ${esc(bundle.shortCoptic)}، صلواتهم تكون معنا آمين.</p></div>`;
      }
      return bundle.stories.map(st => `<div class="lrm-reading-card">
        <h4>🕊 ${esc(st.t)}</h4>
        ${st.b ? `<div class="prayer" style="white-space:pre-line">${esc(litCleanSynText(st.b))}</div>` : '<p class="muted" style="margin:0">صلواتهم وشفاعتهم تكون معنا آمين.</p>'}
      </div>`).join('');
    }

    if (!rec) {
      return `<div class="lrm-reading-card"><p class="muted" style="margin:0">لا توجد قراءات مسجلة لهذا اليوم في القطمارس المحلي.</p></div>`;
    }

    if (partId === 'p') {
      return litRenderRefsHtml(rec.p, '✉ البولس', 'pauline');
    }
    if (partId === 'c') {
      return litRenderRefsHtml(rec.c, '✉ الكاثوليكون', 'catholic');
    }
    if (partId === 'x') {
      return litRenderRefsHtml(rec.x, '📖 الإبركسيس', 'acts');
    }
    if (partId === 'pr') {
      return litRenderRefsHtml(rec.pr, '📜 نبوات الصوم الكبير');
    }
    if (partId === 'gospel') {
      return litRenderGospelPairHtml(rec.lp, rec.lg, '🎵 مزمور القداس', '✝ إنجيل القداس');
    }
    if (partId === 'bokhour') {
      return litRenderGospelPairHtml(rec.vp, rec.vg, '🕯 مزمور عشية', '🕯 إنجيل عشية')
        + litRenderGospelPairHtml(rec.mp, rec.mg, '☀ مزمور باكر', '☀ إنجيل باكر');
    }
    if (partId === 'all') {
      return (rec.pr && rec.pr.length ? litRenderRefsHtml(rec.pr, '📜 النبوات') : '')
        + litRenderRefsHtml(rec.p, '✉ البولس', 'pauline')
        + litRenderRefsHtml(rec.c, '✉ الكاثوليكون', 'catholic')
        + litRenderRefsHtml(rec.x, '📖 الإبركسيس', 'acts')
        + (bundle.stories.length ? `<div class="lrm-reading-card"><h4>🕊 سنكسار اليوم (${esc(bundle.shortCoptic)})</h4>${bundle.stories.map(st => `<div style="margin-bottom:10px"><b>• ${esc(st.t)}</b>${st.b ? `<div class="prayer" style="white-space:pre-line;margin-top:4px">${esc(litCleanSynText(st.b))}</div>` : ''}</div>`).join('')}</div>` : '')
        + litRenderGospelPairHtml(rec.lp, rec.lg, '🎵 مزمور القداس', '✝ إنجيل القداس');
    }
    return '';
  };

  const renderModal = () => {
    const curSrc = bundle.sources[srcIdx] || null;
    const rec = curSrc ? curSrc.rec : null;
    const tabs = getTabsForRec(rec);
    if (!tabs.some(t => t.id === activePart)) {
      activePart = tabs.length ? tabs[0].id : 'syn';
    }
    const curTabIdx = tabs.findIndex(t => t.id === activePart);
    const prevTab = curTabIdx > 0 ? tabs[curTabIdx - 1] : null;
    const nextTab = (curTabIdx >= 0 && curTabIdx < tabs.length - 1) ? tabs[curTabIdx + 1] : null;

    const subLine = [
      bundle.copticLabel,
      rec && rec.n ? rec.n : ''
    ].filter(Boolean).join(' • ');

    const sourcesHtml = bundle.sources.length > 1
      ? `<div class="lrm-sources">${bundle.sources.map((s, i) =>
          `<button type="button" class="lrm-src-btn ${i === srcIdx ? 'on' : ''}" data-lrm-src="${i}">${esc(s.label)}</button>`
        ).join('')}</div>`
      : '';

    const paschaHtml = bundle.paschaNotice
      ? `<div class="lrm-reading-card" style="border-color:#e5c158">
          <b>✝ نحن في أسبوع الآلام المقدس (البصخة)</b>
          <div class="muted" style="font-size:13px;margin:4px 0 8px">قراءات ساعات البصخة النهارية والليلية موجودة بالكامل في قسم أسبوع الآلام.</div>
          <a class="lrm-fbtn lrm-fbtn-gold lrm-open-chap" href="#/pascha">✝ افتح قراءات البصخة المقدسة</a>
        </div>`
      : '';

    modal.innerHTML = `
      <div class="lrm-header">
        <div class="lrm-top">
          <div style="flex:1;min-width:180px">
            <div class="lrm-title">📖 قراءات اليوم الليتورجية</div>
            <div class="lrm-sub">${esc(subLine)}</div>
          </div>
          <div class="lrm-top-ctls">
            <button type="button" class="lrm-hbtn" id="lrm-fm" title="تصغير الخط">أ-</button>
            <button type="button" class="lrm-hbtn" id="lrm-fp" title="تكبير الخط">أ+</button>
            <button type="button" class="lrm-hbtn lrm-hbtn-close" id="lrm-close">✕ عودة للقداس</button>
          </div>
        </div>
        ${sourcesHtml}
      </div>
      <div class="lrm-tabs" id="lrm-tabs">
        ${tabs.map(t => `<button type="button" class="lrm-tab ${t.id === activePart ? 'on' : ''}" data-lrm-tab="${t.id}">${t.label}</button>`).join('')}
      </div>
      <div class="lrm-body" id="lrm-body">
        ${paschaHtml}
        <div class="lrm-sec-bar">
          <b>${tabs[curTabIdx] ? tabs[curTabIdx].label : 'القراءات'}</b>
          <div class="row" style="gap:5px;flex-wrap:wrap">
            <button type="button" class="lrm-fbtn" id="lrm-copy" style="padding:4px 10px;font-size:12px">📋 نسخ</button>
            <button type="button" class="lrm-fbtn" id="lrm-speak" data-target="#lrm-text-wrap" style="padding:4px 10px;font-size:12px">🔊 استماع</button>
            <button type="button" class="lrm-fbtn" id="lrm-stop" style="padding:4px 10px;font-size:12px">⏹</button>
          </div>
        </div>
        <div id="lrm-text-wrap">${renderPartHtml(activePart, rec)}</div>
      </div>
      <div class="lrm-footer">
        <div class="row" style="gap:6px;flex-wrap:wrap">
          <button type="button" class="lrm-fbtn" id="lrm-prev" ${prevTab ? '' : 'disabled'}>➡ ${prevTab ? prevTab.label : 'السابق'}</button>
          <button type="button" class="lrm-fbtn lrm-fbtn-gold" id="lrm-next" ${nextTab ? '' : 'disabled'}>${nextTab ? nextTab.label : 'نهاية القراءات'} ⬅</button>
        </div>
        <div class="row" style="gap:6px;flex-wrap:wrap">
          <a class="lrm-fbtn lrm-open-chap" href="#/katamaros/today">📑 القطمارس</a>
          <button type="button" class="lrm-fbtn lrm-fbtn-gold" id="lrm-done">✅ العودة للقداس</button>
        </div>
      </div>`;

    const doClose = () => {
      if (modalSpoke && typeof Actions === 'object' && typeof Actions.stopspeak === 'function') {
        try { Actions.stopspeak(); } catch (e) {}
      }
      closeLiturgyReadingsModal();
    };

    modal.querySelector('#lrm-close').addEventListener('click', doClose);
    modal.querySelector('#lrm-done').addEventListener('click', doClose);

    modal.querySelector('#lrm-fm').addEventListener('click', () => {
      if (typeof settings !== 'undefined' && typeof saveSettings === 'function') {
        settings.fs = Math.max(14, Math.min(34, settings.fs - 2));
        saveSettings();
      }
    });
    modal.querySelector('#lrm-fp').addEventListener('click', () => {
      if (typeof settings !== 'undefined' && typeof saveSettings === 'function') {
        settings.fs = Math.max(14, Math.min(34, settings.fs + 2));
        saveSettings();
      }
    });

    modal.querySelectorAll('[data-lrm-src]').forEach(btn => {
      btn.addEventListener('click', () => {
        srcIdx = Number(btn.getAttribute('data-lrm-src')) || 0;
        renderModal();
      });
    });

    modal.querySelectorAll('[data-lrm-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        activePart = btn.getAttribute('data-lrm-tab');
        renderModal();
        const bodyEl = modal.querySelector('#lrm-body');
        if (bodyEl) bodyEl.scrollTop = 0;
      });
    });

    const prevBtn = modal.querySelector('#lrm-prev');
    if (prevBtn && prevTab) {
      prevBtn.addEventListener('click', () => {
        activePart = prevTab.id;
        renderModal();
        const bodyEl = modal.querySelector('#lrm-body');
        if (bodyEl) bodyEl.scrollTop = 0;
      });
    }
    const nextBtn = modal.querySelector('#lrm-next');
    if (nextBtn && nextTab) {
      nextBtn.addEventListener('click', () => {
        activePart = nextTab.id;
        renderModal();
        const bodyEl = modal.querySelector('#lrm-body');
        if (bodyEl) bodyEl.scrollTop = 0;
      });
    }

    modal.querySelector('#lrm-copy').addEventListener('click', () => {
      const el = modal.querySelector('#lrm-text-wrap');
      if (el && navigator.clipboard) {
        navigator.clipboard.writeText(el.innerText);
        if (typeof toast === 'function') toast('📋 تم نسخ القراءة');
      }
    });
    modal.querySelector('#lrm-speak').addEventListener('click', (ev) => {
      if (typeof Actions === 'object' && typeof Actions.speak === 'function') {
        modalSpoke = true;
        Actions.speak(ev.currentTarget);
      }
    });
    modal.querySelector('#lrm-stop').addEventListener('click', () => {
      modalSpoke = false;
      if (typeof Actions === 'object' && typeof Actions.stopspeak === 'function') {
        Actions.stopspeak();
      }
    });

    modal.querySelectorAll('.lrm-open-chap').forEach(a => {
      a.addEventListener('click', () => closeLiturgyReadingsModal());
    });

    const textWrapEl = modal.querySelector('#lrm-text-wrap');
    if (textWrapEl) {
      textWrapEl.addEventListener('click', (ev) => {
        if (ev.target && ev.target.closest && ev.target.closest('[data-action="verse"]')) {
          ev.stopPropagation();
        }
      });
    }

    const activeTabEl = modal.querySelector('.lrm-tab.on');
    if (activeTabEl && activeTabEl.scrollIntoView) {
      try { activeTabEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); } catch (e) {}
    }
  };

  bg.addEventListener('click', (e) => {
    if (e.target === bg) {
      if (modalSpoke && typeof Actions === 'object' && typeof Actions.stopspeak === 'function') {
        try { Actions.stopspeak(); } catch (err) {}
      }
      closeLiturgyReadingsModal();
    }
  });

  litModalKeyHandler = (e) => {
    if (e.key === 'Escape') {
      if (modalSpoke && typeof Actions === 'object' && typeof Actions.stopspeak === 'function') {
        try { Actions.stopspeak(); } catch (err) {}
      }
      closeLiturgyReadingsModal();
    }
  };
  document.addEventListener('keydown', litModalKeyHandler);

  litModalHashHandler = () => closeLiturgyReadingsModal();
  window.addEventListener('hashchange', litModalHashHandler);

  renderModal();
}


/* ============================================================
   محرك منع قفل الشاشة أثناء الصلاة (Wake Lock API)
   يعمل في الخولاجي والأجبية والتسبحة والبصخة ويُغلق تلقائياً عند الخروج
   ============================================================ */
(function initChurchWakeLock() {
  if (window.ChurchWakeLock) return;
  let active = false;
  let sentinel = null;

  function syncButtons() {
    document.querySelectorAll('.wake-lock-btn').forEach(btn => {
      btn.classList.toggle('is-on', active);
      btn.classList.toggle('gold', active);
      btn.classList.toggle('ghost', !active);
      btn.textContent = active ? '☀️ الشاشة مضيئة' : '☀️ إبقاء الشاشة';
      btn.title = active ? 'اضغط لإلغاء إبقاء الشاشة مضيئة' : 'منع قفل الشاشة أثناء الصلاة';
    });
  }

  async function requestLock() {
    if (!('wakeLock' in navigator) || !navigator.wakeLock || typeof navigator.wakeLock.request !== 'function') {
      return false;
    }
    try {
      sentinel = await navigator.wakeLock.request('screen');
      sentinel.addEventListener('release', () => {
        sentinel = null;
        if (!active) syncButtons();
      });
      return true;
    } catch (e) {
      sentinel = null;
      return false;
    }
  }

  async function releaseLock(silent) {
    active = false;
    const s = sentinel;
    sentinel = null;
    if (s) {
      try { await s.release(); } catch (e) {}
    }
    syncButtons();
    if (!silent && typeof toast === 'function') {
      toast('🌙 تم إلغاء إبقاء الشاشة مضيئة');
    }
  }

  async function toggle() {
    if (active) {
      await releaseLock(false);
      return false;
    }
    if (!('wakeLock' in navigator) || !navigator.wakeLock) {
      if (typeof toast === 'function') toast('⚠️ متصفح هذا الجهاز لا يدعم منع قفل الشاشة تلقائياً');
      return false;
    }
    const ok = await requestLock();
    if (ok) {
      active = true;
      syncButtons();
      if (typeof toast === 'function') toast('☀️ ستبقى الشاشة مضيئة طوال وقت الصلاة');
      return true;
    }
    if (typeof toast === 'function') toast('⚠️ تعذر تفعيل إبقاء الشاشة الآن (تأكد من إيقاف وضع توفير البطارية)');
    return false;
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && active && !sentinel) {
      requestLock().then(ok => {
        if (!ok) { active = false; syncButtons(); }
      });
    }
  });

  window.addEventListener('hashchange', () => {
    if (!active) return;
    const h = (location.hash || '').toLowerCase();
    const keepOn = /^#\/(liturgy|agpeya|tasbeha|pascha|prayers)/.test(h);
    if (!keepOn) releaseLock(true);
  });

  window.ChurchWakeLock = {
    toggle,
    release: releaseLock,
    isActive: () => active,
    syncButtons,
    btnHtml: () => `<button type="button" class="btn ${active ? 'gold is-on' : 'ghost'} sm wake-lock-btn" data-action="toggle-wakelock" title="${active ? 'اضغط لإلغاء إبقاء الشاشة مضيئة' : 'منع قفل الشاشة أثناء الصلاة'}">${active ? '☀️ الشاشة مضيئة' : '☀️ إبقاء الشاشة'}</button>`,
  };
})();

Actions['toggle-wakelock'] = () => {
  if (window.ChurchWakeLock) window.ChurchWakeLock.toggle();
};

/* ============================================================
   محرك قائمة الصلاة (المرضى والراقدين والطلبات الخاصة) داخل الخولاجي
   مربوط بنفس بيانات ركن الاعتراف وقائمة الصلاة (conf_praylist)
   ============================================================ */
function litGetPrayList() {
  const raw = (typeof store !== 'undefined' && store.get) ? store.get('conf_praylist', null) : null;
  return {
    sick: (raw && Array.isArray(raw.sick)) ? raw.sick : [],
    departed: (raw && Array.isArray(raw.departed)) ? raw.departed : [],
    special: (raw && Array.isArray(raw.special)) ? raw.special : [],
  };
}

function litCountPrayList() {
  const p = litGetPrayList();
  return p.sick.length + p.departed.length + p.special.length;
}

function litSyncPrayListButtons() {
  const cnt = litCountPrayList();
  document.querySelectorAll('.lit-pl-trigger').forEach(btn => {
    btn.textContent = cnt > 0 ? `🙏 قائمة صلاتي (${cnt})` : '🙏 قائمة صلاتي';
  });
}

function litBuildInlinePrayListCard() {
  const p = litGetPrayList();
  const total = p.sick.length + p.departed.length + p.special.length;
  const sub = total > 0
    ? `لديك ${p.sick.length} مرضى · ${p.departed.length} راقدين · ${p.special.length} طلبات خاصة`
    : 'أضف أسماء المرضى والراقدين لتذكرهم مباشرة أثناء الأواشي والترحيم';
  return `<div class="lit-praylist-inline">
    <div class="lit-ri-head">
      <b>🙏 تذكار قائمة صلاتك في هذا الموضع</b>
      <span class="muted" style="font-size:12px">${esc(sub)}</span>
    </div>
    <div class="lit-ri-btns">
      <button type="button" class="lit-ri-btn ${p.sick.length ? 'is-primary' : ''}" data-action="lit-praylist" data-ptab="sick">🏥 المرضى (${p.sick.length})</button>
      <button type="button" class="lit-ri-btn ${p.departed.length ? 'is-primary' : ''}" data-action="lit-praylist" data-ptab="departed">🕊️ الراقدين / الترحيم (${p.departed.length})</button>
      <button type="button" class="lit-ri-btn" data-action="lit-praylist" data-ptab="special">🙏 طلبات خاصة (${p.special.length})</button>
    </div>
  </div>`;
}

function openLiturgyPrayerListModal(initialTab) {
  closeLiturgyReadingsModal();

  let activeTab = initialTab || 'all';
  const savedPin = (typeof store !== 'undefined' && store.get) ? store.get('conf_pin', '') : '';

  const bg = document.createElement('div');
  bg.id = 'lit-readings-backdrop';
  bg.setAttribute('role', 'dialog');
  bg.setAttribute('aria-modal', 'true');
  bg.setAttribute('aria-label', 'قائمة الصلاة — المرضى والراقدين');

  const modal = document.createElement('div');
  modal.id = 'lit-readings-modal';
  bg.appendChild(modal);
  document.body.appendChild(bg);
  document.body.style.overflow = 'hidden';

  const META = {
    sick: {
      label: '🏥 المرضى',
      title: 'أوشية المرضى والمتضايقين',
      prayer: '«اذكر يا رب مرضى شعبك، تعهدهم بالمراحم والرأفات، اشفهم... انزع عنهم وعنا كل مرض وكل سقم، وروح الأمراض اطرده.»',
    },
    departed: {
      label: '🕊️ الراقدين',
      title: 'أوشية الراقدين والترحيم',
      prayer: '«تفضل يا رب نيّح نفوسهم جميعاً في أحضان آبائنا القديسين إبراهيم وإسحق ويعقوب، في موضع خضرة على ماء الراحة في فردوس النعيم.»',
    },
    special: {
      label: '🙏 طلبات خاصة',
      title: 'طلبات صلاة خاصة أمام المذبح',
      prayer: '«اذكر يا رب كل من سألنا أن نذكره في صلواتنا وطلباتنا التي نصعدها إليك أيها الرب إلهنا.»',
    },
  };

  const renderListBlock = (catKey, arr) => {
    const m = META[catKey];
    return `<div class="lrm-reading-card">
      <h4>${m.label} — ${m.title} (${arr.length})</h4>
      <div class="lrm-litany-quote">${m.prayer}</div>
      ${arr.length
        ? arr.map((nm, idx) => `<div class="lrm-pray-row">
            <span>• ${esc(nm)}</span>
            <button type="button" class="lrm-pray-del" data-pl-del="${catKey}" data-pl-i="${idx}" title="حذف الاسم">✕</button>
          </div>`).join('')
        : '<div class="muted" style="font-size:13px">لا توجد أسماء مضافة في هذا القسم بعد — يمكنك الإضافة من الخانة بالأعلى.</div>'}
    </div>`;
  };

  const renderModal = () => {
    if (savedPin && !window._litPrayUnlocked) {
      modal.innerHTML = `
        <div class="lrm-header">
          <div class="lrm-top">
            <div>
              <div class="lrm-title">🔒 قائمة صلاتي (مقفولة برقم سري)</div>
              <div class="lrm-sub">نفس الرقم السري الخاص بركن الاعتراف وقائمة الصلاة</div>
            </div>
            <button type="button" class="lrm-hbtn lrm-hbtn-close" id="lrm-close">✕ عودة للقداس</button>
          </div>
        </div>
        <div class="lrm-body" style="text-align:center;padding:26px 18px">
          <div style="font-size:40px;margin-bottom:8px">🔒</div>
          <p class="muted" style="margin:0 0 12px">أدخل الرقم السري لإظهار أسماء المرضى والراقدين أثناء القداس:</p>
          <input type="password" inputmode="numeric" maxlength="6" id="lrm-pin-inp" class="lrm-search-inp" placeholder="••••" style="max-width:200px;text-align:center;font-size:20px;letter-spacing:4px">
          <div><button type="button" class="lrm-fbtn lrm-fbtn-gold" id="lrm-pin-ok" style="padding:8px 22px">🔓 فتح القائمة</button></div>
        </div>`;
      modal.querySelector('#lrm-close').addEventListener('click', closeLiturgyReadingsModal);
      const tryUnlock = () => {
        const val = (modal.querySelector('#lrm-pin-inp')?.value || '').trim();
        if (val === savedPin) {
          window._litPrayUnlocked = true;
          renderModal();
        } else if (typeof toast === 'function') {
          toast('❌ الرقم السري غير صحيح');
        }
      };
      modal.querySelector('#lrm-pin-ok').addEventListener('click', tryUnlock);
      const inp = modal.querySelector('#lrm-pin-inp');
      if (inp) {
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') tryUnlock(); });
        setTimeout(() => inp.focus(), 60);
      }
      return;
    }

    const plist = litGetPrayList();
    const total = plist.sick.length + plist.departed.length + plist.special.length;
    const tabs = [
      { id: 'all', label: `📋 الكل (${total})` },
      { id: 'sick', label: `🏥 المرضى (${plist.sick.length})` },
      { id: 'departed', label: `🕊️ الراقدين (${plist.departed.length})` },
      { id: 'special', label: `🙏 طلبات خاصة (${plist.special.length})` },
    ];
    const defaultCat = (activeTab === 'sick' || activeTab === 'departed' || activeTab === 'special') ? activeTab : 'sick';

    let bodyHtml = '';
    if (activeTab === 'all') {
      bodyHtml = renderListBlock('sick', plist.sick)
        + renderListBlock('departed', plist.departed)
        + renderListBlock('special', plist.special);
    } else {
      bodyHtml = renderListBlock(activeTab, plist[activeTab] || []);
    }

    modal.innerHTML = `
      <div class="lrm-header">
        <div class="lrm-top">
          <div style="flex:1;min-width:180px">
            <div class="lrm-title">🙏 قائمة صلاتي أثناء القداس</div>
            <div class="lrm-sub">محفوظة على جهازك فقط ومربوطة بركن الاعتراف وقائمة الصلاة</div>
          </div>
          <div class="lrm-top-ctls">
            <button type="button" class="lrm-hbtn lrm-hbtn-close" id="lrm-close">✕ عودة للقداس</button>
          </div>
        </div>
      </div>
      <div class="lrm-tabs">
        ${tabs.map(t => `<button type="button" class="lrm-tab ${t.id === activeTab ? 'on' : ''}" data-lrm-tab="${t.id}">${t.label}</button>`).join('')}
      </div>
      <div class="lrm-body">
        <div class="lrm-pray-add">
          <select id="lrm-pl-cat" aria-label="نوع القائمة">
            <option value="sick" ${defaultCat === 'sick' ? 'selected' : ''}>🏥 مريض / متضايق</option>
            <option value="departed" ${defaultCat === 'departed' ? 'selected' : ''}>🕊️ راقد (ترحيم)</option>
            <option value="special" ${defaultCat === 'special' ? 'selected' : ''}>🙏 طلبة خاصة</option>
          </select>
          <input type="text" id="lrm-pl-name" placeholder="أضف اسماً أو طلبة سريعة هنا...">
          <button type="button" class="lrm-fbtn lrm-fbtn-gold" id="lrm-pl-add">➕ إضافة</button>
        </div>
        ${bodyHtml}
      </div>
      <div class="lrm-footer">
        <a class="lrm-fbtn lrm-open-chap" href="#/confession/praylist">🔒 فتح ركن الاعتراف</a>
        <button type="button" class="lrm-fbtn lrm-fbtn-gold" id="lrm-done">✅ العودة للقداس</button>
      </div>`;

    modal.querySelector('#lrm-close').addEventListener('click', closeLiturgyReadingsModal);
    modal.querySelector('#lrm-done').addEventListener('click', closeLiturgyReadingsModal);
    modal.querySelectorAll('.lrm-open-chap').forEach(a => a.addEventListener('click', closeLiturgyReadingsModal));

    modal.querySelectorAll('[data-lrm-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-lrm-tab');
        renderModal();
      });
    });

    const addItem = () => {
      const cat = modal.querySelector('#lrm-pl-cat')?.value || 'sick';
      const inp = modal.querySelector('#lrm-pl-name');
      const name = (inp?.value || '').trim();
      if (!name) {
        if (typeof toast === 'function') toast('اكتب الاسم أو الطلبة أولاً');
        return;
      }
      const pl = litGetPrayList();
      pl[cat] = pl[cat] || [];
      pl[cat].push(name);
      if (typeof store !== 'undefined' && store.set) store.set('conf_praylist', pl);
      litSyncPrayListButtons();
      renderModal();
      if (typeof toast === 'function') toast('✅ تمت الإضافة لقائمة صلاتك');
    };

    modal.querySelector('#lrm-pl-add').addEventListener('click', addItem);
    const nameInp = modal.querySelector('#lrm-pl-name');
    if (nameInp) nameInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') addItem(); });

    modal.querySelectorAll('[data-pl-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        const cat = btn.getAttribute('data-pl-del');
        const idx = Number(btn.getAttribute('data-pl-i'));
        const pl = litGetPrayList();
        if (pl[cat] && idx >= 0 && idx < pl[cat].length) {
          pl[cat].splice(idx, 1);
          if (typeof store !== 'undefined' && store.set) store.set('conf_praylist', pl);
          litSyncPrayListButtons();
          renderModal();
        }
      });
    });
  };

  bg.addEventListener('click', (e) => { if (e.target === bg) closeLiturgyReadingsModal(); });
  litModalKeyHandler = (e) => { if (e.key === 'Escape') closeLiturgyReadingsModal(); };
  document.addEventListener('keydown', litModalKeyHandler);
  litModalHashHandler = () => closeLiturgyReadingsModal();
  window.addEventListener('hashchange', litModalHashHandler);

  renderModal();
}

/* ============================================================
   محرك نافذة «صلوات القسمة» السريعة فوق القداسات (الباسيلي • الغريغوري • الكيرلسي)
   يقترح تلقائياً قسمة الموسم/العيد الحالي ويعود لنفس السطر قبل الاعتراف والتوزيع
   ============================================================ */
function litDetectFractionSeason() {
  const now = new Date();
  const hasCal = typeof CopticCal !== 'undefined' && typeof CopticCal.dayInfo === 'function';
  const info = hasCal ? CopticCal.dayInfo(now) : null;
  const m = info ? info.coptic.month : 1;
  const d = info ? info.coptic.day : 1;
  const feastsText = info && Array.isArray(info.feasts) ? info.feasts.map(f => f.name || '').join(' ') : '';
  const fastName = (info && info.fast && info.fast.name) ? info.fast.name : '';
  const notesText = info && Array.isArray(info.notes) ? info.notes.join(' ') : '';
  const blob = `${feastsText} ${fastName} ${notesText}`;

  let easterFixed = null;
  if (hasCal && typeof CopticCal.yearEvents === 'function') {
    try {
      const evs = CopticCal.yearEvents(now.getFullYear()) || [];
      const eObj = evs.find(x => x && x.type === 'lord-major' && String(x.name || '').indexOf('القيامة') !== -1);
      if (eObj && typeof eObj.fixed === 'number') easterFixed = eObj.fixed;
    } catch (e) {}
  }
  const todayFixed = (hasCal && typeof CopticCal.dateToFixed === 'function') ? CopticCal.dateToFixed(now) : null;
  const diffEaster = (easterFixed !== null && todayFixed !== null) ? (todayFixed - easterFixed) : null;

  const keywords = [];
  let seasonLabel = 'الطقس السنوي';

  if (/الميلاد/.test(blob) || (m === 4 && d >= 28) || (m === 5 && d <= 6)) {
    seasonLabel = 'عيد الميلاد المجيد';
    keywords.push('الميلاد', 'الختان');
  } else if (/الغطاس|الظهور الإلهي/.test(blob) || (m === 5 && d >= 11 && d <= 13)) {
    seasonLabel = 'عيد الغطاس المجيد';
    keywords.push('الغطاس', 'الظهور');
  } else if (diffEaster !== null && diffEaster >= -56 && diffEaster <= -8) {
    seasonLabel = 'الصوم الكبير المقدس';
    keywords.push('الصوم الكبير', 'الصوم', 'صوم');
  } else if (/الشعانين/.test(blob) || diffEaster === -7) {
    seasonLabel = 'أحد الشعانين';
    keywords.push('الشعانين');
  } else if (diffEaster !== null && diffEaster >= -6 && diffEaster <= -1) {
    seasonLabel = 'أسبوع الآلام المقدس';
    keywords.push('خميس العهد', 'البصخة', 'الآلام', 'سبت الفرح');
  } else if (diffEaster !== null && diffEaster >= 0 && diffEaster <= 38) {
    seasonLabel = 'عيد القيامة والخماسين';
    keywords.push('القيامة', 'الخماسين');
  } else if (diffEaster !== null && diffEaster >= 39 && diffEaster <= 48) {
    seasonLabel = 'عيد الصعود المجيد';
    keywords.push('الصعود', 'الخماسين', 'القيامة');
  } else if (diffEaster === 49 || /العنصرة/.test(blob)) {
    seasonLabel = 'عيد العنصرة (حلول الروح القدس)';
    keywords.push('العنصرة', 'الروح القدس');
  } else if (/صوم الرسل|عيد الرسل/.test(blob)) {
    seasonLabel = 'صوم وعيد الرسل';
    keywords.push('الرسل', 'سنوي');
  } else if (/العذراء/.test(blob) || (m === 12 && d >= 1 && d <= 16)) {
    seasonLabel = 'أعياد وصوم السيدة العذراء';
    keywords.push('العذراء', 'مريم');
  } else if (/الصليب/.test(blob) || (m === 1 && d >= 17 && d <= 19) || (m === 7 && d === 10)) {
    seasonLabel = 'عيد الصليب المجيد';
    keywords.push('الصليب');
  } else if (m === 1 && d <= 16) {
    seasonLabel = 'عيد النيروز';
    keywords.push('النيروز', 'السنوي', 'سنوي');
  } else if (m === 4) {
    seasonLabel = 'شهر كيهك المبارك';
    keywords.push('كيهك', 'الميلاد', 'التجسد');
  } else if (/ميخائيل|الملائكة/.test(blob)) {
    seasonLabel = 'تذكار الملائكة';
    keywords.push('الملائكة', 'ميخائيل', 'السنوي');
  } else if (/يونان/.test(blob)) {
    seasonLabel = 'صوم يونان النبي';
    keywords.push('يونان', 'الصوم');
  } else {
    keywords.push('سنوي', 'السنوي', 'للآب', 'للابن');
  }

  return { seasonLabel, keywords };
}

function litBuildInlineFractionCard() {
  const det = litDetectFractionSeason();
  return `<div class="lit-frac-inline">
    <div class="lit-ri-head">
      <b>📜 صلوات القسمة المقدسة (الموسم الحالي: ${esc(det.seasonLabel)})</b>
      <span class="muted" style="font-size:12px">تُفتح فوق القداس وترجعك فوراً للاعتراف والتوزيع</span>
    </div>
    <div class="lit-ri-btns">
      <button type="button" class="lit-ri-btn is-primary" data-action="lit-fractions">📜 اختر صلاة القسمة المناسبة</button>
    </div>
  </div>`;
}

function openLiturgyFractionsModal() {
  closeLiturgyReadingsModal();

  const L = window.LITURGY_BOOK || null;
  const secs = (L && Array.isArray(L.fractions)) ? L.fractions : [];
  if (!secs.length) {
    if (typeof toast === 'function') toast('لا توجد صلوات قسمة محمّلة حالياً');
    return;
  }

  const det = litDetectFractionSeason();
  const prefs = getLitPrefs();
  let activeSecIdx = -1; // -1 = الكل (مع المقترحة بالأعلى)
  let searchQ = '';

  const allItems = [];
  secs.forEach((sec, si) => {
    (sec.items || []).forEach((it, ii) => {
      const hay = `${sec.section || ''} ${it.title || ''}`;
      const isRec = det.keywords.some(kw => hay.indexOf(kw) !== -1);
      allItems.push({ secIdx: si, secName: sec.section || '', itemIdx: ii, item: it, isRec });
    });
  });

  const bg = document.createElement('div');
  bg.id = 'lit-readings-backdrop';
  bg.setAttribute('role', 'dialog');
  bg.setAttribute('aria-modal', 'true');
  bg.setAttribute('aria-label', 'صلوات القسمة المقدسة');

  const modal = document.createElement('div');
  modal.id = 'lit-readings-modal';
  if (prefs.font === 'bold') modal.classList.add('lit-font-bold');
  else if (prefs.font === 'naskh') modal.classList.add('lit-font-naskh');
  if (prefs.rubrics === 'hide') modal.classList.add('lit-hide-rubrics');

  bg.appendChild(modal);
  document.body.appendChild(bg);
  document.body.style.overflow = 'hidden';

  const renderFractionItem = (entry, uid, openByDef) => {
    const it = entry.item;
    const hasBlocks = Array.isArray(it.blocks) && it.blocks.length > 0;
    const hasCo = hasBlocks
      ? Boolean(it.hasCo || it.blocks.some(b => b[0] === 'p' && b[2] && b[2].trim()))
      : Boolean(it.coptic && it.coptic.trim());
    let inner = '';
    if (hasBlocks) {
      inner = renderBlocksBody(it.blocks, prefs);
    } else {
      const showAr = prefs.lang === 'both' || prefs.lang === 'ar' || !hasCo;
      const showCo = hasCo && (prefs.lang === 'both' || prefs.lang === 'coptic');
      const twoCol = showAr && showCo && prefs.cols === '2col';
      if (showAr && showCo) {
        inner = `<div class="lit-bilingual ${twoCol ? 'cols-2' : ''}">
          <div class="lit-col-box"><div class="lit-col-lbl">📖 العربي</div>${formatPrayerLines(it.text, false)}</div>
          <div class="lit-col-box lit-col-coptic"><div class="lit-col-lbl">Ⲁ القبطي المعرّب</div>${formatPrayerLines(it.coptic, true)}</div>
        </div>`;
      } else if (showCo) {
        inner = `<div class="lit-col-box lit-col-coptic"><div class="lit-col-lbl">Ⲁ القبطي المعرّب</div>${formatPrayerLines(it.coptic, true)}</div>`;
      } else {
        inner = `<div class="lit-col-box">${formatPrayerLines(it.text, false)}</div>`;
      }
    }
    return `<details class="section ${entry.isRec ? 'lrm-frac-rec' : ''}" style="margin:0 0 10px" ${openByDef ? 'open' : ''}>
      <summary>
        ${entry.isRec ? '<span class="badge b-lord" style="margin-left:6px">✨ مقترحة اليوم</span>' : ''}
        <b>${esc(it.title)}</b>
        ${entry.secName ? `<small class="muted" style="margin-right:6px">(${esc(entry.secName)})</small>` : ''}
      </summary>
      <div class="body" id="${uid}">${inner}</div>
    </details>`;
  };

  const renderBodyList = () => {
    const q = (typeof normAr === 'function') ? normAr(searchQ) : searchQ.trim();
    let pool = activeSecIdx === -1 ? allItems : allItems.filter(x => x.secIdx === activeSecIdx);
    if (q) {
      pool = pool.filter(x => {
        const txt = `${x.secName} ${x.item.title || ''} ${x.item.text || ''}`;
        const nTxt = (typeof normAr === 'function') ? normAr(txt) : txt;
        return nTxt.includes(q);
      });
    }
    // Put recommended fractions first when viewing all without search
    const ordered = (activeSecIdx === -1 && !q)
      ? [...pool.filter(x => x.isRec), ...pool.filter(x => !x.isRec)]
      : pool;

    if (!ordered.length) {
      return '<div class="lrm-reading-card muted">لم يُعثر على صلاة قسمة مطابقة لبحثك.</div>';
    }
    return ordered.map((entry, idx) => renderFractionItem(entry, `lrm-fr-${idx}`, idx === 0)).join('');
  };

  const renderModal = () => {
    modal.innerHTML = `
      <div class="lrm-header">
        <div class="lrm-top">
          <div style="flex:1;min-width:180px">
            <div class="lrm-title">📜 صلوات القسمة المقدسة</div>
            <div class="lrm-sub">الموسم المكتشف اليوم: ${esc(det.seasonLabel)} • اضغط عودة للرجوع فوراً للاعتراف والتوزيع</div>
          </div>
          <div class="lrm-top-ctls">
            <button type="button" class="lrm-hbtn" id="lrm-fm" title="تصغير الخط">أ-</button>
            <button type="button" class="lrm-hbtn" id="lrm-fp" title="تكبير الخط">أ+</button>
            <button type="button" class="lrm-hbtn lrm-hbtn-close" id="lrm-close">✕ عودة للقداس</button>
          </div>
        </div>
      </div>
      ${secs.length > 1 ? `<div class="lrm-tabs">
        <button type="button" class="lrm-tab ${activeSecIdx === -1 ? 'on' : ''}" data-fr-sec="-1">✨ الكل (${allItems.length})</button>
        ${secs.map((s, si) => `<button type="button" class="lrm-tab ${activeSecIdx === si ? 'on' : ''}" data-fr-sec="${si}">${esc(s.section)}</button>`).join('')}
      </div>` : ''}
      <div class="lrm-body">
        <input type="search" id="lrm-fr-q" class="lrm-search-inp" value="${esc(searchQ)}" placeholder="🔍 ابحث باسم القسمة أو العيد أو الموسم (مثل: صوم، قيامة، عذراء، سنوي)...">
        <div id="lrm-fr-list">${renderBodyList()}</div>
      </div>
      <div class="lrm-footer">
        <a class="lrm-fbtn lrm-open-chap" href="#/liturgy/fractions">📑 صفحة كل القسم</a>
        <button type="button" class="lrm-fbtn lrm-fbtn-gold" id="lrm-done">✅ العودة للقداس</button>
      </div>`;

    modal.querySelector('#lrm-close').addEventListener('click', closeLiturgyReadingsModal);
    modal.querySelector('#lrm-done').addEventListener('click', closeLiturgyReadingsModal);
    modal.querySelectorAll('.lrm-open-chap').forEach(a => a.addEventListener('click', closeLiturgyReadingsModal));

    modal.querySelector('#lrm-fm').addEventListener('click', () => {
      if (typeof settings !== 'undefined' && typeof saveSettings === 'function') {
        settings.fs = Math.max(14, Math.min(34, settings.fs - 2));
        saveSettings();
      }
    });
    modal.querySelector('#lrm-fp').addEventListener('click', () => {
      if (typeof settings !== 'undefined' && typeof saveSettings === 'function') {
        settings.fs = Math.max(14, Math.min(34, settings.fs + 2));
        saveSettings();
      }
    });

    modal.querySelectorAll('[data-fr-sec]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeSecIdx = Number(btn.getAttribute('data-fr-sec'));
        renderModal();
      });
    });

    const qInp = modal.querySelector('#lrm-fr-q');
    if (qInp) {
      qInp.addEventListener('input', () => {
        searchQ = qInp.value;
        const listEl = modal.querySelector('#lrm-fr-list');
        if (listEl) listEl.innerHTML = renderBodyList();
      });
    }
  };

  bg.addEventListener('click', (e) => { if (e.target === bg) closeLiturgyReadingsModal(); });
  litModalKeyHandler = (e) => { if (e.key === 'Escape') closeLiturgyReadingsModal(); };
  document.addEventListener('keydown', litModalKeyHandler);
  litModalHashHandler = () => closeLiturgyReadingsModal();
  window.addEventListener('hashchange', litModalHashHandler);

  renderModal();
}

/* ---------------- 1. الخولاجي والقداس الإلهي ---------------- */
function renderRoleInnerBody(item, prefs) {
  const hasBlocks = Array.isArray(item.blocks) && item.blocks.length > 0;
  const hasCo = hasBlocks
    ? Boolean(item.hasCo || item.blocks.some(b => b[0] === 'p' && b[2] && b[2].trim()))
    : Boolean(item.coptic && item.coptic.trim());

  let inner = '';
  if (hasBlocks) {
    inner = renderBlocksBody(item.blocks, prefs);
  } else {
    const showAr = prefs.lang === 'both' || prefs.lang === 'ar' || !hasCo;
    const showCo = hasCo && (prefs.lang === 'both' || prefs.lang === 'coptic');
    const twoCol = showAr && showCo && prefs.cols === '2col';

    if (showAr && showCo) {
      inner = `<div class="lit-bilingual ${twoCol ? 'cols-2' : ''}">
        <div class="lit-col-box">
          <div class="lit-col-lbl">📖 العربي</div>
          ${formatPrayerLines(item.text, false)}
        </div>
        <div class="lit-col-box lit-col-coptic">
          <div class="lit-col-lbl">Ⲁ القبطي المعرّب</div>
          ${formatPrayerLines(item.coptic, true)}
        </div>
      </div>`;
    } else if (showCo) {
      inner = `<div class="lit-col-box lit-col-coptic">
        <div class="lit-col-lbl">Ⲁ القبطي المعرّب</div>
        ${formatPrayerLines(item.coptic, true)}
      </div>`;
    } else {
      inner = `<div class="lit-col-box">${formatPrayerLines(item.text, false)}</div>`;
    }
  }
  return { inner, hasCo };
}

window._litPageMap = window._litPageMap || {};


/* ============================================================
   محرك «قداس اليوم الجاهز في كتاب واحد» (Auto-Assembled Liturgy — v10)
   يدمج تلقائياً: تقديم الحمل + قراءات اليوم بمقدماتها + السنكسار +
   القداس المختار (الباسيلي/الغريغوري/الكيرلسي) + قائمة صلاتي +
   صلاة القسمة المناسبة لموسم اليوم + التوزيع في صفحات متصلة قابلة للتقليب
   ============================================================ */
function litTodayNorm(s) {
  return String(s || '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}

function litTodayCollectFractions(L, det) {
  const secs = (L && Array.isArray(L.fractions)) ? L.fractions : [];
  const all = [];
  secs.forEach((sec, si) => {
    const secName = sec.section || '';
    const nSec = litTodayNorm(secName);
    (sec.items || []).forEach((it, ii) => {
      const title = it.title || '';
      const nTitle = litTodayNorm(title);
      let score = 0;
      (det.keywords || []).forEach((kw, ki) => {
        const nKw = litTodayNorm(kw);
        if (!nKw) return;
        const boost = ki === 0 ? 2 : 1;
        if (nTitle.indexOf(nKw) !== -1) score += 3 * boost;
        if (nSec.indexOf(nKw) !== -1) score += 2 * boost;
      });
      all.push({
        idx: all.length,
        secIdx: si,
        itemIdx: ii,
        secName,
        item: it,
        score,
        isRec: score > 0,
      });
    });
  });

  let bestIdx = 0;
  let bestScore = -1;
  all.forEach((f) => {
    if (f.score > bestScore) {
      bestScore = f.score;
      bestIdx = f.idx;
    }
  });

  return { all, bestIdx };
}

function litTodayBuildSynaxHtml(bundle) {
  if (!bundle.stories || !bundle.stories.length) {
    return `<div class="lrm-reading-card">
      <div class="lit-kat-intro">السنكسار المقدس — يوم ${esc(bundle.shortCoptic)}</div>
      <p class="muted" style="margin:0;text-align:center">تذكار جميع الشهداء والقديسين الأبرار ليوم ${esc(bundle.shortCoptic)}، بركتهم وصلواتهم تكون معنا آمين.</p>
    </div>`;
  }
  return `<div class="lit-kat-banner">السنكسار المقدس — تذكار قديسي يوم ${esc(bundle.shortCoptic)} (صلواتهم تكون معنا آمين)</div>`
    + bundle.stories.map((st, idx) => {
      const uid = `lit-td-syn-${idx}`;
      return `<div class="lrm-reading-card">
        <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:6px">
          <h4 style="margin:0;flex:1">🕊 ${esc(st.t)}</h4>
          <button type="button" class="btn ghost sm" data-action="copytxt" data-target="#${uid}">📋</button>
          <button type="button" class="btn ghost sm" data-action="speak" data-target="#${uid}">🔊</button>
          <button type="button" class="btn ghost sm" data-action="stopspeak">⏹</button>
        </div>
        ${st.b
          ? `<div class="prayer" id="${uid}" style="white-space:pre-line">${esc(litCleanSynText(st.b))}</div>`
          : `<p class="muted" id="${uid}" style="margin:0">صلواتهم وشفاعتهم تكون معنا آمين.</p>`}
      </div>`;
    }).join('');
}

function litTodayBuildPrayListPageHtml() {
  const savedPin = (typeof store !== 'undefined' && store.get) ? store.get('conf_pin', '') : '';
  if (savedPin && !window._litPrayUnlocked) {
    return `<div class="lit-today-plist-box" style="text-align:center;padding:18px 14px">
      <div style="font-size:32px;margin-bottom:6px">🔒</div>
      <b>قائمة صلاتك مقفولة برقم سري لحماية خصوصيتك</b>
      <div class="muted" style="font-size:13px;margin:5px 0 12px">اضغط لفتح أسماء المرضى والراقدين وطلباتك الخاصة أثناء الأواشي والترحيم</div>
      <button type="button" class="btn gold sm" data-action="lit-praylist" data-ptab="all">🔓 فتح قائمة صلاتي الآن</button>
    </div>`;
  }

  const pl = litGetPrayList();
  const total = pl.sick.length + pl.departed.length + pl.special.length;
  const renderGrp = (title, prayerQuote, arr) => {
    if (!arr.length) return '';
    return `<div class="lit-today-plist-group">
      <h4>${title} (${arr.length})</h4>
      <div class="lrm-litany-quote">${prayerQuote}</div>
      <div class="lit-today-plist-chips">
        ${arr.map(nm => `<span class="lit-today-plist-chip">✝ ${esc(nm)}</span>`).join('')}
      </div>
    </div>`;
  };

  if (!total) {
    return `<div class="lit-today-plist-box" style="text-align:center;padding:16px 14px">
      <b>🙏 لم تُضف أسماء في قائمة صلاتك بعد</b>
      <div class="muted" style="font-size:13px;margin:5px 0 12px">أضف أسماء المرضى والراقدين وطلباتك الخاصة لتظهر لك تلقائياً هنا في كل قداس أثناء الأواشي والترحيم.</div>
      <button type="button" class="btn gold sm" data-action="lit-praylist" data-ptab="sick">➕ إضافة أسماء لقائمة صلاتي</button>
    </div>`;
  }

  return `<div class="lit-today-plist-box">
    ${renderGrp('🏥 أوشية المرضى والمتضايقين', '«اذكر يا رب مرضى شعبك، تعهدهم بالمراحم والرأفات، اشفهم...»', pl.sick)}
    ${renderGrp('🕊️ أوشية الراقدين والترحيم', '«تفضل يا رب نيّح نفوسهم جميعاً في أحضان آبائنا القديسين إبراهيم وإسحق ويعقوب...»', pl.departed)}
    ${renderGrp('🙏 طلبات خاصة أمام المذبح', '«اذكر يا رب كل من سألنا أن نذكره في صلواتنا وطلباتنا...»', pl.special)}
    <div class="row" style="justify-content:flex-end;margin-top:8px">
      <button type="button" class="btn ghost sm" data-action="lit-praylist" data-ptab="all">✏️ تعديل أو إضافة أسماء</button>
    </div>
  </div>`;
}

function litTodayWrapReadingHtml(innerHtml, uid) {
  return `<div class="row" style="justify-content:flex-end;gap:6px;margin-bottom:8px;flex-wrap:wrap">
    <button type="button" class="btn ghost sm" data-action="copytxt" data-target="#${uid}">📋 نسخ</button>
    <button type="button" class="btn ghost sm" data-action="speak" data-target="#${uid}">🔊 استماع</button>
    <button type="button" class="btn ghost sm" data-action="stopspeak">⏹</button>
  </div>
  <div id="${uid}">${innerHtml}</div>`;
}

function buildTodayLiturgyBundle(L, prefs) {
  const anaphora = store.get('lit_today_anaphora', 'basil'); // 'basil' | 'gregory' | 'cyril'
  const bundle = litGetTodayReadingsBundle();
  const savedSrc = Number(store.get('lit_today_src', 0)) || 0;
  const srcIdx = bundle.sources.length ? Math.max(0, Math.min(bundle.sources.length - 1, savedSrc)) : 0;
  const curSrc = bundle.sources[srcIdx] || null;
  const rec = curSrc ? curSrc.rec : null;

  const det = litDetectFractionSeason();
  const fracData = litTodayCollectFractions(L, det);
  const savedFrac = store.get('lit_today_frac', 'auto');
  let fracIdx = fracData.bestIdx;
  if (savedFrac !== 'auto' && savedFrac !== '' && fracData.all.length) {
    const parsed = Number(savedFrac);
    if (!Number.isNaN(parsed) && parsed >= 0 && parsed < fracData.all.length) {
      fracIdx = parsed;
    }
  }
  const chosenFrac = fracData.all[fracIdx] || null;

  // 1) تجهيز صفحات اليوم المجمّعة تلقائياً
  const readingsMap = {};
  if (rec && rec.pr && rec.pr.length) {
    readingsMap.pr = {
      title: '📜 نبوات الصوم الكبير لليوم',
      role: 'deacon',
      _roleLabel: 'قراءات اليوم',
      _autoBadge: '✨ نبوات اليوم',
      _isTodayAuto: true,
      _customHtml: litTodayWrapReadingHtml(litRenderRefsHtml(rec.pr, '📜 النبوات'), 'lit-td-pr'),
      text: 'نبوات الصوم الكبير اليوم',
    };
  }
  if (rec && rec.p && rec.p.length) {
    readingsMap.p = {
      title: '✉ قراءة البولس لليوم',
      role: 'deacon',
      _roleLabel: 'قراءات اليوم',
      _autoBadge: '✨ البولس اليوم',
      _isTodayAuto: true,
      _customHtml: litTodayWrapReadingHtml(litRenderRefsHtml(rec.p, '✉ البولس', 'pauline'), 'lit-td-p'),
      text: 'البولس اليوم قراءات',
    };
  }
  if (rec && rec.c && rec.c.length) {
    readingsMap.c = {
      title: '✉ قراءة الكاثوليكون لليوم',
      role: 'deacon',
      _roleLabel: 'قراءات اليوم',
      _autoBadge: '✨ الكاثوليكون اليوم',
      _isTodayAuto: true,
      _customHtml: litTodayWrapReadingHtml(litRenderRefsHtml(rec.c, '✉ الكاثوليكون', 'catholic'), 'lit-td-c'),
      text: 'الكاثوليكون اليوم قراءات',
    };
  }
  if (rec && rec.x && rec.x.length) {
    readingsMap.x = {
      title: '📖 قراءة الإبركسيس لليوم',
      role: 'deacon',
      _roleLabel: 'قراءات اليوم',
      _autoBadge: '✨ الإبركسيس اليوم',
      _isTodayAuto: true,
      _customHtml: litTodayWrapReadingHtml(litRenderRefsHtml(rec.x, '📖 الإبركسيس', 'acts'), 'lit-td-x'),
      text: 'الإبركسيس أعمال الرسل اليوم',
    };
  }
  readingsMap.syn = {
    title: `🕊 سنكسار اليوم (${bundle.shortCoptic})`,
    role: 'priest',
    _roleLabel: 'السنكسار',
    _autoBadge: '✨ سنكسار اليوم',
    _isTodayAuto: true,
    _customHtml: litTodayBuildSynaxHtml(bundle),
    text: 'سنكسار اليوم ' + (bundle.stories || []).map(s => s.t || '').join(' '),
  };
  if (rec && ((rec.lp && rec.lp.length) || (rec.lg && rec.lg.length))) {
    readingsMap.gospel = {
      title: '✝ مزمور وإنجيل قداس اليوم',
      role: 'priest',
      _roleLabel: 'الإنجيل المقدس',
      _autoBadge: '✨ إنجيل اليوم',
      _isTodayAuto: true,
      _customHtml: litTodayWrapReadingHtml(litRenderGospelPairHtml(rec.lp, rec.lg, '🎵 مزمور القداس', '✝ إنجيل القداس'), 'lit-td-gospel'),
      text: 'مزمور وإنجيل القداس اليوم',
    };
  }
  if (bundle.paschaNotice && !readingsMap.gospel) {
    readingsMap.pascha = {
      title: '✝ تنبيه: نحن في أسبوع الآلام (البصخة المقدسة)',
      role: 'priest',
      _roleLabel: 'البصخة',
      _autoBadge: '✨ أسبوع الآلام',
      _isTodayAuto: true,
      _customHtml: `<div class="lrm-reading-card" style="border-color:#e5c158;text-align:center">
        <b>✝ نحن الآن في أسبوع الآلام المقدس</b>
        <p class="muted" style="margin:6px 0 12px">قراءات ساعات البصخة النهارية والليلية الكاملة موجودة في قسم أسبوع الآلام.</p>
        <a class="btn gold sm" href="#/pascha">✝ افتح قراءات البصخة المقدسة</a>
      </div>`,
      text: 'البصخة أسبوع الآلام',
    };
  }

  const prayListPage = {
    title: '🙏 تذكار قائمة صلاتي (المرضى والراقدين)',
    role: 'people',
    _roleLabel: 'قائمة صلاتي',
    _autoBadge: '✨ أسماؤك المحفوظة',
    _isTodayAuto: true,
    _customHtml: litTodayBuildPrayListPageHtml(),
    text: 'قائمة صلاتي المرضى الراقدين الترحيم طلبات خاصة',
  };

  let fractionPage = null;
  if (chosenFrac) {
    const fracBody = renderRoleInnerBody(chosenFrac.item, prefs).inner;
    const inlineFracOpts = fracData.all.map(f =>
      `<option value="${f.idx}" ${f.idx === fracIdx ? 'selected' : ''}>${f.isRec ? '✨ ' : ''}${esc(f.item.title)}${f.secName ? ` (${esc(f.secName)})` : ''}</option>`
    ).join('');
    fractionPage = {
      title: `📜 صلاة القسمة — ${chosenFrac.item.title}`,
      role: 'priest',
      _roleLabel: 'القسمة الموسمية',
      _autoBadge: chosenFrac.isRec ? `✨ ${det.seasonLabel}` : '📜 قسمة مختارة',
      _isTodayAuto: true,
      _customHtml: `
        <div class="lit-frac-inline" style="margin-top:0">
          <div class="lit-ri-head" style="margin-bottom:6px">
            <b>✨ الموسم المكتشف اليوم: ${esc(det.seasonLabel)}</b>
            <button type="button" class="btn ghost sm" data-action="lit-fractions">📑 كل القسم</button>
          </div>
          <div class="row" style="gap:6px;flex-wrap:wrap">
            <select class="lit-today-frac-inline-sel" data-today-frac-sel="1" aria-label="تغيير صلاة القسمة">
              ${inlineFracOpts}
            </select>
          </div>
        </div>
        ${fracBody}`,
      text: `صلاة القسمة ${chosenFrac.item.title} ${chosenFrac.item.text || ''}`,
    };
  }

  // 2) تقسيم الباسيلي إلى: قبل صلاة الصلح (تقديم الحمل والموعوظين) + بعد صلاة الصلح (قداس المؤمنين)
  const basilRaw = (L && Array.isArray(L.basil) && L.basil.length)
    ? L.basil
    : (typeof LITURGY_BASIL !== 'undefined' ? LITURGY_BASIL : []);

  const preSecs = [];
  const basilPostSecs = [];
  let inPost = false;
  const RE_POST_START = /(?:صلاه\s+الصلح|الصلح|قداس\s+المومنين|الانافورا|القداس\s+الالهي\s+الباسيلي)/;

  basilRaw.forEach((sec) => {
    const nSec = litTodayNorm(sec.section || '');
    if (!inPost && RE_POST_START.test(nSec)) {
      inPost = true;
    }
    if (inPost) {
      basilPostSecs.push({ section: sec.section, items: (sec.items || []).slice() });
      return;
    }
    const beforeItems = [];
    const afterItems = [];
    (sec.items || []).forEach((it) => {
      const nT = litTodayNorm(it.title || '');
      if (!inPost && /(?:صلاه\s+الصلح|اوشيه\s+الصلح|قبلوا\s+بعضكم|قداس\s+المومنين)/.test(nT)) {
        inPost = true;
      }
      if (inPost) afterItems.push(it);
      else beforeItems.push(it);
    });
    if (beforeItems.length) preSecs.push({ section: sec.section, items: beforeItems });
    if (afterItems.length) basilPostSecs.push({ section: sec.section, items: afterItems });
  });

  // 3) إدماج قراءات اليوم والسنكسار في مواضعها الطقسية داخل قداس الموعوظين
  const inserted = {};
  const takeReading = (key) => {
    if (inserted[key] || !readingsMap[key]) return null;
    inserted[key] = true;
    return readingsMap[key];
  };
  const flushRemainingReadings = (targetArr) => {
    ['pr', 'p', 'c', 'x', 'syn', 'gospel', 'pascha'].forEach((k) => {
      const pg = takeReading(k);
      if (pg) targetArr.push(pg);
    });
  };

  const assembled = [];
  preSecs.forEach((sec) => {
    const outItems = [];
    (sec.items || []).forEach((it) => {
      const nT = litTodayNorm(it.title || '');

      // قبل قانون الإيمان نضمن إن كل قراءات اليوم والسنكسار والإنجيل نزلت بالترتيب
      if (/قانون\s+الايمان/.test(nT)) {
        flushRemainingReadings(outItems);
      }

      outItems.push(it);

      if (/بولس/.test(nT)) {
        const prPg = takeReading('pr');
        if (prPg) outItems.push(prPg);
        const pPg = takeReading('p');
        if (pPg) outItems.push(pPg);
      } else if (/كاثوليكون/.test(nT)) {
        const cPg = takeReading('c');
        if (cPg) outItems.push(cPg);
      } else if (/ابركسيس|اعمال\s+الرسل/.test(nT)) {
        const xPg = takeReading('x');
        if (xPg) outItems.push(xPg);
        const sPg = takeReading('syn');
        if (sPg) outItems.push(sPg);
      } else if (/سنكسار/.test(nT)) {
        const sPg = takeReading('syn');
        if (sPg) outItems.push(sPg);
      } else if (/اوشيه\s+الانجيل|مرد\s+الانجيل|انجيل\s+القداس|الانجيل\s+المقدس/.test(nT)) {
        // لو لم تندرج قراءات سابقة قبل الإنجيل ندرجها أولاً بالترتيب ثم الإنجيل
        ['pr', 'p', 'c', 'x', 'syn'].forEach((k) => {
          const pg = takeReading(k);
          if (pg) outItems.push(pg);
        });
        const gPg = takeReading('gospel');
        if (gPg) outItems.push(gPg);
      }
    });
    if (outItems.length) {
      assembled.push({ section: sec.section, items: outItems });
    }
  });

  // لو تبقّت أي قراءات لم تُدمج بعد نضعها في مرحلة مستقلة قبل قداس المؤمنين
  const leftoverReadings = [];
  flushRemainingReadings(leftoverReadings);
  if (leftoverReadings.length) {
    assembled.push({
      section: `📖 قراءات وسنكسار اليوم (${bundle.shortCoptic})`,
      items: leftoverReadings,
    });
  }

  // 4) اختيار قداس المؤمنين (الباسيلي / الغريغوري / الكيرلسي) وإدماج قائمة صلاتي وصلاة القسمة الموسمية
  let postSecs = basilPostSecs;
  if (anaphora === 'gregory' && L && Array.isArray(L.gregory) && L.gregory.length) {
    postSecs = L.gregory.map(s => ({ section: s.section, items: (s.items || []).slice() }));
  } else if (anaphora === 'cyril' && L && Array.isArray(L.cyril) && L.cyril.length) {
    postSecs = L.cyril.map(s => ({ section: s.section, items: (s.items || []).slice() }));
  }

  let prayListAdded = false;
  let fractionAdded = false;

  postSecs.forEach((sec) => {
    const outItems = [];
    const nSec = litTodayNorm(sec.section || '');
    (sec.items || []).forEach((it) => {
      const nT = litTodayNorm(it.title || '');

      // لو وصلنا للاعتراف الأخير أو التوزيع ولم تُضف صلاة القسمة بعد، نضعها قبل الاعتراف مباشرة
      if (!fractionAdded && fractionPage && /(?:الاعتراف|التوزيع|التناول|مزمور\s+150|مزمور\s+١٥٠)/.test(nT)) {
        outItems.push(fractionPage);
        fractionAdded = true;
      }

      outItems.push(it);

      // إدماج قائمة صلاتي في موضع الأواشي / المرضى / الراقدين / الترحيم / المجمع
      if (!prayListAdded && /(?:المرضي|الراقدين|الترحيم|الاواشي|المجمع)/.test(nT)) {
        outItems.push(prayListPage);
        prayListAdded = true;
      }

      // إدماج صلاة القسمة الموسمية مباشرة في موضع القسمة
      if (!fractionAdded && fractionPage && /(?:القسمه|صلاه\s+القسمه|مقدمه\s+القسمه|القسم\s+المقدسه)/.test(nT)) {
        outItems.push(fractionPage);
        fractionAdded = true;
      }
    });

    if (!prayListAdded && /(?:الاواشي|المجمع|الترحيم)/.test(nSec)) {
      outItems.push(prayListPage);
      prayListAdded = true;
    }
    if (!fractionAdded && fractionPage && /(?:القسمه|القسم)/.test(nSec)) {
      outItems.push(fractionPage);
      fractionAdded = true;
    }

    if (outItems.length) {
      assembled.push({ section: sec.section, items: outItems });
    }
  });

  if (!prayListAdded || (!fractionAdded && fractionPage)) {
    const extraTail = [];
    if (!prayListAdded) extraTail.push(prayListPage);
    if (!fractionAdded && fractionPage) extraTail.push(fractionPage);
    assembled.push({
      section: '📜 القسمة وتذكار قائمة صلاتي',
      items: extraTail,
    });
  }

  return {
    anaphora,
    bundle,
    srcIdx,
    rec,
    det,
    fracData,
    fracIdx,
    chosenFrac,
    secs: assembled,
  };
}

Views.liturgy = (tab) => {
  tab = tab || 'today';
  const L = window.LITURGY_BOOK || null;
  const prefs = getLitPrefs();
  const isBookCapable = ['today', 'basil', 'gregory', 'cyril', 'bokhour', 'fractions'].includes(tab);
  const isBookMode = isBookCapable && prefs.view === 'book';

  const tabs = [
    ['today', '✨ قداس اليوم جاهز'],
    ['basil', '🍞 القداس الباسيلي'],
    ['gregory', '✝ القداس الغريغوري'],
    ['cyril', '🕯 القداس الكيرلسي'],
    ['bokhour', '🌅 رفع بخور عشية وباكر'],
    ['fractions', '📜 صلوات القسم'],
    ['responses', '🎵 مردات الشماس والشعب'],
    ['rituals', '🕯 طقوس خاصة'],
  ];

  let bookPagesMeta = []; // { pidx, stageIdx, stageName, title, searchBlob }

  const renderToolbar = (titleText, subText, stages, showModeFilter) => {
    const jumpHtml = (stages && stages.length > 1)
      ? `<div class="lit-jump-bar">
          ${stages.map((s, si) => `<button type="button" class="lit-jump-pill" data-action="lit-jump" data-stage="${si}" data-target="lit-stg-${si}">${esc(s.section)}</button>`).join('')}
        </div>`
      : '';

    return `<div class="lit-sticky-bar">
      <div class="lit-ctl-row" style="justify-content:space-between;margin-bottom:7px">
        <div style="min-width:180px;flex:1">
          <b style="font-size:15.5px">⛪ ${esc(titleText)}</b>
          ${subText ? `<div class="muted" style="font-size:12.5px;margin-top:1px">${esc(subText)}</div>` : ''}
        </div>
        <button type="button" class="btn gold sm lit-rd-trigger" data-action="lit-readings" data-part="${tab === 'bokhour' ? 'bokhour' : 'p'}" data-ctx="${esc(tab)}">📖 قراءات اليوم</button>
        ${(tab === 'today' || tab === 'basil' || tab === 'gregory' || tab === 'cyril') && L && L.fractions && L.fractions.length ? `<button type="button" class="btn ghost sm" data-action="lit-fractions">📜 القسمة</button>` : ''}
        <button type="button" class="btn ghost sm lit-pl-trigger" data-action="lit-praylist" data-ptab="all">${litCountPrayList() > 0 ? `🙏 قائمة صلاتي (${litCountPrayList()})` : '🙏 قائمة صلاتي'}</button>
        ${window.ChurchWakeLock ? window.ChurchWakeLock.btnHtml() : ''}
        ${!isBookMode ? '<button class="btn ghost sm" data-action="lit-toggle-all" data-open="1">📂 طيّ الكل</button>' : ''}
        <button class="btn ghost sm" data-action="print">🖨</button>
      </div>
      <div class="lit-ctl-row">
        ${isBookCapable ? `<div class="lit-seg" title="طريقة تصفح الصلوات">
          <button type="button" class="${prefs.view === 'book' ? 'on' : ''}" data-action="lit-set-view" data-v="book">📖 صفحات (تقليب)</button>
          <button type="button" class="${prefs.view === 'scroll' ? 'on' : ''}" data-action="lit-set-view" data-v="scroll">📜 عرض الكل</button>
        </div>` : ''}
        ${showModeFilter ? `<div class="lit-seg" title="فلتر التركيز أثناء الصلاة">
          <button type="button" class="${prefs.mode === 'practical' ? 'on' : ''}" data-action="lit-set-mode" data-v="practical">🙏 صلاة عملية</button>
          <button type="button" class="${prefs.mode === 'full' ? 'on' : ''}" data-action="lit-set-mode" data-v="full">📖 كامل (بالسريات)</button>
        </div>` : ''}
        <div class="lit-seg" title="إظهار أو إخفاء الإرشادات الطقسية">
          <button type="button" class="${prefs.rubrics === 'hide' ? 'on' : ''}" data-action="lit-set-rubrics" data-v="hide">🚫 بدون إرشادات</button>
          <button type="button" class="${prefs.rubrics === 'show' ? 'on' : ''}" data-action="lit-set-rubrics" data-v="show">📌 إرشادات طقسية</button>
        </div>
        <div class="lit-seg" title="لغة العرض">
          <button type="button" class="${prefs.lang === 'both' ? 'on' : ''}" data-action="lit-set-lang" data-v="both">عربي + قبطي</button>
          <button type="button" class="${prefs.lang === 'ar' ? 'on' : ''}" data-action="lit-set-lang" data-v="ar">عربي فقط</button>
          <button type="button" class="${prefs.lang === 'coptic' ? 'on' : ''}" data-action="lit-set-lang" data-v="coptic">قبطي معرّب</button>
        </div>
        ${prefs.lang === 'both' ? `<div class="lit-seg" title="تخطيط العربي والقبطي">
          <button type="button" class="${prefs.cols === 'stack' ? 'on' : ''}" data-action="lit-set-cols" data-v="stack">تحت بعض</button>
          <button type="button" class="${prefs.cols === '2col' ? 'on' : ''}" data-action="lit-set-cols" data-v="2col">عمودين</button>
        </div>` : ''}
        ${buildFontControlHtml(prefs, 'lit')}
      </div>
      ${jumpHtml}
    </div>
    <input type="search" id="lit-q" placeholder="🔍 ابحث سريعاً عن أي صلاة أو أوشية أو مرد في هذا القداس..." style="width:100%;margin-bottom:12px">
    ${isBookMode ? '<div id="lit-search-results" class="lit-search-results"></div>' : ''}`;
  };

  const renderStages = (secs, injectInlineAtReadings) => {
    let hiddenCount = 0;
    let inlineInserted = false;
    let prayListInserted = false;
    let fracInserted = false;
    const allowFracInline = (tab === 'basil' || tab === 'gregory' || tab === 'cyril') && Boolean(L && L.fractions && L.fractions.length);
    const allowPrayInline = (tab === 'basil' || tab === 'gregory' || tab === 'cyril' || tab === 'bokhour');

    if (isBookMode) {
      const flatPages = [];
      const optGroups = [];

      (secs || []).forEach((sec, si) => {
        const items = (sec.items || []).filter(it => {
          if (prefs.mode === 'practical' && it.secret) { hiddenCount++; return false; }
          return true;
        });
        if (!items.length) return;
        const secTitle = sec.section || '';
        const secTitlesBlob = secTitle + ' ' + items.map(x => x.title || '').join(' ');
        let stageInlineCard = '';
        if (injectInlineAtReadings && !inlineInserted && /موعوظين|قراءات|بولس|ابركسيس|إبركسيس|إنجيل|انجيل/.test(secTitle)) {
          stageInlineCard += litBuildInlineReadingsCard(tab);
          inlineInserted = true;
        }
        if (allowPrayInline && !prayListInserted && /أواشي|اواشي|الأواشي|المرضى|الراقدين|الترحيم|المجمع/.test(secTitlesBlob)) {
          stageInlineCard += litBuildInlinePrayListCard();
          prayListInserted = true;
        }
        if (allowFracInline && !fracInserted && /قسمة|القسمة|القسم/.test(secTitlesBlob)) {
          stageInlineCard += litBuildInlineFractionCard();
          fracInserted = true;
        }

        const groupOpts = [];
        items.forEach((it, ii) => {
          const pidx = flatPages.length;
          const cls = it.role === 'priest' ? 'role-priest' : it.role === 'deacon' ? 'role-deacon' : 'role-people';
          const lbl = it._roleLabel || (it.role === 'priest' ? 'الكاهن' : it.role === 'deacon' ? 'الشماس' : 'الشعب');
          const rendered = it._customHtml ? { inner: it._customHtml, hasCo: false } : renderRoleInnerBody(it, prefs);
          const itemInline = (ii === 0 && stageInlineCard) ? stageInlineCard : '';
          flatPages.push({
            pidx,
            stageIdx: si,
            stageName: secTitle,
            title: it.title || '',
            cls,
            lbl,
            secret: Boolean(it.secret),
            hasCo: rendered.hasCo,
            isTodayAuto: Boolean(it._isTodayAuto),
            autoBadge: it._autoBadge || '',
            itemInline,
            inner: rendered.inner,
          });
          groupOpts.push({ pidx, title: it.title || '' });
          bookPagesMeta.push({
            pidx,
            stageIdx: si,
            stageName: secTitle,
            title: it.title || '',
            searchBlob: `${secTitle} ${it.title || ''} ${it.text || ''} ${it.coptic || ''}`,
          });
        });
        optGroups.push({ stageName: secTitle, opts: groupOpts });
      });

      const totalPages = flatPages.length;
      if (!totalPages) return '<div class="card muted">لا توجد صلوات للعرض حالياً.</div>';

      const selectHtml = `<select id="lit-page-sel" class="lit-page-select" aria-label="اختر الصلاة">
        ${optGroups.map(g => `<optgroup label="${esc(g.stageName)}">
          ${g.opts.map(o => `<option value="${o.pidx}">${o.pidx + 1}. ${esc(o.title)}</option>`).join('')}
        </optgroup>`).join('')}
      </select>`;

      const cardsHtml = flatPages.map(pg => `
        <article class="lit-page-card ${pg.isTodayAuto ? 'is-today-auto' : ''}" data-pidx="${pg.pidx}" data-stage="${pg.stageIdx}" style="display:none">
          <div class="lit-page-stage-bar">
            <span>⛪ ${esc(pg.stageName)}</span>
            <span>صلاة ${pg.pidx + 1} / ${totalPages}</span>
          </div>
          ${pg.itemInline}
          <div class="lit-page-hdr">
            <span class="role-tag ${pg.cls}">${esc(pg.lbl)}</span>
            <h3>${esc(pg.title)}</h3>
            ${pg.autoBadge ? `<span class="lit-today-auto-badge">${esc(pg.autoBadge)}</span>` : ''}
            ${pg.secret ? '<span class="lit-secret-badge">سرية / اختيارية</span>' : ''}
            ${pg.hasCo ? '<span class="lit-secret-badge" style="color:var(--gold,#b88a24)">Ⲁ قبطي</span>' : ''}
          </div>
          <div class="lit-page-body">${pg.inner}</div>
        </article>`).join('');

      const fallbackInline = (injectInlineAtReadings && !inlineInserted) ? litBuildInlineReadingsCard(tab) : '';
      const note = hiddenCount > 0
        ? `<div class="muted" style="font-size:12.5px;margin-bottom:8px">✨ وضع <b>الصلاة العملية</b> أخفى <b>${hiddenCount}</b> صلاة سرية/بديلة — اضغط «📖 كامل (بالسريات)» لإظهارها.</div>`
        : '';

      return `${note}${fallbackInline}
        <div id="lit-book-wrap" data-tab="${esc(tab)}" data-total="${totalPages}">
          <div class="lit-book-top">
            <button type="button" class="btn ghost sm" id="lit-prev-top">➡ السابقة</button>
            ${selectHtml}
            <button type="button" class="btn gold sm" id="lit-next-top">التالية ⬅</button>
          </div>
          <div class="lit-progress-track"><div class="lit-progress-fill" id="lit-prog-fill" style="width:${Math.round(100 / totalPages)}%"></div></div>
          <div id="lit-pages-host">${cardsHtml}</div>
          <div class="lit-book-btm">
            <button type="button" class="btn ghost" id="lit-prev-btm">➡ الصلاة السابقة</button>
            <button type="button" class="btn gold" id="lit-next-btm">الصلاة التالية ⬅</button>
          </div>
          <div class="lit-swipe-hint">👆 اسحب يميناً للصلاة التالية أو يساراً للسابقة • أو اختر أي مرحلة من الشريط بالأعلى</div>
        </div>`;
    }

    // === وضع عرض الكل (التمرير التقليدي) ===
    const html = (secs || []).map((sec, si) => {
      const items = (sec.items || []).filter(it => {
        if (prefs.mode === 'practical' && it.secret) { hiddenCount++; return false; }
        return true;
      });
      if (!items.length) return '';
      const secTitle = sec.section || '';
      const secTitlesBlob = secTitle + ' ' + items.map(x => x.title || '').join(' ');
      let inlineCard = '';
      if (injectInlineAtReadings && !inlineInserted && /موعوظين|قراءات|بولس|ابركسيس|إبركسيس|إنجيل|انجيل/.test(secTitle)) {
        inlineCard += litBuildInlineReadingsCard(tab);
        inlineInserted = true;
      }
      if (allowPrayInline && !prayListInserted && /أواشي|اواشي|الأواشي|المرضى|الراقدين|الترحيم|المجمع/.test(secTitlesBlob)) {
        inlineCard += litBuildInlinePrayListCard();
        prayListInserted = true;
      }
      if (allowFracInline && !fracInserted && /قسمة|القسمة|القسم/.test(secTitlesBlob)) {
        inlineCard += litBuildInlineFractionCard();
        fracInserted = true;
      }
      return `<h2 class="lit-stage-hdr" id="lit-stg-${si}">${esc(sec.section)}</h2>`
        + inlineCard
        + items.map((it, ii) => renderRoleBlock(it, prefs, `lit-item-${si}-${ii}`)).join('');
    }).join('');
    const fallbackInline = (injectInlineAtReadings && !inlineInserted) ? litBuildInlineReadingsCard(tab) : '';
    const note = hiddenCount > 0
      ? `<div class="muted" style="font-size:12.5px;margin-bottom:10px">✨ وضع <b>الصلاة العملية</b> أخفى <b>${hiddenCount}</b> صلاة سرية/بديلة لعدم التشتت أثناء القداس — اضغط «📖 كامل (بالسريات)» بالأعلى لإظهارها.</div>`
      : '';
    return note + fallbackInline + html;
  };

  let content = '';
  if (tab === 'today') {
    const td = buildTodayLiturgyBundle(L, prefs);
    const anaphoraLabels = { basil: 'الباسيلي', gregory: 'الغريغوري', cyril: 'الكيرلسي' };
    const occText = td.rec && td.rec.n ? ` • ${td.rec.n}` : '';
    const hasGreg = Boolean(L && Array.isArray(L.gregory) && L.gregory.length);
    const hasCyr = Boolean(L && Array.isArray(L.cyril) && L.cyril.length);

    const srcBtnsHtml = td.bundle.sources.length > 1
      ? `<div class="lit-today-seg" title="مصدر قراءات اليوم">
          ${td.bundle.sources.map((s, si) => `<button type="button" class="${si === td.srcIdx ? 'on' : ''}" data-action="lit-today-src" data-v="${si}">${esc(s.label)}</button>`).join('')}
        </div>`
      : '';

    const fracSelHtml = td.fracData.all.length
      ? `<select class="lit-today-frac-sel" data-today-frac-sel="1" title="صلاة القسمة المدمجة في قداس اليوم" aria-label="صلاة القسمة المدمجة">
          ${td.fracData.all.map(f => `<option value="${f.idx}" ${f.idx === td.fracIdx ? 'selected' : ''}>📜 ${f.isRec ? '✨ ' : ''}${esc(f.item.title)}</option>`).join('')}
        </select>`
      : '';

    const todayBanner = `<div class="lit-today-banner">
      <div class="lit-today-top">
        <div style="flex:1;min-width:200px">
          <div class="lit-today-title">✨ قداس اليوم الجاهز في كتاب واحد (${esc(anaphoraLabels[td.anaphora] || 'الباسيلي')})</div>
          <div class="lit-today-meta">📅 ${esc(td.bundle.copticLabel)}${esc(occText)} • الموسم: <b>${esc(td.det.seasonLabel)}</b></div>
          <div class="lit-today-meta" style="opacity:.82">تقديم الحمل ← قراءات اليوم والسنكسار ← ${esc(anaphoraLabels[td.anaphora] || 'الباسيلي')} ← قائمة صلاتي ← قسمة الموسم ← التوزيع</div>
        </div>
        <div class="row" style="gap:6px;flex-wrap:wrap">
          <a class="lrm-hbtn" href="#/liturgy/bokhour" style="text-decoration:none">🌅 رفع بخور</a>
          ${isBookMode ? '<button type="button" class="lrm-hbtn" data-action="lit-today-restart" title="الرجوع لأول صفحة في قداس اليوم">⏮ من الأول</button>' : ''}
        </div>
      </div>
      <div class="lit-today-controls">
        <div class="lit-today-seg" title="اختر القداس المدمج بعد قانون الإيمان">
          <button type="button" class="${td.anaphora === 'basil' ? 'on' : ''}" data-action="lit-today-anaphora" data-v="basil">🍞 الباسيلي</button>
          ${hasGreg ? `<button type="button" class="${td.anaphora === 'gregory' ? 'on' : ''}" data-action="lit-today-anaphora" data-v="gregory">✝ الغريغوري</button>` : ''}
          ${hasCyr ? `<button type="button" class="${td.anaphora === 'cyril' ? 'on' : ''}" data-action="lit-today-anaphora" data-v="cyril">🕯 الكيرلسي</button>` : ''}
        </div>
        ${srcBtnsHtml}
        ${fracSelHtml}
      </div>
    </div>`;

    content = todayBanner
      + renderToolbar(
          `قداس اليوم (${anaphoraLabels[td.anaphora] || 'الباسيلي'})`,
          'كتاب واحد متصل أوفلاين — اسحب يميناً من أول القداس لآخره بدون الخروج من الصفحة.',
          td.secs,
          true
        )
      + renderStages(td.secs, false);
  } else if (tab === 'bokhour') {
    const secs = (L && L.bokhour) ? L.bokhour : [{ section: 'رفع بخور عشية وباكر', items: RAFA_BOKHOUR }];
    content = renderToolbar('رفع بخور عشية وباكر', 'مرتب حسب خطوات الصلاة الفعلية في الكنيسة.', secs, true)
      + litBuildInlineReadingsCard('bokhour')
      + renderStages(secs, false);
  } else if (tab === 'gregory') {
    if (L && L.gregory) {
      const preNote = `<div class="lit-quick-link-box">
        <span>📌 <b>تنبيه طقسي:</b> القداس الغريغوري يبدأ عملياً من <b>صلاة الصلح</b> بعد قانون الإيمان؛ أما تقديم الحمل والقراءات فمشتركة مع الباسيلي.</span>
        <a class="btn gold sm" href="#/liturgy/basil">⬅ افتح تقديم الحمل والقراءات</a>
      </div>`;
      content = renderToolbar('القداس الغريغوري المقدس', 'موجّه كله لله الابن — مُقسّم لـ ٥ مراحل واضحة مع القبطي المعرّب.', L.gregory, true)
        + preNote
        + litBuildInlineReadingsCard('gregory')
        + renderStages(L.gregory, false);
    } else {
      content = LITURGY_OTHER.map(x => `<div class="card"><h3 style="margin-top:0">⛪ ${esc(x.title)}</h3><p class="muted">${esc(x.desc)}</p><div class="verse" style="white-space:pre-wrap">${esc(x.excerpt)}</div></div>`).join('');
    }
  } else if (tab === 'cyril') {
    if (L && L.cyril) {
      const preNote = `<div class="lit-quick-link-box">
        <span>📌 <b>تنبيه طقسي:</b> يبدأ القداس الكيرلسي من <b>صلاة الصلح</b> بعد قانون الإيمان (تقديم الحمل والقراءات في الباسيلي).</span>
        <a class="btn gold sm" href="#/liturgy/basil">⬅ افتح تقديم الحمل والقراءات</a>
      </div>`;
      content = renderToolbar('القداس الكيرلسي المقدس', 'لمارمرقس الرسول والبابا كيرلس عمود الدين — مُقسّم لـ ٤ مراحل.', L.cyril, true)
        + preNote
        + litBuildInlineReadingsCard('cyril')
        + renderStages(L.cyril, false);
    } else {
      content = LITURGY_OTHER.map(x => `<div class="card"><h3 style="margin-top:0">⛪ ${esc(x.title)}</h3><p class="muted">${esc(x.desc)}</p><div class="verse" style="white-space:pre-wrap">${esc(x.excerpt)}</div></div>`).join('');
    }
  } else if (tab === 'fractions') {
    const secs = (L && L.fractions) ? L.fractions : [];
    content = secs.length
      ? renderToolbar('صلوات القسم المقدسة', 'جميع صلوات القسم السنوية والموسمية والأعياد — ابحث باسم الموسم أو العيد.', secs, false) + renderStages(secs, false)
      : `<div class="card muted">لا توجد صلوات قسم محمّلة حالياً.</div>`;
  } else if (tab === 'rituals') {
    const rituals = (window.APP_EXTRAS && Array.isArray(window.APP_EXTRAS.rituals)) ? window.APP_EXTRAS.rituals : [];
    if (!rituals.length) {
      content = `<div class="card muted">لا توجد طقوس خاصة محمّلة بعد.</div>`;
    } else {
      const rCats = [...new Set(rituals.map(r => r.cat))];
      content = renderToolbar('الطقوس والصلوات الكنسية الخاصة', 'اللقان الثلاثة، السجدة، القنديل العام، تبريك المنازل، الإكليل، المعمودية، والتجنيز.', [], false)
        + rCats.map(rc => `<h2 class="lit-stage-hdr">🕯 ${esc(rc)}</h2>` + rituals.filter(r => r.cat === rc).map((r) => `
          <details class="section lit-sec" open>
            <summary><b>${esc(r.title)}</b></summary>
            <div class="body">
              ${r.intro ? `<div class="lit-rubric">📌 ${esc(r.intro)}</div>` : ''}
              ${(r.steps || []).map((st, si) => {
                const uid = `rit-${r.id}-${si}`;
                return `<div class="card" style="margin:8px 0">
                  <div class="row" style="gap:6px;margin-bottom:6px;flex-wrap:wrap">
                    <b style="flex:1">${esc(st.title)}</b>
                    <button class="btn ghost sm" data-action="copytxt" data-target="#${uid}">📋 نسخ</button>
                    <button class="btn ghost sm" data-action="speak" data-target="#${uid}">🔊</button>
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
    content = `<div class="lit-sticky-bar"><div class="lit-ctl-row" style="justify-content:space-between"><b>🎵 مردات الشماس والشعب السريعة (عربي + قبطي معرّب)</b><div class="lit-ctl-row"><button type="button" class="btn gold sm lit-rd-trigger" data-action="lit-readings" data-part="p" data-ctx="responses">📖 قراءات اليوم</button><button type="button" class="btn ghost sm lit-pl-trigger" data-action="lit-praylist" data-ptab="all">${litCountPrayList() > 0 ? `🙏 قائمة صلاتي (${litCountPrayList()})` : '🙏 قائمة صلاتي'}</button>${window.ChurchWakeLock ? window.ChurchWakeLock.btnHtml() : ''}${buildFontControlHtml(prefs, 'lit')}</div></div></div>`
      + `<div class="card"><table class="list"><tr><th>الموضع</th><th>القبطي المعرّب</th><th>مرد الشعب</th></tr>`
      + resp.map(r => `<tr><td><b>${esc(r[0])}</b></td><td class="coptic-cell">${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')
      + `</table></div><h2 class="lit-stage-hdr">✝ قانون الإيمان الأرثوذكسي</h2><div class="card"><p class="prayer">${esc(COMMON.creed)}</p></div>`;
  } else {
    const basilSecs = (L && L.basil) ? L.basil : LITURGY_BASIL;
    content = renderToolbar('القداس الباسيلي المقدس', 'الخولاجي الكامل — مُقسّم لـ ٦ مراحل من تقديم الحمل حتى التوزيع مع القبطي المعرّب.', basilSecs, true)
      + renderStages(basilSecs, true);
  }

  const fontCls = prefs.font === 'bold' ? 'lit-font-bold' : prefs.font === 'naskh' ? 'lit-font-naskh' : '';
  const rubricCls = prefs.rubrics === 'hide' ? 'lit-hide-rubrics' : '';
  return {
    title: 'الخولاجي والقداس الإلهي',
    html: `<div id="lit-root" class="${fontCls} ${rubricCls}"><div class="tabs">${tabs.map(([k, n]) => `<a class="${tab === k ? 'on' : ''} ${k === 'today' ? 'lit-tab-today' : ''}" href="#/liturgy/${k}">${n}</a>`).join('')}</div>${content}</div>`,
    after: () => {
      document.querySelectorAll('[data-today-frac-sel]').forEach(el => {
        el.addEventListener('change', (e) => {
          store.set('lit_today_frac', String(e.target.value));
          route();
        });
      });

      const inp = $('#lit-q');
      const wrap = $('#lit-book-wrap');

      if (wrap && isBookMode) {
        const cards = Array.from($$('.lit-page-card'));
        const total = cards.length;
        const sel = $('#lit-page-sel');
        const prevTop = $('#lit-prev-top');
        const nextTop = $('#lit-next-top');
        const prevBtm = $('#lit-prev-btm');
        const nextBtm = $('#lit-next-btm');
        const progFill = $('#lit-prog-fill');
        const jumpPills = Array.from($$('.lit-jump-pill'));
        const savedIdx = Number(window._litPageMap[tab]) || 0;
        let curP = Math.max(0, Math.min(total - 1, savedIdx));

        const showLitPage = (idx, scrollTop) => {
          if (!total) return;
          curP = Math.max(0, Math.min(total - 1, idx));
          window._litPageMap[tab] = curP;

          cards.forEach((c, i) => { c.style.display = (i === curP) ? '' : 'none'; });
          if (sel) sel.value = String(curP);
          if (progFill) progFill.style.width = `${Math.round(((curP + 1) * 100) / total)}%`;

          const curStage = cards[curP] ? cards[curP].dataset.stage : '';
          jumpPills.forEach(p => {
            const on = p.dataset.stage === curStage;
            p.classList.toggle('on', on);
          });

          const prevMeta = curP > 0 ? bookPagesMeta[curP - 1] : null;
          const nextMeta = curP < total - 1 ? bookPagesMeta[curP + 1] : null;

          if (prevTop) prevTop.disabled = curP === 0;
          if (nextTop) nextTop.disabled = curP >= total - 1;
          if (prevBtm) {
            prevBtm.disabled = curP === 0;
            prevBtm.textContent = prevMeta
              ? `➡ السابق: ${prevMeta.title.slice(0, 26)}${prevMeta.title.length > 26 ? '…' : ''}`
              : '➡ بداية القداس';
          }
          if (nextBtm) {
            nextBtm.disabled = curP >= total - 1;
            nextBtm.textContent = nextMeta
              ? `التالي: ${nextMeta.title.slice(0, 28)}${nextMeta.title.length > 28 ? '…' : ''} ⬅`
              : '✅ نهاية القداس';
          }
          if (scrollTop) {
            wrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        };

        window._litBookJumpStage = (stageIdx) => {
          const targetIdx = cards.findIndex(c => c.dataset.stage === String(stageIdx));
          if (targetIdx !== -1) showLitPage(targetIdx, true);
        };

        if (prevTop) prevTop.addEventListener('click', () => showLitPage(curP - 1, true));
        if (nextTop) nextTop.addEventListener('click', () => showLitPage(curP + 1, true));
        if (prevBtm) prevBtm.addEventListener('click', () => showLitPage(curP - 1, true));
        if (nextBtm) nextBtm.addEventListener('click', () => showLitPage(curP + 1, true));
        if (sel) sel.addEventListener('change', (e) => showLitPage(Number(e.target.value), true));

        // سحب يمين للتالي ويسار للسابق (بنفس اتجاه الأجبية والقطمارس)
        let sx = 0, sy = 0, ignoreSwipe = false;
        wrap.addEventListener('touchstart', (e) => {
          if (!e.touches || !e.touches.length) return;
          ignoreSwipe = Boolean(e.target && e.target.closest && e.target.closest('.lit-jump-bar, select, input, button, a'));
          sx = e.touches[0].clientX;
          sy = e.touches[0].clientY;
        }, { passive: true });
        wrap.addEventListener('touchend', (e) => {
          if (ignoreSwipe || !e.changedTouches || !e.changedTouches.length) return;
          const dx = e.changedTouches[0].clientX - sx;
          const dy = e.changedTouches[0].clientY - sy;
          if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) {
            if (dx > 0) showLitPage(curP + 1, true);
            else showLitPage(curP - 1, true);
          }
        }, { passive: true });

        // البحث السريع في وضع الصفحات يعرض قائمة نتائج فورية تقفز مباشرة للصفحة المطلوبة
        const srBox = $('#lit-search-results');
        if (inp && srBox) {
          inp.addEventListener('input', (e) => {
            const q = normAr(e.target.value);
            if (!q) {
              srBox.style.display = 'none';
              srBox.innerHTML = '';
              return;
            }
            const matches = bookPagesMeta.filter(m => normAr(m.searchBlob).includes(q)).slice(0, 25);
            if (!matches.length) {
              srBox.innerHTML = '<div class="muted" style="padding:6px 8px;font-size:13px">لم يُعثر على صلاة مطابقة.</div>';
            } else {
              srBox.innerHTML = matches.map(m =>
                `<button type="button" class="lit-sr-item" data-go-pidx="${m.pidx}"><span><b>${m.pidx + 1}. ${esc(m.title)}</b></span><small class="muted">${esc(m.stageName)}</small></button>`
              ).join('');
              srBox.querySelectorAll('[data-go-pidx]').forEach(b => {
                b.addEventListener('click', () => {
                  showLitPage(Number(b.getAttribute('data-go-pidx')), true);
                  srBox.style.display = 'none';
                });
              });
            }
            srBox.style.display = 'block';
          });
        }

        showLitPage(curP, false);
        return;
      }

      window._litBookJumpStage = null;
      if (inp) inp.addEventListener('input', (e) => {
        const q = normAr(e.target.value);
        $$('.lit-sec').forEach(el => {
          const ok = !q || normAr(el.innerText).includes(q);
          el.style.display = ok ? '' : 'none';
          if (q && ok) el.open = true;
        });
      });
    },
  };
};

Actions['lit-set-view'] = (btn) => { store.set('lit_view', btn.dataset.v === 'scroll' ? 'scroll' : 'book'); route(); };
Actions['lit-today-anaphora'] = (btn) => {
  const v = btn.dataset.v;
  if (['basil', 'gregory', 'cyril'].includes(v)) {
    store.set('lit_today_anaphora', v);
    window._litPageMap.today = 0;
    route();
  }
};
Actions['lit-today-src'] = (btn) => {
  store.set('lit_today_src', Number(btn.dataset.v) || 0);
  route();
};
Actions['lit-today-restart'] = () => {
  window._litPageMap.today = 0;
  route();
};
Actions['lit-set-mode'] = (btn) => { store.set('lit_mode', btn.dataset.v); route(); };
Actions['lit-set-rubrics'] = (btn) => {
  const v = btn.dataset.v === 'show' ? 'show' : 'hide';
  store.set('lit_rubrics', v);
  const root = document.getElementById('lit-root');
  if (root) {
    root.classList.toggle('lit-hide-rubrics', v === 'hide');
    document.querySelectorAll('[data-action="lit-set-rubrics"]').forEach(b => {
      b.classList.toggle('on', b.dataset.v === v);
    });
  } else {
    route();
  }
};
Actions['lit-set-lang'] = (btn) => { store.set('lit_lang', btn.dataset.v); route(); };
Actions['lit-set-cols'] = (btn) => { store.set('lit_cols', btn.dataset.v); route(); };
Actions['lit-font'] = (btn) => { store.set('lit_font', btn.dataset.v); route(); };
Actions['lit-toggle-coptic'] = () => {
  const cur = store.get('lit_lang', 'both');
  store.set('lit_lang', cur === 'ar' ? 'both' : 'ar');
  route();
};
Actions['lit-toggle-all'] = (btn) => {
  const open = btn.dataset.open !== '1';
  btn.dataset.open = open ? '1' : '0';
  btn.textContent = open ? '📂 طيّ الكل' : '📂 فتح الكل';
  document.querySelectorAll('.lit-sec').forEach(el => { if (el.style.display !== 'none') el.open = open; });
};
Actions['lit-jump'] = (btn) => {
  if (typeof window._litBookJumpStage === 'function' && btn.dataset.stage !== undefined) {
    window._litBookJumpStage(btn.dataset.stage);
    return;
  }
  const el = document.getElementById(btn.dataset.target);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
};
Actions['lit-readings'] = (btn) => {
  const part = (btn && btn.dataset && btn.dataset.part) || 'p';
  const ctx = (btn && btn.dataset && btn.dataset.ctx) || 'basil';
  openLiturgyReadingsModal(part, ctx);
};
Actions['lit-praylist'] = (btn) => {
  const ptab = (btn && btn.dataset && btn.dataset.ptab) || 'all';
  openLiturgyPrayerListModal(ptab);
};
Actions['lit-fractions'] = () => {
  openLiturgyFractionsModal();
};

/* ---------------- 2. التسبحة المقدسة (الإبصلمودية وكيهك + القبطي المعرّب + المدائح) ---------------- */
Views.tasbeha = (tab) => {
  const T = window.TASBEHA_BOOK || null;
  const prefs = getLitPrefs();
  tab = tab || (T ? 'annual' : 'patrons');
  const tabs = [
    ['annual', '📖 الإبصلمودية السنوية'],
    ['kiahk', '🌙 الإبصلمودية الكيهكية'],
    ['dallal', '🕯 دلال كيهك والمدائح الكاملة'],
    ['patrons', '⭐ ذكصولوجيات ومختصر التسبحة'],
  ];

  const renderTasbItem = (it, uid) => {
    const hasCo = Boolean(it.coptic && it.coptic.trim());
    const showAr = prefs.lang === 'both' || prefs.lang === 'ar' || !hasCo;
    const showCo = hasCo && (prefs.lang === 'both' || prefs.lang === 'coptic');
    const twoCol = showAr && showCo && prefs.cols === '2col';
    let inner = '';
    if (showAr && showCo) {
      inner = `<div class="lit-bilingual ${twoCol ? 'cols-2' : ''}">
        <div class="lit-col-box"><div class="lit-col-lbl">📖 العربي</div><p class="prayer" id="${uid}" style="white-space:pre-line">${esc(it.text)}</p></div>
        <div class="lit-col-box lit-col-coptic"><div class="lit-col-lbl">Ⲁ القبطي المعرّب</div><p class="prayer" style="white-space:pre-line">${esc(it.coptic)}</p></div>
      </div>`;
    } else if (showCo) {
      inner = `<div class="lit-col-box lit-col-coptic"><div class="lit-col-lbl">Ⲁ القبطي المعرّب</div><p class="prayer" id="${uid}" style="white-space:pre-line">${esc(it.coptic)}</p></div>`;
    } else {
      inner = `<p class="prayer" id="${uid}" style="white-space:pre-line">${esc(it.text)}</p>`;
    }
    return `<details class="section tasb-sec" data-t="${esc(it.title + ' ' + (it.coptic || '') + ' ' + it.text)}">
      <summary>🌟 <b>${esc(it.title)}</b> ${hasCo ? '<span class="lit-secret-badge" style="color:var(--gold,#b88a24)">Ⲁ قبطي</span>' : ''}</summary>
      <div class="body">
        <div class="row" style="gap:6px;margin-bottom:8px;justify-content:flex-end">
          <button class="btn ghost sm" data-action="copytxt" data-target="#${uid}">📋 نسخ</button>
          <button class="btn ghost sm" data-action="speak" data-target="#${uid}">🔊 استماع</button>
          <button class="btn ghost sm" data-action="stopspeak">⏹</button>
        </div>
        ${inner}
      </div>
    </details>`;
  };

  const renderTasbSections = (secs, prefix) => (secs || []).map((sec, si) => `
    <h2 class="lit-stage-hdr" id="tasb-stg-${si}">${esc(sec.section)}</h2>
    ${(sec.items || []).map((it, ii) => renderTasbItem(it, `${prefix}-${si}-${ii}`)).join('')}`).join('');

  const activeSecs = (tab === 'kiahk' && T) ? T.kiahk : (tab === 'dallal' && T) ? T.dallal : (tab === 'annual' && T) ? T.annual : [];
  const jumpHtml = activeSecs.length > 1
    ? `<div class="lit-jump-bar">${activeSecs.map((s, si) => `<button type="button" class="lit-jump-pill" data-action="lit-jump" data-target="tasb-stg-${si}">${esc(s.section)}</button>`).join('')}</div>`
    : '';

  const quickCard = `
    <div class="lit-sticky-bar">
      <div class="lit-ctl-row" style="justify-content:space-between;margin-bottom:7px">
        <div style="flex:1;min-width:190px">
          <b>🌟 التسبحة المقدسة ومدائح كيهك</b>
          <div class="muted" style="font-size:12.5px;margin-top:1px">الهوسات الأربعة، الثيئوطوكيات، الذكصولوجيات، ومدائح السيدة العذراء كاملة.</div>
        </div>
        ${window.ChurchWakeLock ? window.ChurchWakeLock.btnHtml() : ''}
        <button class="btn ghost sm" data-action="tasb-toggle-all" data-open="0">📂 فتح الكل</button>
        <button class="btn ghost sm" data-action="print">🖨</button>
      </div>
      <div class="lit-ctl-row">
        <div class="lit-seg">
          <button type="button" class="${prefs.lang === 'both' ? 'on' : ''}" data-action="lit-set-lang" data-v="both">عربي + قبطي</button>
          <button type="button" class="${prefs.lang === 'ar' ? 'on' : ''}" data-action="lit-set-lang" data-v="ar">عربي فقط</button>
          <button type="button" class="${prefs.lang === 'coptic' ? 'on' : ''}" data-action="lit-set-lang" data-v="coptic">قبطي معرّب</button>
        </div>
        ${prefs.lang === 'both' ? `<div class="lit-seg">
          <button type="button" class="${prefs.cols === 'stack' ? 'on' : ''}" data-action="lit-set-cols" data-v="stack">تحت بعض</button>
          <button type="button" class="${prefs.cols === '2col' ? 'on' : ''}" data-action="lit-set-cols" data-v="2col">عمودين</button>
        </div>` : ''}
        ${buildFontControlHtml(prefs, 'lit')}
      </div>
      ${jumpHtml}
    </div>
    <input type="search" id="tasb-q" placeholder="🔍 ابحث عن هوس أو ثيئوطوكية أو مديح (مثل: سباني حبك، العليقة، يا مريم)..." style="width:100%;margin-bottom:12px">`;

  let body = '';
  if (tab === 'patrons' || !T) {
    body = TASBEHA.map((t, idx) => `<details class="section tasb-sec" data-t="${esc(t.title + ' ' + (t.text || ''))}" ${idx === 0 || t.id === 'doxo-patrons' ? 'open' : ''}>
      <summary>🌟 ${esc(t.title)}</summary>
      <div class="body">
        ${t.coptic && prefs.lang !== 'ar' ? `<div class="coptic-line">${esc(t.coptic)}</div>` : ''}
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

  const fontCls = prefs.font === 'bold' ? 'lit-font-bold' : prefs.font === 'naskh' ? 'lit-font-naskh' : '';
  return {
    title: 'التسبحة المقدسة (الإبصلمودية وكيهك)',
    html: `<div class="${fontCls}"><div class="tabs">${tabs.map(([k, n]) => `<a class="${tab === k ? 'on' : ''}" href="#/tasbeha/${k}">${n}</a>`).join('')}</div>${quickCard}${body}</div>`,
    after: () => {
      const inp = $('#tasb-q');
      if (inp) inp.addEventListener('input', (e) => {
        const q = normAr(e.target.value).replace(/سابني/g, 'سباني').replace(/العدرا/g, 'العذراء');
        $$('.tasb-sec').forEach(el => {
          const blob = normAr(el.dataset.t).replace(/العدرا/g, 'العذراء');
          const ok = !q || blob.includes(q);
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
  const prefs = getLitPrefs();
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
        <div class="row" style="flex-wrap:wrap;gap:6px"><h3 style="margin:0">🕯 تسبحة البصخة: ثوك تى تى جوم (١٢ مرة في كل ساعة)</h3><span class="spacer"></span>
          ${buildFontControlHtml(prefs, 'lit')}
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

      <h2 class="lit-stage-hdr">طلبات البصخة المقدسة</h2>
      ${(P.litanies || []).map((l, i) => `<details class="section" ${i === 0 ? 'open' : ''}>
        <summary>🙏 ${esc(l.title)}</summary>
        <div class="body"><p class="prayer">${esc(l.text)}</p></div>
      </details>`).join('')}

      <h2 class="lit-stage-hdr">ألحان أسبوع الآلام والقيامة</h2>
      <div class="grid g2">${(P.hymns || []).map(h => `<div class="card" style="margin:0">
        <h3 style="margin-top:0">🎶 ${esc(h.title)}</h3>
        ${h.coptic ? `<div class="coptic-line">${esc(h.coptic)}</div>` : ''}
        <p class="prayer">${esc(h.text)}</p>
      </div>`).join('')}</div>`;
  } else {
    const day = (P.days || []).find(d => d.id === tab) || P.days[0];
    content = `
      <div class="lit-sticky-bar">
        <div class="lit-ctl-row" style="justify-content:space-between">
          <div style="flex:1;min-width:200px">
            <b style="font-size:15.5px">✝ ${esc(day.name)}</b>
            <div class="muted" style="font-size:12.5px;margin-top:2px">${esc(day.summary || day.desc || '')}</div>
          </div>
          <div class="lit-ctl-row">
            <button class="btn gold sm" data-action="pascha-toggle-notes" data-open="0">💡 الشرح والتأملات</button>
            ${window.ChurchWakeLock ? window.ChurchWakeLock.btnHtml() : ''}
            ${buildFontControlHtml(prefs, 'lit')}
            <button class="btn ghost sm" data-action="print">🖨</button>
          </div>
        </div>
      </div>
      ${(day.hours || []).map((hr, idx) => {
        const list = hr.items || hr.readings || [];
        return `<details class="section" ${idx === 0 ? 'open' : ''}>
          <summary>🕯 ${esc(hr.name)} <span class="muted">(${list.length} فقرة)</span></summary>
          <div class="body">
            ${hr.intro ? `<p class="lit-rubric">📌 ${esc(hr.intro)}</p>` : ''}
            ${hr.extraLink ? `<p><a class="btn gold sm" href="${hr.extraLink.href}">${esc(hr.extraLink.text)}</a></p>` : ''}
            ${list.map(renderItem).join('')}
          </div>
        </details>`;
      }).join('')}`;
  }

  const fontCls = prefs.font === 'bold' ? 'lit-font-bold' : prefs.font === 'naskh' ? 'lit-font-naskh' : '';
  return {
    title: 'أسبوع الآلام (البصخة المقدسة)',
    html: `<div class="${fontCls}">
      <div class="hero" style="background:linear-gradient(135deg,#2b0f18,#5a1324 60%,#1c1324)">
        <h2>✝ أسبوع الآلام المقدس (البصخة)</h2>
        <p style="margin:4px 0 0;opacity:.9">الترتيب الكامل لساعات البصخة النهارية والليلية، النبوات، العظات، الطروحات، والتأملات من أحد الشعانين حتى عيد القيامة المجيد.</p>
      </div>
      <div class="tabs">${tabs.map(([k, n]) => `<a class="${tab === k ? 'on' : ''}" href="#/pascha/${k}">${esc(n)}</a>`).join('')}</div>
      ${content}</div>`,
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
  btn.textContent = open ? '🙈 إخفاء الشرح والتأملات' : '💡 الشرح والتأملات';
  document.querySelectorAll('.pascha-note').forEach(el => { el.open = open; });
};
