#!/usr/bin/env python3
"""
Complete Chinese localization & public-hygiene pass for suisei-kireigoto-research web/data.js.

Translates all remaining English analytical prose, enum tokens, metadata labels,
and audit summaries displayed on the public exhibition website into fluent,
scholarly Chinese, while preserving:
  - Authentic Japanese verbatim quotes, song titles, credits, and proper nouns
  - Established artist/studio/media names (TAKU INOUE, CloverWorks, PARCO, Billboard JAPAN, etc.)
  - Authentic foreign-language listener comments in Hall 11 (which already carry Chinese summaries)
  - Exact acoustic/optical symbols (BPM, LUFS, Hz, dB, F# Major, WC, Y, S)
"""
import re


def _clean_local_refs(text):
    if not isinstance(text, str):
        return text
    s = text
    s = s.replace("local_media/mv_VPhLXeU25KA.mp4", "官方 1080p 原片（VPhLXeU25KA）")
    s = re.sub(r"local_media/[A-Za-z0-9_./\-]+", "本地授权 1080p 原片抽帧标本", s)
    s = re.sub(r"_ref/suisei-datte-boku-wa-research/?", "上一项目《だって僕は》研究档案", s)
    s = re.sub(r"sources/parsed/billboard_4717\.txt", "Billboard JAPAN #4717 访谈档案", s)
    s = re.sub(r"sources/parsed/parco_51078\.txt", "池袋 PARCO #51078 访谈档案", s)
    s = re.sub(r"sources/parsed/pashplus_382898\.txt", "PASH! PLUS 福冈场报告档案", s)
    return s


AUTHORSHIP_LAYERS_ZH = [
    {
        "layer": "第一层：核心词曲创作、人声演唱与 MV 书面背景说明",
        "owners": ["星街すいせい（词曲 / 演唱 / 書き文字）"],
        "verified_contributions": [
            "全曲 31 行日语歌词（L01–L31）与「綺麗事」双刃悖论的独立词作架构",
            "词曲同生原点 L10 副歌清唱哼鸣原型，以及后续与编曲者往返抛接完成的全部旋律推进",
            "五遍副歌 9/9 零复制粘贴独立重唱、L15/L29 60–80ms 起音上挑、L25b 0.45s 延迟颤音、L30 +37.5% 颤音展宽，以及 208.56–208.73s 170–180ms 无声断句",
            "专辑发行后亲笔撰写并交付 CloverWorks 监督加藤誠的创作背景说明文",
            "官方 MV 主标题手写题字「綺麗事」（职员表 S 级署名：書き文字 星街すいせい）",
        ],
        "attribution_boundary": "L10 之后的旋律走向与 S09 二段过渡高潮在 TAKU INOUE 的和声底轨上往返成形，属于不可分割的共创区间；MV 内素描本「武道館!!」与「10年後のワタシへ」信封字迹缺乏星街亲笔执笔的 S 级直接署名，不可与主标题题字混同。",
    },
    {
        "layer": "第二层：编曲、和声结构与青叶台实录乐队班底",
        "owners": [
            "TAKU INOUE（编曲 / 吉他 / 贝斯）",
            "後藤貴徳（吉他独奏）",
            "永山ひろなお（钢琴）",
            "西浦謙助（鼓组）",
        ],
        "verified_contributions": [
            "120.00 BPM 都市放克摇滚律动、Bmaj7→A♯7→D♯m7 王道和声骨架、159–160s 隐藏 2/4 半小节（+1.000s）以及未解决 D 大调（♭VI / Dadd9）悬停尾奏（TAKU INOUE）",
            "139–160s 半音阶攀升电吉他独奏，最高冲至 D♯6→E6 推弦（後藤貴徳）",
            "前奏、主歌 2 与桥段中克制留白的钢琴情绪铺底（永山ひろなお）",
            "主歌四拍底鼓收束、副歌切分放克摇滚推进与桥段叠进鼓组（西浦謙助）",
        ],
        "attribution_boundary": "隐藏 2/4 半小节、放克切分律动与未归主 D 大调（♭VI）开放终止均属于编曲层结构设计，严禁倒推归功为星街本人的独立作曲意图。",
    },
    {
        "layer": "第三层：混音、母带处理与 MV 电影化音效设计",
        "owners": [
            "吉井雅之（混音 · 青叶台录音室）",
            "柴晃宏（母带 · TEMAS）",
            "八十正太 / INSPION エッジ（MV 音效）",
        ],
        "verified_contributions": [
            "17 倍立体声宽度动态（SW 0.010 ↔ 0.174）、L18 低频剥离、7.34s 桥段极静真空、L30→L31 620ms/850ms 全乐器抽离与近场贴耳人声前置压缩（吉井雅之）",
            "-6.8 LUFS 商业母带响度密度定型（柴晃宏——已核实本字为「宏」非「弘」）",
            "前后总计 69.47s 大江户线通勤拟音包裹、MV 版 -14.0 LUFS 电平重整，以及片尾 24.06s -120 dB 纯数字零静音职员表留白（八十正太 等）",
        ],
        "attribution_boundary": "无干声认识论地平线：在未持有未混音分轨的前提下，L22→L23 的 SFR +4.89 dB 跃升、L30 837Hz 二次谐波优势的 ±2–3 dB 波动以及 207.74s 中置微弱脉冲的成因，均无法在演唱动作与混音处理之间做绝对剥离。",
    },
    {
        "layer": "第四层：跨媒介影像重述、实体展陈与媒体评述（T2–T4，2025 年 5 月–2026 年 12 月）",
        "owners": [
            "加藤誠（监督 / 分镜）",
            "安野将人（人设 / 总作监）",
            "高瀬丸（舞台服）",
            "林書揚（美术监督）",
            "中島和子（色彩设计）",
            "PARCO（SUISEI ARCHIVES）",
            "媒体与乐评人",
        ],
        "verified_contributions": [
            "T-38 光が岳大江户线写实空间、P1–P5 五层人格叙事、35 幅手绘 CRT 记忆墙、82 日元十年信封、02:37 生物蜕变三连切与 03:21 冷暖泪眼叠化（加藤誠 / 林書揚 / CloverWorks 团队）",
            "五芒金星瞳孔七态视觉弧光与人物表情作画体系（安野将人）",
            "墨绿格纹短外套配绯红披风 MV 舞台服，并于 2026 年 SuperNova: REBOOT 演唱会实现 3D 舞台实装（高瀬丸）",
            "五阶段冷暖色本（中島和子）与池袋/名古屋 PARCO 六区空间同构策展（PARCO）",
            "发行后公共阐释框架：KAI-YOU「愤怒」论、PASH+「登顶后的说服力」论与《だって僕は》跨曲互文解读",
        ],
        "attribution_boundary": "以上影像、展陈与评述全部诞生于专辑发行后 4 至 22 个月（T2–T4 历时层），必须严格隔离于 2024 年词曲创作本体之外，严禁倒果为因地追认为当初的写歌意图。",
    },
]


