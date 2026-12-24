# 独立视觉设计与交互体验审阅报告
## 《星街すいせい〈綺麗事〉十二展厅数字展览》（Project II）

- **审阅角色**：独立视觉设计与交互体验审阅官（Independent Visual Design Reviewer）
- **审阅对象**：`web/index.html`、`web/styles.css`、`web/app.js`、`web/data.js` 及 21 张桌面端（`1440×900`）与移动端（`390×844`）真实渲染截图
- **审阅准绳**：顶级数字策展美术馆标准、`craft-floor` 机械底线（WCAG AA 对比度、排印比例、浏览器表层主题化、反 AI 模板感）、以及本项目“独立于 Project I 深蓝星空范式”的核心艺术指令
- **综合评级**：**84 / 100（B+ → 经本报告 P0/P1 修复后可跃升至 94+ / A）**
- **发版裁决**：**有条件放行（Conditional Pass）**——整体艺术方向极其成功，但存在 **5 项 P0 阻断缺陷**（移动端 +53px 横向溢出、展厅 03 SVG 三处文字严重叠压、展厅 10/06 SVG 文字裁切出界、展厅 06 人声图例逻辑失配与暗室顶栏边界漏洞、`favicon.ico` 404）以及 **3 项 P1 关键体验缺陷**，须全部清零后再行部署上线。

---

## 一、总评：美学方向的突破与尚未打磨干净的破绽

### 1.1 明确通过与值得肯定的策展成就
1. **彻底摆脱 Project I 的深蓝夜空星空范式**：全站成功立住了专属于《綺麗事》的**“未亮透的破晓玻璃与都市轨道手稿馆”**美学世界——以 Group I 实测 1080p MV 抽色衍生出的四层浅纸/雾灰质感（`#f3f1ec`、`#e8ebe9`、`#f6f3eb`、`#f8f6f1`）交替推进，仅在展厅 06 切入 `#161e22` 暗室聆听舱，以大江户线灰洋红（`#8b4b5f`）与深青墨（`#1b252a`）控场，情绪克制、极具日本当代书装与建筑展陈气韵。
2. **高度克制，基本实现“零 AI 模板感”**：无浮夸渐变字、无滥用毛玻璃与霓虹光晕、无千篇一律的圆角卡片墙汤（全站严守直角建筑切线与 1px 发丝分割线）、无英文大写 kicker 眉题；`::selection`、滚动条、`caret-color`、`:focus-visible` 与 `tabular-nums` 等浏览器表层均已按色盘主题化；`Shippori Mincho`、`Noto Serif SC`、`Noto Sans SC`、`JetBrains Mono` 四组字体实测全部成功加载。
3. **终章阅读馆（`#finale-reading`）已具备纸书雏形**：桌面端正栏实测宽 `657px`、字号 `16.8px`、行高 `34.9px`（`2.08`）、每行约 **39 个汉字**，恰好落在中文长散文阅读的黄金行宽（34–40 字）区间，呼吸感极佳。

### 1.2 毫不留情的核心失分点摘要
- **数据图表的像素级硬伤**：展厅 03 错位图在桌面端出现 **66×9px** 的大面积文字重叠，在移动端缩成 **3.1px** 蚂蚁字；展厅 10 谱系图最右侧 `だって僕は` 被截断成半个“は”；展厅 06 MV 色谱带末刻度 `4:50` 被截断成 `4:5`；展厅 06 31 句人声图图注承诺“粉红柱标示桥段与清唱句”，代码却错匹配不存在的 `"Break"` 字段导致**全图零粉红柱**。
- **移动端存在 +53px 硬性横向溢出与网格边框错位**：根因精准定位在展厅 12 默认“基石事实”分卷中 `BF-26` 的 49 字符无空格 YouTube ID 撑爆了未设 `minmax(0, 1fr)` 的 `.archive-ledger-grid`；同时展厅 02/05/06/09 在响应式折叠为单列/双列后，残留桌面端 `border-right` 导致右侧边框参差错位。
- **策展语言纯净度受损**：展厅 09 辩论卡片底部渗入 `[S]`/`[A]`/`[C]` 证据评级代码；展厅 11 听众卡片出现系统黄色 Emoji `👍` 且**与左侧标题内的 `(👍14)` 双重重复**；展厅 02、06、10、12 多处直接渲染原始 JSON 英文/蛇形枚举词（如 `independently_recorded_fresh_take`、`Tier 1 (Tier 1 (Full Lyrics...))`）。
- **两项高频色彩未过 WCAG AA 4.5:1 红线**：`--ink-muted`（在雾灰底上仅 **3.89:1**）与 `--accent-ginkgo`（在展厅 09 右栏底色上仅 **3.97:1**）。

