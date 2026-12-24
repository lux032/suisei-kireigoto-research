#!/usr/bin/env python3
"""
Group B: Japanese Linguistics & Close Reading — Reproducible Phonetics, Mora,
Orthography, Lexical Stratum, and Acoustic Phrasing Analysis Script.

Reads:
  - local_media/utanet_366918_verified.txt (local verified Uta-Net 366918 text;
    never reproduced in full in outputs to honor copyright boundaries)
  - local_media/topic_studio_48k_24bit.wav (48kHz 24-bit studio master)

Outputs:
  - Prints comprehensive statistics summary to stdout (copyright-safe: line IDs,
    phonetic/mora metrics, counts, and short tokens only)
  - Saves machine-readable raw stats to data/group_B_phonetics_raw.json
"""

from __future__ import annotations

import json
import math
import re
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any

import librosa
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

ROOT = Path(__file__).resolve().parent.parent
LYRICS_PATH = ROOT / "local_media" / "utanet_366918_verified.txt"
AUDIO_PATH = ROOT / "local_media" / "topic_studio_48k_24bit.wav"
OUT_RAW_JSON = ROOT / "data" / "group_B_phonetics_raw.json"

# Lexical reading table (individual words/morphemes only; no full lyric lines).
# Longest-match-first replacement ensures unambiguous standard readings.
LEXICON_READINGS: dict[str, str] = {
    "綺麗事": "きれいごと",
    "綺麗": "きれい",
    "諦めている": "あきらめている",
    "諦め": "あきらめ",
    "塗り重ねて": "ぬりかさねて",
    "転げ落ちる": "ころげおちる",
    "寄り添い合う": "よりそいあう",
    "嘲け笑う": "あざけわらう",
    "言い返す": "いいかえす",
    "苦しめる": "くるしめる",
    "曇らせる": "くもらせる",
    "縛られた": "しばられた",
    "笑ってる": "わらってる",
    "分かって": "わかって",
    "伝わら": "つたわら",
    "欲張って": "よくばって",
    "間違えて": "まちがえて",
    "選べずに": "えらべずに",
    "言えない": "いえない",
    "見えなく": "みえなく",
    "生き方": "いきかた",
    "生きて": "いきて",
    "求めて": "もとめて",
    "強がる": "つよがる",
    "隠して": "かくして",
    "増して": "まして",
    "紡ぎ": "つむぎ",
    "恨んだ": "うらんだ",
    "歌おう": "うたおう",
    "歌う": "うたう",
    "不完全": "ふかんぜん",
    "狡猾": "こうかつ",
    "潔癖": "けっぺき",
    "思考": "しこう",
    "散々": "さんざん",
    "自分": "じぶん",
    "意味": "いみ",
    "同じ": "おなじ",
    "日々": "ひび",
    "唇": "くちびる",
    "噛む": "かむ",
    "素振り": "そぶり",
    "嫌い": "きらい",
    "完璧": "かんぺき",
    "言葉": "ことば",
    "今日": "きょう",
    "本音": "ほんね",
    "日常": "にちじょう",
    "理想": "りそう",
    "痛み": "いたみ",
    "虚勢": "きょせい",
    "衝動": "しょうどう",
    "本当": "ほんとう",
    "吐く": "はく",
    "張る": "はる",
    "合う": "あう",
    "口": "くち",
    "君": "きみ",
    "事": "こと",
    "奥": "おく",
    "今": "いま",
    "歌": "うた",
    "顔": "かお",
    "僕": "ぼく",
    "声": "こえ",
    "朝": "あさ",
}

# Katakana -> Hiragana helper (keeping prolonged sound mark ー as ー)
def kata_to_hira(text: str) -> str:
    out = []
    for ch in text:
        code = ord(ch)
        if 0x30A1 <= code <= 0x30F6:
            out.append(chr(code - 0x60))
        else:
            out.append(ch)
    return "".join(out)


def is_kanji(ch: str) -> bool:
    code = ord(ch)
    return (0x4E00 <= code <= 0x9FFF) or ch == "々"


def is_hiragana(ch: str) -> bool:
    code = ord(ch)
    return 0x3041 <= code <= 0x3096


def is_katakana(ch: str) -> bool:
    code = ord(ch)
    return (0x30A1 <= code <= 0x30FA) or ch == "ー"


def convert_line_to_phonetic_kana(line: str) -> str:
    """Convert a lyric line to pure hiragana (+ ー for katakana choon),
    normalizing topic particle は in に+は -> わ and object particle を -> お
    ONLY in the phonetic stream (returned separately from orthographic kana)."""
    s = line
    # Longest-match lexical replacement
    for k in sorted(LEXICON_READINGS.keys(), key=len, reverse=True):
        s = s.replace(k, LEXICON_READINGS[k])
    # Convert katakana (e.g. カラーフィルター) to hiragana while preserving ー
    s = kata_to_hira(s)
    # Strip punctuation and whitespace for kana stream
    kana_only = re.sub(r"[　 、。「」]", "", s)
    # Assert no kanji remain
    leftover = [c for c in kana_only if is_kanji(c)]
    if leftover:
        raise ValueError(f"Unconverted kanji found: {leftover} in {kana_only}")
    return kana_only