MV_SCENES_ZH = {
    "S01": {
        "song_section": "片头环境拟音（尚未入曲；00:03 地铁进站轰鸣峰值 -11.7 dB）",
        "location": "虚构地铁终点站「T-38 光が岳（東京環状線）」——致敬都营大江户线 E-38 光が丘",
        "visual_description": "固定站台墙面显现暗洋红双腰线站名牌「T-38 光が[岳]」与冷白日光灯反光；大江户线风格列车自右向左驶入，LED 牌显示「光が岳行 for Hikarigatake」，车窗贴有「防犯カメラ作動中」标贴。00:05–00:09 浮现星街亲笔竖排黑色题字「綺麗事」与衬线体「SUISEI HOSHIMACHI」。",
        "personas_present": ["模糊通勤乘客剪影"],
        "star_pupil_state": "未入镜",
        "lyric_correspondence": "片头环境拟音（尚未入词）",
    },
    "S02": {
        "song_section": "片头环境拟音（车门开启、脚步声、站务员唤醒、踏上站台；00:34.94 歌曲正式起唱）",
        "location": "地下终点站台（8 両 3 番ドア）与地铁车厢内部",
        "visual_description": "屏蔽门滑开，通勤人流剪影陆续下车，唯独一名蓝发乘客蜷缩睡在绛红长椅上。00:22–00:23 短暂黑屏后，身着浅蓝制服的女性站务员将其轻声唤醒（00:24–00:29）；第一人称主观镜头跨过车门缝隙，踏上倒置标有「降車専用 ご乗車になれません」的黄色盲道砖（00:30–00:34）。",
        "personas_present": ["现代私服星街（P1 · 熟睡态）", "女性站务员"],
        "star_pupil_state": "闭眼熟睡",
        "lyric_correspondence": "片头环境拟音（尚未入词）",
    },
    "S03": {
        "song_section": "开篇清唱导歌 → 乐队破入（对应录音室 00:00–00:11，精确偏移 +34.94s）",
        "location": "T-38 光が岳站台车门前与自动售货机通道",
        "visual_description": "现代私服星街（P1：米白灯笼袖衬衫、暗炭梅紫长裙、侧丸子头、手持手机）疲惫地立于车门前，00:36 特写显露其彻底失去星光的黯淡双瞳。00:40 过去的短发学生星街（P2：墨绿西装外套、背负黑色吉他包）自她身后走过；P1 猛然回身辨认，目送她沿空荡站台远去。",
        "personas_present": ["现代私服星街（P1）", "过去学生星街（P2）"],
        "star_pupil_state": "现代 P1 失星黯淡",
        "lyric_correspondence": "开篇独唱导歌（讨厌吐出漂亮话的那张嘴）衔接全乐队主 Riff",
    },
    "S04": {
        "song_section": "前奏主乐器 Riff 延续（对应录音室 00:11–00:17）",
        "location": "通天堆叠的复古 CRT 记忆电视墙",
        "visual_description": "站台花岗岩方砖 3D 翻起，镜头沿通天 CRT 显像管网格墙纵向上移，28 格屏幕中呈现 CloverWorks 美术团队手绘的自传式成长与创作切片：口风琴、蜡笔小熊画、缝纫机、黄星手作、吉他与小提琴、钢琴课、数位屏绘制 Live2D 立绘、视频剪辑轨道、游戏手柄、人台试装红衣与粉色小学书包。00:50–00:51 屏幕骤切灰白雪花噪点，玻璃反光中映出蜷缩的卫衣星街（P3）。",
        "personas_present": ["童年与创作记忆切片（P5）", "卫衣星街倒影（P3）"],
        "star_pupil_state": "隐没于阴影反光",
        "lyric_correspondence": "器乐推进，引出个人记忆档案母题",
    },
    "S05": {
        "song_section": "主歌 1A（对应录音室 00:17–00:32；低噪克制区间 -10.3 至 -11.0 dB）",
        "location": "地铁出口阶梯 → 地面出入口 → 人行横道与红灯路口",
        "visual_description": "P1 沿地下阶梯步入刺目白昼（00:52–00:53），走出地铁站口，前景掠过学生星街（P2）的虚焦身影（00:57），随后在红灯斑马线前停步，隔街望见背着吉他包的 P2（01:02–01:06）。该场剪辑节奏骤然加快（每分钟 40.0 切）。",
        "personas_present": ["现代私服星街（P1）", "过去学生星街（P2）"],
        "star_pupil_state": "现代 P1 失星黯淡",
        "lyric_correspondence": "反复运转的日常，在拥挤滤镜背后勉强微笑",
    },
    "S06": {
        "song_section": "主歌 1B（对应录音室 00:32–00:47；乐队动态抬升 -7.4 dB）",
        "location": "昏暗出租屋卧室（宅录书桌、单人床与半透明蓝窗帘）",
        "visual_description": "驶过的车窗划过画面，转入全片最冰冷的青蓝卧室（冷暖指数全片最低 WC=-0.140）。赤脚卫衣星街（P3）蜷坐床沿，屏幕亮着刺白落选通知书（「…いた履歴書等を返却いた[します] / …をお祈り申し上げます。」，01:11）。俯拍全景交代个人势宅录陈设：电脑、MIDI 键盘、带防喷罩电容麦、监听音箱、木吉他，以及 01:18.80–01:19.04 翻开的黄黑 Maruman 素描本——并非空白，而是清晰画有舞台演出草图、贴 82 日元邮票的「10年後のワタシへ」信封与完全无遮挡粗黑大字「武道館!!」（S 级 1080p 铁证）。01:19.34 微距核实：流泪的 P3 瞳中仍闪耀锐利五芒金星，随后她扑倒在床（01:19–01:21）。",
        "personas_present": ["宅录卫衣星街（P3）"],
        "star_pupil_state": "卫衣 P3 含泪却仍耀五芒金星（01:19.34 实证）",
        "lyric_correspondence": "曾厌恶的圆滑如今竟成了生存方式；被洁癖般的执念困住",
    },
    "S07": {
        "song_section": "预副歌 1（对应录音室 00:47–01:03；回落 -11.3 dB → 推升 -6.7 dB → 01:35 呼吸断拍）",
        "location": "光が丘公园三角钟塔、下穿通道阶梯、盲道与纯黑闪切空间",
        "visual_description": "光が丘公园儿童广场三角钟塔定格（01:22）；P1 穿行于下穿通道，追随前方踏上晴光台阶的学生星街（P2，01:23–01:34）。在预副歌精准的呼吸停顿瞬间（01:35.5），纯黑画面中亚秒闪现一支竖立的钴蓝色演唱会荧光棒（深蓝握柄带星徽与金色皇冠环），紧接黑靴踏上黄色盲道（01:36）。",
        "personas_present": ["现代私服星街（P1）", "过去学生星街（P2）"],
        "star_pupil_state": "现代 P1 失星黯淡",
        "lyric_correspondence": "咬唇逞强，假装听不懂现实的弦外之音",
    },
    "S08": {
        "song_section": "副歌 1（对应录音室 01:03–01:25；高能宽声场 -6.4 至 -7.3 dB）",
        "location": "金色秋日银杏并木道（夏の雲公園银杏道原型）",
        "visual_description": "水洼倒映金黄秋树开场（01:38–01:39），画面骤然涌入全片最温暖、饱和度最高的金琥珀色盘（场均 WC=+0.111，115s 峰值 S=0.66、WC=+0.30）。P1 与 P2 沿阳光银杏道渐次交汇。01:55–01:59 镜头完成 180 度倒转回旋，显露出眼含五芒金星、身着带「H」校徽墨绿西装与蓝格领结的微笑学生星街（P2），正手持 2010 年代粉色翻盖手机贴在耳边。",
        "personas_present": ["现代私服星街（P1）", "过去学生星街（P2）"],
        "star_pupil_state": "过去 P2 星瞳璀璨 ／ 现代 P1 仍失星",
        "lyric_correspondence": "因为讨厌吐出漂亮话的那张嘴所以歌唱；你放弃的神情让我的世界蒙尘",
    },
    "S09": {
        "song_section": "副歌 1 后半高潮（对应录音室 01:25–01:39；02:08.9 响度峰 -6.1 dB）",
        "location": "银杏道 → 骤切烟雨林间玻璃电话亭（光が丘公园电话亭原型）",
        "visual_description": "现代 P1 的智能手机响起，屏幕来电显示为「ワタシ（我自己）」（02:01）。色温骤跌入冷雾细雨中的林间玻璃电话亭（02:02–02:10，WC=-0.10 至 -0.16）。P1 将手掌抵在雨痕斑驳的玻璃上，与亭内含笑的星瞳 P2 隔窗相对（02:06）。02:07–02:09 极近景特写青色反光扫过 P2 微笑的嘴唇，直接具象化「吐出漂亮话的那张嘴」。旋飞的金色银杏叶将画面切回震惊失星的 P1 接听电话（02:10–02:11），短靴停驻落叶之上，硬切黑屏（02:13）。",
        "personas_present": ["现代私服星街（P1）", "过去学生星街（P2）"],
        "star_pupil_state": "过去 P2 星瞳璀璨 ／ 现代 P1 震惊失星",
        "lyric_correspondence": "连这样的声音也无法传达到；再度跌入不完全的清晨",
    },
    "S10": {
        "song_section": "主歌 2（对应录音室 01:39–01:55；02:23–02:27 低频抽空低谷 -13.3 至 -15.5 dB）",
        "location": "秋阳木长椅、伐木树桩、金黄树冠与高层住宅前的过街天桥",
        "visual_description": "斑驳秋日树影下的空木长椅（02:14–02:15）、散落橡子的伐木树桩（02:16–02:17），随后学生星街（P2）在炽烈金叶下舒展双臂起舞回旋（02:19–02:21），衔接到她背映高层团地与淡蓝晴空走过混凝土过街天桥（02:22–02:29）。",
        "personas_present": ["现代私服星街（P1）", "过去学生星街（P2）"],
        "star_pupil_state": "过去 P2 闭眼安然微笑",
        "lyric_correspondence": "在无法说真话的日常里，嘲讽的声音嗤笑“还谈什么理想”；找不到回击之词，刺痛渐深",
    },
    "S11": {
        "song_section": "预副歌 2（对应录音室 01:55–02:03；推升 -6.7 dB；全片最高切镜速率）",
        "location": "公园地面、碎屏手机倒影、冷室闪回与公园栏杆/秋樱花丛",
        "visual_description": "全片剪辑密度最高段落（8 秒内 9 次硬切 = 每分钟 67.5 切）。P1 拾起蛛网碎裂的智能手机，裂痕玻璃映出她带水平数字故障色块的失星面容（02:30–02:31）。闪回青暗阴影中蜷缩的 P3（02:35）、手机边缘后的冷眼（02:36），并在 02:37 触发 24fps 亚秒级生物蜕变三连切（每镜严格驻留 6 帧 ≈ 0.25s）：① 锈色栏杆上的蓑虫茧（ミノムシ）→ ② 银杏枝头的空蝉蜕（蝉の抜け殻）→ ③ 停驻橙色秋樱上、左翅带真实豁口的残翅凤蝶——严格勾勒「蛰伏闭锁 → 蜕去旧壳 → 残缺羽化」的生命链条。",
        "personas_present": ["现代私服星街（P1）", "宅录卫衣星街（P3）"],
        "star_pupil_state": "失星且在碎屏中割裂",
        "lyric_correspondence": "藏身虚张声势之后，反复用放弃叠涂覆盖，直至再也看不清真实",
    },
    "S12": {
        "song_section": "器乐推进 / 吉他独奏前行走长段（对应录音室 02:03–02:20；持续高能 -6.5 至 -7.2 dB）",
        "location": "光が丘双子高层团地、公园花架、商业街廊、双子桥 → 林地 → 草原地平线",
        "visual_description": "舒展流畅的长跟拍段落（切镜骤降至每分钟 7.1 切）。仰角透过铁丝网框出郊区双子高层住宅楼（02:38–02:41）；P1 穿行花架、商业廊与天桥（02:42–02:45）。俯拍迈步的双脚在无剪辑动势中平滑跨越三重地表：银杏落叶石板路（02:46）→ 树影林地（02:47–02:48）→ 齐膝草甸（02:49–02:51），镜头抬升定格她面朝金琥珀紫霞地平线的背影（02:52–02:54）。",
        "personas_present": ["现代私服星街（P1）"],
        "star_pupil_state": "远景背影与剪影",
        "lyric_correspondence": "连接主歌 2 与电吉他独奏的奔赴动势",
    },
    "S13": {
        "song_section": "後藤貴徳电吉他独奏（对应录音室 02:20–02:36；激烈张力 -7.5 至 -8.3 dB）",
        "location": "冷蓝卧室 → 超现实粉红玫瑰广场 → 蓝焰虚空",
        "visual_description": "卫衣星街（P3）举起贴有 82 日元邮票（2014–2019 年日本国内邮资，距 MV 约十年）的灰色信封，封皮写有「10年後のワタシへ（致十年后的我）」（02:55–02:56）。当她拆封抽出折叠画纸（02:59–03:01），画面骤然卷起粉红玫瑰风暴，俯拍圆形石砖广场中央一只敞开并涌满粉红玫瑰的黑色吉他包（03:04）。03:05–03:07 繁密玫瑰墙自中心燃起炽烈电光青蓝火焰（色温由 +0.11 骤跳至 -0.19）。P2 立于玫瑰拱门前（03:08），一只手指指向苍穹（03:09–03:10）。",
        "personas_present": ["宅录卫衣星街（P3）", "过去学生星街（P2 · 远景）"],
        "star_pupil_state": "点燃前隐没于暗影",
        "lyric_correspondence": "器乐情感宣泄——启封十年前的时间胶囊",
    },
    "S14": {
        "song_section": "极静桥段人声（03:18.9 低谷 -24.7 dB）→ 终副歌情绪引爆（03:22.9 跃至 -7.9 dB）",
        "location": "瞳孔极近微距 → 昏暗卧室圆桌 → 金琥珀破晓天空",
        "visual_description": "眼部极近微距中，五芒金星在盈满泪水的瞳孔深处骤然复燃（03:11–03:14）。P3 展平十年信封中的画作——蓝紫星河下伸手指向金白超新星的黑色剪影，背后圆桌与黑马克笔旁再次露出一角「[…]館!!」字迹（与 01:18.80 无遮挡「武道館!!」形成闭环，03:15–03:16）。03:21.45–03:22.49（精确 26 含端帧 / 1.043s）完成全片核心同位光学叠化：冷青暗室中垂泪的 P3 侧脸在终副歌重拍上无缝化为金琥珀暖光中拭泪仰望的现代 P1（ΔWC=+0.3178）。",
        "personas_present": ["宅录卫衣星街（P3）", "现代私服星街（P1）"],
        "star_pupil_state": "泪眼中五芒金星复燃",
        "lyric_correspondence": "两度低声重申「吐出漂亮话的那张嘴」→ 终副歌情绪决堤",
    },
    "S15": {
        "song_section": "终副歌高潮（对应录音室 02:54–03:09；全曲响度峰 -6.0 至 -7.1 dB）",
        "location": "青绿极光星穹 → 360 度十字环形金色演唱会舞台 → 极光星空",
        "visual_description": "剪影在青绿极光星穹下高举单手（03:29，WC=-0.26）。随即切入舞台偶像星街（P4），身着高瀬丸设计的专属衣装（墨绿格纹短外套、系带束腰连衣裙、左肩粉缎金芒胸针、翻飞绯红长披风与过膝黑靴），在荧光棒星海环绕的金色十字环形剧场中央纵情放歌（03:30–03:38）。03:37 她双手框住炽亮五芒星瞳（带胶片色散边）。画面切回深邃极光星海（03:39–03:43），现代 P1 与怀抱电吉他的学生 P2 擦肩交汇，相视绽放灿烂笑容。",
        "personas_present": ["舞台偶像星街（P4）", "现代私服星街（P1）", "过去学生星街（P2）"],
        "star_pupil_state": "舞台 P4 与过去 P2 星瞳炽亮耀眼",
        "lyric_correspondence": "讨厌吐出漂亮话的那张嘴所以歌唱；贪婪渴望、注定犯错",
    },
    "S16": {
        "song_section": "终段尾声人声（对应录音室 03:09–03:26；辽阔释怀 -6.6 至 -7.5 dB）",
        "location": "暗蓝宅录卧室（穿衣镜旁）→ 淡紫晨雾樱花湖畔",
        "visual_description": "现代 P1 推门走入暗蓝宅录卧室，经过穿衣镜走向戴着白耳机坐在电脑前的卫衣 P3（03:44–03:45）。P1 猛然拉开厚重蓝窗帘（03:46），纯白晨光倾泻灌满全画幅（03:47，全片最高亮度 Y=232.1）。03:49.34 微距揭示震撼细节：含泪仰望的 P3 双瞳之中并非“无星”，而是清晰彩绘出站在窗前亮光中的现代 P1 完整面容——未来的自己直接化作了照亮过去双眼的那颗星。P1 轻抚她的头顶（03:48–03:50），画面豁然展开至淡紫破晓的樱花雾湖，P1 与 P3 含泪紧紧相拥（03:51–04:00）。",
        "personas_present": ["现代私服星街（P1）", "宅录卫衣星街（P3）"],
        "star_pupil_state": "P3 双瞳完整映现窗前 P1 面容 → 含泪相拥闭眼微笑",
        "lyric_correspondence": "即便如此仍要歌唱，正因为我们并不完全",
    },
    "S17": {
        "song_section": "器乐尾奏（对应录音室 03:26–03:41；-7.3 至 -8.5 dB，末和弦延音至 04:16.9）",
        "location": "落樱木长椅 → 重亮 CRT 记忆墙 → 地铁站台花岗岩方砖 → T-38 光が岳站台",
        "visual_description": "樱花飘落的暖阳木长椅上，一滴清澈泪珠跌落于蛛网碎屏手机（04:01–04:03）。镜头沿重新点亮的 CRT 记忆墙向后倒卷拉出（呈现书法「夢」、致敬维米尔《戴珍珠耳环的少女》、石膏像炭笔素描、练舞镜、慢跑、画红玫瑰等终幕新格，04:04–04:09），并在 04:08.88–04:10.92 将 28 块 CRT 屏幕机械翻转 180°，与序幕形成精确 3D 空间回文，重新铺平为地铁站台花岗岩地砖。镜头抬升回到 00:45 同站位的现代 P1——04:13–04:15 近景证实：她双眼中的锐利五芒金星已彻底复归。",
        "personas_present": ["现代私服星街（P1）", "童年与创作记忆切片（P5）"],
        "star_pupil_state": "现代 P1 双眼五芒金星完全复归",
        "lyric_correspondence": "无伴奏人声落幕后的未解决 D 大调器乐尾奏",
    },
    "S18": {
        "song_section": "曲终环境拟音（末和弦消散 04:16.9 → 静默 → 脚步与开关轻响 → 04:26 六本木列车轰鸣 -10.6 dB）",
        "location": "纯黑空间 → T-38 光が岳站台（驶离「六本木方面」列车）",
        "visual_description": "纯黑背景中横放着一只泛着冷白微光的演唱会荧光棒（深蓝星徽握柄与金皇冠环，04:16–04:23）。身着米白袖口的 P1 伸手握住，指尖轻按瞬间棒身骤然点亮为炽热洋红紫粉（#D84CE8）并向上举出画外（04:24–04:25）。切入轰鸣离站的大江户线风格列车，车头 LED 牌清晰标示「六本木方面（for Roppongi）」——从郊区终点站掉头驶向东京都市核心（04:26–04:27）。列车驶过，露出的「T-38 光が[岳] / 37 練馬[春日]町」站牌上，星街亲笔题字「綺麗事 / SUISEI HOSHIMACHI」反转为纯白发光体（04:29–04:30）。",
        "personas_present": ["现代私服星街之手（P1）", "离站列车乘客剪影"],
        "star_pupil_state": "未入镜",
        "lyric_correspondence": "曲终环境拟音（列车驶离）",
    },
    "S19": {
        "song_section": "绝对数字零静音（04:32–04:56 实测 24.06s -120.0 dB 纯静音）",
        "location": "黑底白字职员表（共 7 张完整卡片：04:35–04:55）",
        "visual_description": "4 秒纯黑缓冲（04:31–04:34）后，在彻底无声的 24 秒留白中依次静静浮现 7 张黑底白字职员表卡（每卡精确驻留 72 帧 / 3.00s），完整记录音乐主创（词曲演唱星街すいせい、编曲 TAKU INOUE、吉他独奏後藤貴徳等）与 CloverWorks 动画全员（含 Card 4「書き文字 星街すいせい」与「タイトルデザイン協力 太田規介」），共 51 栏 / 79 位去重个人 / 22 家机构。",
        "personas_present": ["无（纯文字职员表）"],
        "star_pupil_state": "不适用",
        "lyric_correspondence": "绝对数字零静音（留给观众消化余韵）",
    },
}