---

## 二、P0 阻断级缺陷（上线前必改清单）

### [P0-1] 移动端（390px）+53px 横向溢出根因与零溢出封堵
- **实证现象**：在 `390×844` 视口默认加载时，`documentElement.clientWidth = 390`、`scrollWidth = 443`（**溢出 +53px**）。切换展厅 12 至其余 5 个分卷后溢出归零（`scrollWidth = 390`），实测锁定溢出节点为展厅 12 的 `article.archive-row-card`（实测宽 `423px`，右边缘 `443px`）。
- **代码根因**：
  1. `web/data.js` 中 `hall_12_archive.bedrock_facts` 的 `BF-26` 含有 49 字符无空格 ID `Ugw1371ArXYqhvi7suR4AaABAg.ADapEDh2jDDAHJFkEnnUCy`（以及 `BF-24` 含 35 字符路径 `_ref/suisei-datte-boku-wa-research/`）；
  2. `web/styles.css`（L1625）`.archive-ledger-grid { display: grid; gap: 1rem; }` 未声明 `grid-template-columns: minmax(0, 1fr);`，而 `.archive-row-card` 亦缺 `min-width: 0; overflow-wrap: anywhere;`，导致 CSS Grid 隐式 `min-width: auto` 被单个长等宽字符串横向撑破整页容器。
  3. 展厅 06 的 `.dark-panel` 与表格内长蛇形字符串（如 `independently_recorded_fresh_take`、`unidentified_commuter_silhouettes`）在宽屏/窄屏边界同样缺少 `min-width: 0` 保护。
- **精确修复处方（`web/styles.css`）**：
  ```css
  /* 1. 防止横向溢出同时绝不破坏 position: sticky 顶栏（禁用 overflow-x: hidden） */
  html, body {
    overflow-x: clip;
  }

  /* 2. 修复展厅 12 网格与卡片的最小宽度约束 */
  .archive-ledger-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
  }
  .archive-row-card,
  .archive-meta-grid > div,
  .dark-panel,
  .lexicon-inspector,
  .model-brief,
  .asynchrony-detail,
  .genealogy-inspector,
  .quote-entry,
  .story-entry {
    min-width: 0;
    overflow-wrap: anywhere;
    word-break: break-word;
  }
  ```

---

### [P0-2] 展厅 03《双层时间错位模型》SVG 桌面端三处文字叠压 + 移动端 3.1px 不可读
- **实证现象**：
  - 见 `desktop_03_asynchrony.png` 与 SVG 包围盒实测，桌面端（`1440px`）存在 **3 处直接文字撞车**：
    1. `网络友人（当时已是成年人）` ↔ `大都市单身青年 · 下班联网同乐`：重叠 **66×9px**；
    2. `地方少年（星街视角）` ↔ `缺乏观众 · 物理距离锁死线下邀约`：重叠 **24×10px**；
    3. `地方少年（星街视角）` ↔ `签下期票：「等长大上京就好了」`：重叠 **24×9px**。
  - 见 `mobile_03_asynchrony.png`，`viewBox="0 0 980 340"` 在 `390px` 下被等比压缩至 `308px`（缩放比 `0.314`），图内最小有效字号仅 **3.1px**（最大 4.1px），完全丧失阅读功能。