SMALL_KANA = set("ゃゅょぁぃぅぇぉ")


def split_morae(kana: str) -> list[str]:
    """Split hiragana (+ ー) string into exact Japanese morae (digraph yoon/gairaion = 1 mora)."""
    morae: list[str] = []
    for ch in kana:
        if ch in SMALL_KANA and morae:
            morae[-1] += ch
        else:
            morae.append(ch)
    return morae


# Phonological mapping: mora -> (consonant_ipa_label, consonant_class, vowel)
# consonant_class in: plosive_vl, plosive_vd, affricate_vl, fricative_vl,
# fricative_vd, nasal, flap, approximant, zero, sokuon, hatsuon, choon
MORA_TABLE: dict[str, tuple[str, str, str]] = {
    # Vowels (zero onset)
    "あ": ("", "zero", "a"), "い": ("", "zero", "i"), "う": ("", "zero", "u"),
    "え": ("", "zero", "e"), "お": ("", "zero", "o"), "を": ("", "zero", "o"),
    # K-row (voiceless velar plosive)
    "か": ("k", "plosive_vl", "a"), "き": ("k", "plosive_vl", "i"),
    "く": ("k", "plosive_vl", "u"), "け": ("k", "plosive_vl", "e"),
    "こ": ("k", "plosive_vl", "o"),
    "きゃ": ("kj", "plosive_vl", "a"), "きゅ": ("kj", "plosive_vl", "u"),
    "きょ": ("kj", "plosive_vl", "o"),
    # G-row (voiced velar plosive)
    "が": ("g", "plosive_vd", "a"), "ぎ": ("g", "plosive_vd", "i"),
    "ぐ": ("g", "plosive_vd", "u"), "げ": ("g", "plosive_vd", "e"),
    "ご": ("g", "plosive_vd", "o"),
    # S-row (voiceless alveolar/alveolo-palatal fricatives)
    "さ": ("s", "fricative_vl", "a"), "し": ("ɕ", "fricative_vl", "i"),
    "す": ("s", "fricative_vl", "u"), "せ": ("s", "fricative_vl", "e"),
    "そ": ("s", "fricative_vl", "o"),
    "しゃ": ("ɕ", "fricative_vl", "a"), "しゅ": ("ɕ", "fricative_vl", "u"),
    "しょ": ("ɕ", "fricative_vl", "o"),
    # Z-row (voiced fricative/affricate z/dz/ʑ/dʑ)
    "ざ": ("z", "fricative_vd", "a"), "じ": ("ʑ", "fricative_vd", "i"),
    "ず": ("z", "fricative_vd", "u"), "ぜ": ("z", "fricative_vd", "e"),
    "ぞ": ("z", "fricative_vd", "o"),
    "じゃ": ("ʑ", "fricative_vd", "a"), "じゅ": ("ʑ", "fricative_vd", "u"),
    "じょ": ("ʑ", "fricative_vd", "o"),
    # T-row (voiceless plosives t & affricates tɕ/ts)
    "た": ("t", "plosive_vl", "a"), "ち": ("tɕ", "affricate_vl", "i"),
    "つ": ("ts", "affricate_vl", "u"), "て": ("t", "plosive_vl", "e"),
    "と": ("t", "plosive_vl", "o"),
    # D-row (voiced alveolar plosive)
    "だ": ("d", "plosive_vd", "a"), "で": ("d", "plosive_vd", "e"),
    "ど": ("d", "plosive_vd", "o"),
    # N-row (nasal)
    "な": ("n", "nasal", "a"), "に": ("ɲ", "nasal", "i"),
    "ぬ": ("n", "nasal", "u"), "ね": ("n", "nasal", "e"),
    "の": ("n", "nasal", "o"),
    # H-row (glottal/palatal/bilabial voiceless fricatives)
    "は": ("h", "fricative_vl", "a"), "ひ": ("ç", "fricative_vl", "i"),
    "ふ": ("ɸ", "fricative_vl", "u"), "へ": ("h", "fricative_vl", "e"),
    "ほ": ("h", "fricative_vl", "o"),
    "ふぃ": ("ɸ", "fricative_vl", "i"),
    # B-row (voiced bilabial plosive)
    "ば": ("b", "plosive_vd", "a"), "び": ("b", "plosive_vd", "i"),
    "ぶ": ("b", "plosive_vd", "u"), "べ": ("b", "plosive_vd", "e"),
    "ぼ": ("b", "plosive_vd", "o"),
    # P-row (voiceless bilabial plosive)
    "ぱ": ("p", "plosive_vl", "a"), "ぴ": ("p", "plosive_vl", "i"),
    "ぷ": ("p", "plosive_vl", "u"), "ぺ": ("p", "plosive_vl", "e"),
    "ぽ": ("p", "plosive_vl", "o"),
    # M-row (bilabial nasal)
    "ま": ("m", "nasal", "a"), "み": ("m", "nasal", "i"),
    "む": ("m", "nasal", "u"), "め": ("m", "nasal", "e"),
    "も": ("m", "nasal", "o"),
    # Y-row (palatal approximant)
    "や": ("j", "approximant", "a"), "ゆ": ("j", "approximant", "u"),
    "よ": ("j", "approximant", "o"),
    # R-row (alveolar flap)
    "ら": ("ɾ", "flap", "a"), "り": ("ɾ", "flap", "i"),
    "る": ("ɾ", "flap", "u"), "れ": ("ɾ", "flap", "e"),
    "ろ": ("ɾ", "flap", "o"),
    # W-row (labio-velar approximant)
    "わ": ("w", "approximant", "a"),
    # Special morae
    "っ": ("Q", "sokuon", "Q"),
    "ん": ("N", "hatsuon", "N"),
    "ー": ("R", "choon", "R"),
}


