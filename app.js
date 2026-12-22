/* ==========================================================================
   مكتبة التسويق والمبيعات — Core Engine, 3D Arc, Double-Click Open & Reader
   Single requestAnimationFrame loop + Web Animations API
   ========================================================================== */

(function () {
  "use strict";

  const BOOKS = window.ARCHIVE_BOOKS || [];
  const N = BOOKS.length; // 12
  const COPIES = 3;
  const TOTAL = N * COPIES; // 36
  const START_INDEX = 3; // Influence (1984)
  const YEAR_MIN = 1965;
  const YEAR_MAX = 2025;
  const YEAR_SPAN = YEAR_MAX - YEAR_MIN;
  const P = 1400;

  const INK_CIRCLES_SPEC = [
    { cx: 190, cy: 330, delay: 0 },
    { cx: 430, cy: 600, delay: 120 },
    { cx: 315, cy: 120, delay: 220 },
    { cx: 115, cy: 760, delay: 300 },
    { cx: 505, cy: 250, delay: 360 },
    { cx: 330, cy: 860, delay: 420 },
    { cx: 295, cy: 470, delay: 180 }
  ];

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  const ART = window.BOOK_ART.buildAll(BOOKS);

  // DOM References
  const hProbe = document.getElementById("hProbe");
  const shelf = document.getElementById("shelf");
  const stage = document.getElementById("stage");
  const capTitle = document.getElementById("capTitle");
  const capSub = document.getElementById("capSub");
  const capMeta = document.getElementById("capMeta");
  const capHook = document.getElementById("capHook");
  const heroOpenBtn = document.getElementById("heroOpenBtn");
  const footerCounter = document.getElementById("footerCounter");
  const arrowPrev = document.getElementById("arrowPrev");
  const arrowNext = document.getElementById("arrowNext");
  const timeline = document.getElementById("timeline");
  const tlTicks = document.getElementById("tlTicks");
  const tlDot = document.getElementById("tlDot");
  const cursor = document.getElementById("cursor");

  // Detail Sheet refs
  const detailSheet = document.getElementById("detailSheet");
  const detailClose = document.getElementById("detailClose");
  const dSub = document.getElementById("dSub");
  const dTitle = document.getElementById("dTitle");
  const dMeta = document.getElementById("dMeta");
  const dSynopsis = document.getElementById("dSynopsis");
  const dCredit = document.getElementById("dCredit");
  const dProgressPill = document.getElementById("dProgressPill");
  const openReaderBtn = document.getElementById("openReaderBtn");
  const detailPosterImg = document.getElementById("detailPosterImg");
  const inkCirclesGroup = document.getElementById("inkCircles");
  const inkCircleEls = Array.from(inkCirclesGroup.querySelectorAll("circle"));
  const detailLines = Array.from(detailSheet.querySelectorAll(".d-line"));

  // Reader refs
  const readerOverlay = document.getElementById("readerOverlay");
  const readerProgressBar = document.getElementById("readerProgressBar");
  const readerBackBtn = document.getElementById("readerBackBtn");
  const readerTocToggle = document.getElementById("readerTocToggle");
  const readerBookName = document.getElementById("readerBookName");
  const readerChStatus = document.getElementById("readerChStatus");
  const fontDownBtn = document.getElementById("fontDownBtn");
  const fontUpBtn = document.getElementById("fontUpBtn");
  const bookmarkChapterBtn = document.getElementById("bookmarkChapterBtn");
  const readerCloseBtn = document.getElementById("readerCloseBtn");
  const readerToc = document.getElementById("readerToc");
  const tocBookMeta = document.getElementById("tocBookMeta");
  const tocList = document.getElementById("tocList");
  const tocMeterFill = document.getElementById("tocMeterFill");
  const tocMeterText = document.getElementById("tocMeterText");
  const readerBody = document.getElementById("readerBody");
  const readerArticleInner = document.getElementById("readerArticleInner");
  const prevChapterBtn = document.getElementById("prevChapterBtn");
  const nextChapterBtn = document.getElementById("nextChapterBtn");
  const prevChapterLabel = document.getElementById("prevChapterLabel");
  const nextChapterLabel = document.getElementById("nextChapterLabel");

  // Modal refs
  const sheetModal = document.getElementById("sheetModal");
  const sheetModalClose = document.getElementById("sheetModalClose");
  const sheetModalTabs = Array.from(document.querySelectorAll(".modal-tab"));
  const sheetModalContent = document.getElementById("sheetModalContent");
  const savedBadge = document.getElementById("savedBadge");

  // Persistence
  const STORE_KEY = "mkt_sales_archive_v2";
  let store = loadStore();

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          read: parsed.read || {},
          saved: parsed.saved || [],
          fontSize: parsed.fontSize || (window.innerWidth <= 767 ? 16 : 17)
        };
      }
    } catch (_) {}
    return {
      read: {},
      saved: [],
      fontSize: window.innerWidth <= 767 ? 16 : 17
    };
  }

  function saveStore() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(store));
    } catch (_) {}
    updateSavedBadge();
  }

  function updateSavedBadge() {
    const count = store.saved.length;
    if (count > 0) {
      savedBadge.hidden = false;
      savedBadge.textContent = String(count);
    } else {
      savedBadge.hidden = true;
    }
  }

  function applyReaderFontSize() {
    document.documentElement.style.setProperty("--reader-size", store.fontSize + "px");
  }

  function cleanArabicLabel(label) {
    if (!label) return "";
    // Remove robotic English uppercase suffix after middle dot (e.g. "القاعدة الذهبية · CORE PRINCIPLE" -> "القاعدة الذهبية")
    return label.split("·")[0].trim();
  }

  function shortHook(text) {
    if (!text) return "";
    const parts = text.split(/[.:]/);
    const first = parts[0] ? parts[0].trim() : text;
    if (first.length > 95) return first.slice(0, 92).trim() + "…";
    if (parts[1] && (first.length + parts[1].length) < 105) {
      return first + ": " + parts[1].trim() + ".";
    }
    return first + ".";
  }

  // =========================================================================
  // Measured Arc Geometry
  // =========================================================================
  let W = window.innerWidth;
  let VH = window.innerHeight;
  let H = 360;
  let ws = 62;
  let d = 240;
  let gap = 12;
  let U = 510;
  let cyPx = VH * 0.39;
  let XS = new Float32Array(2);

  function scl(u) {
    return 1 / (1 + Math.pow(Math.abs(u) / U, 1.6));
  }

  function precomputeXS() {
    const maxU = Math.ceil(U * 3);
    const len = Math.ceil(maxU / 2) + 2;
    XS = new Float32Array(len);
    let acc = 0;
    XS[0] = 0;
    for (let i = 1; i < len; i++) {
      const u = (i - 0.5) * 2;
      acc += 2 / (1 + Math.pow(u / U, 1.6));
      XS[i] = acc;
    }
  }

  function xsc(u) {
    const a = Math.abs(u);
    const idx = a * 0.5;
    const i0 = Math.min(XS.length - 2, Math.floor(idx));
    const f = idx - i0;
    const val = XS[i0] + (XS[i0 + 1] - XS[i0]) * f;
    return u < 0 ? -val : val;
  }

  function B(r) {
    const a = Math.abs(r);
    if (a < 1) {
      return (r + Math.sin(Math.PI * r) / Math.PI) * 0.5;
    }
    return r < 0 ? -0.5 : 0.5;
  }

  function F(r) {
    return r * (ws + gap) + (d - ws + 1.4 * gap) * B(r);
  }

  function smoothstep(t) {
    const c = Math.max(0, Math.min(1, t));
    return c * c * (3 - 2 * c);
  }

  function mod(n, m) {
    return ((n % m) + m) % m;
  }

  function rel(v, sVal) {
    let r = mod(v - sVal, TOTAL);
    if (r >= TOTAL / 2) r -= TOTAL;
    return r;
  }

  function measure() {
    W = window.innerWidth;
    VH = window.innerHeight;
    const measured = hProbe.getBoundingClientRect().height;
    H = measured > 40 ? measured : Math.min(VH * 0.44, W * 0.30);
    ws = (H * 156) / 900;
    d = (H * 600) / 900;
    gap = H * 0.032;
    U = W < 768 ? H * 1.15 : H * 1.42;
    cyPx = VH * (W <= 767 ? 0.38 : 0.39);

    document.documentElement.style.setProperty("--ws", ws.toFixed(2) + "px");
    document.documentElement.style.setProperty("--d", d.toFixed(2) + "px");

    precomputeXS();
  }

  // =========================================================================
  // Build 36 3D Book DOM Elements (Real Cairo Webfont Spines + Original Covers)
  // =========================================================================
  const items = [];
  for (let copy = 0; copy < COPIES; copy++) {
    for (let i = 0; i < N; i++) {
      const v = copy * N + i;
      const book = BOOKS[i];
      const art = ART[book.id];
      const t = art.theme;

      const el = document.createElement("div");
      el.className = "book";
      el.dataset.v = String(v);
      el.dataset.idx = String(i);

      // Real DOM Hardcover Spine (uses loaded Cairo webfont cleanly!)
      const sp = document.createElement("div");
      sp.className = "face sp";
      sp.innerHTML = `
        <div class="spine-art" style="--sp-c1:${t.c1};--sp-c2:${t.c2};--sp-fg:${t.fg};--sp-ac:${t.ac};">
          <span class="sp-dot">${String(i + 1).padStart(2, "0")}</span>
          <span class="sp-title">${book.spineTitle || book.titleAr}</span>
          <span class="sp-year">${book.year}</span>
          <span class="sp-badge">${t.tag}</span>
        </div>
      `;

      // Real Original Book Cover Photo
      const cv = document.createElement("div");
      cv.className = "face cv";
      const img = document.createElement("img");
      img.src = art.coverUri;
      img.alt = book.titleAr;
      img.decoding = "async";
      cv.appendChild(img);

      el.appendChild(sp);
      el.appendChild(cv);
      stage.appendChild(el);

      items.push({
        v,
        idx: i,
        book,
        el,
        sp,
        cv,
        lift: 0,
        hovered: false,
        r: 0
      });

      el.addEventListener("pointerenter", () => {
        items[v].hovered = true;
      });
      el.addEventListener("pointerleave", () => {
        items[v].hovered = false;
      });
    }
  }

  function buildTimeline() {
    tlTicks.innerHTML = "";
    let majorIdx = 0;
    for (let y = YEAR_MIN; y <= YEAR_MAX; y++) {
      const pct = ((y - YEAR_MIN) / YEAR_SPAN) * 100;
      const isMajor = (y - YEAR_MIN) % 5 === 0;
      const tick = document.createElement("div");
      tick.className = "tl-tick " + (isMajor ? "major" : "minor");
      tick.style.left = pct.toFixed(4) + "%";
      tlTicks.appendChild(tick);

      if (isMajor) {
        const lbl = document.createElement("div");
        lbl.className = "tl-year";
        if (y === YEAR_MIN) lbl.classList.add("first");
        else if (y === YEAR_MAX) lbl.classList.add("last");
        if (majorIdx % 2 === 1 && y !== YEAR_MAX) lbl.classList.add("odd-hide");
        lbl.style.left = pct.toFixed(4) + "%";
        lbl.textContent = String(y);
        tlTicks.appendChild(lbl);
        majorIdx++;
      }
    }
  }

  // =========================================================================
  // Shelf Motion, Cursor, Tilt & Ink Reveal State
  // =========================================================================
  let s = START_INDEX + N;
  let T = s;
  let activeIdx = START_INDEX;
  let tlYear = BOOKS[START_INDEX].year;

  let mx = W * 0.5;
  let my = VH * 0.5;
  let cx = mx;
  let cy = my;
  let pointerMoved = false;
  let tiltX = 0;
  let tiltY = 0;

  let isDragging = false;
  let dragMoved = false;
  let dragStartX = 0;
  let dragT0 = 0;
  let pressedBookV = -1;
  let lastCoverTapTime = 0;
  let lastCoverTapIdx = -1;
  let wheelTimer = null;

  let detailOpen = false;
  let detailClosing = false;
  let detailBookIdx = START_INDEX;
  let readerOpen = false;
  let readerBookIdx = START_INDEX;
  let readerChapterIdx = 0;
  let modalOpen = false;
  let modalTab = "index";
  let indexFilter = "all";

  let inkAnimActive = false;
  let inkStartMs = 0;
  let detailAnims = [];

  // =========================================================================
  // Caption Mask-Slide Swap
  // =========================================================================
  function swapMaskLine(container, text, dir, immediate) {
    const oldSpans = Array.from(container.children);
    const next = document.createElement("span");
    next.textContent = text;
    container.appendChild(next);

    if (immediate || reducedMotion || oldSpans.length === 0) {
      oldSpans.forEach((o) => o.remove());
      next.style.transform = "translateY(0%)";
      return;
    }

    const dSign = dir >= 0 ? 1 : -1;
    const timing = {
      duration: 650,
      easing: "cubic-bezier(.2,.8,.2,1)",
      fill: "both"
    };

    next.animate(
      [
        { transform: `translateY(${dSign * 105}%)` },
        { transform: "translateY(0%)" }
      ],
      timing
    );

    oldSpans.forEach((old) => {
      const currentTransform = getComputedStyle(old).transform;
      const from = currentTransform && currentTransform !== "none" ? currentTransform : "translateY(0%)";
      const anim = old.animate(
        [
          { transform: from },
          { transform: `translateY(${-dSign * 105}%)` }
        ],
        timing
      );
      anim.onfinish = () => old.remove();
    });
  }

  function updateCaption(idx, dir, immediate) {
    const book = BOOKS[idx];
    swapMaskLine(capTitle, book.titleAr, dir, immediate);
    swapMaskLine(capSub, book.titleEn, dir, immediate);
    swapMaskLine(
      capMeta,
      `${book.year} — ${book.categoryAr} · ${book.authorAr}`,
      dir,
      immediate
    );
    if (capHook) {
      capHook.textContent = shortHook(book.synopsis);
    }
    if (footerCounter) {
      footerCounter.textContent = `${String(idx + 1).padStart(2, "0")} / ${N} · ${book.year}`;
    }
  }

  // =========================================================================
  // Active Cover Helper & Custom Cursor
  // =========================================================================
  function getActiveItem() {
    let best = items[0];
    let bestAbs = Infinity;
    for (let i = 0; i < TOTAL; i++) {
      const a = Math.abs(rel(i, s));
      if (a < bestAbs) {
        bestAbs = a;
        best = items[i];
      }
    }
    return best;
  }

  function isPointerOverCover() {
    if (detailOpen || readerOpen || modalOpen) return false;
    if (Math.abs(T - s) >= 0.3) return false;
    return (
      Math.abs(mx - W * 0.5) <= 0.55 * d &&
      Math.abs(my - cyPx) <= 0.55 * H
    );
  }

  function updateCursorClass(target) {
    if (!finePointer) return;
    cursor.classList.remove("open", "spine", "btn");

    if (target && target.closest("button, a, .timeline, .toc-item-btn, .index-card")) {
      cursor.classList.add("btn");
      return;
    }

    if (detailOpen || readerOpen || modalOpen) {
      return;
    }

    if (isPointerOverCover()) {
      cursor.classList.add("open");
      return;
    }

    if (target && target.closest(".book")) {
      cursor.classList.add("spine");
    }
  }

  // =========================================================================
  // Detail Sheet Open / Close (Clip-Path Grow from Cover + Ink Bleed)
  // =========================================================================
  function getCoverInsetRect() {
    const active = getActiveItem();
    const rect = active.cv.getBoundingClientRect();
    const top = Math.max(0, rect.top);
    const left = Math.max(0, rect.left);
    const right = Math.max(0, W - rect.right);
    const bottom = Math.max(0, VH - rect.bottom);
    return `inset(${top.toFixed(1)}px ${right.toFixed(1)}px ${bottom.toFixed(1)}px ${left.toFixed(1)}px round 3px)`;
  }

  function cancelDetailAnims() {
    detailAnims.forEach((a) => {
      try { a.cancel(); } catch (_) {}
    });
    detailAnims = [];
  }

  function updateDetailProgressPill(book) {
    const readChapters = store.read[book.id] || [];
    if (readChapters.length > 0) {
      dProgressPill.hidden = false;
      dProgressPill.textContent = `أتممت ${readChapters.length} من ${book.chapters.length} فصول`;
    } else {
      dProgressPill.hidden = true;
    }
  }

  function openDetail(bookIdx) {
    if (detailOpen || detailClosing) return;

    T = Math.round(T);
    s = T;
    activeIdx = mod(Math.round(s), N);
    detailBookIdx = typeof bookIdx === "number" ? bookIdx : activeIdx;
    const book = BOOKS[detailBookIdx];

    dSub.textContent = `${book.titleEn} · ${book.authorEn}`;
    dTitle.textContent = book.titleAr;
    dMeta.innerHTML = `<bdi dir="ltr">${book.year}</bdi> &nbsp;—&nbsp; <bdi>${book.categoryAr}</bdi> &nbsp;·&nbsp; <bdi>${book.chapters.length} فصول كاملة (~${book.readMin} دقيقة قراءة)</bdi>`;
    dSynopsis.textContent = book.synopsis;
    dCredit.textContent = `تأليف ${book.authorAr} (${book.authorEn}) — دليل شامل ومنظم للتطبيق العملي`;
    updateDetailProgressPill(book);

    detailPosterImg.setAttribute("href", ART[book.id].coverUri);
    inkCircleEls.forEach((c) => c.setAttribute("r", "0"));

    cancelDetailAnims();

    const startInset = getCoverInsetRect();

    detailOpen = true;
    detailSheet.classList.add("is-open");
    detailSheet.setAttribute("aria-hidden", "false");
    detailSheet.scrollTop = 0;
    cursor.classList.remove("open", "spine");

    const sheetDur = reducedMotion ? 1 : 1000;
    const sheetAnim = detailSheet.animate(
      [
        { clipPath: startInset },
        { clipPath: "inset(0px 0px 0px 0px round 0px)" }
      ],
      {
        duration: sheetDur,
        easing: "cubic-bezier(.76,0,.18,1)",
        fill: "both"
      }
    );
    detailAnims.push(sheetAnim);

    detailLines.forEach((line, i) => {
      const a = line.animate(
        [
          { transform: "translateY(110%)" },
          { transform: "translateY(0%)" }
        ],
        {
          duration: reducedMotion ? 1 : 880,
          delay: reducedMotion ? 0 : 580 + i * 70,
          easing: "cubic-bezier(.2,.8,.2,1)",
          fill: "both"
        }
      );
      detailAnims.push(a);
    });

    inkAnimActive = true;
    inkStartMs = reducedMotion ? performance.now() - 5000 : performance.now();
  }

  function closeDetail(instant) {
    if (!detailOpen || detailClosing) return;
    detailClosing = true;
    inkAnimActive = false;

    const endInset = getCoverInsetRect();
    cancelDetailAnims();

    if (instant || reducedMotion) {
      detailSheet.classList.remove("is-open");
      detailSheet.setAttribute("aria-hidden", "true");
      detailSheet.style.clipPath = "";
      detailOpen = false;
      detailClosing = false;
      return;
    }

    const anim = detailSheet.animate(
      [
        { clipPath: "inset(0px 0px 0px 0px round 0px)" },
        { clipPath: endInset }
      ],
      {
        duration: 820,
        easing: "cubic-bezier(.76,0,.18,1)",
        fill: "both"
      }
    );
    detailAnims.push(anim);

    anim.onfinish = () => {
      cancelDetailAnims();
      detailSheet.classList.remove("is-open");
      detailSheet.setAttribute("aria-hidden", "true");
      detailSheet.style.clipPath = "";
      detailOpen = false;
      detailClosing = false;
    };
  }

  // =========================================================================
  // Full-Screen Smooth Editorial Book Reader
  // =========================================================================
  function markChapterRead(bookId, chapterIdx) {
    if (!store.read[bookId]) store.read[bookId] = [];
    if (!store.read[bookId].includes(chapterIdx)) {
      store.read[bookId].push(chapterIdx);
      saveStore();
    }
  }

  function isChapterSaved(bookId, chapterIdx) {
    return store.saved.some((sItem) => sItem.bookId === bookId && sItem.chapterIdx === chapterIdx);
  }

  function toggleSaveCurrentChapter() {
    const book = BOOKS[readerBookIdx];
    const idx = store.saved.findIndex(
      (sItem) => sItem.bookId === book.id && sItem.chapterIdx === readerChapterIdx
    );
    if (idx >= 0) {
      store.saved.splice(idx, 1);
    } else {
      store.saved.unshift({
        bookId: book.id,
        chapterIdx: readerChapterIdx,
        savedAt: Date.now()
      });
    }
    saveStore();
    updateBookmarkButton();
  }

  function updateBookmarkButton() {
    const book = BOOKS[readerBookIdx];
    const saved = isChapterSaved(book.id, readerChapterIdx);
    bookmarkChapterBtn.classList.toggle("is-saved", saved);
    bookmarkChapterBtn.textContent = saved ? "محفوظ ✓" : "حفظ";
  }

  function renderReaderTOC(book) {
    const readSet = new Set(store.read[book.id] || []);
    tocBookMeta.textContent = `${book.titleAr} — ${book.authorAr} (${book.year})`;
    tocList.innerHTML = "";

    book.chapters.forEach((ch, idx) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "toc-item-btn" + (idx === readerChapterIdx ? " is-active" : "");

      const doneMark = readSet.has(idx) ? "✓" : "";
      btn.innerHTML = `
        <span class="toc-num">${ch.num}</span>
        <span class="toc-title">${ch.title}</span>
        <span class="toc-check">${doneMark}</span>
      `;
      btn.addEventListener("click", () => {
        renderChapter(idx);
        readerToc.classList.remove("is-mobile-open");
      });
      li.appendChild(btn);
      tocList.appendChild(li);
    });

    const pct = Math.round((readSet.size / book.chapters.length) * 100);
    tocMeterFill.style.width = pct + "%";
    tocMeterText.textContent = `${pct}% (${readSet.size} من ${book.chapters.length})`;
  }

  function renderChapter(chIdx) {
    const book = BOOKS[readerBookIdx];
    readerChapterIdx = Math.max(0, Math.min(book.chapters.length - 1, chIdx));
    const ch = book.chapters[readerChapterIdx];

    markChapterRead(book.id, readerChapterIdx);
    renderReaderTOC(book);
    updateDetailProgressPill(book);
    updateBookmarkButton();

    readerBookName.textContent = book.titleAr;
    readerChStatus.textContent = `الفصل ${readerChapterIdx + 1} من ${book.chapters.length}`;

    const sectionsHtml = ch.sections
      .map((sec, sIdx) => {
        const ps = sec.paragraphs.map((p) => `<p>${p}</p>`).join("");
        return `<section class="ch-section"><h3><span class="sec-num">${String(sIdx + 1).padStart(2, "0")}</span>${sec.heading}</h3>${ps}</section>`;
      })
      .join("");

    const calloutHtml = ch.callout
      ? `<div class="ch-callout ${ch.callout.variant === "vermilion" ? "is-vermilion" : ""}">
           <span class="ch-callout-label">${cleanArabicLabel(ch.callout.label)}</span>
           <p>${ch.callout.text}</p>
         </div>`
      : "";

    const checklistHtml =
      ch.checklist && ch.checklist.length
        ? `<div class="ch-checklist">
             <span class="ch-checklist-title">كيف تطبّق هذا الفصل عملياً</span>
             <ul>${ch.checklist.map((item) => `<li>${item}</li>`).join("")}</ul>
           </div>`
        : "";

    readerArticleInner.innerHTML = `
      <div class="ch-kicker">الفصل ${readerChapterIdx + 1} · ${book.categoryAr}</div>
      <h1 class="ch-heading">${ch.title}</h1>
      <div class="ch-en-title" dir="ltr">${ch.en}</div>
      <p class="ch-lead">${ch.lead}</p>
      ${sectionsHtml}
      ${calloutHtml}
      ${checklistHtml}
    `;

    if (readerChapterIdx > 0) {
      prevChapterBtn.disabled = false;
      prevChapterLabel.textContent = book.chapters[readerChapterIdx - 1].title;
    } else {
      prevChapterBtn.disabled = true;
      prevChapterLabel.textContent = "بداية الكتاب";
    }

    if (readerChapterIdx < book.chapters.length - 1) {
      nextChapterBtn.disabled = false;
      nextChapterBtn.querySelector(".ch-nav-kicker").textContent = "الفصل التالي";
      nextChapterLabel.textContent = book.chapters[readerChapterIdx + 1].title;
    } else {
      const nextBook = BOOKS[(readerBookIdx + 1) % N];
      nextChapterBtn.disabled = false;
      nextChapterBtn.querySelector(".ch-nav-kicker").textContent = "الكتاب التالي في المكتبة";
      nextChapterLabel.textContent = nextBook.titleAr;
    }

    readerBody.scrollTop = 0;
    readerProgressBar.style.width = "0%";
  }

  function openReader(bookIdx, chIdx) {
    readerBookIdx = typeof bookIdx === "number" ? bookIdx : detailBookIdx;
    const book = BOOKS[readerBookIdx];

    let startCh = typeof chIdx === "number" ? chIdx : 0;
    if (typeof chIdx !== "number") {
      const readArr = store.read[book.id] || [];
      if (readArr.length > 0 && readArr.length < book.chapters.length) {
        for (let i = 0; i < book.chapters.length; i++) {
          if (!readArr.includes(i)) {
            startCh = i;
            break;
          }
        }
      }
    }

    readerOpen = true;
    readerOverlay.classList.add("is-open");
    readerOverlay.setAttribute("aria-hidden", "false");
    renderChapter(startCh);

    readerOverlay.animate(
      [
        { clipPath: "inset(100% 0px 0px 0px)" },
        { clipPath: "inset(0px 0px 0px 0px)" }
      ],
      {
        duration: reducedMotion ? 1 : 650,
        easing: "cubic-bezier(.76,0,.18,1)",
        fill: "both"
      }
    );
  }

  function closeReader(closeAllToShelf) {
    if (!readerOpen) return;
    if (closeAllToShelf && detailOpen) {
      closeDetail(true);
    }
    const anim = readerOverlay.animate(
      [
        { clipPath: "inset(0px 0px 0px 0px)" },
        { clipPath: "inset(100% 0px 0px 0px)" }
      ],
      {
        duration: reducedMotion ? 1 : 500,
        easing: "cubic-bezier(.76,0,.18,1)",
        fill: "both"
      }
    );

    anim.onfinish = () => {
      readerOverlay.classList.remove("is-open");
      readerOverlay.setAttribute("aria-hidden", "true");
      readerOverlay.style.clipPath = "";
      readerToc.classList.remove("is-mobile-open");
      readerOpen = false;
    };
  }

  // =========================================================================
  // Index / Saved / About Sheet Modal
  // =========================================================================
  function openModal(tab, filterOverride) {
    modalTab = tab || "index";
    if (filterOverride) indexFilter = filterOverride;

    sheetModalTabs.forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === modalTab);
    });

    renderModalContent();

    if (!modalOpen) {
      modalOpen = true;
      sheetModal.classList.add("is-open");
      sheetModal.setAttribute("aria-hidden", "false");
      sheetModal.animate(
        [
          { clipPath: "inset(0px 0px 100% 0px)" },
          { clipPath: "inset(0px 0px 0px 0px)" }
        ],
        {
          duration: reducedMotion ? 1 : 620,
          easing: "cubic-bezier(.76,0,.18,1)",
          fill: "both"
        }
      );
    }
  }

  function closeModal() {
    if (!modalOpen) return;
    const anim = sheetModal.animate(
      [
        { clipPath: "inset(0px 0px 0px 0px)" },
        { clipPath: "inset(0px 0px 100% 0px)" }
      ],
      {
        duration: reducedMotion ? 1 : 480,
        easing: "cubic-bezier(.76,0,.18,1)",
        fill: "both"
      }
    );
    anim.onfinish = () => {
      sheetModal.classList.remove("is-open");
      sheetModal.setAttribute("aria-hidden", "true");
      sheetModal.style.clipPath = "";
      modalOpen = false;
    };
  }

  function jumpToBook(bookIdx, openImmediately) {
    const currIdx = mod(Math.round(T), N);
    let diff = bookIdx - currIdx;
    if (diff > N / 2) diff -= N;
    if (diff < -N / 2) diff += N;
    T = Math.round(T) + diff;
    if (openImmediately) {
      s = T;
      activeIdx = bookIdx;
      updateCaption(activeIdx, diff >= 0 ? 1 : -1, true);
      closeModal();
      setTimeout(() => openDetail(bookIdx), 80);
    } else {
      closeModal();
    }
  }

  function renderModalContent() {
    if (modalTab === "index") {
      const filtered = BOOKS.map((b, idx) => ({ b, idx })).filter(({ b }) => {
        if (indexFilter === "all") return true;
        return b.domain === indexFilter;
      });

      sheetModalContent.innerHTML = `
        <div class="index-wrap">
          <div class="index-header">
            <h2>فهرس المكتبة</h2>
            <div class="filter-pills">
              <button class="filter-pill ${indexFilter === "all" ? "is-active" : ""}" data-f="all" type="button">الكل (${N})</button>
              <button class="filter-pill ${indexFilter === "marketing" ? "is-active" : ""}" data-f="marketing" type="button">التسويق (${BOOKS.filter(b => b.domain === "marketing").length})</button>
              <button class="filter-pill ${indexFilter === "sales" ? "is-active" : ""}" data-f="sales" type="button">المبيعات (${BOOKS.filter(b => b.domain === "sales").length})</button>
            </div>
          </div>
          <div class="index-grid">
            ${filtered
              .map(({ b, idx }) => {
                const t = ART[b.id].theme;
                const done = (store.read[b.id] || []).length;
                return `
                  <button class="index-card" data-jump="${idx}" type="button">
                    <div class="index-card-top" style="--sp-c1:${t.c1};--sp-c2:${t.c2};--sp-fg:${t.fg};">
                      <img src="${ART[b.id].coverUri}" alt="${b.titleAr}" loading="lazy">
                      <div class="index-card-head">
                        <div class="index-card-title">${b.titleAr}</div>
                        <div class="index-card-en">${b.titleEn}</div>
                      </div>
                    </div>
                    <div class="index-card-foot">
                      <span><b>${b.authorAr}</b></span>
                      <span>${done > 0 ? `${done}/${b.chapters.length} ✓` : b.year}</span>
                    </div>
                  </button>
                `;
              })
              .join("")}
          </div>
        </div>
      `;

      sheetModalContent.querySelectorAll(".filter-pill").forEach((pill) => {
        pill.addEventListener("click", () => {
          indexFilter = pill.dataset.f;
          renderModalContent();
        });
      });
      sheetModalContent.querySelectorAll(".index-card").forEach((card) => {
        card.addEventListener("click", () => {
          jumpToBook(Number(card.dataset.jump), false);
        });
      });
    } else if (modalTab === "saved") {
      if (store.saved.length === 0) {
        sheetModalContent.innerHTML = `
          <div class="empty-state">
            لا توجد فصول محفوظة حتى الآن.<br>
            افتح أي كتاب واضغط على زر «حفظ» أثناء القراءة لتجد فصولك المهمة هنا في أي وقت.
          </div>
        `;
        return;
      }

      sheetModalContent.innerHTML = `
        <div class="saved-list">
          <h2 style="font-family:var(--display);font-weight:900;font-size:34px;color:var(--cobalt);margin-bottom:8px;">الفصول المحفوظة (${store.saved.length})</h2>
          ${store.saved
            .map((entry, sIdx) => {
              const bIdx = BOOKS.findIndex((x) => x.id === entry.bookId);
              if (bIdx < 0) return "";
              const book = BOOKS[bIdx];
              const ch = book.chapters[entry.chapterIdx];
              return `
                <div class="saved-row">
                  <div class="saved-row-main">
                    <div style="font-size:12px;font-weight:700;color:var(--muted);">${book.titleAr} · الفصل ${entry.chapterIdx + 1}</div>
                    <h3>${ch.title}</h3>
                    <p>${book.authorAr}</p>
                  </div>
                  <div style="display:flex;gap:8px;flex-shrink:0;">
                    <button class="box saved-open-btn" data-b="${bIdx}" data-c="${entry.chapterIdx}" type="button">اقرأ</button>
                    <button class="box saved-del-btn" data-s="${sIdx}" type="button">حذف</button>
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
      `;

      sheetModalContent.querySelectorAll(".saved-open-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const bIdx = Number(btn.dataset.b);
          const cIdx = Number(btn.dataset.c);
          closeModal();
          setTimeout(() => openReader(bIdx, cIdx), 120);
        });
      });

      sheetModalContent.querySelectorAll(".saved-del-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          store.saved.splice(Number(btn.dataset.s), 1);
          saveStore();
          renderModalContent();
        });
      });
    } else {
      const totalChapters = BOOKS.reduce((acc, b) => acc + b.chapters.length, 0);
      const completedCount = Object.values(store.read).reduce((acc, arr) => acc + arr.length, 0);
      sheetModalContent.innerHTML = `
        <div class="about-wrap">
          <h2>عن مكتبة التسويق والمبيعات</h2>
          <p>
            مكتبة رقمية عربية تجمع أهم اثني عشر كتاباً عالمياً شكّلت علم التسويق الحديث وفن المبيعات الاستشارية والتفاوض — من يوجين شوارتز وديفيد أوغلفي وروبرت تشالديني إلى كريس فوس وأليكس هورموزي.
          </p>
          <p>
            كل كتاب يحتوي على دليل عربي شامل ومنظّم من ستة فصول عملية مع الأمثلة الميدانية وقوائم التطبيق الفوري، مع حفظ تلقائي لتقدمك وفصولك المحفوظة على جهازك.
          </p>
          <div class="about-stats">
            <div>
              <div class="stat-num">${N}</div>
              <div class="lbl">كتاباً مرجعياً</div>
            </div>
            <div>
              <div class="stat-num">${totalChapters}</div>
              <div class="lbl">فصلاً كاملاً</div>
            </div>
            <div>
              <div class="stat-num">${completedCount}</div>
              <div class="lbl">فصلاً قرأته</div>
            </div>
          </div>
          <p style="font-size:15px;color:var(--muted);">
            اسحب الرف أو اضغط على أي كتاب جانبي ليظهر أمامك، ثم اضغط دابل كليك على الغلاف الأمامي (أو اضغط Enter) لفتح الكتاب من الداخل.
          </p>
        </div>
      `;
    }
  }

  // =========================================================================
  // Single requestAnimationFrame Loop
  // =========================================================================
  let lastTs = performance.now();

  function tick(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;

    if (reducedMotion) {
      s = T;
    } else {
      const kSpring = isDragging ? 18 : 5.2;
      s += (T - s) * (1 - Math.exp(-kSpring * dt));
    }

    const centerBase = START_INDEX + N;
    if (s - centerBase > N * 4) {
      s -= N * 4;
      T -= N * 4;
    } else if (s - centerBase < -N * 4) {
      s += N * 4;
      T += N * 4;
    }

    const nextActive = mod(Math.round(s), N);
    if (nextActive !== activeIdx) {
      const dir = T - s >= 0 ? 1 : -1;
      activeIdx = nextActive;
      updateCaption(activeIdx, dir, false);
    }

    const overCover = isPointerOverCover();
    const targetTiltY = overCover
      ? ((mx - W * 0.5) / (0.55 * d)) * 8
      : ((mx - W * 0.5) / Math.max(1, W)) * 4;
    const targetTiltX = overCover
      ? -((my - cyPx) / (H * 0.5)) * 5
      : 0;
    const tiltFactor = reducedMotion ? 1 : 1 - Math.exp(-7 * dt);
    tiltY += (targetTiltY - tiltY) * tiltFactor;
    tiltX += (targetTiltX - tiltX) * tiltFactor;

    const liftFactor = reducedMotion ? 1 : 1 - Math.exp(-12 * dt);
    const maxVisibleU = U * 1.95;

    for (let i = 0; i < TOTAL; i++) {
      const item = items[i];
      const r = rel(item.v, s);
      item.r = r;

      const u = F(r);
      if (Math.abs(u) > maxVisibleU) {
        if (item.el.style.display !== "none") {
          item.el.style.display = "none";
        }
        continue;
      }
      if (item.el.style.display === "none") {
        item.el.style.display = "";
      }

      const o = smoothstep(Math.max(0, 1 - Math.abs(r)));

      const targetLift =
        item.hovered && Math.abs(r) > 0.5 && !detailOpen && !readerOpen && !modalOpen ? 1 : 0;
      item.lift += (targetLift - item.lift) * liftFactor;

      const sc = scl(u);
      const k = 1 / sc;
      const z = P * (1 - k) + o * H * 0.1;
      const x = xsc(u) * k;
      const y = (H * 0.5 * (1 - sc) * 0.42 + o * H * 0.012 - item.lift * H * 0.05) * k;

      const rotY =
        Math.sign(u) * Math.min(1, Math.abs(u) / U) * 26 * (1 - o) -
        90 * o +
        tiltY * o;
      const rotX = tiltX * o;

      item.el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, ${z.toFixed(2)}px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
      item.el.style.zIndex = String(Math.round(3000 + z));

      const spShade = Math.min(0.6, o * 0.55 + (1 - sc) * 0.32);
      const cvShade = (1 - o) * 0.82;
      item.sp.style.setProperty("--shade", spShade.toFixed(3));
      item.cv.style.setProperty("--shade", cvShade.toFixed(3));
    }

    // Timeline dot interpolation
    const fl = Math.floor(s);
    const frac = s - fl;
    const i0 = mod(fl, N);
    const i1 = mod(fl + 1, N);
    const y0 = BOOKS[i0].year;
    const y1 = BOOKS[i1].year;
    let targetYear;
    if (y1 < y0) {
      targetYear = frac < 0.5 ? y0 : y1;
    } else {
      targetYear = y0 + (y1 - y0) * frac;
    }

    if (reducedMotion || Math.abs(targetYear - tlYear) > 6) {
      tlYear = targetYear;
    } else {
      tlYear += (targetYear - tlYear) * (1 - Math.exp(-14 * dt));
    }
    const tlPct = Math.max(0, Math.min(1, (tlYear - YEAR_MIN) / YEAR_SPAN)) * 100;
    tlDot.style.left = tlPct.toFixed(3) + "%";

    // Custom cursor smooth follow
    if (finePointer && pointerMoved) {
      const cf = reducedMotion ? 1 : 1 - Math.exp(-16 * dt);
      cx += (mx - cx) * cf;
      cy += (my - cy) * cf;
      cursor.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0) translate(-50%, -50%)`;
    }

    // Ink-bleed circles animation on Detail Sheet
    if (inkAnimActive) {
      const elapsed = now - inkStartMs;
      let allDone = true;
      for (let i = 0; i < INK_CIRCLES_SPEC.length; i++) {
        const spec = INK_CIRCLES_SPEC[i];
        const t = (elapsed - (520 + spec.delay)) / 1250;
        if (t <= 0) {
          inkCircleEls[i].setAttribute("r", "0");
          allDone = false;
        } else if (t >= 1) {
          inkCircleEls[i].setAttribute("r", "820");
        } else {
          const eased = 1 - Math.pow(1 - t, 3);
          inkCircleEls[i].setAttribute("r", (eased * 820).toFixed(1));
          allDone = false;
        }
      }
      if (allDone) {
        inkAnimActive = false;
      }
    }

    requestAnimationFrame(tick);
  }

  // =========================================================================
  // User Inputs: Single-Click Spine to Center, Double-Click Active Cover to Open!
  // =========================================================================
  function isPointInActiveCover(clientX, clientY) {
    if (Math.abs(T - s) >= 0.35) return false;
    const active = getActiveItem();
    const rect = active.cv.getBoundingClientRect();
    return (
      clientX >= rect.left &&
      clientX <= rect.right &&
      clientY >= rect.top &&
      clientY <= rect.bottom
    );
  }

  let dragPointerId = null;

  shelf.addEventListener("pointerdown", (e) => {
    if (detailOpen || readerOpen || modalOpen) return;
    if (e.button !== 0 && e.pointerType === "mouse") return;
    isDragging = true;
    dragMoved = false;
    dragStartX = e.clientX;
    dragT0 = T;
    dragPointerId = e.pointerId;
    const hitBook = e.target && e.target.closest ? e.target.closest(".book") : null;
    pressedBookV = hitBook ? Number(hitBook.dataset.v) : -1;
  });

  shelf.addEventListener("pointermove", (e) => {
    mx = e.clientX;
    my = e.clientY;
    pointerMoved = true;
    if (!isDragging) return;
    const dx = e.clientX - dragStartX;
    if (Math.abs(dx) > 5) {
      if (!dragMoved && dragPointerId !== null) {
        try { shelf.setPointerCapture(dragPointerId); } catch (_) {}
      }
      dragMoved = true;
      T = dragT0 - dx / (ws + gap);
    }
  });

  function endDrag(e) {
    if (!isDragging) return;
    isDragging = false;
    if (dragPointerId !== null) {
      try { shelf.releasePointerCapture(dragPointerId); } catch (_) {}
      dragPointerId = null;
    }

    if (dragMoved) {
      T = Math.round(T);
      lastCoverTapTime = 0;
      lastCoverTapIdx = -1;
    } else if (isPointInActiveCover(e.clientX, e.clientY)) {
      // Inside the centered front cover: single click stays focused, double-click/tap opens!
      const now = performance.now();
      if (lastCoverTapIdx === activeIdx && now - lastCoverTapTime < 480) {
        lastCoverTapTime = 0;
        lastCoverTapIdx = -1;
        openDetail(activeIdx);
      } else {
        lastCoverTapTime = now;
        lastCoverTapIdx = activeIdx;
      }
    } else {
      // Clicked a side spine -> smoothly glide it to the center!
      const upBook = document.elementFromPoint(e.clientX, e.clientY)?.closest(".book");
      const v = upBook ? Number(upBook.dataset.v) : pressedBookV;
      lastCoverTapTime = 0;
      lastCoverTapIdx = -1;
      if (v >= 0 && items[v]) {
        const item = items[v];
        if (Math.abs(item.r) >= 0.45) {
          T = Math.round(T + item.r);
        }
      }
    }
    pressedBookV = -1;
  }

  shelf.addEventListener("pointerup", endDrag);
  shelf.addEventListener("pointercancel", endDrag);

  // Native dblclick on shelf -> opens active book whenever double-clicking its cover
  shelf.addEventListener("dblclick", (e) => {
    if (detailOpen || readerOpen || modalOpen) return;
    if (isPointInActiveCover(e.clientX, e.clientY)) {
      lastCoverTapTime = 0;
      lastCoverTapIdx = -1;
      openDetail(activeIdx);
    }
  });

  window.addEventListener(
    "pointermove",
    (e) => {
      mx = e.clientX;
      my = e.clientY;
      pointerMoved = true;
      updateCursorClass(e.target);
    },
    { passive: true }
  );

  // Wheel scrubbing
  window.addEventListener(
    "wheel",
    (e) => {
      if (detailOpen || readerOpen || modalOpen) return;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(delta) < 1) return;
      e.preventDefault();
      T += (delta / (ws + gap)) * 0.5;
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(() => {
        T = Math.round(T);
      }, 160);
    },
    { passive: false }
  );

  arrowPrev.addEventListener("click", () => {
    if (detailOpen || readerOpen || modalOpen) return;
    T = Math.round(T) - 1;
  });
  arrowNext.addEventListener("click", () => {
    if (detailOpen || readerOpen || modalOpen) return;
    T = Math.round(T) + 1;
  });

  heroOpenBtn.addEventListener("click", () => {
    if (detailOpen || readerOpen || modalOpen) return;
    openDetail(activeIdx);
  });

  timeline.addEventListener("click", (e) => {
    if (detailOpen || readerOpen || modalOpen) return;
    const rect = timeline.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const clickedYear = YEAR_MIN + ratio * YEAR_SPAN;

    let nearestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < N; i++) {
      const dist = Math.abs(BOOKS[i].year - clickedYear);
      if (dist < bestDist) {
        bestDist = dist;
        nearestIdx = i;
      }
    }

    const currIdx = mod(Math.round(T), N);
    let diff = nearestIdx - currIdx;
    if (diff > N / 2) diff -= N;
    if (diff < -N / 2) diff += N;
    T = Math.round(T) + diff;
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (modalOpen) {
        closeModal();
      } else if (readerOpen) {
        closeReader(false);
      } else if (detailOpen) {
        closeDetail(false);
      }
      return;
    }

    if (modalOpen) return;

    if (readerOpen) {
      if (e.key === "ArrowLeft") {
        if (readerChapterIdx < BOOKS[readerBookIdx].chapters.length - 1) {
          renderChapter(readerChapterIdx + 1);
        }
      } else if (e.key === "ArrowRight") {
        if (readerChapterIdx > 0) {
          renderChapter(readerChapterIdx - 1);
        }
      }
      return;
    }

    if (detailOpen) {
      if (e.key === "Enter") {
        openReader(detailBookIdx);
      }
      return;
    }

    if (e.key === "ArrowLeft") {
      T = Math.round(T) - 1;
    } else if (e.key === "ArrowRight") {
      T = Math.round(T) + 1;
    } else if (e.key === "Enter") {
      openDetail(activeIdx);
    }
  });

  // Detail & Reader & Modal Buttons
  detailClose.addEventListener("click", () => closeDetail(false));
  openReaderBtn.addEventListener("click", () => openReader(detailBookIdx));

  readerBackBtn.addEventListener("click", () => closeReader(false));
  readerCloseBtn.addEventListener("click", () => closeReader(true));
  readerTocToggle.addEventListener("click", () => {
    readerToc.classList.toggle("is-mobile-open");
  });

  fontDownBtn.addEventListener("click", () => {
    store.fontSize = Math.max(14, store.fontSize - 1.5);
    applyReaderFontSize();
    saveStore();
  });

  fontUpBtn.addEventListener("click", () => {
    store.fontSize = Math.min(24, store.fontSize + 1.5);
    applyReaderFontSize();
    saveStore();
  });

  bookmarkChapterBtn.addEventListener("click", toggleSaveCurrentChapter);

  prevChapterBtn.addEventListener("click", () => {
    if (readerChapterIdx > 0) {
      renderChapter(readerChapterIdx - 1);
    }
  });

  nextChapterBtn.addEventListener("click", () => {
    const book = BOOKS[readerBookIdx];
    if (readerChapterIdx < book.chapters.length - 1) {
      renderChapter(readerChapterIdx + 1);
    } else {
      const nextBookIdx = (readerBookIdx + 1) % N;
      readerBookIdx = nextBookIdx;
      detailBookIdx = nextBookIdx;
      T = Math.round(T) + 1;
      s = T;
      activeIdx = nextBookIdx;
      updateCaption(activeIdx, 1, true);
      const nb = BOOKS[nextBookIdx];
      dSub.textContent = `${nb.titleEn} · ${nb.authorEn}`;
      dTitle.textContent = nb.titleAr;
      dMeta.innerHTML = `<bdi dir="ltr">${nb.year}</bdi> &nbsp;—&nbsp; <bdi>${nb.categoryAr}</bdi> &nbsp;·&nbsp; <bdi>${nb.chapters.length} فصول كاملة (~${nb.readMin} دقيقة قراءة)</bdi>`;
      dSynopsis.textContent = nb.synopsis;
      dCredit.textContent = `تأليف ${nb.authorAr} (${nb.authorEn}) — دليل شامل ومنظم للتطبيق العملي`;
      detailPosterImg.setAttribute("href", ART[nb.id].coverUri);
      renderChapter(0);
    }
  });

  readerBody.addEventListener(
    "scroll",
    () => {
      const maxScroll = readerBody.scrollHeight - readerBody.clientHeight;
      const pct = maxScroll > 0 ? Math.min(100, (readerBody.scrollTop / maxScroll) * 100) : 100;
      readerProgressBar.style.width = pct.toFixed(1) + "%";
    },
    { passive: true }
  );

  // Top bar triggers
  document.getElementById("brandHome").addEventListener("click", (e) => {
    e.preventDefault();
    if (modalOpen) closeModal();
    if (readerOpen) closeReader(true);
    else if (detailOpen) closeDetail(false);
    else jumpToBook(START_INDEX, false);
  });

  document.querySelectorAll("[data-filter-open]").forEach((btn) => {
    btn.addEventListener("click", () => openModal("index", btn.dataset.filterOpen));
  });

  document.getElementById("openIndexBtn").addEventListener("click", () => openModal("index", "all"));
  document.getElementById("openSavedBtn").addEventListener("click", () => openModal("saved"));
  document.getElementById("burgerBtn").addEventListener("click", () => openModal("index", "all"));
  sheetModalClose.addEventListener("click", closeModal);

  sheetModalTabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      openModal(btn.dataset.tab);
    });
  });

  // =========================================================================
  // Boot
  // =========================================================================
  applyReaderFontSize();
  updateSavedBadge();
  buildTimeline();
  measure();
  updateCaption(activeIdx, 1, true);

  window.addEventListener("resize", measure);
  requestAnimationFrame(tick);
})();
