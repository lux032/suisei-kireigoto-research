/* ============================================================================
   星街すいせい《綺麗事》— 十二展厅数字展览交互主控脚本 (v2.0 Room Gallery Shell)
   100% aligned with web/index.html & web/styles.css (#17 authoritative contract)
   - Pure Room-by-Room Hash Router (100% file:// & deep-anchor compatible)
   - Zero-destructive-innerHTML local patching (preserves scrollTop/scrollLeft & focus)
   - Unified High-Res Exhibition Lightbox (1x/2x zoom, pan, 2-up compare, MV jump)
   - Instant ⌘K Cross-Hall Search & Deep-Item Dispatch
   - Strict Keyboard Layering (Modal > Global [ ] / Alt+Arrows > Widget Arrows)
   ============================================================================ */
(function () {
  "use strict";

  const DATA = window.__EXHIBITION_DATA__ || window.KIREIGOTO_DATA;
  if (!DATA) {
    console.error("EXHIBITION_DATA is missing. Ensure data.js loads before app.js.");
    return;
  }

  /* ---------- Utilities ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const byId = (id) => document.getElementById(id);

  function esc(val) {
    if (val === null || val === undefined) return "";
    return String(val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function fmtNum(n) {
    if (n === null || n === undefined || Number.isNaN(Number(n))) return "未导出";
    return Number(n).toLocaleString("en-US");
  }

  function gradeClass(g) {
    if (!g) return "grade-C";
    const s = String(g).toUpperCase();
    if (s.startsWith("S") || s === "F1" || s === "I1") return "grade-S";
    if (s.startsWith("A") || s === "F2" || s === "I2") return "grade-A";
    if (s.startsWith("B") || s === "F3" || s === "I3") return "grade-B";
    if (s.startsWith("D")) return "grade-D";
    return "grade-C";
  }

  function gradeBadge(label, g) {
    if (!g) return "";
    return `<span class="grade-tag ${gradeClass(g)}">${esc(label ? label + " " + g : g)}</span>`;
  }

  function fitMeta(fit) {
    const f = String(fit || "").toLowerCase();
    if (f.includes("strong")) return { cls: "fit-strong", zh: "强契合" };
    if (f.includes("moderate")) return { cls: "fit-moderate", zh: "中等" };
    if (f.includes("strain")) return { cls: "fit-strained", zh: "张力" };
    return { cls: "fit-conflict", zh: "冲突" };
  }

  function isEditableTarget(el) {
    if (!el) return false;
    const tag = el.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
  }

  function safeGet(store, key, fallback) {
    try {
      const v = store.getItem(key);
      return v !== null ? v : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function safeSet(store, key, val) {
    try {
      store.setItem(key, val);
    } catch (_) {
      /* ignore */
    }
  }

  const ZOOM_ICON_SVG = `<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14M7 5V9M5 7H9"/></svg>`;

  /* ---------- Exhibition Topology & Metadata ---------- */
  const HALLS = [
    {
      id: "hall-01",
      code: "01",
      act: "序厅",
      title: "关于那句漂亮话",
      short: "01 · 漂亮话与全展总览",
      navShort: "序厅",
      theme: "light",
      time: "2 分钟",
      still: "assets/mv/ms_MS-02_full.webp",
      hook: "大江户线破晓手稿序厅与全馆四幕视觉导览地图",
    },
    {
      id: "hall-02",
      code: "02",
      act: "第一幕",
      title: "一首歌是如何诞生的",
      short: "02 · 一首歌的诞生",
      navShort: "02 诞生",
      theme: "light",
      time: "4 分钟",
      still: "assets/mv/ms_MS-06_full.webp",
      hook: "截稿夜哼出的单句副歌，与四层全链作者权边界",
    },
    {
      id: "hall-03",
      code: "03",
      act: "第一幕",
      title: "当我终于可以去游乐园的时候",
      short: "03 · 游乐园时间错位",
      navShort: "03 游乐园",
      theme: "light",
      time: "4 分钟",
      still: "assets/mv/scene_S12.webp",
      hook: "匿名网络抹平年龄 × 东京上京闸门制造的双层时间错位",
    },
    {
      id: "hall-04",
      code: "04",
      act: "第一幕",
      title: "日语文字显微镜",
      short: "04 · 日语文字显微镜",
      navShort: "04 文字",
      theme: "light",
      time: "5 分钟",
      still: "assets/mv/scene_S03.webp",
      hook: "520 摩拉、9:1 主格「が」与「吐く→紡ぐ→歌う」口腔三元",
    },
    {
      id: "hall-05",
      code: "05",
      act: "第一幕",
      title: "那张嘴究竟属于谁",
      short: "05 · 那张嘴究竟属于谁",
      navShort: "05 那张嘴",
      theme: "light",
      time: "5 分钟",
      still: "assets/mv/ms_MS-09_full.webp",
      hook: "七种互竞叙述对象模型 × 终段副歌 11 摩拉代词翻转",
    },
    {
      id: "hall-mv",
      code: "MV",
      act: "第二幕",
      title: "电影化的破晓：CloverWorks 逐帧考古馆",
      short: "MV · CloverWorks 逐帧考古",
      navShort: "MV 考古",
      theme: "dark",
      time: "8 分钟",
      still: "assets/mv/crt_intro_wall.webp",
      hook: "五大 1080p 考古工作台：显微镜、56 格 CRT 墙、星瞳与 296s 分镜",
    },
    {
      id: "hall-06",
      code: "06",
      act: "第二幕",
      title: "不完美的声音",
      short: "06 · 不完美的声音",
      navShort: "06 声音",
      theme: "dark",
      time: "5 分钟",
      still: "assets/mv/ms_MS-05_full.webp",
      hook: "隐藏 2/4 半小节、未归主 D 尾奏、9 组独立重唱与 170ms 清音断句",
    },
    {
      id: "hall-07",
      code: "07",
      act: "第三幕",
      title: "十分之三的作品",
      short: "07 · 十分之三的作品",
      navShort: "07 十分之三",
      theme: "warm",
      time: "3 分钟",
      still: "assets/mv/scene_S11.webp",
      hook: "30% 与 39% 两把刻度尺、完美主义悖论与反神化警报",
    },
    {
      id: "hall-08",
      code: "08",
      act: "第三幕",
      title: "她为什么如此讨厌放弃",
      short: "08 · 她为何讨厌放弃",
      navShort: "08 放弃",
      theme: "light",
      time: "5 分钟",
      still: "assets/mv/scene_S08.webp",
      hook: "2018–2026 四十条逐字核验一手发言与八组真实内在矛盾",
    },
    {
      id: "hall-09",
      code: "09",
      act: "第三幕",
      title: "放弃的人有错吗",
      short: "09 · 放弃的人有错吗",
      navShort: "09 对读",
      theme: "warm",
      time: "5 分钟",
      still: "assets/mv/scene_S09.webp",
      hook: "不设投票、不判胜负：坚持与放弃在同一张书桌正面交锋",
    },
    {
      id: "hall-10",
      code: "10",
      act: "第三幕",
      title: "从星辰到漂亮话，再到白昼",
      short: "10 · 八年作品谱系",
      navShort: "10 谱系",
      theme: "light",
      time: "4 分钟",
      still: "assets/mv/ms_MS-15_pair_full.webp",
      hook: "29 首核心作品坐标谱系 × TAKU 共振脊柱 × 五大反例",
    },
    {
      id: "hall-11",
      code: "11",
      act: "第三幕",
      title: "听众们的人生",
      short: "11 · 听众们的人生",
      navShort: "11 听众",
      theme: "light",
      time: "5 分钟",
      still: "assets/mv/scene_S16.webp",
      hook: "越过 0.8668 点赞基尼系数，潜入 10 赞以下深水区的 36 段人生",
    },
    {
      id: "finale-reading",
      code: "终章",
      act: "闭幕殿堂",
      title: "当我终于可以去游乐园的时候",
      short: "终章 · 万字闭幕长文",
      navShort: "终章长文",
      theme: "warm",
      time: "22 分钟",
      still: "assets/mv/ms_MS-14_pair_full.webp",
      hook: "一万余字终章文学长文：给所有抵达游乐园却已换季的人",
    },
    {
      id: "hall-12",
      code: "附录 12",
      act: "学术附录",
      title: "研究档案馆",
      short: "附录 12 · 研究档案馆",
      navShort: "研究档案",
      theme: "light",
      time: "随时查验",
      still: "assets/mv/ms_MS-06_full.webp",
      hook: "38 项基石事实、三轮勘误、94 条双引擎 X 档案与真实算力总账",
      isAppendix: true,
    },
  ];

  const HALL_MAP = Object.fromEntries(HALLS.map((h) => [h.id, h]));
  const HALL_SEQUENCE = HALLS.filter((h) => !h.isAppendix).map((h) => h.id);
  const MV_TAB_ORDER = ["mv-microscope", "mv-crt-wall", "mv-eyes-personas", "mv-storyboard", "mv-staff-geo"];
  const MV_TAB_META = {
    "mv-microscope": { num: "01", label: "1080p 显微镜 (16)" },
    "mv-crt-wall": { num: "02", label: "CRT 记忆墙 (35画)" },
    "mv-eyes-personas": { num: "03", label: "人格·星瞳·24fps 蜕变" },
    "mv-storyboard": { num: "04", label: "296s 分镜长廊 (19场)" },
    "mv-staff-geo": { num: "05", label: "职员·原画·光が丘圣地" },
  };
  const MV_ALIAS_TO_PANEL = {
    microscope: "mv-microscope",
    "mv-microscope": "mv-microscope",
    crt: "mv-crt-wall",
    "mv-crt-wall": "mv-crt-wall",
    personas: "mv-eyes-personas",
    eyes: "mv-eyes-personas",
    meta: "mv-eyes-personas",
    "mv-eyes-personas": "mv-eyes-personas",
    storyboard: "mv-storyboard",
    "mv-storyboard": "mv-storyboard",
    staff: "mv-staff-geo",
    geo: "mv-staff-geo",
    "mv-staff-geo": "mv-staff-geo",
  };

  /* ---------- Runtime State ---------- */
  const appState = {
    activeHall: "hall-01",
    lastMainHall: "hall-01",
    activeMvTab: "mv-microscope",
    visited: new Set(),
    openModal: null,
    modalReturnFocus: null,
    activePreset: null,
    finaleFont: safeGet(localStorage, "kg_finale_font", "normal"),
    finalePaper: safeGet(localStorage, "kg_finale_paper", "dawn"),
    finaleFocus: false,
  };

  try {
    const saved = JSON.parse(safeGet(sessionStorage, "kg_visited_halls", "[]"));
    if (Array.isArray(saved)) saved.forEach((id) => { if (HALL_MAP[id]) appState.visited.add(id); });
  } catch (_) {
    /* ignore */
  }

  const controllers = {
    mv: null,
    hall04: null,
    hall05: null,
    hall08: null,
    hall09: null,
    hall10: null,
    hall11: null,
    hall12: null,
    finale: null,
  };

  /* ---------- Accessible Roving Arrow Key Helper ---------- */
  function attachTablistKeys(container, btnSelector, onActivate, orientation = "horizontal") {
    if (!container) return;
    container.addEventListener("keydown", (e) => {
      const btn = e.target.closest(btnSelector);
      if (!btn || !container.contains(btn)) return;
      const btns = $$(btnSelector, container).filter((b) => !b.disabled && !b.hidden && b.offsetParent !== null);
      const idx = btns.indexOf(btn);
      if (idx < 0) return;

      const prevKeys = orientation === "vertical" ? ["ArrowUp"] : orientation === "both" ? ["ArrowLeft", "ArrowUp"] : ["ArrowLeft"];
      const nextKeys = orientation === "vertical" ? ["ArrowDown"] : orientation === "both" ? ["ArrowRight", "ArrowDown"] : ["ArrowRight"];
      let nextIdx = -1;
      if (prevKeys.includes(e.key)) nextIdx = (idx - 1 + btns.length) % btns.length;
      else if (nextKeys.includes(e.key)) nextIdx = (idx + 1) % btns.length;
      else if (e.key === "Home") nextIdx = 0;
      else if (e.key === "End") nextIdx = btns.length - 1;
      else return;

      e.preventDefault();
      const target = btns[nextIdx];
      target.focus({ preventScroll: false });
      onActivate(target, nextIdx);
    });
  }

  /* ---------- Fixed-Position Floating Tooltip Helper ---------- */
  function positionFixedTooltip(tipEl, targetEl, text) {
    if (!tipEl || !targetEl) return;
    tipEl.textContent = text;
    tipEl.hidden = false;
    const r = targetEl.getBoundingClientRect();
    const tw = tipEl.offsetWidth || 200;
    const th = tipEl.offsetHeight || 32;
    const left = Math.max(8, Math.min(window.innerWidth - tw - 8, r.left + r.width / 2 - tw / 2));
    const top = r.top - th - 10 > 64 ? r.top - th - 10 : Math.min(window.innerHeight - th - 12, r.bottom + 10);
    tipEl.style.left = Math.round(left) + "px";
    tipEl.style.top = Math.round(top) + "px";
  }

  /* ---------- 1. Modal & Focus-Trap Manager ---------- */
  function getFocusable(root) {
    return $$(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      root
    ).filter((el) => el.offsetParent !== null);
  }

  function getModalEl(kind) {
    if (kind === "map") return byId("map-overlay");
    if (kind === "search") return byId("search-modal");
    if (kind === "lightbox") return byId("lightbox-modal");
    return null;
  }

  function closeAllModals(restoreFocus = true) {
    if (!appState.openModal) return;
    ["map", "search", "lightbox"].forEach((k) => {
      const el = getModalEl(k);
      if (el) el.hidden = true;
    });
    appState.openModal = null;
    document.body.classList.remove("is-modal-open");
    const mapTrigger = byId("map-trigger");
    if (mapTrigger) mapTrigger.setAttribute("aria-expanded", "false");

    if (restoreFocus && appState.modalReturnFocus && typeof appState.modalReturnFocus.focus === "function") {
      try {
        if (document.contains(appState.modalReturnFocus)) {
          appState.modalReturnFocus.focus({ preventScroll: true });
        }
      } catch (_) {
        /* ignore */
      }
    }
    appState.modalReturnFocus = null;
  }

  function openModal(kind, triggerEl) {
    const target = getModalEl(kind);
    if (!target) return;
    if (appState.openModal && appState.openModal !== kind) {
      closeAllModals(false);
    }
    if (!appState.modalReturnFocus) {
      appState.modalReturnFocus = triggerEl || document.activeElement;
    }
    target.hidden = false;
    appState.openModal = kind;
    document.body.classList.add("is-modal-open");
    if (kind === "map") {
      const mapTrigger = byId("map-trigger");
      if (mapTrigger) mapTrigger.setAttribute("aria-expanded", "true");
    }
  }

  function handleModalFocusTrap(e) {
    if (e.key !== "Tab" || !appState.openModal) return;
    const modal = getModalEl(appState.openModal);
    if (!modal) return;
    const focusables = getFocusable(modal);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first || !modal.contains(document.activeElement)) {
        e.preventDefault();
        last.focus();
      }
    } else if (document.activeElement === last || !modal.contains(document.activeElement)) {
      e.preventDefault();
      first.focus();
    }
  }

  /* ---------- 2. Unified High-Res Exhibition Lightbox ---------- */
  const lbState = {
    items: [],
    index: 0,
    zoomed: false,
    panX: 0,
    panY: 0,
    dragging: false,
    dragStartX: 0,
    dragStartY: 0,
    onSync: null,
  };

  function initLightbox() {
    const modal = byId("lightbox-modal");
    if (!modal) return;

    const imgEl = byId("lb-img");
    const pairEl = byId("lb-pair-img");
    const canvasEl = byId("lb-canvas");
    const counterEl = byId("lb-counter");
    const captionEl = byId("lb-caption");
    const modesEl = byId("lb-modes");
    const zoomBtn = byId("lb-zoom");
    const jumpBtn = byId("lb-mv-jump");
    const prevBtn = byId("lb-prev");
    const nextBtn = byId("lb-next");
    const closeBtn = byId("lb-close");

    function resetZoom() {
      lbState.zoomed = false;
      lbState.panX = 0;
      lbState.panY = 0;
      if (canvasEl) canvasEl.classList.remove("is-zoomed", "is-dragging");
      if (imgEl) imgEl.style.transform = "";
      if (zoomBtn) {
        zoomBtn.textContent = "2× 放大";
        zoomBtn.classList.remove("is-active");
        zoomBtn.setAttribute("aria-pressed", "false");
      }
    }

    function applyZoomTransform() {
      if (!imgEl) return;
      imgEl.style.transform = lbState.zoomed ? `translate(${lbState.panX}px, ${lbState.panY}px) scale(2)` : "";
    }

    function toggleZoom(forceVal) {
      const cur = lbState.items[lbState.index];
      const activeVar = cur && cur.variants ? cur.variants.find((v) => v.key === cur.activeVariant) : null;
      if (activeVar && activeVar.pairSrc) {
        resetZoom();
        return;
      }
      lbState.zoomed = typeof forceVal === "boolean" ? forceVal : !lbState.zoomed;
      lbState.panX = 0;
      lbState.panY = 0;
      if (canvasEl) canvasEl.classList.toggle("is-zoomed", lbState.zoomed);
      applyZoomTransform();
      if (zoomBtn) {
        zoomBtn.textContent = lbState.zoomed ? "1× 还原" : "2× 放大";
        zoomBtn.classList.toggle("is-active", lbState.zoomed);
        zoomBtn.setAttribute("aria-pressed", String(lbState.zoomed));
      }
    }

    function renderLightbox() {
      const cur = lbState.items[lbState.index];
      if (!cur) return;
      resetZoom();

      const activeVar = cur.variants && cur.variants.length
        ? cur.variants.find((v) => v.key === cur.activeVariant) || cur.variants[0]
        : null;
      const mainSrc = activeVar ? activeVar.src : cur.src;
      const pairSrc = activeVar ? activeVar.pairSrc : cur.pairSrc;

      if (imgEl) {
        imgEl.src = mainSrc || "";
        imgEl.alt = cur.title || "";
      }
      if (pairEl) {
        if (pairSrc) {
          pairEl.src = pairSrc;
          pairEl.alt = (cur.title || "") + " 对照帧";
          pairEl.hidden = false;
        } else {
          pairEl.hidden = true;
        }
      }
      if (canvasEl) canvasEl.classList.toggle("is-compare", Boolean(pairSrc));
      if (zoomBtn) zoomBtn.hidden = Boolean(pairSrc);

      if (counterEl) {
        counterEl.textContent = `${lbState.index + 1} / ${lbState.items.length}`;
      }
      if (captionEl) {
        captionEl.innerHTML = cur.meta
          ? `<strong>${esc(cur.title || "")}</strong><span style="margin-left:0.65rem;color:var(--dark-muted);">${esc(cur.meta)}</span>`
          : `<strong>${esc(cur.title || "")}</strong>`;
      }

      if (prevBtn) prevBtn.hidden = lbState.items.length <= 1;
      if (nextBtn) nextBtn.hidden = lbState.items.length <= 1;

      if (jumpBtn) {
        if (cur.mvJump && appState.activeHall !== "hall-mv") {
          jumpBtn.hidden = false;
          jumpBtn.dataset.mvJump = cur.mvJump;
        } else {
          jumpBtn.hidden = true;
          delete jumpBtn.dataset.mvJump;
        }
      }

      if (modesEl) {
        if (cur.variants && cur.variants.length > 1) {
          modesEl.hidden = false;
          modesEl.innerHTML = cur.variants
            .map(
              (v) => `<button type="button" class="lb-btn ${v.key === (activeVar && activeVar.key) ? "is-active" : ""}" data-lb-var="${esc(v.key)}">${esc(v.label)}</button>`
            )
            .join("");
          $$("[data-lb-var]", modesEl).forEach((b) => {
            b.addEventListener("click", () => {
              cur.activeVariant = b.dataset.lbVar;
              renderLightbox();
            });
          });
        } else {
          modesEl.hidden = true;
          modesEl.innerHTML = "";
        }
      }
    }

    function stepLightbox(delta) {
      if (lbState.items.length <= 1) return;
      lbState.index = (lbState.index + delta + lbState.items.length) % lbState.items.length;
      if (typeof lbState.onSync === "function") {
        lbState.onSync(lbState.index, lbState.items[lbState.index]);
      }
      renderLightbox();
    }

    window.__openLightbox = function ({ items, index = 0, onSync = null, triggerEl = null }) {
      if (!items || !items.length) return;
      lbState.items = items;
      lbState.index = Math.max(0, Math.min(items.length - 1, index));
      lbState.onSync = onSync;
      openModal("lightbox", triggerEl);
      renderLightbox();
      if (closeBtn) closeBtn.focus({ preventScroll: true });
    };
    window.__stepLightbox = stepLightbox;
    window.__toggleLightboxZoom = toggleZoom;

    if (closeBtn) closeBtn.addEventListener("click", () => closeAllModals(true));
    if (prevBtn) prevBtn.addEventListener("click", () => stepLightbox(-1));
    if (nextBtn) nextBtn.addEventListener("click", () => stepLightbox(1));
    if (zoomBtn) zoomBtn.addEventListener("click", () => toggleZoom());
    if (jumpBtn) {
      jumpBtn.addEventListener("click", () => {
        const spec = jumpBtn.dataset.mvJump;
        closeAllModals(false);
        if (spec) dispatchMvJump(spec);
      });
    }
    modal.addEventListener("click", (e) => {
      if (e.target.closest("[data-close-lb]") || e.target === modal) closeAllModals(true);
    });

    if (imgEl && canvasEl) {
      let moved = false;
      imgEl.addEventListener("pointerdown", (e) => {
        if (!lbState.zoomed) return;
        lbState.dragging = true;
        moved = false;
        canvasEl.classList.add("is-dragging");
        lbState.dragStartX = e.clientX - lbState.panX;
        lbState.dragStartY = e.clientY - lbState.panY;
        imgEl.setPointerCapture(e.pointerId);
      });
      imgEl.addEventListener("pointermove", (e) => {
        if (!lbState.dragging || !lbState.zoomed) return;
        const nx = e.clientX - lbState.dragStartX;
        const ny = e.clientY - lbState.dragStartY;
        if (Math.hypot(nx - lbState.panX, ny - lbState.panY) > 4) moved = true;
        lbState.panX = Math.max(-440, Math.min(440, nx));
        lbState.panY = Math.max(-300, Math.min(300, ny));
        applyZoomTransform();
      });
      imgEl.addEventListener("pointerup", () => {
        lbState.dragging = false;
        canvasEl.classList.remove("is-dragging");
      });
      imgEl.addEventListener("click", () => {
        if (moved) { moved = false; return; }
        toggleZoom();
      });
      canvasEl.addEventListener(
        "wheel",
        (e) => {
          if (appState.openModal !== "lightbox") return;
          e.preventDefault();
          if (e.deltaY < 0 && !lbState.zoomed) toggleZoom(true);
          else if (e.deltaY > 0 && lbState.zoomed) toggleZoom(false);
        },
        { passive: false }
      );
    }

    // Delegated click for all static [data-lightbox-src] plates across halls 01-11 & finale
    document.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-lightbox-src]");
      if (!trigger) return;
      const src = trigger.dataset.lightboxSrc;
      if (!src) return;
      e.preventDefault();
      const title = trigger.dataset.lightboxTitle || $("img", trigger)?.alt || "";
      const mvJump = trigger.dataset.mvJump || "";
      window.__openLightbox({
        items: [{ src, title, meta: "", mvJump }],
        index: 0,
        triggerEl: trigger,
      });
    });

    // Make static [data-lightbox-src] figures keyboard-focusable
    $$("[data-lightbox-src]").forEach((el) => {
      if (!el.hasAttribute("tabindex") && !el.matches("button, a")) {
        el.setAttribute("tabindex", "0");
        el.setAttribute("role", "button");
      }
    });
    document.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches("[data-lightbox-src]") && !e.target.matches("button, a")) {
        e.preventDefault();
        e.target.click();
      }
    });
  }

  /* ---------- 3. Router, Header Chrome, Vestibule Map, Portal & Mobile Bottom Bar ---------- */
  function updateScrollProgress() {
    const bar = byId("scroll-progress");
    const topBtn = byId("back-to-top");
    const doc = document.documentElement;
    const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
    const pct = maxScroll > 4 ? Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100)) : 100;
    if (bar) bar.style.width = pct.toFixed(1) + "%";
    if (topBtn) topBtn.hidden = window.scrollY <= 600;
    if (appState.activeHall === "finale-reading" && controllers.finale) {
      controllers.finale.onScroll();
    }
  }

  function applyThemeForHall(hallId) {
    const meta = HALL_MAP[hallId] || HALLS[0];
    let theme = meta.theme;
    if (hallId === "finale-reading") {
      if (appState.finalePaper === "night") theme = "dark";
      else if (appState.finalePaper === "warm") theme = "warm";
      else theme = "light";
    }
    const isDark = theme === "dark";
    document.body.dataset.activeHall = hallId;
    document.body.dataset.theme = theme;
    document.body.classList.toggle("is-dark-hall", isDark);

    [byId("site-header"), byId("map-overlay"), byId("mobile-bottom-bar"), byId("search-modal")].forEach((el) => {
      if (el) el.classList.toggle("is-dark", isDark);
    });
  }

  function updateHeaderAndMobileBar(hallId) {
    const meta = HALL_MAP[hallId] || HALLS[0];
    const seqIdx = HALL_SEQUENCE.indexOf(hallId);

    const locAct = byId("loc-act");
    const locHall = byId("loc-hall");
    const locIdx = byId("loc-idx");
    if (locAct) locAct.textContent = meta.act;
    if (locHall) locHall.textContent = meta.short;
    if (locIdx) locIdx.textContent = seqIdx >= 0 ? `${seqIdx + 1}/${HALL_SEQUENCE.length}` : "附录";

    $$("#hall-nav a[data-route]").forEach((a) => {
      a.classList.toggle("is-current", a.dataset.route === hallId);
    });

    // Update Hall 12 dynamic return banner
    const h12Ret = byId("h12-return-banner");
    if (h12Ret) {
      if (hallId === "hall-12" && appState.lastMainHall) {
        const prev = HALL_MAP[appState.lastMainHall] || HALL_MAP["hall-01"];
        h12Ret.hidden = false;
        h12Ret.innerHTML = `
          <span>当前正在查阅独立学术附录 · 可随时返回刚才所在展厅</span>
          <a class="chip-btn is-active" href="#${esc(prev.id)}" data-route="${esc(prev.id)}">← 返回刚才浏览的展厅（${esc(prev.short)}）</a>`;
      } else {
        h12Ret.hidden = true;
      }
    }

    // Mobile bottom bar (hidden on vestibule #hall-01)
    const mbb = byId("mobile-bottom-bar");
    const mbbPrev = byId("mbb-prev");
    const mbbLabel = byId("mbb-label");
    const mbbNext = byId("mbb-next");

    if (mbb) {
      const hideOnVestibule = hallId === "hall-01";
      mbb.hidden = hideOnVestibule;
      if (!hideOnVestibule) {
        if (mbbLabel) {
          mbbLabel.textContent = seqIdx >= 0 ? `${seqIdx + 1}/${HALL_SEQUENCE.length} · ${meta.navShort}` : "附录 12 · 档案馆";
        }
        if (meta.isAppendix) {
          const backId = appState.lastMainHall || "hall-01";
          if (mbbPrev) {
            mbbPrev.disabled = false;
            mbbPrev.dataset.route = backId;
            $("span", mbbPrev).textContent = "返回展厅";
          }
          if (mbbNext) {
            mbbNext.disabled = false;
            mbbNext.dataset.route = "hall-01";
            $("span", mbbNext).textContent = "序厅地图";
          }
        } else {
          const prevId = seqIdx > 0 ? HALL_SEQUENCE[seqIdx - 1] : null;
          const nextId = seqIdx >= 0 && seqIdx < HALL_SEQUENCE.length - 1 ? HALL_SEQUENCE[seqIdx + 1] : null;
          if (mbbPrev) {
            mbbPrev.disabled = !prevId;
            if (prevId) mbbPrev.dataset.route = prevId;
            else delete mbbPrev.dataset.route;
            $("span", mbbPrev).textContent = prevId ? HALL_MAP[prevId].code : "起点";
          }
          if (mbbNext) {
            mbbNext.disabled = !nextId;
            if (nextId) mbbNext.dataset.route = nextId;
            else delete mbbNext.dataset.route;
            $("span", mbbNext).textContent = nextId ? HALL_MAP[nextId].code : "闭幕";
          }
        }
      }
    }
  }

  function renderHallPortal(hallId) {
    const portal = byId("hall-portal");
    if (!portal) return;
    const cur = HALL_MAP[hallId] || HALLS[0];
    const seqIdx = HALL_SEQUENCE.indexOf(hallId);

    if (cur.isAppendix) {
      const back = HALL_MAP[appState.lastMainHall] || HALL_MAP["hall-01"];
      portal.innerHTML = `
        <div class="container portal-inner">
          <a class="portal-prev" href="#${esc(back.id)}" data-route="${esc(back.id)}">
            <span class="portal-dir">← 返回刚才浏览的展厅</span>
            <span class="portal-name">${esc(back.code)} · ${esc(back.title)}</span>
          </a>
          <a class="portal-next-card" href="#hall-01" data-route="hall-01">
            <div>
              <span class="portal-dir">全馆四幕总览 · 重新规划动线 →</span>
              <h3 class="portal-next-title">01 · 返回序厅策展地图</h3>
              <p class="portal-hook">回到入口查看全部 13 座主线展厅与三条推荐路线</p>
            </div>
            <img src="${esc(HALL_MAP["hall-01"].still)}" alt="" class="portal-thumb" loading="lazy">
          </a>
        </div>`;
      return;
    }

    if (hallId === "finale-reading") {
      const prev = HALL_MAP["hall-11"];
      const app = HALL_MAP["hall-12"];
      portal.innerHTML = `
        <div class="container portal-inner">
          <a class="portal-prev" href="#${esc(prev.id)}" data-route="${esc(prev.id)}">
            <span class="portal-dir">← 上一展厅 · 12 / 13</span>
            <span class="portal-name">${esc(prev.code)} · ${esc(prev.title)}</span>
          </a>
          <a class="portal-next-card" href="#hall-12" data-route="hall-12">
            <div>
              <span class="portal-dir">主线展厅闭幕（13 / 13）· 独立学术附录 →</span>
              <h3 class="portal-next-title">附录 12 · ${esc(app.title)}</h3>
              <p class="portal-hook">核验全部 38 项基石事实、三轮勘误、94 条双库 X 档案与真实算力总账</p>
            </div>
            <img src="${esc(app.still)}" alt="" class="portal-thumb" loading="lazy">
          </a>
        </div>`;
      return;
    }

    const prev = seqIdx > 0 ? HALL_MAP[HALL_SEQUENCE[seqIdx - 1]] : null;
    const next = seqIdx >= 0 && seqIdx < HALL_SEQUENCE.length - 1 ? HALL_MAP[HALL_SEQUENCE[seqIdx + 1]] : null;
    const toneHint =
      next && cur.theme !== "dark" && next.theme === "dark"
        ? "is-to-dark"
        : next && cur.theme === "dark" && next.theme !== "dark"
          ? "is-to-light"
          : "";
    const transitionNote =
      toneHint === "is-to-dark"
        ? `即将步入暗室影院 · ${seqIdx + 2} / ${HALL_SEQUENCE.length}`
        : toneHint === "is-to-light"
          ? `走出暗室 · 回到破晓手稿 · ${seqIdx + 2} / ${HALL_SEQUENCE.length}`
          : `下一展厅 · ${seqIdx + 2} / ${HALL_SEQUENCE.length}`;

    portal.innerHTML = `
      <div class="container portal-inner">
        ${
          prev
            ? `<a class="portal-prev" href="#${esc(prev.id)}" data-route="${esc(prev.id)}">
                 <span class="portal-dir">← 上一展厅 · ${seqIdx} / ${HALL_SEQUENCE.length}</span>
                 <span class="portal-name">${esc(prev.code)} · ${esc(prev.title)}</span>
               </a>`
            : `<button type="button" class="portal-prev" data-open-map="true" style="text-align:left;cursor:pointer;">
                 <span class="portal-dir">全馆四幕平面图 · 14 厅直达</span>
                 <span class="portal-name">打开全馆策展地图 ▾</span>
               </button>`
        }
        ${
          next
            ? `<a class="portal-next-card ${toneHint}" href="#${esc(next.id)}" data-route="${esc(next.id)}">
                 <div>
                   <span class="portal-dir">${esc(transitionNote)} · 约 ${esc(next.time)} →</span>
                   <h3 class="portal-next-title">${esc(next.code)} · ${esc(next.title)}</h3>
                   <p class="portal-hook">${esc(next.hook)}</p>
                 </div>
                 <img src="${esc(next.still)}" alt="${esc(next.title)}" class="portal-thumb" loading="lazy">
               </a>`
            : ""
        }
      </div>`;
  }

  function renderMapOverlayContent() {
    const grid = byId("map-acts-grid");
    const visitedMeta = byId("map-visited-meta");
    const mainVisited = HALL_SEQUENCE.filter((id) => appState.visited.has(id)).length;
    if (visitedMeta) {
      visitedMeta.textContent = `已览 ${mainVisited} / ${HALL_SEQUENCE.length} 主线展厅 · 另含独立研究档案馆`;
    }
    if (!grid) return;

    const acts = [
      { title: "第一幕 · 文本与诞生", sub: "序厅 · 02–05", ids: ["hall-01", "hall-02", "hall-03", "hall-04", "hall-05"] },
      { title: "第二幕 · 视听暗室", sub: "MV 专馆 · 06", ids: ["hall-mv", "hall-06"] },
      { title: "第三幕 · 观念与群像", sub: "07–11 厅", ids: ["hall-07", "hall-08", "hall-09", "hall-10", "hall-11"] },
      { title: "闭幕殿堂 · 终章长文", sub: "13 / 13 终点", ids: ["finale-reading"] },
    ];

    grid.innerHTML = acts
      .map(
        (act) => `
      <div class="map-act-col">
        <h4><span>${esc(act.title)}</span><span class="mono" style="font-size:0.75rem;opacity:0.65;">${esc(act.sub)}</span></h4>
        <div class="map-act-links">
          ${act.ids
            .map((id) => {
              const h = HALL_MAP[id];
              const isCurr = id === appState.activeHall;
              const isVis = appState.visited.has(id);
              return `
              <a class="map-hall-link ${isCurr ? "is-current" : ""}" href="#${esc(h.id)}" data-route="${esc(h.id)}">
                <span><span class="map-hall-code">${esc(h.code)}</span>${esc(h.title)}</span>
                <span class="map-hall-status">${isCurr ? "当前" : isVis ? "已览" : esc(h.time)}</span>
              </a>`;
            })
            .join("")}
        </div>
      </div>`
      )
      .join("");
  }

  function renderVestibuleHub() {
    const presetsEl = byId("route-presets");
    const mapEl = byId("vestibule-curated-map");

    const presets = [
      { id: "quick", label: "5 分钟精华线", ids: ["hall-03", "hall-mv", "finale-reading"], start: "hall-03" },
      { id: "cinema", label: "MV 视听暗室线", ids: ["hall-mv", "hall-06"], start: "hall-mv" },
      { id: "full", label: "13 厅完整深读线", ids: HALL_SEQUENCE.slice(1), start: "hall-02" },
    ];

    if (presetsEl) {
      presetsEl.innerHTML = presets
        .map((p) => `<button type="button" class="chip-btn" data-preset="${esc(p.id)}">${esc(p.label)}</button>`)
        .join("");

      $$("[data-preset]", presetsEl).forEach((b) => {
        b.addEventListener("click", () => {
          const p = presets.find((x) => x.id === b.dataset.preset);
          if (!p) return;
          if (appState.activePreset === p.id) {
            // Second click launches route directly!
            activateHall({ hallId: p.start });
            return;
          }
          appState.activePreset = p.id;
          $$("[data-preset]", presetsEl).forEach((btn) => {
            const on = btn.dataset.preset === p.id;
            btn.classList.toggle("is-active", on);
            btn.textContent = on ? `${presets.find((x) => x.id === btn.dataset.preset).label} · 再点出发 →` : presets.find((x) => x.id === btn.dataset.preset).label;
          });
          const hiSet = new Set(p.ids);
          $$(".act-hall-item", mapEl).forEach((item) => {
            item.classList.toggle("is-highlighted", hiSet.has(item.dataset.route));
          });
        });
      });
    }

    if (!mapEl) return;
    const acts = [
      { title: "第一幕 · 文本与诞生", sub: "02–05 厅 · 约 18 分钟", dark: false, ids: ["hall-02", "hall-03", "hall-04", "hall-05"] },
      { title: "第二幕 · 视听暗室", sub: "MV 考古 · 06 声音 · 约 13 分钟", dark: true, ids: ["hall-mv", "hall-06"] },
      { title: "第三幕 · 观念与群像", sub: "07–11 厅 · 约 22 分钟", dark: false, ids: ["hall-07", "hall-08", "hall-09", "hall-10", "hall-11"] },
      { title: "闭幕殿堂与研究附录", sub: "终章长文 · 独立附录 12", dark: false, ids: ["finale-reading", "hall-12"] },
    ];

    mapEl.innerHTML = acts
      .map(
        (act) => `
      <div class="act-group ${act.dark ? "is-dark-act" : ""}">
        <div class="act-group-head">
          <h3>${esc(act.title)}</h3>
          <span class="mono">${esc(act.sub)}</span>
        </div>
        <div class="act-hall-list">
          ${act.ids
            .map((id) => {
              const h = HALL_MAP[id];
              const isVis = appState.visited.has(id);
              return `
              <a class="act-hall-item" href="#${esc(h.id)}" data-route="${esc(h.id)}">
                <img class="act-hall-thumb" src="${esc(h.still)}" alt="${esc(h.title)}" loading="lazy" width="160" height="90">
                <div class="act-hall-meta">
                  <div class="act-hall-title"><span class="act-hall-num">${esc(h.code)}</span><span>${esc(h.title)}</span></div>
                  <p class="act-hall-hook">${esc(h.hook)}</p>
                </div>
                <span class="act-hall-right" data-vis-badge="${esc(h.id)}">${isVis ? '<i class="visited-dot" aria-hidden="true"></i>已览' : esc(h.time)}</span>
              </a>`;
            })
            .join("")}
        </div>
      </div>`
      )
      .join("");
  }

  function resolveHash(rawHash) {
    const clean = String(rawHash || "").replace(/^#/, "").trim();
    if (!clean) return { hallId: "hall-01" };
    if (HALL_MAP[clean]) return { hallId: clean };
    if (MV_TAB_ORDER.includes(clean)) return { hallId: "hall-mv", mvTab: clean };
    if (/^finale-sec-\d+$/.test(clean)) return { hallId: "finale-reading", scrollTargetId: clean };
    return { hallId: "hall-01" };
  }

  function activateHall(route, opts = {}) {
    const { pushHash = true, isSameHallSmooth = false } = opts;
    const hallId = HALL_MAP[route.hallId] ? route.hallId : "hall-01";
    const prevHall = appState.activeHall;

    if (prevHall === "hall-mv" && hallId !== "hall-mv" && controllers.mv) {
      controllers.mv.stopAutoPlay();
    }
    if (prevHall === "finale-reading" && hallId !== "finale-reading") {
      appState.finaleFocus = false;
      document.body.classList.remove("is-finale-focus");
    }

    appState.activeHall = hallId;
    if (!HALL_MAP[hallId].isAppendix) {
      appState.lastMainHall = hallId;
    }
    appState.visited.add(hallId);
    safeSet(sessionStorage, "kg_visited_halls", JSON.stringify(Array.from(appState.visited)));

    $$("main > section.hall[id]").forEach((sec) => {
      sec.classList.toggle("is-active-hall", sec.id === hallId);
    });

    applyThemeForHall(hallId);
    updateHeaderAndMobileBar(hallId);
    renderHallPortal(hallId);
    renderMapOverlayContent();

    // Update visited markers in vestibule without rebuilding DOM
    $$("[data-vis-badge]").forEach((el) => {
      const hid = el.dataset.visBadge;
      if (appState.visited.has(hid)) {
        el.innerHTML = '<i class="visited-dot" aria-hidden="true"></i>已览';
      }
    });

    if (hallId === "hall-mv" && route.mvTab && controllers.mv) {
      controllers.mv.setTab(route.mvTab, { updateHash: false });
    }

    const desiredHash = "#" + (route.scrollTargetId || route.mvTab || hallId);
    if (pushHash && location.hash !== desiredHash) {
      try {
        history.pushState(null, "", desiredHash);
      } catch (_) {
        location.hash = desiredHash;
      }
    }

    if (route.scrollTargetId) {
      window.requestAnimationFrame(() => {
        const target = document.getElementById(route.scrollTargetId);
        if (target) {
          const headerH = (byId("site-header")?.offsetHeight || 58) + 28;
          const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - headerH);
          window.scrollTo({ top, behavior: isSameHallSmooth && prevHall === hallId ? "smooth" : "instant" });
        }
        updateScrollProgress();
      });
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
      window.requestAnimationFrame(updateScrollProgress);
    }
  }

  function dispatchMvJump(spec) {
    const [rawPart, itemKey] = String(spec || "").split(":");
    const panelId = MV_ALIAS_TO_PANEL[rawPart] || "mv-microscope";
    activateHall({ hallId: "hall-mv", mvTab: panelId });
    if (controllers.mv && itemKey) {
      controllers.mv.selectItem(rawPart, itemKey);
    }
  }

  function stepHall(delta) {
    if (appState.activeHall === "hall-12") {
      activateHall({ hallId: delta < 0 ? appState.lastMainHall || "hall-01" : "hall-01" });
      return;
    }
    const idx = HALL_SEQUENCE.indexOf(appState.activeHall);
    if (idx < 0) return;
    const nextIdx = idx + delta;
    if (nextIdx >= 0 && nextIdx < HALL_SEQUENCE.length) {
      activateHall({ hallId: HALL_SEQUENCE[nextIdx] });
    }
  }

  function initRouterAndChrome() {
    renderVestibuleHub();

    const mapTrigger = byId("map-trigger");
    const mapOverlay = byId("map-overlay");
    const mapClose = byId("map-close");

    function openMap(triggerEl) {
      renderMapOverlayContent();
      openModal("map", triggerEl);
      if (mapClose) mapClose.focus({ preventScroll: true });
    }

    if (mapTrigger) mapTrigger.addEventListener("click", () => openMap(mapTrigger));
    if (mapClose) mapClose.addEventListener("click", () => closeAllModals(true));
    if (mapOverlay) {
      mapOverlay.addEventListener("click", (e) => {
        if (e.target.closest("[data-close-map]") || e.target === mapOverlay) closeAllModals(true);
      });
    }

    const topBtn = byId("back-to-top");
    if (topBtn) {
      topBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
    }

    const mbbMap = byId("mbb-map");
    if (mbbMap) mbbMap.addEventListener("click", () => openMap(mbbMap));

    // Global delegated navigation interceptor (handles same-hash re-click & all [data-route])
    document.addEventListener("click", (e) => {
      const openMapBtn = e.target.closest("[data-open-map]");
      if (openMapBtn) {
        e.preventDefault();
        openMap(openMapBtn);
        return;
      }

      const routeEl = e.target.closest("[data-route], a[href^='#']");
      if (!routeEl || routeEl.disabled) return;
      const href = routeEl.getAttribute("href") || "";
      if (href === "#main-content") return;

      const raw = routeEl.dataset.route || href;
      if (!raw || raw === "#") return;
      e.preventDefault();
      closeAllModals(false);
      const parsed = resolveHash(raw);
      const sameFinaleJump = Boolean(parsed.scrollTargetId && appState.activeHall === parsed.hallId);
      activateHall(parsed, { pushHash: true, isSameHallSmooth: sameFinaleJump });
    });

    window.addEventListener("hashchange", () => {
      closeAllModals(false);
      activateHall(resolveHash(location.hash), { pushHash: false });
    });
    window.addEventListener("popstate", () => {
      closeAllModals(false);
      activateHall(resolveHash(location.hash), { pushHash: false });
    });

    let ticking = false;
    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          window.requestAnimationFrame(() => {
            updateScrollProgress();
            ticking = false;
          });
          ticking = true;
        }
      },
      { passive: true }
    );
    window.addEventListener("resize", updateScrollProgress, { passive: true });

    window.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (appState.openModal === "search") {
          closeAllModals(true);
        } else {
          window.__openSearchModal(appState.modalReturnFocus || document.activeElement);
        }
        return;
      }

      if (appState.openModal) {
        handleModalFocusTrap(e);
        if (e.key === "Escape") {
          e.preventDefault();
          closeAllModals(true);
          return;
        }
        if (appState.openModal === "lightbox") {
          if (e.key === "ArrowLeft") { e.preventDefault(); window.__stepLightbox(-1); }
          else if (e.key === "ArrowRight") { e.preventDefault(); window.__stepLightbox(1); }
          else if (e.key === "+" || e.key === "=") { e.preventDefault(); window.__toggleLightboxZoom(true); }
          else if (e.key === "-" || e.key === "0") { e.preventDefault(); window.__toggleLightboxZoom(false); }
        }
        return;
      }

      if (isEditableTarget(document.activeElement)) return;

      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        window.__openSearchModal(document.activeElement);
        return;
      }

      if (e.key === "[" || (e.altKey && e.key === "ArrowLeft")) {
        e.preventDefault();
        stepHall(-1);
      } else if (e.key === "]" || (e.altKey && e.key === "ArrowRight")) {
        e.preventDefault();
        stepHall(1);
      }
    });
  }

  /* ---------- 4. Instant ⌘K Cross-Hall Search ---------- */
  function initSearchModal() {
    const modal = byId("search-modal");
    const trigger = byId("search-trigger");
    const input = byId("search-input");
    const countEl = byId("search-count");
    const resultsEl = byId("search-results");
    const closeBtn = byId("search-close");
    if (!modal || !input || !resultsEl) return;

    const index = [];
    HALLS.forEach((h) => {
      index.push({
        type: "展厅",
        title: `${h.code} · ${h.title}`,
        sub: h.hook,
        haystack: `${h.code} ${h.title} ${h.act} ${h.hook}`.toLowerCase(),
        go: () => activateHall({ hallId: h.id }),
      });
    });

    (DATA.hall_mv?.microscope || []).forEach((sp, i) => {
      index.push({
        type: "MV 显微镜",
        title: `${sp.id} · ${sp.title}`,
        sub: `${sp.timecode} · ${(sp.pixel_evidence || "").slice(0, 56)}`,
        haystack: `${sp.id} ${sp.title} ${sp.timecode} ${sp.pixel_evidence || ""} ${sp.symbolic_reading || ""}`.toLowerCase(),
        go: () => {
          activateHall({ hallId: "hall-mv", mvTab: "mv-microscope" });
          controllers.mv?.selectMicroscope(i);
        },
      });
    });

    const seenCrt = new Set();
    [
      ...(DATA.hall_mv?.crt_walls?.intro_wall?.cells || []),
      ...(DATA.hall_mv?.crt_walls?.outro_wall?.cells || []),
    ].forEach((c) => {
      if (seenCrt.has(c.master_id)) return;
      seenCrt.add(c.master_id);
      index.push({
        type: "CRT 记忆画",
        title: `${c.master_id} · ${c.title_zh}`,
        sub: `${c.category || ""} · ${(c.visual_description || "").slice(0, 52)}`,
        haystack: `${c.master_id} ${c.cell_id} ${c.title_zh} ${c.category || ""} ${c.visual_description || ""} ${c.biography_link || ""}`.toLowerCase(),
        go: () => {
          activateHall({ hallId: "hall-mv", mvTab: "mv-crt-wall" });
          controllers.mv?.selectCrtMaster(c.master_id);
        },
      });
    });

    (DATA.hall_mv?.scenes || []).forEach((sc, i) => {
      index.push({
        type: "MV 分镜",
        title: `${sc.scene_id} · ${sc.location}`,
        sub: `${sc.start_tc}–${sc.end_tc} · ${(sc.visual_description || "").slice(0, 52)}`,
        haystack: `${sc.scene_id} ${sc.location} ${sc.start_tc} ${sc.song_section || ""} ${sc.visual_description || ""}`.toLowerCase(),
        go: () => {
          activateHall({ hallId: "hall-mv", mvTab: "mv-storyboard" });
          controllers.mv?.selectScene(i);
        },
      });
    });

    (DATA.hall_04_linguistics?.lexicon || []).forEach((w, i) => {
      index.push({
        type: "04 日语词",
        title: `${w.word}（${w.reading}）`,
        sub: `${(w.semantic_field || []).join(" / ")} · ${(w.song_role || "").slice(0, 48)}`,
        haystack: `${w.word} ${w.reading} ${w.ja_nuance || ""} ${w.song_role || ""} ${(w.semantic_field || []).join(" ")}`.toLowerCase(),
        go: () => {
          activateHall({ hallId: "hall-04" });
          controllers.hall04?.selectWord(i);
        },
      });
    });

    (DATA.hall_05_addressee?.models || []).forEach((m) => {
      index.push({
        type: "05 叙述模型",
        title: `模型 ${m.id} · ${m.name_zh}`,
        sub: (m.one_line_thesis || "").slice(0, 60),
        haystack: `${m.id} ${m.name_zh} ${m.one_line_thesis || ""}`.toLowerCase(),
        go: () => {
          activateHall({ hallId: "hall-05" });
          controllers.hall05?.selectModel(m.id);
        },
      });
    });

    (DATA.hall_08_values?.quotes || []).forEach((q) => {
      index.push({
        type: "08 一手语录",
        title: `${q.date} · ${(q.zh || "").slice(0, 42)}`,
        sub: `「${(q.jp || "").slice(0, 44)}」`,
        haystack: `${q.id} ${q.date} ${q.media || ""} ${q.jp || ""} ${q.zh || ""} ${q.kireigoto_link || ""}`.toLowerCase(),
        go: () => {
          activateHall({ hallId: "hall-08" });
          controllers.hall08?.focusSearch(q.id);
        },
      });
    });

    (DATA.hall_09_counter_thesis?.debate_pairs || []).forEach((p, i) => {
      index.push({
        type: "09 双向对读",
        title: `${p.id} · ${p.axis_title}`,
        sub: p.question_prompt || "",
        haystack: `${p.id} ${p.axis_title} ${p.question_prompt || ""} ${p.tension_synthesis || ""}`.toLowerCase(),
        go: () => {
          activateHall({ hallId: "hall-09" });
          controllers.hall09?.selectPair(i);
        },
      });
    });

    (DATA.hall_10_genealogy?.works || []).forEach((w) => {
      index.push({
        type: "10 作品谱系",
        title: `${w.title}（${w.date}）`,
        sub: `${w.project || ""} · ${w.lyricist || ""}`,
        haystack: `${w.title} ${w.date} ${w.project || ""} ${w.lyricist || ""} ${w.composer || ""} ${w.arranger || ""} ${w.note || ""}`.toLowerCase(),
        go: () => {
          activateHall({ hallId: "hall-10" });
          controllers.hall10?.selectWork(w.id);
        },
      });
    });

    (DATA.hall_11_listeners?.stories || []).forEach((s) => {
      index.push({
        type: "11 听众记忆",
        title: `${s.id} · ${(s.label || "").slice(0, 40)}`,
        sub: (s.summary_zh || "").slice(0, 56),
        haystack: `${s.id} ${s.label || ""} ${s.excerpt || ""} ${s.summary_zh || ""}`.toLowerCase(),
        go: () => {
          activateHall({ hallId: "hall-11" });
          controllers.hall11?.focusSearch(s.id);
        },
      });
    });

    (DATA.finale_essay?.sections || []).forEach((sec, i) => {
      index.push({
        type: "终章长文",
        title: sec.heading,
        sub: ((sec.paragraphs || [])[0] || "").slice(0, 62),
        haystack: `${sec.heading} ${(sec.paragraphs || []).join(" ").slice(0, 400)}`.toLowerCase(),
        go: () => activateHall({ hallId: "finale-reading", scrollTargetId: `finale-sec-${i + 1}` }),
      });
    });

    (DATA.hall_12_archive?.bedrock_facts || []).forEach((bf) => {
      index.push({
        type: "附录 · 基石",
        title: `${bf.id} · ${(bf.statement || "").slice(0, 44)}`,
        sub: `${bf.domain || ""} · ${bf.quantitative_anchor || ""}`,
        haystack: `${bf.id} ${bf.domain || ""} ${bf.statement || ""} ${bf.quantitative_anchor || ""}`.toLowerCase(),
        go: () => {
          activateHall({ hallId: "hall-12" });
          controllers.hall12?.openTabWithQuery("bedrock", bf.id);
        },
      });
    });

    (DATA.hall_12_archive?.x_archive?.tweets || []).forEach((tw) => {
      index.push({
        type: "附录 · X 档案",
        title: `${tw.author_handle}（${tw.date_jst || ""}）`,
        sub: (tw.context_zh || tw.summary_zh || tw.text_jp || "").slice(0, 56),
        haystack: `${tw.author_handle} ${tw.author_role || ""} ${tw.date_jst || ""} ${tw.text_jp || ""} ${tw.context_zh || ""} ${tw.summary_zh || ""}`.toLowerCase(),
        go: () => {
          activateHall({ hallId: "hall-12" });
          controllers.hall12?.openTabWithQuery("sources", tw.author_handle.replace(/^@/, ""));
        },
      });
    });

    let curHits = [];
    let selIdx = 0;

    function renderHits(query) {
      const q = String(query || "").trim().toLowerCase();
      if (!q) {
        curHits = [
          index.find((x) => x.title.includes("MV")),
          index.find((x) => x.title.includes("MS-06")),
          index.find((x) => x.title.includes("U01")),
          index.find((x) => x.title.includes("綺麗事（")),
          index.find((x) => x.title.includes("Stellar Stellar")),
          index.find((x) => x.title.includes("终章")),
          index.find((x) => x.title.includes("研究档案馆")),
        ].filter(Boolean);
        if (countEl) countEl.textContent = `${index.length} 项索引`;
      } else {
        const tokens = q.split(/\s+/).filter(Boolean);
        curHits = index
          .filter((item) => tokens.every((tk) => item.haystack.includes(tk)))
          .map((item) => {
            const tl = item.title.toLowerCase();
            let score = 0;
            if (tl === q) score += 200;
            else if (tl.includes(q)) score += 120;
            else if (tokens.every((tk) => tl.includes(tk))) score += 80;
            if (item.type === "展厅" || item.type === "10 作品谱系" || item.type === "04 日语词") score += 20;
            return { item, score };
          })
          .sort((a, b) => b.score - a.score)
          .slice(0, 14)
          .map((x) => x.item);
        if (countEl) countEl.textContent = `${curHits.length}${curHits.length === 14 ? "+" : ""} 条匹配`;
      }
      selIdx = 0;

      resultsEl.innerHTML = curHits.length
        ? curHits
            .map(
              (h, i) => `
            <button type="button" class="search-hit ${i === selIdx ? "is-selected" : ""}" data-hit="${i}" role="option" aria-selected="${i === selIdx}">
              <span class="search-hit-tag">${esc(h.type)}</span>
              <span>
                <span class="search-hit-title">${esc(h.title)}</span>
                <span class="search-hit-sub">${esc(h.sub)}</span>
              </span>
            </button>`
            )
            .join("")
        : `<div class="search-empty">未找到与「${esc(query)}」相关的展品或文献，请换一个词（如：武道馆、游乐园、光が丘、TAKU、30%）。</div>`;

      $$("[data-hit]", resultsEl).forEach((b) => {
        b.addEventListener("click", () => {
          const item = curHits[Number(b.dataset.hit)];
          closeAllModals(false);
          if (item) item.go();
        });
      });
    }

    function updateHitSelection() {
      $$("[data-hit]", resultsEl).forEach((b, i) => {
        const on = i === selIdx;
        b.classList.toggle("is-selected", on);
        b.setAttribute("aria-selected", String(on));
        if (on) b.scrollIntoView({ block: "nearest" });
      });
    }

    window.__openSearchModal = function (triggerEl) {
      openModal("search", triggerEl);
      input.value = "";
      renderHits("");
      window.requestAnimationFrame(() => input.focus());
    };

    if (trigger) trigger.addEventListener("click", () => window.__openSearchModal(trigger));
    if (closeBtn) closeBtn.addEventListener("click", () => closeAllModals(true));
    modal.addEventListener("click", (e) => {
      if (e.target.closest("[data-close-search]") || e.target === modal) closeAllModals(true);
    });

    input.addEventListener("input", () => renderHits(input.value));
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" && curHits.length) {
        e.preventDefault();
        selIdx = (selIdx + 1) % curHits.length;
        updateHitSelection();
      } else if (e.key === "ArrowUp" && curHits.length) {
        e.preventDefault();
        selIdx = (selIdx - 1 + curHits.length) % curHits.length;
        updateHitSelection();
      } else if (e.key === "Enter" && curHits[selIdx]) {
        e.preventDefault();
        const item = curHits[selIdx];
        closeAllModals(false);
        item.go();
      }
    });
  }

  /* ---------- 5. Hall 02 — Creation Archaeology ---------- */
  function initHall02() {
    const d = DATA.hall_02_creation;
    if (!d) return;

    const wfRoot = $("#h02-workflow");
    const stages = d.workflow_stages || [];
    let activeStage = 0;

    if (wfRoot && stages.length) {
      wfRoot.setAttribute("role", "tablist");
      wfRoot.innerHTML =
        stages
          .map(
            (st, idx) => `
          <button type="button" class="wf-step ${idx === 0 ? "is-active" : ""}" data-wf="${idx}" role="tab" aria-selected="${idx === 0}">
            <span class="wf-num">0${esc(st.stage || idx + 1)}</span>
            <span class="wf-name">${esc(st.name)}</span>
            <span class="wf-time">${esc(st.timeframe)}</span>
          </button>`
          )
          .join("") + `<div class="wf-detail-drawer" id="h02-wf-drawer" aria-live="polite"></div>`;

      const drawer = $("#h02-wf-drawer", wfRoot);
      const patchWorkflow = (idx) => {
        activeStage = idx;
        const cur = stages[activeStage] || stages[0];
        $$(".wf-step", wfRoot).forEach((b, i) => {
          const on = i === activeStage;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", String(on));
        });
        drawer.innerHTML = `
          <div>
            <strong>阶段 ${esc(cur.stage)} · ${esc(cur.name)}</strong>
            <p style="margin:0.4rem 0 0;color:var(--ink-secondary);">${esc(cur.mechanism)}</p>
          </div>
          <div>
            <strong>主导者：${esc(cur.actor)}（${esc(cur.timeframe)}）</strong>
            <p style="margin:0.4rem 0 0;color:var(--ink-secondary);">${esc(cur.technical_or_psychological_state)}</p>
          </div>`;
      };

      $$(".wf-step", wfRoot).forEach((b) => b.addEventListener("click", () => patchWorkflow(Number(b.dataset.wf))));
      attachTablistKeys(wfRoot, ".wf-step", (b) => patchWorkflow(Number(b.dataset.wf)), "horizontal");
      patchWorkflow(0);
    }

    const tl = d.timeline || [];
    function eraOf(ev) {
      const dt = String(ev.date || "");
      const ph = String(ev.phase || "");
      if (dt.startsWith("2018") || dt.startsWith("2019") || dt.startsWith("2021") || dt.startsWith("2022") || dt.startsWith("2023") || ph.startsWith("prehistory") || ph === "conception_stalled" || ph === "exhibition_baseline") {
        return "era1";
      }
      if (dt.startsWith("2024-01") || dt.startsWith("2024-11") || dt.startsWith("2024-12-10")) return "era2";
      if (dt.startsWith("2024-12-28") || dt.startsWith("2025-01") || dt.startsWith("2025-02")) return "era3";
      if (dt.startsWith("2025-05") || dt.startsWith("2025-06")) return "era4";
      return "era5";
    }
    const eras = [
      { id: "all", label: "全部" },
      { id: "era1", label: "前史 (18–23)" },
      { id: "era2", label: "制作 (2024)" },
      { id: "era3", label: "首演与专辑" },
      { id: "era4", label: "展览与 MV" },
      { id: "era5", label: "2026 余响" },
    ];
    let curPhase = "all";
    let showAllTl = false;

    const filterRoot = $("#h02-phase-filters");
    const tlRoot = $("#h02-timeline");
    const actionsRoot = byId("h02-timeline-actions");

    if (filterRoot) {
      filterRoot.innerHTML = eras
        .map((e) => {
          const cnt = e.id === "all" ? tl.length : tl.filter((x) => eraOf(x) === e.id).length;
          return `<button type="button" class="chip-btn ${e.id === "all" ? "is-active" : ""}" data-ph="${esc(e.id)}" role="tab" aria-selected="${e.id === "all"}">${esc(e.label)}（${cnt}）</button>`;
        })
        .join("");

      const pickPhase = (ph) => {
        curPhase = ph;
        showAllTl = false;
        $$(".chip-btn", filterRoot).forEach((b) => {
          const on = b.dataset.ph === curPhase;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", String(on));
        });
        patchTimeline();
      };
      $$(".chip-btn", filterRoot).forEach((b) => b.addEventListener("click", () => pickPhase(b.dataset.ph)));
      attachTablistKeys(filterRoot, ".chip-btn", (b) => pickPhase(b.dataset.ph), "horizontal");
    }

    function pickCurated(list) {
      const target = window.innerWidth <= 720 ? 4 : 6;
      if (list.length <= target) return list;
      const out = [];
      const step = (list.length - 1) / (target - 1);
      for (let i = 0; i < target; i++) out.push(list[Math.round(i * step)]);
      return out;
    }

    function patchTimeline() {
      if (!tlRoot) return;
      const items = curPhase === "all" ? tl : tl.filter((x) => eraOf(x) === curPhase);
      const defN = window.innerWidth <= 720 ? 4 : 6;
      const visible = showAllTl || curPhase !== "all" ? items : pickCurated(items);
      tlRoot.innerHTML = visible
        .map(
          (ev) => `
        <li class="chronicle-item">
          <div class="chronicle-date">${esc(ev.date)}</div>
          <div class="chronicle-body">
            <p>${esc(ev.event)}</p>
            ${ev.sources && ev.sources.length ? `<div class="chronicle-sub">来源锚点：${esc(ev.sources.join(" · "))}</div>` : ""}
          </div>
        </li>`
        )
        .join("");

      if (actionsRoot) {
        if (curPhase === "all" && items.length > defN) {
          actionsRoot.innerHTML = `<button type="button" class="chip-btn" id="h02-tl-toggle">${showAllTl ? `收起至 ${defN} 条核心里程碑 ▴` : `展开全部 ${items.length} 条完整编年史 ▾`}</button>`;
          $("#h02-tl-toggle", actionsRoot).addEventListener("click", () => {
            showAllTl = !showAllTl;
            patchTimeline();
          });
        } else {
          actionsRoot.innerHTML = "";
        }
      }
    }
    patchTimeline();

    const authRoot = $("#h02-authorship");
    if (authRoot && d.authorship_layers) {
      const headN = window.innerWidth <= 720 ? 1 : 2;
      authRoot.innerHTML = d.authorship_layers
        .map(
          (layer) => {
            const contribs = layer.verified_contributions || [];
            const headContribs = contribs.slice(0, headN);
            const extraContribs = contribs.slice(headN);
            return `
        <article class="layer-block">
          <h4 class="layer-title">${esc(layer.layer)}</h4>
          <div class="layer-owners">${esc((layer.owners || []).join(" / "))}</div>
          <ul>${headContribs.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
          ${extraContribs.length ? `<details style="margin:0 0 0.5rem;font-size:0.82rem;color:var(--ink-secondary);"><summary style="cursor:pointer;color:var(--accent-oedo);">展开其余 ${extraContribs.length} 项确证贡献 ▾</summary><ul style="margin-top:0.35rem;">${extraContribs.map((c) => `<li>${esc(c)}</li>`).join("")}</ul></details>` : ""}
          <p class="layer-boundary">归因边界：${esc(layer.attribution_boundary || layer.boundary_warning || "")}</p>
        </article>`;
          }
        )
        .join("");
    }

    const exRoot = $("#h02-exhibits");
    if (exRoot && d.exhibits_verified) {
      const confirmed = d.exhibits_verified.filter((z) => z.verified_status === "confirmed_exhibited");
      const falsified = d.exhibits_verified.filter((z) => z.verified_status !== "confirmed_exhibited");
      exRoot.innerHTML = `
        <h4>SUISEI ARCHIVES 展览实证核验（池袋 / 名古屋 PARCO）</h4>
        <p style="margin:0 0 0.5rem;color:var(--ink-secondary);">经 11 组独立一手报道交叉核实，核心展项为 CloverWorks《綺麗事》MV 独占首映厅 <strong>KIREIGOTO THEATER</strong> 及立体模型、服装、手写讯息墙等共 ${confirmed.length} 处确证展项。</p>
        <p style="margin:0;color:var(--accent-oedo);"><strong>重要纠偏：</strong>${falsified.map((f) => `${esc(f.zone_name)}（${esc(f.description)}）`).join("；") || "展场未展出《綺麗事》手写歌词草稿，亦未配置语音导览（现场耳机系静态装置）。"}</p>`;
    }
  }

  /* ---------- 6. Hall 03 — Amusement Park Asynchrony (Bidirectional SVG) ---------- */
  function initHall03() {
    const d = DATA.hall_03_amusement_park;
    if (!d) return;

    const svgRoot = $("#h03-asynchrony-svg");
    const stepsRoot = $("#h03-steps");
    const detailRoot = $("#h03-detail");
    const steps = d.asynchrony_timeline || [];
    let curIdx = Math.min(3, Math.max(0, steps.length - 1));

    const bandCoords = [
      { x: 40, w: 175, label: "T0 地方童年" },
      { x: 215, w: 145, label: "T1 隔屏相遇" },
      { x: 360, w: 135, label: "T2 个人势突围" },
      { x: 495, w: 230, label: "T3 上京闸门" },
      { x: 725, w: 115, label: "T4 错位爆发" },
      { x: 840, w: 100, label: "T5 季节已换" },
    ];

    if (svgRoot) {
      svgRoot.innerHTML = `
      <svg viewBox="0 0 980 340" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="双层时间错位可交互模型图">
        <rect width="980" height="340" fill="#FAFBFC"/>
        <rect id="h03-svg-active-band" x="495" y="28" width="230" height="278" fill="#8B4B5F" fill-opacity="0.09" stroke="#8B4B5F" stroke-opacity="0.45" stroke-width="1.2"/>
        <line x1="215" y1="36" x2="215" y2="296" stroke="#1B252A" stroke-opacity="0.1" stroke-dasharray="3 4"/>
        <line x1="495" y1="36" x2="495" y2="296" stroke="#1B252A" stroke-opacity="0.1" stroke-dasharray="3 4"/>
        <line x1="725" y1="36" x2="725" y2="296" stroke="#8B4B5F" stroke-opacity="0.35" stroke-width="1.5"/>
        <rect x="215" y="54" width="280" height="218" fill="#E3E8EA" fill-opacity="0.58" stroke="#1B252A" stroke-opacity="0.12"/>
        <text x="355" y="76" text-anchor="middle" fill="#434F53" font-family="Noto Sans SC, sans-serif" font-size="12" font-weight="500">匿名网络房间（时钟被隐藏 · 年龄被抹平）</text>

        <line x1="40" y1="126" x2="940" y2="126" stroke="#A66A3C" stroke-width="2"/>
        <circle cx="215" cy="126" r="5" fill="#A66A3C"/>
        <circle cx="495" cy="126" r="5" fill="#A66A3C"/>
        <circle cx="725" cy="126" r="6" fill="#A66A3C"/>
        <text x="40" y="114" fill="#A66A3C" font-family="Noto Serif SC, serif" font-size="12.5" font-weight="600">网络友人（彼时已成年）</text>
        <text x="226" y="116" fill="#434F53" font-family="Noto Sans SC, sans-serif" font-size="11.5">大都市青年 · 下班联网同乐</text>
        <text x="508" y="116" fill="#434F53" font-family="Noto Sans SC, sans-serif" font-size="11.5">步入 35–40+ 岁 · 体力自然回落</text>
        <text x="738" y="116" fill="#A66A3C" font-family="Noto Serif SC, serif" font-size="12" font-weight="600">「我已经不年轻了，会累的」</text>
        <text x="738" y="143" fill="#505B5E" font-family="Noto Sans SC, sans-serif" font-size="11">转向低唤醒安宁（SST 边界）</text>

        <line x1="355" y1="133" x2="355" y2="213" stroke="#1B252A" stroke-opacity="0.35" stroke-dasharray="2 3"/>
        <rect x="282" y="160" width="146" height="26" fill="#FAFBFC" stroke="#1B252A" stroke-opacity="0.2"/>
        <text x="355" y="177" text-anchor="middle" fill="#1B252A" font-family="Noto Sans SC, sans-serif" font-size="11">拟似同期感（同频深夜）</text>

        <line x1="40" y1="220" x2="940" y2="220" stroke="#2C749E" stroke-width="2.2"/>
        <circle cx="215" cy="220" r="5" fill="#2C749E"/>
        <circle cx="495" cy="220" r="5" fill="#2C749E"/>
        <circle cx="725" cy="220" r="7" fill="#8B4B5F"/>
        <text x="40" y="242" fill="#2C749E" font-family="Noto Serif SC, serif" font-size="12.5" font-weight="600">地方少年（星街视角）</text>
        <text x="226" y="241" fill="#434F53" font-family="Noto Sans SC, sans-serif" font-size="11.5">物理距离锁死线下邀约</text>
        <text x="226" y="258" fill="#505B5E" font-family="Noto Sans SC, sans-serif" font-size="11">签下期票：「长大上京就好了」</text>
        <text x="508" y="241" fill="#2C749E" font-family="Noto Sans SC, sans-serif" font-size="11.5">20–24 岁东京净迁入闸门（87.8%）</text>
        <text x="738" y="213" fill="#8B4B5F" font-family="Noto Serif SC, serif" font-size="12" font-weight="600">「终于自由了」· 抵达游乐园门口</text>
        <text x="738" y="239" fill="#434F53" font-family="Noto Sans SC, sans-serif" font-size="11">高唤醒补偿欲 × 伙伴已离席</text>

        <rect x="651" y="280" width="148" height="28" fill="#8B4B5F"/>
        <text x="725" y="298" text-anchor="middle" fill="#EEF1F2" font-family="Noto Sans SC, sans-serif" font-size="11" font-weight="500">双层时间错位爆发点</text>

        <line x1="40" y1="322" x2="940" y2="322" stroke="#1B252A" stroke-opacity="0.22"/>
        ${bandCoords
          .map(
            (b, i) => `
          <g class="h03-svg-zone" data-h03-zone="${i}" tabindex="0" role="button" aria-label="切换至 ${esc(b.label)}" style="cursor:pointer;">
            <rect x="${b.x}" y="28" width="${b.w}" height="294" fill="transparent"/>
            <text x="${b.x + b.w / 2}" y="315" text-anchor="middle" fill="#505B5E" font-family="JetBrains Mono, monospace" font-size="10">${esc(b.label)}</text>
          </g>`
          )
          .join("")}
      </svg>`;
    }

    if (stepsRoot && steps.length) {
      stepsRoot.innerHTML = steps
        .map(
          (st, idx) => `
        <button type="button" class="async-btn ${idx === curIdx ? "is-active" : ""}" data-as="${idx}" role="tab" aria-selected="${idx === curIdx}">
          <span class="async-id">${esc(st.phase_id)} · ${esc(st.period_approx || "")}</span>
          <span class="async-lbl">${esc(st.phase_label)}</span>
        </button>`
        )
        .join("");
    }

    function patchAsync(idx) {
      if (!steps.length) return;
      curIdx = (idx + steps.length) % steps.length;
      const cur = steps[curIdx];
      $$(".async-btn", stepsRoot).forEach((b, i) => {
        const on = i === curIdx;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", String(on));
      });
      const band = byId("h03-svg-active-band");
      const bc = bandCoords[curIdx] || bandCoords[0];
      if (band && bc) {
        band.setAttribute("x", String(bc.x));
        band.setAttribute("width", String(bc.w));
      }
      if (detailRoot) {
        detailRoot.innerHTML = `
          <h3>${esc(cur.phase_id)} — ${esc(cur.phase_label)}</h3>
          <div class="async-meta">${esc(cur.period_approx || "")}</div>
          <dl class="async-kv">
            ${cur.spatial_state ? `<div><dt>空间处境</dt><dd>${esc(cur.spatial_state)}</dd></div>` : ""}
            ${cur.digital_state ? `<div><dt>媒介与心理状态</dt><dd>${esc(cur.digital_state)}</dd></div>` : ""}
            ${cur.asynchrony_mechanism ? `<div><dt>时间错位机制</dt><dd>${esc(cur.asynchrony_mechanism)}</dd></div>` : ""}
            ${cur.primary_anchor ? `<div><dt>一手证言锚点</dt><dd>${esc(cur.primary_anchor)}</dd></div>` : ""}
          </dl>
          <div class="lex-stepper">
            <button type="button" class="chip-btn" data-h03-step="-1">← 上一阶段</button>
            <span class="pager-info">${curIdx + 1} / ${steps.length}</span>
            <button type="button" class="chip-btn" data-h03-step="1">下一阶段 →</button>
          </div>`;
        $$("[data-h03-step]", detailRoot).forEach((b) =>
          b.addEventListener("click", () => patchAsync(curIdx + Number(b.dataset.h03Step)))
        );
      }
    }

    if (stepsRoot) {
      $$(".async-btn", stepsRoot).forEach((b) => b.addEventListener("click", () => patchAsync(Number(b.dataset.as))));
      attachTablistKeys(stepsRoot, ".async-btn", (b) => patchAsync(Number(b.dataset.as)), "vertical");
    }
    if (svgRoot) {
      $$("[data-h03-zone]", svgRoot).forEach((g) => {
        const pick = () => patchAsync(Number(g.dataset.h03Zone));
        g.addEventListener("click", pick);
        g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
      });
    }
    patchAsync(curIdx);

    const oqRoot = $("#h03-open-question");
    if (oqRoot && d.critical_balance) {
      const cb = d.critical_balance;
      const spec = cb.affective_spectrum_migration || {};
      oqRoot.innerHTML = `
        <p>${esc(cb.central_question)}</p>
        <footer>
          ${esc((cb.defense_of_natural_life_stage_transition && cb.defense_of_natural_life_stage_transition.argument) || "")}
          ${spec.from_mode ? ` 从「${esc(spec.from_mode)}」转向「${esc(spec.to_mode || "")}」，本就不是背叛，而是时间把快乐换成了另一种形状。` : ""}
        </footer>`;
    }
  }

  /* ---------- 7. Hall 04 — Japanese Linguistics Microscope ---------- */
  function initHall04() {
    const d = DATA.hall_04_linguistics;
    if (!d) return;

    const ps = d.phonetic_summary || {};
    const ortho = ps.global_orthography || {};
    const phon = ps.global_phonetics || {};
    const stripRoot = $("#h04-phonetic-strip");
    if (stripRoot) {
      stripRoot.innerHTML = `
        <div class="ph-cell"><div class="ph-val mono">${esc(phon.total_morae || 520)} 摩拉</div><div class="ph-desc">31 行 / 11 节；L18 达 31 摩拉最密，汉字占 ${esc(ortho.kanji_pct_of_lexical || 33.97)}%</div></div>
        <div class="ph-cell"><div class="ph-val">が 9 : 1 は</div><div class="ph-desc">高频主格「が」直刺现象本身；全曲 0 句号、0 祈使句</div></div>
        <div class="ph-cell"><div class="ph-val mono">/p/ × 3</div><div class="ph-desc">全曲唯一 3 次清双唇爆破音全部落在「潔癖」与「完璧」</div></div>
        <div class="ph-cell"><div class="ph-val mono">L17 ≡ L31</div><div class="ph-desc">「不完全だから」8 摩拉元音骨架跨越前后半曲完全镜像</div></div>`;
    }

    const lex = d.lexicon || [];
    const nuances = d.translation_nuances || [];
    const wallRoot = $("#h04-lexicon-wall");
    const inspRoot = $("#h04-lexicon-inspector");
    let curLex = 0;

    function findTranslationMatch(word) {
      return nuances.find((n) => n.source_jp && n.source_jp.includes(word));
    }

    if (wallRoot && lex.length) {
      wallRoot.innerHTML = lex
        .map(
          (w, idx) => `
        <button type="button" class="lex-btn ${idx === 0 ? "is-active" : ""}" data-lx="${idx}" role="tab" aria-selected="${idx === 0}">
          <span lang="ja">${esc(w.word)}</span>
          <small>×${esc(w.count || (w.lines ? w.lines.length : 1))}</small>
        </button>`
        )
        .join("");
    }

    function patchLex(idx) {
      if (!lex.length || !inspRoot) return;
      curLex = (idx + lex.length) % lex.length;
      const cur = lex[curLex];
      $$(".lex-btn", wallRoot).forEach((b, i) => {
        const on = i === curLex;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", String(on));
      });

      const trMatch = findTranslationMatch(cur.word);
      const tensions = cur.tensions || {};
      const opposed = tensions.opposed_to || [];
      const allied = tensions.allied_or_complicit_with || [];

      let trHtml = "";
      if (trMatch && trMatch.chinese_options) {
        const opts = trMatch.chinese_options;
        trHtml = `
          <div class="lex-section">
            <strong>中文多版对照译法与流失警报（${esc(trMatch.source_jp)}）</strong>
            <div>直译：${esc(opts.literal || "")} ／ 语境译：${esc(opts.contextual || "")} ／ 文学译：${esc(opts.literary || "")}</div>
            <div style="margin-top:0.4rem;color:var(--accent-oedo);">翻译流失缝隙：${esc(trMatch.lost_nuances || "")}</div>
          </div>`;
      } else if (cur.translation_loss) {
        trHtml = `<div class="lex-section"><strong>翻译流失缝隙</strong><div>${esc(cur.translation_loss)}</div></div>`;
      }

      inspRoot.innerHTML = `
        <div class="lex-head">
          <div><h3 lang="ja">${esc(cur.word)}<span class="lex-reading">${esc(cur.reading)}</span></h3></div>
          <div class="mono" style="font-size:0.78rem;color:var(--ink-muted);">${esc(cur.morae)} 摩拉 · 出现于 ${esc((cur.lines || []).join(", "))}</div>
        </div>
        <div class="lex-meta-line">词性：${esc(cur.pos)} ｜ 语种层：${esc(cur.stratum)} ｜ 语义场：${esc((cur.semantic_field || []).join(" / "))}</div>
        <div class="lex-section"><strong>日语母语语感与词汇肌理</strong><div lang="ja">${esc(cur.ja_nuance)}</div></div>
        <div class="lex-section"><strong>在《綺麗事》全曲中的语法与情感职能</strong><div>${esc(cur.song_role)}</div></div>
        ${trHtml}
        <div class="lex-tensions">
          ${opposed.length ? `<div><strong style="display:inline;color:var(--accent-oedo);">对立词网：</strong>${esc(opposed.join(" · "))}</div>` : ""}
          ${allied.length ? `<div><strong style="display:inline;color:var(--accent-teal);">共谋词网：</strong>${esc(allied.join(" · "))}</div>` : ""}
        </div>
        <div class="lex-stepper">
          <button type="button" class="chip-btn" data-lx-step="-1">← 上一词</button>
          <span class="pager-info">${curLex + 1} / ${lex.length}</span>
          <button type="button" class="chip-btn" data-lx-step="1">下一词 →</button>
        </div>`;

      $$("[data-lx-step]", inspRoot).forEach((b) =>
        b.addEventListener("click", () => patchLex(curLex + Number(b.dataset.lxStep)))
      );
    }

    if (wallRoot) {
      $$(".lex-btn", wallRoot).forEach((b) => b.addEventListener("click", () => patchLex(Number(b.dataset.lx))));
      attachTablistKeys(wallRoot, ".lex-btn", (b) => patchLex(Number(b.dataset.lx)), "both");
    }
    patchLex(0);

    const triadRoot = $("#h04-speech-acts");
    const acts = (d.speech_acts_triad && d.speech_acts_triad.acts) || [];
    if (triadRoot && acts.length) {
      triadRoot.innerHTML = acts
        .map(
          (a) => `
        <div class="triad-col">
          <h4 class="triad-verb" lang="ja">${esc(a.verb)} <span style="font-size:0.84rem;color:var(--ink-muted);font-weight:400;">(${esc(a.reading)} · ${(a.occurrences || []).length}×)</span></h4>
          <p class="mono" style="font-size:0.76rem;color:var(--ink-muted);">${esc((a.occurrences || []).join(", "))} · ${esc(a.collocation || "")}</p>
          <p><strong>身体力学：</strong>${esc(a.bodily_mechanics || "")}</p>
          <p><strong>语用与伦理转折：</strong>${esc(a.pragmatic_and_ethical_role || a.truth_relation || a.ethical_consequence || "")}</p>
        </div>`
        )
        .join("");
    }

    controllers.hall04 = { selectWord: (i) => patchLex(i) };
  }

  /* ---------- 8. Hall 05 — Addressee Models (Sticky Switcher + Diff Bar + Fixed Labels) ---------- */
  function initHall05() {
    const d = DATA.hall_05_addressee;
    if (!d) return;

    const models = d.models || [];
    const slots = d.line_slots || [];
    const swRoot = $("#h05-model-switcher");
    const diffBarRoot = byId("h05-diff-bar");
    const briefRoot = $("#h05-model-brief");
    const slotsRoot = $("#h05-slots-list");
    let activeCode = models[0] ? models[0].id : "A";
    let prevCode = null;
    let onlyChanged = false;

    const shortTitles = {
      A: "辞梦旧友",
      B: "听众世人",
      C: "过去自己",
      D: "未来自己",
      E: "偶像私人",
      F: "双刃反身",
      G: "多视角漂移",
    };

    if (swRoot && models.length) {
      swRoot.innerHTML = models
        .map(
          (m) => `
        <button type="button" class="model-tab ${m.id === activeCode ? "is-active" : ""}" data-mc="${esc(m.id)}" role="tab" aria-selected="${m.id === activeCode}">
          <span class="m-code">模型 ${esc(m.id)}</span>
          <span class="m-short">${esc(shortTitles[m.id] || m.name_zh.slice(0, 6))}</span>
        </button>`
        )
        .join("");
    }

    function patchModels(nextCode, recordPrev = true) {
      if (!briefRoot || !slotsRoot || !models.length) return;
      if (recordPrev && nextCode !== activeCode) prevCode = activeCode;
      activeCode = nextCode;

      $$(".model-tab", swRoot).forEach((b) => {
        const on = b.dataset.mc === activeCode;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", String(on));
      });

      const cur = models.find((m) => m.id === activeCode) || models[0];
      const refs = cur.core_referents || {};
      const refLabels = [
        ["speaker_boku", "「僕」"],
        ["addressee_kimi", "「君」"],
        ["sono_kuchi", "「その口」"],
        ["sono_kao", "「その顔」"],
        ["jibun_L06", "「自分」(L06)"],
        ["konna_koe_L12_L26", "「こんな声」"],
        ["utaou_L30", "「歌おう」(L30)"],
      ];

      briefRoot.innerHTML = `
        <h3>模型 ${esc(cur.id)} · ${esc(cur.name_zh)}</h3>
        <p>${esc(cur.one_line_thesis)}</p>
        <dl class="ref-list">
          ${refLabels.filter(([k]) => refs[k]).map(([k, lbl]) => `<div><dt>${lbl}</dt><dd>${esc(refs[k])}</dd></div>`).join("")}
        </dl>
        ${cur.friction_lines && cur.friction_lines.length ? `<p style="margin-top:0.85rem;padding-top:0.75rem;border-top:1px dashed var(--rule-hairline);font-size:0.81rem;color:var(--accent-oedo);"><strong>核心摩擦点：</strong>${esc(cur.friction_lines.join("、"))}</p>` : ""}`;

      const enriched = slots.map((sl) => {
        const mm = (sl.model_mappings && sl.model_mappings[activeCode]) || {};
        const prevMm = prevCode && sl.model_mappings ? sl.model_mappings[prevCode] : null;
        const fm = fitMeta(mm.fit);
        const prevFm = prevMm ? fitMeta(prevMm.fit) : null;
        const fitChanged = Boolean(prevFm && prevFm.zh !== fm.zh);
        return { sl, mm, fm, prevFm, fitChanged };
      });
      const changedCount = enriched.filter((x) => x.fitChanged).length;
      const shown = onlyChanged && prevCode ? enriched.filter((x) => x.fitChanged) : enriched;

      if (diffBarRoot) {
        diffBarRoot.innerHTML = prevCode
          ? `<span>对比模型 <strong>${esc(prevCode)} → ${esc(activeCode)}</strong>：共 <strong>${changedCount}</strong> 处契合度发生翻转</span>
             ${changedCount ? `<button type="button" class="chip-btn ${onlyChanged ? "is-active" : ""}" id="h05-only-changed">${onlyChanged ? "显示全部 13 行" : `仅看 ${changedCount} 处变动行`}</button>` : ""}`
          : `<span>切换上方模型 A–G，系统将自动高亮契合度发生翻转的诗句槽位</span>`;
        $("#h05-only-changed", diffBarRoot)?.addEventListener("click", () => {
          onlyChanged = !onlyChanged;
          patchModels(activeCode, false);
        });
      }

      slotsRoot.innerHTML = shown
        .map(
          ({ sl, mm, fm, prevFm, fitChanged }) => `
        <div class="slot-row ${fitChanged ? "is-changed" : ""}">
          <div class="slot-id">${esc(sl.line_id)}</div>
          <div class="slot-cue" lang="ja">${esc(sl.cue)}</div>
          <div class="fit-tag ${fm.cls}">${fm.zh}</div>
          <div>
            <div>${esc(mm.reading_zh || sl.modality || "")}${fitChanged ? `<span class="slot-diff-badge">原：${esc(prevFm.zh)}</span>` : ""}</div>
            ${mm.target_or_patient ? `<div style="font-size:0.78rem;color:var(--ink-muted);margin-top:0.18rem;">指向：${esc(mm.target_or_patient)}</div>` : ""}
          </div>
        </div>`
        )
        .join("");
    }

    if (swRoot) {
      $$(".model-tab", swRoot).forEach((b) => b.addEventListener("click", () => { onlyChanged = false; patchModels(b.dataset.mc, true); }));
      attachTablistKeys(swRoot, ".model-tab", (b) => { onlyChanged = false; patchModels(b.dataset.mc, true); }, "horizontal");
    }
    patchModels(activeCode, false);

    const hingeRoot = $("#h05-chorus-hinge");
    if (hingeRoot && d.chorus_shift) {
      hingeRoot.innerHTML = `
        <div class="hinge-side">
          <h4 lang="ja">L11：…僕の事を曇らせる</h4>
          <p>第一副歌（1:08）：他者放弃的脸，首先使「我（僕）」的世界蒙上阴霾。</p>
        </div>
        <div class="hinge-arrow">11 摩拉等长最小对立对<br><span style="font-size:0.74rem;color:var(--ink-muted);">ぼく → きみ ／ くもら → くるし</span></div>
        <div class="hinge-side">
          <h4 lang="ja">L25：…君の事を苦しめる</h4>
          <p>终段副歌（2:59）：相同节奏槽位中，受力对象翻转回「你（君）」——那张放弃的脸最终折磨放弃者自己。</p>
        </div>`;
    }

    controllers.hall05 = {
      selectModel: (code) => {
        onlyChanged = false;
        patchModels(code, true);
      },
    };
  }

  /* ---------- 9. MV Flagship 5-Tab Workbench ---------- */
  function initHallMV() {
    const mv = DATA.hall_mv;
    if (!mv) return;
    const assets = mv.assets || {};

    const tabsBar = byId("mv-workbench-tabs");
    const panels = MV_TAB_ORDER.map((id) => byId(id)).filter(Boolean);
    let stopMetaTimer = () => {};

    function setMvTab(rawTabId, { updateHash = true } = {}) {
      const panelId = MV_ALIAS_TO_PANEL[rawTabId] || "mv-microscope";
      if (panelId !== "mv-eyes-personas") stopMetaTimer();
      appState.activeMvTab = panelId;

      if (tabsBar) {
        $$(".mv-tab", tabsBar).forEach((b) => {
          const on = b.dataset.mvTab === panelId;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", String(on));
          if (on) b.scrollIntoView({ inline: "center", block: "nearest" });
        });
      }
      panels.forEach((p) => {
        p.classList.toggle("is-active-panel", p.id === panelId);
      });
      if (updateHash && appState.activeHall === "hall-mv") {
        try { history.replaceState(null, "", "#" + panelId); } catch (_) { /* ignore */ }
      }
      window.requestAnimationFrame(updateScrollProgress);
    }

    if (tabsBar) {
      $$(".mv-tab", tabsBar).forEach((b) => b.addEventListener("click", () => setMvTab(b.dataset.mvTab, { updateHash: true })));
      attachTablistKeys(tabsBar, ".mv-tab", (b) => setMvTab(b.dataset.mvTab, { updateHash: true }), "horizontal");
    }

    panels.forEach((panel, i) => {
      if (i >= panels.length - 1) return;
      const nextId = panels[i + 1].id;
      const nextMeta = MV_TAB_META[nextId];
      if (!nextMeta) return;
      const bar = document.createElement("div");
      bar.className = "mv-stepper-row";
      bar.style.justifyContent = "flex-end";
      bar.innerHTML = `<button type="button" class="dark-tab">继续下一工作台：${esc(nextMeta.num)} · ${esc(nextMeta.label)} →</button>`;
      panel.appendChild(bar);
      bar.querySelector("button").addEventListener("click", () => {
        setMvTab(nextId, { updateHash: true });
        window.scrollTo({ top: 0, behavior: "instant" });
      });
    });

    /* 1. 1080p Visual Microscope */
    const msRoot = $("#mv-microscope-root");
    const specs = mv.microscope || [];
    let msIdx = Math.min(5, Math.max(0, specs.length - 1));
    let msMode = "crop";

    function buildMsVariants(sp) {
      const a = (assets.microscope && assets.microscope[sp.id]) || {};
      const vars = [];
      if (a.crop) vars.push({ key: "crop", label: "1:1 局部微距", src: a.crop });
      if (a.full) vars.push({ key: "full", label: "1080p 全画幅", src: a.full });
      if (a.pair_crop) vars.push({ key: "pair_crop", label: "对照微距", src: a.pair_crop });
      if (a.pair_full) vars.push({ key: "pair_full", label: "对照全画幅", src: a.pair_full });
      if (a.crop && a.pair_crop) vars.push({ key: "compare", label: "双帧并排对比", src: a.crop, pairSrc: a.pair_crop });
      else if (a.full && a.pair_full) vars.push({ key: "compare", label: "双帧并排对比", src: a.full, pairSrc: a.pair_full });
      return vars;
    }

    let patchMicroscope = () => {};
    if (msRoot && specs.length) {
      msRoot.innerHTML = `
        <div class="mv-ms-list" id="mv-ms-list" role="tablist" aria-label="16 组 1080p 显微镜标本">
          ${specs
            .map(
              (sp, i) => `
            <button type="button" class="mv-ms-btn ${i === msIdx ? "is-active" : ""}" data-ms="${i}" role="tab" aria-selected="${i === msIdx}">
              <span class="ms-tc">${esc(sp.timecode)}</span>
              <span class="ms-ttl">${esc(sp.id)} · ${esc(sp.title)}</span>
            </button>`
            )
            .join("")}
        </div>
        <div class="mv-ms-viewer">
          <div class="mv-ms-toolbar">
            <div>
              <strong id="mv-ms-title" style="font-family:var(--font-serif);font-size:1.08rem;color:var(--dark-ink);"></strong>
              <span class="mono" id="mv-ms-tc" style="margin-left:0.55rem;font-size:0.77rem;color:var(--dark-gold);"></span>
            </div>
            <div id="mv-ms-modebar" style="display:flex;flex-wrap:wrap;gap:0.35rem;"></div>
          </div>
          <div class="mv-ms-stage img-zoomable" id="mv-ms-stage" role="button" tabindex="0" aria-label="点击全屏高清灯箱放大检视">
            <img id="mv-ms-img" alt="">
            <img id="mv-ms-pair-img" alt="" hidden>
            <span class="still-zoom-badge" aria-hidden="true">${ZOOM_ICON_SVG}</span>
          </div>
          <div class="mv-ms-caption" id="mv-ms-caption"></div>
          <div class="mv-stepper-row">
            <div style="display:flex;gap:0.4rem;align-items:center;">
              <button type="button" class="dark-tab" id="mv-ms-prev">← 上一组</button>
              <span class="mono" id="mv-ms-counter" style="font-size:0.78rem;color:var(--dark-muted);"></span>
              <button type="button" class="dark-tab" id="mv-ms-next">下一组 →</button>
            </div>
            <button type="button" class="dark-tab" id="mv-ms-zoom">全屏灯箱缩放 ⤢</button>
          </div>
        </div>`;

      const listEl = $("#mv-ms-list", msRoot);
      const titleEl = $("#mv-ms-title", msRoot);
      const tcEl = $("#mv-ms-tc", msRoot);
      const counterEl = $("#mv-ms-counter", msRoot);
      const modeBar = $("#mv-ms-modebar", msRoot);
      const stageEl = $("#mv-ms-stage", msRoot);
      const imgEl = $("#mv-ms-img", msRoot);
      const pairImgEl = $("#mv-ms-pair-img", msRoot);
      const capEl = $("#mv-ms-caption", msRoot);

      patchMicroscope = (nextIdx, nextMode = null, scrollList = true) => {
        msIdx = (nextIdx + specs.length) % specs.length;
        const cur = specs[msIdx];
        const vars = buildMsVariants(cur);
        if (nextMode) msMode = nextMode;
        if (!vars.some((v) => v.key === msMode)) msMode = vars[0] ? vars[0].key : "crop";
        const activeVar = vars.find((v) => v.key === msMode) || vars[0];

        // Local toggle ONLY — never rebuilds listEl, preserving scrollTop & focus!
        $$(".mv-ms-btn", listEl).forEach((b, i) => {
          const on = i === msIdx;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", String(on));
          if (on && scrollList) b.scrollIntoView({ block: "nearest" });
        });

        titleEl.textContent = `${cur.id} · ${cur.title}`;
        tcEl.textContent = cur.timecode;
        counterEl.textContent = `${msIdx + 1} / ${specs.length}`;

        modeBar.innerHTML = vars
          .map((v) => `<button type="button" class="dark-tab ${v.key === msMode ? "is-active" : ""}" data-msmode="${esc(v.key)}" style="padding:0.3rem 0.62rem;font-size:0.76rem;">${esc(v.label)}</button>`)
          .join("");
        $$("[data-msmode]", modeBar).forEach((b) => b.addEventListener("click", () => patchMicroscope(msIdx, b.dataset.msmode, false)));

        const isCompare = Boolean(activeVar && activeVar.pairSrc);
        stageEl.classList.toggle("is-compare", isCompare);
        if (activeVar) {
          imgEl.src = activeVar.src;
          imgEl.alt = cur.title;
          if (activeVar.pairSrc) {
            pairImgEl.src = activeVar.pairSrc;
            pairImgEl.alt = cur.title + " 对照帧";
            pairImgEl.hidden = false;
          } else {
            pairImgEl.hidden = true;
          }
        }

        capEl.innerHTML = `
          <div><strong>像素级直接实证：</strong>${esc(cur.pixel_evidence)}</div>
          ${cur.lyric_audio_sync ? `<div class="cap-row"><strong>声画对位（+34.94s）：</strong>${esc(cur.lyric_audio_sync)}</div>` : ""}
          ${cur.symbolic_reading ? `<div class="cap-row"><strong>符号阐释与意图边界：</strong>${esc(cur.symbolic_reading)}</div>` : ""}
          ${cur.competing_reading ? `<div class="cap-row" style="color:var(--dark-muted);"><strong>竞争性审慎提醒：</strong>${esc(cur.competing_reading)}</div>` : ""}`;
      };

      const openMsLightbox = (trigger) => {
        const items = specs.map((sp) => {
          const vars = buildMsVariants(sp);
          return {
            src: (vars[0] && vars[0].src) || "",
            title: `${sp.id} · ${sp.title}`,
            meta: `${sp.timecode} · ${sp.pixel_evidence}`,
            variants: vars,
            activeVariant: sp.id === specs[msIdx].id ? msMode : (vars[0] && vars[0].key) || "crop",
          };
        });
        window.__openLightbox({ items, index: msIdx, triggerEl: trigger, onSync: (i) => patchMicroscope(i, null, true) });
      };

      $$(".mv-ms-btn", listEl).forEach((b) => b.addEventListener("click", () => patchMicroscope(Number(b.dataset.ms), "crop", false)));
      attachTablistKeys(listEl, ".mv-ms-btn", (b) => patchMicroscope(Number(b.dataset.ms), "crop", true), "vertical");
      $("#mv-ms-prev", msRoot).addEventListener("click", () => patchMicroscope(msIdx - 1, "crop", true));
      $("#mv-ms-next", msRoot).addEventListener("click", () => patchMicroscope(msIdx + 1, "crop", true));
      $("#mv-ms-zoom", msRoot).addEventListener("click", (e) => openMsLightbox(e.currentTarget));
      stageEl.addEventListener("click", () => openMsLightbox(stageEl));
      stageEl.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openMsLightbox(stageEl); } });

      patchMicroscope(msIdx, "crop", false);
    }

    /* 2. Interactive CRT Memory Wall */
    const crtRoot = $("#mv-crt-root");
    const walls = mv.crt_walls || {};
    const introCells = (walls.intro_wall && walls.intro_wall.cells) || [];
    const outroCells = (walls.outro_wall && walls.outro_wall.cells) || [];
    const comp = walls.wall_comparison || {};

    const uniqueMasters = [];
    const masterMap = new Map();
    [
      ...introCells.map((c) => ({ cell: c, wall: "intro_wall" })),
      ...outroCells.map((c) => ({ cell: c, wall: "outro_wall" })),
    ].forEach(({ cell, wall }) => {
      if (!masterMap.has(cell.master_id)) {
        const entry = { master_id: cell.master_id, primaryWall: wall, primaryCell: cell, occurrences: [] };
        masterMap.set(cell.master_id, entry);
        uniqueMasters.push(entry);
      }
      masterMap.get(cell.master_id).occurrences.push({ wall, cell });
    });
    uniqueMasters.sort((a, b) => a.master_id.localeCompare(b.master_id, undefined, { numeric: true }));

    let curWallKey = "intro_wall";
    let showBoxes = true;
    let curCellId = introCells[0] ? introCells[0].cell_id : "I-R1C1";
    let stepByUnique = true;
    let selectCrtMaster = () => {};

    if (crtRoot && introCells.length) {
      crtRoot.innerHTML = `
        <div class="mv-crt-controls">
          <div style="display:flex;flex-wrap:wrap;gap:0.4rem;" role="tablist" aria-label="切换序幕或终幕 CRT 墙">
            <button type="button" class="dark-tab is-active" data-wall="intro_wall" role="tab" aria-selected="true">序幕 CRT 墙 (00:49 · 28 格)</button>
            <button type="button" class="dark-tab" data-wall="outro_wall" role="tab" aria-selected="false">终幕 CRT 墙 (04:07 · 28 格)</button>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:0.35rem;align-items:center;">
            <button type="button" class="dark-tab is-active" id="crt-toggle-boxes" style="padding:0.32rem 0.65rem;font-size:0.76rem;">隐藏热点框</button>
            <button type="button" class="dark-tab" id="crt-step-mode" style="padding:0.32rem 0.65rem;font-size:0.76rem;">步进：35 唯一画</button>
            <button type="button" class="dark-tab" id="crt-prev" style="padding:0.32rem 0.58rem;font-size:0.76rem;" aria-label="上一幅">←</button>
            <span class="mono" id="crt-step-counter" style="font-size:0.76rem;color:var(--dark-gold);">1/35</span>
            <button type="button" class="dark-tab" id="crt-next" style="padding:0.32rem 0.58rem;font-size:0.76rem;" aria-label="下一幅">→</button>
          </div>
        </div>

        <div class="mv-crt-grid">
          <div>
            <div class="mv-crt-canvas" id="mv-crt-canvas">
              <img id="mv-crt-wall-img" alt="CRT 记忆电视墙基准帧">
              <div id="mv-crt-hotspots"></div>
              <button type="button" class="still-zoom-badge" id="crt-wall-zoom" aria-label="全屏放大整面 CRT 墙" style="cursor:pointer;z-index:8;">${ZOOM_ICON_SVG}</button>
            </div>
            <div class="crt-unique-strip" id="crt-unique-strip" role="tablist" aria-label="全部 35 幅唯一手绘记忆画快选带">
              ${uniqueMasters
                .map((m) => `<button type="button" class="crt-unique-btn" data-master="${esc(m.master_id)}" title="${esc(m.master_id)} · ${esc(m.primaryCell.title_zh)}">${esc(m.master_id)}</button>`)
                .join("")}
            </div>
            <p style="margin:0.65rem 0 0;font-size:0.81rem;color:var(--dark-muted);">
              全片 35 幅手绘记忆（U01–U35）以 7×7 循环带编排，序幕末行 I-R4 与终幕首行 O-R1 完全重合（17 画双墙重现），点上方 U01–U35 可跨墙直达任意画作；支持方向键四向漫游。${esc((comp.palindrome_3d_mechanics && comp.palindrome_3d_mechanics.spatial_meaning) || "")}
            </p>
          </div>

          <aside class="mv-crt-inspector" id="mv-crt-inspector" aria-live="polite"></aside>
        </div>`;

      const wallImg = $("#mv-crt-wall-img", crtRoot);
      const hotspotsBox = $("#mv-crt-hotspots", crtRoot);
      const uniqueStrip = $("#crt-unique-strip", crtRoot);
      const inspector = $("#mv-crt-inspector", crtRoot);
      const boxesBtn = $("#crt-toggle-boxes", crtRoot);
      const stepModeBtn = $("#crt-step-mode", crtRoot);
      const stepCounter = $("#crt-step-counter", crtRoot);

      const getCellsFor = (wk) => (wk === "outro_wall" ? outroCells : introCells);

      function rebuildHotspotsForWall() {
        const wAssets = (assets.crt_walls && assets.crt_walls[curWallKey]) || {};
        if (wAssets.full && wallImg.getAttribute("src") !== wAssets.full) {
          wallImg.src = wAssets.full;
        }
        const cells = getCellsFor(curWallKey);
        hotspotsBox.innerHTML = cells
          .map(
            (c) => `
          <button type="button" class="crt-hotspot ${c.cell_id === curCellId ? "is-active" : ""}"
            data-cid="${esc(c.cell_id)}" data-row="${c.row}" data-col="${c.col}"
            title="${esc(c.master_id)} · ${esc(c.title_zh)}"
            aria-label="${esc(c.cell_id)} ${esc(c.master_id)} ${esc(c.title_zh)}"
            style="left:${c.x_pct}%;top:${c.y_pct}%;width:${c.w_pct}%;height:${c.h_pct}%;">
            <span>${esc(c.master_id)}</span>
          </button>`
          )
          .join("");
        hotspotsBox.hidden = !showBoxes;

        $$(".crt-hotspot", hotspotsBox).forEach((b) => {
          b.addEventListener("click", () => {
            curCellId = b.dataset.cid;
            patchCrtSelection(true);
          });
        });
      }

      function patchCrtSelection(scrollChip = true) {
        const cells = getCellsFor(curWallKey);
        const curCell = cells.find((c) => c.cell_id === curCellId) || cells[0];
        if (!curCell) return;
        curCellId = curCell.cell_id;

        $$("[data-wall]", crtRoot).forEach((b) => {
          const on = b.dataset.wall === curWallKey;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", String(on));
        });
        $$(".crt-hotspot", hotspotsBox).forEach((b) => b.classList.toggle("is-active", b.dataset.cid === curCellId));
        $$(".crt-unique-btn", uniqueStrip).forEach((b) => {
          const on = b.dataset.master === curCell.master_id;
          b.classList.toggle("is-active", on);
          if (on && scrollChip) b.scrollIntoView({ inline: "center", block: "nearest" });
        });

        const uIdx = uniqueMasters.findIndex((m) => m.master_id === curCell.master_id);
        const cIdx = cells.findIndex((c) => c.cell_id === curCellId);
        stepCounter.textContent = stepByUnique ? `${uIdx + 1}/${uniqueMasters.length}` : `${cIdx + 1}/${cells.length}`;

        const wAssets = (assets.crt_walls && assets.crt_walls[curWallKey]) || {};
        const cellImg = (wAssets.cells && wAssets.cells[curCell.cell_id]) || "";
        const entry = masterMap.get(curCell.master_id);
        const alsoOn = entry && entry.occurrences.length > 1
          ? ` · 双墙共现 (${entry.occurrences.map((o) => o.cell.cell_id).join("/")})`
          : "";

        inspector.innerHTML = `
          <div class="mono" style="font-size:0.75rem;color:var(--dark-gold);margin-bottom:0.3rem;">${esc(curCell.cell_id)} · ${esc(curCell.master_id)} · ${esc(curCell.category || "")}${esc(alsoOn)}</div>
          <h4 style="margin:0 0 0.65rem;font-family:var(--font-serif);font-size:1.05rem;color:var(--dark-ink);">${esc(curCell.title_zh)}</h4>
          ${cellImg ? `<div class="img-zoomable" id="crt-insp-zoom" role="button" tabindex="0" aria-label="点击放大该格手绘原帧" style="position:relative;"><img src="${esc(cellImg)}" alt="${esc(curCell.title_zh)}"><span class="still-zoom-badge" aria-hidden="true">${ZOOM_ICON_SVG}</span></div>` : ""}
          <p style="margin:0 0 0.6rem;font-size:0.85rem;color:var(--dark-ink);line-height:1.68;"><strong>画面像素核验：</strong>${esc(curCell.visual_description)}</p>
          <p style="margin:0 0 0.55rem;font-size:0.83rem;color:var(--dark-muted);line-height:1.64;"><strong>生平与互文考据：</strong>${esc(curCell.biography_link)}</p>
          ${curCell.confidence_note ? `<p style="margin:0;font-size:0.77rem;color:var(--dark-sky);border-top:1px solid var(--dark-rule);padding-top:0.5rem;">审慎注记：${esc(curCell.confidence_note)}</p>` : ""}`;

        const zoomWrap = $("#crt-insp-zoom", inspector);
        if (zoomWrap) {
          const openCellLb = () => {
            const items = uniqueMasters.map((m) => {
              const wa = (assets.crt_walls && assets.crt_walls[m.primaryWall]) || {};
              return {
                src: (wa.cells && wa.cells[m.primaryCell.cell_id]) || wa.full || "",
                title: `${m.master_id} · ${m.primaryCell.title_zh}`,
                meta: `${m.primaryCell.cell_id} · ${m.primaryCell.visual_description}`,
              };
            });
            window.__openLightbox({ items, index: Math.max(0, uIdx), triggerEl: zoomWrap, onSync: (i) => selectCrtMaster(uniqueMasters[i].master_id) });
          };
          zoomWrap.addEventListener("click", openCellLb);
          zoomWrap.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openCellLb(); } });
        }
      }

      selectCrtMaster = (masterId) => {
        const entry = masterMap.get(masterId);
        if (!entry) return;
        const pick = entry.occurrences.find((o) => o.wall === curWallKey) || entry.occurrences[0];
        const wallChanged = pick.wall !== curWallKey;
        curWallKey = pick.wall;
        curCellId = pick.cell.cell_id;
        if (wallChanged) rebuildHotspotsForWall();
        patchCrtSelection(true);
      };

      hotspotsBox.addEventListener("keydown", (e) => {
        const btn = e.target.closest(".crt-hotspot");
        if (!btn) return;
        let r = Number(btn.dataset.row);
        let c = Number(btn.dataset.col);
        if (e.key === "ArrowRight") c = c < 7 ? c + 1 : 1;
        else if (e.key === "ArrowLeft") c = c > 1 ? c - 1 : 7;
        else if (e.key === "ArrowDown") r = r < 4 ? r + 1 : 1;
        else if (e.key === "ArrowUp") r = r > 1 ? r - 1 : 4;
        else return;
        e.preventDefault();
        const nextBtn = hotspotsBox.querySelector(`.crt-hotspot[data-row="${r}"][data-col="${c}"]`);
        if (nextBtn) {
          nextBtn.focus();
          curCellId = nextBtn.dataset.cid;
          patchCrtSelection(true);
        }
      });

      $$("[data-wall]", crtRoot).forEach((b) =>
        b.addEventListener("click", () => {
          if (curWallKey === b.dataset.wall) return;
          curWallKey = b.dataset.wall;
          curCellId = curWallKey === "outro_wall" ? "O-R2C4" : "I-R1C1";
          rebuildHotspotsForWall();
          patchCrtSelection(true);
        })
      );

      boxesBtn.addEventListener("click", () => {
        showBoxes = !showBoxes;
        hotspotsBox.hidden = !showBoxes;
        boxesBtn.classList.toggle("is-active", showBoxes);
        boxesBtn.textContent = showBoxes ? "隐藏热点框" : "显示热点框";
      });
      stepModeBtn.addEventListener("click", () => {
        stepByUnique = !stepByUnique;
        stepModeBtn.textContent = stepByUnique ? "步进：35 唯一画" : "步进：当前墙 28 格";
        patchCrtSelection(false);
      });

      const stepCrt = (delta) => {
        const cells = getCellsFor(curWallKey);
        if (stepByUnique) {
          const curCell = cells.find((c) => c.cell_id === curCellId) || cells[0];
          const uIdx = uniqueMasters.findIndex((m) => m.master_id === curCell.master_id);
          selectCrtMaster(uniqueMasters[(uIdx + delta + uniqueMasters.length) % uniqueMasters.length].master_id);
        } else {
          const cIdx = cells.findIndex((c) => c.cell_id === curCellId);
          curCellId = cells[(cIdx + delta + cells.length) % cells.length].cell_id;
          patchCrtSelection(true);
        }
      };
      $("#crt-prev", crtRoot).addEventListener("click", () => stepCrt(-1));
      $("#crt-next", crtRoot).addEventListener("click", () => stepCrt(1));
      $$(".crt-unique-btn", uniqueStrip).forEach((b) => b.addEventListener("click", () => selectCrtMaster(b.dataset.master)));
      attachTablistKeys(uniqueStrip, ".crt-unique-btn", (b) => selectCrtMaster(b.dataset.master), "horizontal");

      $("#crt-wall-zoom", crtRoot).addEventListener("click", (e) => {
        window.__openLightbox({
          items: [
            { src: assets.crt_walls?.intro_wall?.full || "", title: "序幕 CRT 记忆电视墙（00:49.47 · 28 格 · 暗熄前）", meta: "CloverWorks 美术团队全手绘 35 幅记忆画" },
            { src: assets.crt_walls?.outro_wall?.full || "", title: "终幕 CRT 记忆电视墙（04:07.33 · 28 格 · 重亮倒卷）", meta: "序幕末行 I-R4 与终幕首行 O-R1 完全锚定重合" },
          ],
          index: curWallKey === "outro_wall" ? 1 : 0,
          triggerEl: e.currentTarget,
        });
      });

      rebuildHotspotsForWall();
      patchCrtSelection(false);
    }

    /* 3A. Five Personas */
    const pRoot = $("#mv-personas-root");
    const personas = mv.personas || [];
    let p1Restored = false;

    if (pRoot && personas.length) {
      const pOpen = window.innerWidth > 720;
      pRoot.innerHTML = `
        <details class="mv-drawer" ${pOpen ? "open" : ""} style="margin-bottom:1.5rem;">
          <summary>五层星街人格肖像（P1 现代私服 ↔ P5 破晓和解 · 5 组原帧与 P1 星瞳复归切换）</summary>
          <div class="mv-drawer-body" style="padding-top:0.85rem;">
            <div class="mv-persona-grid" style="margin-bottom:0;">
              ${personas
                .map((p, idx) => {
                  const pa = (assets.personas && assets.personas[p.persona_id]) || {};
                  const isP1 = p.persona_id === "P1" && pa.restored;
                  return `
                  <article class="mv-persona-card">
                    ${pa.portrait ? `<div class="img-zoomable" data-p-zoom="${idx}" role="button" tabindex="0" aria-label="放大检视 ${esc(p.name_zh)}" style="position:relative;"><img ${isP1 ? 'id="mv-p1-img"' : ""} src="${esc(pa.portrait)}" alt="${esc(p.name_zh)}" loading="lazy"><span class="still-zoom-badge" aria-hidden="true">${ZOOM_ICON_SVG}</span></div>` : ""}
                    <div class="mv-persona-body">
                      <div class="mono" style="font-size:0.75rem;color:var(--dark-gold);">${esc(p.persona_id)} · ${esc(p.time_layer || "")}</div>
                      <h4>${esc(p.name_zh)}</h4>
                      <p class="is-clamped">${esc(p.costume_and_visual || p.appearance || p.narrative_role || "")}</p>
                      ${p.star_eye_status ? `<p style="color:var(--dark-sky);">星瞳：${esc(p.star_eye_status)}</p>` : ""}
                      ${isP1 ? `<button type="button" class="dark-tab" id="p1-toggle" style="margin-top:0.35rem;padding:0.28rem 0.55rem;font-size:0.75rem;">切换 04:14 星瞳复归态</button>` : ""}
                    </div>
                  </article>`;
                })
                .join("")}
            </div>
          </div>
        </details>`;

      const p1Btn = $("#p1-toggle", pRoot);
      const p1Img = $("#mv-p1-img", pRoot);
      if (p1Btn && p1Img) {
        p1Btn.addEventListener("click", () => {
          p1Restored = !p1Restored;
          p1Img.src = p1Restored ? assets.personas.P1.restored : assets.personas.P1.portrait;
          p1Btn.textContent = p1Restored ? "切回 00:37 失星态" : "切换 04:14 星瞳复归态";
          p1Btn.classList.toggle("is-active", p1Restored);
        });
      }

      $$("[data-p-zoom]", pRoot).forEach((el) => {
        const openP = () => {
          const items = personas.map((p) => {
            const pa = (assets.personas && assets.personas[p.persona_id]) || {};
            const vars = pa.restored
              ? [{ key: "base", label: "00:37 失星态", src: pa.portrait }, { key: "restored", label: "04:14 星瞳复归态", src: pa.restored }]
              : null;
            return {
              src: p.persona_id === "P1" && p1Restored ? pa.restored : pa.portrait,
              title: `${p.persona_id} · ${p.name_zh}`,
              meta: p.costume_and_visual || p.narrative_role || "",
              variants: vars,
              activeVariant: p.persona_id === "P1" && p1Restored ? "restored" : "base",
            };
          });
          window.__openLightbox({ items, index: Number(el.dataset.pZoom), triggerEl: el });
        };
        el.addEventListener("click", openP);
        el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openP(); } });
      });
    }

    /* 3B. Seven-Stage Star-Eye Arc (Responsive .mv-eye-detail-grid + crop/full!) */
    const eyRoot = $("#mv-stareyes-root");
    const eyes = mv.star_eye_arc || [];
    let eyIdx = Math.min(5, Math.max(0, eyes.length - 1));
    let eyMode = "crop";
    let patchEyes = () => {};

    if (eyRoot && eyes.length) {
      eyRoot.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.65rem;margin-bottom:0.75rem;">
          <h4 style="margin:0;font-family:var(--font-serif);font-size:1.05rem;color:var(--dark-gold);">五芒金星瞳七态弧光（支持微距眼部 / 全画幅语境切换）</h4>
          <div style="display:flex;flex-wrap:wrap;gap:0.35rem;align-items:center;">
            <button type="button" class="dark-tab is-active" id="ey-mode-crop" style="padding:0.28rem 0.6rem;font-size:0.76rem;">微距眼部</button>
            <button type="button" class="dark-tab" id="ey-mode-full" style="padding:0.28rem 0.6rem;font-size:0.76rem;">全画幅语境</button>
            <button type="button" class="dark-tab" id="ey-prev" style="padding:0.28rem 0.55rem;font-size:0.76rem;" aria-label="上一星瞳">←</button>
            <span class="mono" id="ey-counter" style="font-size:0.76rem;color:var(--dark-muted);"></span>
            <button type="button" class="dark-tab" id="ey-next" style="padding:0.28rem 0.55rem;font-size:0.76rem;" aria-label="下一星瞳">→</button>
          </div>
        </div>
        <div class="mv-eyes-strip" id="mv-eyes-strip" role="tablist" aria-label="星瞳七态">
          ${eyes
            .map((e, i) => {
              const ea = (assets.star_eyes && assets.star_eyes[e.id]) || {};
              return `
              <button type="button" class="mv-eye-card ${i === eyIdx ? "is-active" : ""}" data-ey="${i}" role="tab" aria-selected="${i === eyIdx}">
                ${ea.crop ? `<img src="${esc(ea.crop)}" alt="${esc(e.state_label)}" loading="lazy">` : ""}
                <span class="ey-tc">${esc(e.timecode)}</span>
                <span class="ey-lbl">${esc(e.state_label)}</span>
              </button>`;
            })
            .join("")}
        </div>
        <div class="dark-panel mv-eye-detail-grid" id="mv-eye-detail">
          <div class="mv-eye-detail-media img-zoomable" id="mv-eye-zoom" role="button" tabindex="0" aria-label="放大检视当前星瞳帧">
            <img id="mv-eye-img" alt="">
            <span class="still-zoom-badge" aria-hidden="true">${ZOOM_ICON_SVG}</span>
          </div>
          <div id="mv-eye-copy" style="min-width:0;"></div>
        </div>`;

      const stripEl = $("#mv-eyes-strip", eyRoot);
      const eyImg = $("#mv-eye-img", eyRoot);
      const eyCopy = $("#mv-eye-copy", eyRoot);
      const eyCounter = $("#ey-counter", eyRoot);
      const cropBtn = $("#ey-mode-crop", eyRoot);
      const fullBtn = $("#ey-mode-full", eyRoot);
      const zoomBox = $("#mv-eye-zoom", eyRoot);

      patchEyes = (idx, nextMode = null) => {
        eyIdx = (idx + eyes.length) % eyes.length;
        if (nextMode) eyMode = nextMode;
        const cur = eyes[eyIdx];
        const ca = (assets.star_eyes && assets.star_eyes[cur.id]) || {};
        const src = eyMode === "full" && ca.full ? ca.full : ca.crop || ca.full || "";

        $$(".mv-eye-card", stripEl).forEach((b, i) => {
          const on = i === eyIdx;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", String(on));
        });
        cropBtn.classList.toggle("is-active", eyMode === "crop");
        fullBtn.classList.toggle("is-active", eyMode === "full");
        eyCounter.textContent = `${eyIdx + 1}/${eyes.length}`;
        eyImg.src = src;
        eyImg.alt = cur.state_label;
        eyCopy.innerHTML = `
          <div class="mono" style="font-size:0.76rem;color:var(--dark-gold);">${esc(cur.id)} · ${esc(cur.timecode)} · ${esc(cur.persona)}</div>
          <h4 style="margin:0.3rem 0 0.45rem;font-family:var(--font-serif);font-size:1.08rem;color:var(--dark-ink);">${esc(cur.state_label)}</h4>
          <p style="margin:0 0 0.45rem;color:var(--dark-sky);">几何形态：${esc(cur.star_geometry)}</p>
          <p style="margin:0;color:var(--dark-ink);">${esc(cur.pixel_verification)}</p>`;
      };

      const openEyeLb = () => {
        const items = eyes.map((e) => {
          const ea = (assets.star_eyes && assets.star_eyes[e.id]) || {};
          return {
            src: ea.crop || ea.full || "",
            title: `${e.id} · ${e.state_label}`,
            meta: `${e.timecode} · ${e.pixel_verification}`,
            variants: ea.crop && ea.full ? [{ key: "crop", label: "微距眼部", src: ea.crop }, { key: "full", label: "全画幅语境", src: ea.full }] : null,
            activeVariant: eyMode,
          };
        });
        window.__openLightbox({ items, index: eyIdx, triggerEl: zoomBox, onSync: (i) => patchEyes(i) });
      };

      $$(".mv-eye-card", stripEl).forEach((b) => b.addEventListener("click", () => patchEyes(Number(b.dataset.ey))));
      attachTablistKeys(stripEl, ".mv-eye-card", (b) => patchEyes(Number(b.dataset.ey)), "horizontal");
      cropBtn.addEventListener("click", () => patchEyes(eyIdx, "crop"));
      fullBtn.addEventListener("click", () => patchEyes(eyIdx, "full"));
      $("#ey-prev", eyRoot).addEventListener("click", () => patchEyes(eyIdx - 1));
      $("#ey-next", eyRoot).addEventListener("click", () => patchEyes(eyIdx + 1));
      zoomBox.addEventListener("click", openEyeLb);
      zoomBox.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openEyeLb(); } });

      patchEyes(eyIdx, "crop");
    }

    /* 3C. 02:37 24fps Metamorphosis Stepper */
    const metaRoot = $("#mv-metamorphosis-root");
    const metas = mv.metamorphosis || [];
    let metaIdx = Math.min(2, Math.max(0, metas.length - 1));
    let metaCropMode = true;
    let metaTimer = null;
    let patchMeta = () => {};

    if (metaRoot && metas.length) {
      const openByDefault = window.innerWidth > 720;
      metaRoot.innerHTML = `
        <details class="mv-drawer" id="mv-meta-drawer" ${openByDefault ? "open" : ""} style="margin-top:1.4rem;">
          <summary>02:37 亚秒级 24fps 生物蜕变三连切步进器（茧 → 蝉蜕 → 残翅凤蝶 · 每镜 6 帧）</summary>
          <div class="mv-drawer-body" style="padding-top:0.85rem;">
            <div style="display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:center;gap:0.35rem;margin-bottom:0.85rem;">
              ${metas.map((m, i) => `<button type="button" class="dark-tab ${i === metaIdx ? "is-active" : ""}" data-mt="${i}" style="padding:0.28rem 0.6rem;font-size:0.76rem;">0${i + 1} · ${esc(m.exact_timecode)}</button>`).join("")}
              <button type="button" class="dark-tab" id="mt-mode" style="padding:0.28rem 0.6rem;font-size:0.76rem;">切换全画幅</button>
              <button type="button" class="dark-tab" id="mt-play" style="padding:0.28rem 0.6rem;font-size:0.76rem;">▶ 0.25s 循环演示</button>
            </div>
            <div class="mv-meta-grid">
              <div class="mv-meta-stage img-zoomable" id="mt-stage" role="button" tabindex="0" aria-label="放大检视蜕变原帧" style="position:relative;">
                <img id="mt-img" alt="">
                <span class="still-zoom-badge" aria-hidden="true">${ZOOM_ICON_SVG}</span>
              </div>
              <div id="mt-copy"></div>
            </div>
          </div>
        </details>`;

      const mtImg = $("#mt-img", metaRoot);
      const mtCopy = $("#mt-copy", metaRoot);
      const mtModeBtn = $("#mt-mode", metaRoot);
      const mtPlayBtn = $("#mt-play", metaRoot);
      const mtStage = $("#mt-stage", metaRoot);

      stopMetaTimer = () => {
        if (metaTimer) {
          clearInterval(metaTimer);
          metaTimer = null;
          mtPlayBtn.classList.remove("is-active");
          mtPlayBtn.textContent = "▶ 0.25s 循环演示";
        }
      };

      patchMeta = (idx) => {
        metaIdx = (idx + metas.length) % metas.length;
        const cur = metas[metaIdx];
        const ma = (assets.metamorphosis && assets.metamorphosis[cur.id]) || {};
        mtImg.src = (metaCropMode ? ma.crop || ma.full : ma.full || ma.crop) || "";
        mtImg.alt = cur.name_zh;
        $$("[data-mt]", metaRoot).forEach((b, i) => b.classList.toggle("is-active", i === metaIdx));
        mtModeBtn.textContent = metaCropMode ? "切换全画幅" : "切换 1:1 微距";
        mtCopy.innerHTML = `
          <div class="mono" style="font-size:0.76rem;color:var(--dark-gold);">${esc(cur.id)} · ${esc(cur.exact_timecode)} · ${esc(cur.hold_frame_range)}</div>
          <h4 style="margin:0.35rem 0 0.5rem;font-family:var(--font-serif);font-size:1.12rem;color:var(--dark-ink);">${esc(cur.name_zh)}</h4>
          <p style="margin:0 0 0.55rem;color:var(--dark-ink);font-size:0.87rem;">${esc(cur.pixel_evidence)}</p>
          ${cur.biological_and_thematic_meaning ? `<p style="margin:0;color:var(--dark-muted);font-size:0.84rem;">${esc(cur.biological_and_thematic_meaning)}</p>` : ""}`;
      };

      $$("[data-mt]", metaRoot).forEach((b) => b.addEventListener("click", () => { stopMetaTimer(); patchMeta(Number(b.dataset.mt)); }));
      mtModeBtn.addEventListener("click", () => { metaCropMode = !metaCropMode; patchMeta(metaIdx); });
      mtPlayBtn.addEventListener("click", () => {
        if (metaTimer) stopMetaTimer();
        else {
          mtPlayBtn.classList.add("is-active");
          mtPlayBtn.textContent = "❚❚ 停止循环";
          metaTimer = setInterval(() => patchMeta(metaIdx + 1), 250);
        }
      });

      const openMetaLb = () => {
        stopMetaTimer();
        const items = metas.map((m) => {
          const ma = (assets.metamorphosis && assets.metamorphosis[m.id]) || {};
          return {
            src: metaCropMode ? ma.crop || ma.full : ma.full || ma.crop,
            title: `${m.id} · ${m.name_zh}`,
            meta: `${m.exact_timecode} · ${m.pixel_evidence}`,
            variants: ma.crop && ma.full ? [{ key: "crop", label: "1:1 微距", src: ma.crop }, { key: "full", label: "全画幅", src: ma.full }] : null,
            activeVariant: metaCropMode ? "crop" : "full",
          };
        });
        window.__openLightbox({ items, index: metaIdx, triggerEl: mtStage, onSync: (i) => patchMeta(i) });
      };
      mtStage.addEventListener("click", openMetaLb);
      mtStage.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openMetaLb(); } });

      patchMeta(metaIdx);
    }

    /* 4. 296s Cinema Storyboard */
    const sbRoot = $("#mv-storyboard-root");
    const scenes = mv.scenes || [];
    const strip = mv.color_strip || [];
    const shots = mv.shots || [];
    const matchCuts = mv.match_cuts || [];
    let curScIdx = Math.min(5, Math.max(0, scenes.length - 1));
    let patchStoryboard = () => {};

    if (sbRoot && scenes.length) {
      const W = 940, H = 128;
      const cellW = strip.length ? W / strip.length : 6;
      const colorBars = strip
        .map((pt, i) => {
          const x = i * cellW;
          const lumaH = Math.max(10, Math.min(80, (Number(pt.luma || 50) / 255) * 80));
          return `<rect x="${x.toFixed(1)}" y="12" width="${(cellW + 0.6).toFixed(1)}" height="52" fill="${esc(pt.hex || "#565D5B")}"/>
                  <rect x="${x.toFixed(1)}" y="${(110 - lumaH * 0.42).toFixed(1)}" width="${Math.max(1.5, cellW - 0.5).toFixed(1)}" height="${(lumaH * 0.42).toFixed(1)}" fill="#E7E5DE" fill-opacity="0.52"/>`;
        })
        .join("");

      const sceneHitBands = scenes
        .map((sc, i) => {
          const x = ((Number(sc.start_sec || 0) / 296) * W).toFixed(1);
          const w = Math.max(8, (((Number(sc.end_sec || 10) - Number(sc.start_sec || 0)) / 296) * W)).toFixed(1);
          return `<rect data-sb-band="${i}" x="${x}" y="8" width="${w}" height="106" fill="transparent" tabindex="0" role="button" style="cursor:pointer;" aria-label="跳转 ${esc(sc.scene_id)} ${esc(sc.start_tc)} ${esc(sc.location)}"><title>${esc(sc.scene_id)} · ${esc(sc.start_tc)}–${esc(sc.end_tc)} ${esc(sc.location)}</title></rect>`;
        })
        .join("");

      sbRoot.innerHTML = `
        <div class="dark-panel" style="padding:1rem 1.2rem;">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.5rem;margin-bottom:0.5rem;">
            <span id="sb-strip-label" style="font-size:0.81rem;color:var(--dark-muted);">全片 296 秒主色谱带（点击任意区间直达场次）</span>
            <div style="display:flex;gap:0.35rem;align-items:center;">
              <button type="button" class="dark-tab" id="sb-prev" style="padding:0.25rem 0.55rem;font-size:0.75rem;" aria-label="上一场">←</button>
              <span class="mono" id="sb-counter" style="font-size:0.76rem;color:var(--dark-gold);"></span>
              <button type="button" class="dark-tab" id="sb-next" style="padding:0.25rem 0.55rem;font-size:0.75rem;" aria-label="下一场">→</button>
            </div>
          </div>
          <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;" role="img" aria-label="可点击 296 秒 MV 色谱带">
            <rect width="${W}" height="${H}" fill="#12181C"/>
            ${colorBars}
            <rect id="sb-hi-rect" x="0" y="8" width="20" height="106" fill="none" stroke="#DDB078" stroke-width="2.2" pointer-events="none"/>
            ${sceneHitBands}
            ${[0, 60, 120, 180, 240, 296]
              .map((sec, idx, arr) => `<text x="${idx === arr.length - 1 ? W - 4 : ((sec / 296) * W).toFixed(1)}" y="${H - 3}" text-anchor="${idx === arr.length - 1 ? "end" : "start"}" fill="#A6B2B6" font-family="JetBrains Mono, monospace" font-size="10">${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}</text>`)
              .join("")}
          </svg>
        </div>

        <div class="mv-filmstrip-wrap">
          <button type="button" class="film-arrow" id="sb-scroll-left" aria-label="向左滚动胶片条">‹</button>
          <div class="mv-filmstrip" id="mv-filmstrip" role="tablist" aria-label="19 场电影分镜胶片条">
            ${scenes
              .map((sc, i) => {
                const thumb = (assets.scenes && assets.scenes[sc.scene_id]) || "";
                return `
                <button type="button" class="mv-film-item ${i === curScIdx ? "is-active" : ""}" data-sc="${i}" role="tab" aria-selected="${i === curScIdx}">
                  ${thumb ? `<img src="${esc(thumb)}" alt="${esc(sc.scene_id)}" loading="lazy">` : ""}
                  <span class="fi-id">${esc(sc.scene_id)}</span>
                  <span class="fi-tc">${esc(sc.start_tc)}</span>
                </button>`;
              })
              .join("")}
          </div>
          <button type="button" class="film-arrow" id="sb-scroll-right" aria-label="向右滚动胶片条">›</button>
        </div>

        <div class="mv-scene-stage">
          <div>
            <div class="img-zoomable" id="sb-img-zoom" role="button" tabindex="0" aria-label="点击放大该场剧照" style="position:relative;">
              <img id="sb-stage-img" alt="">
              <span class="still-zoom-badge" aria-hidden="true">${ZOOM_ICON_SVG}</span>
            </div>
            <div id="sb-metrics" style="display:grid;grid-template-columns:repeat(4,1fr);gap:0.5rem;margin-top:0.75rem;font-size:0.76rem;border-top:1px solid var(--dark-rule);padding-top:0.65rem;"></div>
          </div>
          <div id="sb-copy"></div>
        </div>

        <details class="mv-drawer" id="sb-shots-drawer">
          <summary id="sb-shots-summary">展开本场 24fps 逐镜分镜记录</summary>
          <div class="mv-drawer-body" id="sb-shots-body"></div>
        </details>

        <details class="mv-drawer" id="sb-matchcuts-drawer">
          <summary>展开全片 ${matchCuts.length} 组核心匹配剪辑与电影化转场（加藤誠 × 佐久間悠也 × 新居和弘）</summary>
          <div class="mv-drawer-body">
            <div class="dark-grid-2" style="padding-top:0.85rem;">
              ${matchCuts
                .map(
                  (mc) => `
                <div style="border:1px solid var(--dark-rule);padding:0.9rem 1rem;">
                  <div class="mono" style="font-size:0.75rem;color:var(--dark-gold);">${esc(mc.match_id)} · ${esc(mc.timecode_window)}</div>
                  <h4 style="margin:0.28rem 0 0.38rem;font-family:var(--font-serif);font-size:0.96rem;">${esc(mc.name_zh)}</h4>
                  <p style="margin:0 0 0.32rem;font-size:0.82rem;color:var(--dark-ink);">${esc(mc.visual_anchor)}</p>
                  <p style="margin:0;font-size:0.78rem;color:var(--dark-sky);">${esc(mc.music_alignment || mc.technique)}</p>
                </div>`
                )
                .join("")}
            </div>
          </div>
        </details>`;

      const filmstrip = $("#mv-filmstrip", sbRoot);
      const hiRect = $("#sb-hi-rect", sbRoot);
      const stripLabel = $("#sb-strip-label", sbRoot);
      const sbCounter = $("#sb-counter", sbRoot);
      const stageImg = $("#sb-stage-img", sbRoot);
      const imgZoom = $("#sb-img-zoom", sbRoot);
      const metricsEl = $("#sb-metrics", sbRoot);
      const copyEl = $("#sb-copy", sbRoot);
      const shotsSummary = $("#sb-shots-summary", sbRoot);
      const shotsBody = $("#sb-shots-body", sbRoot);

      patchStoryboard = (nextIdx, scrollStrip = true) => {
        curScIdx = (nextIdx + scenes.length) % scenes.length;
        const cur = scenes[curScIdx];
        const scImg = (assets.scenes && assets.scenes[cur.scene_id]) || "";
        const scShots = shots.filter((s) => s.scene_id === cur.scene_id);
        const qm = cur.quantitative_metrics || {};

        const hiX = ((Number(cur.start_sec || 0) / 296) * W).toFixed(1);
        const hiW = Math.max(6, (((Number(cur.end_sec || 10) - Number(cur.start_sec || 0)) / 296) * W)).toFixed(1);
        hiRect.setAttribute("x", hiX);
        hiRect.setAttribute("width", hiW);
        stripLabel.textContent = `全片 296 秒主色谱带（点击任意区间直达 · 当前 ${cur.scene_id} · ${cur.start_tc}–${cur.end_tc}）`;
        sbCounter.textContent = `${curScIdx + 1}/${scenes.length}`;

        $$(".mv-film-item", filmstrip).forEach((b, i) => {
          const on = i === curScIdx;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", String(on));
          if (on && scrollStrip) b.scrollIntoView({ inline: "center", block: "nearest" });
        });

        stageImg.src = scImg;
        stageImg.alt = `${cur.scene_id} ${cur.location}`;
        metricsEl.innerHTML = `
          <div><span style="color:var(--dark-muted);">亮度 Y</span><br><strong class="mono" style="color:var(--dark-gold);">${esc(qm.mean_luma ?? "—")}</strong></div>
          <div><span style="color:var(--dark-muted);">饱和度 S</span><br><strong class="mono" style="color:var(--dark-gold);">${esc(qm.mean_sat ?? "—")}</strong></div>
          <div><span style="color:var(--dark-muted);">冷暖 WC</span><br><strong class="mono" style="color:var(--dark-sky);">${esc(qm.mean_warm_cool ?? "—")}</strong></div>
          <div><span style="color:var(--dark-muted);">24fps 切镜</span><br><strong class="mono" style="color:var(--dark-rose);">${esc(scShots.length)} 镜</strong></div>`;

        copyEl.innerHTML = `
          <div class="mono" style="font-size:0.76rem;color:var(--dark-gold);">${esc(cur.scene_id)} · ${esc(cur.start_tc)}–${esc(cur.end_tc)} · ${esc(cur.song_section || "")}</div>
          <h4 style="margin:0.35rem 0 0.5rem;font-family:var(--font-serif);font-size:1.15rem;color:var(--dark-ink);">${esc(cur.location)}</h4>
          <p style="margin:0 0 0.6rem;font-size:0.87rem;color:var(--dark-ink);line-height:1.72;">${esc(cur.visual_description)}</p>
          <p style="margin:0 0 0.4rem;font-size:0.82rem;color:var(--dark-sky);">在场人格：${esc((cur.personas_present || []).join(" / "))} ｜ 星瞳：${esc(cur.star_pupil_state || "")}</p>
          <p style="margin:0;font-size:0.8rem;color:var(--dark-muted);">歌词对位：${esc(cur.lyric_correspondence || "序幕 / 尾声环境音")}</p>`;

        shotsSummary.textContent = `展开 ${cur.scene_id} 场内 24fps 逐镜分镜记录（本场 ${scShots.length} 镜 · 全片总计 ${shots.length} 镜）`;
        shotsBody.innerHTML = scShots.length
          ? `<div style="overflow-x:auto;padding-top:0.5rem;"><table class="dark-table">
               <thead><tr><th>镜号</th><th>时间码 (时长)</th><th>景别与运镜</th><th>转场 / 歌词锚点</th><th>画面与调度精析</th></tr></thead>
               <tbody>
                 ${scShots
                   .map(
                     (sh) => `<tr>
                     <td class="mono">${esc(sh.shot_id)}</td>
                     <td class="mono" style="white-space:nowrap;">${esc(sh.start_tc)}–${esc(sh.end_tc)}<br><span style="color:var(--dark-muted);">${esc(sh.duration_s)}s（${esc(sh.frame_count)} 帧）</span></td>
                     <td>${esc(sh.shot_size)}<br><span style="color:var(--dark-muted);font-size:0.78rem;">${esc(sh.camera_movement)}</span></td>
                     <td style="font-size:0.79rem;">${esc(sh.transition_in)} → ${esc(sh.transition_out)}<br><span class="mono" style="color:var(--dark-gold);">${esc(sh.lyric_line_anchor || sh.music_section || "")}</span></td>
                     <td style="color:var(--dark-ink);">${esc(sh.visual_summary)}${sh.notable_technique ? `<br><span style="color:var(--dark-sky);font-size:0.77rem;">技法：${esc(sh.notable_technique)}</span>` : ""}</td>
                   </tr>`
                   )
                   .join("")}
               </tbody>
             </table></div>`
          : `<p style="padding-top:0.6rem;color:var(--dark-muted);">本场为连续长镜，无额外拆分镜次。</p>`;
      };

      $$(".mv-film-item", filmstrip).forEach((b) => b.addEventListener("click", () => patchStoryboard(Number(b.dataset.sc), false)));
      attachTablistKeys(filmstrip, ".mv-film-item", (b) => patchStoryboard(Number(b.dataset.sc), true), "horizontal");
      $$("[data-sb-band]", sbRoot).forEach((r) => {
        const pick = () => patchStoryboard(Number(r.dataset.sbBand), true);
        r.addEventListener("click", pick);
        r.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
      });
      $("#sb-prev", sbRoot).addEventListener("click", () => patchStoryboard(curScIdx - 1, true));
      $("#sb-next", sbRoot).addEventListener("click", () => patchStoryboard(curScIdx + 1, true));
      $("#sb-scroll-left", sbRoot).addEventListener("click", () => filmstrip.scrollBy({ left: -360, behavior: "smooth" }));
      $("#sb-scroll-right", sbRoot).addEventListener("click", () => filmstrip.scrollBy({ left: 360, behavior: "smooth" }));
      filmstrip.addEventListener(
        "wheel",
        (e) => {
          if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            const atL = filmstrip.scrollLeft <= 0 && e.deltaY < 0;
            const atR = filmstrip.scrollLeft + filmstrip.clientWidth >= filmstrip.scrollWidth - 1 && e.deltaY > 0;
            if (!atL && !atR) {
              e.preventDefault();
              filmstrip.scrollLeft += e.deltaY;
            }
          }
        },
        { passive: false }
      );

      const openSbLb = () => {
        const items = scenes.map((sc) => ({
          src: (assets.scenes && assets.scenes[sc.scene_id]) || "",
          title: `${sc.scene_id} · ${sc.location}`,
          meta: `${sc.start_tc}–${sc.end_tc} · ${sc.visual_description}`,
        }));
        window.__openLightbox({ items, index: curScIdx, triggerEl: imgZoom, onSync: (i) => patchStoryboard(i, true) });
      };
      imgZoom.addEventListener("click", openSbLb);
      imgZoom.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openSbLb(); } });

      patchStoryboard(curScIdx, false);
    }

    /* 5. Staff / 9 Animators / Hikarigaoka / 4-Layer */
    const sgRoot = $("#mv-staff-geo-root");
    let sgTab = "sakuga";
    let sgQuery = "";
    let sgPage = 1;

    if (sgRoot) {
      const x3 = mv.x3_staff_tweets || [];
      const cards7 = mv.credits_7cards || [];
      const geos = mv.geography || [];
      const mvl = mv.mv_vs_lyrics || {};

      sgRoot.innerHTML = `
        <div class="dark-tabs" id="sg-tabs" role="tablist">
          <button type="button" class="dark-tab is-active" data-sgt="sakuga" role="tab" aria-selected="true">9 位新卒原画与主创证言 (${x3.length})</button>
          <button type="button" class="dark-tab" data-sgt="credits" role="tab" aria-selected="false">片尾 7 张职员表 (79 人)</button>
          <button type="button" class="dark-tab" data-sgt="geo" role="tab" aria-selected="false">T-38 光が岳 ↔ 光が丘圣地</button>
          <button type="button" class="dark-tab" data-sgt="counter" role="tab" aria-selected="false">四层作者权对照</button>
        </div>
        <div id="sg-body"></div>`;

      const sgTabsEl = $("#sg-tabs", sgRoot);
      const sgBody = $("#sg-body", sgRoot);

      function renderStaffBody() {
        $$("[data-sgt]", sgTabsEl).forEach((b) => {
          const on = b.dataset.sgt === sgTab;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", String(on));
        });

        if (sgTab === "sakuga") {
          const q = sgQuery.trim().toLowerCase();
          const filtered = q
            ? x3.filter((t) => `${t.author_handle} ${t.cut_or_scene_ref || ""} ${t.summary_zh || ""} ${t.date_jst || ""}`.toLowerCase().includes(q))
            : x3;
          const perPage = 8;
          const pages = Math.max(1, Math.ceil(filtered.length / perPage));
          sgPage = Math.min(sgPage, pages);
          const slice = filtered.slice((sgPage - 1) * perPage, sgPage * perPage);

          sgBody.innerHTML = `
            <div class="dark-panel">
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.65rem;margin-bottom:0.9rem;">
                <input type="search" class="dark-select" id="sg-search" value="${esc(sgQuery)}" placeholder="检索原画师、镜头号或主创账号（如 @CLW_Sakuga、高瀬丸）…" style="min-width:min(300px,100%);flex:1 1 240px;max-width:420px;">
                <span class="mono" style="font-size:0.76rem;color:var(--dark-muted);">显示 ${slice.length} / ${filtered.length} 条实证</span>
              </div>
              <div style="overflow-x:auto;">
                <table class="dark-table">
                  <thead><tr><th>日期 (JST)</th><th>账号</th><th>担当镜头 / 分类</th><th>一手核验要点</th></tr></thead>
                  <tbody>
                    ${slice
                      .map(
                        (t) => `<tr>
                        <td class="mono" style="white-space:nowrap;">${esc((t.date_jst || "").slice(0, 10))}</td>
                        <td class="mono" style="color:var(--dark-gold);">${esc(t.author_handle)}</td>
                        <td style="color:var(--dark-ink);">${esc(t.cut_or_scene_ref || t.category || "")}</td>
                        <td style="color:var(--dark-muted);">${esc(t.summary_zh)} ${t.url ? `<a href="${esc(t.url)}" target="_blank" rel="noopener" style="color:var(--dark-sky);">原帖 ↗</a>` : ""}</td>
                      </tr>`
                      )
                      .join("")}
                  </tbody>
                </table>
              </div>
              ${
                pages > 1
                  ? `<div style="display:flex;justify-content:space-between;align-items:center;gap:0.6rem;margin-top:0.9rem;padding-top:0.8rem;border-top:1px solid var(--dark-rule);">
                       <button type="button" class="dark-tab" id="sg-prev" ${sgPage <= 1 ? "disabled" : ""}>← 上一页</button>
                       <span class="mono" style="font-size:0.78rem;color:var(--dark-muted);">第 ${sgPage} / ${pages} 页</span>
                       <button type="button" class="dark-tab" id="sg-next" ${sgPage >= pages ? "disabled" : ""}>下一页 →</button>
                     </div>`
                  : ""
              }
            </div>`;

          const inp = $("#sg-search", sgBody);
          if (inp) {
            inp.addEventListener("input", () => {
              sgQuery = inp.value;
              sgPage = 1;
              const pos = inp.selectionStart;
              renderStaffBody();
              const inp2 = $("#sg-search", sgBody);
              if (inp2) { inp2.focus(); inp2.setSelectionRange(pos, pos); }
            });
          }
          $("#sg-prev", sgBody)?.addEventListener("click", () => { sgPage = Math.max(1, sgPage - 1); renderStaffBody(); });
          $("#sg-next", sgBody)?.addEventListener("click", () => { sgPage = Math.min(pages, sgPage + 1); renderStaffBody(); });
        } else if (sgTab === "credits") {
          sgBody.innerHTML = `
            <div class="dark-grid-2">
              ${cards7
                .map(
                  (c, idx) => `
                <details class="mv-drawer" ${idx < 2 ? "open" : ""}>
                  <summary><span><span class="mono" style="color:var(--dark-gold);margin-right:0.45rem;">0${esc(c.card_no)}</span>${esc(c.section_zh)}（${esc(c.timecode_range)}）</span></summary>
                  <div class="mv-drawer-body" style="padding-top:0.5rem;">
                    <table class="dark-table">
                      <tbody>
                        ${(c.entries || [])
                          .map((e) => `<tr><td style="width:40%;color:var(--dark-muted);">${esc(e.role)}</td><td style="color:var(--dark-ink);">${esc((e.names || []).join(" / "))}${e.org ? ` <span style="color:var(--dark-sky);">(${esc(e.org)})</span>` : ""}</td></tr>`)
                          .join("")}
                      </tbody>
                    </table>
                  </div>
                </details>`
                )
                .join("")}
            </div>`;
        } else if (sgTab === "geo") {
          sgBody.innerHTML = `
            <div class="dark-panel">
              <h3>从虚构终点站「T-38 光が岳」到真实东京练马「E-38 光が丘（都营大江户线）」</h3>
              <p>终点站番号 38、相邻 37 練馬春日町、12-618 车号、光が丘公园钟塔/电话亭/双子桥与夏の雲公園银杏并木道，将郊区终点站转化为“从日常停滞重新出发”的心理地理隐喻。</p>
              <div class="dark-grid-2">
                ${geos
                  .map(
                    (g) => `
                  <div style="border:1px solid var(--dark-rule);padding:0.95rem;">
                    <div class="mono" style="font-size:0.75rem;color:var(--dark-gold);">${esc(g.id)} · ${esc((g.mv_timecodes || []).join(" / "))}</div>
                    <h4 style="margin:0.28rem 0 0.35rem;font-family:var(--font-serif);font-size:0.98rem;">${esc(g.mv_name)}</h4>
                    <p style="margin:0 0 0.35rem;color:var(--dark-sky);font-size:0.82rem;">现实对应：${esc(g.real_world_name)}（${esc(g.ward_area || "")}）</p>
                    <p style="margin:0;font-size:0.82rem;color:var(--dark-muted);">${esc(g.visual_and_spatial_evidence || g.symbolic_geography || "")}</p>
                  </div>`
                  )
                  .join("")}
              </div>
            </div>`;
        } else {
          const layers = mvl.four_layer_authorship_boundary || [];
          const tensions = mvl.mv_vs_lyrics_tensions || mvl.key_divergences || [];
          sgBody.innerHTML = `
            <div class="dark-panel">
              <h3>严守四层作者权边界：MV 如何改写“游乐园访谈”与“原曲歌词”？</h3>
              <div class="dark-grid-2">
                ${layers
                  .map(
                    (ly) => `
                  <div style="border:1px solid var(--dark-rule);padding:0.95rem;">
                    <h4 style="margin:0 0 0.4rem;font-family:var(--font-serif);font-size:0.98rem;color:var(--dark-gold);">${esc(ly.layer)}</h4>
                    <p style="margin:0 0 0.4rem;font-size:0.83rem;color:var(--dark-ink);"><strong>确证范围：</strong>${esc(ly.verified_scope)}</p>
                    <p style="margin:0;font-size:0.81rem;color:var(--dark-muted);"><strong>不包含项：</strong>${esc(ly.what_is_NOT_here)}</p>
                  </div>`
                  )
                  .join("")}
              </div>
              ${
                Array.isArray(tensions) && tensions.length
                  ? `<div style="margin-top:1.1rem;padding-top:0.9rem;border-top:1px solid var(--dark-rule);">
                       <h4 style="margin:0 0 0.55rem;font-family:var(--font-serif);color:var(--dark-sky);">关键声画与叙事张力点</h4>
                       <ul style="margin:0;padding-left:1.15rem;font-size:0.84rem;color:var(--dark-ink);">
                         ${tensions.map((tn) => `<li style="margin-bottom:0.4rem;"><strong>${esc(tn.dimension || tn.axis || tn.aspect || "")}：</strong>${esc(tn.analysis || tn.mv_transformation || tn.detail || "")}</li>`).join("")}
                       </ul>
                     </div>`
                  : ""
              }
            </div>`;
        }
      }

      $$("[data-sgt]", sgTabsEl).forEach((b) => b.addEventListener("click", () => { sgTab = b.dataset.sgt; sgPage = 1; renderStaffBody(); }));
      attachTablistKeys(sgTabsEl, "[data-sgt]", (b) => { sgTab = b.dataset.sgt; sgPage = 1; renderStaffBody(); }, "horizontal");
      renderStaffBody();
    }

    setMvTab(appState.activeMvTab || "mv-microscope", { updateHash: false });

    controllers.mv = {
      setTab: setMvTab,
      stopAutoPlay: stopMetaTimer,
      selectMicroscope: (i) => patchMicroscope(i, "crop", true),
      selectCrtMaster: (mid) => selectCrtMaster(mid),
      selectScene: (i) => patchStoryboard(i, true),
      selectItem: (part, key) => {
        if (part === "microscope" || part === "mv-microscope") {
          const i = specs.findIndex((s) => s.id === key);
          if (i >= 0) patchMicroscope(i, "crop", true);
        } else if (part === "storyboard" || part === "mv-storyboard") {
          const i = scenes.findIndex((s) => s.scene_id === key);
          if (i >= 0) patchStoryboard(i, true);
        } else if (part === "crt" || part === "mv-crt-wall") {
          if (masterMap.has(key)) selectCrtMaster(key);
          else {
            const c = [...introCells, ...outroCells].find((x) => x.cell_id === key);
            if (c) selectCrtMaster(c.master_id);
          }
        } else if (part === "eyes") {
          const i = eyes.findIndex((e) => e.id === key);
          if (i >= 0) patchEyes(i);
        } else if (part === "meta") {
          const i = metas.findIndex((m) => m.id === key);
          if (i >= 0) patchMeta(i);
        }
      },
    };
  }

  /* ---------- 10. Hall 06 — Dark Acoustic Room ---------- */
  function initHall06() {
    const d = DATA.hall_06_sound_visual;
    if (!d) return;

    const tabsRoot = $("#h06-tabs");
    const stageRoot = $("#h06-stage");
    const tipEl = byId("h06-tooltip");
    let curView = "music";
    let activeLandmark = 3;
    let activeVocalIdx = 30;

    const landmarks = [
      { t: 0.3, title: "0:00.3 · 开篇近场吸气", desc: "第一声乐器落地前的微弱肉身吸气，奠定全曲贴耳、未加完美滤镜的私密声场。" },
      { t: 65.0, title: "1:05.0 · 第一副歌（Chorus 1）", desc: "120.00 BPM 推入宽声场疾走感，L10「綺麗事を吐くその口が」成为全曲词曲同生原点。" },
      { t: 107.0, title: "1:47.0 · L18 密集吐字峰（31 摩拉）", desc: "全曲单行音拍最密处（31 摩拉），高密语速映射内在完美主义焦灼。" },
      { t: 159.5, title: "2:39.0–2:40.0 · 隐藏 2/4 半小节（+1.000s）", desc: "TAKU INOUE 编曲在吉他独奏攀峰后精准插入 1 秒（两拍）悬停，将全曲重拍网格整体后移 1 秒。" },
      { t: 176.0, title: "2:56.0 · 终段副歌（Final Chorus）", desc: "L25 发生 11 摩拉代词与动词翻转（僕の事を曇らせる → 君の事を苦しめる），响度推向峰值。" },
      { t: 207.1, title: "3:27.1 · 620ms 全乐器清零静默", desc: "L30 强混高音悬空后，乐队瞬间集体静音（核心清零 500ms / 伴奏缺席 620ms）。" },
      { t: 208.6, title: "3:28.56 · L31 170–180ms 清音断句", desc: "无伴奏裸声中，「不完全｜だから」之间出现实测 170–180 ms 彻底静默（-50.5 dB）。" },
      { t: 220.2, title: "3:40.2 · 未解决 D 大调（♭VI / Dadd9）尾奏", desc: "F♯ 大调全曲拒绝回归主和弦，刻意停悬在大三度外的借用 D 大调上截断，把问题留给听者。" },
    ];

    function renderMusicView() {
      const curve = d.studio_curve || [];
      const W = 940, H = 220, padL = 44, padR = 16, padT = 22, padB = 34;
      const plotW = W - padL - padR, plotH = H - padT - padB;
      const xOf = (t) => padL + (t / 227) * plotW;
      const yLufs = (v) => padT + ((-4 - Math.max(-34, Math.min(-4, v))) / 30) * plotH;
      const pts = curve.map((p) => `${xOf(p.t).toFixed(1)},${yLufs(p.lufs).toFixed(1)}`).join(" ");
      const areaPts = `${padL},${padT + plotH} ${pts} ${xOf(curve[curve.length - 1]?.t || 226).toFixed(1)},${padT + plotH}`;
      const sections = d.sections || [];

      stageRoot.innerHTML = `
        <div class="dark-kpi-row">
          <div class="dark-kpi"><div class="kv">120.00 BPM</div><div class="kl">48 kHz 波形锁相严密速度</div></div>
          <div class="dark-kpi"><div class="kv">F♯ Maj → D (♭VI)</div><div class="kl">主调与未归主 Dadd9 悬置尾奏</div></div>
          <div class="dark-kpi"><div class="kv">159–160s (2/4)</div><div class="kl">插入 +1.000s 隐藏半小节</div></div>
          <div class="dark-kpi"><div class="kv">+34.933s / 0 漂移</div><div class="kl">MV 与录音室对齐（-7.14 dB）</div></div>
        </div>

        <div class="dark-panel" id="h06-music-panel">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.6rem;margin-bottom:0.5rem;">
            <h3 style="margin:0;">227 秒录音室母带动态响度曲线</h3>
            <div style="display:flex;gap:0.35rem;align-items:center;">
              <select class="dark-select" id="h06-lm-select" aria-label="选择结构地标">
                ${landmarks.map((lm, i) => `<option value="${i}">${esc(lm.title)}</option>`).join("")}
              </select>
              <button type="button" class="dark-tab" id="h06-lm-prev" style="padding:0.28rem 0.55rem;" aria-label="上一地标">←</button>
              <button type="button" class="dark-tab" id="h06-lm-next" style="padding:0.28rem 0.55rem;" aria-label="下一地标">→</button>
            </div>
          </div>
          <p>点击曲线上的地标圆点、下方按钮或使用键盘 Tab/Enter 检视声学结构节点。</p>
          <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;" role="img" aria-label="227秒响度能量与结构地标图">
            <rect width="${W}" height="${H}" fill="#161E22" pointer-events="none"/>
            <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#E7E5DE" stroke-opacity="0.22" pointer-events="none"/>
            <line x1="${padL}" y1="${yLufs(-10).toFixed(1)}" x2="${W - padR}" y2="${yLufs(-10).toFixed(1)}" stroke="#E7E5DE" stroke-opacity="0.08" pointer-events="none"/>
            <line x1="${padL}" y1="${yLufs(-20).toFixed(1)}" x2="${W - padR}" y2="${yLufs(-20).toFixed(1)}" stroke="#E7E5DE" stroke-opacity="0.08" pointer-events="none"/>
            <polygon points="${areaPts}" fill="#65B5E0" fill-opacity="0.14" pointer-events="none"/>
            <polyline points="${pts}" fill="none" stroke="#65B5E0" stroke-width="1.4" pointer-events="none"/>
            ${[0, 30, 60, 90, 120, 150, 180, 210]
              .map((sec) => `<text x="${xOf(sec).toFixed(1)}" y="${H - 10}" text-anchor="middle" fill="#A6B2B6" font-family="JetBrains Mono, monospace" font-size="10" pointer-events="none">${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}</text>`)
              .join("")}
            <text x="6" y="${yLufs(-10).toFixed(1)}" fill="#A6B2B6" font-family="JetBrains Mono, monospace" font-size="9" pointer-events="none">-10</text>
            <text x="6" y="${yLufs(-20).toFixed(1)}" fill="#A6B2B6" font-family="JetBrains Mono, monospace" font-size="9" pointer-events="none">-20</text>
            ${landmarks
              .map((lm, i) => {
                const xn = xOf(lm.t);
                const x = xn.toFixed(1);
                const cy = i === 6 ? padT + 26 : padT + 10;
                const hitW = i === 5 || i === 6 ? 5.2 : 14;
                return `
                <g class="lm-pin" data-lm="${i}" tabindex="0" role="button" aria-label="${esc(lm.title)}" style="cursor:pointer;">
                  <rect x="${(xn - hitW / 2).toFixed(1)}" y="${cy}" width="${hitW}" height="${(padT + plotH - cy).toFixed(1)}" fill="transparent"/>
                  <line class="lm-line" x1="${x}" y1="${cy}" x2="${x}" y2="${padT + plotH}" stroke="#65B5E0" stroke-opacity="0.4" stroke-dasharray="2 3" stroke-width="1" pointer-events="none"/>
                  <circle cx="${x}" cy="${cy}" r="${i === 5 || i === 6 ? 10 : 16}" fill="transparent"/>
                  <circle class="lm-dot" cx="${x}" cy="${cy}" r="5" fill="#1E282D" stroke="#65B5E0" stroke-width="1.5"/>
                </g>`;
              })
              .join("")}
          </svg>
          <div style="display:flex;flex-wrap:wrap;gap:0.35rem;margin:0.9rem 0 0.8rem;">
            ${landmarks
              .map((lm, i) => `<button type="button" class="dark-tab" data-lm-btn="${i}" style="padding:0.28rem 0.6rem;font-size:0.76rem;">${esc(lm.title.split(" · ")[0])} ${esc(lm.title.split(" · ")[1] || "")}</button>`)
              .join("")}
          </div>
          <div id="h06-lm-detail" style="padding-top:0.8rem;border-top:1px solid var(--dark-rule);" aria-live="polite"></div>
        </div>

        <details class="mv-drawer">
          <summary>展开十三段落精确结构表（Group G 48 kHz 实测 · ${sections.length} 段）</summary>
          <div class="mv-drawer-body" style="padding-top:0.5rem;">
            <div style="overflow-x:auto;">
              <table class="dark-table">
                <thead><tr><th>段落</th><th>时间窗 (s)</th><th>小节 / 拍号</th><th>对应行</th><th>结构职能</th></tr></thead>
                <tbody>
                  ${sections.map((s) => `<tr><td><strong>${esc(s.name_zh || s.name)}</strong></td><td class="mono">${esc(s.start_s)}–${esc(s.end_s)}</td><td class="mono">${esc(s.bars)} 小节 · ${esc(s.meter)}</td><td class="mono">${esc((s.lyric_lines || []).join(", ") || "—")}</td><td style="color:var(--dark-muted);">${esc(s.role)}</td></tr>`).join("")}
                </tbody>
              </table>
            </div>
          </div>
        </details>`;

      const panel = $("#h06-music-panel", stageRoot);
      const detail = $("#h06-lm-detail", panel);
      const sel = $("#h06-lm-select", panel);

      function patchLandmark(idx) {
        activeLandmark = (idx + landmarks.length) % landmarks.length;
        const cur = landmarks[activeLandmark];
        sel.value = String(activeLandmark);

        $$(".lm-pin", panel).forEach((g, i) => {
          const on = i === activeLandmark;
          const line = g.querySelector(".lm-line");
          const dot = g.querySelector(".lm-dot");
          if (line) {
            line.setAttribute("stroke", on ? "#DDB078" : "#65B5E0");
            line.setAttribute("stroke-opacity", on ? "0.95" : "0.4");
            line.setAttribute("stroke-width", on ? "1.8" : "1");
            if (on) line.removeAttribute("stroke-dasharray");
            else line.setAttribute("stroke-dasharray", "2 3");
          }
          if (dot) {
            dot.setAttribute("r", on ? "6.5" : "4.8");
            dot.setAttribute("fill", on ? "#DDB078" : "#1E282D");
            dot.setAttribute("stroke", on ? "#E7E5DE" : "#65B5E0");
          }
        });
        $$("[data-lm-btn]", panel).forEach((b, i) => b.classList.toggle("is-active", i === activeLandmark));
        detail.innerHTML = `<strong style="color:var(--dark-gold);font-family:var(--font-serif);font-size:1.02rem;">${esc(cur.title)}</strong><p style="margin:0.35rem 0 0;color:var(--dark-ink);">${esc(cur.desc)}</p>`;
      }

      $$(".lm-pin", panel).forEach((g) => {
        const i = Number(g.dataset.lm);
        const dot = g.querySelector(".lm-dot");
        g.addEventListener("click", () => patchLandmark(i));
        g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); patchLandmark(i); } });
        g.addEventListener("mouseenter", () => positionFixedTooltip(tipEl, dot, landmarks[i].title));
        g.addEventListener("focus", () => positionFixedTooltip(tipEl, dot, landmarks[i].title));
        g.addEventListener("mouseleave", () => { if (tipEl) tipEl.hidden = true; });
        g.addEventListener("blur", () => { if (tipEl) tipEl.hidden = true; });
      });
      $$("[data-lm-btn]", panel).forEach((b) => b.addEventListener("click", () => patchLandmark(Number(b.dataset.lmBtn))));
      sel.addEventListener("change", () => patchLandmark(Number(sel.value)));
      $("#h06-lm-prev", panel).addEventListener("click", () => patchLandmark(activeLandmark - 1));
      $("#h06-lm-next", panel).addEventListener("click", () => patchLandmark(activeLandmark + 1));
      patchLandmark(activeLandmark);
    }

    function renderVocalView() {
      const lines = d.vocal_lines || [];
      const proofs = d.fresh_take_proofs || [];
      const showdowns = d.dsp_showdowns || [];
      const W = 940, H = 200, padL = 44, padR = 16, padT = 20, padB = 30;
      const plotW = W - padL - padR, plotH = H - padT - padB;
      const barW = lines.length ? plotW / lines.length : 24;

      stageRoot.innerHTML = `
        <div class="dark-kpi-row">
          <div class="dark-kpi"><div class="kv">F♯3 – C♯5 (瞬态 D♯5)</div><div class="kl">核心音域（B4 混声强击，低过音 D♯3）</div></div>
          <div class="dark-kpi"><div class="kv">9 / 9 独立重唱</div><div class="kl">五遍副歌零复制粘贴实证</div></div>
          <div class="dark-kpi"><div class="kv">p &lt; 10⁻²⁶</div><div class="kl">L30 837Hz 锁定 G♯4 强混共振</div></div>
          <div class="dark-kpi"><div class="kv">170–180 ms (-50.5 dB)</div><div class="kl">L31「不完全｜だから」清音断句</div></div>
        </div>

        <div class="dark-panel" id="h06-vocal-panel">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.6rem;margin-bottom:0.5rem;">
            <h3 style="margin:0;">31 句人声最高音与中位音高分布</h3>
            <div style="display:flex;gap:0.35rem;align-items:center;">
              <select class="dark-select" id="h06-vl-select" aria-label="选择 31 句乐句">
                ${lines.map((ln, i) => `<option value="${i}">${esc(ln.line_id)} · ${esc(ln.cue)} (${esc(ln.f0_max_note)})</option>`).join("")}
              </select>
              <button type="button" class="dark-tab" id="h06-vl-prev" style="padding:0.28rem 0.55rem;" aria-label="上一句">←</button>
              <button type="button" class="dark-tab" id="h06-vl-next" style="padding:0.28rem 0.55rem;" aria-label="下一句">→</button>
            </div>
          </div>
          <p>柱顶为每句 f0 峰值，横白线为中位音高；粉红柱标示桥段卸防与清唱收束句。</p>
          <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;" role="img" aria-label="31句人声峰值音高图">
            <rect width="${W}" height="${H}" fill="#161E22"/>
            ${lines
              .map((ln, idx) => {
                const maxHz = Math.min(680, Math.max(180, Number(ln.f0_max_hz || 350)));
                const medHz = Math.min(680, Math.max(180, Number(ln.f0_median_hz || 280)));
                const x = padL + idx * barW + 3;
                const yTop = padT + ((680 - maxHz) / 500) * plotH;
                const yMed = padT + ((680 - medHz) / 500) * plotH;
                const isExposed = /(exposed|coda|break)/i.test(ln.emotion_group || "") || /(Bridge|Coda)/i.test(ln.section || "");
                const baseColor = isExposed ? "#D97C9C" : "#65B5E0";
                return `
                <g class="vl-bar-g" data-vl="${idx}" data-base-color="${baseColor}" tabindex="0" role="button" aria-label="${esc(ln.line_id)} ${esc(ln.cue)} 峰值 ${esc(ln.f0_max_note)}" style="cursor:pointer;">
                  <rect x="${(padL + idx * barW).toFixed(1)}" y="${padT}" width="${barW.toFixed(1)}" height="${plotH}" fill="transparent"/>
                  <rect class="vl-bar-fill" x="${x.toFixed(1)}" y="${yTop.toFixed(1)}" width="${Math.max(8, barW - 6).toFixed(1)}" height="${Math.max(4, padT + plotH - yTop).toFixed(1)}" fill="${baseColor}" fill-opacity="0.45" stroke="${baseColor}" stroke-width="0.8"/>
                  <line x1="${x.toFixed(1)}" y1="${yMed.toFixed(1)}" x2="${(x + Math.max(8, barW - 6)).toFixed(1)}" y2="${yMed.toFixed(1)}" stroke="#E7E5DE" stroke-width="1.5"/>
                  ${idx % 3 === 0 || idx === lines.length - 1 ? `<text x="${(x + barW / 2 - 3).toFixed(1)}" y="${H - 8}" text-anchor="middle" fill="#A6B2B6" font-family="JetBrains Mono, monospace" font-size="9">${esc(ln.line_id)}</text>` : ""}
                </g>`;
              })
              .join("")}
            <text x="6" y="${padT + 10}" fill="#A6B2B6" font-family="JetBrains Mono, monospace" font-size="9">680Hz</text>
            <text x="6" y="${padT + plotH}" fill="#A6B2B6" font-family="JetBrains Mono, monospace" font-size="9">180Hz</text>
          </svg>
          <div id="h06-vl-detail" style="margin-top:0.95rem;padding-top:0.9rem;border-top:1px solid var(--dark-rule);display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:0.8rem;font-size:0.84rem;" aria-live="polite"></div>
        </div>

        <div class="dark-grid-2" style="margin-bottom:1.25rem;">
          ${showdowns.map((sd) => `<div class="dark-panel" style="margin-bottom:0;"><h3 style="color:var(--dark-gold);">${esc(sd.id)} · ${esc(sd.topic)}</h3><p style="color:var(--dark-ink);margin-bottom:0;">${esc(sd.ruling)}</p></div>`).join("")}
        </div>

        <details class="mv-drawer">
          <summary>展开 9 组重现乐句“零复制粘贴”独立录制波形核验表</summary>
          <div class="mv-drawer-body" style="padding-top:0.5rem;">
            <div style="overflow-x:auto;">
              <table class="dark-table">
                <thead><tr><th>比对乐句对</th><th>相位最大相关</th><th>包络节奏相关</th><th>音高 RMSE (音分)</th><th>结论</th></tr></thead>
                <tbody>
                  ${proofs.map((pf) => `<tr><td class="mono">${esc(pf.pair)}</td><td class="mono">${esc(pf.max_waveform_phase_corr)}</td><td class="mono">${esc(pf.envelope_rhythm_corr)}</td><td class="mono">${esc(pf.aligned_f0_rmse_cents)}</td><td style="color:var(--dark-gold);">${esc(String(pf.verdict || "").includes("fresh_take") ? "独立重唱（零复制粘贴）" : pf.verdict)}</td></tr>`).join("")}
                </tbody>
              </table>
            </div>
          </div>
        </details>`;

      const panel = $("#h06-vocal-panel", stageRoot);
      const detail = $("#h06-vl-detail", panel);
      const sel = $("#h06-vl-select", panel);

      function patchVocal(idx) {
        if (!lines.length) return;
        activeVocalIdx = (idx + lines.length) % lines.length;
        const cur = lines[activeVocalIdx];
        sel.value = String(activeVocalIdx);
        $$(".vl-bar-g", panel).forEach((g, i) => {
          const on = i === activeVocalIdx;
          const rect = g.querySelector(".vl-bar-fill");
          const col = on ? "#DDB078" : g.dataset.baseColor;
          if (rect) {
            rect.setAttribute("fill", col);
            rect.setAttribute("stroke", col);
            rect.setAttribute("fill-opacity", on ? "0.94" : "0.44");
            rect.setAttribute("stroke-width", on ? "1.6" : "0.8");
          }
        });
        detail.innerHTML = `
          <div><span style="color:var(--dark-muted);">句号与位置</span><br><strong style="color:var(--dark-gold);">${esc(cur.line_id)} · ${esc(cur.section)}</strong> (${esc(cur.start_s)}–${esc(cur.end_s)}s)</div>
          <div><span style="color:var(--dark-muted);">定位片语</span><br><span lang="ja">${esc(cur.cue)}</span></div>
          <div><span style="color:var(--dark-muted);">基频范围</span><br><span class="mono">${esc(cur.f0_min_note)} → 中位 ${esc(cur.f0_median_note)} → 峰值 ${esc(cur.f0_max_note)} (${esc(cur.f0_max_hz)}Hz)</span></div>
          <div><span style="color:var(--dark-muted);">气声 / 共振峰比</span><br><span class="mono">H1-H2: ${esc(cur.h1_h2_db)} dB ｜ SFR: ${esc(cur.sfr_db)} dB</span></div>
          <div><span style="color:var(--dark-muted);">起音与收尾</span><br>${esc(cur.attack_slope)} / ${esc(cur.ending_type)}</div>`;
      }

      $$(".vl-bar-g", panel).forEach((g) => {
        const i = Number(g.dataset.vl);
        const ln = lines[i];
        const rect = g.querySelector(".vl-bar-fill");
        const label = `${ln.line_id} · ${ln.cue} · 峰值 ${ln.f0_max_note} (${ln.f0_max_hz}Hz)`;
        g.addEventListener("click", () => patchVocal(i));
        g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); patchVocal(i); } });
        g.addEventListener("mouseenter", () => positionFixedTooltip(tipEl, rect, label));
        g.addEventListener("focus", () => positionFixedTooltip(tipEl, rect, label));
        g.addEventListener("mouseleave", () => { if (tipEl) tipEl.hidden = true; });
        g.addEventListener("blur", () => { if (tipEl) tipEl.hidden = true; });
      });
      sel.addEventListener("change", () => patchVocal(Number(sel.value)));
      $("#h06-vl-prev", panel).addEventListener("click", () => patchVocal(activeVocalIdx - 1));
      $("#h06-vl-next", panel).addEventListener("click", () => patchVocal(activeVocalIdx + 1));
      patchVocal(activeVocalIdx);
    }

    function renderLiveView() {
      const lives = d.live_performances || [];
      const excl = d.live_exclusions || [];
      stageRoot.innerHTML = `
        <div class="dark-panel" style="border-color:var(--dark-gold);">
          <h3 style="color:var(--dark-gold);">认识论诚实声明：全 5 组 9 场现场均未持有商业音轨（严格零虚构）</h3>
          <p style="color:var(--dark-ink);margin-bottom:0;">本研究未持有任何商业现场录像音轨，严格禁止编造任何现场音高/跑调分贝数据，以下仅记录经官方新闻稿与媒体报道交叉核实的确证演出。</p>
        </div>
        <div class="dark-panel">
          <h3>确证现场演出谱系（5 组 9 场）</h3>
          <div style="overflow-x:auto;">
            <table class="dark-table">
              <thead><tr><th>日期</th><th>演出与场馆</th><th>曲顺位置与编制</th><th>MC 与舞台表达</th></tr></thead>
              <tbody>
                ${lives.map((lv) => `<tr><td class="mono" style="white-space:nowrap;">${esc(lv.date)}</td><td><strong>${esc(lv.event_name)}</strong><br><span style="color:var(--dark-muted);font-size:0.79rem;">${esc(lv.venue)}</span></td><td>${esc(lv.setlist_position)}<br><span style="color:var(--dark-muted);font-size:0.77rem;">${esc(lv.arrangement_and_staging)}</span></td><td style="color:var(--dark-ink);">${esc(lv.mc_and_creator_framing || lv.vocal_expression_notes_from_press || "")}</td></tr>`).join("")}
              </tbody>
            </table>
          </div>
        </div>
        <details class="mv-drawer">
          <summary>展开阴性排除清单（核实未演唱《綺麗事》的重要演出 · ${excl.length} 项）</summary>
          <div class="mv-drawer-body" style="padding-top:0.6rem;">
            <ul style="margin:0;padding-left:1.15rem;font-size:0.84rem;color:var(--dark-muted);">${excl.map((e) => `<li style="margin-bottom:0.35rem;"><span class="mono" style="color:var(--dark-ink);">${esc(e.date)}</span> · ${esc(e.event)} — ${esc(e.performed)}</li>`).join("")}</ul>
          </div>
        </details>`;
    }

    function switchView(view) {
      curView = view;
      if (tipEl) tipEl.hidden = true;
      $$(".dark-tab", tabsRoot).forEach((b) => {
        const on = b.dataset.v06 === curView;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", String(on));
      });
      if (curView === "music") renderMusicView();
      else if (curView === "vocal") renderVocalView();
      else renderLiveView();
      window.requestAnimationFrame(updateScrollProgress);
    }

    if (tabsRoot) {
      $$(".dark-tab", tabsRoot).forEach((b) => b.addEventListener("click", () => switchView(b.dataset.v06)));
      attachTablistKeys(tabsRoot, ".dark-tab", (b) => switchView(b.dataset.v06), "horizontal");
    }
    switchView("music");
  }

  /* ---------- 11. Hall 07 — Three-Tenths (30%) ---------- */
  function initHall07() {
    const d = DATA.hall_07_thirty_percent;
    if (!d) return;

    const rulerRoot = $("#h07-ruler");
    const tp = d.thirty_percent || {};
    if (rulerRoot) {
      rulerRoot.innerHTML = `
        <div class="ruler-row">
          <div class="ruler-top">
            <strong>《綺麗事》首次作词作曲完成度自评（Billboard JAPAN · 2025-01）</strong>
            <span class="mono" style="color:var(--accent-oedo);font-weight:500;">30% / 100%</span>
          </div>
          <div class="ruler-track"><div class="ruler-fill" style="width:30%;"></div></div>
          <p style="margin:0.5rem 0 0;font-size:0.85rem;color:var(--ink-secondary);"><span lang="ja">「今回は30%くらいの出来だと思っていて。最近は良いなと思った楽曲をブックマークしまくっています。」</span> — 紧邻「もっと頑張りたい」，指向动态起点而非赞美残缺。半年后 PARCO 访谈补白：「完成してからも全然自信がなくて……でも、今の最大値はこれかな」。</p>
        </div>
        <div class="ruler-row">
          <div class="ruler-top">
            <strong>同篇访谈：VTuber 融入日常生活七年破圈自评（Billboard JAPAN · 2025-01）</strong>
            <span class="mono" style="color:var(--accent-sky);font-weight:500;">39% / 100%</span>
          </div>
          <div class="ruler-track"><div class="ruler-fill is-sky" style="width:39%;"></div></div>
          <p style="margin:0.5rem 0 0;font-size:0.85rem;color:var(--ink-secondary);">站在日本武道馆前夕却依然只给自己打出 39%：说明 30% 并非偶发谦辞，而是她一贯的“高参考点—低满足度”成长标尺。</p>
        </div>`;
    }

    const loopRoot = $("#h07-paradox-loop");
    const loop = d.paradox_loop || {};
    if (loopRoot && loop.nodes) {
      loopRoot.innerHTML = `
        <h3 class="subhead" style="margin-top:0;">${esc(loop.model_name_zh || "完美主义悖论闭环")}</h3>
        <p class="rail-note">${esc(loop.summary || "")}</p>
        ${loop.nodes
          .map(
            (n) => `
          <div class="paradox-node ${String(n.id || "").includes("6") || String(n.role || "").includes("break") ? "is-break" : ""}">
            <strong>${esc(n.id || "")} · ${esc(n.label_zh || n.label || "")}</strong>
            <div style="color:var(--ink-secondary);">${esc(n.mechanism || n.description || "")}</div>
          </div>`
          )
          .join("")}`;
    }

    const contRoot = $("#h07-contingency");
    const rc = tp.reflexive_critique || {};
    const points = rc.contingency_antithesis_points || [];
    const synth = rc.dialectical_synthesis || {};
    if (contRoot) {
      contRoot.innerHTML = `
        <h3 class="subhead" style="margin-top:0;">历史偶然与反神化警报</h3>
        <p class="rail-note">${esc(rc.isomorphism_thesis || "警惕将截稿期逼出的窘迫事后浪漫化为“预设的残缺行为艺术”。")}</p>
        ${points.map((pt, idx) => `<div class="paradox-node"><strong>反证 0${idx + 1} · ${esc(pt.point || "")}</strong><div style="color:var(--ink-secondary);">${esc(pt.evidence || "")}</div></div>`).join("")}
        ${synth.one_line_formula ? `<div style="margin-top:1rem;padding:0.95rem 1.05rem;background:var(--paper-warm-fog);border-left:2.5px solid var(--accent-oedo);font-size:0.85rem;"><strong style="display:block;font-family:var(--font-serif);margin-bottom:0.3rem;">${esc(synth.one_line_formula)}</strong><span style="color:var(--ink-secondary);">${esc(synth.core_conclusion || "")}</span></div>` : ""}`;
    }
  }

  /* ---------- 12. Hall 08 — Personal Values (Balanced Bilingual Clamp + Search + Pagination) ---------- */
  function initHall08() {
    const d = DATA.hall_08_values;
    if (!d) return;

    const quotes = d.quotes || [];
    const filterRoot = $("#h08-period-filters");
    const toolbar = byId("h08-toolbar");
    const streamRoot = $("#h08-quotes-stream");
    const pager = byId("h08-pager");

    const periods = ["ALL", ...Array.from(new Set(quotes.map((q) => q.period).filter(Boolean)))];
    let curPeriod = "ALL";
    let query = "";
    let page = 1;
    let expandTextAll = false;
    let showAllPages = false;
    const expandedCards = new Set();

    const periodLabels = {
      ALL: "全部时期",
      P1: "P1 个人势 (18–19)",
      P2: "P2 跃升 (20–22)",
      P3: "P3 黑板 (2023)",
      P4: "P4 綺麗事 (24–25)",
      P5: "P5 独立 (2026)",
    };

    if (filterRoot) {
      filterRoot.innerHTML = periods
        .map((p) => {
          const cnt = p === "ALL" ? quotes.length : quotes.filter((q) => q.period === p).length;
          return `<button type="button" class="chip-btn ${p === "ALL" ? "is-active" : ""}" data-qp="${esc(p)}" role="tab" aria-selected="${p === "ALL"}">${esc(periodLabels[p] || p)}（${cnt}）</button>`;
        })
        .join("");
    }

    if (toolbar) {
      toolbar.innerHTML = `
        <input type="search" class="ledger-search" id="h08-search" placeholder="检索 40 条一手发言（日文/中文/编号）…" aria-label="检索一手语录">
        <div class="ledger-toolbar-right">
          <button type="button" class="chip-btn" id="h08-clamp-toggle">全部展开全文</button>
          <span class="ledger-count" id="h08-count"></span>
        </div>`;
    }

    function renderQuotesList() {
      if (!streamRoot) return;
      const qLower = query.trim().toLowerCase();
      const base = curPeriod === "ALL" ? quotes : quotes.filter((x) => x.period === curPeriod);
      const filtered = qLower
        ? base.filter((x) => `${x.id} ${x.date} ${x.media || ""} ${x.jp || ""} ${x.zh || ""} ${x.kireigoto_link || ""}`.toLowerCase().includes(qLower))
        : base;

      const perPage = page === 1 && !qLower && curPeriod === "ALL" && !showAllPages ? 6 : 8;
      const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
      page = Math.min(page, totalPages);
      const visible = showAllPages ? filtered : filtered.slice((page - 1) * perPage, page * perPage);

      const countEl = byId("h08-count");
      if (countEl) countEl.textContent = `显示 ${visible.length} / ${filtered.length} 条`;

      streamRoot.innerHTML = visible.length
        ? visible
            .map((q) => {
              const jpLong = (q.jp || "").length > 78;
              const zhLong = (q.zh || "").length > 78;
              const isLong = jpLong || zhLong;
              const isOpen = expandTextAll || expandedCards.has(q.id);
              return `
              <article class="quote-entry">
                <div>
                  <div class="quote-meta">
                    <span>${esc(q.id)} · ${esc(q.date)}</span>
                    <span>${esc(q.media)}</span>
                  </div>
                  <p class="quote-jp ${jpLong && !isOpen ? "is-clamped" : ""}" lang="ja" style="margin-top:0.45rem;">「${esc(q.jp)}」</p>
                  <p class="quote-zh ${zhLong && !isOpen ? "is-clamped" : ""}" style="margin-top:0.38rem;">${esc(q.zh)}</p>
                  ${isLong ? `<button type="button" class="inline-expand-btn" data-qexp="${esc(q.id)}" style="margin-top:0.35rem;">${isOpen ? "收起 ▴" : "展开全文 ▾"}</button>` : ""}
                </div>
                <div class="quote-foot">
                  ${esc(q.kireigoto_link || q.context || "")}
                  ${q.url ? ` · <a href="${esc(q.url)}" target="_blank" rel="noopener">原始来源 ↗</a>` : ""}
                </div>
              </article>`;
            })
            .join("")
        : `<p style="grid-column:1/-1;color:var(--ink-muted);">未找到匹配「${esc(query)}」的一手发言。</p>`;

      $$("[data-qexp]", streamRoot).forEach((b) => {
        b.addEventListener("click", () => {
          const id = b.dataset.qexp;
          if (expandedCards.has(id)) expandedCards.delete(id);
          else expandedCards.add(id);
          renderQuotesList();
        });
      });

      if (pager) {
        if (filtered.length <= 6 && !showAllPages) {
          pager.innerHTML = "";
        } else {
          pager.innerHTML = `
            <div class="pager-group">
              ${!showAllPages && totalPages > 1 ? `<button type="button" class="chip-btn" id="h08-prev" ${page <= 1 ? "disabled" : ""}>← 上一页</button><span class="pager-info">第 ${page} / ${totalPages} 页</span><button type="button" class="chip-btn" id="h08-next" ${page >= totalPages ? "disabled" : ""}>下一页 →</button>` : `<span class="pager-info">当前已全部展开（${filtered.length} 条）</span>`}
            </div>
            <button type="button" class="chip-btn" id="h08-all-toggle">${showAllPages ? "收起为分页浏览 ▴" : `展开全部 ${filtered.length} 条 ▾`}</button>`;
          $("#h08-prev", pager)?.addEventListener("click", () => { page = Math.max(1, page - 1); renderQuotesList(); });
          $("#h08-next", pager)?.addEventListener("click", () => { page = Math.min(totalPages, page + 1); renderQuotesList(); });
          $("#h08-all-toggle", pager)?.addEventListener("click", () => { showAllPages = !showAllPages; page = 1; renderQuotesList(); });
        }
      }
    }

    if (filterRoot) {
      const pickPeriod = (p) => {
        curPeriod = p;
        page = 1;
        showAllPages = false;
        $$(".chip-btn", filterRoot).forEach((b) => {
          const on = b.dataset.qp === curPeriod;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", String(on));
        });
        renderQuotesList();
      };
      $$(".chip-btn", filterRoot).forEach((b) => b.addEventListener("click", () => pickPeriod(b.dataset.qp)));
      attachTablistKeys(filterRoot, ".chip-btn", (b) => pickPeriod(b.dataset.qp), "horizontal");
    }

    const searchInp = byId("h08-search");
    if (searchInp) searchInp.addEventListener("input", () => { query = searchInp.value; page = 1; renderQuotesList(); });
    const clampBtn = byId("h08-clamp-toggle");
    if (clampBtn) {
      clampBtn.addEventListener("click", () => {
        expandTextAll = !expandTextAll;
        clampBtn.classList.toggle("is-active", expandTextAll);
        clampBtn.textContent = expandTextAll ? "切换紧凑摘要" : "全部展开全文";
        renderQuotesList();
      });
    }
    renderQuotesList();

    const contraRoot = $("#h08-contradictions");
    const contras = d.contradictions || [];
    let showAllContra = false;

    function renderContras() {
      if (!contraRoot || !contras.length) return;
      const defCount = window.innerWidth <= 720 ? 2 : 4;
      const list = showAllContra ? contras : contras.slice(0, defCount);
      contraRoot.innerHTML =
        list
          .map(
            (c) => `
          <article class="contra-item">
            <h4>${esc(c.id)} · ${esc(c.title)}</h4>
            <div class="contra-poles">
              <div class="contra-pole"><span>极点 A</span>${esc(typeof c.pole_a === "string" ? c.pole_a : (c.pole_a && (c.pole_a.statement || c.pole_a.position || c.pole_a.summary)) || "")}</div>
              <div class="contra-pole"><span>极点 B</span>${esc(typeof c.pole_b === "string" ? c.pole_b : (c.pole_b && (c.pole_b.statement || c.pole_b.position || c.pole_b.summary)) || "")}</div>
            </div>
            <p style="margin:0.65rem 0 0;font-size:0.83rem;color:var(--ink-secondary);">${esc(c.analytical_synthesis || "")}</p>
          </article>`
          )
          .join("") +
        (contras.length > defCount
          ? `<div style="grid-column:1/-1;padding-top:1rem;"><button type="button" class="chip-btn" id="h08-contra-toggle">${showAllContra ? `收起至前 ${defCount} 组核心矛盾 ▴` : `展开全部 ${contras.length} 组内在矛盾 ▾`}</button></div>`
          : "");
      $("#h08-contra-toggle", contraRoot)?.addEventListener("click", () => { showAllContra = !showAllContra; renderContras(); });
    }
    renderContras();

    controllers.hall08 = {
      focusSearch: (q) => {
        curPeriod = "ALL";
        query = q;
        page = 1;
        if (searchInp) searchInp.value = q;
        $$(".chip-btn", filterRoot).forEach((b) => b.classList.toggle("is-active", b.dataset.qp === "ALL"));
        renderQuotesList();
      },
    };
  }

  /* ---------- 13. Hall 09 — Dual-Column Debate ---------- */
  function initHall09() {
    const d = DATA.hall_09_counter_thesis;
    if (!d) return;

    const pairs = d.debate_pairs || [];
    const selRoot = $("#h09-selector");
    const arenaRoot = $("#h09-arena");
    let curIdx = 0;

    if (selRoot && pairs.length) {
      selRoot.innerHTML = pairs
        .map(
          (p, i) => `
        <button type="button" class="debate-tab ${i === 0 ? "is-active" : ""}" data-dp="${i}" role="tab" aria-selected="${i === 0}">
          <small>${esc(p.id)}</small>
          ${esc(p.axis_title)}
        </button>`
        )
        .join("");
    }

    function patchDebate(idx) {
      if (!arenaRoot || !pairs.length) return;
      curIdx = (idx + pairs.length) % pairs.length;
      const cur = pairs[curIdx];
      const L = cur.left_persist_rebel || {};
      const R = cur.right_quit_pivot || {};
      const cleanAnchor = (s) => String(s || "").replace(/\s*\[[SABCD]\]/g, "");

      $$(".debate-tab", selRoot).forEach((b, i) => {
        const on = i === curIdx;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", String(on));
        if (on) b.scrollIntoView({ inline: "nearest", block: "nearest" });
      });

      arenaRoot.innerHTML = `
        <h3 class="debate-question">${esc(cur.question_prompt)}</h3>
        <div class="debate-columns">
          <div class="debate-col debate-col-left">
            <div class="debate-side-tag">坚持与反抗的一侧 · ${esc(L.label || "坚持与反抗的理由")}</div>
            <h3>${esc(L.headline)}</h3>
            <p>${esc(L.argument)}</p>
            <div class="debate-anchor">文本与理论脉络：${esc(cleanAnchor(L.anchor_ref))}</div>
          </div>
          <div class="debate-col debate-col-right">
            <div class="debate-side-tag">放弃与转向的一侧 · ${esc(R.label || "放弃与转向的理由")}</div>
            <h3>${esc(R.headline)}</h3>
            <p>${esc(R.argument)}</p>
            <div class="debate-anchor">文本与理论脉络：${esc(cleanAnchor(R.anchor_ref))}</div>
          </div>
        </div>
        <div class="debate-synthesis"><strong>开放张力（不判胜负）：</strong>${esc(cur.tension_synthesis)}</div>
        <div class="lex-stepper">
          <button type="button" class="chip-btn" data-dp-step="-1">← 上一辩题</button>
          <span class="pager-info">${curIdx + 1} / ${pairs.length}</span>
          <button type="button" class="chip-btn" data-dp-step="1">下一辩题 →</button>
        </div>`;

      $$("[data-dp-step]", arenaRoot).forEach((b) => b.addEventListener("click", () => patchDebate(curIdx + Number(b.dataset.dpStep))));
    }

    if (selRoot) {
      $$(".debate-tab", selRoot).forEach((b) => b.addEventListener("click", () => patchDebate(Number(b.dataset.dp))));
      attachTablistKeys(selRoot, ".debate-tab", (b) => patchDebate(Number(b.dataset.dp)), "both");
    }
    patchDebate(0);

    const limRoot = $("#h09-limits");
    if (limRoot) {
      const fr = d.friend_reconstruction || {};
      const sl = d.song_limits || {};
      const frDims = (fr.friend_inner_world_reconstruction || []).slice(0, 3);
      const slBlinds = (sl.structural_limits_and_blindspots || []).slice(0, 3);
      limRoot.innerHTML = `
        <div class="afterword-box">
          <h4>替沉默的旧友说话：那句「会累的」背后的真实世界</h4>
          <p style="color:var(--ink-secondary);margin:0 0 0.65rem;">${esc((fr.asymmetric_timeline && fr.asymmetric_timeline.friend_stage) || "")}</p>
          <ul style="margin:0;padding-left:1.1rem;color:var(--ink-secondary);">${frDims.map((x) => `<li style="margin-bottom:0.35rem;"><strong>${esc(x.dimension)}：</strong>${esc(x.analysis)}</li>`).join("")}</ul>
        </div>
        <div class="afterword-box">
          <h4>《綺麗事》本身的视野边界（反神化诚实检视）</h4>
          <p style="color:var(--ink-secondary);margin:0 0 0.65rem;">它在自省上罕见地拆穿了自身的漂亮话与圆滑，但仍保留着“不愿停下者”的立场边界：</p>
          <ul style="margin:0;padding-left:1.1rem;color:var(--ink-secondary);">${slBlinds.map((x) => `<li style="margin-bottom:0.35rem;"><strong>${esc(x.aspect)}：</strong>${esc(x.analysis)}</li>`).join("")}</ul>
        </div>`;
    }

    controllers.hall09 = { selectPair: (i) => patchDebate(i) };
  }

  /* ---------- 14. Hall 10 — 29-Work Genealogy (Collision-Repelled SVG + Tooltip + #h10-index-bar) ---------- */
  function initHall10() {
    const d = DATA.hall_10_genealogy;
    if (!d) return;

    const works = d.works || [];
    const ctrlRoot = $("#h10-controls");
    const svgRoot = $("#h10-svg-wrap");
    const inspRoot = $("#h10-inspector");
    const indexBar = byId("h10-index-bar");
    const tipEl = byId("h10-tooltip");
    const modelsRoot = $("#h10-models");

    let curFilter = "ALL";
    let selectedId = (works.find((w) => w.title === "綺麗事") || works[0] || {}).id;

    const tierColor = { "Tier 1": "#8B4B5F", "Tier 2": "#25688F", "Tier 3": "#8A5228", "Tier 4": "#505B5E" };
    const tierNameZh = {
      "Tier 1": "第一级 · 词曲双全（生涯唯一）",
      "Tier 2": "第二级 · 本人亲笔作词",
      "Tier 3": "第三级 · 深度共创 / 委约",
      "Tier 4": "第四级 · 企划 / 商业单曲",
    };
    const filters = [
      { id: "ALL", label: `全部作品（${works.length}）` },
      { id: "SELF", label: "星街亲笔词/曲脊柱（Tier 1–2）" },
      { id: "TAKU", label: "TAKU INOUE 共振链" },
      { id: "ANCHOR", label: "核心对照曲（Stellar / ザイオン / 綺麗事 / だって僕は）" },
    ];

    function matchWork(w) {
      if (curFilter === "ALL") return true;
      if (curFilter === "SELF") return w.tier === "Tier 1" || w.tier === "Tier 2";
      if (curFilter === "TAKU") return Boolean(w.taku_involved);
      if (curFilter === "ANCHOR") return ["comet", "GHOST", "Stellar Stellar", "ザイオン", "綺麗事", "だって僕は", "ソワレ", "ビビデバ"].includes(w.title);
      return true;
    }

    const W = 720, H = 370, padL = 54, padR = 76, padT = 30, padB = 42;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const ptsArr = works.map((w) => {
      const m = String(w.date || "2022-01").match(/(\d{4})-(\d{2})/);
      const yr = m ? Number(m[1]) + (Number(m[2]) - 1) / 12 : 2022;
      const x = Math.max(padL + 10, Math.min(W - padR - 10, padL + ((yr - 2018.5) / 8.8) * plotW));
      const sc = w.scores || {};
      const inward = (Number(sc.loneliness || 0) + Number(sc.anger_and_rebellion || 0) + Number(sc.dissatisfaction_with_world || 0) + Number(sc.pursuit_of_perfection || 0)) / 4;
      const y = padT + ((5 - Math.min(5, Math.max(0, inward))) / 5) * plotH;
      return { id: w.id, x, y, w };
    });

    for (let iter = 0; iter < 32; iter++) {
      for (let i = 0; i < ptsArr.length; i++) {
        for (let j = i + 1; j < ptsArr.length; j++) {
          const dx = ptsArr[j].x - ptsArr[i].x;
          const dy = ptsArr[j].y - ptsArr[i].y;
          const dist = Math.hypot(dx, dy) || 0.1;
          if (dist < 22) {
            const push = (22 - dist) / 2;
            const ux = dx / dist, uy = dy / dist;
            ptsArr[i].x = Math.max(padL + 10, Math.min(W - padR - 10, ptsArr[i].x - ux * push));
            ptsArr[i].y = Math.max(padT + 10, Math.min(padT + plotH - 10, ptsArr[i].y - uy * push));
            ptsArr[j].x = Math.max(padL + 10, Math.min(W - padR - 10, ptsArr[j].x + ux * push));
            ptsArr[j].y = Math.max(padT + 10, Math.min(padT + plotH - 10, ptsArr[j].y + uy * push));
          }
        }
      }
    }
    const coords = new Map(ptsArr.map((p) => [p.id, p]));

    if (ctrlRoot) {
      ctrlRoot.innerHTML = filters
        .map((f) => `<button type="button" class="chip-btn ${f.id === "ALL" ? "is-active" : ""}" data-gf="${f.id}" role="tab" aria-selected="${f.id === "ALL"}">${esc(f.label)}</button>`)
        .join("");
    }

    if (svgRoot) {
      const takuPts = works.filter((w) => w.taku_involved).map((w) => {
        const c = coords.get(w.id);
        return `${c.x.toFixed(1)},${c.y.toFixed(1)}`;
      }).join(" ");
      const keyLabels = new Set(["comet", "GHOST", "Stellar Stellar", "ザイオン", "ビビデバ", "綺麗事", "だって僕は", "ソワレ"]);

      svgRoot.innerHTML = `
        <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;" role="img" aria-label="29首作品谱系坐标图">
          <rect width="${W}" height="${H}" fill="#FAFBFC" pointer-events="none"/>
          ${[2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]
            .map((yr) => {
              const x = padL + ((yr - 2018.5) / 8.8) * plotW;
              return `<line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${padT + plotH}" stroke="#1B252A" stroke-opacity="0.08" pointer-events="none"/>
                      <text x="${x.toFixed(1)}" y="${H - 14}" text-anchor="middle" fill="#6C7678" font-family="JetBrains Mono, monospace" font-size="10" pointer-events="none">${yr}</text>`;
            })
            .join("")}
          <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#1B252A" stroke-opacity="0.24" pointer-events="none"/>
          <text x="12" y="${padT + 14}" fill="#6C7678" font-family="Noto Sans SC, sans-serif" font-size="10" pointer-events="none">高内省/锋芒</text>
          <text x="12" y="${padT + plotH - 4}" fill="#6C7678" font-family="Noto Sans SC, sans-serif" font-size="10" pointer-events="none">低冲突/外放</text>
          <polyline points="${takuPts}" fill="none" stroke="#8B4B5F" stroke-opacity="0.32" stroke-width="1.3" stroke-dasharray="4 3" pointer-events="none"/>
          <circle id="h10-sel-ring" cx="0" cy="0" r="11" fill="none" stroke="#1B252A" stroke-width="1.8" pointer-events="none"/>
          ${works
            .map((w) => {
              const c = coords.get(w.id);
              const isKirei = w.title === "綺麗事";
              const col = tierColor[w.tier] || "#6C7678";
              const nearRight = c.x > W - padR - 48;
              const lx = nearRight ? c.x - 10 : c.x + (isKirei ? 15 : 9);
              const anchor = nearRight ? "end" : "start";
              return `
              <g class="h10-dot-g" data-wid="${esc(w.id)}" tabindex="0" role="button" aria-label="${esc(w.date)} ${esc(w.title)} (${esc(w.tier)})" style="cursor:pointer;">
                <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="15" fill="transparent"/>
                ${isKirei ? `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="13" fill="none" stroke="#8B4B5F" stroke-width="1.3" stroke-dasharray="2 2"/>` : ""}
                <circle class="h10-dot-core" cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${isKirei ? "6.8" : "5.4"}" fill="${col}" stroke="#FAFBFC" stroke-width="1.3"/>
                ${keyLabels.has(w.title) ? `<text x="${lx.toFixed(1)}" y="${(c.y + 4).toFixed(1)}" text-anchor="${anchor}" fill="#1B252A" font-family="Shippori Mincho, Noto Serif SC, serif" font-size="${isKirei ? "11.5" : "10"}" font-weight="${isKirei ? "700" : "500"}" pointer-events="none">${esc(w.title)}</text>` : ""}
              </g>`;
            })
            .join("")}
        </svg>
        <div style="display:flex;flex-wrap:wrap;gap:0.85rem;margin-top:0.65rem;padding-top:0.6rem;border-top:1px solid var(--rule-hairline);font-size:0.76rem;color:var(--ink-secondary);">
          <span><i style="display:inline-block;width:8px;height:8px;background:#8B4B5F;margin-right:4px;"></i>第一级 本人词曲</span>
          <span><i style="display:inline-block;width:8px;height:8px;background:#25688F;margin-right:4px;"></i>第二级 本人作词</span>
          <span><i style="display:inline-block;width:8px;height:8px;background:#8A5228;margin-right:4px;"></i>第三级 深度共创</span>
          <span><i style="display:inline-block;width:8px;height:8px;background:#505B5E;margin-right:4px;"></i>第四级 企划单曲</span>
          <span style="color:var(--accent-oedo);">虚线 = TAKU 共振链</span>
        </div>`;
    }

    if (indexBar) {
      indexBar.setAttribute("role", "tablist");
      indexBar.innerHTML = works
        .map(
          (w) => `<button type="button" class="work-chip" data-wchip="${esc(w.id)}" role="tab"><i class="work-tier-dot" style="background:${tierColor[w.tier] || "#505B5E"};"></i><span class="mono" style="opacity:0.65;">${esc((w.date || "").slice(2, 4))}</span><span>${esc(w.title)}</span></button>`
        )
        .join("");
    }

    function patchGenealogy(nextId = selectedId, scrollChip = true) {
      selectedId = nextId;
      const activeWorks = works.filter(matchWork);
      if (activeWorks.length && !activeWorks.some((w) => w.id === selectedId)) {
        selectedId = activeWorks[0].id;
      }

      $$(".chip-btn", ctrlRoot).forEach((b) => {
        const on = b.dataset.gf === curFilter;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", String(on));
      });

      const selCoord = coords.get(selectedId);
      const selRing = byId("h10-sel-ring");
      if (selRing && selCoord) {
        selRing.setAttribute("cx", selCoord.x.toFixed(1));
        selRing.setAttribute("cy", selCoord.y.toFixed(1));
      }

      $$(".h10-dot-g", svgRoot).forEach((g) => {
        const w = works.find((x) => x.id === g.dataset.wid);
        const onFilter = w ? matchWork(w) : true;
        const isSel = g.dataset.wid === selectedId;
        g.style.opacity = onFilter ? "1" : "0.14";
        g.style.pointerEvents = onFilter ? "auto" : "none";
        g.setAttribute("tabindex", onFilter ? "0" : "-1");
        const core = g.querySelector(".h10-dot-core");
        if (core) {
          core.setAttribute("r", isSel ? "7.6" : w && w.title === "綺麗事" ? "6.8" : "5.4");
          core.setAttribute("stroke", isSel ? "#1B252A" : "#FAFBFC");
          core.setAttribute("stroke-width", isSel ? "2" : "1.3");
        }
      });

      if (indexBar) {
        $$(".work-chip", indexBar).forEach((b) => {
          const w = works.find((x) => x.id === b.dataset.wchip);
          const onFilter = w ? matchWork(w) : true;
          const isSel = b.dataset.wchip === selectedId;
          b.classList.toggle("is-dimmed", !onFilter);
          b.classList.toggle("is-active", isSel);
          b.setAttribute("aria-selected", String(isSel));
          b.disabled = !onFilter;
          if (isSel && scrollChip) b.scrollIntoView({ inline: "nearest", block: "nearest" });
        });
      }

      if (inspRoot) {
        const w = works.find((x) => x.id === selectedId) || works[0];
        const visibleIds = activeWorks.map((x) => x.id);
        const pos = Math.max(0, visibleIds.indexOf(w.id));
        const sc = w.scores || {};
        inspRoot.innerHTML = `
          <div class="mono" style="font-size:0.75rem;color:var(--accent-oedo);margin-bottom:0.2rem;">${esc(w.date)} · ${esc(tierNameZh[w.tier] || w.tier)}</div>
          <h3>${esc(w.title)}</h3>
          <p style="margin:0 0 0.75rem;font-size:0.81rem;color:var(--ink-muted);">${esc(w.project)}</p>
          <dl class="quiet-credits" style="margin-bottom:0.8rem;">
            <div><dt>作词</dt><dd>${esc(w.lyricist)}</dd></div>
            <div><dt>作曲</dt><dd>${esc(w.composer)}</dd></div>
            <div><dt>编曲</dt><dd>${esc(w.arranger)}</dd></div>
            <div><dt>距离</dt><dd class="mono">${w.distance_to_kireigoto !== undefined && w.distance_to_kireigoto !== null ? esc(w.distance_to_kireigoto) + "（至《綺麗事》欧氏距离）" : "基准原点 (0.00)"}</dd></div>
          </dl>
          <p style="margin:0 0 0.7rem;font-size:0.85rem;color:var(--ink-secondary);">${esc(w.note || "")}</p>
          <div class="mono" style="font-size:0.75rem;color:var(--ink-muted);padding-top:0.55rem;border-top:1px solid var(--rule-hairline);">
            反叛 ${esc(sc.anger_and_rebellion)} · 孤独 ${esc(sc.loneliness)} · 理想 ${esc(sc.idealism)} · 完美欲 ${esc(sc.pursuit_of_perfection)} · 被看见 ${esc(sc.desire_to_be_seen)}
          </div>
          <div class="lex-stepper">
            <button type="button" class="chip-btn" id="h10-prev">← 上一首</button>
            <span class="pager-info">${pos + 1} / ${visibleIds.length}</span>
            <button type="button" class="chip-btn" id="h10-next">下一首 →</button>
          </div>`;

        $("#h10-prev", inspRoot)?.addEventListener("click", () => patchGenealogy(visibleIds[(pos - 1 + visibleIds.length) % visibleIds.length], true));
        $("#h10-next", inspRoot)?.addEventListener("click", () => patchGenealogy(visibleIds[(pos + 1) % visibleIds.length], true));
      }
    }

    if (ctrlRoot) {
      $$(".chip-btn", ctrlRoot).forEach((b) => b.addEventListener("click", () => { curFilter = b.dataset.gf; patchGenealogy(selectedId, false); }));
    }
    if (svgRoot) {
      $$(".h10-dot-g", svgRoot).forEach((g) => {
        const wid = g.dataset.wid;
        const w = works.find((x) => x.id === wid);
        const core = g.querySelector(".h10-dot-core");
        const tipText = w ? `${w.title}（${w.date.slice(0, 4)} · ${w.tier}）` : wid;
        g.addEventListener("click", () => patchGenealogy(wid, true));
        g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); patchGenealogy(wid, true); } });
        g.addEventListener("mouseenter", () => positionFixedTooltip(tipEl, core, tipText));
        g.addEventListener("focus", () => positionFixedTooltip(tipEl, core, tipText));
        g.addEventListener("mouseleave", () => { if (tipEl) tipEl.hidden = true; });
        g.addEventListener("blur", () => { if (tipEl) tipEl.hidden = true; });
      });
    }
    if (indexBar) {
      $$(".work-chip", indexBar).forEach((b) => b.addEventListener("click", () => patchGenealogy(b.dataset.wchip, false)));
      attachTablistKeys(indexBar, ".work-chip", (b) => patchGenealogy(b.dataset.wchip, true), "both");
    }

    patchGenealogy(selectedId, false);

    if (modelsRoot && d.models) {
      modelsRoot.innerHTML = d.models
        .map((m) => `<div class="model-score-col"><div class="sc-val">${esc(m.explanatory_power_score_10)} / 10</div><h4>${esc(m.model_id)} · ${esc(m.name_zh)}</h4><p style="margin:0;color:var(--ink-secondary);">${esc(m.verdict || m.core_claim)}</p></div>`)
        .join("");
    }

    controllers.hall10 = { selectWork: (id) => { curFilter = "ALL"; patchGenealogy(id, true); } };
  }

  /* ---------- 15. Hall 11 — Listeners' Lives ---------- */
  function initHall11() {
    const d = DATA.hall_11_listeners;
    if (!d) return;

    const vizRoot = $("#h11-viz");
    const lc = d.live_chat || {};
    const tl10 = lc.timeline_10s || [];

    if (vizRoot) {
      const W = 480, H = 135, padL = 28, padR = 12, padT = 16, padB = 24;
      const maxM = Math.max(1, ...tl10.map((x) => Number(x.messages || x.total || 0)));
      const bW = tl10.length ? (W - padL - padR) / tl10.length : 8;
      const chatBars = tl10
        .map((pt, i) => {
          const val = Number(pt.messages || pt.total || 0);
          const h = (val / maxM) * (H - padT - padB);
          const x = padL + i * bW;
          const sec = Number(pt.sec_start || i * 10);
          const isPeak = sec >= 220 && sec <= 280;
          return `<rect x="${x.toFixed(1)}" y="${(H - padB - h).toFixed(1)}" width="${Math.max(2, bW - 1).toFixed(1)}" height="${h.toFixed(1)}" fill="${isPeak ? "#8B4B5F" : "#335C6D"}" fill-opacity="${isPeak ? "0.9" : "0.55"}"/>`;
        })
        .join("");

      vizRoot.innerHTML = `
        <div class="reception-panel">
          <h3>算法注意力不平等：为什么必须潜入 10 赞以下的深水区</h3>
          <p style="margin:0 0 0.75rem;font-size:0.84rem;color:var(--ink-secondary);">1,056 条去重 YouTube 评论中，前 10 条热评吸走 <strong>42.66%</strong> 总点赞（基尼系数 <span class="mono">0.8668</span>），64 条长篇生命叙事沉没在 ≤10 赞区间。</p>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:0.75rem;border-top:1px solid var(--rule-hairline);padding-top:0.7rem;">
            <div><div class="mono" style="font-size:1.12rem;color:var(--accent-oedo);">0.8668</div><div style="font-size:0.75rem;color:var(--ink-muted);">点赞基尼系数</div></div>
            <div><div class="mono" style="font-size:1.12rem;">1,056</div><div style="font-size:0.75rem;color:var(--ink-muted);">去重独立评论</div></div>
            <div><div class="mono" style="font-size:1.12rem;color:var(--accent-sky);">64 条</div><div style="font-size:0.75rem;color:var(--ink-muted);">≤10赞深水长叙事</div></div>
          </div>
        </div>
        <div class="reception-panel">
          <h3>MV 首播 4,249 条实时弹幕每 10 秒情绪脉冲（2025-05-19）</h3>
          <p style="margin:0 0 0.45rem;font-size:0.82rem;color:var(--ink-secondary);">3:40–3:50 速率峰值（241 条）→ 4:10–4:20 泪目峰值（28 条）→ 4:30–4:40 掌声峰值（84 条）。</p>
          <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;" role="img" aria-label="MV首播弹幕每10秒脉冲图">
            <rect width="${W}" height="${H}" fill="#FCFBF8"/>
            ${chatBars}
            <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="#1B252A" stroke-opacity="0.2"/>
            <text x="4" y="${padT + 8}" fill="#505B5E" font-family="JetBrains Mono, monospace" font-size="9">${maxM}</text>
            <text x="4" y="${H - padB}" fill="#505B5E" font-family="JetBrains Mono, monospace" font-size="9">0</text>
            <text x="${padL}" y="${H - 7}" fill="#505B5E" font-family="JetBrains Mono, monospace" font-size="9">0:00</text>
            <text x="${(W * 0.5).toFixed(0)}" y="${H - 7}" text-anchor="middle" fill="#505B5E" font-family="JetBrains Mono, monospace" font-size="9">2:30</text>
            <text x="${W - padR}" y="${H - 7}" text-anchor="end" fill="#8B4B5F" font-family="JetBrains Mono, monospace" font-size="9">3:40–4:40 井喷</text>
          </svg>
        </div>`;
    }

    const stories = d.stories || [];
    const filtRoot = $("#h11-filters");
    const toolbar = byId("h11-toolbar");
    const listRoot = $("#h11-stories");
    const pager = byId("h11-pager");
    let curF = "ALL";
    let query = "";
    let page = 1;
    let expandTextAll = false;
    let showAllPages = false;
    const expandedCards = new Set();

    const stFilters = [
      { id: "ALL", label: `全部真实记忆（${stories.length}）` },
      { id: "LOW", label: `深埋低赞 ≤10赞（${stories.filter((s) => s.low_like).length}）` },
      { id: "WORK", label: "求职、职场与挫败" },
      { id: "CRIT", label: "反噬、异见与批评" },
      { id: "INTL", label: "跨语种与亲情告别" },
    ];

    function matchStory(s) {
      if (curF === "ALL") return true;
      if (curF === "LOW") return Boolean(s.low_like);
      if (curF === "WORK") return /career|work|adult|give_up|friend/i.test(s.category || "");
      if (curF === "CRIT") return /criti|dark|backlash|dissent|skeptic|crisis/i.test((s.category || "") + " " + (s.label || ""));
      if (curF === "INTL") return s.lang !== "ja" || /family|grief|mother|global|zh|en/i.test((s.category || "") + " " + (s.label || ""));
      return true;
    }

    if (filtRoot) {
      filtRoot.innerHTML = stFilters
        .map((f) => `<button type="button" class="chip-btn ${f.id === "ALL" ? "is-active" : ""}" data-sf="${f.id}" role="tab" aria-selected="${f.id === "ALL"}">${esc(f.label)}</button>`)
        .join("");
    }
    if (toolbar) {
      toolbar.innerHTML = `
        <input type="search" class="ledger-search" id="h11-search" placeholder="检索 36 段听众人生（职场、离职、批评、亲情…）" aria-label="检索听众记忆">
        <div class="ledger-toolbar-right">
          <button type="button" class="chip-btn" id="h11-clamp-toggle">全部展开全文</button>
          <span class="ledger-count" id="h11-count"></span>
        </div>`;
    }

    function renderStoriesList() {
      if (!listRoot) return;
      const qLower = query.trim().toLowerCase();
      const base = stories.filter(matchStory);
      const filtered = qLower
        ? base.filter((s) => `${s.id} ${s.label || ""} ${s.excerpt || ""} ${s.summary_zh || ""}`.toLowerCase().includes(qLower))
        : base;

      const perPage = page === 1 && !qLower && curF === "ALL" && !showAllPages ? 6 : 8;
      const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
      page = Math.min(page, totalPages);
      const visible = showAllPages ? filtered : filtered.slice((page - 1) * perPage, page * perPage);
      const cleanStoryLabel = (lbl) => String(lbl || "").replace(/\s*[\(（]\s*👍\s*\d+\s*[\)）]/g, "").trim();

      const countEl = byId("h11-count");
      if (countEl) countEl.textContent = `显示 ${visible.length} / ${filtered.length} 条`;

      listRoot.innerHTML = visible.length
        ? visible
            .map((st) => {
              const isLong = (st.excerpt || "").length > 90;
              const isOpen = expandTextAll || expandedCards.has(st.id);
              return `
              <article class="story-entry">
                <div class="story-head">
                  <span>${esc(st.id)} · ${esc(cleanStoryLabel(st.label))}</span>
                  <span class="story-likes">${st.low_like ? "深水区 · " : ""}${esc(st.platform)} · ${esc(st.likes)} 赞</span>
                </div>
                <blockquote class="story-excerpt ${isLong && !isOpen ? "is-clamped" : ""}" lang="${esc(st.lang || "ja")}">${esc(st.excerpt)}</blockquote>
                ${isLong ? `<button type="button" class="inline-expand-btn" data-sexp="${esc(st.id)}">${isOpen ? "收起 ▴" : "展开原评 ▾"}</button>` : ""}
                <p class="story-summary">${esc(st.summary_zh)}</p>
              </article>`;
            })
            .join("")
        : `<p style="grid-column:1/-1;color:var(--ink-muted);">未找到匹配「${esc(query)}」的听众记忆。</p>`;

      $$("[data-sexp]", listRoot).forEach((b) => {
        b.addEventListener("click", () => {
          const id = b.dataset.sexp;
          if (expandedCards.has(id)) expandedCards.delete(id);
          else expandedCards.add(id);
          renderStoriesList();
        });
      });

      if (pager) {
        if (filtered.length <= 6 && !showAllPages) {
          pager.innerHTML = "";
        } else {
          pager.innerHTML = `
            <div class="pager-group">
              ${!showAllPages && totalPages > 1 ? `<button type="button" class="chip-btn" id="h11-prev" ${page <= 1 ? "disabled" : ""}>← 上一页</button><span class="pager-info">第 ${page} / ${totalPages} 页</span><button type="button" class="chip-btn" id="h11-next" ${page >= totalPages ? "disabled" : ""}>下一页 →</button>` : `<span class="pager-info">当前已全部展开（${filtered.length} 条）</span>`}
            </div>
            <button type="button" class="chip-btn" id="h11-all-toggle">${showAllPages ? "收起为分页浏览 ▴" : `展开全部 ${filtered.length} 条 ▾`}</button>`;
          $("#h11-prev", pager)?.addEventListener("click", () => { page = Math.max(1, page - 1); renderStoriesList(); });
          $("#h11-next", pager)?.addEventListener("click", () => { page = Math.min(totalPages, page + 1); renderStoriesList(); });
          $("#h11-all-toggle", pager)?.addEventListener("click", () => { showAllPages = !showAllPages; page = 1; renderStoriesList(); });
        }
      }
    }

    if (filtRoot) {
      const pickF = (sf) => {
        curF = sf;
        page = 1;
        showAllPages = false;
        $$(".chip-btn", filtRoot).forEach((b) => {
          const on = b.dataset.sf === curF;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", String(on));
        });
        renderStoriesList();
      };
      $$(".chip-btn", filtRoot).forEach((b) => b.addEventListener("click", () => pickF(b.dataset.sf)));
      attachTablistKeys(filtRoot, ".chip-btn", (b) => pickF(b.dataset.sf), "horizontal");
    }

    const searchInp = byId("h11-search");
    if (searchInp) searchInp.addEventListener("input", () => { query = searchInp.value; page = 1; renderStoriesList(); });
    const clampBtn = byId("h11-clamp-toggle");
    if (clampBtn) {
      clampBtn.addEventListener("click", () => {
        expandTextAll = !expandTextAll;
        clampBtn.classList.toggle("is-active", expandTextAll);
        clampBtn.textContent = expandTextAll ? "切换紧凑摘要" : "全部展开全文";
        renderStoriesList();
      });
    }
    renderStoriesList();

    controllers.hall11 = {
      focusSearch: (q) => {
        curF = "ALL";
        query = q;
        page = 1;
        if (searchInp) searchInp.value = q;
        $$(".chip-btn", filtRoot).forEach((b) => b.classList.toggle("is-active", b.dataset.sf === "ALL"));
        renderStoriesList();
      },
    };
  }

  /* ---------- 16. Finale Literary Reading Sanctuary ---------- */
  function renderFinaleParagraph(p) {
    if (p === "---") return "<hr>";
    if (p.startsWith("*") && p.endsWith("*")) {
      const line = p.slice(1, -1);
      const kind = line.startsWith("P.S.") ? "postscript" : "signature";
      return `<p class="finale-${kind}"><em>${esc(line)}</em></p>`;
    }
    return `<p>${esc(p)}</p>`;
  }

  function initFinale() {
    const f = DATA.finale_essay;
    if (!f) return;

    const head = $("#finale-header");
    const toc = $("#finale-toc");
    const mobileToc = byId("finale-mobile-toc");
    const body = $("#finale-body");
    const controls = $("#finale-controls");
    const pctEl = byId("finale-pct");
    const etaEl = byId("finale-eta");
    const miniFill = byId("finale-mini-fill");
    const secs = f.sections || [];
    const totalChars = Number(f.cjk_char_count || 10870);
    const totalMin = Math.max(1, Math.round(totalChars / 480));

    if (head) {
      head.innerHTML = `
        <h2>${esc(f.title)}</h2>
        <p class="finale-subtitle">${esc(f.subtitle)}</p>
        <div class="finale-colophon">终章与后记 · 约 ${fmtNum(totalChars)} 字 · 预计细读 ${totalMin} 分钟 · 正文经独立文学审阅与全案事实精校定稿</div>`;
    }

    if (toc) {
      toc.innerHTML = secs
        .map((s, idx) => `<a href="#finale-sec-${idx + 1}" data-fsec="finale-sec-${idx + 1}" class="${idx === 0 ? "is-current" : ""}">${esc(s.heading)}</a>`)
        .join("");
    }

    let mobSelect = null;
    if (mobileToc) {
      mobileToc.innerHTML = `
        <select id="finale-mobile-select" aria-label="终章长文小节跳转" style="width:100%;padding:0.55rem 0.75rem;border:1px solid var(--rule-strong);background:var(--paper-white);color:var(--ink-primary);font-family:var(--font-serif);font-size:0.88rem;">
          ${secs.map((s, i) => `<option value="finale-sec-${i + 1}">目录 · ${esc(s.heading)}</option>`).join("")}
        </select>`;
      mobSelect = $("#finale-mobile-select", mobileToc);
      mobSelect.addEventListener("change", () => {
        activateHall({ hallId: "finale-reading", scrollTargetId: mobSelect.value }, { pushHash: true, isSameHallSmooth: true });
      });
    }

    if (body) {
      body.innerHTML = secs
        .map(
          (s, idx) => `
        <section id="finale-sec-${idx + 1}">
          <h3>${esc(s.heading)}</h3>
          ${(s.paragraphs || []).map(renderFinaleParagraph).join("")}
        </section>`
        )
        .join("");
    }

    const applyFinalePrefs = () => {
      document.body.dataset.finaleFont = appState.finaleFont;
      document.body.dataset.finalePaper = appState.finalePaper;
      if (appState.activeHall === "finale-reading") applyThemeForHall("finale-reading");
      if (controls) {
        $$("[data-ffont]", controls).forEach((b) => b.classList.toggle("is-active", b.dataset.ffont === appState.finaleFont));
        $$("[data-fpaper]", controls).forEach((b) => b.classList.toggle("is-active", b.dataset.fpaper === appState.finalePaper));
        const fb = $("#finale-focus-btn", controls);
        if (fb) {
          fb.classList.toggle("is-active", appState.finaleFocus);
          fb.setAttribute("aria-pressed", String(appState.finaleFocus));
          fb.textContent = appState.finaleFocus ? "退出专注" : "专注阅读";
        }
      }
    };

    if (controls) {
      controls.innerHTML = `
        <div class="finale-ctrl-group" role="group" aria-label="字号调节">
          <button type="button" class="finale-ctrl-btn" data-ffont="normal">字号 标准</button>
          <button type="button" class="finale-ctrl-btn" data-ffont="large">字号 舒朗</button>
        </div>
        <div class="finale-ctrl-group" role="group" aria-label="纸色切换">
          <button type="button" class="finale-ctrl-btn" data-fpaper="dawn">破晓</button>
          <button type="button" class="finale-ctrl-btn" data-fpaper="warm">暖纸</button>
          <button type="button" class="finale-ctrl-btn" data-fpaper="night">深夜</button>
        </div>
        <div class="finale-ctrl-group">
          <button type="button" class="finale-ctrl-btn" id="finale-focus-btn" aria-pressed="false">专注阅读</button>
        </div>`;

      $$("[data-ffont]", controls).forEach((b) =>
        b.addEventListener("click", () => {
          appState.finaleFont = b.dataset.ffont;
          safeSet(localStorage, "kg_finale_font", appState.finaleFont);
          applyFinalePrefs();
        })
      );
      $$("[data-fpaper]", controls).forEach((b) =>
        b.addEventListener("click", () => {
          appState.finalePaper = b.dataset.fpaper;
          safeSet(localStorage, "kg_finale_paper", appState.finalePaper);
          applyFinalePrefs();
        })
      );
      $("#finale-focus-btn", controls)?.addEventListener("click", () => {
        appState.finaleFocus = !appState.finaleFocus;
        document.body.classList.toggle("is-finale-focus", appState.finaleFocus);
        applyFinalePrefs();
      });
    }

    function updateFinaleProgress() {
      const secEls = $$("section[id^='finale-sec-']", body);
      if (!secEls.length) return;
      const doc = document.documentElement;
      const maxS = Math.max(1, doc.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxS));
      const pct = Math.round(ratio * 100);
      const remMin = Math.max(0, Math.ceil((1 - ratio) * totalMin));
      if (pctEl) pctEl.textContent = `${pct}%`;
      if (etaEl) etaEl.textContent = remMin > 0 ? `剩余约 ${remMin} 分钟` : "已读至文末";
      if (miniFill) miniFill.style.width = `${pct}%`;

      const headerH = (byId("site-header")?.offsetHeight || 58) + 90;
      let activeSecId = secEls[0].id;
      for (const s of secEls) {
        if (s.getBoundingClientRect().top <= headerH) activeSecId = s.id;
      }
      if (toc) {
        $$("a[data-fsec]", toc).forEach((a) => a.classList.toggle("is-current", a.dataset.fsec === activeSecId));
      }
      if (mobSelect && mobSelect.value !== activeSecId) mobSelect.value = activeSecId;
    }

    applyFinalePrefs();
    controllers.finale = { onScroll: updateFinaleProgress };
  }

  /* ---------- 17. Hall 12 — Research Archive (Search + 10/Page Pagination + Compact Ledger) ---------- */
  function initHall12() {
    const d = DATA.hall_12_archive;
    if (!d) return;

    const tabsRoot = $("#h12-tabs");
    const subRoot = $("#h12-subbar");
    const bodyRoot = $("#h12-body");
    const pagerRoot = byId("h12-pager");

    let curTab = "bedrock";
    let bfDomain = "ALL";
    let xCat = "ALL";
    let srcSub = "tweets";
    let query = "";
    let page = 1;
    let showAll = false;
    const perPage = 10;

    function paginate(arr) {
      const total = arr.length;
      if (showAll || total <= perPage) return { slice: arr, pages: 1, total };
      const pages = Math.max(1, Math.ceil(total / perPage));
      page = Math.min(page, pages);
      return { slice: arr.slice((page - 1) * perPage, page * perPage), pages, total };
    }

    function renderPager(pages, total) {
      if (!pagerRoot) return;
      if (total <= perPage && !showAll) {
        pagerRoot.innerHTML = "";
        return;
      }
      pagerRoot.innerHTML = `
        <div class="pager-group">
          ${!showAll && pages > 1 ? `<button type="button" class="chip-btn" id="h12-prev" ${page <= 1 ? "disabled" : ""}>← 上一页</button><span class="pager-info">第 ${page} / ${pages} 页（共 ${total} 条）</span><button type="button" class="chip-btn" id="h12-next" ${page >= pages ? "disabled" : ""}>下一页 →</button>` : `<span class="pager-info">当前已展开全部 ${total} 条</span>`}
        </div>
        <button type="button" class="chip-btn" id="h12-all">${showAll ? "恢复 10 条/页分页 ▴" : `展开全部 ${total} 条 ▾`}</button>`;
      $("#h12-prev", pagerRoot)?.addEventListener("click", () => { page = Math.max(1, page - 1); renderArchiveBody(); });
      $("#h12-next", pagerRoot)?.addEventListener("click", () => { page = Math.min(pages, page + 1); renderArchiveBody(); });
      $("#h12-all", pagerRoot)?.addEventListener("click", () => { showAll = !showAll; page = 1; renderArchiveBody(); });
    }

    function bfBucket(dom) {
      const s = String(dom || "");
      if (/Creation|Exhibition|创作|职员|展览|社会学/i.test(s) && !/价值观/i.test(s)) return "creation";
      if (/Linguistics|Lyrics|日语|语言|语用|歌词/i.test(s)) return "language";
      if (/Music|Vocal|音乐|音频|人声|声学|断句|谐波/i.test(s)) return "acoustic";
      if (/MV|Live|CRT|CloverWorks|光が丘|视觉|星瞳|素描|原画|现场|演出|生物蜕变|地下铁|分镜|叠化|3DCGI/i.test(s)) return "visual_live";
      if (/Psychology|Philosophy|心理|哲学|伦理|反命题/i.test(s)) return "mind_ethics";
      return "social_genealogy";
    }

    function renderSubbar() {
      let extraChips = "";
      if (curTab === "bedrock") {
        const bfs = d.bedrock_facts || [];
        const bfBuckets = [
          { id: "ALL", label: "全部领域" },
          { id: "creation", label: "创作与展览" },
          { id: "language", label: "日语与叙述" },
          { id: "acoustic", label: "声学与人声" },
          { id: "visual_live", label: "MV 与现场" },
          { id: "mind_ethics", label: "心理与哲学" },
          { id: "social_genealogy", label: "谱系与听众" },
        ];
        extraChips = `<div class="filter-row">${bfBuckets
          .map((bk) => {
            const cnt = bk.id === "ALL" ? bfs.length : bfs.filter((x) => bfBucket(x.domain) === bk.id).length;
            return `<button type="button" class="chip-btn ${bk.id === bfDomain ? "is-active" : ""}" data-dm="${esc(bk.id)}">${esc(bk.label)}（${cnt}）</button>`;
          })
          .join("")}</div>`;
      } else if (curTab === "sources") {
        const psCount = (d.primary_sources || []).length;
        const tws = (d.x_archive && d.x_archive.tweets) || [];
        const xCatLabels = {
          ALL: "全部 X 推文",
          suisei_values_2018_2026: "星街价值观",
          suisei_kireigoto: "《綺麗事》发言",
          music_staff: "编曲乐手",
          mv_and_exhibition_staff: "MV 与展陈",
          community_analysis: "社区分析",
          x1_unique: "X1 补充",
        };
        const cats = ["ALL", ...Array.from(new Set(tws.map((t) => t.category).filter(Boolean)))];
        extraChips = `
          <div class="filter-row">
            <button type="button" class="chip-btn ${srcSub === "primary" ? "is-active" : ""}" data-srcsub="primary">一手核心文献（${psCount}）</button>
            <button type="button" class="chip-btn ${srcSub === "tweets" ? "is-active" : ""}" data-srcsub="tweets">双库 X 考古档案（${tws.length}）</button>
          </div>
          ${
            srcSub === "tweets"
              ? `<div class="filter-row">${cats
                  .map((c) => {
                    const cnt = c === "ALL" ? tws.length : tws.filter((t) => t.category === c).length;
                    return `<button type="button" class="chip-btn ${c === xCat ? "is-active" : ""}" data-xc="${esc(c)}">${esc(xCatLabels[c] || c)}（${cnt}）</button>`;
                  })
                  .join("")}</div>`
              : ""
          }`;
      }

      subRoot.innerHTML = `
        <div class="ledger-toolbar">
          <input type="search" class="ledger-search" id="h12-search" value="${esc(query)}" placeholder="即时检索当前档案卷（编号、关键词、作者或结论）…" aria-label="检索研究档案馆">
          <div class="ledger-toolbar-right"><span class="ledger-count" id="h12-match-count"></span></div>
        </div>
        ${extraChips}`;

      $("#h12-search", subRoot)?.addEventListener("input", (e) => {
        query = e.target.value;
        page = 1;
        renderArchiveBody();
      });
      $$("[data-dm]", subRoot).forEach((b) => b.addEventListener("click", () => { bfDomain = b.dataset.dm; page = 1; renderSubbar(); renderArchiveBody(); }));
      $$("[data-srcsub]", subRoot).forEach((b) => b.addEventListener("click", () => { srcSub = b.dataset.srcsub; page = 1; showAll = false; renderSubbar(); renderArchiveBody(); }));
      $$("[data-xc]", subRoot).forEach((b) => b.addEventListener("click", () => { xCat = b.dataset.xc; page = 1; renderSubbar(); renderArchiveBody(); }));
    }

    function renderArchiveBody() {
      const q = query.trim().toLowerCase();
      const setCount = (shown, total) => {
        const el = byId("h12-match-count");
        if (el) el.textContent = `显示 ${shown} / ${total} 条`;
      };

      if (curTab === "bedrock") {
        const bfs = d.bedrock_facts || [];
        const domF = bfDomain === "ALL" ? bfs : bfs.filter((x) => bfBucket(x.domain) === bfDomain);
        const filtered = q ? domF.filter((bf) => `${bf.id} ${bf.domain || ""} ${bf.statement || ""} ${bf.quantitative_anchor || ""}`.toLowerCase().includes(q)) : domF;
        const { slice, pages, total } = paginate(filtered);
        setCount(slice.length, total);

        bodyRoot.innerHTML = `
          <div class="archive-ledger-grid">
            ${
              slice.length
                ? slice
                    .map(
                      (bf) => `
                  <details class="archive-ledger-row">
                    <summary>
                      <strong class="mono">${esc(bf.id)}</strong>
                      <span>${esc(bf.statement)}</span>
                      <span style="display:flex;gap:0.35rem;flex-wrap:wrap;justify-content:flex-end;">${gradeBadge("事实", bf.fact_grade)}${gradeBadge("意图", bf.intent_grade)}</span>
                    </summary>
                    <div class="archive-ledger-detail">
                      <div class="mono" style="font-size:0.76rem;color:var(--ink-muted);margin-bottom:0.35rem;">领域：${esc(bf.domain)} ｜ 支持组：${esc((bf.supporting_groups || []).join(", "))}</div>
                      ${bf.quantitative_anchor ? `<p class="mono" style="font-size:0.79rem;color:var(--accent-oedo);margin:0 0 0.45rem;">量化锚点：${esc(bf.quantitative_anchor)}</p>` : ""}
                      <div class="archive-meta-grid">
                        <div><strong>竞争性解释：</strong>${esc(Array.isArray(bf.competing_explanations) ? bf.competing_explanations.join("；") : bf.competing_explanations || "")}</div>
                        <div><strong>可证伪条件：</strong>${esc(Array.isArray(bf.falsifiers) ? bf.falsifiers.join("；") : bf.falsifiers || "")}</div>
                      </div>
                    </div>
                  </details>`
                    )
                    .join("")
                : `<p style="padding:1.2rem;color:var(--ink-muted);">无匹配基石事实。</p>`
            }
          </div>`;
        renderPager(pages, total);
      } else if (curTab === "errata") {
        const err = d.errata || [];
        const pa = d.prompt_audit || [];
        const errF = q ? err.filter((e) => `${e.id} ${e.target || ""} ${e.issue || ""} ${e.resolution || ""}`.toLowerCase().includes(q)) : err;
        const { slice, pages, total } = paginate(errF);
        setCount(slice.length, total);

        bodyRoot.innerHTML = `
          <h3 class="subhead" style="margin-top:0;">三轮反方审校勘误总表（共 ${err.length} 项，P0/P1 全部闭环）</h3>
          <table class="archive-table" style="margin-bottom:1.2rem;">
            <thead><tr><th>ID</th><th>轮次 / 级别</th><th>涉及组</th><th>发现缺陷</th><th>修正与核验</th></tr></thead>
            <tbody>
              ${slice.map((e) => `<tr><td class="mono">${esc(e.id)}</td><td class="mono">${esc(e.round)} · ${esc(e.severity)}</td><td class="mono">${esc(e.target)}</td><td>${esc(e.issue)}</td><td>${esc(e.resolution)}</td></tr>`).join("")}
            </tbody>
          </table>
          <div class="archive-ledger-grid">
            <details class="archive-ledger-row">
              <summary><strong class="mono">AUDIT</strong><span>展开十大初始研究命题压力测试与纠偏记录（${pa.length} 项）</span><span class="mono" style="color:var(--accent-oedo);">点击展开 ▾</span></summary>
              <div class="archive-ledger-detail" style="padding-left:1rem;">
                <table class="archive-table">
                  <thead><tr><th>编号</th><th>初始设问</th><th>裁决</th><th>实证纠偏</th></tr></thead>
                  <tbody>${pa.map((p) => `<tr><td class="mono">${esc(p.id)}</td><td>${esc(p.initial_proposition)}</td><td class="mono" style="color:var(--accent-oedo);">${esc(p.verdict)}</td><td>${esc(p.evidence_correction)}</td></tr>`).join("")}</tbody>
                </table>
              </div>
            </details>
          </div>`;
        renderPager(pages, total);
      } else if (curTab === "resolutions") {
        const res = d.resolutions || [];
        const cont = d.contested || [];
        const resF = q ? res.filter((r) => `${r.id} ${r.topic || ""} ${r.ruling || ""}`.toLowerCase().includes(q)) : res;
        const { slice, pages, total } = paginate(resF);
        setCount(slice.length, total);

        bodyRoot.innerHTML = `
          <h3 class="subhead" style="margin-top:0;">跨组核心冲突终审裁决（共 ${res.length} 项）</h3>
          <div class="archive-ledger-grid" style="margin-bottom:1.2rem;">
            ${slice
              .map(
                (r) => `
              <details class="archive-ledger-row">
                <summary><strong class="mono">${esc(r.id)}</strong><span><strong>${esc(r.topic)}</strong></span><span class="mono" style="font-size:0.75rem;color:var(--accent-oedo);">${esc((r.groups || []).join(" vs "))}</span></summary>
                <div class="archive-ledger-detail"><p style="margin:0.45rem 0 0;color:var(--ink-primary);">${esc(r.ruling)}</p></div>
              </details>`
              )
              .join("")}
          </div>
          <div class="archive-ledger-grid">
            <details class="archive-ledger-row">
              <summary><strong class="mono">DOWN</strong><span>展开八项降级或推翻的争议主张（${cont.length} 项）</span><span class="mono" style="color:#9c3838;">点击展开 ▾</span></summary>
              <div class="archive-ledger-detail" style="padding-left:1rem;">
                <table class="archive-table">
                  <thead><tr><th>原主张</th><th>原评级</th><th>终审评级</th><th>降级理由</th></tr></thead>
                  <tbody>${cont.map((c) => `<tr><td>${esc(c.claim)}</td><td class="mono">${esc(c.original_grade)}</td><td class="mono" style="color:#9c3838;">${esc(c.final_grade)}</td><td>${esc(c.reason)}</td></tr>`).join("")}</tbody>
                </table>
              </div>
            </details>
          </div>`;
        renderPager(pages, total);
      } else if (curTab === "sources") {
        const ps = d.primary_sources || [];
        const xa = d.x_archive || {};
        const xr = d.x_reconciliation || {};
        const tweets = xa.tweets || [];

        if (srcSub === "primary") {
          const psF = q ? ps.filter((s) => `${s.id} ${s.title || ""} ${s.publisher || ""} ${s.date || ""}`.toLowerCase().includes(q)) : ps;
          const { slice, pages, total } = paginate(psF);
          setCount(slice.length, total);
          bodyRoot.innerHTML = `
            <table class="archive-table">
              <thead><tr><th>编号</th><th>文献标题与媒体</th><th>日期</th><th>级别</th><th>链接</th></tr></thead>
              <tbody>
                ${slice.map((s) => `<tr><td class="mono">${esc(s.id)}</td><td><strong>${esc(s.title)}</strong><br><span style="color:var(--ink-muted);font-size:0.76rem;">${esc(s.publisher)} · ${esc(s.author_or_interviewer || "")}</span></td><td class="mono" style="white-space:nowrap;">${esc(s.date)}</td><td>${gradeBadge("", s.factual_level)}</td><td>${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">原始页 ↗</a>` : "—"}</td></tr>`).join("")}
              </tbody>
            </table>`;
          renderPager(pages, total);
        } else {
          const catFiltered = xCat === "ALL" ? tweets : tweets.filter((t) => t.category === xCat);
          const twF = q
            ? catFiltered.filter((tw) => `${tw.author_handle || ""} ${tw.date_jst || ""} ${tw.text_jp || ""} ${tw.context_zh || ""} ${tw.summary_zh || ""}`.toLowerCase().includes(q))
            : catFiltered;
          const { slice, pages, total } = paginate(twF);
          setCount(slice.length, total);

          bodyRoot.innerHTML = `
            <div class="honesty-callout">
              <h4>双引擎 X / Twitter 历史考古合并档案（${esc(xa.union_count || tweets.length)} 唯一 Status ID）</h4>
              <p style="margin:0;color:var(--ink-secondary);">交集 ${esc(xr.intersection_count || 12)} 帖、X1 独有 ${esc(xr.x1_only_count || 22)} 帖、X2 独有 ${esc(xr.x2_only_count || 60)} 帖；全部 ${esc(xa.anonymized_ordinary_accounts || 16)} 位普通听众账号已匿名脱敏。</p>
            </div>
            <table class="archive-table">
              <thead><tr><th>日期 (JST)</th><th>发帖人 / 身份</th><th>来源</th><th>摘录与中文要点</th></tr></thead>
              <tbody>
                ${slice
                  .map(
                    (tw) => `<tr>
                    <td class="mono" style="white-space:nowrap;">${esc(tw.date_jst || "")}</td>
                    <td><strong>${esc(tw.author_handle)}</strong><br><span style="color:var(--ink-muted);font-size:0.75rem;">${esc(tw.author_role || "")}</span></td>
                    <td class="mono" style="font-size:0.74rem;">${esc((tw.sources || []).join("+"))}</td>
                    <td>
                      <div lang="ja" style="font-size:0.81rem;margin-bottom:0.25rem;">${esc((tw.text_jp || "").slice(0, 150))}${(tw.text_jp || "").length > 150 ? "…" : ""}</div>
                      <div style="color:var(--ink-secondary);font-size:0.78rem;">${esc(tw.context_zh || tw.summary_zh || tw.relevance || "")} ${tw.url ? `<a href="${esc(tw.url)}" target="_blank" rel="noopener">原帖 ↗</a>` : ""}</div>
                    </td>
                  </tr>`
                  )
                  .join("")}
              </tbody>
            </table>`;
          renderPager(pages, total);
        }
      } else if (curTab === "methods") {
        const ind = d.independence_statement || {};
        const scores = d.group_scores || [];
        const scF = q ? scores.filter((g) => `${g.group} ${g.title} ${(g.key_verified_contributions || []).join(" ")}`.toLowerCase().includes(q)) : scores;
        const { slice, pages, total } = paginate(scF);
        setCount(slice.length, total);

        bodyRoot.innerHTML = `
          <div class="honesty-callout">
            <h4>认识论独立度诚实声明（拒绝伪造“独立学术团队共识”）</h4>
            <p style="margin:0;color:var(--ink-secondary);">${esc(ind.honest_epistemic_disclaimer || "")}</p>
          </div>
          <h3 class="subhead" style="margin-top:0;">十八支研究小组终审质量评分（均分 ${esc(DATA.meta.audit_mean_score)} / 100）</h3>
          <table class="archive-table">
            <thead><tr><th>组别</th><th>研究主题</th><th>首轮</th><th>终审</th><th>核心核验贡献</th></tr></thead>
            <tbody>
              ${slice.map((g) => `<tr><td class="mono"><strong>${esc(g.group)} 组</strong></td><td>${esc(g.title)}</td><td class="mono">${g.round1_score ?? "二轮首审"}</td><td class="mono" style="color:var(--accent-oedo);font-weight:500;">${esc(g.final_score_100)} / 100</td><td style="color:var(--ink-secondary);">${esc((g.key_verified_contributions || []).slice(0, 2).join("；"))}</td></tr>`).join("")}
            </tbody>
          </table>`;
        renderPager(pages, total);
      } else if (curTab === "credits") {
        const tel = d.telemetry || {};
        const tot = tel.totals || {};
        const agents = tel.agents || [];
        const agF = q ? agents.filter((a) => `${a.group} ${a.role} ${a.model}`.toLowerCase().includes(q)) : agents;
        const { slice, pages, total } = paginate(agF);
        setCount(slice.length, total);

        bodyRoot.innerHTML = `
          <div class="honesty-callout">
            <h4>研究署名与多智能体协同说明</h4>
            <ul style="margin:0.45rem 0 0;padding-left:1.15rem;color:var(--ink-secondary);">
              <li><strong>lux032</strong>：项目发起人、总策划、资料支持与最终审阅。</li>
              <li><strong>Astra (ChatGPT)</strong>：研究框架设计、核心命题设计、反方研究设计与终章文学方向。</li>
              <li><strong>执行研究与审校 AI 模型</strong>：<strong>Gemini Neon</strong>（主控、A–M 研究组、I2/I3 电影视觉考古、三轮终审与展览工程）× <strong>Grok 4.7</strong>（X1/X2/X3 深度 X 历史考古）。</li>
            </ul>
          </div>
          <div class="phonetic-strip" style="margin-bottom:1.25rem;">
            <div class="ph-cell"><div class="ph-val mono">${esc(tel.total_agents || agents.length)} 个</div><div class="ph-desc">独立研究/审校会话总数</div></div>
            <div class="ph-cell"><div class="ph-val mono">${fmtNum(tot.total_tokens_known)}+</div><div class="ph-desc">本地日志实测总 Token</div></div>
            <div class="ph-cell"><div class="ph-val mono">${fmtNum(tot.tool_calls_known)}+</div><div class="ph-desc">本地日志实测工具调用</div></div>
            <div class="ph-cell"><div class="ph-val mono">${esc(tel.wall_clock_min)} 分钟</div><div class="ph-desc">总挂钟时长（并行 ${esc(tot.parallel_agent_min_total)} 分）</div></div>
          </div>
          <table class="archive-table">
            <thead><tr><th>编号</th><th>角色分工</th><th>模型</th><th>轮次/工具</th><th>非缓存输入</th><th>缓存命中</th><th>输出</th><th>总 Token</th><th>耗时(分)</th></tr></thead>
            <tbody>
              ${slice.map((a) => `<tr><td class="mono"><strong>${esc(a.group)}</strong></td><td>${esc(a.role)}</td><td class="mono" style="font-size:0.75rem;">${esc(a.model)}</td><td class="mono">${fmtNum(a.planner_turns)} / ${fmtNum(a.tool_calls)}</td><td class="mono">${fmtNum(a.input_tokens)}</td><td class="mono">${fmtNum(a.cache_read_tokens)}</td><td class="mono">${fmtNum(a.output_tokens)}</td><td class="mono" style="color:var(--accent-oedo);">${fmtNum(a.total_tokens)}</td><td class="mono">${esc(a.active_min ?? a.duration_min ?? "未导出")}</td></tr>`).join("")}
            </tbody>
          </table>`;
        renderPager(pages, total);
      }
      window.requestAnimationFrame(updateScrollProgress);
    }

    function switchArchiveTab(nextTab, presetQuery = "") {
      curTab = nextTab;
      query = presetQuery;
      page = 1;
      showAll = false;
      $$(".archive-tab", tabsRoot).forEach((b) => {
        const on = b.dataset.a12 === curTab;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", String(on));
      });
      renderSubbar();
      renderArchiveBody();
    }

    if (tabsRoot) {
      $$(".archive-tab", tabsRoot).forEach((b) => b.addEventListener("click", () => switchArchiveTab(b.dataset.a12, "")));
      attachTablistKeys(tabsRoot, ".archive-tab", (b) => switchArchiveTab(b.dataset.a12, ""), "horizontal");
    }
    switchArchiveTab("bedrock", "");

    controllers.hall12 = {
      openTabWithQuery: (tab, q) => {
        if (tab === "sources") srcSub = "tweets";
        switchArchiveTab(tab, q);
      },
    };
  }

  /* ---------- Bootstrap ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    initLightbox();
    initHall02();
    initHall03();
    initHall04();
    initHall05();
    initHallMV();
    initHall06();
    initHall07();
    initHall08();
    initHall09();
    initHall10();
    initHall11();
    initFinale();
    initHall12();
    initRouterAndChrome();
    initSearchModal();

    activateHall(resolveHash(location.hash), { pushHash: false });
  });
})();