SECTION_ROLE_ZH = {
    "exposition_hook": "开篇主题钩句（独唱宣言）",
    "instrumental_riff": "主题器乐 Riff 推进",
    "verse": "叙事主歌铺陈",
    "pre_chorus": "预副歌蓄力与抽空停顿",
    "chorus": "第一副歌情感爆发",
    "climactic_bridge_hook": "副歌织体化高潮质问",
    "instrumental_solo": "电吉他独奏攀峰与 2/4 呼吸停顿",
    "bridge": "桥段极静抽空与情绪再起",
    "final_chorus": "终副歌全景峰值与清唱悬停",
    "outro": "未解决 D 大调开放尾奏",
}

SECTION_METER_ZH = {
    "4/4 (+0.5s pickup)": "4/4（含 0.5s 弱起）",
    "4/4": "4/4",
    "4/4 (16+1 bar tag)": "4/4（16+1 小节尾句）",
    "10×4/4 + 1×2/4 (159-160s)": "10×4/4 + 1×2/4（159–160s 半小节）",
    "4/4 (shifted +1.0s grid)": "4/4（拍点网格整体后移 +1.0s）",
    "4/4 (16+1 bar bare-vocal tag)": "4/4（16+1 小节裸声收束）",
    "4/4 (+4.06s silent decay to 226.46s)": "4/4（尾音自然衰减 4.06s 至 226.46s）",
}