- **代码根因**：`web/app.js`（L266–295）将轨道标题写在 `x="65"`，但 `T1` 竖线仅位于 `x="160"`，左侧仅有 `95px` 却塞进了 13 个中文全角字（约 `169px` 宽），必然侵入 `x="172"` 的灰箱注释区。
- **精确修复处方**：
  1. **修改 `web/app.js`（L260–308）**：将 `viewBox` 扩为 `0 0 1020 356`，左移轨道标题至 `x="20"` 并采用双行 `<tspan>` 折排（限宽 `150px`），同时将 `T1` 线与灰箱右移至 `x="196"`（宽 `300`，右缘 `496`），`T3` 移至 `x="496"`，爆发点竖线移至 `x="746"`，文字注释从 `x="208"` / `x="510"` / `x="760"` 起排：
     ```html
     <!-- 轨道主标题改为左侧双行专属列，彻底远离 x=196 灰箱 -->
     <text x="20" y="118" fill="#8C552B" font-family="Noto Serif SC, serif" font-size="13" font-weight="600">
       <tspan x="20" dy="0">网络友人</tspan>
       <tspan x="20" dy="18" font-size="11" font-weight="400">（当时已是成年人）</tspan>
     </text>
     <text x="20" y="216" fill="#2C749E" font-family="Noto Serif SC, serif" font-size="13" font-weight="600">
       <tspan x="20" dy="0">地方少年</tspan>
       <tspan x="20" dy="18" font-size="11" font-weight="400">（星街视角）</tspan>
     </text>
     <!-- 两条主轨道线起点改为 x1="156" x2="990" -->
     ```
  2. **修改 `web/styles.css`（`@media (max-width: 720px)`）**：让宽幅信息图在窄屏下可横向滑动阅读而非压缩成 3px 灰线：
     ```css
     @media (max-width: 720px) {
       .diagram-frame .svg-canvas,
       .genealogy-svg-wrap {
         overflow-x: auto;
         -webkit-overflow-scrolling: touch;
         padding-bottom: 0.4rem;
       }
       .diagram-frame .svg-canvas svg { min-width: 760px; }
       .genealogy-svg-wrap svg { min-width: 600px; }
     }
     ```
     并在 `.diagram-frame figcaption` 开头于移动端补充一句低调提示（或 CSS `::before` 伪元素）提示“可左右滑动查看完整图谱”。

---

### [P0-3] 展厅 10《29 首作品谱系坐标图》右侧「だって僕は」裁切出界 + 「綺麗事」叠压外环
- **实证现象**：见 `desktop_10_genealogy.png` 与 SVG 检测：
  1. `だって僕は`（2026-12-09）标签放在圆点右侧 `x = c.x + 8`，实测右边缘达 `635px > 容器宽 630px`，最末一字「**は**」被裁切掉一半；
  2. `綺麗事` 基准节点有 `r="12"` 的虚线强调环，文字仍从 `c.x + 8` 起排，导致「**綺**」字左半边直接压在虚线环上；
  3. 移动端（`390px`）文字缩放后仅 **4.3–4.9px**。
- **精确修复处方（`web/app.js` L1280–1316）**：
  ```js
  const W = 720, H = 370, padL = 54, padR = 38, padT = 34, padB = 42;
  // ...
  // 智能判断标签位置：右侧靠近边界自动左置，綺麗事避开 r=12 外环
  const labelRightEdge = c.x > W - 115;
  const labelX = isKirei ? c.x + 16 : (labelRightEdge ? c.x - 10 : c.x + 8);
  const labelAnchor = labelRightEdge && !isKirei ? "end" : "start";
  const labelY = isKirei ? c.y + 4 : c.y + 3;
  // 若需要さらに稳妥，可把 綺麗事 置于正上方：x="${c.x.toFixed(1)}" y="${(c.y - 16).toFixed(1)}" text-anchor="middle"
  ```
  移动端随 `[P0-2]` 规则设 `min-width: 600px` 横向滚动，字号提升至 ~8.5px+。

---

