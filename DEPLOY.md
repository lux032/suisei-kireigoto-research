# 部署与本地预览说明（DEPLOY.md）

本项目的十二展厅交互式数字展览网站位于 `web/` 目录，为**纯静态前端工程（HTML + CSS + 原生 JavaScript，零外部脚本依赖、零构建打包步骤）**，支持以下三种运行与发布方式：

---

## 一、本地直接打开（`file://` 离线兼容）

所有结构化数据与终章长文均已打包进 `web/data.js`（挂载于 `window.__EXHIBITION_DATA__`），无需触发受 CORS 限制的 `fetch()` 请求：

- 直接双击或在浏览器地址栏打开 `web/index.html` 即可完整渲染全部 12 座展厅、互动切换与终章阅读馆。
- 在离线环境下，Google Fonts 会自动优雅回退至系统日文/中文衬线与无衬线字体，不影响任何排版或交互功能。

---

## 二、本地 HTTP 静态服务器预览（推荐）

在项目根目录执行任一命令即可启动本地静态服务：

```bash
# Python 3（内置，零依赖）
cd web && python3 -m http.server 8765 --bind 127.0.0.1
# 浏览器访问 http://127.0.0.1:8765/
```

或使用 Node.js：

```bash
npx serve web -l 8765
```

---

## 三、数据重新构建流程

如更新了任意研究组 JSON、`reports/FINALE_当我终于可以去游乐园的时候.md` 或本地算力台账，可在项目根目录运行：

```bash
.venv/bin/python scripts/build_web_data.py
```

脚本会自动执行：
1. 聚合 15 支研究组 JSON 与二轮终审权威定案（`data/group_Z_final_verdicts.json`）；
2. 合并 X1/X2 双引擎推文档案并对所有普通用户账号执行匿名脱敏（Gate B）；
3. 校验无完整受保护歌词全文转印（Gate A）与零本地主机绝对路径泄露；
4. 重新生成 `web/data.js` 与 `data/telemetry_verified.json`。

---

## 四、GitHub Pages 公开静态站部署（已上线）

- **公开仓库**：`https://github.com/lux032/suisei-kireigoto-research`
- **在线展览**：`https://lux032.github.io/suisei-kireigoto-research/`
- **发布方式**：主分支 `main` 保留完整研究归档与 `web/` 源码；通过 `git subtree split --prefix web -b gh-pages` 将纯静态 `web/`（含 `.nojekyll` 与 `assets/mv/` 155 张 WebP 标本）同步至独立 `gh-pages` 分支根目录并启用 GitHub Pages。

### 发布前必检安全与版权红线
1. 确认 `.gitignore` 生效，`local_media/`（授权本地音视频、逐帧截图、原始完整歌词缓存与原始评论大文件）与 `.venv/` **绝对不进入 Git 追踪**；
2. 确认无任何 cookie、API Key、主机绝对路径或未脱敏普通用户账号进入公开文件；
3. 确认仅引用研究必要短句与行号定位，不公开分发任何受版权保护的完整歌词、音频或视频文件。