VOCAL_SECTION_ZH = {
    "Intro": "前奏导歌",
    "Verse 1A": "主歌 1A",
    "Verse 1B": "主歌 1B",
    "Pre-Chorus 1": "预副歌 1",
    "Chorus 1": "副歌 1",
    "Verse 2": "主歌 2",
    "Pre-Chorus 2": "预副歌 2",
    "Bridge": "桥段",
    "Chorus 2": "终副歌",
}

ENDING_TYPE_ZH = {
    "breath_release": "气息松释收尾",
    "crisp_cutoff": "干脆利落收束",
    "pitch_drop_glide": "下滑音收尾",
    "sustained_belt_vibrato": "强混长音颤音",
    "sustained_straight": "平直长音延持",
}

FRESH_TAKE_PAIR_ZH = {
    "L10_vs_L24 (Chorus1 vs Chorus2: 綺麗事を吐く…歌うんだ)": "L10 vs L24（副歌 1 对 终副歌：綺麗事を吐く…歌うんだ）",
    "L11a_vs_L25a (Chorus1 vs Chorus2: 諦めているその顔が)": "L11a vs L25a（副歌 1 对 终副歌：諦めているその顔が）",
    "L12_vs_L26 (Chorus1 vs Chorus2: こんな声だって…)": "L12 vs L26（副歌 1 对 终副歌：こんな声だって…）",
    "L13_vs_L27 (Chorus1 vs Chorus2: もっと完璧な…)": "L13 vs L27（副歌 1 对 终副歌：もっと完璧な…）",
    "L14_vs_L28 (Chorus1 vs Chorus2: ずっと欲張って)": "L14 vs L28（副歌 1 对 终副歌：ずっと欲張って）",
    "L15_vs_L29 (Chorus1 vs Chorus2: きっと間違えて)": "L15 vs L29（副歌 1 对 终副歌：きっと間違えて）",
    "L01a_vs_L22 (Intro vs Bridge1: 綺麗事を吐く…)": "L01a vs L22（前奏导歌 对 桥段 1：綺麗事を吐く…）",
    "L22_vs_L23 (Bridge1 vs Bridge2: 綺麗事を吐く…)": "L22 vs L23（桥段 1 对 桥段 2：綺麗事を吐く…）",
    "L10a_vs_L24a (Chorus1 vs Chorus2: 綺麗事を吐く…)": "L10a vs L24a（副歌 1 前半 对 终副歌前半：綺麗事を吐く…）",
}

LIVE_PERFORMANCES_ZH = {
    "LIVE-01": {
        "event_name": "Hoshimachi Suisei Live Tour 2024「Spectra of Nova」（福冈千秋乐）",
        "venue": "福岡サンパレス（福冈太阳宫大厅）",
        "setlist_position": "M15 / 19（正篇夜色内省段：Andromeda → 放送室 → 綺麗事 → GHOST → ソワレ）",
        "arrangement_and_staging": "巡演现场乐队编制；福冈大厅观演距离更近、辅以侧墙巨幅投影放大情绪，仅于千秋乐独占披露（埼玉场同位唱《ムーンライト》，大阪场同位唱《ザイオン》）。",
        "mc_and_creator_framing": "作为生涯首次自作曲现场首披露，星街 MC 直言：「就算说『别放弃』听上去也是漂亮话吧。不想说漂亮话，却又不希望你们放弃。因为讨厌吐出漂亮话的那张嘴，所以干脆唱成一首歌——就是这样一首曲子。」PASH! PLUS 记者盛赞其与《放送室》构成「表面克制、内里却滚烫灼人的情感曲群」，带着登顶前的真实分量直连《GHOST》。",
    },
    "LIVE-02": {
        "event_name": "Hoshimachi Suisei 日本武道馆个人演唱会「SuperNova」",
        "venue": "日本武道馆",
        "setlist_position": "M04 / 19（开场转入都市夜色段：ビビデバ → TRUE GIRL SHOW → Newton → 綺麗事 → 褪せたハナミドリ → ムーンライト → ビーナスバグ）",
        "arrangement_and_staging": "8 人制现场乐队加入完整铜管组（萨克斯、小号、长号），以铜管点缀重编搭配贴合吉他 Riff 的激光束，勾勒都市霓虹夜色；该场已于 2026-06-17 正式发行官方蓝光碟。",
        "mc_and_creator_framing": "曲前 MC 倾诉七年圆梦武道馆的心绪：「这是我倾注心意、人生中第一次亲自作曲的作品。」PR TIMES 官方战报（杉山仁执笔）指出 M04 将全场从开篇狂欢切换至打破二次元与三次元边界的都市写实氛围。",
    },
    "LIVE-03": {
        "event_name": "Hoshimachi Suisei Live「SuperNova: REBOOT」",
        "venue": "Kアリーナ横浜（横滨 K-Arena）",
        "setlist_position": "M05 / 19（ビビデバ → 夜に咲く → Newton → もうどうなってもいいや → 綺麗事 → ムーンライト → ビーナスバグ）",
        "arrangement_and_staging": "体育馆扩容乐队同时配置铜管与弦乐组；巨幅 LED 舞台视觉还原 CloverWorks 动画 MV 美学；终副歌（ラスサビ）瞬间惊喜换装，由武道馆 Nova 衣装切换为高瀬丸设计的 MV 同款 3D 实体化「REBOOT 衣装」（马尾与绯红披风）。",
        "mc_and_creator_framing": "成为重启版公演前半段最具戏剧张力的美学枢轴，将 CloverWorks 动画影像世界直接投射到万人实体舞台。官方报道与媒体评价称其在高频开场编排中依然保持稳定长音，终副歌换装引发全场震动。",
    },
    "LIVE-04": {
        "event_name": "【8 周年不插电 LIVE】#星街すいせい重大発表LIVE",
        "venue": "YouTube Live（出道 8 周年纪念 3D 不插电线上公演）",
        "setlist_position": "M04 / 8（もうどうなってもいいや → ビビデバ → 月に向かって撃て → 綺麗事 [不插电版] → ムーンライト → 夜を待つよ feat. TAKU INOUE → Stellar Stellar → ソワレ）",
        "arrangement_and_staging": "抽离录音室版高密放克摇滚电吉他与压缩鼓墙，改为钢琴与原声乐器为主的近场室内乐编制；同场宣布成立个人事务所「Studio STELLAR」及 2026 全国体育馆巡演。",
        "mc_and_creator_framing": "出道八周年里程碑纪念回（TAKU INOUE 作为嘉宾于后半登场）。观众与媒体普遍反馈：剥去摇滚推进后，呼吸细节、原声肌理与歌词里的脆弱感被赤裸放大——宛如将录音室版极静的前奏（L01a）与桥段（L22–L23）延展为整首歌曲。",
    },
    "LIVE-05": {
        "event_name": "HOSHIMACHI SUISEI ARENA TOUR 2026「Once Upon a Stellar」（4 城 5 场）",
        "venue": "Kアリーナ横浜（9/8、9/9）／ GLION ARENA KOBE（10/21）／ IGアリーナ名古屋（11/7）／ マリンメッセ福岡 A 馆（11/12）",
        "setlist_position": "M11 / 20（绘本中章暗色转折段：デビュタントボール → ムーンライト → 放送室 → 綺麗事 → TEMPLATE → 灼熱にて純情）",
        "arrangement_and_staging": "成立个人事务所后的首次全国体育馆巡演，以「城堡与童话绘本」为主轴搭配完整现场乐队；特意恢复了 2024 年福冈首演确立的「放送室 → 綺麗事」深夜连奏，并顺势引爆《TEMPLATE》《灼熱にて純情》摇滚高潮。",
        "mc_and_creator_framing": "在中篇叙事弧线中承担关键的情感支点，将内省独白（《ムーンライト》《放送室》）推向凌厉反抗（《TEMPLATE》《灼熱にて純情》《AWAKE》《先駆者》）。音楽ナタリー等媒体评价其为全 5 场巡演收紧叙事的核心支柱。",
    },
}