### [P0-4] 展厅 06 暗室三联技术缺陷：MV `4:50` 裁切、人声图“粉红柱”消失、暗室顶栏边界闪烁
- **实证现象**：
  1. **MV 色谱带右端裁切**（见 `desktop_06_darkroom_mv.png` 右下角）：`4:50` 刻度坐标 `x = (290/296)*940 = 920.9` 且默认左对齐，右界达 `1043px > 1037px`，画面中实拍切成 **`4:5`**；
  2. **人声柱状图“粉红柱”条件失配**（见 `desktop_06_darkroom_vocal.png`）：图注称“粉红柱标示桥段卸防与清唱收束句”，但 `web/app.js`（L744）判断 `ln.emotion_group.includes("Break")`，而 `web/data.js` 真实字段值为 `exposed_statement`（桥段卸防）和 `coda_tag`（清唱收束），导致**全图 31 根柱子一根粉红柱都没有**；
  3. **227s 响度曲线顶部第 6、7 枚地标圆点重叠**（见 `desktop_06_darkroom_music.png` 右上方）：`207.1s` 与 `208.6s` 仅差 `1.5s`（约 `5.8px`），两个 `r=4.5` 圆圈互相套叠；
  4. **暗室顶栏同步边界漏洞**：`.site-header` 实测高度 `61px`，而 `web/app.js`（L91）写死 `rect.top <= 62 && rect.bottom > 62`，在 `scroll-margin-top: 58px` 边缘微漂（如 `h06Top = 62px`）或切换暗室子标签导致高度收缩未触发 `scroll` 事件时，顶栏会突然切回浅色（`desktop_06_darkroom_mv.png` 初次审计时已复现该边界闪烁）。
- **精确修复处方（`web/app.js`）**：
  ```js
  // 1) L845-851：MV 色谱带刻度对齐（首左、中居、末右）
  ${[0, 60, 120, 180, 240, 296]
    .map((sec) => {
      const x = sec === 0 ? 2 : sec === 296 ? W - 2 : (sec / 296) * W;
      const anchor = sec === 0 ? "start" : sec === 296 ? "end" : "middle";
      return `<text x="${x.toFixed(1)}" y="${H - 3}" text-anchor="${anchor}" fill="#A6B2B6" font-family="JetBrains Mono, monospace" font-size="10">${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}</text>`;
    })
    .join("")}

  // 2) L744：修正人声柱状图粉红柱条件（匹配 data.js 真实枚举）
  const isBreakOrCoda = ln.emotion_group === "exposed_statement" || ln.emotion_group === "coda_tag";
  const color = isAct ? "#DDB078" : isBreakOrCoda ? "#D97C9C" : "#65B5E0";

  // 3) L669：交错相邻 1.5s 的第 6、7 枚地标圆点纵坐标，消除套叠
  const pinCy = i === 6 ? padT + 22 : padT + 8;

  // 4) L90-95：基于动态顶栏高度判定暗室态，并暴露给 tab 切换调用
  const hdrH = header.getBoundingClientRect().height || 60;
  const inDark = rect.top <= hdrH + 16 && rect.bottom > hdrH;
  header.classList.toggle("is-dark", inDark);
  // 且在 h06-tabs 点击切换后调用 window.dispatchEvent(new Event("scroll"));
  ```

---

### [P0-5] `favicon.ico` 404 控制台报错
- **实证现象**：`web/index.html` `<head>` 未声明站点图标，浏览器请求 `/favicon.ico` 固定报 404。
- **精确修复处方（`web/index.html` `<head>` 内 `<meta name="description">` 之后插入零依赖 Data-URI SVG）**：
  ```html
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%23F3F1EC'/%3E%3Crect x='8' y='44' width='48' height='4' fill='%238B4B5F'/%3E%3Ctext x='32' y='36' text-anchor='middle' font-family='serif' font-size='26' fill='%231B252A'%3E%E7%B6%BA%3C/text%3E%3C/svg%3E">
  ```

---

## 三、P1 关键体验与审美缺陷（强烈建议本轮同步修复）

