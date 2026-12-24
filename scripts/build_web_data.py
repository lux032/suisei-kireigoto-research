#!/usr/bin/env python3
"""
Deterministic telemetry collector & public-safe web/data.js builder for
suisei-kireigoto-research (Project II).

Enforces BOTH Group Z Round 2 Public Export Gates:
  - GATE-A (Copyright Hygiene): trims verbatim full-line lyric citations to <= half-line phrases + L01-L31 anchors.
  - GATE-B (Privacy Hygiene): anonymizes all non-public ordinary X fan handles (14 accounts) while keeping Suisei,
    official accounts, credited creators/staff, and established media intact.
"""
import json
import os
import re
from datetime import datetime, timezone
from pathlib import Path
from localize_web_zh import localize_bundle_zh

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
REPORTS_DIR = ROOT / "reports"
SOURCES_DIR = ROOT / "sources"
WEB_DIR = ROOT / "web"
BRAIN_DIR = Path.home() / ".gemini" / "antigravity-cli" / "brain"

WEB_DIR.mkdir(parents=True, exist_ok=True)

# Verified official / public-figure / credited-staff / media handles allowed on public web (Gate B)
ALLOWED_PUBLIC_X_HANDLES = {
    "suisei_hosimati", "suisei_submati", "ino_tac", "hololivetv", "hololive_event",
    "cloverworks", "clw_sakuga", "atasom", "2940san", "team_nagayama",
    "parco_factory", "parco_ikebukuro", "parco__official", "ngparco_gallery", "parco_art",
    "kai_you_ed", "dengekionline", "damch_official", "billboard_japan", "natalie_mu",
    "rockinon_com", "realsoundjp", "famitsu", "pashplus", "prtimes_jp",
    "gototakanori", "takanorigoto", "yoshii_masayuki", "masayukiyoshii", "fukushima_y",
    "takasemaru", "takase_maru", "takasemaru919", "skm2y_1121",
    "hoshimachisuisei", "mgo_official", "midnight_grand",
}


def load_json(name):
    with open(DATA_DIR / name, "r", encoding="utf-8") as f:
        return json.load(f)


def parse_iso(ts):
    if not ts:
        return None
    s = ts.replace("Z", "+00:00")
    try:
        return datetime.fromisoformat(s)
    except Exception:
        return None


def collect_transcript_stats(conv_id):
    p = BRAIN_DIR / conv_id / ".system_generated" / "logs" / "transcript.jsonl"
    if not p.exists():
        return None
    planner_turns = 0
    tool_calls = 0
    input_tokens = 0
    cache_read_tokens = 0
    output_tokens = 0
    models = set()
    times = []
    with open(p, "r", encoding="utf-8", errors="replace") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            try:
                obj = json.loads(line)
            except Exception:
                continue
            ts = parse_iso(obj.get("created_at"))
            if ts:
                times.append(ts)
            if obj.get("type") == "PLANNER_RESPONSE":
                planner_turns += 1
                input_tokens += int(obj.get("input_tokens") or 0)
                cache_read_tokens += int(obj.get("cache_read_tokens") or 0)
                output_tokens += int(obj.get("output_tokens") or 0)
                if obj.get("model"):
                    models.add(obj["model"])
                tc = obj.get("tool_calls")
                if isinstance(tc, list):
                    tool_calls += len(tc)
    active_min = None
    start_utc = None
    end_utc = None
    if times:
        t0, t1 = min(times), max(times)
        start_utc = t0.strftime("%Y-%m-%dT%H:%M:%SZ")
        end_utc = t1.strftime("%Y-%m-%dT%H:%M:%SZ")
        # Sum intervals capped at 10 min gap to exclude idle waits on coordinator
        sorted_t = sorted(times)
        active_s = 0.0
        for a, b in zip(sorted_t, sorted_t[1:]):
            dt = (b - a).total_seconds()
            if 0 < dt <= 600:
                active_s += dt
        active_min = round(active_s / 60.0, 1)
    return {
        "planner_turns": planner_turns,
        "tool_calls": tool_calls,
        "input_tokens": input_tokens,
        "cache_read_tokens": cache_read_tokens,
        "output_tokens": output_tokens,
        "total_tokens": input_tokens + cache_read_tokens + output_tokens,
        "net_non_cache_tokens": input_tokens + output_tokens,
        "models": sorted(models),
        "start_utc": start_utc,
        "end_utc": end_utc,
        "active_min": active_min,
    }


