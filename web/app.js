/* ============================================================================
   星街すいせい《綺麗事》— 十二展厅数字展览交互主控脚本
   Works identically over HTTP and file:// without external JS dependencies.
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

  /* ---------- 0. Navigation, Scroll Progress & Darkroom Header Sync ---------- */
  function initChrome() {
    const header = $("#site-header");
    const progressBar = $("#scroll-progress");
    const navLinks = $$("#hall-nav a");
    const sections = $$("main > section[id]");
    const drawerBtn = $("#drawer-btn");
    const mobileDrawer = $("#mobile-drawer");

    function updateProgress() {
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100));
      if (progressBar) progressBar.style.width = pct.toFixed(2) + "%";

      // Determine current section by viewport upper third
      const pivot = window.scrollY + window.innerHeight * 0.28;
      let activeId = sections[0] ? sections[0].id : "hall-01";
      for (const sec of sections) {
        if (sec.offsetTop <= pivot) activeId = sec.id;
      }

      navLinks.forEach((a) => {
        const isCurr = a.getAttribute("href") === "#" + activeId;
        a.classList.toggle("is-current", isCurr);
      });

      const darkZones = [$("#hall-mv"), $("#hall-06")].filter(Boolean);
      if (header && darkZones.length) {
        const hh = (header.offsetHeight || 60) + 16;
        const inDark = darkZones.some((z) => {
          const r = z.getBoundingClientRect();
          return r.top <= hh && r.bottom > hh;
        });
        header.classList.toggle("is-dark", inDark);
      }
    }
    window.__syncHeader = updateProgress;

    let ticking = false;
    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          window.requestAnimationFrame(() => {
            updateProgress();
            ticking = false;
          });
          ticking = true;
        }
      },
      { passive: true }
    );
    window.addEventListener("resize", updateProgress, { passive: true });
    updateProgress();

    if (drawerBtn && mobileDrawer) {
      const closeDrawer = () => {
        mobileDrawer.hidden = true;
        drawerBtn.setAttribute("aria-expanded", "false");
      };
      drawerBtn.addEventListener("click", () => {
        const nextOpen = mobileDrawer.hidden;
        mobileDrawer.hidden = !nextOpen;
        drawerBtn.setAttribute("aria-expanded", String(nextOpen));
      });
      $$("a", mobileDrawer).forEach((a) => a.addEventListener("click", closeDrawer));
      window.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !mobileDrawer.hidden) closeDrawer();
      });
    }
  }

  /* ---------- 02 — Creation Archaeology ---------- */
  function initHall02() {
    const d = DATA.hall_02_creation;
    if (!d) return;

    // 7-stage workflow band
    const wfRoot = $("#h02-workflow");
    const stages = d.workflow_stages || [];
    let activeStage = 0;

    function renderWorkflow() {
      if (!wfRoot || !stages.length) return;
      const cur = stages[activeStage] || stages[0];
      const btns = stages
        .map(
          (st, idx) => `
        <button type="button" class="wf-step ${idx === activeStage ? "is-active" : ""}" data-wf="${idx}">
          <span class="wf-num">0${esc(st.stage || idx + 1)}</span>
          <span class="wf-name">${esc(st.name)}</span>
          <span class="wf-time">${esc(st.timeframe)}</span>
        </button>`
        )
        .join("");

      const detail = `
        <div class="wf-detail-drawer">
          <div>
            <strong>阶段 ${esc(cur.stage)} · ${esc(cur.name)}</strong>
            <p style="margin:0.45rem 0 0;color:var(--ink-secondary);">${esc(cur.mechanism)}</p>
          </div>
          <div>
            <strong>主导者：${esc(cur.actor)}（${esc(cur.timeframe)}）</strong>
            <p style="margin:0.45rem 0 0;color:var(--ink-secondary);">${esc(cur.technical_or_psychological_state)}</p>
          </div>
        </div>`;

      wfRoot.innerHTML = btns + detail;
      $$(".wf-step", wfRoot).forEach((btn) => {
        btn.addEventListener("click", () => {
          activeStage = Number(btn.dataset.wf);
          renderWorkflow();
        });
      });
    }
    renderWorkflow();

    // Timeline with 5 curated Chinese macro-era filters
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
      { id: "era1", label: "前史与积累 (2018–23)" },
      { id: "era2", label: "构思与制作 (2024)" },
      { id: "era3", label: "首演与专辑 (24.12–25.02)" },
      { id: "era4", label: "展览与 MV (25.05–08)" },
      { id: "era5", label: "2026 余响" },
    ];
    let curPhase = "all";

    const filterRoot = $("#h02-phase-filters");
    const tlRoot = $("#h02-timeline");

    function renderTimeline() {
      if (filterRoot) {
        filterRoot.innerHTML = eras
          .map((e) => {
            const cnt = e.id === "all" ? tl.length : tl.filter((x) => eraOf(x) === e.id).length;
            return `<button type="button" class="chip-btn ${e.id === curPhase ? "is-active" : ""}" data-ph="${esc(e.id)}" role="tab" aria-selected="${e.id === curPhase}">${esc(e.label)}（${cnt}）</button>`;
          })
          .join("");
        $$(".chip-btn", filterRoot).forEach((b) => {
          b.addEventListener("click", () => {
            curPhase = b.dataset.ph;
            renderTimeline();
          });
        });
      }

      if (tlRoot) {
        const items = curPhase === "all" ? tl : tl.filter((x) => eraOf(x) === curPhase);
        tlRoot.innerHTML = items
          .map(
            (ev) => `
          <li class="chronicle-item">
            <div class="chronicle-date">${esc(ev.date)}</div>
            <div class="chronicle-body">
              <p>${esc(ev.event)}</p>
              ${ev.sources && ev.sources.length ? `<div class="chronicle-sub">一手来源锚点：${esc(ev.sources.join(" · "))}</div>` : ""}
            </div>
          </li>`
          )
          .join("");
      }
    }
    renderTimeline();

    // 4-Layer Authorship Stack
    const authRoot = $("#h02-authorship");
    if (authRoot && d.authorship_layers) {
      authRoot.innerHTML = d.authorship_layers
        .map(
          (layer) => `
        <div class="layer-block">
          <h4 class="layer-title">${esc(layer.layer)}</h4>
          <div class="layer-owners">${esc((layer.owners || []).join(" / "))}</div>
          <ul>${(layer.verified_contributions || []).map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
          <p class="layer-boundary">归因边界：${esc(layer.attribution_boundary || layer.boundary_warning || "")}</p>
        </div>`
        )
        .join("");
    }

    // Verified SUISEI ARCHIVES exhibition fact box
    const exRoot = $("#h02-exhibits");
    if (exRoot && d.exhibits_verified) {
      const confirmed = d.exhibits_verified.filter((z) => z.verified_status === "confirmed_exhibited");
      const falsified = d.exhibits_verified.filter((z) => z.verified_status !== "confirmed_exhibited");
      exRoot.innerHTML = `
        <h4>SUISEI ARCHIVES 展览实证核验（池袋 / 名古屋 PARCO）</h4>
        <p style="margin:0 0 0.6rem;color:var(--ink-secondary);">
          经 11 组独立一手报道、馆方特设页与到场者记录交叉核实，展览核心重头戏为 CloverWorks《綺麗事》MV 提前四日独占首映的 <strong>KIREIGOTO THEATER</strong>，以及人脸识别入口、立体模型、服装、手写讯息墙等共 ${confirmed.length} 处确证展项。
        </p>
        <p style="margin:0;color:var(--accent-oedo);">
          <strong>重要纠偏：</strong>${falsified
            .map((f) => `${esc(f.zone_name)}（${esc(f.description)}）`)
            .join("；") || "展场未展出《綺麗事》手写歌词草稿，亦未配置语音导览（现场耳机系静态装置）。"}
        </p>`;
    }
  }

  /* ---------- 03 — Amusement Park Asynchrony ---------- */
  function initHall03() {
    const d = DATA.hall_03_amusement_park;
    if (!d) return;

    // Bespoke Architectural SVG: Double Temporal Asynchrony
    const svgRoot = $("#h03-asynchrony-svg");
    if (svgRoot) {
      svgRoot.innerHTML = `
      <svg viewBox="0 0 980 340" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="双层时间错位模型示意图">
        <rect width="980" height="340" fill="#FAFBFC"/>
        <!-- Subtle vertical grid lines -->
        <line x1="215" y1="36" x2="215" y2="296" stroke="#1B252A" stroke-opacity="0.1" stroke-dasharray="3 4"/>
        <line x1="495" y1="36" x2="495" y2="296" stroke="#1B252A" stroke-opacity="0.1" stroke-dasharray="3 4"/>
        <line x1="725" y1="36" x2="725" y2="296" stroke="#8B4B5F" stroke-opacity="0.35" stroke-width="1.5"/>
        <!-- Screen room shaded band -->
        <rect x="215" y="54" width="280" height="218" fill="#E3E8EA" fill-opacity="0.72" stroke="#1B252A" stroke-opacity="0.12"/>
        <text x="355" y="76" text-anchor="middle" fill="#434F53" font-family="Noto Sans SC, sans-serif" font-size="12" font-weight="500">匿名网络房间（时钟被隐藏 · 年龄被抹平）</text>

        <!-- Track B: Older Online Friend -->
        <line x1="40" y1="126" x2="940" y2="126" stroke="#A66A3C" stroke-width="2"/>
        <circle cx="215" cy="126" r="5" fill="#A66A3C"/>
        <circle cx="495" cy="126" r="5" fill="#A66A3C"/>
        <circle cx="725" cy="126" r="6" fill="#A66A3C"/>
        <text x="40" y="114" fill="#A66A3C" font-family="Noto Serif SC, serif" font-size="12.5" font-weight="600">网络友人（彼时已成年）</text>
        <text x="226" y="116" fill="#434F53" font-family="Noto Sans SC, sans-serif" font-size="11.5">大都市青年 · 下班联网同乐</text>
        <text x="508" y="116" fill="#434F53" font-family="Noto Sans SC, sans-serif" font-size="11.5">步入 35–40+ 岁 · 职场与体力自然回落</text>
        <text x="738" y="116" fill="#A66A3C" font-family="Noto Serif SC, serif" font-size="12" font-weight="600">「我已经不年轻了，会累的」</text>
        <text x="738" y="143" fill="#505B5E" font-family="Noto Sans SC, sans-serif" font-size="11">转向低唤醒安宁（SST 诚实边界）</text>

        <!-- Synchronization connector inside screen room -->
        <line x1="355" y1="133" x2="355" y2="213" stroke="#1B252A" stroke-opacity="0.35" stroke-dasharray="2 3"/>
        <rect x="282" y="160" width="146" height="26" fill="#FAFBFC" stroke="#1B252A" stroke-opacity="0.2"/>
        <text x="355" y="177" text-anchor="middle" fill="#1B252A" font-family="Noto Sans SC, sans-serif" font-size="11">拟似同期感（同频聊至深夜）</text>

        <!-- Track A: Speaker (Child in rural town -> arrives Tokyo) -->
        <line x1="40" y1="220" x2="940" y2="220" stroke="#2C749E" stroke-width="2.2"/>
        <circle cx="215" cy="220" r="5" fill="#2C749E"/>
        <circle cx="495" cy="220" r="5" fill="#2C749E"/>
        <circle cx="725" cy="220" r="7" fill="#8B4B5F"/>
        <text x="40" y="242" fill="#2C749E" font-family="Noto Serif SC, serif" font-size="12.5" font-weight="600">地方少年（星街视角）</text>
        <text x="226" y="241" fill="#434F53" font-family="Noto Sans SC, sans-serif" font-size="11.5">缺乏观众 · 物理距离锁死线下邀约</text>
        <text x="226" y="258" fill="#505B5E" font-family="Noto Sans SC, sans-serif" font-size="11">签下期票：「等长大上京就好了」</text>
        <text x="508" y="241" fill="#2C749E" font-family="Noto Sans SC, sans-serif" font-size="11.5">20–24 岁东京净迁入闸门（占 87.8%）</text>
        <text x="738" y="213" fill="#8B4B5F" font-family="Noto Serif SC, serif" font-size="12" font-weight="600">「这下终于自由了」· 抵达游乐园门口</text>
        <text x="738" y="239" fill="#434F53" font-family="Noto Sans SC, sans-serif" font-size="11">高唤醒补偿欲 × 同期伙伴已离席</text>

        <!-- Vertical Divergence Callout -->
        <rect x="651" y="280" width="148" height="30" fill="#8B4B5F"/>
        <text x="725" y="299" text-anchor="middle" fill="#EEF1F2" font-family="Noto Sans SC, sans-serif" font-size="11.5" font-weight="500">双层时间错位爆发点</text>

        <!-- Bottom Timeline Axis -->
        <line x1="40" y1="322" x2="940" y2="322" stroke="#1B252A" stroke-opacity="0.22"/>
        <text x="215" y="314" text-anchor="middle" fill="#505B5E" font-family="JetBrains Mono, monospace" font-size="10.5">T1 隔屏相遇</text>
        <text x="495" y="314" text-anchor="middle" fill="#505B5E" font-family="JetBrains Mono, monospace" font-size="10.5">T3 等待与迁徙</text>
        <text x="895" y="314" text-anchor="middle" fill="#505B5E" font-family="JetBrains Mono, monospace" font-size="10.5">T5 季节已换 →</text>
      </svg>`;
    }

    // 6-phase interactive steps
    const steps = d.asynchrony_timeline || [];
    const stepsRoot = $("#h03-steps");
    const detailRoot = $("#h03-detail");
    let curIdx = 3; // start at T3/T4 arrival moment

    function renderAsync() {
      if (!stepsRoot || !detailRoot || !steps.length) return;
      if (curIdx >= steps.length) curIdx = 0;
      stepsRoot.innerHTML = steps
        .map(
          (st, idx) => `
        <button type="button" class="async-btn ${idx === curIdx ? "is-active" : ""}" data-as="${idx}" role="tab" aria-selected="${idx === curIdx}">
          <span class="async-id">${esc(st.phase_id)} · ${esc(st.period_approx || "")}</span>
          <span class="async-lbl">${esc(st.phase_label)}</span>
        </button>`
        )
        .join("");

      const cur = steps[curIdx];
      detailRoot.innerHTML = `
        <h3>${esc(cur.phase_id)} — ${esc(cur.phase_label)}</h3>
        <div class="async-meta">${esc(cur.period_approx || "")}</div>
        <dl class="async-kv">
          ${cur.spatial_state ? `<div><dt>空间处境</dt><dd>${esc(cur.spatial_state)}</dd></div>` : ""}
          ${cur.digital_state ? `<div><dt>媒介与心理状态</dt><dd>${esc(cur.digital_state)}</dd></div>` : ""}
          ${cur.asynchrony_mechanism ? `<div><dt>时间错位机制</dt><dd>${esc(cur.asynchrony_mechanism)}</dd></div>` : ""}
          ${cur.primary_anchor ? `<div><dt>一手证言锚点</dt><dd>${esc(cur.primary_anchor)}</dd></div>` : ""}
        </dl>`;

      $$(".async-btn", stepsRoot).forEach((b) => {
        b.addEventListener("click", () => {
          curIdx = Number(b.dataset.as);
          renderAsync();
        });
      });
    }
    renderAsync();

    // Open Question Band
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

  /* ---------- 04 — Japanese Linguistics Microscope ---------- */
  function initHall04() {
    const d = DATA.hall_04_linguistics;
    if (!d) return;

    // 4-cell phonetic strip
    const ps = d.phonetic_summary || {};
    const ortho = ps.global_orthography || {};
    const phon = ps.global_phonetics || {};
    const stripRoot = $("#h04-phonetic-strip");
    if (stripRoot) {
      stripRoot.innerHTML = `
        <div class="ph-cell">
          <div class="ph-val mono">${esc(phon.total_morae || 520)} 摩拉</div>
          <div class="ph-desc">31 行 / 11 节；L18 达 31 摩拉最密，L14 仅 8 摩拉最短；汉字占 ${esc(ortho.kanji_pct_of_lexical || 33.97)}%</div>
        </div>
        <div class="ph-cell">
          <div class="ph-val">が 9 : 1 は</div>
          <div class="ph-desc">高频率主格「が」直刺现象本身；主题助词「は」几乎让位，全曲 0 句号、0 祈使句</div>
        </div>
        <div class="ph-cell">
          <div class="ph-val mono">/p/ × 3</div>
          <div class="ph-desc">全曲唯一 3 次清双唇爆破音全部落在「潔癖（けっぺき）」与「完璧（かんぺき）」</div>
        </div>
        <div class="ph-cell">
          <div class="ph-val mono">L17 ≡ L31</div>
          <div class="ph-desc">「不完全だから」8 摩拉元音骨架 u-a-N-e-N-a-a-a 跨越前后半曲完全同构镜像</div>
        </div>`;
    }

    // 20-word lexicon microscope
    const lex = d.lexicon || [];
    const nuances = d.translation_nuances || [];
    const wallRoot = $("#h04-lexicon-wall");
    const inspRoot = $("#h04-lexicon-inspector");
    let curLex = 0;

    function findTranslationMatch(word) {
      return nuances.find((n) => n.source_jp && n.source_jp.includes(word));
    }

    function renderLex() {
      if (!wallRoot || !inspRoot || !lex.length) return;
      wallRoot.innerHTML = lex
        .map(
          (w, idx) => `
        <button type="button" class="lex-btn ${idx === curLex ? "is-active" : ""}" data-lx="${idx}" role="tab" aria-selected="${idx === curLex}">
          <span lang="ja">${esc(w.word)}</span>
          <small>×${esc(w.count || (w.lines ? w.lines.length : 1))}</small>
        </button>`
        )
        .join("");

      const cur = lex[curLex];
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
            <div style="margin-top:0.45rem;color:var(--accent-oedo);">翻译流失缝隙：${esc(trMatch.lost_nuances || "")}</div>
          </div>`;
      } else if (cur.translation_loss) {
        trHtml = `
          <div class="lex-section">
            <strong>翻译流失缝隙</strong>
            <div>${esc(cur.translation_loss)}</div>
          </div>`;
      }

      inspRoot.innerHTML = `
        <div class="lex-head">
          <div>
            <h3 lang="ja">${esc(cur.word)}<span class="lex-reading">${esc(cur.reading)}</span></h3>
          </div>
          <div class="mono" style="font-size:0.8rem;color:var(--ink-muted);">
            ${esc(cur.morae)} 摩拉 · 出现于 ${esc((cur.lines || []).join(", "))}
          </div>
        </div>
        <div class="lex-meta-line">
          词性：${esc(cur.pos)} ｜ 语种层：${esc(cur.stratum)} ｜ 语义场：${esc((cur.semantic_field || []).join(" / "))}
        </div>
        <div class="lex-section">
          <strong>日语母语语感与词汇肌理</strong>
          <div lang="ja">${esc(cur.ja_nuance)}</div>
        </div>
        <div class="lex-section">
          <strong>在《綺麗事》全曲中的语法与情感职能</strong>
          <div>${esc(cur.song_role)}</div>
        </div>
        ${trHtml}
        <div class="lex-tensions">
          ${opposed.length ? `<div><strong style="display:inline;color:var(--accent-oedo);">对立词网：</strong>${esc(opposed.join(" · "))}</div>` : ""}
          ${allied.length ? `<div><strong style="display:inline;color:var(--accent-teal);">共谋词网：</strong>${esc(allied.join(" · "))}</div>` : ""}
        </div>`;

      $$(".lex-btn", wallRoot).forEach((b) => {
        b.addEventListener("click", () => {
          curLex = Number(b.dataset.lx);
          renderLex();
        });
      });
    }
    renderLex();

    // 3-column speech acts triad
    const triadRoot = $("#h04-speech-acts");
    const triad = d.speech_acts_triad || {};
    const acts = triad.acts || [];
    if (triadRoot && acts.length) {
      triadRoot.innerHTML = acts
        .map(
          (a) => `
        <div class="triad-col">
          <h4 class="triad-verb" lang="ja">${esc(a.verb)} <span style="font-size:0.85rem;color:var(--ink-muted);font-weight:400;">(${esc(a.reading)} · ${(a.occurrences || []).length}×)</span></h4>
          <p class="mono" style="font-size:0.78rem;color:var(--ink-muted);">${esc((a.occurrences || []).join(", "))} · ${esc(a.collocation || "")}</p>
          <p><strong>身体力学：</strong>${esc(a.bodily_mechanics || "")}</p>
          <p><strong>语用与伦理转折：</strong>${esc(a.pragmatic_and_ethical_role || a.truth_relation || a.ethical_consequence || "")}</p>
        </div>`
        )
        .join("");
    }
  }

  /* ---------- 05 — Addressee Models Switcher ---------- */
  function initHall05() {
    const d = DATA.hall_05_addressee;
    if (!d) return;

    const models = d.models || [];
    const slots = d.line_slots || [];
    const swRoot = $("#h05-model-switcher");
    const briefRoot = $("#h05-model-brief");
    const slotsRoot = $("#h05-slots-list");
    let activeCode = models[0] ? models[0].id : "A";

    const shortTitles = {
      A: "辞梦旧友",
      B: "镜像自省",
      C: "双重回旋",
      D: "听众/粉丝",
      E: "世俗大人",
      F: "过去/未来己",
      G: "流变多指",
    };

    function renderModels() {
      if (!swRoot || !briefRoot || !slotsRoot) return;
      swRoot.innerHTML = models
        .map(
          (m) => `
        <button type="button" class="model-tab ${m.id === activeCode ? "is-active" : ""}" data-mc="${esc(m.id)}" role="tab" aria-selected="${m.id === activeCode}">
          <span class="m-code">模型 ${esc(m.id)}</span>
          <span class="m-short">${esc(shortTitles[m.id] || m.name_zh.slice(0, 6))}</span>
        </button>`
        )
        .join("");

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
          ${refLabels
            .filter(([k]) => refs[k])
            .map(([k, lbl]) => `<div><dt>${lbl}</dt><dd>${esc(refs[k])}</dd></div>`)
            .join("")}
        </dl>
        ${
          cur.friction_lines && cur.friction_lines.length
            ? `<p style="margin-top:1rem;padding-top:0.8rem;border-top:1px dashed var(--rule-hairline);font-size:0.82rem;color:var(--accent-oedo);"><strong>核心摩擦点：</strong>${esc(cur.friction_lines.join("、"))}</p>`
            : ""
        }`;

      slotsRoot.innerHTML = slots
        .map((sl) => {
          const mm = (sl.model_mappings && sl.model_mappings[activeCode]) || {};
          const fm = fitMeta(mm.fit);
          return `
          <div class="slot-row">
            <div class="slot-id">${esc(sl.line_id)}</div>
            <div class="slot-cue" lang="ja">${esc(sl.cue)}</div>
            <div class="fit-tag ${fm.cls}">${fm.zh}</div>
            <div>
              <div>${esc(mm.reading_zh || sl.modality || "")}</div>
              ${mm.target_or_patient ? `<div style="font-size:0.78rem;color:var(--ink-muted);margin-top:0.2rem;">指向：${esc(mm.target_or_patient)}</div>` : ""}
            </div>
          </div>`;
        })
        .join("");

      $$(".model-tab", swRoot).forEach((b) => {
        b.addEventListener("click", () => {
          activeCode = b.dataset.mc;
          renderModels();
        });
      });
    }
    renderModels();

    // L11 -> L25 Hinge visual
    const hingeRoot = $("#h05-chorus-hinge");
    if (hingeRoot && d.chorus_shift) {
      hingeRoot.innerHTML = `
        <div class="hinge-side">
          <h4 lang="ja">L11：…僕の事を曇らせる</h4>
          <p>第一副歌（1:08）：他者放弃的脸，首先使「我（僕）」的世界蒙上阴霾（心理外溢 / 视觉蒙尘）。</p>
        </div>
        <div class="hinge-arrow">
          11 摩拉等长最小对立对<br>
          <span style="font-size:0.74rem;color:var(--ink-muted);">ぼく → きみ ／ くもら → くるし</span>
        </div>
        <div class="hinge-side">
          <h4 lang="ja">L25：…君の事を苦しめる</h4>
          <p>终段副歌（2:59）：完全相同的节奏槽位中，受力对象翻转回「你（君）」——那张放弃的脸，最终折磨的是放弃者自己。</p>
        </div>`;
    }
  }

  /* ---------- MV Flagship Cinema Archaeology Hall (#hall-mv) ---------- */
  function initHallMV() {
    const mv = DATA.hall_mv;
    if (!mv) return;
    const assets = mv.assets || {};

    /* 1. 1080p Visual Microscope (16 specimens) */
    const msRoot = $("#mv-microscope-root");
    const specs = mv.microscope || [];
    let msIdx = 5; // Default to MS-06 (01:19.04 Budokan sketchbook + 82-yen envelope!)
    let msMode = "crop";

    function renderMicroscope() {
      if (!msRoot || !specs.length) return;
      if (msIdx >= specs.length) msIdx = 0;
      const cur = specs[msIdx];
      const a = (assets.microscope && assets.microscope[cur.id]) || {};
      const hasPair = Boolean(a.pair_crop || a.pair_full);
      if ((msMode === "pair_crop" || msMode === "pair_full") && !hasPair) msMode = "crop";
      const imgSrc =
        msMode === "full" ? a.full :
        msMode === "pair_crop" ? a.pair_crop :
        msMode === "pair_full" ? a.pair_full :
        a.crop || a.full;

      const listHtml = specs
        .map(
          (sp, i) => `
        <button type="button" class="mv-ms-btn ${i === msIdx ? "is-active" : ""}" data-ms="${i}">
          <span class="ms-tc">${esc(sp.timecode)}</span>
          <span class="ms-ttl">${esc(sp.id)} · ${esc(sp.title)}</span>
        </button>`
        )
        .join("");

      msRoot.innerHTML = `
        <div class="mv-ms-list" role="tablist" aria-label="16 组 1080p 显微镜标本">${listHtml}</div>
        <div class="mv-ms-viewer">
          <div class="mv-ms-toolbar">
            <div>
              <strong style="font-family:var(--font-serif);font-size:1.12rem;color:var(--dark-ink);">${esc(cur.id)} · ${esc(cur.title)}</strong>
              <span class="mono" style="margin-left:0.6rem;font-size:0.78rem;color:var(--dark-gold);">${esc(cur.timecode)}</span>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:0.4rem;">
              <button type="button" class="dark-tab ${msMode === "crop" ? "is-active" : ""}" data-msmode="crop" style="padding:0.32rem 0.65rem;font-size:0.78rem;">1:1 局部微距</button>
              <button type="button" class="dark-tab ${msMode === "full" ? "is-active" : ""}" data-msmode="full" style="padding:0.32rem 0.65rem;font-size:0.78rem;">1080p 全画幅</button>
              ${hasPair ? `<button type="button" class="dark-tab ${msMode === "pair_crop" ? "is-active" : ""}" data-msmode="pair_crop" style="padding:0.32rem 0.65rem;font-size:0.78rem;">对照微距</button>
              <button type="button" class="dark-tab ${msMode === "pair_full" ? "is-active" : ""}" data-msmode="pair_full" style="padding:0.32rem 0.65rem;font-size:0.78rem;">对照全画幅</button>` : ""}
            </div>
          </div>
          <div class="mv-ms-stage">
            ${imgSrc ? `<img src="${esc(imgSrc)}" alt="${esc(cur.title)}" loading="lazy">` : `<div style="padding:2rem;color:var(--dark-muted);">标本载入中</div>`}
          </div>
          <div class="mv-ms-caption">
            <div><strong>像素级直接实证：</strong>${esc(cur.pixel_evidence)}</div>
            ${cur.lyric_audio_sync ? `<div class="cap-row"><strong>声画对位（+34.94s）：</strong>${esc(cur.lyric_audio_sync)}</div>` : ""}
            ${cur.symbolic_reading ? `<div class="cap-row"><strong>符号阐释与意图边界：</strong>${esc(cur.symbolic_reading)}</div>` : ""}
            ${cur.competing_reading ? `<div class="cap-row" style="color:var(--dark-muted);"><strong>竞争性审慎提醒：</strong>${esc(cur.competing_reading)}</div>` : ""}
          </div>
        </div>`;

      $$("[data-ms]", msRoot).forEach((b) =>
        b.addEventListener("click", () => {
          msIdx = Number(b.dataset.ms);
          msMode = "crop";
          renderMicroscope();
        })
      );
      $$("[data-msmode]", msRoot).forEach((b) =>
        b.addEventListener("click", () => {
          msMode = b.dataset.msmode;
          renderMicroscope();
        })
      );
    }
    renderMicroscope();

    /* 2. Interactive CRT Memory Wall Decoder (Intro 28 + Outro 28 = 56 Hotspots) */
    const crtRoot = $("#mv-crt-root");
    const walls = mv.crt_walls || {};
    let curWallKey = "intro_wall";
    let showBoxes = true;
    let curCellId = "I-R1C1";

    function renderCRT() {
      if (!crtRoot) return;
      const wall = walls[curWallKey] || {};
      const cells = wall.cells || [];
      if (!cells.length) return;
      if (!cells.some((c) => c.cell_id === curCellId)) curCellId = cells[0].cell_id;
      const curCell = cells.find((c) => c.cell_id === curCellId) || cells[0];
      const wAssets = (assets.crt_walls && assets.crt_walls[curWallKey]) || {};
      const wallImg = wAssets.full || "";
      const cellImg = (wAssets.cells && wAssets.cells[curCell.cell_id]) || "";
      const comp = walls.wall_comparison || {};

      crtRoot.innerHTML = `
        <div class="mv-crt-controls">
          <div style="display:flex;flex-wrap:wrap;gap:0.45rem;">
            <button type="button" class="dark-tab ${curWallKey === "intro_wall" ? "is-active" : ""}" data-wall="intro_wall">序幕 CRT 墙（00:49.47 · 28 格 · 暗熄前）</button>
            <button type="button" class="dark-tab ${curWallKey === "outro_wall" ? "is-active" : ""}" data-wall="outro_wall">终幕 CRT 墙（04:07.33 · 28 格 · 重亮倒卷）</button>
          </div>
          <button type="button" class="dark-tab ${showBoxes ? "is-active" : ""}" id="crt-toggle-boxes" style="padding:0.35rem 0.75rem;font-size:0.78rem;">${showBoxes ? "隐藏网格热点框" : "显示网格热点框"}</button>
        </div>

        <div class="mv-crt-grid">
          <div>
            <div class="mv-crt-canvas">
              ${wallImg ? `<img src="${esc(wallImg)}" alt="CRT 记忆电视墙基准帧">` : ""}
              ${
                showBoxes
                  ? cells
                      .map(
                        (c) => `
                  <button type="button" class="crt-hotspot ${c.cell_id === curCellId ? "is-active" : ""}"
                    data-cid="${esc(c.cell_id)}"
                    title="${esc(c.master_id)} · ${esc(c.title_zh)}"
                    aria-label="${esc(c.cell_id)} ${esc(c.title_zh)}"
                    style="left:${c.x_pct}%;top:${c.y_pct}%;width:${c.w_pct}%;height:${c.h_pct}%;">
                    <span>${esc(c.master_id)}</span>
                  </button>`
                      )
                      .join("")
                  : ""
              }
            </div>
            <p style="margin:0.75rem 0 0;font-size:0.82rem;color:var(--dark-muted);">
              全片 35 幅独立手绘记忆（U01–U35）以 7×7 循环带编排，序幕末行 I-R4 与终幕首行 O-R1 完全锚定重合，双墙 56 格 100% 覆盖全部 35 画。${esc((comp.palindrome_3d_mechanics && comp.palindrome_3d_mechanics.spatial_meaning) || "序幕站台花岗岩方砖 3D 翻起露出 CRT 墙，终幕 28 块 CRT 机械翻转 180° 重新铺平为站台地面。")}
            </p>
          </div>

          <aside class="mv-crt-inspector" aria-live="polite">
            <div class="mono" style="font-size:0.76rem;color:var(--dark-gold);margin-bottom:0.35rem;">
              ${esc(curCell.cell_id)} · 画作编号 ${esc(curCell.master_id)} · ${esc(curCell.category || "")}
            </div>
            <h4 style="margin:0 0 0.75rem;font-family:var(--font-serif);font-size:1.08rem;color:var(--dark-ink);">${esc(curCell.title_zh)}</h4>
            ${cellImg ? `<img src="${esc(cellImg)}" alt="${esc(curCell.title_zh)}">` : ""}
            <p style="margin:0 0 0.7rem;font-size:0.86rem;color:var(--dark-ink);line-height:1.7;"><strong>画面像素核验：</strong>${esc(curCell.visual_description)}</p>
            <p style="margin:0 0 0.6rem;font-size:0.84rem;color:var(--dark-muted);line-height:1.68;"><strong>生平与互文考据：</strong>${esc(curCell.biography_link)}</p>
            ${curCell.confidence_note ? `<p style="margin:0;font-size:0.78rem;color:var(--dark-sky);border-top:1px solid var(--dark-rule);padding-top:0.55rem;">审慎注记：${esc(curCell.confidence_note)}</p>` : ""}
          </aside>
        </div>`;

      $$("[data-wall]", crtRoot).forEach((b) =>
        b.addEventListener("click", () => {
          curWallKey = b.dataset.wall;
          curCellId = curWallKey === "outro_wall" ? "O-R2C4" : "I-R1C1";
          renderCRT();
        })
      );
      const tgl = $("#crt-toggle-boxes", crtRoot);
      if (tgl) {
        tgl.addEventListener("click", () => {
          showBoxes = !showBoxes;
          renderCRT();
        });
      }
      $$("[data-cid]", crtRoot).forEach((b) =>
        b.addEventListener("click", () => {
          curCellId = b.dataset.cid;
          renderCRT();
        })
      );
    }
    renderCRT();

    /* 3A. Five Personas Portrait Gallery */
    const pRoot = $("#mv-personas-root");
    const personas = mv.personas || [];
    let p1Restored = false;

    function renderPersonas() {
      if (!pRoot || !personas.length) return;
      pRoot.innerHTML = `
        <div class="mv-persona-grid">
          ${personas
            .map((p) => {
              const pa = (assets.personas && assets.personas[p.persona_id]) || {};
              const isP1 = p.persona_id === "P1" && pa.restored;
              const img = isP1 && p1Restored ? pa.restored : pa.portrait || "";
              return `
              <article class="mv-persona-card">
                ${img ? `<img src="${esc(img)}" alt="${esc(p.name_zh)}" loading="lazy">` : ""}
                <div class="mv-persona-body">
                  <div class="mono" style="font-size:0.75rem;color:var(--dark-gold);">${esc(p.persona_id)} · ${esc(p.time_layer || "")}</div>
                  <h4>${esc(p.name_zh)}</h4>
                  <p>${esc(p.costume_and_visual || p.appearance || p.narrative_role || "")}</p>
                  ${p.star_eye_status ? `<p style="color:var(--dark-sky);">星瞳：${esc(p.star_eye_status)}</p>` : ""}
                  ${isP1 ? `<button type="button" class="dark-tab" id="p1-toggle" style="margin-top:0.45rem;padding:0.28rem 0.55rem;font-size:0.75rem;">${p1Restored ? "切回 00:37 失星态" : "切换 04:14 星瞳复归态"}</button>` : ""}
                </div>
              </article>`;
            })
            .join("")}
        </div>`;
      const p1Btn = $("#p1-toggle", pRoot);
      if (p1Btn) {
        p1Btn.addEventListener("click", () => {
          p1Restored = !p1Restored;
          renderPersonas();
        });
      }
    }
    renderPersonas();

    /* 3B. Seven-Stage Five-Pointed Star-Eye Trajectory */
    const eyRoot = $("#mv-stareyes-root");
    const eyes = mv.star_eye_arc || [];
    let eyIdx = 5; // Default to EYE-06 (03:49.34 P3 pupils reflecting sunlit P1!)

    function renderEyes() {
      if (!eyRoot || !eyes.length) return;
      const cur = eyes[eyIdx] || eyes[0];
      const ca = (assets.star_eyes && assets.star_eyes[cur.id]) || {};
      eyRoot.innerHTML = `
        <h4 style="margin:0 0 0.75rem;font-family:var(--font-serif);font-size:1.08rem;color:var(--dark-gold);">五芒金星瞳七态弧光（点击任意微距眼部帧检视像素考据）</h4>
        <div class="mv-eyes-strip">
          ${eyes
            .map((e, i) => {
              const ea = (assets.star_eyes && assets.star_eyes[e.id]) || {};
              return `
              <button type="button" class="mv-eye-card ${i === eyIdx ? "is-active" : ""}" data-ey="${i}">
                ${ea.crop ? `<img src="${esc(ea.crop)}" alt="${esc(e.state_label)}" loading="lazy">` : ""}
                <span class="ey-tc">${esc(e.timecode)}</span>
                <span class="ey-lbl">${esc(e.state_label)}</span>
              </button>`;
            })
            .join("")}
        </div>
        <div class="dark-panel" style="display:grid;grid-template-columns:minmax(220px,0.75fr) minmax(0,1.4fr);gap:1.3rem;align-items:center;">
          ${ca.crop ? `<img src="${esc(ca.crop)}" alt="${esc(cur.state_label)}" style="width:100%;height:auto;display:block;border:1px solid var(--dark-rule);">` : ""}
          <div>
            <div class="mono" style="font-size:0.78rem;color:var(--dark-gold);">${esc(cur.id)} · ${esc(cur.timecode)} · ${esc(cur.persona)}</div>
            <h4 style="margin:0.3rem 0 0.5rem;font-family:var(--font-serif);font-size:1.1rem;">${esc(cur.state_label)}</h4>
            <p style="margin:0 0 0.5rem;color:var(--dark-sky);">几何形态：${esc(cur.star_geometry)}</p>
            <p style="margin:0;color:var(--dark-ink);">${esc(cur.pixel_verification)}</p>
          </div>
        </div>`;

      $$("[data-ey]", eyRoot).forEach((b) =>
        b.addEventListener("click", () => {
          eyIdx = Number(b.dataset.ey);
          renderEyes();
        })
      );
    }
    renderEyes();

    /* 3C. 02:37 24fps Metamorphosis Stepper */
    const metaRoot = $("#mv-metamorphosis-root");
    const metas = mv.metamorphosis || [];
    let metaIdx = 2; // Default chipped-wing butterfly
    let metaCropMode = true;

    function renderMeta() {
      if (!metaRoot || !metas.length) return;
      const cur = metas[metaIdx] || metas[0];
      const ma = (assets.metamorphosis && assets.metamorphosis[cur.id]) || {};
      const img = metaCropMode ? ma.crop || ma.full : ma.full || ma.crop;

      metaRoot.innerHTML = `
        <div class="mv-meta-box">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.7rem;margin-bottom:1rem;">
            <div>
              <strong style="font-family:var(--font-serif);font-size:1.08rem;color:var(--dark-gold);">02:37 亚秒级 24fps 生物蜕变三连切逐帧步进器（每镜严格驻留 6 帧 ≈ 0.25s）</strong>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:0.4rem;">
              ${metas
                .map(
                  (m, i) => `<button type="button" class="dark-tab ${i === metaIdx ? "is-active" : ""}" data-mt="${i}" style="padding:0.32rem 0.65rem;font-size:0.78rem;">0${i + 1} · ${esc(m.exact_timecode)}</button>`
                )
                .join("")}
              <button type="button" class="dark-tab" id="mt-mode" style="padding:0.32rem 0.65rem;font-size:0.78rem;">${metaCropMode ? "切换全画幅" : "切换 1:1 微距"}</button>
            </div>
          </div>
          <div class="mv-meta-grid">
            ${img ? `<img src="${esc(img)}" alt="${esc(cur.name_zh)}">` : ""}
            <div>
              <div class="mono" style="font-size:0.78rem;color:var(--dark-gold);">${esc(cur.id)} · ${esc(cur.exact_timecode)} · ${esc(cur.hold_frame_range)}</div>
              <h4 style="margin:0.35rem 0 0.6rem;font-family:var(--font-serif);font-size:1.15rem;">${esc(cur.name_zh)}</h4>
              <p style="margin:0 0 0.65rem;color:var(--dark-ink);font-size:0.88rem;">${esc(cur.pixel_evidence)}</p>
              ${cur.biological_and_thematic_meaning ? `<p style="margin:0;color:var(--dark-muted);font-size:0.85rem;">${esc(cur.biological_and_thematic_meaning)}</p>` : ""}
            </div>
          </div>
        </div>`;

      $$("[data-mt]", metaRoot).forEach((b) =>
        b.addEventListener("click", () => {
          metaIdx = Number(b.dataset.mt);
          renderMeta();
        })
      );
      const mb = $("#mt-mode", metaRoot);
      if (mb) {
        mb.addEventListener("click", () => {
          metaCropMode = !metaCropMode;
          renderMeta();
        });
      }
    }
    renderMeta();

    /* 4. 296s Cinema Storyboard (19 Scenes + 120 Shots + 8 Match Cuts) */
    const sbRoot = $("#mv-storyboard-root");
    const scenes = mv.scenes || [];
    const strip = mv.color_strip || [];
    const shots = mv.shots || [];
    const matchCuts = mv.match_cuts || [];
    let curScIdx = 5; // S06 blue bedroom

    function renderStoryboard() {
      if (!sbRoot || !scenes.length) return;
      const cur = scenes[curScIdx] || scenes[0];
      const scImg = (assets.scenes && assets.scenes[cur.scene_id]) || "";
      const scShots = shots.filter((s) => s.scene_id === cur.scene_id);
      const qm = cur.quantitative_metrics || {};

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

      const hiX = ((Number(cur.start_sec || 0) / 296) * W).toFixed(1);
      const hiW = Math.max(6, (((Number(cur.end_sec || 10) - Number(cur.start_sec || 0)) / 296) * W)).toFixed(1);

      sbRoot.innerHTML = `
        <div class="dark-panel" style="padding:1.1rem 1.25rem;">
          <div style="font-size:0.82rem;color:var(--dark-muted);margin-bottom:0.55rem;">全片 296 秒 1080p 主色谱带与明度波形（金框高亮当前选中场次 ${esc(cur.scene_id)} · ${esc(cur.start_tc)}–${esc(cur.end_tc)}）</div>
          <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;" role="img" aria-label="296秒MV色谱带">
            <rect width="${W}" height="${H}" fill="#12181C"/>
            ${colorBars}
            <rect x="${hiX}" y="8" width="${hiW}" height="106" fill="none" stroke="#DDB078" stroke-width="2"/>
            ${[0, 60, 120, 180, 240, 296]
              .map(
                (sec, idx, arr) => `<text x="${idx === arr.length - 1 ? W - 4 : ((sec / 296) * W).toFixed(1)}" y="${H - 3}" text-anchor="${idx === arr.length - 1 ? "end" : "start"}" fill="#A6B2B6" font-family="JetBrains Mono, monospace" font-size="10">${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}</text>`
              )
              .join("")}
          </svg>
        </div>

        <div class="mv-filmstrip" role="tablist" aria-label="19场电影分镜胶片条">
          ${scenes
            .map((sc, i) => {
              const thumb = (assets.scenes && assets.scenes[sc.scene_id]) || "";
              return `
              <button type="button" class="mv-film-item ${i === curScIdx ? "is-active" : ""}" data-sc="${i}">
                ${thumb ? `<img src="${esc(thumb)}" alt="${esc(sc.scene_id)}" loading="lazy">` : ""}
                <span class="fi-id">${esc(sc.scene_id)}</span>
                <span class="fi-tc">${esc(sc.start_tc)}</span>
              </button>`;
            })
            .join("")}
        </div>

        <div class="mv-scene-stage">
          <div>
            ${scImg ? `<img src="${esc(scImg)}" alt="${esc(cur.scene_id)} ${esc(cur.location)}">` : ""}
            <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:0.5rem;margin-top:0.85rem;font-size:0.76rem;border-top:1px solid var(--dark-rule);padding-top:0.7rem;">
              <div><span style="color:var(--dark-muted);">亮度 Y</span><br><strong class="mono" style="color:var(--dark-gold);">${esc(qm.mean_luma ?? "—")}</strong></div>
              <div><span style="color:var(--dark-muted);">饱和度 S</span><br><strong class="mono" style="color:var(--dark-gold);">${esc(qm.mean_sat ?? "—")}</strong></div>
              <div><span style="color:var(--dark-muted);">冷暖 WC</span><br><strong class="mono" style="color:var(--dark-sky);">${esc(qm.mean_warm_cool ?? "—")}</strong></div>
              <div><span style="color:var(--dark-muted);">24fps 切镜</span><br><strong class="mono" style="color:var(--dark-rose);">${esc(scShots.length)} 镜</strong></div>
            </div>
          </div>
          <div>
            <div class="mono" style="font-size:0.78rem;color:var(--dark-gold);">${esc(cur.scene_id)} · ${esc(cur.start_tc)}–${esc(cur.end_tc)} · ${esc(cur.song_section || "")}</div>
            <h4 style="margin:0.35rem 0 0.55rem;font-family:var(--font-serif);font-size:1.18rem;">${esc(cur.location)}</h4>
            <p style="margin:0 0 0.65rem;font-size:0.88rem;color:var(--dark-ink);line-height:1.75;">${esc(cur.visual_description)}</p>
            <p style="margin:0 0 0.45rem;font-size:0.83rem;color:var(--dark-sky);">在场人格：${esc((cur.personas_present || []).join(" / "))} ｜ 星瞳：${esc(cur.star_pupil_state || "")}</p>
            <p style="margin:0;font-size:0.82rem;color:var(--dark-muted);">歌词对位：${esc(cur.lyric_correspondence || "序幕 / 尾声环境音")}</p>
          </div>
        </div>

        ${
          scShots.length
            ? `<div class="dark-panel">
                 <h3>${esc(cur.scene_id)} 场内全部 24fps 逐镜分镜记录（共 ${scShots.length} 镜 · 全片总计 ${shots.length} 镜）</h3>
                 <div style="overflow-x:auto;">
                   <table class="dark-table">
                     <thead><tr><th>镜号</th><th>精确时间码 (时长)</th><th>景别与运镜</th><th>转场 / 歌词锚点</th><th>画面与调度精析</th></tr></thead>
                     <tbody>
                       ${scShots
                         .map(
                           (sh) => `<tr>
                           <td class="mono">${esc(sh.shot_id)}</td>
                           <td class="mono" style="white-space:nowrap;">${esc(sh.start_tc)}–${esc(sh.end_tc)}<br><span style="color:var(--dark-muted);">${esc(sh.duration_s)}s（${esc(sh.frame_count)} 帧）</span></td>
                           <td>${esc(sh.shot_size)}<br><span style="color:var(--dark-muted);font-size:0.78rem;">${esc(sh.camera_movement)}</span></td>
                           <td style="font-size:0.8rem;">${esc(sh.transition_in)} → ${esc(sh.transition_out)}<br><span class="mono" style="color:var(--dark-gold);">${esc(sh.lyric_line_anchor || sh.music_section || "")}</span></td>
                           <td style="color:var(--dark-ink);">${esc(sh.visual_summary)}${sh.notable_technique ? `<br><span style="color:var(--dark-sky);font-size:0.78rem;">技法：${esc(sh.notable_technique)}</span>` : ""}</td>
                         </tr>`
                         )
                         .join("")}
                     </tbody>
                   </table>
                 </div>
               </div>`
            : ""
        }

        <div class="dark-panel">
          <h3>全片 8 组核心匹配剪辑与电影化转场（加藤誠 × 佐久間悠也 × 新居和弘）</h3>
          <div class="dark-grid-2">
            ${matchCuts
              .map(
                (mc) => `
              <div style="border:1px solid var(--dark-rule);padding:0.95rem 1.05rem;">
                <div class="mono" style="font-size:0.76rem;color:var(--dark-gold);">${esc(mc.match_id)} · ${esc(mc.timecode_window)}</div>
                <h4 style="margin:0.3rem 0 0.4rem;font-family:var(--font-serif);font-size:0.98rem;">${esc(mc.name_zh)}</h4>
                <p style="margin:0 0 0.35rem;font-size:0.83rem;color:var(--dark-ink);">${esc(mc.visual_anchor)}</p>
                <p style="margin:0;font-size:0.79rem;color:var(--dark-sky);">${esc(mc.music_alignment || mc.technique)}</p>
              </div>`
              )
              .join("")}
          </div>
        </div>`;

      $$("[data-sc]", sbRoot).forEach((b) =>
        b.addEventListener("click", () => {
          curScIdx = Number(b.dataset.sc);
          renderStoryboard();
        })
      );
    }
    renderStoryboard();

    /* 5. CloverWorks Staff, 9 Key Animators (@CLW_Sakuga), Hikarigaoka Geography & MV×Lyrics */
    const sgRoot = $("#mv-staff-geo-root");
    let sgTab = "sakuga";

    function renderStaffGeo() {
      if (!sgRoot) return;
      const x3 = mv.x3_staff_tweets || [];
      const cards7 = mv.credits_7cards || [];
      const geos = mv.geography || [];
      const mvl = mv.mv_vs_lyrics || {};

      const navHtml = `
        <div class="dark-tabs" role="tablist">
          <button type="button" class="dark-tab ${sgTab === "sakuga" ? "is-active" : ""}" data-sgt="sakuga">9 位新卒原画逐镜分工与主创一手证言 (${x3.length} 帖)</button>
          <button type="button" class="dark-tab ${sgTab === "credits" ? "is-active" : ""}" data-sgt="credits">片尾 7 张全静音职员表 (79 人 / 22 机构)</button>
          <button type="button" class="dark-tab ${sgTab === "geo" ? "is-active" : ""}" data-sgt="geo">T-38 光が岳 ↔ 都营大江户线光が丘空间圣地</button>
          <button type="button" class="dark-tab ${sgTab === "counter" ? "is-active" : ""}" data-sgt="counter">MV 叙事 × 歌词 × 游乐园访谈四层作者权对照</button>
        </div>`;

      let bodyHtml = "";
      if (sgTab === "sakuga") {
        const sakugaPosts = x3.filter((t) => ["key_animation_assignment", "inbetween_check", "key_animation_policy"].includes(t.category));
        const leadPosts = x3.filter((t) => ["character_design_credit", "character_design_sheet", "stage_costume_design", "producer_credit", "photography_credit", "in_mv_monitor_art", "background_art", "official_release_yosegaki", "suisei_location", "suisei_release"].includes(t.category));
        bodyHtml = `
          <div class="dark-panel">
            <h3>CloverWorks 作画部官方（@CLW_Sakuga）实证：全部 9 位新卒原画师逐镜分工全表</h3>
            <p>2025-05-19 @CLW_Sakuga 官宣本片原画全员由 CloverWorks 新卒入社作画人员担当，并于 5–7 月陆续公布 9 位原画师 + 2 位动画检查的精确担当范围与幕后感言（全部经 fxtwitter HTTP 200 原文核验）。</p>
            <div style="overflow-x:auto;">
              <table class="dark-table">
                <thead><tr><th>发布日期 (JST)</th><th>官方账号</th><th>担当镜头与场景范围</th><th>幕后原话要点与溯源</th></tr></thead>
                <tbody>
                  ${sakugaPosts
                    .map(
                      (t) => `<tr>
                      <td class="mono" style="white-space:nowrap;">${esc(t.date_jst.slice(0, 16))}</td>
                      <td class="mono" style="color:var(--dark-gold);">${esc(t.author_handle)}</td>
                      <td style="color:var(--dark-ink);">${esc(t.cut_or_scene_ref)}</td>
                      <td style="color:var(--dark-muted);">${esc(t.summary_zh)} ${t.url ? `<a href="${esc(t.url)}" target="_blank" rel="noopener" style="color:var(--dark-sky);">原帖 ↗</a>` : ""}</td>
                    </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
          </div>

          <div class="dark-panel">
            <h3>核心主创、美术 CRT 实锤与星街本人圣地发言（安野将人 / 高瀬丸 / 福島祐一 / 佐久間悠也 / @CloverWorks）</h3>
            <div style="overflow-x:auto;">
              <table class="dark-table">
                <thead><tr><th>日期</th><th>发帖人</th><th>要点与制作归因</th></tr></thead>
                <tbody>
                  ${leadPosts
                    .map(
                      (t) => `<tr>
                      <td class="mono" style="white-space:nowrap;">${esc(t.date_jst.slice(0, 10))}</td>
                      <td class="mono" style="color:var(--dark-gold);">${esc(t.author_handle)}</td>
                      <td style="color:var(--dark-ink);">${esc(t.summary_zh)} ${t.url ? `<a href="${esc(t.url)}" target="_blank" rel="noopener" style="color:var(--dark-sky);">原帖 ↗</a>` : ""}</td>
                    </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
          </div>`;
      } else if (sgTab === "credits") {
        bodyHtml = `
          <div class="dark-grid-2">
            ${cards7
              .map(
                (c) => `
              <div class="dark-panel" style="margin-bottom:0;">
                <div class="mono" style="font-size:0.76rem;color:var(--dark-gold);">职员表 0${esc(c.card_no)} · ${esc(c.timecode_range)}（-120 dB 纯静音）</div>
                <h3 style="margin-top:0.25rem;">${esc(c.section_zh)}</h3>
                <table class="dark-table">
                  <tbody>
                    ${(c.entries || [])
                      .map(
                        (e) => `<tr>
                        <td style="width:40%;color:var(--dark-muted);">${esc(e.role)}</td>
                        <td style="color:var(--dark-ink);">${esc((e.names || []).join(" / "))}${e.org ? ` <span style="color:var(--dark-sky);">(${esc(e.org)})</span>` : ""}</td>
                      </tr>`
                      )
                      .join("")}
                  </tbody>
                </table>
              </div>`
              )
              .join("")}
          </div>`;
      } else if (sgTab === "geo") {
        bodyHtml = `
          <div class="dark-panel">
            <h3>从虚构终点站「T-38 光が岳（東京環状線）」到真实东京练马区「E-38 光が丘（都营大江户线）」</h3>
            <p>1080p 像素实证与社区实拍交叉印证：MV 以练马光が丘为现实空间蓝本（终点站番号 38、相邻 37 練馬春日町、12-618 车号、光が丘公园钟塔/电话亭/双子桥、夏の雲公園银杏并木道、片尾驶向「六本木方面」都心），将郊区终点站转化为“从日常停滞重新出发”的心理地理隐喻。</p>
            <div class="dark-grid-2">
              ${geos
                .map(
                  (g) => `
                <div style="border:1px solid var(--dark-rule);padding:1rem;">
                  <div class="mono" style="font-size:0.75rem;color:var(--dark-gold);">${esc(g.id)} · ${esc((g.mv_timecodes || []).join(" / "))}</div>
                  <h4 style="margin:0.3rem 0 0.35rem;font-family:var(--font-serif);font-size:0.98rem;">${esc(g.mv_name)}</h4>
                  <p style="margin:0 0 0.4rem;color:var(--dark-sky);font-size:0.83rem;">现实对应：${esc(g.real_world_name)}（${esc(g.ward_area || "")}）</p>
                  <p style="margin:0;font-size:0.83rem;color:var(--dark-muted);">${esc(g.visual_and_spatial_evidence || g.symbolic_geography || "")}</p>
                </div>`
                )
                .join("")}
            </div>
          </div>`;
      } else {
        const layers = mvl.four_layer_authorship_boundary || [];
        const tensions = mvl.mv_vs_lyrics_tensions || mvl.key_divergences || [];
        bodyHtml = `
          <div class="dark-panel">
            <h3>严守四层作者权边界：MV 如何把“网友去游乐园的外向失落”改写为“一人五身的跨时空自我重逢”？</h3>
            <div class="dark-grid-2">
              ${layers
                .map(
                  (ly) => `
                <div style="border:1px solid var(--dark-rule);padding:1rem;">
                  <h4 style="margin:0 0 0.45rem;font-family:var(--font-serif);font-size:0.98rem;color:var(--dark-gold);">${esc(ly.layer)}</h4>
                  <p style="margin:0 0 0.45rem;font-size:0.84rem;color:var(--dark-ink);"><strong>确证范围：</strong>${esc(ly.verified_scope)}</p>
                  <p style="margin:0;font-size:0.82rem;color:var(--dark-muted);"><strong>不包含项：</strong>${esc(ly.what_is_NOT_here)}</p>
                </div>`
                )
                .join("")}
            </div>
            ${
              Array.isArray(tensions) && tensions.length
                ? `<div style="margin-top:1.25rem;padding-top:1rem;border-top:1px solid var(--dark-rule);">
                     <h4 style="margin:0 0 0.65rem;font-family:var(--font-serif);color:var(--dark-sky);">关键声画与叙事张力点</h4>
                     <ul style="margin:0;padding-left:1.2rem;font-size:0.85rem;color:var(--dark-ink);">
                       ${tensions.map((tn) => `<li style="margin-bottom:0.45rem;"><strong>${esc(tn.dimension || tn.axis || tn.aspect || "")}：</strong>${esc(tn.analysis || tn.mv_transformation || tn.detail || "")}</li>`).join("")}
                     </ul>
                   </div>`
                : ""
            }
          </div>`;
      }

      sgRoot.innerHTML = navHtml + bodyHtml;
      $$("[data-sgt]", sgRoot).forEach((b) =>
        b.addEventListener("click", () => {
          sgTab = b.dataset.sgt;
          renderStaffGeo();
        })
      );
    }
    renderStaffGeo();
  }

  /* ---------- 06 — Dark Acoustic & Visual Listening Room ---------- */
  function initHall06() {
    const d = DATA.hall_06_sound_visual;
    const palette = DATA.palette || [];
    if (!d) return;

    const tabsRoot = $("#h06-tabs");
    const stageRoot = $("#h06-stage");
    let curView = "music";
    let activeLandmark = 3; // 159-160s 2/4 bar
    let activeVocalIdx = 30; // L31

    const landmarks = [
      { t: 0.3, title: "0:00.3 · 开篇近场吸气", desc: "第一声乐器落地前的微弱肉身吸气，奠定全曲贴耳、未加完美滤镜的私密声场。" },
      { t: 65.0, title: "1:05.0 · 第一副歌（Chorus 1）", desc: "120.00 BPM 推入宽声场疾走感，L10「綺麗事を吐くその口が」成为全曲词曲同生原点。" },
      { t: 107.0, title: "1:47.0 · L18 密集吐字峰（31 摩拉）", desc: "全曲单行音拍最密处（31 摩拉），高密语速映射内在完美主义焦灼。" },
      { t: 159.5, title: "2:39.0–2:40.0 · 隐藏 2/4 半小节（+1.000s）", desc: "TAKU INOUE 编曲在吉他独奏攀峰后精准插入 1 秒（两拍）悬停，将全曲重拍网格整体后移 1 秒（Ch1→FinalCh 间隔 111.000s = 55.5 小节）。" },
      { t: 176.0, title: "2:56.0 · 终段副歌（Final Chorus）", desc: "L25 发生 11 摩拉代词与动词翻转（僕の事を曇らせる → 君の事を苦しめる），全曲立体声与响度推向峰值。" },
      { t: 207.1, title: "3:27.1 · 620ms 全乐器清零静默", desc: "L30 强混高音悬空后，乐队瞬间集体静音（核心清零 500ms / 伴奏缺席 620ms / 端到端 ~850ms）。" },
      { t: 208.6, title: "3:28.56 · L31 170–180ms 清音断句", desc: "无伴奏裸声中，「不完全｜だから」之间出现实测 170–180 ms 彻底静默（-50.5 dB），构成全曲最脆弱的肉身顿挫。" },
      { t: 220.2, title: "3:40.2 · 未解决 D 大调（♭VI / Dadd9）尾奏", desc: "F♯ 大调全曲拒绝回归主和弦，刻意停悬在大三度外的借用 D 大调上截断，把问题留给听者。" },
    ];

    function renderMusicView() {
      const curve = d.studio_curve || [];
      const W = 940, H = 220, padL = 44, padR = 16, padT = 22, padB = 34;
      const plotW = W - padL - padR, plotH = H - padT - padB;
      const maxT = 227;
      const xOf = (t) => padL + (t / maxT) * plotW;
      const yLufs = (v) => {
        const clamped = Math.max(-34, Math.min(-4, v));
        return padT + (( -4 - clamped) / 30) * plotH;
      };

      const pts = curve.map((p) => `${xOf(p.t).toFixed(1)},${yLufs(p.lufs).toFixed(1)}`).join(" ");
      const areaPts = `${padL},${padT + plotH} ${pts} ${xOf(curve[curve.length - 1]?.t || 226).toFixed(1)},${padT + plotH}`;

      const lmPins = landmarks
        .map((lm, i) => {
          const x = xOf(lm.t);
          const cy = i === 6 ? padT + 23 : padT + 8;
          const isAct = i === activeLandmark;
          return `
            <g class="lm-pin" data-lm="${i}" style="cursor:pointer;">
              <line x1="${x.toFixed(1)}" y1="${cy}" x2="${x.toFixed(1)}" y2="${padT + plotH}" stroke="${isAct ? "#DDB078" : "#65B5E0"}" stroke-opacity="${isAct ? "0.9" : "0.4"}" stroke-dasharray="${isAct ? "" : "2 3"}" stroke-width="${isAct ? "1.6" : "1"}"/>
              <circle cx="${x.toFixed(1)}" cy="${cy}" r="${isAct ? "6" : "4.5"}" fill="${isAct ? "#DDB078" : "#1E282D"}" stroke="${isAct ? "#E7E5DE" : "#65B5E0"}" stroke-width="1.5"/>
            </g>`;
        })
        .join("");

      const curLm = landmarks[activeLandmark] || landmarks[0];
      const sections = d.sections || [];

      stageRoot.innerHTML = `
        <div class="dark-kpi-row">
          <div class="dark-kpi"><div class="kv">120.00 BPM</div><div class="kl">48 kHz 波形锁相严密速度</div></div>
          <div class="dark-kpi"><div class="kv">F♯ Maj → D (♭VI)</div><div class="kl">主调与未归主 Dadd9 悬置尾奏</div></div>
          <div class="dark-kpi"><div class="kv">159–160s (2/4)</div><div class="kl">插入 +1.000s 隐藏半小节</div></div>
          <div class="dark-kpi"><div class="kv">+34.933s / 0 漂移</div><div class="kl">MV 与录音室对齐（-7.14 dB）</div></div>
        </div>

        <div class="dark-panel">
          <h3>227 秒录音室母带动态响度曲线（点击上方地标圆点检视细节）</h3>
          <p>纵轴为短时相对响度（LUFS），横轴为录音室音频秒数（0–226.46s）；不提供乐谱或替代音源，仅呈现结构能量地形。</p>
          <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;" role="img" aria-label="227秒响度能量与结构地标图">
            <rect width="${W}" height="${H}" fill="#161E22"/>
            <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#E7E5DE" stroke-opacity="0.22"/>
            <line x1="${padL}" y1="${yLufs(-10).toFixed(1)}" x2="${W - padR}" y2="${yLufs(-10).toFixed(1)}" stroke="#E7E5DE" stroke-opacity="0.08"/>
            <line x1="${padL}" y1="${yLufs(-20).toFixed(1)}" x2="${W - padR}" y2="${yLufs(-20).toFixed(1)}" stroke="#E7E5DE" stroke-opacity="0.08"/>
            <polygon points="${areaPts}" fill="#65B5E0" fill-opacity="0.14"/>
            <polyline points="${pts}" fill="none" stroke="#65B5E0" stroke-width="1.4"/>
            ${lmPins}
            ${[0, 30, 60, 90, 120, 150, 180, 210]
              .map(
                (sec) => `<text x="${xOf(sec).toFixed(1)}" y="${H - 10}" text-anchor="middle" fill="#A6B2B6" font-family="JetBrains Mono, monospace" font-size="10">${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}</text>`
              )
              .join("")}
            <text x="6" y="${yLufs(-10).toFixed(1)}" fill="#A6B2B6" font-family="JetBrains Mono, monospace" font-size="9">-10</text>
            <text x="6" y="${yLufs(-20).toFixed(1)}" fill="#A6B2B6" font-family="JetBrains Mono, monospace" font-size="9">-20</text>
          </svg>
          <div style="display:flex;flex-wrap:wrap;gap:0.4rem;margin:1rem 0 0.85rem;">
            ${landmarks
              .map(
                (lm, i) => `<button type="button" class="dark-tab ${i === activeLandmark ? "is-active" : ""}" data-lm="${i}" style="padding:0.32rem 0.65rem;font-size:0.78rem;">${esc(lm.title.split(" · ")[0])} ${esc(lm.title.split(" · ")[1] || "")}</button>`
              )
              .join("")}
          </div>
          <div style="padding-top:0.85rem;border-top:1px solid var(--dark-rule);">
            <strong style="color:var(--dark-gold);font-family:var(--font-serif);font-size:1.02rem;">${esc(curLm.title)}</strong>
            <p style="margin:0.35rem 0 0;color:var(--dark-ink);">${esc(curLm.desc)}</p>
          </div>
        </div>

        <div class="dark-panel">
          <h3>十三段落精确结构表（Group G 48 kHz 实测）</h3>
          <div style="overflow-x:auto;">
            <table class="dark-table">
              <thead><tr><th>段落</th><th>时间窗 (s)</th><th>小节 / 拍号</th><th>对应行</th><th>结构职能</th></tr></thead>
              <tbody>
                ${sections
                  .map(
                    (s) => `<tr>
                    <td><strong>${esc(s.name_zh || s.name)}</strong></td>
                    <td class="mono">${esc(s.start_s)}–${esc(s.end_s)}</td>
                    <td class="mono">${esc(s.bars)} 小节 · ${esc(s.meter)}</td>
                    <td class="mono">${esc((s.lyric_lines || []).join(", ") || "—")}</td>
                    <td style="color:var(--dark-muted);">${esc(s.role)}</td>
                  </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>`;

      $$("[data-lm]", stageRoot).forEach((el) => {
        el.addEventListener("click", () => {
          activeLandmark = Number(el.dataset.lm);
          renderMusicView();
        });
      });
    }

    function renderVocalView() {
      const lines = d.vocal_lines || [];
      const vr = d.vocal_range || {};
      const proofs = d.fresh_take_proofs || [];
      const showdowns = d.dsp_showdowns || [];
      const W = 940, H = 200, padL = 44, padR = 16, padT = 20, padB = 30;
      const plotW = W - padL - padR, plotH = H - padT - padB;
      const barW = lines.length ? plotW / lines.length : 24;

      const bars = lines
        .map((ln, idx) => {
          const maxHz = Math.min(680, Math.max(180, Number(ln.f0_max_hz || 350)));
          const medHz = Math.min(680, Math.max(180, Number(ln.f0_median_hz || 280)));
          const x = padL + idx * barW + 3;
          const yTop = padT + ((680 - maxHz) / 500) * plotH;
          const yMed = padT + ((680 - medHz) / 500) * plotH;
          const isAct = idx === activeVocalIdx;
          const isExposed = /(exposed|coda|break)/i.test(ln.emotion_group || "") || /(Bridge|Coda)/i.test(ln.section || "");
          const color = isAct ? "#DDB078" : isExposed ? "#D97C9C" : "#65B5E0";
          return `
            <g data-vl="${idx}" style="cursor:pointer;">
              <rect x="${x.toFixed(1)}" y="${yTop.toFixed(1)}" width="${Math.max(8, barW - 6).toFixed(1)}" height="${Math.max(4, padT + plotH - yTop).toFixed(1)}" fill="${color}" fill-opacity="${isAct ? "0.9" : "0.42"}" stroke="${color}" stroke-width="${isAct ? "1.5" : "0.7"}"/>
              <line x1="${x.toFixed(1)}" y1="${yMed.toFixed(1)}" x2="${(x + Math.max(8, barW - 6)).toFixed(1)}" y2="${yMed.toFixed(1)}" stroke="#E7E5DE" stroke-width="1.5"/>
              ${idx % 3 === 0 || idx === lines.length - 1 ? `<text x="${(x + barW / 2 - 3).toFixed(1)}" y="${H - 8}" text-anchor="middle" fill="#A6B2B6" font-family="JetBrains Mono, monospace" font-size="9">${esc(ln.line_id)}</text>` : ""}
            </g>`;
        })
        .join("");

      const cur = lines[activeVocalIdx] || lines[0] || {};

      stageRoot.innerHTML = `
        <div class="dark-kpi-row">
          <div class="dark-kpi"><div class="kv">F♯3 – C♯5 (瞬态 D♯5)</div><div class="kl">核心音域（B4 混声强击，低过音 D♯3）</div></div>
          <div class="dark-kpi"><div class="kv">9 / 9 独立重唱</div><div class="kl">五遍副歌零复制粘贴实证</div></div>
          <div class="dark-kpi"><div class="kv">p &lt; 10⁻²⁶</div><div class="kl">L30 837Hz 锁定 G♯4 F1:2f0 强混共振</div></div>
          <div class="dark-kpi"><div class="kv">170–180 ms (-50.5 dB)</div><div class="kl">L31「不完全｜だから」清音断句</div></div>
        </div>

        <div class="dark-panel">
          <h3>31 句人声最高音与中位音高分布（点击任意音柱查看该句微声学档案）</h3>
          <p>柱顶为每句 f0 峰值（Hz），横白线为该句中位音高；粉红柱标示桥段卸防与清唱收束句。严守无干声混音测量地平线（标度相对比较，±2–3 dB 边界）。</p>
          <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;" role="img" aria-label="31句人声峰值音高图">
            <rect width="${W}" height="${H}" fill="#161E22"/>
            ${bars}
            <text x="6" y="${padT + 10}" fill="#A6B2B6" font-family="JetBrains Mono, monospace" font-size="9">680Hz</text>
            <text x="6" y="${padT + plotH}" fill="#A6B2B6" font-family="JetBrains Mono, monospace" font-size="9">180Hz</text>
          </svg>
          <div style="margin-top:1rem;padding-top:1rem;border-top:1px solid var(--dark-rule);display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:0.9rem;font-size:0.85rem;">
            <div><span style="color:var(--dark-muted);">句号与位置</span><br><strong style="color:var(--dark-gold);">${esc(cur.line_id)} · ${esc(cur.section)}</strong> (${esc(cur.start_s)}–${esc(cur.end_s)}s)</div>
            <div><span style="color:var(--dark-muted);">定位片语</span><br><span lang="ja">${esc(cur.cue)}</span></div>
            <div><span style="color:var(--dark-muted);">基频范围</span><br><span class="mono">${esc(cur.f0_min_note)} → 中位 ${esc(cur.f0_median_note)} → 峰值 ${esc(cur.f0_max_note)} (${esc(cur.f0_max_hz)}Hz)</span></div>
            <div><span style="color:var(--dark-muted);">气声 / 歌手共振峰比</span><br><span class="mono">H1-H2: ${esc(cur.h1_h2_db)} dB ｜ SFR: ${esc(cur.sfr_db)} dB</span></div>
            <div><span style="color:var(--dark-muted);">起音与收尾形态</span><br>${esc(cur.attack_slope)} / ${esc(cur.ending_type)}</div>
          </div>
        </div>

        <div class="dark-grid-2">
          ${showdowns
            .map(
              (sd) => `
            <div class="dark-panel" style="margin-bottom:0;">
              <h3 style="color:var(--dark-gold);">${esc(sd.id)} · ${esc(sd.topic)}</h3>
              <p style="color:var(--dark-ink);margin-bottom:0;">${esc(sd.ruling)}</p>
            </div>`
            )
            .join("")}
        </div>

        <div class="dark-panel" style="margin-top:1.5rem;">
          <h3>9 组重现乐句“零复制粘贴”独立录制波形核验证据</h3>
          <div style="overflow-x:auto;">
            <table class="dark-table">
              <thead><tr><th>比对乐句对</th><th>波形相位最大相关</th><th>包络节奏相关</th><th>对齐音高 RMSE (音分)</th><th>结论</th></tr></thead>
              <tbody>
                ${proofs
                  .map(
                    (pf) => `<tr>
                    <td class="mono">${esc(pf.pair)}</td>
                    <td class="mono">${esc(pf.max_waveform_phase_corr)}</td>
                    <td class="mono">${esc(pf.envelope_rhythm_corr)}</td>
                    <td class="mono">${esc(pf.aligned_f0_rmse_cents)}</td>
                    <td style="color:var(--dark-gold);">${esc(String(pf.verdict || "").includes("fresh_take") ? "独立重唱（零复制粘贴）" : pf.verdict)}</td>
                  </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>`;

      $$("[data-vl]", stageRoot).forEach((el) => {
        el.addEventListener("click", () => {
          activeVocalIdx = Number(el.dataset.vl);
          renderVocalView();
        });
      });
    }

    function renderMvView() {
      const strip = d.mv_color_strip || [];
      const personas = d.mv_personas || [];
      const scenes = d.mv_scenes || [];
      const W = 940, H = 136;
      const cellW = strip.length ? W / strip.length : 6;

      const colorBars = strip
        .map((pt, i) => {
          const x = i * cellW;
          const lumaH = Math.max(12, Math.min(84, (Number(pt.luma || 50) / 255) * 84));
          return `
            <rect x="${x.toFixed(1)}" y="14" width="${(cellW + 0.6).toFixed(1)}" height="56" fill="${esc(pt.hex || "#565D5B")}"/>
            <rect x="${x.toFixed(1)}" y="${(118 - lumaH * 0.45).toFixed(1)}" width="${Math.max(1.5, cellW - 0.5).toFixed(1)}" height="${(lumaH * 0.45).toFixed(1)}" fill="#E7E5DE" fill-opacity="0.55"/>`;
        })
        .join("");

      stageRoot.innerHTML = `
        <div class="dark-panel">
          <h3>296 秒 CloverWorks 官方 MV 逐帧色谱带与亮度演化（1080p / 23.976fps 实测）</h3>
          <p>上方为每 2 秒采样主色带，下方为明度波形；可见前 34 秒冷灰大江户线地底通勤 → 银杏晨光 → 01:18 暗室与素描本 → 02:37 茧/蝉蜕/残翅凤蝶 → 03:48 天桥晴光破晓 → 24 秒纯黑片尾。</p>
          <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;" role="img" aria-label="296秒MV色谱带">
            <rect width="${W}" height="${H}" fill="#161E22"/>
            ${colorBars}
            ${[0, 60, 120, 180, 240, 296]
              .map(
                (sec, idx, arr) => `<text x="${idx === arr.length - 1 ? W - 4 : ((sec / 296) * W).toFixed(1)}" y="${H - 3}" text-anchor="${idx === arr.length - 1 ? "end" : "start"}" fill="#A6B2B6" font-family="JetBrains Mono, monospace" font-size="10">${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}</text>`
              )
              .join("")}
          </svg>
          <div class="palette-swatches">
            ${palette
              .map(
                (sw) => `
              <div class="swatch-item">
                <div class="swatch-chip" style="background:${esc(sw.hex)};"></div>
                <div class="swatch-hex">${esc(sw.hex)}</div>
                <div class="swatch-name">${esc(sw.source_scene)}</div>
              </div>`
              )
              .join("")}
          </div>
        </div>

        <div class="dark-panel">
          <h3>五层星街人格（P1–P5）与星形瞳孔轨迹（推翻 Project I 旧版“三层人格”简述）</h3>
          <div class="dark-grid-2">
            ${personas
              .map(
                (p) => `
              <div style="border:1px solid var(--dark-rule);padding:1rem;">
                <div class="mono" style="color:var(--dark-gold);font-size:0.78rem;">${esc(p.persona_id)} · ${esc(p.timecodes || "")}</div>
                <h4 style="margin:0.3rem 0 0.45rem;font-family:var(--font-serif);font-size:1rem;">${esc(p.label)}</h4>
                <p style="margin:0 0 0.45rem;font-size:0.84rem;">${esc(p.appearance_verified)}</p>
                <p style="margin:0;font-size:0.82rem;color:var(--dark-sky);">星瞳状态：${esc(p.eye_star_trajectory)}</p>
              </div>`
              )
              .join("")}
          </div>
        </div>

        <div class="dark-panel">
          <h3>19 组核心镜头逐帧核验目录</h3>
          <div style="overflow-x:auto;">
            <table class="dark-table">
              <thead><tr><th>镜头</th><th>时间码</th><th>场景与在场人格</th><th>核心视觉细节与意象</th></tr></thead>
              <tbody>
                ${scenes
                  .map(
                    (sc) => `<tr>
                    <td class="mono">${esc(sc.scene_id)}</td>
                    <td class="mono">${esc(sc.start_tc)}–${esc(sc.end_tc)}</td>
                    <td>${esc(sc.location)}<br><span class="mono" style="font-size:0.74rem;color:var(--dark-gold);">${esc((sc.personas_present || []).join(", "))}</span></td>
                    <td style="color:var(--dark-muted);">${esc(sc.visual_description)}</td>
                  </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>`;
    }

    function renderLiveView() {
      const lives = d.live_performances || [];
      const excl = d.live_exclusions || [];
      stageRoot.innerHTML = `
        <div class="dark-panel" style="border-color:var(--dark-gold);">
          <h3 style="color:var(--dark-gold);">认识论诚实声明：全 5 组 9 场现场均未持有商业音轨（严格零虚构）</h3>
          <p style="color:var(--dark-ink);margin-bottom:0;">
            本研究未持有任何商业现场录像音轨，因此严格禁止编造任何“现场音高/跑调/颤音分贝”数据。以下仅记录经官方新闻稿、媒体现场报道与 X 官方歌单交叉确认的 5 组（共 9 场）确证演出，以及 7 场经核实未演唱本曲的排除记录。
          </p>
        </div>

        <div class="dark-panel">
          <h3>确证现场演出谱系（5 组 9 场）</h3>
          <div style="overflow-x:auto;">
            <table class="dark-table">
              <thead><tr><th>日期</th><th>演出与场馆</th><th>曲顺位置与编制</th><th>MC 与舞台表达（一手报道）</th></tr></thead>
              <tbody>
                ${lives
                  .map(
                    (lv) => `<tr>
                    <td class="mono">${esc(lv.date)}</td>
                    <td><strong>${esc(lv.event_name)}</strong><br><span style="color:var(--dark-muted);font-size:0.8rem;">${esc(lv.venue)}</span></td>
                    <td>${esc(lv.setlist_position)}<br><span style="color:var(--dark-muted);font-size:0.78rem;">${esc(lv.arrangement_and_staging)}</span></td>
                    <td style="color:var(--dark-ink);">${esc(lv.mc_and_creator_framing || lv.vocal_expression_notes_from_press || "")}</td>
                  </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div class="dark-panel">
          <h3>阴性排除清单（核实未演唱《綺麗事》的重要演出 · 7 项）</h3>
          <ul style="margin:0;padding-left:1.2rem;font-size:0.86rem;color:var(--dark-muted);">
            ${excl.map((e) => `<li style="margin-bottom:0.4rem;"><span class="mono" style="color:var(--dark-ink);">${esc(e.date)}</span> · ${esc(e.event)} — ${esc(e.performed)}</li>`).join("")}
          </ul>
        </div>`;
    }

    function renderView() {
      if (curView === "music") renderMusicView();
      else if (curView === "vocal") renderVocalView();
      else if (curView === "mv") renderMvView();
      else renderLiveView();
      if (window.__syncHeader) window.requestAnimationFrame(window.__syncHeader);
    }

    if (tabsRoot) {
      $$(".dark-tab", tabsRoot).forEach((btn) => {
        btn.addEventListener("click", () => {
          curView = btn.dataset.v06;
          $$(".dark-tab", tabsRoot).forEach((b) => {
            const on = b === btn;
            b.classList.toggle("is-active", on);
            b.setAttribute("aria-selected", String(on));
          });
          renderView();
        });
      });
    }
    renderView();
  }

  /* ---------- 07 — Three-Tenths (30%) & Perfectionism Paradox ---------- */
  function initHall07() {
    const d = DATA.hall_07_thirty_percent;
    if (!d) return;

    const rulerRoot = $("#h07-ruler");
    const tp = d.thirty_percent || {};
    const pq = tp.primary_quotes || [];
    if (rulerRoot) {
      rulerRoot.innerHTML = `
        <div class="ruler-row">
          <div class="ruler-top">
            <strong>《綺麗事》首次作词作曲完成度自评（Billboard JAPAN · 2025-01）</strong>
            <span class="mono" style="color:var(--accent-oedo);font-weight:500;">30% / 100%</span>
          </div>
          <div class="ruler-track"><div class="ruler-fill" style="width:30%;"></div></div>
          <p style="margin:0.55rem 0 0;font-size:0.86rem;color:var(--ink-secondary);">
            <span lang="ja">「今回は30%くらいの出来だと思っていて。最近は良いなと思った楽曲をブックマークしまくっています。」</span>
            — 紧邻「もっと頑張りたい」，指向动态起点而非赞美残缺。半年后 PARCO 访谈补白：「完成してからも全然自信がなくて……でも、今の最大値はこれかな」。
          </p>
        </div>
        <div class="ruler-row">
          <div class="ruler-top">
            <strong>同篇访谈：VTuber 融入日常生活七年破圈自评（Billboard JAPAN · 2025-01）</strong>
            <span class="mono" style="color:var(--accent-sky);font-weight:500;">39% / 100%</span>
          </div>
          <div class="ruler-track"><div class="ruler-fill is-sky" style="width:39%;"></div></div>
          <p style="margin:0.55rem 0 0;font-size:0.86rem;color:var(--ink-secondary);">
            站在日本武道馆前夕却依然只给自己打出 39%：说明 30% 并非偶发谦辞，而是她一贯的“高参考点—低满足度”成长标尺。
          </p>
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
        <p class="rail-note">${esc(rc.isomorphism_thesis || "警惕将截稿期逼出的窘迫事后浪漫化为“预设的残缺行为艺术”——把事实还给偶然，把诚实还给过程。")}</p>
        ${points
          .map(
            (pt, idx) => `
          <div class="paradox-node">
            <strong>反证 0${idx + 1} · ${esc(pt.point || "")}</strong>
            <div style="color:var(--ink-secondary);">${esc(pt.evidence || "")}</div>
          </div>`
          )
          .join("")}
        ${
          synth.one_line_formula
            ? `<div style="margin-top:1.1rem;padding:1rem 1.1rem;background:var(--paper-fog);border-left:2.5px solid var(--accent-oedo);font-size:0.86rem;">
                 <strong style="display:block;font-family:var(--font-serif);margin-bottom:0.35rem;color:var(--ink-primary);">${esc(synth.one_line_formula)}</strong>
                 <span style="color:var(--ink-secondary);">${esc(synth.core_conclusion || "")}</span>
               </div>`
            : ""
        }`;
    }
  }

  /* ---------- 08 — Personal Values & 8 Internal Contradictions ---------- */
  function initHall08() {
    const d = DATA.hall_08_values;
    if (!d) return;

    const quotes = d.quotes || [];
    const filterRoot = $("#h08-period-filters");
    const streamRoot = $("#h08-quotes-stream");
    const periods = ["ALL", ...Array.from(new Set(quotes.map((q) => q.period).filter(Boolean)))];
    let curPeriod = "ALL";
    let showAllQuotes = false;

    const periodLabels = {
      ALL: "全部时期",
      P1: "P1 个人势与挣扎 (2018–19)",
      P2: "P2 跃升与星辰 (2020–22)",
      P3: "P3 黑板与失声 (2023)",
      P4: "P4 綺麗事与武道馆 (2024–25)",
      P5: "P5 独立与回温 (2026)",
    };

    function renderQuotes() {
      if (filterRoot) {
        filterRoot.innerHTML = periods
          .map((p) => {
            const cnt = p === "ALL" ? quotes.length : quotes.filter((q) => q.period === p).length;
            const lbl = `${periodLabels[p] || p}（${cnt}）`;
            return `<button type="button" class="chip-btn ${p === curPeriod ? "is-active" : ""}" data-qp="${esc(p)}" role="tab" aria-selected="${p === curPeriod}">${esc(lbl)}</button>`;
          })
          .join("");
        $$(".chip-btn", filterRoot).forEach((b) => {
          b.addEventListener("click", () => {
            curPeriod = b.dataset.qp;
            showAllQuotes = false;
            renderQuotes();
          });
        });
      }

      if (streamRoot) {
        const list = curPeriod === "ALL" ? quotes : quotes.filter((q) => q.period === curPeriod);
        const visible = showAllQuotes || curPeriod !== "ALL" ? list : list.slice(0, 12);
        streamRoot.innerHTML =
          visible
            .map(
              (q) => `
          <article class="quote-entry">
            <div>
              <div class="quote-meta">
                <span>${esc(q.id)} · ${esc(q.date)}</span>
                <span>${esc(q.media)}</span>
              </div>
              <p class="quote-jp" lang="ja" style="margin-top:0.55rem;">「${esc(q.jp)}」</p>
              <p class="quote-zh" style="margin-top:0.45rem;">${esc(q.zh)}</p>
            </div>
            <div class="quote-foot">
              ${esc(q.kireigoto_link || q.context || "")}
              ${q.url ? ` · <a href="${esc(q.url)}" target="_blank" rel="noopener">原始来源 ↗</a>` : ""}
            </div>
          </article>`
            )
            .join("") +
          (!showAllQuotes && curPeriod === "ALL" && list.length > 12
            ? `<div style="grid-column:1/-1;text-align:center;margin-top:0.5rem;">
                 <button type="button" class="chip-btn" id="h08-expand-all">展开全部 ${list.length} 条一手发言档案</button>
               </div>`
            : "");

        const expBtn = $("#h08-expand-all", streamRoot);
        if (expBtn) {
          expBtn.addEventListener("click", () => {
            showAllQuotes = true;
            renderQuotes();
          });
        }
      }
    }
    renderQuotes();

    // 8 Internal Contradictions
    const contraRoot = $("#h08-contradictions");
    const contras = d.contradictions || [];
    if (contraRoot && contras.length) {
      contraRoot.innerHTML = contras
        .map(
          (c) => `
        <article class="contra-item">
          <h4>${esc(c.id)} · ${esc(c.title)}</h4>
          <div class="contra-poles">
            <div class="contra-pole">
              <span>极点 A</span>
              ${esc(typeof c.pole_a === "string" ? c.pole_a : (c.pole_a && (c.pole_a.statement || c.pole_a.position || c.pole_a.summary)) || "")}
            </div>
            <div class="contra-pole">
              <span>极点 B</span>
              ${esc(typeof c.pole_b === "string" ? c.pole_b : (c.pole_b && (c.pole_b.statement || c.pole_b.position || c.pole_b.summary)) || "")}
            </div>
          </div>
          <p style="margin:0.75rem 0 0;font-size:0.84rem;color:var(--ink-secondary);">${esc(c.analytical_synthesis || "")}</p>
        </article>`
        )
        .join("");
    }
  }

  /* ---------- 09 — Dual-Column Debate (Persist vs Quit) ---------- */
  function initHall09() {
    const d = DATA.hall_09_counter_thesis;
    if (!d) return;

    const pairs = d.debate_pairs || [];
    const selRoot = $("#h09-selector");
    const arenaRoot = $("#h09-arena");
    let curIdx = 0;

    function renderDebate() {
      if (!selRoot || !arenaRoot || !pairs.length) return;
      selRoot.innerHTML = pairs
        .map(
          (p, i) => `
        <button type="button" class="debate-tab ${i === curIdx ? "is-active" : ""}" data-dp="${i}" role="tab" aria-selected="${i === curIdx}">
          <small>${esc(p.id)}</small>
          ${esc(p.axis_title)}
        </button>`
        )
        .join("");

      const cur = pairs[curIdx];
      const L = cur.left_persist_rebel || {};
      const R = cur.right_quit_pivot || {};

      const cleanAnchor = (s) => String(s || "").replace(/\s*\[[SABCD]\]/g, "");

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
        <div class="debate-synthesis">
          <strong>开放张力（不判胜负）：</strong>${esc(cur.tension_synthesis)}
        </div>`;

      $$(".debate-tab", selRoot).forEach((b) => {
        b.addEventListener("click", () => {
          curIdx = Number(b.dataset.dp);
          renderDebate();
        });
      });
    }
    renderDebate();

    // Friend inner world + Song limits
    const limRoot = $("#h09-limits");
    if (limRoot) {
      const fr = d.friend_reconstruction || {};
      const sl = d.song_limits || {};
      const frDims = (fr.friend_inner_world_reconstruction || []).slice(0, 3);
      const slBlinds = (sl.structural_limits_and_blindspots || []).slice(0, 3);
      limRoot.innerHTML = `
        <div class="afterword-box">
          <h4>替沉默的旧友说话：那句「会累的」背后的真实世界</h4>
          <p style="color:var(--ink-secondary);margin:0 0 0.7rem;">${esc((fr.asymmetric_timeline && fr.asymmetric_timeline.friend_stage) || "")}</p>
          <ul style="margin:0;padding-left:1.1rem;color:var(--ink-secondary);">
            ${frDims.map((x) => `<li style="margin-bottom:0.4rem;"><strong>${esc(x.dimension)}：</strong>${esc(x.analysis)}</li>`).join("")}
          </ul>
        </div>
        <div class="afterword-box">
          <h4>《綺麗事》本身的视野边界（反神化诚实检视）</h4>
          <p style="color:var(--ink-secondary);margin:0 0 0.7rem;">它在自省上罕见地拆穿了自身的漂亮话与圆滑，但仍保留着“不愿停下者”的立场边界：</p>
          <ul style="margin:0;padding-left:1.1rem;color:var(--ink-secondary);">
            ${slBlinds.map((x) => `<li style="margin-bottom:0.4rem;"><strong>${esc(x.aspect)}：</strong>${esc(x.analysis)}</li>`).join("")}
          </ul>
        </div>`;
    }
  }

  /* ---------- 10 — 29-Work Genealogy ---------- */
  function initHall10() {
    const d = DATA.hall_10_genealogy;
    if (!d) return;

    const works = d.works || [];
    const ctrlRoot = $("#h10-controls");
    const svgRoot = $("#h10-svg-wrap");
    const inspRoot = $("#h10-inspector");
    const modelsRoot = $("#h10-models");

    let curFilter = "ALL";
    let selectedId = (works.find((w) => w.title === "綺麗事") || works[0] || {}).id;

    const tierColor = {
      "Tier 1": "#8B4B5F",
      "Tier 2": "#25688F",
      "Tier 3": "#8A5228",
      "Tier 4": "#505B5E",
    };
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

    function renderGenealogy() {
      if (ctrlRoot) {
        ctrlRoot.innerHTML = filters
          .map((f) => `<button type="button" class="chip-btn ${f.id === curFilter ? "is-active" : ""}" data-gf="${f.id}">${esc(f.label)}</button>`)
          .join("");
        $$(".chip-btn", ctrlRoot).forEach((b) => {
          b.addEventListener("click", () => {
            curFilter = b.dataset.gf;
            renderGenealogy();
          });
        });
      }

      if (svgRoot) {
        const W = 720, H = 370, padL = 54, padR = 76, padT = 30, padB = 42;
        const plotW = W - padL - padR, plotH = H - padT - padB;
        const xOf = (dateStr, order) => {
          const m = String(dateStr || "2022-01").match(/(\d{4})-(\d{2})/);
          const yr = m ? Number(m[1]) + (Number(m[2]) - 1) / 12 : 2022;
          const base = padL + ((yr - 2018.5) / 8.8) * plotW;
          return Math.max(padL + 8, Math.min(W - padR - 8, base + ((order % 3) - 1) * 4));
        };
        const yOf = (w) => {
          const sc = w.scores || {};
          // Y axis: Self-reflection & skepticism vs Pure outward idealism
          const inward = (Number(sc.loneliness || 0) + Number(sc.anger_and_rebellion || 0) + Number(sc.dissatisfaction_with_world || 0) + Number(sc.pursuit_of_perfection || 0)) / 4;
          return padT + ((5 - Math.min(5, Math.max(0, inward))) / 5) * plotH;
        };

        const coords = new Map();
        works.forEach((w) => coords.set(w.id, { x: xOf(w.date, w.order || 0), y: yOf(w), w }));

        // Draw TAKU spine polyline
        const takuPts = works
          .filter((w) => w.taku_involved)
          .map((w) => {
            const c = coords.get(w.id);
            return `${c.x.toFixed(1)},${c.y.toFixed(1)}`;
          })
          .join(" ");

        const keyLabels = new Set(["comet", "GHOST", "Stellar Stellar", "ザイオン", "ビビデバ", "綺麗事", "だって僕は", "ソワレ"]);
        const dots = works
          .map((w) => {
            const c = coords.get(w.id);
            const active = matchWork(w);
            const isSel = w.id === selectedId;
            const isKirei = w.title === "綺麗事";
            const col = tierColor[w.tier] || "#6C7678";
            const nearRight = c.x > W - padR - 48;
            const lx = nearRight ? c.x - 10 : c.x + (isKirei ? 16 : 9);
            const anchor = nearRight ? "end" : "start";
            return `
              <g data-wid="${esc(w.id)}" style="cursor:pointer;opacity:${active ? "1" : "0.18"};">
                ${isKirei ? `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="12" fill="none" stroke="#8B4B5F" stroke-width="1.4" stroke-dasharray="2 2"/>` : ""}
                <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${isSel ? "7.5" : isKirei ? "6.5" : "5"}" fill="${col}" stroke="${isSel ? "#1B252A" : "#FAFBFC"}" stroke-width="${isSel ? "2.2" : "1.2"}"/>
                ${keyLabels.has(w.title) || isSel ? `<text x="${lx.toFixed(1)}" y="${(c.y + 4).toFixed(1)}" text-anchor="${anchor}" fill="#1B252A" font-family="Shippori Mincho, Noto Serif SC, serif" font-size="${isKirei || isSel ? "11.5" : "10"}" font-weight="${isKirei || isSel ? "700" : "500"}">${esc(w.title)}</text>` : ""}
              </g>`;
          })
          .join("");

        svgRoot.innerHTML = `
          <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;" role="img" aria-label="29首作品谱系坐标图">
            <rect width="${W}" height="${H}" fill="#FAFBFC"/>
            ${[2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]
              .map((yr) => {
                const x = padL + ((yr - 2018.5) / 8.8) * plotW;
                return `<line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${padT + plotH}" stroke="#1B252A" stroke-opacity="0.08"/>
                        <text x="${x.toFixed(1)}" y="${H - 14}" text-anchor="middle" fill="#6C7678" font-family="JetBrains Mono, monospace" font-size="10">${yr}</text>`;
              })
              .join("")}
            <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#1B252A" stroke-opacity="0.24"/>
            <text x="12" y="${padT + 14}" fill="#6C7678" font-family="Noto Sans SC, sans-serif" font-size="10">高内省/锋芒</text>
            <text x="12" y="${padT + plotH - 4}" fill="#6C7678" font-family="Noto Sans SC, sans-serif" font-size="10">低冲突/外放</text>
            <polyline points="${takuPts}" fill="none" stroke="#8B4B5F" stroke-opacity="0.32" stroke-width="1.3" stroke-dasharray="4 3"/>
            ${dots}
          </svg>
          <div style="display:flex;flex-wrap:wrap;gap:0.9rem;margin-top:0.7rem;padding-top:0.65rem;border-top:1px solid var(--rule-hairline);font-size:0.76rem;color:var(--ink-secondary);">
            <span><i style="display:inline-block;width:9px;height:9px;background:#8B4B5F;margin-right:4px;"></i>第一级 本人词曲</span>
            <span><i style="display:inline-block;width:9px;height:9px;background:#25688F;margin-right:4px;"></i>第二级 本人作词</span>
            <span><i style="display:inline-block;width:9px;height:9px;background:#8A5228;margin-right:4px;"></i>第三级 深度共创/委约</span>
            <span><i style="display:inline-block;width:9px;height:9px;background:#505B5E;margin-right:4px;"></i>第四级 企划/商业单曲</span>
            <span style="color:var(--accent-oedo);">虚线 = TAKU INOUE 共振链</span>
          </div>`;

        $$("[data-wid]", svgRoot).forEach((el) => {
          el.addEventListener("click", () => {
            selectedId = el.dataset.wid;
            renderGenealogy();
          });
        });
      }

      if (inspRoot) {
        const w = works.find((x) => x.id === selectedId) || works[0];
        if (w) {
          const sc = w.scores || {};
          inspRoot.innerHTML = `
            <div class="mono" style="font-size:0.76rem;color:var(--accent-oedo);margin-bottom:0.25rem;">${esc(w.date)} · ${esc(tierNameZh[w.tier] || w.tier)}</div>
            <h3>${esc(w.title)}</h3>
            <p style="margin:0 0 0.85rem;font-size:0.82rem;color:var(--ink-muted);">${esc(w.project)}</p>
            <dl class="quiet-credits" style="margin-bottom:0.9rem;">
              <div><dt>作词</dt><dd>${esc(w.lyricist)}</dd></div>
              <div><dt>作曲</dt><dd>${esc(w.composer)}</dd></div>
              <div><dt>编曲</dt><dd>${esc(w.arranger)}</dd></div>
              <div><dt>距离</dt><dd class="mono">${w.distance_to_kireigoto !== undefined && w.distance_to_kireigoto !== null ? esc(w.distance_to_kireigoto) + "（至《綺麗事》欧氏距离）" : "基准原点 (0.00)"}</dd></div>
            </dl>
            <p style="margin:0 0 0.8rem;font-size:0.86rem;color:var(--ink-secondary);">${esc(w.note || "")}</p>
            <div class="mono" style="font-size:0.75rem;color:var(--ink-muted);padding-top:0.65rem;border-top:1px solid var(--rule-hairline);">
              反叛 ${esc(sc.anger_and_rebellion)} · 孤独 ${esc(sc.loneliness)} · 理想 ${esc(sc.idealism)} · 完美欲 ${esc(sc.pursuit_of_perfection)} · 被看见 ${esc(sc.desire_to_be_seen)}
            </div>`;
        }
      }
    }
    renderGenealogy();

    // 5-model battle strip
    if (modelsRoot && d.models) {
      modelsRoot.innerHTML = d.models
        .map(
          (m) => `
        <div class="model-score-col">
          <div class="sc-val">${esc(m.explanatory_power_score_10)} / 10</div>
          <h4>${esc(m.model_id)} · ${esc(m.name_zh)}</h4>
          <p style="margin:0;color:var(--ink-secondary);">${esc(m.verdict || m.core_claim)}</p>
        </div>`
        )
        .join("");
    }
  }

  /* ---------- 11 — Listeners' Lives ---------- */
  function initHall11() {
    const d = DATA.hall_11_listeners;
    if (!d) return;

    const vizRoot = $("#h11-viz");
    const stats = d.corpus_stats || {};
    const lc = d.live_chat || {};
    const tl10 = lc.timeline_10s || [];

    if (vizRoot) {
      // Live chat 10s velocity SVG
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
          <p style="margin:0 0 0.8rem;font-size:0.85rem;color:var(--ink-secondary);">
            在 1,056 条去重 YouTube 评论中，前 10 条热评吸走了 <strong>42.66%</strong> 的总点赞（基尼系数 <span class="mono">0.8668</span>），而 64 条长篇个人生命叙事沉没在 ≤10 赞区间。
          </p>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:0.75rem;border-top:1px solid var(--rule-hairline);padding-top:0.8rem;">
            <div><div class="mono" style="font-size:1.15rem;color:var(--accent-oedo);">0.8668</div><div style="font-size:0.76rem;color:var(--ink-muted);">点赞基尼系数</div></div>
            <div><div class="mono" style="font-size:1.15rem;color:var(--ink-primary);">1,056</div><div style="font-size:0.76rem;color:var(--ink-muted);">去重独立评论</div></div>
            <div><div class="mono" style="font-size:1.15rem;color:var(--accent-sky);">64 条</div><div style="font-size:0.76rem;color:var(--ink-muted);">≤10赞深水长叙事</div></div>
          </div>
        </div>

        <div class="reception-panel">
          <h3>MV 首播 4,249 条实时弹幕每 10 秒情绪脉冲（2025-05-19）</h3>
          <p style="margin:0 0 0.5rem;font-size:0.83rem;color:var(--ink-secondary);">
            3:40–3:50 速率峰值（241 条）→ 4:10–4:20 泪目峰值（28 条哭泣信号）→ 4:30–4:40 掌声峰值（84 条）。
          </p>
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

    // Filterable 36 stories
    const stories = d.stories || [];
    const filtRoot = $("#h11-filters");
    const listRoot = $("#h11-stories");
    let curF = "ALL";
    let showAllSt = false;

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

    function renderStories() {
      if (filtRoot) {
        filtRoot.innerHTML = stFilters
          .map((f) => `<button type="button" class="chip-btn ${f.id === curF ? "is-active" : ""}" data-sf="${f.id}" role="tab" aria-selected="${f.id === curF}">${esc(f.label)}</button>`)
          .join("");
        $$(".chip-btn", filtRoot).forEach((b) => {
          b.addEventListener("click", () => {
            curF = b.dataset.sf;
            showAllSt = false;
            renderStories();
          });
        });
      }

      if (listRoot) {
        const filtered = stories.filter(matchStory);
        const visible = showAllSt || curF !== "ALL" ? filtered : filtered.slice(0, 12);
        const cleanStoryLabel = (lbl) => String(lbl || "").replace(/\s*[\(（]\s*👍\s*\d+\s*[\)）]/g, "").trim();
        listRoot.innerHTML =
          visible
            .map(
              (st) => `
          <article class="story-entry">
            <div class="story-head">
              <span>${esc(st.id)} · ${esc(cleanStoryLabel(st.label))}</span>
              <span class="story-likes">${st.low_like ? "深水区 · " : ""}${esc(st.platform)} · ${esc(st.likes)} 赞</span>
            </div>
            <blockquote class="story-excerpt" lang="${esc(st.lang || "ja")}">${esc(st.excerpt)}</blockquote>
            <p class="story-summary">${esc(st.summary_zh)}</p>
          </article>`
            )
            .join("") +
          (!showAllSt && curF === "ALL" && filtered.length > 12
            ? `<div style="grid-column:1/-1;text-align:center;margin-top:0.5rem;">
                 <button type="button" class="chip-btn" id="h11-expand">展开全部 ${filtered.length} 条真实听众记忆</button>
               </div>`
            : "");

        const exp = $("#h11-expand", listRoot);
        if (exp) {
          exp.addEventListener("click", () => {
            showAllSt = true;
            renderStories();
          });
        }
      }
    }
    renderStories();
  }

  /* ---------- Finale Literary Reading Room ---------- */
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
    const body = $("#finale-body");
    const secs = f.sections || [];

    if (head) {
      head.innerHTML = `
        <h2>${esc(f.title)}</h2>
        <p class="finale-subtitle">${esc(f.subtitle)}</p>
        <div class="finale-colophon">终章与后记 · 约 ${fmtNum(f.cjk_char_count)} 字 · 正文经独立文学审阅与全案事实精校定稿</div>`;
    }

    if (toc) {
      toc.innerHTML = secs
        .map((s, idx) => `<a href="#finale-sec-${idx + 1}">${esc(s.heading)}</a>`)
        .join("");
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
  }

  /* ---------- 12 — Research Archive ---------- */
  function initHall12() {
    const d = DATA.hall_12_archive;
    if (!d) return;

    const tabsRoot = $("#h12-tabs");
    const subRoot = $("#h12-subbar");
    const bodyRoot = $("#h12-body");

    let curTab = "bedrock";
    let bfDomain = "ALL";
    let xCat = "ALL";

    function renderArchive() {
      subRoot.innerHTML = "";

      if (curTab === "bedrock") {
        const bfs = d.bedrock_facts || [];
        function bfBucket(dom) {
          const s = String(dom || "");
          if (/Creation|Exhibition|创作|职员|展览|社会学/i.test(s) && !/价值观/i.test(s)) return "creation";
          if (/Linguistics|Lyrics|日语|语言|语用|歌词/i.test(s)) return "language";
          if (/Music|Vocal|音乐|音频|人声|声学|断句|谐波/i.test(s)) return "acoustic";
          if (/MV|Live|CRT|CloverWorks|光が丘|视觉|星瞳|素描|原画|现场|演出|生物蜕变|地下铁|分镜|叠化|3DCGI/i.test(s)) return "visual_live";
          if (/Psychology|Philosophy|心理|哲学|伦理|反命题/i.test(s)) return "mind_ethics";
          return "social_genealogy";
        }
        const bfBuckets = [
          { id: "ALL", label: "全部领域" },
          { id: "creation", label: "创作与展览" },
          { id: "language", label: "日语与叙述" },
          { id: "acoustic", label: "声学与人声" },
          { id: "visual_live", label: "MV 与现场" },
          { id: "mind_ethics", label: "心理与哲学" },
          { id: "social_genealogy", label: "谱系、X 与听众" },
        ];
        subRoot.innerHTML = `<div class="filter-row">${bfBuckets
          .map((bk) => {
            const cnt = bk.id === "ALL" ? bfs.length : bfs.filter((x) => bfBucket(x.domain) === bk.id).length;
            return `<button type="button" class="chip-btn ${bk.id === bfDomain ? "is-active" : ""}" data-dm="${esc(bk.id)}">${esc(bk.label)}（${cnt}）</button>`;
          })
          .join("")}</div>`;
        $$("[data-dm]", subRoot).forEach((b) =>
          b.addEventListener("click", () => {
            bfDomain = b.dataset.dm;
            renderArchive();
          })
        );

        const list = bfDomain === "ALL" ? bfs : bfs.filter((x) => bfBucket(x.domain) === bfDomain);
        bodyRoot.innerHTML = `<div class="archive-ledger-grid">${list
          .map(
            (bf) => `
          <article class="archive-row-card">
            <div class="archive-row-head">
              <div><strong class="mono">${esc(bf.id)}</strong> · <span style="color:var(--ink-muted);">${esc(bf.domain)}</span> · <span class="mono" style="font-size:0.76rem;">支持组：${esc((bf.supporting_groups || []).join(", "))}</span></div>
              <div style="display:flex;gap:0.4rem;">${gradeBadge("事实", bf.fact_grade)}${gradeBadge("意图", bf.intent_grade)}</div>
            </div>
            <p style="color:var(--ink-primary);font-size:0.93rem;">${esc(bf.statement)}</p>
            ${bf.quantitative_anchor ? `<p class="mono" style="font-size:0.8rem;color:var(--accent-oedo);">量化锚点：${esc(bf.quantitative_anchor)}</p>` : ""}
            <div class="archive-meta-grid">
              <div><strong>竞争性解释：</strong>${esc(Array.isArray(bf.competing_explanations) ? bf.competing_explanations.join("；") : bf.competing_explanations || "")}</div>
              <div><strong>可证伪条件：</strong>${esc(Array.isArray(bf.falsifiers) ? bf.falsifiers.join("；") : bf.falsifiers || "")}</div>
            </div>
          </article>`
          )
          .join("")}</div>`;
      } else if (curTab === "errata") {
        const err = d.errata || [];
        const pa = d.prompt_audit || [];
        bodyRoot.innerHTML = `
          <h3 class="subhead" style="margin-top:0;">三轮反方审校勘误与精校总表（共 ${err.length} 项，所有 P0/P1 已全部闭环）</h3>
          <table class="archive-table" style="margin-bottom:2.2rem;">
            <thead><tr><th>ID</th><th>轮次 / 级别</th><th>涉及组</th><th>发现缺陷</th><th>修正与核验状态</th></tr></thead>
            <tbody>
              ${err
                .map(
                  (e) => `<tr>
                  <td class="mono">${esc(e.id)}</td>
                  <td class="mono">${esc(e.round)} · ${esc(e.severity)}</td>
                  <td class="mono">${esc(e.target)}</td>
                  <td>${esc(e.issue)}</td>
                  <td>${esc(e.resolution)}</td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>

          <h3 class="subhead">十大初始研究命题压力测试与纠偏记录</h3>
          <table class="archive-table">
            <thead><tr><th>编号</th><th>初始设问 / 命题</th><th>裁决</th><th>实证纠偏与边界重塑</th></tr></thead>
            <tbody>
              ${pa
                .map(
                  (p) => `<tr>
                  <td class="mono">${esc(p.id)}</td>
                  <td>${esc(p.initial_proposition)}</td>
                  <td class="mono" style="color:var(--accent-oedo);">${esc(p.verdict)}</td>
                  <td>${esc(p.evidence_correction)}</td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>`;
      } else if (curTab === "resolutions") {
        const res = d.resolutions || [];
        const cont = d.contested || [];
        bodyRoot.innerHTML = `
          <h3 class="subhead" style="margin-top:0;">跨组核心冲突终审裁决（共 ${res.length} 项，含 MV 专项四项像素与地理裁决）</h3>
          <div class="archive-ledger-grid" style="margin-bottom:2.2rem;">
            ${res
              .map(
                (r) => `
              <article class="archive-row-card">
                <div class="archive-row-head">
                  <strong>${esc(r.id)} · ${esc(r.topic)}</strong>
                  <span class="mono" style="font-size:0.78rem;color:var(--accent-oedo);">涉及组：${esc((r.groups || []).join(" vs "))}</span>
                </div>
                <p style="color:var(--ink-primary);">${esc(r.ruling)}</p>
              </article>`
              )
              .join("")}
          </div>

          <h3 class="subhead">八项降级或推翻的争议主张</h3>
          <table class="archive-table">
            <thead><tr><th>原主张</th><th>原评级</th><th>终审评级</th><th>降级 / 推翻理由</th></tr></thead>
            <tbody>
              ${cont
                .map(
                  (c) => `<tr>
                  <td>${esc(c.claim)}</td>
                  <td class="mono">${esc(c.original_grade)}</td>
                  <td class="mono" style="color:#9C3838;">${esc(c.final_grade)}</td>
                  <td>${esc(c.reason)}</td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>`;
      } else if (curTab === "sources") {
        const ps = d.primary_sources || [];
        const xa = d.x_archive || {};
        const xr = d.x_reconciliation || {};
        const tweets = xa.tweets || [];
        const cats = ["ALL", ...Array.from(new Set(tweets.map((t) => t.category).filter(Boolean)))];
        const xCatLabels = {
          ALL: "全部 X 推文",
          suisei_values_2018_2026: "星街价值观 (2018–26)",
          suisei_kireigoto: "《綺麗事》本人发言",
          music_staff: "编曲与乐手班底",
          mv_and_exhibition_staff: "MV 与展陈团队",
          community_analysis: "社区深度分析",
          x1_unique: "X1 独立补充",
        };
        subRoot.innerHTML = `<div class="filter-row">${cats
          .map((c) => {
            const cnt = c === "ALL" ? tweets.length : tweets.filter((t) => t.category === c).length;
            return `<button type="button" class="chip-btn ${c === xCat ? "is-active" : ""}" data-xc="${esc(c)}">${esc(xCatLabels[c] || c)}（${cnt}）</button>`;
          })
          .join("")}</div>`;
        $$("[data-xc]", subRoot).forEach((b) =>
          b.addEventListener("click", () => {
            xCat = b.dataset.xc;
            renderArchive();
          })
        );

        const filtTweets = xCat === "ALL" ? tweets : tweets.filter((t) => t.category === xCat);

        bodyRoot.innerHTML = `
          <h3 class="subhead" style="margin-top:0;">十七项一手核心文献索引</h3>
          <table class="archive-table" style="margin-bottom:2.2rem;">
            <thead><tr><th>编号</th><th>文献标题与媒体</th><th>日期</th><th>级别</th><th>链接</th></tr></thead>
            <tbody>
              ${ps
                .map(
                  (s) => `<tr>
                  <td class="mono">${esc(s.id)}</td>
                  <td><strong>${esc(s.title)}</strong><br><span style="color:var(--ink-muted);font-size:0.78rem;">${esc(s.publisher)} · ${esc(s.author_or_interviewer || "")}</span></td>
                  <td class="mono">${esc(s.date)}</td>
                  <td>${gradeBadge("", s.factual_level)}</td>
                  <td>${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">原始页 ↗</a>` : "—"}</td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>

          <div class="honesty-callout">
            <h4>双引擎 X / Twitter 历史考古合并档案（X1 34 帖 ∪ X2 72 帖 = ${esc(xa.union_count || tweets.length)} 唯一 Status ID）</h4>
            <p style="margin:0;color:var(--ink-secondary);">
              交集 ${esc(xr.intersection_count || 12)} 帖、X1 独有 ${esc(xr.x1_only_count || 22)} 帖、原生 Grok CLI（X2）独有 ${esc(xr.x2_only_count || 60)} 帖；全部 ${esc(xa.anonymized_ordinary_accounts || 16)} 位普通听众账号均已脱敏匿名化并隐藏外链，仅保留艺人、制作人、乐手、官方与公开媒体账号溯源。
            </p>
          </div>

          <table class="archive-table">
            <thead><tr><th>日期 (JST)</th><th>发帖人 / 身份</th><th>分类与来源</th><th>摘录与中文要点</th></tr></thead>
            <tbody>
              ${filtTweets
                .map(
                  (tw) => `<tr>
                  <td class="mono" style="white-space:nowrap;">${esc(tw.date_jst || "")}</td>
                  <td><strong>${esc(tw.author_handle)}</strong><br><span style="color:var(--ink-muted);font-size:0.76rem;">${esc(tw.author_role || "")}</span></td>
                  <td class="mono" style="font-size:0.74rem;">${esc(tw.category_zh || xCatLabels[tw.category] || tw.category)}<br>${esc((tw.sources || []).join("+"))}</td>
                  <td>
                    <div lang="ja" style="font-size:0.82rem;margin-bottom:0.35rem;">${esc((tw.text_jp || "").slice(0, 220))}${(tw.text_jp || "").length > 220 ? "…" : ""}</div>
                    <div style="color:var(--ink-secondary);font-size:0.8rem;">${esc(tw.context_zh || tw.summary_zh || tw.relevance || "")} ${tw.url ? `<a href="${esc(tw.url)}" target="_blank" rel="noopener">原帖 ↗</a>` : ""}</div>
                  </td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>`;
      } else if (curTab === "methods") {
        const ind = d.independence_statement || {};
        const scores = d.group_scores || [];
        bodyRoot.innerHTML = `
          <div class="honesty-callout">
            <h4>认识论独立度诚实声明（拒绝伪造“15 支独立学术团队共识”）</h4>
            <p style="margin:0;color:var(--ink-secondary);">${esc(ind.honest_epistemic_disclaimer || "")}</p>
          </div>

          <h3 class="subhead">十八支研究小组终审质量评分（基线 15 组均分 ${esc(DATA.meta.audit_mean_score)} / 100；MV 新增三组 I2 95 / I3 91 / X3 96）</h3>
          <table class="archive-table">
            <thead><tr><th>组别</th><th>研究主题</th><th>首轮</th><th>终审</th><th>核心核验贡献</th></tr></thead>
            <tbody>
              ${scores
                .map(
                  (g) => `<tr>
                  <td class="mono"><strong>${esc(g.group)} 组</strong></td>
                  <td>${esc(g.title)}</td>
                  <td class="mono">${g.round1_score !== null && g.round1_score !== undefined ? esc(g.round1_score) : "二轮首审"}</td>
                  <td class="mono" style="color:var(--accent-oedo);font-weight:500;">${esc(g.final_score_100)} / 100</td>
                  <td style="color:var(--ink-secondary);">${esc((g.key_verified_contributions || []).slice(0, 2).join("；"))}</td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>`;
      } else if (curTab === "credits") {
        const tel = d.telemetry || {};
        const tot = tel.totals || {};
        const agents = tel.agents || [];
        bodyRoot.innerHTML = `
          <div class="honesty-callout">
            <h4>研究署名与多智能体协同说明</h4>
            <ul style="margin:0.5rem 0 0;padding-left:1.2rem;color:var(--ink-secondary);">
              <li><strong>lux032</strong>：项目发起人、总策划、资料支持与最终审阅。</li>
              <li><strong>Astra (ChatGPT)</strong>：研究框架设计、核心命题设计、反方研究设计与终章文学方向。</li>
              <li><strong>执行研究与审校 AI 模型</strong>：<strong>Gemini Neon</strong>（主控编排、A–M 十三研究组、I2/I3 电影逐帧与 1080p 视觉考古组、Z1/FIX1/Z2/Z3 三轮反方终审、独立文学与视觉审阅、终章正文与数字展览工程）× <strong>Grok 4.7</strong>（Cursor Grok X1 34 帖 + 原生 Grok CLI X2 72 帖与 X3 MV 主创圣地 55 帖深度 X 历史考古）。</li>
            </ul>
          </div>

          <div class="phonetic-strip" style="margin-bottom:1.8rem;">
            <div class="ph-cell"><div class="ph-val mono">${esc(tel.total_agents || agents.length)} 个</div><div class="ph-desc">独立研究/审校会话总数（Gemini + Grok）</div></div>
            <div class="ph-cell"><div class="ph-val mono">${fmtNum(tot.total_tokens_known)}+</div><div class="ph-desc">本地日志实测总 Token（未导出项不估猜）</div></div>
            <div class="ph-cell"><div class="ph-val mono">${fmtNum(tot.tool_calls_known)}+</div><div class="ph-desc">本地日志实测工具调用次数</div></div>
            <div class="ph-cell"><div class="ph-val mono">${esc(tel.wall_clock_min)} 分钟</div><div class="ph-desc">总挂钟时长（并行智能体累计 ${esc(tot.parallel_agent_min_total)} 分钟）</div></div>
          </div>

          <p class="rail-note">${esc(tot.unknown_note || "")}</p>

          <table class="archive-table">
            <thead><tr><th>编号</th><th>角色分工</th><th>实际运行模型</th><th>轮次 / 工具</th><th>非缓存输入</th><th>缓存命中</th><th>输出</th><th>总 Token</th><th>耗时(分)</th></tr></thead>
            <tbody>
              ${agents
                .map(
                  (a) => `<tr>
                  <td class="mono"><strong>${esc(a.group)}</strong></td>
                  <td>${esc(a.role)}</td>
                  <td class="mono" style="font-size:0.75rem;">${esc(a.model)}</td>
                  <td class="mono">${fmtNum(a.planner_turns)} / ${fmtNum(a.tool_calls)}</td>
                  <td class="mono">${fmtNum(a.input_tokens)}</td>
                  <td class="mono">${fmtNum(a.cache_read_tokens)}</td>
                  <td class="mono">${fmtNum(a.output_tokens)}</td>
                  <td class="mono" style="color:var(--accent-oedo);">${fmtNum(a.total_tokens)}</td>
                  <td class="mono">${esc(a.active_min ?? a.duration_min ?? "未导出")}</td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>`;
      }
    }

    if (tabsRoot) {
      $$(".archive-tab", tabsRoot).forEach((btn) => {
        btn.addEventListener("click", () => {
          curTab = btn.dataset.a12;
          $$(".archive-tab", tabsRoot).forEach((b) => {
            const on = b === btn;
            b.classList.toggle("is-active", on);
            b.setAttribute("aria-selected", String(on));
          });
          renderArchive();
        });
      });
    }
    renderArchive();
  }

  /* ---------- Bootstrap ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    initChrome();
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
  });
})();