### [P1-1] WCAG AA 对比度补强：`--ink-muted` 与 `--accent-ginkgo` 未达 4.5:1
- **实测对比度矩阵**：
  | Token / 用途 | 当前色值 | 背景色 | 实测对比度 | WCAG AA (≥4.5:1) |
  |---|---|---|---|---|
  | `--ink-muted`（页眉副标、图注、时间轴副标） | `#6c7678` | `#e8ebe9`（雾灰展厅） | **3.89:1** | ❌ 不通过 |
  | `--ink-muted`（展厅 01/02/04/08/10/12） | `#6c7678` | `#f3f1ec`（破晓纸底） | **4.13:1** | ❌ 不通过 |
  | `--accent-ginkgo`（展厅 09 右栏标签） | `#a66a3c` | `#f7f2ea`（暖米右栏） | **3.97:1** | ❌ 不通过 |
  | `--accent-ginkgo`（`.fit-strained` / `.grade-B`） | `#a66a3c` | `#fcfbf8`（白纸卡片） | **4.27:1** | ❌ 不通过 |
- **精确修复处方（`web/styles.css` `:root` L15–20）**：
  ```css
  --ink-muted: #586265;       /* 在 #e8ebe9 上 5.18:1，在 #f3f1ec 上 5.50:1，全通过 AA */
  --accent-ginkgo: #8c552b;   /* 在 #f7f2ea 上 5.49:1，在 #fcfbf8 上 5.90:1，全通过 AA */
  ```
  同步更新 `web/app.js` 中硬编码的 `#A66A3C`（展厅 03 SVG L270/274/278 及展厅 10 `tierColor["Tier 3"]` L1234）为 `#8C552B`，以及 SVG 内 `#6C7678` 坐标轴字色为 `#586265`。

---

### [P1-2] 净化文学展厅：清除证据评级渗透、Emoji 重复显示与机器英文/蛇形词泄漏
1. **展厅 09 辩论卡片剥离 `[S]`/`[A]`/`[C]` 证据代码**（见 `desktop_09_debate.png` 底部）：
   - 文学思辨展厅不应出现 `[S]`、`[A/C]`、`[S+C]` 等档案评级徽章（用户明确要求所有证据等级统一下沉至展厅 12）。
   - **修复（`web/app.js` L1178–1186）**：增加清理工具函数 `const cleanRef = (s) => String(s || "").replace(/\s*\[[SABCD/+]+\]/g, "");`，将 `L.anchor_ref` 与 `R.anchor_ref` 清洗后再渲染。
2. **展厅 11 听众卡片消除系统 Emoji `👍` 与点赞数双重重复**（见 `desktop_11_listeners.png` 底部）：
   - 当前同时渲染了 `M-01 · YT-JP-求职受挫听众 #01 (👍14)` 与右侧 `YouTube · 👍 14`，既违背 `craft-floor` 对 Unicode emoji 的禁令，又把点赞数印了两遍。
   - **修复（`web/app.js` L1470–1474）**：
     ```js
     const cleanLabel = String(st.label || "").replace(/\s*\(👍\d+\)\s*$/g, "");
     // 卡片头部改为：
     <span>${esc(st.id)} · ${esc(cleanLabel)}</span>
     <span class="story-likes">${st.low_like ? "深水区 · " : ""}${esc(st.platform)} · ${fmtNum(st.likes)} 赞</span>
     ```
3. **清理展厅 02 / 06 / 10 / 12 的原始英文与蛇形枚举泄漏**：
   - **展厅 10 右侧检视面板**（见 `desktop_10_genealogy.png`）：当前显示 `2024-12-28 · Tier 1 (Tier 1 (Full Lyrics + Composition Sovereignty - UNIQUE))`（重复嵌套 + 全英文）。在 `web/app.js` L1356 改为中文梯队映射：
     ```js
     const tierZh = {
       "Tier 1": "第一梯队 · 本人词曲全包（生涯唯一）",
       "Tier 2": "第二梯队 · 星街本人作词",
       "Tier 3": "第三梯队 · 深度共创 / 委约",
       "Tier 4": "第四梯队 · 企划 / 商业单曲",
     };
     ```
   - **展厅 06 表格蛇形枚举**（`exposition_hook`、`instrumental_riff`、`independently_recorded_fresh_take`、`unidentified_commuter_silhouettes`）：在 `web/app.js` 中通过小型映射字典转为中文（如 `independently_recorded_fresh_take` → `独立重唱实证`，`exposition_hook` → `开篇钩句导歌`，`instrumental_riff` → `主题器乐 Riff`，`unidentified_commuter_silhouettes` → `无名通勤剪影`）。
   - **展厅 02 四层作者权归因**：当前 `data.js` 中 `layer` 与 `verified_contributions` 为全英文笔记，建议在 `data.js` 或构建脚本中汉化为精炼中文策展文句，使展厅 02 左栏中文年表与右栏归因语境统一。