def analyze_morae(kana: str, has_topic_wa: bool = False) -> dict[str, Any]:
    """Phonological analysis of a kana string."""
    # Topic particle は in にちじょうには -> phonetically わ
    phon_kana = kana.replace("にちじょうには", "にちじょうにわ") if has_topic_wa else kana
    morae = split_morae(phon_kana)
    vowels = Counter()
    c_classes = Counter()
    c_ipas = Counter()
    vowel_seq = []

    prev_vowel = None
    for m in morae:
        if m not in MORA_TABLE:
            raise ValueError(f"Unknown mora: {m!r} in {phon_kana}")
        ipa, ccls, v = MORA_TABLE[m]
        c_classes[ccls] += 1
        if ipa:
            c_ipas[ipa] += 1
        if v == "R" and prev_vowel:
            # Count ー both as special mora R and record its vocalic quality separately
            vowels["R"] += 1
            vowel_seq.append(f"R({prev_vowel})")
        else:
            vowels[v] += 1
            vowel_seq.append(v)
            if v in ("a", "i", "u", "e", "o"):
                prev_vowel = v

    n = len(morae)
    plosive_total = c_classes["plosive_vl"] + c_classes["plosive_vd"]
    fricative_total = c_classes["fricative_vl"] + c_classes["fricative_vd"]
    affricate_total = c_classes["affricate_vl"]
    obstruent_total = plosive_total + fricative_total + affricate_total
    sokuon = c_classes["sokuon"]
    hatsuon = c_classes["hatsuon"]
    choon = c_classes["choon"]

    # Detect /p/ specifically
    p_count = c_ipas["p"]

    return {
        "mora_count": n,
        "vowels": dict(vowels),
        "vowel_skeleton": "-".join(vowel_seq),
        "consonant_classes": dict(c_classes),
        "consonant_ipas": dict(c_ipas),
        "plosive_count": plosive_total,
        "plosive_vl_count": c_classes["plosive_vl"],
        "plosive_vd_count": c_classes["plosive_vd"],
        "fricative_count": fricative_total,
        "affricate_count": affricate_total,
        "obstruent_ratio": round(obstruent_total / n, 4) if n else 0.0,
        "sokuon_count": sokuon,
        "sokuon_density": round(sokuon / n, 4) if n else 0.0,
        "hatsuon_count": hatsuon,
        "hatsuon_density": round(hatsuon / n, 4) if n else 0.0,
        "choon_count": choon,
        "bilabial_p_count": p_count,
    }


def analyze_orthography(line: str) -> dict[str, Any]:
    kanji = sum(1 for c in line if is_kanji(c))
    hira = sum(1 for c in line if is_hiragana(c))
    kata = sum(1 for c in line if is_katakana(c))
    punct_space = len(line) - kanji - hira - kata
    lexical_chars = kanji + hira + kata
    specials = [c for c in line if c in "　 、。「」ー"]
    return {
        "total_chars": len(line),
        "lexical_chars": lexical_chars,
        "kanji": kanji,
        "hiragana": hira,
        "katakana": kata,
        "punct_space": punct_space,
        "kanji_ratio": round(kanji / lexical_chars, 4) if lexical_chars else 0.0,
        "hiragana_ratio": round(hira / lexical_chars, 4) if lexical_chars else 0.0,
        "katakana_ratio": round(kata / lexical_chars, 4) if lexical_chars else 0.0,
        "special_marks": specials,
    }