LIVE_EXCLUSIONS_ZH = [
    ("2024-11-14", "Spectra of Nova — 埼玉超级竞技场（SSA）", "未演唱（同曲顺位置由《ムーンライト》占据）"),
    ("2024-12-10", "Spectra of Nova — 大阪 Asue 体育馆", "未演唱（同曲顺位置由《ザイオン》占据）"),
    ("2024-12-31", "COUNTDOWN JAPAN 24/25（GALAXY STAGE）", "未演唱（8 曲音乐节快演歌单：AWAKE 至 Stellar Stellar）"),
    ("2025-03-08", "hololive 6th fes. Color Rise Harmony（STAGE1）", "未演唱（独唱《Stellar Stellar》；合唱《PLATONIC GIRL》）"),
    ("2026-03-08", "hololive 7th fes. Ridin' on Dreams（STAGE4）", "未演唱（独唱《月に向かって撃て》；合唱《Chatter Chatter》）"),
    ("2026-09-19", "ROCK IN JAPAN FESTIVAL 2026（HILLSIDE STAGE）", "未演唱（6 曲户外音乐节歌单：Stellar Stellar 至 ビビデバ）"),
    ("2023-01 至 2026-12", "THE FIRST TAKE（累计 4 次登台）", "未演唱（四次曲目依次为《Stellar Stellar》《みちづれ》《ビビデバ》《だって僕は》）"),
]

AGENT_ROLES_ZH = {
    "MAIN": "主控编排、资料归档、总报告、终章长文与数字展览网站工程",
    "A": "A 组 · 创作起源与原始文献考古",
    "B": "B 组 · 日语语言学与音韵声学精读",
    "C": "C 组 · 人称、倾诉对象与七大互竞模型",
    "D": "D 组 · 童心、互联网与双层时间错位社会学",
    "E": "E 组 · 星街个人价值观纵向考古（2018–2026）",
    "F": "F 组 · 完美主义、失语闭环与“30% 悖论”心理学",
    "G": "G 组 · 48 kHz 音乐作曲与音频 DSP 测量",
    "H": "H 组 · 演唱微声学与现场演出谱系核验",
    "I": "I 组 · 视觉表达、官方 MV 基础分镜与舞台考古",
    "J": "J 组 · 29 首作品思想谱系与互文演化（2018–2026）",
    "K": "K 组 · 哲学、伦理与言语行为分析",
    "L": "L 组 · 反命题、钢人论证与边界批判",
    "M": "M 组 · 全球听众接受史、评论与弹幕挖掘",
    "X1": "X1 组 · X/Twitter 历史考古（Cursor Grok 4.7）",
    "X2": "X2 组 · 原生 X/Twitter 深度考古（Native Grok CLI）",
    "Z1": "Z1 审校 · 首轮反方事实核验与方法论审查",
    "FIX1": "精校修复 · 首轮 P0–P2 勘误全案闭环执行",
    "Z2": "Z2 终审 · 二轮独立反方终审与物理信号双决斗复测",
    "LIT_REV": "独立文学审阅 · 终章长文事实精度、文气与去 AI 味精修",
    "VIS_REV": "独立视觉审阅 · 十二展厅界面排版、对比度与交互质检",
    "I2": "I2 组 · CloverWorks MV CRT 记忆墙逐格破译与 120 镜分镜考古",
    "I3": "I3 组 · MV 7 卡职员表、光が丘圣地地理考证与 1080p 视觉显微镜",
    "X3": "X3 组 · 原生 X/Twitter CloverWorks MV 主创与圣地考古（Native Grok CLI）",
    "Z3": "Z3 终审 · MV 增补三组独立像素抽检与反方复核",
}