---

### [P1-3] 移动端（390px）专项排版修复：孤立斜箭头、残余右边框、辩论选单冗长与按钮基准线漂移
1. **顶栏孤立箭头按钮**（见 `mobile_01_vestibule.png` 右上角）：`@media (max-width: 720px)` 隐藏了 `.prev-project-link span`，导致顶栏出现一个含义不明的空框 `↗`。
   - **修复（`web/styles.css` L1726）**：在 `<=720px` 直接隐藏顶栏 `.prev-project-link { display: none; }`（移动端抽屉菜单末尾已有完整中文入口“前往上一项目：《だって僕は》数字纪念馆 ↗”），释放顶栏呼吸空间。
2. **展厅 09 / 06 / 05 / 02 移动端单列/双列边框错位**（实拍见 `mobile_09_debate.png` 与 `mobile_06_darkroom.png`）：
   - `mobile_09_debate.png` 中 `DP-01/02/03/05/06/07` 右侧保留着桌面端 4 列留下的 `border-right`，唯独 `DP-04` 和 `DP-08` 右侧无框，形成明显的台阶破损；
   - `mobile_06_darkroom.png` 中 4 个 `.dark-kpi` 转为单列后仍留着 `border-right` 且缺少项间 `border-bottom`。
   - **修复（`web/styles.css` `@media (max-width: 720px)`）**：
     ```css
     @media (max-width: 720px) {
       .debate-selector {
         display: flex;
         overflow-x: auto;
         gap: 0.45rem;
         padding: 0.65rem 0;
         border-top: none;
         border-bottom: 1px solid var(--rule-strong);
         scroll-snap-type: x proximity;
       }
       .debate-tab {
         flex: 0 0 74%;
         border: 1px solid var(--rule-strong);
         scroll-snap-align: start;
       }
       .debate-tab:nth-child(4n) { border-right: 1px solid var(--rule-strong); }
       .dark-kpi {
         border-right: none;
         border-bottom: 1px solid var(--dark-rule);
       }
       .dark-kpi:last-child { border-bottom: none; }
       .ph-cell {
         border-right: none;
         border-bottom: 1px solid var(--rule-hairline);
       }
       .ph-cell:last-child { border-bottom: none; }
       .workflow-band { grid-template-columns: 1fr; }
       .wf-step { border-right: none; }
       .model-tab:nth-child(2n) { border-right: none; }
     }
     ```
     *注：将 `.debate-selector` 在手机端改为横向滑槽后，展厅 09 首屏高度立省约 600px，用户进入展厅即可立刻看到核心辩题与左右观点交锋。*
3. **修复桌面端 `<button>` 网格基准线高低起伏**（实拍见 `desktop_02_creation.png` 步骤 `01`–`07` 与 `desktop_09_debate.png` `DP-01`–`DP-08`）：
   - 浏览器原生 `<button>` 默认垂直居中子元素，导致 2 行文案与 4 行文案并排时编号（`01`..`07`、`DP-01`..`DP-08`）上下锯齿跳动。
   - **修复（`web/styles.css`）**：给 `.wf-step`、`.model-tab`、`.debate-tab`、`.async-btn` 统一添加：
     ```css
     display: flex;
     flex-direction: column;
     justify-content: flex-start;
     align-items: flex-start;
     ```

---

## 四、P2 艺术总监级精修建议（拔高美术馆级完成度）

1. **展厅 01 首屏建筑轨道线避让文字**（见 `desktop_01_vestibule.png` & `mobile_01_vestibule.png`）：
   - 当前背景 SVG 中 `y="532"` 与 `y="544"` 的大江户线地平线正好横切右侧“编曲 TAKU INOUE”一行字和左侧按钮上沿；在移动端底部又横切“曲名 綺麗事”表头。
   - **建议**：在 `web/index.html` 中将该双轨道线下沉至 `y="650"` / `y="662"`（并调整对角裂隙终点至 `y2="650"`），同时在 `@media (max-width: 720px)` 将 `.vestibule-svg` 设为 `opacity: 0.45;`，使背景建筑线永远充当衬底而非文字干扰线。