# Content-word lexical stratum audit (語種: 和語 / 漢語 / 外来語 / 混種語)
# Manually verified Japanese morphological taxonomy for content words occurring in L01-L31.
CONTENT_LEXICON_STRATA: list[tuple[str, str, str]] = [
    # (lemma/surface, stratum, pos)
    ("綺麗事", "konshugo", "noun"),       # 綺麗(漢) + 事(和)
    ("吐く", "wago", "verb"),
    ("口", "wago", "noun"),
    ("君", "wago", "pronoun"),
    ("事", "wago", "noun"),
    ("苦しめる", "wago", "verb"),
    ("同じ", "wago", "adj"),
    ("日々", "wago", "noun"),             # ひび (kun'yomi reduplication)
    ("意味", "kango", "noun"),
    ("求める", "wago", "verb"),
    ("寄り添い合う", "wago", "verb"),
    ("ひしめき合う", "wago", "verb"),
    ("カラーフィルター", "gairaigo", "noun"),
    ("奥", "wago", "noun"),
    ("笑う", "wago", "verb"),
    ("散々", "kango", "adv"),
    ("恨む", "wago", "verb"),
    ("狡猾", "kango", "na_adj"),
    ("今", "wago", "noun"),
    ("自分", "kango", "pronoun"),
    ("生き方", "wago", "noun"),
    ("潔癖", "kango", "na_adj"),
    ("思考", "kango", "noun"),
    ("縛る", "wago", "verb"),
    ("強がる", "wago", "verb"),
    ("唇", "wago", "noun"),
    ("噛む", "wago", "verb"),
    ("分かる", "wago", "verb"),
    ("素振り", "wago", "noun"),
    ("嫌い", "wago", "na_adj"),
    ("歌", "wago", "noun"),
    ("歌う", "wago", "verb"),
    ("諦める", "wago", "verb"),
    ("顔", "wago", "noun"),
    ("僕", "kango", "pronoun"),           # 僕 (ぼく, Sino-Japanese origin pronoun)
    ("曇らせる", "wago", "verb"),
    ("声", "wago", "noun"),
    ("伝わる", "wago", "verb"),
    ("完璧", "kango", "na_adj"),
    ("言葉", "wago", "noun"),
    ("紡ぐ", "wago", "verb"),
    ("欲張る", "konshugo", "verb"),       # 欲(漢・音読 よく) + 張る(和・訓読 はる) = 混種語動詞 (Round 1 ERR-06 fix)
    ("間違える", "wago", "verb"),
    ("今日", "wago", "noun"),             # きょう (熟字訓 -> wago reading)
    ("転げ落ちる", "wago", "verb"),
    ("不完全", "kango", "na_adj"),
    ("朝", "wago", "noun"),
    ("本音", "konshugo", "noun"),         # 本(漢) + 音(ね, 和) = 重箱読み混種語!
    ("言う", "wago", "verb"),
    ("日常", "kango", "noun"),
    ("理想", "kango", "noun"),
    ("嘲け笑う", "wago", "verb"),
    ("言い返す", "wago", "verb"),
    ("選ぶ", "wago", "verb"),
    ("増す", "wago", "verb"),
    ("痛み", "wago", "noun"),
    ("虚勢", "kango", "noun"),
    ("張る", "wago", "verb"),
    ("衝動", "kango", "noun"),
    ("隠す", "wago", "verb"),
    ("綺麗", "kango", "na_adj"),
    ("生きる", "wago", "verb"),
    ("塗り重ねる", "wago", "verb"),
    ("本当", "kango", "noun"),
    ("見える", "wago", "verb"),
]