GROUP_CONTRIB_ZH = {
    "X2": [
        "核验 72 条唯一推文，Snowflake UTC/JST 时间零误差（最大差 0.97s），19/19 条实时 fxtwitter HTTP 200 原文完全一致",
        "补齐 X1 未捕获的 60 条独有关键帖，涵盖 TAKU INOUE、乐队班底、MV 主创证言、2019 订阅两万四连帖与 2021 马车宣言等一手档案",
    ],
    "L": [
        "全面核实核心心理学、经济学与社会学基准文献（Wrosch 2003/2007、Barlow 2020、Carstensen、Mogilner、Lucas、Rosen 及日本总务省疲劳与生活时间数据）",
        "构建强钢人反命题防线：以“无反派的悲剧”解读游乐园旧友逸事，精准点破 L11→L25 隐藏的奋斗者视角边界",
    ],
    "M": [
        "100% 独立复现 1,200→1,056 条去重评论、50,377 总赞、基尼系数 0.8668 及 4,249 条首播弹幕（220s 峰值 241 条）",
        "36 条匿名听众故事零点赞/文本误差、零账号泄露，主动打捞出沉没在 0–4 赞深水区的质疑、异见与危机呼救声音",
    ],
    "X1": [
        "核验 34 条唯一推文，Snowflake 时间零误差、15/15 实时 fxtwitter HTTP 200 一致，严格隔离未证实线索",
        "提供 X2 漏捕的 22 条关键独有帖，抢救出 2024-12-10 星街首次作曲原创引用帖、2025-04-30 原创 MV 帖及 5 月作画部官宣链",
    ],
    "G": [
        "48 kHz 波形独立复现 120.00 BPM、159–160s 隐藏 2/4 半小节（+1.000s）、F♯ 大调、未解决 D 大调尾奏频谱与 +34.933s 零漂移 MV 锁相",
        "以 L18 低频抽干（-12.25 LUFS）推翻“歌词尖锐即伴奏响亮”的朴素假设，并完成全部 4 位小数伪精度与静音三口径校准",
    ],
    "A": [
        "17 组一手文献、42 条 URL 100% 忠实核验，主动纠偏“柴晃宏 vs 柴晃弘”僵尸错字",
        "以 11 组独立信源实证证伪 SUISEI ARCHIVES“展出歌词手稿/配语音导览”都市传说，厘清其源自 2023 年 MGO 展览记忆混淆",
    ],
    "E": [
        "独立核验 2023-01-10 TOKYO FM《SCHOOL OF LOCK!》黑板手书「努力未必有回报」与「不太喜欢漂亮话」原句",
        "借 8 组真实内在矛盾（C01–C08）、4 次危机节点与 2026 年心态回温去神化，拒绝平面造神",
    ],
    "H": [
        "48 kHz 复测确认核心音域 F♯3–C♯5、D♯3 低过音与 B4 强混，并新发现 L15/L29 60–80ms 起音瞬态上挑（D5/D♯5）",
        "100% 独立复现 9/9 组零复制粘贴独立重唱实证（|r|≤0.24）及 5 组 9 场演出零虚构音轨纪律",
    ],
    "B": [
        "100% 确定性复现 31 行、11 节、520 摩拉、汉字占比 33.97%、全曲 3 处 /p/ 尽落「潔癖/完璧」、L17≡L31 元音镜像及 が:は=9:1",
        "二轮 10ms 声学取证坐实 L31「不完全｜だから」170–180ms 真性无声断句（-50.5 dB），推翻单纯闭塞音假说",
    ],
    "I": [
        "全部 3 项首轮 P0 视觉误差彻底闭环：核实 01:19.35 星瞳、01:18.80 无遮挡「武道館!!」素描本与 02:37 茧→蝉蜕→残翅凤蝶真序",
        "以 296 帧色温明度量化与 P1–P5 五层人格框架，果断更正前作“三层人格”旧述",
    ],
    "J": [
        "首轮 P0 误差彻底闭环：准确刻画《だって僕は》歌词（午后→夜）与 MV 画面（深夜→黎明→03:20 白昼）声画逆向对位",
        "四级创作主权模型击穿传记谬误，五大反例拆解朴素“三部曲定律”，发掘 2023 自词曲《ザイオン》为 12 维空间最近邻（距离 3.74）",
    ],
    "D": [
        "独立核验日本总务省东京圈净迁入数据（2024=135,843；2025=123,534）与滨野智史（2008）拟似同期理论",
        "深挖 Billboard 访谈中极易漏读的「我还是小孩时就已经是大人的朋友」从句，揭示双层时间错位机制",
    ],
    "K": [
        "严谨核验马塞尔、麦吉尔、詹姆斯、伯纳德·威廉姆斯、斯洛特戴克、奥斯汀、塞尔、土居健郎等哲学文献锚点",
        "敏锐提炼全曲 31 行「零祈使句撤退」（「諦めるな」一次未现）的伦理克制",
    ],
    "F": [
        "核验 Hewitt & Flett、Frost、Stoeber & Otto、Goulet-Pelletier、Higgins、Bandura 等非临床心理学框架并严守边界",
        "提出犀利反身批判，防止将截稿期逼出的“30% 完成度”事后浪漫化为预设的残缺行为艺术",
    ],
    "C": [
        "首轮 P1 时间轴误差全面校准（L10=65.0s、L17=97.0–99.2s、L24=176.0s），删除误标时间点",
        "独创发现中称「その（7）」与近称「こんな（2）」的器官—声音裂隙，并在七大叙述对象模型间严守开放不收束原则",
    ],
}

BEDROCK_DOMAIN_ZH = {
    "Creation & Credits": "创作与职员档案",
    "Creation Archaeology": "创作发生史考古",
    "Creation & Values": "创作与价值观溯源",
    "Creation & Sociology": "创作与时间社会学",
    "Exhibition Archaeology": "实体展览考古",
    "Japanese Linguistics": "日语语言学与音韵",
    "Japanese Linguistics & Pragmatics": "日语语法与语用",
    "Lyrics Structure": "歌词结构镜像",
    "Music DSP": "音乐音频 DSP",
    "Music DSP & Audio Sync": "音轨锁相与响度",
    "Vocal Micro-Acoustics": "人声微声学",
    "Vocal Micro-Acoustics (Showdown 1)": "人声谐波裁决（决斗一）",
    "Vocal & Phrasing Forensics (Showdown 2)": "断句与起音取证（决斗二）",
    "MV Visual Archaeology": "MV 视觉考古",
    "Live Performance Lineage": "现场演出谱系",
    "X/Twitter Dual-Engine Archaeology": "双引擎 X 考古",
    "X/Twitter Historical Safeguards": "X 语料防错护栏",
    "Intellectual Genealogy": "作品思想谱系",
    "Cross-Work Intertextuality": "跨作品互文对照",
    "Global Reception & Comments": "全球听众评论与弹幕",
    "Reception Counter-Evidence": "接受史异见与反例",
    "Psychology & Counter-Thesis": "心理学与反命题",
    "Philosophy & Ethics Balance": "哲学与伦理平衡",
}

BEDROCK_ANCHOR_ZH = {
    "BF-01": "官方音源 1dNw1KeKJxU（226.46s）+ MV（VPhLXeU25KA）片尾职员表 + CloverWorks 官网页 + 4 位乐手/编曲者 X 实证",
    "BF-02": "Billboard JAPAN #4717 + 池袋 PARCO #51078 + TAKU INOUE 推文 1924436301836857662（「从一句哼鸣开始的 Demo」）",
    "BF-03": "X 推文 1358363429317214208（2021-02-07，fxtwitter 200 验真）+ TOKYO FM SCHOOL OF LOCK! 官方放送后记（2023-01-10）",
    "BF-04": "Billboard JAPAN #4717 原文 + 日本总务省东京都净迁入统计（2024 年 135,843 人；2025 年 123,534 人，20–24 岁占约 87.8%）",
    "BF-05": "11 组独立信源交叉验证（PARCO 官网 + hololive 官方 + GAME Watch + Famitsu + PASH+ + Natalie + 3 份观众实记 + X1/X2 推文）",
    "BF-06": "B 组与 Z1 独立运行确定性 Python 脚本逐项完全复现",
    "BF-07": "が:は = 9:1；全曲 /p/ = 3/520 摩拉（100% 落在「潔癖/完璧」）；混种语 ≥ 3/65（4.62%）",
    "BF-08": "中称「ソ」=7、近称「コ」=2、远称「ア」=0；「君」=2（仅作宾语）、「僕」=1（仅作宾语）、「私」=0；祈使句「諦めるな」=0",
    "BF-09": "L11/L25 均为 11 摩拉等长槽位（ku-…-eru）；L17 ≡ L31 元音骨架 u-a-N-e-N-a-a-a 镜像重合",
    "BF-10": "16 拍自相关 8.000s（119.998 BPM）；副歌 1→终副歌间隔 111.000s = 55.5 小节；前奏 Riff→间奏 45.0 小节 vs →尾奏 100.5 小节",
    "BF-11": "去底鼓 Krumhansl 调性相关 F♯ 大调 r=0.911–0.915；尾奏频谱峰锁定 D2(72.0Hz)、F♯2(91.0Hz)、D3(146.5Hz)、E3(169.5Hz)、A3(220.0Hz)",
    "BF-12": "48 kHz 精确偏移 = +1,676,780 样本（+34.932917s）；零采样漂移；电平差 -7.14 dB；残差信噪比 16.8–22.9 dB",
    "BF-13": "L18 = -12.25 LUFS（低频 -21.88 dB）；桥段 L22 = -15.38 LUFS（7.34s 低频抽空）；人声中置 RMS Kruskal 检验 p=0.694520",
    "BF-14": "L15 91.24s：612.7Hz（M-S +21.2dB，无次谐波）；L29 202.24s：597.2Hz（M-S +19.5dB，无次谐波）",
    "BF-15": "9/9 组重现句波形相位相关 |r| ≤ 0.2385；中位音高 p=0.001822；气声比 H1-H2 p=0.004954",
    "BF-16": "纯净中置谐波锁相：f2/2 对 f3/3 r=+0.9819（p=2.43e-28）；f3/3 对 f4/4 r=+0.9908（p=1.03e-33）；f2/2 对 f5/5 r=+0.9784",
    "BF-17": "0.30–0.70s 吸气 M/S=43.01；207.74–207.86s 中置脉冲 261→209Hz 后接 60ms 空隙；208.56–208.73s 低频跌至 -50.5 dB（180ms 无声断句）",
    "BF-18": "1080p 原帧直接核验 00:37、01:19.35、01:59、03:11、03:48.50、04:14.50；全片 296 帧亮度峰值在 228s（Y=232.09）",
    "BF-19": "1080p 01:18.80 素描本微距裁切 + 24fps 157.00–157.80s 接触表（每镜 ~0.25s / 6 帧）",
    "BF-20": "5 组确证演出（共 9 场）+ 7 项阴性排除；全部标注未实测现场音轨；与 PASH+、PR TIMES、Natalie、ROJ 报道交叉核实",
    "BF-21": "双库并集 94 条（交集 12 + X1 独有 22 + X2 独有 60）；X2 全部 72 条时间最大误差 0.97s；34 条实时 HTTP 200 原文一致",
    "BF-22": "核心锚点推文 ID：1866466390460535140 / 1866479843711520800 / 1154380953097129984 / 1219958906845196288 / 1993140597264466281",
    "BF-23": "29 首作品 S 级职员表核验；12 维欧氏距离最近邻《ザイオン》（3.74）；2024–2025 七曲“不满”维度标准差 1.59、极差 5",
    "BF-24": "与上一项目《だって僕は》4K 视觉时间线及 Uta-Net 官方歌词文本逐项交叉核实",
    "BF-25": "1,200→1,056 条去重评论；基尼系数 0.8668；142 条长评中有 64 条沉没在 ≤10 赞区间；4,249 条首播弹幕；36/36 条故事 ID 实证",
    "BF-26": "真实评论 ID 锚点：0 赞哼鸣作曲批评、4 赞深水危机呼救评论、0 赞俄语冷静差评、1 赞英语反向怀疑评论",
    "BF-27": "Barlow 等（2020）元分析：31 样本、421 效应量，目标脱离降低负性情绪 r=-0.12，转向新目标提升正性情绪 r=+0.24",
    "BF-28": "L01–L31 全词零祈使句审计（L11→L25 代词翻转）+ Billboard #4717 + PASH+「登顶后的说服力」+ 294 万订阅语境",
    "BF-32": "f=4830（201.451s，WC=-0.1553）→ f=4841（201.910s，+0.0083）→ f=4855（202.494s，+0.1625）；全局色温跨度 ΔWC=+0.3178",
}