2. **终章阅读馆主标题消除两字寡行（Orphan）与桌面端中文书装微调**（见 `desktop_finale.png` & `mobile_finale.png`）：
   - 桌面端“当我终于可以去游乐园的 / 时候”把末尾“时候”二字孤立成第二行。建议在 `web/styles.css` 将 `.finale-header h2` 调整为 `font-size: clamp(1.6rem, 3.1vw, 2.35rem); letter-spacing: 0.06em;` 并在 `web/app.js` 渲染标题时将“的时候”以 `<span style="white-space:nowrap;">的时候</span>` 包裹（移动端自然断为“当我终于可以 / 去游乐园的时候”，桌面端优雅单行收束）。
   - 为 `.finale-body p` 补充 `text-justify: inter-ideograph;`，并在每个小节之间（`.finale-body section + section::before`）增加一枚极淡的居中小圆点或短细线分隔，提升 9,800 字长文阅读的章节节律感。
3. **展厅 08 语录卡片顶部日期防折断**（见 `desktop_08_values.png`）：
   - 左侧 `Q01 · 2018-03-22` 被右侧长媒体名挤成三行（`Q01 · / 2018-03- / 22`）。在 `web/styles.css` `.quote-meta` 补充：
     ```css
     .quote-meta { align-items: baseline; }
     .quote-meta span:first-child { white-space: nowrap; flex-shrink: 0; }
     .quote-meta span:last-child { text-align: right; color: var(--ink-muted); }
     ```
4. **展厅 04 / 05 / 10 右侧/左侧对照面板增加 Sticky 吸顶跟随**：
   - 在 `> 1080px` 桌面端，为 `.lexicon-inspector`（展厅 04）、`.model-brief`（展厅 05）与 `.genealogy-inspector`（展厅 10）添加 `position: sticky; top: calc(var(--header-h) + 1.5rem);`，大幅改善长列表对照阅读体验。
5. **展厅 11 弹幕脉冲图补充 Y 轴刻标并防止标题日期折断**（见 `desktop_11_listeners.png`）：
   - 当前标题 `(2025-05- / 19)` 折行断开了日期，应用 `<span style="white-space:nowrap">（2025-05-19）</span>` 锁住；并在左侧 `padL=28` 空槽内补印 `241` 与 `0` 两枚 `9px` 等宽刻度。
6. **展厅 07 反证总结盒去除单边竖条 & 展厅 12 六分卷单行对齐 & 无障碍降级**：
   - `web/app.js`（L1030）内联 `border-left:2.5px solid var(--accent-oedo)` 改为全站统一 `border:1px solid var(--rule-strong); border-top:2px solid var(--accent-oedo);`（严格贴合 `craft-floor` 反单边色条约定）。
   - `web/styles.css` `.archive-tab` 略收内边距为 `0.45rem 0.78rem`，消除 `desktop_12_archive.png` 中 6 个分卷按钮折成 `5 + 1` 孤儿行的现象。
   - 在 `web/styles.css` 末尾增加 `@media (prefers-reduced-motion: reduce)`，关闭平滑滚动与过渡动画。

---

## 五、逐展厅视觉走查核验表（基于 21 张实拍截图）