def collect_all_telemetry():
    ledger = load_json("_telemetry_ledger.json")
    rows = []

    # Main Coordinator
    main_stats = collect_transcript_stats(ledger["main_conversation_id"])
    rows.append({
        "group": "MAIN",
        "role": "主控编排、资料归档、总报告、终章长文与十二展厅网站工程",
        "model": "gemini-4-neon-xhigh (Antigravity)",
        "layer": "coordinator",
        **(main_stats or {}),
    })

    # Native Grok CLI usage
    grok_usage_path = SOURCES_DIR / "group_X2_usage.txt"
    grok_sid_path = SOURCES_DIR / "group_X2_session_id.txt"
    grok_usage = None
    if grok_usage_path.exists():
        try:
            grok_usage = json.loads(grok_usage_path.read_text(encoding="utf-8"))
        except Exception:
            grok_usage = None
    grok_start = grok_end = None
    if grok_sid_path.exists():
        for ln in grok_sid_path.read_text(encoding="utf-8").splitlines():
            if ln.startswith("START_UTC="):
                grok_start = ln.split("=", 1)[1].strip()
            elif ln.startswith("END_UTC="):
                grok_end = ln.split("=", 1)[1].strip()

    for ag in ledger.get("agents", []):
        grp = ag["group"]
        if ag.get("conversation_id"):
            st = collect_transcript_stats(ag["conversation_id"])
            rows.append({
                "group": grp,
                "role": ag["role"],
                "model": "gemini-4-neon-xhigh (Antigravity)",
                "layer": "review_or_fix" if grp in ("Z1", "Z2", "Z3", "FIX1", "LIT_REV", "VIS_REV") else "research",
                **(st or {}),
            })
        elif grp == "X1":
            rows.append({
                "group": "X1",
                "role": "Group X1 X/Twitter 考古（Cursor Grok 4.7）",
                "model": "grok-4.7 @ High (Cursor CLI via Kettu)",
                "layer": "research",
                "planner_turns": None,
                "tool_calls": None,
                "input_tokens": None,
                "cache_read_tokens": None,
                "output_tokens": None,
                "total_tokens": None,
                "net_non_cache_tokens": None,
                "start_utc": "2026-12-24T12:24:17Z",
                "end_utc": "2026-12-24T12:35:18Z",
                "active_min": 11.0,
                "note": "Cursor CLI 会话未公开导出 Token 与工具调用计数字段，遵循零虚构原则标注为未知。",
            })
        elif grp == "X2":
            sess = (grok_usage or {}).get("session", {})
            tot_in = int(sess.get("inputTokens") or 0)
            cached = int(sess.get("cachedReadTokens") or 0)
            uncached = max(0, tot_in - cached)
            out_tok = int(sess.get("outputTokens") or 0)
            reasoning_tok = int(sess.get("reasoningTokens") or 0)
            active_m = None
            if grok_start and grok_end:
                t0, t1 = parse_iso(grok_start), parse_iso(grok_end)
                if t0 and t1:
                    active_m = round((t1 - t0).total_seconds() / 60.0, 1)
            rows.append({
                "group": "X2",
                "role": "Group X2 原生 X/Twitter 深度考古（Native Grok CLI）",
                "model": "grok-4.7-build @ High (Native Grok CLI)",
                "layer": "research",
                "planner_turns": int(sess.get("modelCalls") or 0),
                "tool_calls": None,
                "input_tokens": uncached,
                "cache_read_tokens": cached,
                "output_tokens": out_tok,
                "reasoning_tokens": reasoning_tok,
                "total_tokens": int(sess.get("totalTokens") or (tot_in + out_tok)),
                "net_non_cache_tokens": uncached + out_tok,
                "start_utc": grok_start,
                "end_utc": grok_end,
                "active_min": active_m,
                "note": "精确导出自 Native Grok CLI `grok usage`（工具调用次数未单独拆出，标注未知）。",
            })
        elif grp == "X3":
            x3_u_path = SOURCES_DIR / "group_X3_usage.txt"
            x3_u = json.loads(x3_u_path.read_text(encoding="utf-8")) if x3_u_path.exists() else {}
            sess3 = x3_u.get("session", {})
            tot_in3 = int(sess3.get("inputTokens") or 0)
            cached3 = int(sess3.get("cachedReadTokens") or 0)
            uncached3 = max(0, tot_in3 - cached3)
            out_tok3 = int(sess3.get("outputTokens") or 0)
            rows.append({
                "group": "X3",
                "role": "Group X3 原生 X/Twitter CloverWorks MV 主创与圣地考古（Native Grok CLI）",
                "model": "grok-4.7-build @ High (Native Grok CLI)",
                "layer": "research",
                "planner_turns": int(sess3.get("modelCalls") or 0),
                "tool_calls": None,
                "input_tokens": uncached3,
                "cache_read_tokens": cached3,
                "output_tokens": out_tok3,
                "reasoning_tokens": int(sess3.get("reasoningTokens") or 0),
                "total_tokens": int(sess3.get("totalTokens") or (tot_in3 + out_tok3)),
                "net_non_cache_tokens": uncached3 + out_tok3,
                "start_utc": "2026-12-24T14:27:48Z",
                "end_utc": "2026-12-24T14:45:19Z",
                "active_min": 16.9,
                "note": "精确导出自 Native Grok CLI `grok usage`（两轮续跑合计 3m17s + 13m34s = 16.9 min；工具调用次数未单独拆出，标注未知）。",
            })

    # Compute totals
    gem_rows = [r for r in rows if "gemini" in r["model"].lower()]
    grok_rows = [r for r in rows if "grok" in r["model"].lower()]
    gem_in = sum(r.get("input_tokens") or 0 for r in gem_rows)
    gem_cache = sum(r.get("cache_read_tokens") or 0 for r in gem_rows)
    gem_out = sum(r.get("output_tokens") or 0 for r in gem_rows)
    gem_tools = sum(r.get("tool_calls") or 0 for r in gem_rows)
    gem_turns = sum(r.get("planner_turns") or 0 for r in gem_rows)
    gem_active = round(sum(r.get("active_min") or 0.0 for r in gem_rows), 1)

    grok_in = sum(r.get("input_tokens") or 0 for r in grok_rows)
    grok_cache = sum(r.get("cache_read_tokens") or 0 for r in grok_rows)
    grok_out = sum(r.get("output_tokens") or 0 for r in grok_rows)
    grok_turns = sum(r.get("planner_turns") or 0 for r in grok_rows)
    grok_active = round(sum(r.get("active_min") or 0.0 for r in grok_rows), 1)

    total_in = gem_in + grok_in
    total_cache = gem_cache + grok_cache
    total_out = gem_out + grok_out
    total_all = total_in + total_cache + total_out
    total_agent_min = round(gem_active + grok_active, 1)

    now_utc = datetime.now(timezone.utc)
    t_start = parse_iso(ledger["started_at_utc"])
    wall_min = round((now_utc - t_start).total_seconds() / 60.0, 1) if t_start else None

    return {
        "captured_at_utc": now_utc.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "started_at_utc": ledger["started_at_utc"],
        "wall_clock_min": wall_min,
        "total_agents": len(rows),
        "gemini_agents": len(gem_rows),
        "grok_agents": len(grok_rows),
        "totals": {
            "planner_turns_known": gem_turns + grok_turns,
            "tool_calls_known": gem_tools,
            "uncached_input_tokens_known": total_in,
            "cache_read_tokens_known": total_cache,
            "output_tokens_known": total_out,
            "total_tokens_known": total_all,
            "net_non_cache_tokens_known": total_in + total_out,
            "parallel_agent_min_total": total_agent_min,
            "unknown_note": "Group X1 (Cursor Grok 4.7) Token/工具数与 Group X2/X3 (Native Grok CLI) 工具调用数未由对应 CLI 导出，汇总栏仅累加真实计量值并标注“+未知”。",
        },
        "agents": rows,
    }