def analyze_audio() -> dict[str, Any]:
    """Reproducible acoustic measurements on topic_studio_48k_24bit.wav."""
    y, sr = sf.read(str(AUDIO_PATH))
    duration_sec = len(y) / sr
    mid = (y[:, 0] + y[:, 1]) / 2.0
    side = (y[:, 0] - y[:, 1]) / 2.0

    # Tempo verification via onset autocorrelation
    y22 = librosa.resample(mid, orig_sr=sr, target_sr=22050)
    oenv = librosa.onset.onset_strength(y=y22, sr=22050, hop_length=256)
    ac = librosa.autocorrelate(oenv, max_size=int(22050 / 256 * 3))
    fps = 22050 / 256
    bpm_scores = {}
    for bpm in range(116, 125):
        lag1 = int(round(fps * 60.0 / bpm))
        lag2 = int(round(fps * 120.0 / bpm))
        bpm_scores[bpm] = {
            "ac1": round(float(ac[lag1] / ac[0]), 4),
            "ac2": round(float(ac[lag2] / ac[0]), 4),
        }
    best_bpm = max(bpm_scores.keys(), key=lambda b: bpm_scores[b]["ac1"] + bpm_scores[b]["ac2"])

    # Vocal-band Mid/Side energy envelope
    sos_v = butter(4, [250, 3800], btype="band", fs=sr, output="sos")
    mid_v = sosfilt(sos_v, mid)
    side_v = sosfilt(sos_v, side)
    sos_hi = butter(4, [4500, 11000], btype="band", fs=sr, output="sos")
    mid_hi = sosfilt(sos_hi, mid)

    def window_stats(t0: float, t1: float) -> dict[str, float]:
        s0, s1 = int(t0 * sr), int(t1 * sr)
        rm = float(np.sqrt(np.mean(mid_v[s0:s1] ** 2)))
        rs = float(np.sqrt(np.mean(side_v[s0:s1] ** 2)))
        rhi = float(np.sqrt(np.mean(mid_hi[s0:s1] ** 2)))
        return {
            "mid_v_db": round(20 * math.log10(rm + 1e-9), 2),
            "mid_hi_db": round(20 * math.log10(rhi + 1e-9), 2),
            "ms_ratio": round(rm / (rs + 1e-6), 2),
        }

    # Intro L01 fine voiced segmentation via pyin
    seg_intro = librosa.resample(mid[: int(5.2 * sr)], orig_sr=sr, target_sr=22050)
    f0_i, voiced_i, _ = librosa.pyin(
        seg_intro, fmin=130, fmax=900, sr=22050, frame_length=1024, hop_length=256
    )
    times_i = librosa.times_like(f0_i, sr=22050, hop_length=256)
    intro_voiced = []
    in_v = False
    st = 0.0
    for t, v in zip(times_i, voiced_i):
        if v and not in_v:
            st = float(t)
            in_v = True
        elif not v and in_v:
            if float(t) - st >= 0.03:
                intro_voiced.append({"start": round(st, 3), "end": round(float(t), 3), "dur": round(float(t) - st, 3)})
            in_v = False
    if in_v:
        intro_voiced.append({"start": round(st, 3), "end": round(float(times_i[-1]), 3), "dur": round(float(times_i[-1]) - st, 3)})

    # Find gaps >= 0.08s in Intro L01
    intro_gaps = []
    for a, b in zip(intro_voiced, intro_voiced[1:]):
        gap = round(b["start"] - a["end"], 3)
        if gap >= 0.08:
            intro_gaps.append({"from": a["end"], "to": b["start"], "gap_sec": gap})

    # Key structural acoustic checkpoints (measured on studio WAV)
    sections = [
        {"section": "Intro_breath_intake", "t0": 0.30, "t1": 0.70, **window_stats(0.30, 0.70)},
        {"section": "Intro_L01_solo_vocal", "t0": 0.85, "t1": 4.91, **window_stats(0.85, 4.91)},
        {"section": "Instrumental_intro", "t0": 5.00, "t1": 18.00, **window_stats(5.00, 18.00)},
        {"section": "Verse1_S02", "t0": 18.00, "t1": 48.00, **window_stats(18.00, 48.00)},
        {"section": "PreChorus_S03", "t0": 49.00, "t1": 65.00, **window_stats(49.00, 65.00)},
        {"section": "Chorus1_PostChorus1_S04_S05", "t0": 65.00, "t1": 99.00, **window_stats(65.00, 99.00)},
        {"section": "Interlude", "t0": 99.00, "t1": 107.00, **window_stats(99.00, 107.00)},
        {"section": "Verse2_Bridge_S06_S07", "t0": 108.00, "t1": 140.00, **window_stats(108.00, 140.00)},
        {"section": "Guitar_Solo", "t0": 140.00, "t1": 159.75, **window_stats(140.00, 159.75)},
        {"section": "DropRefrain_L22_vocal", "t0": 160.00, "t1": 163.20, **window_stats(160.00, 163.20)},
        {"section": "DropRefrain_syntactic_vacuum_L22_to_L23", "t0": 163.25, "t1": 167.75, **window_stats(163.25, 167.75)},
        {"section": "DropRefrain_L23_vocal", "t0": 168.00, "t1": 171.20, **window_stats(168.00, 171.20)},
        {"section": "DropRefrain_tension_bridge", "t0": 171.25, "t1": 176.00, **window_stats(171.25, 176.00)},
        {"section": "FinalChorus_S09_S10_S11_pre_break", "t0": 176.00, "t1": 207.00, **window_stats(176.00, 207.00)},
        {"section": "Outro_L30_to_L31_dramatic_break", "t0": 207.15, "t1": 207.65, **window_stats(207.15, 207.65)},
        {"section": "Outro_L31_fukanzen_part", "t0": 207.90, "t1": 208.48, **window_stats(207.90, 208.48)},
        {"section": "Outro_L31_internal_hiatus", "t0": 208.50, "t1": 208.69, **window_stats(208.50, 208.69)},
        {"section": "Outro_L31_dakara_part", "t0": 208.70, "t1": 209.95, **window_stats(208.70, 209.95)},
        {"section": "Instrumental_outro", "t0": 210.00, "t1": 222.50, **window_stats(210.00, 222.50)},
    ]

    return {
        "sample_rate": sr,
        "duration_sec": round(duration_sec, 2),
        "estimated_bpm_autocorr_peak": best_bpm,
        "bpm_autocorr_grid": bpm_scores,
        "intro_L01_voiced_segments": intro_voiced,
        "intro_L01_internal_gaps_ge_80ms": intro_gaps,
        "speech_rate_estimates_morae_per_sec": {
            "L01_intro_26m_in_4.04s": round(26 / (4.91 - 0.87), 2),
            "L22_drop_13m_in_3.20s": round(13 / 3.20, 2),
            "L23_drop_13m_in_3.20s": round(13 / 3.20, 2),
            "L31_outro_8m_in_2.05s": round(8 / (209.95 - 207.90), 2),
        },
        "sections": sections,
    }


