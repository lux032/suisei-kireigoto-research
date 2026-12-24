# 《綺麗事》一手原始资料与本地研究素材索引

> 工作根目录：`./`（`suisei-kireigoto-research/`）
> 采集日期：2026-12-24（UTC）
> 注意：`local_media/` 下全部音视频与受保护歌词核对本严格保留在本地（已写入 `.gitignore`），严禁纳入公开仓库或在公开报告/网页中完整转载受保护歌词。

## 已归档一手文献（`sources/parsed/`）
1. **Billboard JAPAN 专访** (`https://www.billboard-japan.com/special/detail/4717/`, Interview: Takuto Ueda)
   - 本地解析全文：`sources/parsed/billboard_4717.txt`
2. **SUISEI ARCHIVES 池袋 PARCO 专访** (`https://ikebukuro.parco.jp/feature/detail/?id=51078`, 2025.06.19, Text: Jin Sugiyama; 原始站点维护中，经 Wayback Machine `20260514165021` 快照完整核验)
   - 本地解析全文：`sources/parsed/parco_51078.txt`
3. **福冈巡演首披露报道（PASH! PLUS）** (`https://www.pashplus.jp/report/382898/`, 2024.12.30, ライター: たまごまご, 2024.12.28 福岡サンパレス公演)
   - 本地解析全文：`sources/parsed/pashplus_382898.txt`
4. **日本武道馆官方演出报告（PR TIMES / COVER）** (`https://prtimes.jp/main/html/rd/p/000001137.000030268.html`, 2025.02.05, 取材・文／杉山仁, 2025.02.01 日本武道館)
   - 本地解析全文：`sources/parsed/prtimes_budokan.txt`
5. **YouTube 官方发行音源元数据** (`https://www.youtube.com/watch?v=1dNw1KeKJxU`, 2025-01-22, 226s, 7,727,273 views as of 2026-12-24)
   - 本地元数据：`sources/parsed/topic_1dNw1KeKJxU_meta.json` + `sources/parsed/ffprobe_topic.json`
6. **YouTube 官方 CloverWorks 动画 MV 元数据与完整主创表** (`https://www.youtube.com/watch?v=VPhLXeU25KA`, 2025-05-19, 296s, 10,102,272 views as of 2026-12-24)
   - 本地元数据：`sources/parsed/mv_VPhLXeU25KA_meta.json` + `sources/parsed/ffprobe_mv.json`

## 本地授权研究媒体（`local_media/`，仅限本地分析）
- `local_media/utanet_366918_verified.txt`：Uta-Net 366918（Wayback `20251216020634`）逐字核验日语歌词（31 行 / 11 段，内部精读核对用，对外禁止全文转载）
- `local_media/topic_studio_48k_24bit.wav`：官方发行音源 48kHz 24-bit WAV（226s，无损转解码自 Opus 251）
- `local_media/mv_VPhLXeU25KA.mp4`：官方 CloverWorks MV（1920×1080 24fps H.264 + Opus，296s）
- `local_media/mv_audio_48k_24bit.wav`：官方 MV 音轨 48kHz 24-bit WAV（296s，含 70s 额外电影化音效/叙事桥段）
- `local_media/frames_1fps/sec_001.jpg` .. `sec_296.jpg`：官方 MV 逐秒抽帧（960×540 预览；可用 ffmpeg 从 `mv_VPhLXeU25KA.mp4` 截取 1080p 原生帧）
- `local_media/mv_VPhLXeU25KA.live_chat.json`：2025-05-19 MV 首播实时聊天记录（11 MB）
- `local_media/comments/`：Topic 与 MV 评论样本（下载完成后供 Group M 使用）