PROMPT_VERDICT_ZH = {
    "REVISED_AND_COMPLICATED": "修正并复杂化",
    "REFUTED_OR_OVERTURNED": "证伪或推翻",
    "PARTIALLY_CONFIRMED": "部分证实",
    "CONFIRMED": "证实成立",
}

CONTESTED_ORIG_ZH = {
    "Fact High (Group H)": "原标高置信事实（H 组）",
    "S-grade (Group I)": "原标 S 级（I 组）",
    "Implicit anachronism risk across visual/reception readings": "视觉与接受解读中隐含的倒推风险",
    "Romanticized fan/media reading": "粉丝与媒体浪漫化叙事",
    "Potential keyword over-reading": "关键词字面过度解读风险",
    "Media/critic secondary framing": "媒体与乐评二手阐释框架",
    "S-grade in previous project": "上一项目原标 S 级",
    "Round 1 Z1 note": "首轮 Z1 审校批注",
}

CONTESTED_FINAL_ZH = {
    "REFUTED_AS_UPWARD_SCOOP / DOWNGRADED_TO_AMBIGUOUS_PULSE": "否定上滑音假设 ／ 降级为成因待定微弱脉冲",
    "VISUAL_PRESENCE_S / PENMANSHIP_ATTRIBUTION_B_OR_C": "画面存在维持 S 级 ／ 亲笔执笔归属降为 B/C 级",
    "QUARANTINED_TO_T2_TRANSMEDIA_REAUTHORING (2025-05)": "隔离至 2025 年 5 月跨媒介影像重述层（T2）",
    "DOWNGRADED_TO_EMERGENT_RETROSPECTIVE_ISOMORPHISM (C-grade)": "降级为事后浮现同构解读（C 级）",
    "REFUTED_AS_SERIOUS_MANIFESTO (Game Joke)": "证伪严肃宣言属性（实为游戏语境玩笑）",
    "QUARANTINED_AS_THIRD_PARTY_INTERPRETATION (B/C-grade)": "隔离为第三方媒体阐释（B/C 级）",
    "OVERTURNED_AS_LAW / DOWNGRADED_TO_LIMITED_TAKU_AXIS_ONLY": "推翻普遍定律 ／ 收束为局部 TAKU 共振轴线",
    "SELF_CORRECTED_IN_ROUND2": "二轮终审已自行纠偏闭合",
}

ERRATA_ROUND_ZH = {
    "Round 1": "首轮审校",
    "Round 2": "二轮终审",
    "Cross-Project": "跨项目纠偏",
    "Round 3 (MV Addon)": "三轮 MV 专项复核",
}

ERRATA_PREFIX_MAP = [
    ("CLOSED IN REPORTS/JSONS (105 -> 0);", "已于报告与数据层闭环（105→0）；"),
    ("CLOSED — ", "已闭环 — "),
    ("PUBLIC EXPORT GATE — ", "公网导出闸门（已执行） — "),
    ("CALIBRATED — ", "已校准 — "),
    ("DOWNGRADED — ", "已降级 — "),
    ("RECONCILED VIA X1 — ", "经 X1 并库补齐 — "),
    ("ANNOTATED — ", "已补注说明 — "),
    ("OVERTURNED AS GLOBAL LAW — ", "已推翻普遍定律 — "),
    ("OVERTURNED — ", "已推翻更正 — "),
    ("CORRECTED — ", "已更正 — "),
]

PRIMARY_SOURCE_ZH = {
    "PS-03": ("《綺麗事》官方音频发行元数据（YouTube Topic）", "Suisei Channel（YouTube / COVER Corp. 自动生成）"),
    "PS-04": ("《綺麗事》星街すいせい官方 MV 元数据与完整片尾职员表", "Suisei Channel（官方频道）"),
    "PS-05": ("星街すいせい「綺麗事」MV 作品档案页", "CloverWorks 官方网站"),
    "PS-07": ("专辑与演唱会官网专题页：《新星目録》/「SuperNova」/「SuperNova: REBOOT」", "hololive production 官方"),
    "PS-10": ("「SUISEI ARCHIVES」官方展覧信息页（PARCO ART 与 hololive 通稿）", "PARCO / COVER Corp."),
    "PS-11": ("「SUISEI ARCHIVES」五家日本主流媒体现场图文报道汇总", "GAME Watch / Famitsu / PASH! PLUS / 音楽ナタリー / Ciao Plus"),
    "PS-12": ("「SUISEI ARCHIVES」东京与名古屋场独立观众实地参观记录", "nuigonsolo.com / note.com 公开参观手记"),
    "PS-15": ("星街すいせい纵向职业访谈基准档案库（2021–2026）", "音楽ナタリー / Real Sound / Billboard JAPAN / Mikiki / THE FIRST TIMES"),
    "PS-16": ("Suisei Channel 官方直播存档与专辑试听视频（oEmbed 核验）", "Suisei Channel（YouTube）"),
    "PS-17": ("制作班底谱系、专业乐评与 2026 巡演实录汇总", "青叶台录音室 / TAKU INOUE 官网 / OTOTOY / 音楽ナタリー / KAI-YOU / TSUTAYA"),
}

X_ROLE_ZH = {
    "arranger": "编曲 / 制作人",
    "artist": "艺人本人",
    "community_analyst": "社区分析者（已脱敏）",
    "musician": "实录乐手 / 混音师",
    "mv_staff": "MV / 展陈主创",
    "official": "官方账号",
}

X_CAT_ZH = {
    "suisei_values_2018_2026": "星街价值观 (2018–26)",
    "suisei_kireigoto": "《綺麗事》本人发言",
    "music_staff": "编曲与乐手班底",
    "mv_and_exhibition_staff": "MV 与展陈团队",
    "community_analysis": "社区深度分析",
    "x1_unique": "X1 独立补充",
}

PALETTE_ZH = [
    ("大江户线站台冷灰基底（去饱和地下铁墙面）", "S01（00:02.0 · T-38 光が岳站台墙面）"),
    ("都营大江户线洋红双腰线致敬色", "S01/S18（00:07.5 & 04:29.5 · 站牌与车体腰线）"),
    ("极光午夜靛蓝（深邃星空画布）", "S15（03:29 & 03:41 · 极光星空场景）"),
    ("暗室青蓝窗帘与孤寂主调", "S06（01:07–01:21 · 宅录卧室冷蓝调）"),
    ("最深暗房基底与室内阴影", "S06/S14（暗蓝卧室深影与片尾留白）"),
    ("星街发色与青色火焰高光", "S03/S16（00:37.0 & 03:59.5 · 发色与电光蓝焰）"),
    ("秋日银杏暖金琥珀光", "S08（01:38–02:00 · 夏の雲公園银杏并木道）"),
    ("五芒金星瞳与超新星高光", "S14/S17（03:13 & 04:14 · 五芒金星瞳特写）"),
    ("高瀬丸舞台服绯红披风点缀", "S15（03:30–03:38 · 演唱会舞台绯红披风）"),
    ("破晓雾湖淡紫樱色", "S16（03:51–04:00 · 樱花雾湖拥抱场）"),
    ("晨光掀帘高明度白昼光", "S16（03:47 · 拉开蓝窗帘纯白峰 Y=232.1）"),
    ("片尾点亮荧光棒洋红紫粉", "S18（04:24 · 手握荧光棒点亮瞬间）"),
]