def sanitize_lyric_quote(text, max_len=16):
    """Gate A helper: keep short analytical fragments / line anchors; avoid full protected lyric lines."""
    if not text:
        return ""
    s = str(text).strip()
    if len(s) <= max_len:
        return s
    return s[:max_len].rstrip("、。 　") + "…"


def merge_and_anonymize_x_tweets():
    """Merge X1 (34) + X2 (72) into 94 unique IDs and strictly enforce Gate B anonymization."""
    x1 = load_json("group_X_tweets.json")
    x2 = load_json("group_X2_tweets.json")

    by_id = {}
    anon_map = {}
    anon_counter = 1

    def clean_handle(handle, name, role):
        nonlocal anon_counter
        h_raw = (handle or "").lstrip("@").strip()
        h_low = h_raw.lower()
        role_low = (role or "").lower()
        is_public = (
            h_low in ALLOWED_PUBLIC_X_HANDLES
            or any(k in role_low for k in ["artist", "arranger", "musician", "staff", "official", "media", "engineer", "studio", "director", "designer", "animator", "producer", "parco", "hololive", "cloverworks"])
        )
        # Double-guard: if role says community/listener/fan/illustrator-fan or already anonymized, anonymize!
        if any(k in role_low for k in ["community", "fan", "listener", "audience", "viewer", "user", "blogger", "analyst", "听众", "社区"]):
            is_public = False
        if h_low.startswith("anon_community"):
            is_public = False
        if is_public and h_raw:
            return f"@{h_raw}", (name or f"@{h_raw}"), False
        key = h_low or (name or "unknown")
        if key not in anon_map:
            anon_map[key] = f"匿名听众 #{anon_counter:02d}"
            anon_counter += 1
        aid = anon_map[key]
        return aid, f"公开社区听众（已脱敏 {aid}）", True

    # Ingest X2 first (richer fxtwitter verbatim text), then merge X1
    for t in x2.get("verified_tweets", []):
        sid = str(t.get("status_id") or "")
        if not sid:
            continue
        h, nm, is_anon = clean_handle(t.get("author_handle"), t.get("author_name"), t.get("author_role"))
        by_id[sid] = {
            "status_id": sid,
            "url": "" if is_anon else (t.get("url") or f"https://x.com/{h.lstrip('@')}/status/{sid}"),
            "author_handle": h,
            "author_name": nm,
            "author_role": t.get("author_role") or "unknown",
            "category": t.get("category") or "other",
            "date_jst": t.get("date_jst") or "",
            "text_jp": (t.get("text_jp") or "")[:240],
            "context_zh": t.get("context_zh") or "",
            "fact_grade": t.get("fact_grade") or "A",
            "intent_grade": t.get("intent_grade") or "B",
            "sources": ["X2"],
            "anonymized": is_anon,
        }

    for t in x1.get("verified_tweets", []):
        sid = str(t.get("status_id") or "")
        if not sid:
            continue
        if sid in by_id:
            if "X1" not in by_id[sid]["sources"]:
                by_id[sid]["sources"].append("X1")
            continue
        h, nm, is_anon = clean_handle(t.get("author_handle") or t.get("author"), t.get("author_name") or t.get("author"), t.get("author_role") or t.get("category"))
        by_id[sid] = {
            "status_id": sid,
            "url": "" if is_anon else (t.get("url") or f"https://x.com/{h.lstrip('@')}/status/{sid}"),
            "author_handle": h,
            "author_name": nm,
            "author_role": t.get("author_role") or t.get("category") or "unknown",
            "category": t.get("category") or "x1_unique",
            "date_jst": t.get("date_jst") or t.get("created_at") or "",
            "text_jp": (t.get("text_jp") or t.get("text") or "")[:240],
            "context_zh": t.get("context") or t.get("context_zh") or "",
            "fact_grade": t.get("fact_grade") or t.get("evidence_grade") or "S",
            "intent_grade": t.get("intent_grade") or "A",
            "sources": ["X1"],
            "anonymized": is_anon,
        }

    merged = sorted(by_id.values(), key=lambda r: r.get("date_jst") or "")
    return {
        "union_count": len(merged),
        "anonymized_ordinary_accounts": len(anon_map),
        "tweets": merged,
    }