| 展厅 / 视图 | 实拍截图核验 | 视觉与排版评估 | 关键待修编号 |
|---|---|---|---|
| **01 序厅（漂亮话）** | `desktop_01_vestibule.png`, `mobile_01_vestibule.png` | 破晓纸面与留白极佳；背景地平线略穿右侧“编曲”与手机端铭牌，手机顶栏现孤立 `↗` 框 | P0-5, P1-3, P2-1 |
| **02 诞生** | `desktop_02_creation.png` | 7 步流程条建筑感强，但 `<button>` 垂直居中导致编号 `01`–`07` 上下跳动；右栏四层归因全英文 | P1-2, P1-3 |
| **03 游乐园** | `desktop_03_asynchrony.png`, `mobile_03_asynchrony.png` | 信息架构清晰，但 SVG 桌面端 **3 处严重文字叠压（66px）**、手机端文字缩至 **3.1px** | **P0-2** |
| **04 文字显微镜** | `desktop_04_lexicon.png` | 日语词墙与四格音拍带克制高级；可给右侧检视面板加 sticky 跟随 | P1-1, P2-4 |
| **05 那张嘴** | `desktop_05_addressee.png` | 7 模型切页与句槽表极清晰；`.fit-strained` 对比度 4.27:1 略欠，建议左侧加 sticky | P1-1, P1-3, P2-4 |
| **06 暗室（音乐/人声/MV）** | `desktop_06_darkroom_*.png`, `mobile_06_darkroom.png` | 暗室情绪切换惊艳；存在 `4:50` 裁切、粉红柱条件失配、地标 6/7 重叠、顶栏 62px 边界漏洞、手机 KPI 边框残余 | **P0-4**, P1-2, P1-3 |
| **07 十分之三** | `desktop_07_thirty_pct.png` | 30% vs 39% 刻度尺直击人心，手稿纸温润；底部反证总结盒有单边左竖条可改为顶线 | P2-6 |
| **08 放弃** | `desktop_08_values.png` | 双栏语录克制易读；但 `Q01 · 2018-03-22` 被右栏长出处名挤成三行 | P1-1, P2-3 |
| **09 对读** | `desktop_09_debate.png`, `mobile_09_debate.png` | 左右冷灰/暖米辩论桌极具说服力；但底部渗入 `[S]`/`[C]`，右栏银杏色 3.97:1 欠 AA，手机 8 格占屏且缺右框错位 | P1-1, P1-2, P1-3 |
| **10 谱系** | `desktop_10_genealogy.png` | 29 首散点与 TAKU 虚线脉络清晰；但 `だって僕は` 右端裁切、`綺麗事` 压圈、右栏现双重 `Tier 1` 英文 | **P0-3**, P1-2, P2-4 |
| **11 听众** | `desktop_11_listeners.png` | 深水区数据直观有力；但卡片现 `👍` Emoji 且点赞数双倍重复、弹幕图缺 Y 轴刻度且标题折断 `(2025-05- / 19)` | P1-2, P2-5 |
| **终章长文阅读馆** | `desktop_finale.png`, `mobile_finale.png` | 39 字/行纸书阅读体验极佳；主标题在桌面端折出“时候”两字寡行 | P2-2 |
| **12 研究档案馆** | `desktop_12_archive.png`, `desktop_12_credits.png` | 证据、勘误与真实算力总账极其透明扎实；**默认分卷 `BF-26` 长串致移动端 +53px 溢出**；6 标签桌面折成 `5+1` | **P0-1**, P1-2, P2-6 |

---

## 六、修复后回归验证清单（供主控复测用）

主控合入上述修复后，建议一次性执行以下 6 项硬指标复测，全部归零即可正式发版：
1. `390×844` 全 6 个展厅 12 分卷与全 4 个展厅 06 分卷：`documentElement.scrollWidth <= 390`（溢出 `0px`）。
2. Playwright SVG 包围盒脚本：`hall-03`、`hall-06`（3 视图）、`hall-10`、`hall-11` 全部 `clips = 0` 且 `overlaps = 0`。
3. 展厅 06 人声视图：确认 `L22` 等 `exposed_statement` 与 `L31` `coda_tag` 正确渲染为粉红/高亮类目；切换 4 个 tab 与滚动至 `hall-06` 顶边 `±15px` 时，`.site-header.is-dark` 始终为 `true`。
4. 控制台网络面板：`404` 报错数为 `0`（内联 SVG favicon 生效）。
5. WCAG AA 复核：`--ink-muted` 与 `--accent-ginkgo` 在全站所有纸底上均 `>= 4.5:1`。
6. 文本纯净度抽检：展厅 09 无 `[S]`/`[A]`/`[C]`，展厅 11 无 `👍` 与点赞数重复，展厅 06/10 无未翻译的 `independently_recorded_fresh_take` / `Tier 1 (Tier 1 (...))`。