def main() -> None:
    raw = LYRICS_PATH.read_text(encoding="utf-8")
    raw_lines = raw.split("\n")

    lines_data = []
    stanza = 1
    lnum = 0
    total_vowels = Counter()
    total_c_classes = Counter()
    total_c_ipas = Counter()
    total_ortho = Counter()
    p_lines = []
    sokuon_lines = []
    hatsuon_lines = []

    for rline in raw_lines:
        if rline == "":
            stanza += 1
            continue
        lnum += 1
        lid = f"L{lnum:02d}"
        ortho = analyze_orthography(rline)
        kana = convert_line_to_phonetic_kana(rline)
        phon = analyze_morae(kana, has_topic_wa=("日常には" in rline))

        # Half-line mora split if full-width space or comma present
        split_morae_parts = None
        if "　" in rline:
            parts = rline.split("　")
            split_morae_parts = [len(split_morae(convert_line_to_phonetic_kana(p))) for p in parts]
        elif "、" in rline:
            parts = rline.split("、")
            split_morae_parts = [len(split_morae(convert_line_to_phonetic_kana(p))) for p in parts]

        for k, v in phon["vowels"].items():
            total_vowels[k] += v
        for k, v in phon["consonant_classes"].items():
            total_c_classes[k] += v
        for k, v in phon["consonant_ipas"].items():
            total_c_ipas[k] += v
        for k in ("total_chars", "lexical_chars", "kanji", "hiragana", "katakana", "punct_space"):
            total_ortho[k] += ortho[k]

        if phon["bilabial_p_count"] > 0:
            p_lines.append({"line_id": lid, "p_count": phon["bilabial_p_count"]})
        if phon["sokuon_count"] > 0:
            sokuon_lines.append({"line_id": lid, "sokuon_count": phon["sokuon_count"], "density": phon["sokuon_density"]})
        if phon["hatsuon_count"] > 0:
            hatsuon_lines.append({"line_id": lid, "hatsuon_count": phon["hatsuon_count"], "density": phon["hatsuon_density"]})

        # Copyright-safe entry (NO full raw lyric text stored!)
        lines_data.append({
            "line_id": lid,
            "stanza": stanza,
            "orthography": ortho,
            "mora_count": phon["mora_count"],
            "split_mora_parts": split_morae_parts,
            "vowel_skeleton": phon["vowel_skeleton"],
            "vowels": phon["vowels"],
            "consonant_classes": phon["consonant_classes"],
            "plosive_count": phon["plosive_count"],
            "fricative_count": phon["fricative_count"],
            "affricate_count": phon["affricate_count"],
            "obstruent_ratio": phon["obstruent_ratio"],
            "sokuon_count": phon["sokuon_count"],
            "sokuon_density": phon["sokuon_density"],
            "hatsuon_count": phon["hatsuon_count"],
            "hatsuon_density": phon["hatsuon_density"],
            "choon_count": phon["choon_count"],
            "bilabial_p_count": phon["bilabial_p_count"],
        })

    assert lnum == 31, f"Expected 31 lines, got {lnum}"
    assert stanza == 11, f"Expected 11 stanzas, got {stanza}"

    total_morae = sum(x["mora_count"] for x in lines_data)
    pure_vowels_total = sum(total_vowels[v] for v in ("a", "i", "u", "e", "o"))
    vowel_pct = {
        v: round(total_vowels[v] / pure_vowels_total * 100, 2)
        for v in ("a", "i", "u", "e", "o")
    }
    vowel_of_all_morae_pct = {
        k: round(total_vowels[k] / total_morae * 100, 2)
        for k in ("a", "i", "u", "e", "o", "N", "Q", "R")
    }

    # Lexical stratum stats (type-level for content lexicon)
    stratum_counts = Counter(s for _, s, _ in CONTENT_LEXICON_STRATA)
    stratum_items = defaultdict(list)
    for w, s, pos in CONTENT_LEXICON_STRATA:
        stratum_items[s].append(w)

    # Pronoun distribution across 31 lines
    non_empty_lines = [x for x in raw_lines if x]
    pronoun_counts = Counter()
    for rline in non_empty_lines:
        for p in ("君", "僕", "自分", "私", "あなた", "俺"):
            c = rline.count(p)
            if c:
                pronoun_counts[p] += c

    # Disambiguated key grammatical markers across L01-L31
    grammar_markers = {
        "particle_ga_nominative": [f"L{i:02d}" for i, l in enumerate(non_empty_lines, 1) if any(x in l for x in ("口が", "狡猾さが", "顔が", "「本当」が"))],
        "particle_wa_topic": [f"L{i:02d}" for i, l in enumerate(non_empty_lines, 1) if "日常には" in l],
        "particle_o_accusative_count": sum(l.count("を") for l in non_empty_lines),
        "explanatory_nda": [f"L{i:02d}" for i, l in enumerate(non_empty_lines, 1) if l.endswith("んだ")],
        "causal_kara_non_dakara": [f"L{i:02d}" for i, l in enumerate(non_empty_lines, 1) if "から" in l and "だから" not in l],
        "causal_dakara": [f"L{i:02d}" for i, l in enumerate(non_empty_lines, 1) if "だから" in l],
        "adversative_nanoni": [f"L{i:02d}" for i, l in enumerate(non_empty_lines, 1) if "なのに" in l],
        "reproach_kuseni": [f"L{i:02d}" for i, l in enumerate(non_empty_lines, 1) if "くせに" in l],
        "concessive_datte": [f"L{i:02d}" for i, l in enumerate(non_empty_lines, 1) if "だって" in l],
        "repetitive_bakari": [f"L{i:02d}" for i, l in enumerate(non_empty_lines, 1) if "ばかり" in l],
        "interrogative_noka": [f"L{i:02d}" for i, l in enumerate(non_empty_lines, 1) if "のか" in l],
        "volitional_utaou": [f"L{i:02d}" for i, l in enumerate(non_empty_lines, 1) if "歌おう" in l],
        "taigendome_nominal_ending": ["L17", "L18", "L19"],
    }

    # Per-stanza aggregation
    stanza_groups: dict[int, list[dict[str, Any]]] = defaultdict(list)
    for x in lines_data:
        stanza_groups[x["stanza"]].append(x)
    stanza_summary = []
    for s_idx in sorted(stanza_groups.keys()):
        grp = stanza_groups[s_idx]
        m_tot = sum(x["mora_count"] for x in grp)
        k_tot = sum(x["orthography"]["kanji"] for x in grp)
        lex_tot = sum(x["orthography"]["lexical_chars"] for x in grp)
        q_tot = sum(x["sokuon_count"] for x in grp)
        n_tot = sum(x["hatsuon_count"] for x in grp)
        p_tot = sum(x["plosive_count"] for x in grp)
        stanza_summary.append({
            "stanza": s_idx,
            "lines": [x["line_id"] for x in grp],
            "line_count": len(grp),
            "mora_counts": [x["mora_count"] for x in grp],
            "total_morae": m_tot,
            "kanji_pct": round(k_tot / lex_tot * 100, 2) if lex_tot else 0.0,
            "sokuon_count": q_tot,
            "sokuon_density_pct": round(q_tot / m_tot * 100, 2) if m_tot else 0.0,
            "hatsuon_count": n_tot,
            "hatsuon_density_pct": round(n_tot / m_tot * 100, 2) if m_tot else 0.0,
            "plosive_pct": round(p_tot / m_tot * 100, 2) if m_tot else 0.0,
        })

    # Programmatic vowel-skeleton & structural rhyme verifications
    vmap = {x["line_id"]: x["vowel_skeleton"] for x in lines_data}
    rhyme_verifications = {
        "L17_vs_L31_exact_vowel_skeleton_match": (vmap["L17"] == vmap["L31"]),
        "L17_L31_vowel_skeleton": vmap["L17"],
        "L01_bilateral_mora_symmetry": lines_data[0]["split_mora_parts"],
        "L11_vs_L25_equal_mora_count": (lines_data[10]["mora_count"] == lines_data[24]["mora_count"]),
        "L14_to_L17_mora_pattern": [lines_data[i]["mora_count"] for i in range(13, 17)],
        "L28_to_L31_mora_pattern": [lines_data[i]["mora_count"] for i in range(27, 31)],
        "velar_plosive_k_kj_g_total": total_c_ipas["k"] + total_c_ipas["kj"] + total_c_ipas["g"],
        "velar_plosive_pct_of_morae": round((total_c_ipas["k"] + total_c_ipas["kj"] + total_c_ipas["g"]) / total_morae * 100, 2),
        "voiceless_plosive_k_t_p_pct_of_morae": round(total_c_classes["plosive_vl"] / total_morae * 100, 2),
        "all_plosive_pct_of_morae": round((total_c_classes["plosive_vl"] + total_c_classes["plosive_vd"]) / total_morae * 100, 2),
    }

    # Punctuation & space audit
    punct_audit = {
        "fullwidth_space_lines": [x["line_id"] for x in lines_data if "　" in x["orthography"]["special_marks"]],
        "comma_lines": [x["line_id"] for x in lines_data if "、" in x["orthography"]["special_marks"]],
        "kagikakko_lines": [x["line_id"] for x in lines_data if "「" in x["orthography"]["special_marks"]],
        "period_count": sum(r.count("。") for r in raw_lines),
        "excl_quest_count": sum(r.count("！") + r.count("？") for r in raw_lines),
    }

    audio_stats = analyze_audio()

    summary = {
        "meta": {
            "source_text": "local_media/utanet_366918_verified.txt (Uta-Net 366918)",
            "source_audio": "local_media/topic_studio_48k_24bit.wav",
            "line_count": lnum,
            "stanza_count": stanza,
            "copyright_safe": True,
        },
        "global_orthography": {
            **dict(total_ortho),
            "kanji_pct_of_lexical": round(total_ortho["kanji"] / total_ortho["lexical_chars"] * 100, 2),
            "hiragana_pct_of_lexical": round(total_ortho["hiragana"] / total_ortho["lexical_chars"] * 100, 2),
            "katakana_pct_of_lexical": round(total_ortho["katakana"] / total_ortho["lexical_chars"] * 100, 2),
            "punct_audit": punct_audit,
        },
        "global_phonetics": {
            "total_morae": total_morae,
            "mean_morae_per_line": round(total_morae / lnum, 2),
            "min_mora_line": min(lines_data, key=lambda x: x["mora_count"])["line_id"],
            "min_mora_count": min(x["mora_count"] for x in lines_data),
            "max_mora_line": max(lines_data, key=lambda x: x["mora_count"])["line_id"],
            "max_mora_count": max(x["mora_count"] for x in lines_data),
            "vowel_counts": dict(total_vowels),
            "pure_vowel_pct": vowel_pct,
            "all_morae_pct": vowel_of_all_morae_pct,
            "consonant_class_counts": dict(total_c_classes),
            "consonant_ipa_counts": dict(total_c_ipas),
            "bilabial_p_exclusive_lines": p_lines,
            "sokuon_lines": sokuon_lines,
            "hatsuon_lines": hatsuon_lines,
            "rhyme_verifications": rhyme_verifications,
        },
        "pronoun_distribution": dict(pronoun_counts),
        "grammar_markers": grammar_markers,
        "stanza_summary": stanza_summary,
        "content_lexicon_strata_types": {
            "counts": dict(stratum_counts),
            "total_types": len(CONTENT_LEXICON_STRATA),
            "pct": {k: round(v / len(CONTENT_LEXICON_STRATA) * 100, 2) for k, v in stratum_counts.items()},
            "by_stratum": dict(stratum_items),
        },
        "audio_phrasing_metrics": audio_stats,
        "lines": lines_data,
    }

    OUT_RAW_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_RAW_JSON.write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")

    # Compact copyright-safe report to stdout
    print("=== GROUP B PHONETICS & ORTHOGRAPHY SUMMARY ===")
    print(f"Lines: {lnum} | Stanzas: {stanza} | Total Morae: {total_morae} (mean {summary['global_phonetics']['mean_morae_per_line']}/line)")
    print("Global Orthography:", json.dumps(summary["global_orthography"], ensure_ascii=False))
    print("Pure Vowels (%):", vowel_pct)
    print("All Morae (%):", vowel_of_all_morae_pct)
    print("Consonant Classes:", dict(total_c_classes))
    print("Bilabial /p/ Exclusive Lines:", p_lines)
    print("Pronouns:", dict(pronoun_counts))
    print("Grammar Markers:", json.dumps(grammar_markers, ensure_ascii=False))
    print("Rhyme Verifications:", json.dumps(rhyme_verifications, ensure_ascii=False))
    print("Lexical Strata (types):", summary["content_lexicon_strata_types"]["counts"], summary["content_lexicon_strata_types"]["pct"])
    print("\n--- Per-Stanza Summary ---")
    for st in stanza_summary:
        print(
            f"S{st['stanza']:02d} ({st['lines'][0]}-{st['lines'][-1]}, n={st['line_count']}) "
            f"morae={st['mora_counts']} tot={st['total_morae']:3d} "
            f"kanji={st['kanji_pct']:5.2f}% Q={st['sokuon_count']}({st['sokuon_density_pct']:5.2f}%) "
            f"N={st['hatsuon_count']}({st['hatsuon_density_pct']:5.2f}%) plos={st['plosive_pct']:5.2f}%"
        )
    print("\n--- Per-Line Mora / Ortho / Phonetic Table ---")
    for x in lines_data:
        o = x["orthography"]
        sp = f" split={x['split_mora_parts']}" if x["split_mora_parts"] else ""
        print(
            f"{x['line_id']} [S{x['stanza']:02d}] mora={x['mora_count']:2d}{sp:<16s} "
            f"K/H/Kat={o['kanji']:2d}/{o['hiragana']:2d}/{o['katakana']:1d} "
            f"Q={x['sokuon_count']} N={x['hatsuon_count']} R={x['choon_count']} "
            f"plos={x['plosive_count']:2d} fric={x['fricative_count']:2d} affr={x['affricate_count']} "
            f"p={x['bilabial_p_count']} | V={x['vowel_skeleton']}"
        )
    print("\n--- Audio Phrasing Metrics ---")
    print("Studio Duration:", audio_stats["duration_sec"], "s | Autocorr BPM Peak:", audio_stats["estimated_bpm_autocorr_peak"])
    print("Speech Rates (morae/sec):", audio_stats["speech_rate_estimates_morae_per_sec"])
    print("Intro L01 internal gaps >=80ms:", audio_stats["intro_L01_internal_gaps_ge_80ms"])
    for s in audio_stats["sections"]:
        print(f"  {s['section']:42s} {s['t0']:6.2f}-{s['t1']:6.2f}s | V={s['mid_v_db']:6.2f}dB M/S={s['ms_ratio']:5.2f}")


if __name__ == "__main__":
    main()