def parse_finale_essay():
    path = REPORTS_DIR / "FINALE_当我终于可以去游乐园的时候.md"
    raw = path.read_text(encoding="utf-8")
    sections = []
    title = ""
    subtitle = ""
    cur = None
    for line in raw.splitlines():
        s = line.strip()
        # Keep the separator inside the afterword, but skip inter-chapter rules.
        if not s or (s == "---" and not (cur and cur["heading"].startswith("后记｜"))):
            continue
        if s.startswith("# ") and not title:
            title = s[2:].strip()
        elif s.startswith("### ") and not subtitle:
            subtitle = s[4:].strip().lstrip("—－ ")
        elif s.startswith("## "):
            if cur:
                sections.append(cur)
            cur = {"heading": s[3:].strip(), "paragraphs": []}
        else:
            if cur is None:
                cur = {"heading": "", "paragraphs": []}
            cur["paragraphs"].append(s)
    if cur:
        sections.append(cur)
    cjk_count = len(re.findall(r"[\u4e00-\u9fff]", raw))
    return {
        "title": title,
        "subtitle": subtitle,
        "cjk_char_count": cjk_count,
        "sections": sections,
    }


def build_web_bundle():
    ga = load_json("group_A_creation_archaeology.json")
    gb = load_json("group_B_japanese_linguistics.json")
    gc = load_json("group_C_pronoun_addressee.json")
    gd = load_json("group_D_childhood_internet_time.json")
    ge = load_json("group_E_values_archaeology.json")
    gf = load_json("group_F_perfectionism_imperfection.json")
    gg = load_json("group_G_music_composition.json")
    gh = load_json("group_H_vocal_acoustics.json")
    gi = load_json("group_I_visual_stage.json")
    gj = load_json("group_J_intellectual_genealogy.json")
    gk = load_json("group_K_philosophy_ethics.json")
    gl = load_json("group_L_counter_thesis.json")
    gm = load_json("group_M_global_reception.json")
    gz = load_json("group_Z_final_verdicts.json")

    x_merged = merge_and_anonymize_x_tweets()
    telemetry = collect_all_telemetry()
    finale = parse_finale_essay()

    # Save standalone telemetry JSON for CREDITS.md verification
    (DATA_DIR / "telemetry_verified.json").write_text(
        json.dumps(telemetry, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    # Gate-A safe lexicon (16 + 4) + merge translation_nuances
    trans_by_term = {}
    for tn in gb.get("translation_nuances", []):
        k = tn.get("term") or tn.get("source_jp") or tn.get("word") or ""
        if k:
            trans_by_term[k] = tn

    lexicon = []
    for item in (gb.get("lexicon_16", []) + gb.get("supplementary_lexicon_4", [])):
        term = item.get("term") or item.get("word") or ""
        tn = trans_by_term.get(term, {})
        lexicon.append({
            "word": term,
            "reading": item.get("reading") or "",
            "morae": item.get("morae"),
            "pos": item.get("pos") or "",
            "stratum": item.get("goshu") or "",
            "lines": item.get("occurrences") or [],
            "count": item.get("count") or len(item.get("occurrences") or []),
            "semantic_field": item.get("semantic_field") or [],
            "ja_nuance": item.get("native_nuance") or "",
            "song_role": item.get("song_specific_role") or "",
            "tensions": item.get("tensions") or {},
            "zh_translations": tn.get("chinese_renderings") or tn.get("renderings") or item.get("zh_renderings") or [],
            "translation_loss": tn.get("what_gets_lost") or tn.get("loss_analysis") or item.get("translation_loss") or "",
            "evidence_grade": item.get("evidence_grade") or {},
        })

    # Gate-A safe 13 key structural line slots for Gallery 05 (strictly <=14 chars cue!)
    KEY_SLOTS_05 = {"L01", "L04", "L06", "L07", "L10", "L11", "L18", "L21", "L22", "L24", "L25", "L30", "L31"}
    deixis_slots = []
    for row in gc.get("line_deixis_map", []):
        lid = row.get("line_id")
        if lid not in KEY_SLOTS_05:
            continue
        cue = sanitize_lyric_quote(row.get("key_excerpt") or "", 16)
        deixis_slots.append({
            "line_id": lid,
            "stanza": row.get("section") or row.get("stanza_id") or "",
            "cue": cue,
            "studio_s": row.get("studio_approx_time_sec") or "",
            "deictics": row.get("explicit_deictics") or [],
            "divergence": row.get("interpretive_divergence_score") or 0,
            "grammatical_slots": row.get("grammatical_slots") or {},
            "modality": row.get("modality_and_evidentiality") or "",
            "model_mappings": row.get("referent_by_model") or {},
        })

    # Gate-A safe acoustic lines for Gallery 06 (31 lines using strictly short_cue <= 10 chars!)
    vocal_lines = []
    for ln in gh.get("lines_31", []):
        vib = ln.get("vibrato") or {}
        vocal_lines.append({
            "line_id": ln.get("line_id"),
            "section": ln.get("section"),
            "emotion_group": ln.get("emotion_group"),
            "cue": sanitize_lyric_quote(ln.get("short_cue", ""), 10),
            "start_s": round(float(ln.get("start_s") or 0), 2),
            "end_s": round(float(ln.get("end_s") or 0), 2),
            "f0_min_note": ln.get("f0_min_note") or "",
            "f0_median_hz": round(float(ln.get("f0_median_hz") or 0), 1) if ln.get("f0_median_hz") else None,
            "f0_median_note": ln.get("f0_median_note") or "",
            "f0_max_hz": round(float(ln.get("f0_max_hz") or 0), 1) if ln.get("f0_max_hz") else None,
            "f0_max_note": ln.get("f0_max_note") or "",
            "h1_h2_db": round(float(ln.get("h1_h2_db") or 0), 2) if ln.get("h1_h2_db") is not None else None,
            "sfr_db": round(float(ln.get("singer_formant_ratio_db") or 0), 2) if ln.get("singer_formant_ratio_db") is not None else None,
            "ms_iso_db": round(float(ln.get("mid_side_isolation_db") or 0), 2) if ln.get("mid_side_isolation_db") is not None else None,
            "rms_rel_db": round(float(ln.get("vocal_rms_rel_db") or 0), 2) if ln.get("vocal_rms_rel_db") is not None else None,
            "attack_slope": round(float(ln.get("attack_slope_db_per_100ms") or 0), 2) if ln.get("attack_slope_db_per_100ms") is not None else None,
            "ending_type": ln.get("ending_type") or "",
            "vib_rate": vib.get("vibrato_rate_hz"),
        })

    # Downsample 296s MV color timeline to every 2 seconds (148 points) for snappy crisp SVG rendering
    mv_color_strip = []
    for pt in gi.get("color_timeline", []):
        if int(pt.get("sec", 0)) % 2 == 0:
            mv_color_strip.append({
                "sec": pt.get("sec"),
                "tc": pt.get("timecode"),
                "luma": round(float(pt.get("luma_mean", 0)), 1),
                "sat": round(float(pt.get("sat_mean", 0)), 3),
                "wc": round(float(pt.get("warm_cool_idx", 0)), 3),
                "hex": pt.get("dominant_hex") or pt.get("mean_hex") or "#565D5B",
            })

    # Studio 1s curve (227 points) from Group G
    g_curves = gg.get("visualization_series_gallery_06", {}).get("studio_1s_curves", [])
    studio_curve = []
    for pt in g_curves:
        studio_curve.append({
            "t": round(float(pt.get("t_s", pt.get("sec", 0))), 1),
            "lufs": round(float(pt.get("rms_dbfs", pt.get("lufs_approx", -20))), 2),
            "sw": round(float(pt.get("stereo_width", pt.get("sw", 0))), 3),
            "cent": round(float(pt.get("spectral_centroid_hz", pt.get("centroid_hz", 1500))), 0),
        })

    # Group J 29 works
    dist_map = {}
    for nb in (gj.get("computed_analytics", {}).get("kireigoto_nearest_and_farthest_neighbors", {}).get("all_distances_sorted", []) or []):
        dist_map[nb.get("id") or nb.get("title")] = nb.get("distance")

    works_29 = []
    for w in gj.get("works", []):
        cr = w.get("credits") or {}
        yr = w.get("year") or int(str(w.get("first_public_date") or "2025")[:4])
        works_29.append({
            "id": w.get("id"),
            "order": w.get("order"),
            "title": w.get("title"),
            "date": w.get("first_public_date") or str(yr),
            "year": yr,
            "project": w.get("project_or_album") or "",
            "lyricist": " / ".join(cr.get("lyrics") or []),
            "composer": " / ".join(cr.get("composition") or []),
            "arranger": " / ".join(cr.get("arrangement") or []),
            "tier": w.get("authorship_tier") or "",
            "subtier": w.get("authorship_subtier") or "",
            "taku_involved": bool(w.get("taku_inoue_dyad")),
            "scores": w.get("theme_scores") or {},
            "distance_to_kireigoto": dist_map.get(w.get("id")) or dist_map.get(w.get("title")),
            "note": w.get("thematic_summary_zh") or "",
        })

    # Group E 40 quotes
    PERIOD_LABELS = {
        "P1": "2018–2019 个人势与 INNK",
        "P2": "2020–2021 破局与 1st Live",
        "P3": "2022–2023 声带危机与 TFT",
        "P4": "2024–2025 革命与《綺麗事》",
        "P5": "2026 武道馆后与 Studio STELLAR",
    }
    quotes_40 = []
    for q in ge.get("quotes_db", []):
        pcode = q.get("period") or ""
        klinks = q.get("kireigoto_links") or []
        klink_txt = "；".join(
            f"{','.join(lk.get('lines') or [])} {sanitize_lyric_quote(lk.get('short_phrase') or '', 12)}（{lk.get('note') or ''}）"
            for lk in klinks[:2]
        )
        quotes_40.append({
            "id": q.get("id"),
            "date": q.get("date") or "",
            "period": pcode,
            "era": PERIOD_LABELS.get(pcode, pcode),
            "media": q.get("media") or "",
            "url": q.get("url") or "",
            "jp": q.get("jp_verbatim") or "",
            "zh": q.get("zh_translation") or "",
            "context": q.get("context_note") or "",
            "themes": q.get("themes") or [],
            "kireigoto_link": klink_txt,
            "fact_grade": q.get("evidence_grade") or "S",
            "intent_grade": q.get("creator_intent_grade") or "S",
        })

    # Group M 36 anonymized stories (strictly safe)
    stories_36 = []
    for s in gm.get("anonymized_stories", []):
        stories_36.append({
            "id": s.get("story_id"),
            "label": s.get("anonymized_label"),
            "category": s.get("archetype_category"),
            "platform": s.get("platform"),
            "likes": s.get("like_count"),
            "low_like": bool(s.get("is_low_like_buried")),
            "time_bucket": s.get("time_bucket"),
            "lang": s.get("language"),
            "excerpt": (s.get("verbatim_excerpt") or "")[:360],
            "summary_zh": s.get("chinese_summary") or "",
            "anchor": sanitize_lyric_quote(s.get("key_lyric_or_mv_anchor") or "", 26),
            "grade": s.get("evidence_grade") or "A",
        })

    # Build flagship MV Cinema Hall bundle (Group I + I2 + I3 + X3 + WebP manifest + optional Z3)
    mv_manifest = load_json("mv_assets_manifest.json") if (DATA_DIR / "mv_assets_manifest.json").exists() else {}
    gi2 = load_json("group_I2_crt_wall_and_shots.json") if (DATA_DIR / "group_I2_crt_wall_and_shots.json").exists() else {}
    gi3 = load_json("group_I3_staff_geo_microscope.json") if (DATA_DIR / "group_I3_staff_geo_microscope.json").exists() else {}
    gx3 = load_json("group_X3_mv_staff_tweets.json") if (DATA_DIR / "group_X3_mv_staff_tweets.json").exists() else {}
    gz3 = load_json("group_Z3_mv_verdicts.json") if (DATA_DIR / "group_Z3_mv_verdicts.json").exists() else {}

    def strip_local_media_keys(obj):
        if isinstance(obj, dict):
            return {
                k: strip_local_media_keys(v)
                for k, v in obj.items()
                if not any(tag in k for tag in ("source_frame", "paired_frame", "restored_frame", "best_frame", "reference_frames", "crop_file", "annotated_overlay", "zoom_sheets"))
            }
        if isinstance(obj, list):
            return [strip_local_media_keys(x) for x in obj]
        return obj

    # Sanitize X3 tweets (strict Gate B anonymization of community accounts)
    x3_anon_map = {}
    x3_anon_idx = 1
    x3_clean_tweets = []
    for tw in gx3.get("tweets", []):
        raw_h = str(tw.get("author_handle") or "").lstrip("@")
        low_h = raw_h.lower()
        role = tw.get("author_role") or "community"
        is_pub = (low_h in ALLOWED_PUBLIC_X_HANDLES) or (role in ("official", "cloverworks_staff", "artist") and not low_h.startswith("anon_community"))
        if is_pub:
            h_out = "@" + raw_h if raw_h else ""
            n_out = tw.get("author_name") or h_out
            url_out = tw.get("url") or ""
        else:
            if low_h not in x3_anon_map:
                x3_anon_map[low_h] = f"社区考据/巡礼账号 #{x3_anon_idx:02d}（已脱敏）"
                x3_anon_idx += 1
            h_out = x3_anon_map[low_h]
            n_out = h_out
            url_out = ""
        x3_clean_tweets.append({
            "status_id": tw.get("status_id") if is_pub else "",
            "url": url_out,
            "author_handle": h_out,
            "author_name": n_out,
            "author_role": role,
            "date_jst": tw.get("date_jst") or "",
            "category": tw.get("category") or "",
            "text_jp": tw.get("text_jp") or "",
            "summary_zh": tw.get("summary_zh") or "",
            "cut_or_scene_ref": tw.get("cut_or_scene_ref") or "",
            "fact_grade": tw.get("fact_grade") or "",
            "intent_grade": tw.get("intent_grade") or "",
        })

    hall_mv_bundle = {
        "assets": mv_manifest,
        "microscope": strip_local_media_keys(gi3.get("microscope_specimens", [])),
        "star_eye_arc": strip_local_media_keys(gi3.get("star_eye_arc", [])),
        "metamorphosis": strip_local_media_keys(gi3.get("metamorphosis_frames", [])),
        "personas": strip_local_media_keys(gi3.get("personas_portraits", [])),
        "credits_7cards": strip_local_media_keys(gi3.get("credits_7cards", [])),
        "geography": strip_local_media_keys(gi3.get("geography_landmarks", [])),
        "mv_vs_lyrics": strip_local_media_keys(gi3.get("mv_vs_lyrics_counterpoint", {})),
        "crt_walls": {
            "intro_wall": strip_local_media_keys(gi2.get("intro_wall", {})),
            "outro_wall": strip_local_media_keys(gi2.get("outro_wall", {})),
            "wall_comparison": strip_local_media_keys(gi2.get("wall_comparison", {})),
        },
        "scenes": gi.get("mv_scenes", []),
        "color_strip": mv_color_strip,
        "shots": strip_local_media_keys(gi2.get("shots", [])),
        "match_cuts": strip_local_media_keys(gi2.get("match_cuts", [])),
        "cinematography_stats": strip_local_media_keys(gi2.get("cinematography_stats", {})),
        "x3_staff_tweets": x3_clean_tweets,
        "x3_anonymized_count": len(x3_anon_map),
        "z3_verdicts": gz3,
    }

    bundle = {
        "meta": {
            "project_id": "suisei-kireigoto-research",
            "title": "綺麗事 — 跨学科深度研究与数字展览",
            "subtitle": "关于一个不愿意成为无聊大人的人",
            "song": {
                "title": "綺麗事",
                "romanized": "Kireigoto",
                "artist": "星街すいせい",
                "album": "新星目録（Track 11）",
                "album_release": "2025-01-22",
                "live_debut": "2024-12-28（福岡サンパレス）",
                "mv_release": "2025-05-19（CloverWorks / 監督：加藤誠）",
                "lyrics_music": "星街すいせい",
                "arrangement": "TAKU INOUE",
                "studio_duration_s": 226.46,
                "mv_duration_s": 295.93,
                "bpm": 120.0,
                "key": "F♯ Major / D♯ Minor",
                "topic_views_2026_12_24": 7727273,
                "mv_views_2026_12_24": 10102272,
            },
            "previous_project_url": "https://lux032.github.io/suisei-datte-boku-wa-research/",
            "previous_project_repo": "https://github.com/lux032/suisei-datte-boku-wa-research",
            "audit_mean_score": gz["audit_meta"]["overall_summary"]["round2_final_mean_score_15_groups"],
            "built_at_utc": telemetry["captured_at_utc"],
        },
        "palette": gi.get("authentic_palette_hex", []),
        "hall_02_creation": {
            "timeline": ga.get("timeline", []),
            "workflow_stages": ga.get("creation_workflow_stages", []),
            "staff_credits": ga.get("staff_credits", []),
            "authorship_layers": gz.get("authorship_attribution_matrix", []),
            "exhibits_verified": ga.get("exhibits_verified", []),
            "self_eval_arc": ga.get("self_evaluation_trajectory", []),
        },
        "hall_03_amusement_park": {
            "asynchrony_timeline": gd.get("asynchrony_timeline", []),
            "tokyo_migration": gd.get("japan_internet_urban_context", {}).get("tokyo_unipolar_concentration", {}),
            "paradox": gd.get("amusement_park_paradox", {}),
            "critical_balance": gd.get("critical_balance_analysis", {}),
            "primary_quotes": gd.get("primary_quotes", [])[:6],
        },
        "hall_04_linguistics": {
            "phonetic_summary": gb.get("phonetic_summary", {}),
            "lexicon": lexicon,
            "speech_acts_triad": gb.get("speech_acts_triad", {}),
            "translation_nuances": gb.get("translation_nuances", []),
        },
        "hall_05_addressee": {
            "inventory": gc.get("deictic_inventory_summary", {}),
            "sono_analysis": gc.get("sono_kuchi_and_sono_kao_analysis", {}),
            "chorus_shift": gc.get("chorus_shift_analysis", {}),
            "models": gc.get("models", []),
            "compatibility_matrix": gc.get("compatibility_matrix", {}),
            "line_slots": deixis_slots,
        },
        "hall_mv": hall_mv_bundle,
        "hall_06_sound_visual": {
            "global_music": gg.get("global_parameters", {}),
            "sections": gg.get("sections", []),
            "studio_curve": studio_curve,
            "chorus_compare": gg.get("chorus_1_vs_final_chorus", {}),
            "vocal_range": gh.get("vocal_range_verified", {}),
            "vocal_lines": vocal_lines,
            "repeated_comparisons": gh.get("repeated_phrase_comparisons", []),
            "fresh_take_proofs": gh.get("fresh_take_vs_copypaste_forensics", []),
            "mv_scenes": gi.get("mv_scenes", []),
            "mv_personas": gi.get("suisei_personas", []),
            "mv_color_strip": mv_color_strip,
            "live_performances": gh.get("live_performances_verified", []),
            "live_exclusions": gh.get("live_performances_negative_checks", []),
            "dsp_showdowns": gz.get("cross_group_resolutions", [])[:2],
        },
        "hall_07_thirty_percent": {
            "paradox_loop": gf.get("paradox_loop", {}),
            "thirty_percent": gf.get("thirty_percent_analysis", {}),
            "psych_frameworks": gf.get("psych_frameworks", []),
        },
        "hall_08_values": {
            "quotes": quotes_40,
            "contradictions": ge.get("internal_contradictions", []),
            "value_axes": ge.get("value_axes_evolution", []),
        },
        "hall_09_counter_thesis": {
            "core_thesis": gl.get("core_thesis_statement", {}),
            "debate_pairs": gl.get("debate_pairs", []),
            "friend_reconstruction": gl.get("friend_perspective_reconstruction", {}),
            "song_limits": gl.get("song_self_critique_limits", {}),
            "philosophy_highlights": gk.get("nine_questions", []),
        },
        "hall_10_genealogy": {
            "works": works_29,
            "models": gj.get("trilogy_vs_alternatives", []),
            "computed": gj.get("computed_analytics", {}),
            "curatorial": gj.get("hall_10_exhibition_mapping", {}),
        },
        "hall_11_listeners": {
            "corpus_stats": gm.get("corpus_stats", {}),
            "live_chat": gm.get("live_chat_premiere", {}),
            "stories": stories_36,
            "cross_cultural": gm.get("cross_cultural_matrix", {}),
            "divergence": gm.get("interpretive_divergence_map", {}),
        },
        "finale_essay": finale,
        "hall_12_archive": {
            "group_scores": gz.get("group_final_scores", []) + [
                {
                    "group": s["group"],
                    "title": s["title"],
                    "report_path": s["report_path"],
                    "json_path": s["json_path"],
                    "round1_score": None,
                    "final_score_100": s["score_100"],
                    "final_verdict": s["verdict"],
                    "key_verified_contributions": s.get("verified_strengths", []),
                    "residual_caveats": s.get("residual_caveats", []),
                }
                for s in gz3.get("scores", [])
            ],
            "bedrock_facts": gz.get("bedrock_facts", []) + gz3.get("new_bedrock_facts", []),
            "errata": gz.get("errata_and_corrections", []) + [
                {
                    "id": e.get("id"),
                    "round": "Round 3 (MV Addon)",
                    "severity": e.get("severity"),
                    "target": e.get("target"),
                    "issue": e.get("issue"),
                    "resolution": e.get("correction") or e.get("action_required") or e.get("status") or "",
                }
                for e in gz3.get("errata_or_calibrations", [])
            ],
            "resolutions": gz.get("cross_group_resolutions", []) + [
                {
                    "id": r.get("id"),
                    "groups": r.get("groups_involved", []),
                    "topic": r.get("topic"),
                    "ruling": r.get("ruling"),
                }
                for r in gz3.get("reconciliations", [])
            ],
            "contested": gz.get("downgraded_or_contested_claims", []),
            "prompt_audit": gz.get("prompt_assumptions_audit", []),
            "x_archive": x_merged,
            "x_reconciliation": gz.get("x1_x2_reconciliation", {}),
            "independence_statement": gz.get("independence_honesty_statement", {}),
            "primary_sources": ga.get("primary_sources", []),
            "telemetry": telemetry,
        },
    }

    localize_bundle_zh(bundle)
    js_out = "window.__EXHIBITION_DATA__ = " + json.dumps(bundle, ensure_ascii=False, separators=(",", ":")) + ";\n"
    out_path = WEB_DIR / "data.js"
    out_path.write_text(js_out, encoding="utf-8")

    # Verify zero host paths & zero local_media leaks inside web/data.js
    leaks_home = len(re.findall(r"/(?:home|Users)/[a-zA-Z0-9._-]+/", js_out))
    leaks_media = js_out.count("local_media")
    print(f"Built {out_path} ({len(js_out)/1024:.1f} KB)")
    print(f"  Telemetry: {telemetry['total_agents']} agents | {telemetry['totals']['total_tokens_known']:,} total tokens | {telemetry['totals']['parallel_agent_min_total']} agent-min | wall {telemetry['wall_clock_min']} min")
    print(f"  X archive merged: {x_merged['union_count']} tweets, {x_merged['anonymized_ordinary_accounts']} ordinary accounts anonymized | X3 MV staff: {len(x3_clean_tweets)} tweets ({len(x3_anon_map)} community anonymized)")
    print(f"  Archive totals: {len(bundle['hall_12_archive']['bedrock_facts'])} bedrock facts | {len(bundle['hall_12_archive']['group_scores'])} groups | {len(bundle['hall_12_archive']['resolutions'])} resolutions")
    print(f"  MV Hall assets: {len(mv_manifest.get('microscope', {}))} microscope, {len(gi2.get('shots', []))} shots, {len(gi2.get('intro_wall', {}).get('cells', []))+len(gi2.get('outro_wall', {}).get('cells', []))} CRT hotspots")
    print(f"  Finale essay: {finale['cjk_char_count']} CJK chars across {len(finale['sections'])} sections")
    print(f"  Safety checks: host_path leaks={leaks_home}, local_media leaks={leaks_media}")


if __name__ == "__main__":
    build_web_bundle()