def _localize_errata_resolution(res, err_id):
    s = _clean_local_refs(str(res or ""))
    for en_p, zh_p in ERRATA_PREFIX_MAP:
        if s.startswith(en_p):
            s = zh_p + s[len(en_p):]
            break
    if err_id in ("Z3-CAL-01", "Z3-CAL-02"):
        if not s.startswith("已闭环"):
            s = "已于本版公开展陈全案落实闭环 — " + s
    elif err_id and err_id.startswith("Z3-CAL-"):
        if not s.startswith("已校准"):
            s = "已纳入终审校准注记 — " + s
    return s


def localize_bundle_zh(bundle):
    """In-place comprehensive Chinese localization of web bundle before JSON serialization."""

    # 1. Hall 02 Authorship Layers
    if "hall_02_creation" in bundle:
        bundle["hall_02_creation"]["authorship_layers"] = AUTHORSHIP_LAYERS_ZH

    # 2. Hall MV 19 Scenes (and shared reference in Hall 06)
    for sc in bundle.get("hall_mv", {}).get("scenes", []):
        sid = sc.get("scene_id")
        if sid in MV_SCENES_ZH:
            sc.update(MV_SCENES_ZH[sid])
    if "hall_06_sound_visual" in bundle:
        bundle["hall_06_sound_visual"]["mv_scenes"] = bundle.get("hall_mv", {}).get("scenes", [])

    # 3. Hall MV Microscope / Star Eye / Meta / CRT / Geography / Shots / Z3 clean local refs
    def deep_clean(obj):
        if isinstance(obj, dict):
            return {k: deep_clean(v) for k, v in obj.items()}
        if isinstance(obj, list):
            return [deep_clean(v) for v in obj]
        if isinstance(obj, str):
            return _clean_local_refs(obj)
        return obj

    if "hall_mv" in bundle:
        # Remove unused raw privacy_gate_x3 manifests & local paths from z3_verdicts
        z3 = bundle["hall_mv"].get("z3_verdicts") or {}
        bundle["hall_mv"]["z3_verdicts"] = {
            "audit_meta": {
                "overall_verdict": "三轮 MV 专项复核通过（零 P0；两项 P1 公开展陈闸门已全部落实闭环）",
            },
            "scores": [
                {"group": s.get("group"), "score_100": s.get("score_100"), "title": s.get("title")}
                for s in z3.get("scores", [])
            ],
        }
        bundle["hall_mv"] = deep_clean(bundle["hall_mv"])

    # 4. Hall 06 Sound & Live
    h06 = bundle.get("hall_06_sound_visual", {})
    for sec in h06.get("sections", []):
        if sec.get("role") in SECTION_ROLE_ZH:
            sec["role"] = SECTION_ROLE_ZH[sec["role"]]
        if sec.get("meter") in SECTION_METER_ZH:
            sec["meter"] = SECTION_METER_ZH[sec["meter"]]
    for vl in h06.get("vocal_lines", []):
        if vl.get("section") in VOCAL_SECTION_ZH:
            vl["section"] = VOCAL_SECTION_ZH[vl["section"]]
        if vl.get("ending_type") in ENDING_TYPE_ZH:
            vl["ending_type"] = ENDING_TYPE_ZH[vl["ending_type"]]
    for pf in h06.get("fresh_take_proofs", []):
        if pf.get("pair") in FRESH_TAKE_PAIR_ZH:
            pf["pair"] = FRESH_TAKE_PAIR_ZH[pf["pair"]]
    for lv in h06.get("live_performances", []):
        eid = lv.get("event_id")
        if eid in LIVE_PERFORMANCES_ZH:
            lv.update(LIVE_PERFORMANCES_ZH[eid])
    if h06.get("live_exclusions"):
        h06["live_exclusions"] = [
            {"date": dt, "event": ev, "performed": pf}
            for dt, ev, pf in LIVE_EXCLUSIONS_ZH
        ]
    h06["dsp_showdowns"] = deep_clean(h06.get("dsp_showdowns", []))

    # 5. Palette
    for i, sw in enumerate(bundle.get("palette", [])):
        if i < len(PALETTE_ZH):
            sw["role"], sw["source_scene"] = PALETTE_ZH[i]

    # 6. Hall 12 Archive
    h12 = bundle.get("hall_12_archive", {})

    # 6a. Telemetry agents
    for ag in h12.get("telemetry", {}).get("agents", []):
        grp = ag.get("group")
        if grp in AGENT_ROLES_ZH:
            ag["role"] = AGENT_ROLES_ZH[grp]

    # 6b. Group scores
    for gs in h12.get("group_scores", []):
        grp = gs.get("group")
        if grp in GROUP_CONTRIB_ZH:
            gs["key_verified_contributions"] = GROUP_CONTRIB_ZH[grp]
        else:
            gs["key_verified_contributions"] = [
                _clean_local_refs(x) for x in (gs.get("key_verified_contributions") or [])
            ]

    # 6c. Bedrock facts
    for bf in h12.get("bedrock_facts", []):
        dom = bf.get("domain")
        if dom in BEDROCK_DOMAIN_ZH:
            bf["domain"] = BEDROCK_DOMAIN_ZH[dom]
        bid = bf.get("id")
        if bid in BEDROCK_ANCHOR_ZH:
            bf["quantitative_anchor"] = BEDROCK_ANCHOR_ZH[bid]
        else:
            bf["quantitative_anchor"] = _clean_local_refs(bf.get("quantitative_anchor") or "")
        bf["statement"] = _clean_local_refs(bf.get("statement") or "")
        if isinstance(bf.get("competing_explanations"), str):
            bf["competing_explanations"] = _clean_local_refs(bf["competing_explanations"])
        if isinstance(bf.get("falsifiers"), str):
            bf["falsifiers"] = _clean_local_refs(bf["falsifiers"])

    # 6d. Errata
    for er in h12.get("errata", []):
        rd = er.get("round")
        if rd in ERRATA_ROUND_ZH:
            er["round"] = ERRATA_ROUND_ZH[rd]
        er["target"] = _clean_local_refs(str(er.get("target") or "")).replace(
            "Group X3 -> Public Web Exhibition Gate B", "X3 组 → 公网展陈隐私闸门 B"
        ).replace(
            "Group I3", "I3 组"
        ).replace(
            "Group I2", "I2 组"
        )
        er["issue"] = _clean_local_refs(str(er.get("issue") or ""))
        er["resolution"] = _localize_errata_resolution(er.get("resolution"), er.get("id"))

    # 6e. Resolutions
    for r in h12.get("resolutions", []):
        r["ruling"] = _clean_local_refs(str(r.get("ruling") or ""))
        r["topic"] = _clean_local_refs(str(r.get("topic") or ""))

    # 6f. Prompt audit
    for pa in h12.get("prompt_audit", []):
        v = pa.get("verdict")
        if v in PROMPT_VERDICT_ZH:
            pa["verdict"] = PROMPT_VERDICT_ZH[v]

    # 6g. Contested claims
    for c in h12.get("contested", []):
        if c.get("original_grade") in CONTESTED_ORIG_ZH:
            c["original_grade"] = CONTESTED_ORIG_ZH[c["original_grade"]]
        if c.get("final_grade") in CONTESTED_FINAL_ZH:
            c["final_grade"] = CONTESTED_FINAL_ZH[c["final_grade"]]
        c["reason"] = _clean_local_refs(str(c.get("reason") or ""))

    # 6h. Primary sources
    for ps in h12.get("primary_sources", []):
        pid = ps.get("id")
        if pid in PRIMARY_SOURCE_ZH:
            ps["title"], ps["publisher"] = PRIMARY_SOURCE_ZH[pid]

    # 6i. X archive roles & display categories (keep category key stable for filter or translate cleanly)
    for tw in h12.get("x_archive", {}).get("tweets", []):
        role = tw.get("author_role")
        if role in X_ROLE_ZH:
            tw["author_role"] = X_ROLE_ZH[role]
        cat = tw.get("category")
        tw["category_zh"] = X_CAT_ZH.get(cat, cat)

    # 7. Clean any lingering local_media / sources/parsed references in Hall 03/07/08/10/11
    for hk in ("hall_02_creation", "hall_03_amusement_park", "hall_04_linguistics", "hall_07_thirty_percent", "hall_08_values", "hall_09_counter_thesis", "hall_10_genealogy"):
        if hk in bundle:
            bundle[hk] = deep_clean(bundle[hk])

    return bundle
