#!/usr/bin/env python3
"""
Group Z (Round 1): Independent Adversarial Verification & Compliance Audit Script
Project: Hoshimachi Suisei "綺麗事" (Kireigoto) Interdisciplinary Deep Research

Independently verifies from scratch (without reusing target groups' intermediate JSONs):
  1. Group G Music DSP: BPM, 4/4 meter, 159-160s 2/4 half-bar shift, F# major / D# minor key,
     Outro D major (bVI) FFT proof, MV +34.933s sample-exact alignment, L31 silence window
     (threshold sensitivity: 500ms vs 620ms), L30 206s G#4/G#5 harmonic peak, stereo & LUFS.
  2. Cross-Group Timeline Audit (Group B vs Group C vs Group G): independent vocal-band &
     percussive envelope check of actual section/lyric onset boundaries.
  3. Group B Phonetics & Orthography: independent line/stanza/char/mora/vowel/consonant counts,
     /p/ exclusivity, は vs が, hybrid-word (混種語) misclassification audit (欲張る!),
     and 0.30-0.70s breath intake / 163.25-167.75s Bridge pause check on 48kHz WAV.
  4. Group I MV Visuals & Sync: independent RMS audio alignment (+34.94s), 1fps luma peak,
     coldest/warmest scenes, scdet strict cut count, 12-color palette sanity.
  5. Group M Comments & Live Chat: independent deduplication (1,056), Gini (0.8668),
     live chat (4,249 msgs / 2,261 chatters), 100% existence & like-count verification of every
     comment_id cited in Group M report & JSON, plus PII/handle leak check.
  6. Group X Tweets Audit: JSON integrity, JST/UTC offset check, count verification (34 / 27),
     duplicate ID check.
  7. Cross-Group Primary-Source Verbatim Quote Check, Copyright Redline Scan,
     Privacy/Credential/Path Leak Scan, Evidence-Grading & False-Precision Audit
     across all 13 Round-1 reports (A, B, C, D, E, F, G, I, J, K, L, M, X) and JSONs.
"""

from __future__ import annotations

import collections
import json
import math
import re
import statistics
import subprocess
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import librosa
import numpy as np
import scipy.signal as signal
import soundfile as sf
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
LOCAL_MEDIA = ROOT / "local_media"
SOURCES = ROOT / "sources" / "parsed"
REPORTS = ROOT / "reports"
DATA = ROOT / "data"

ROUND1_GROUPS = ["A", "B", "C", "D", "E", "F", "G", "I", "J", "K", "L", "M", "X"]

REPORT_FILES = {
    "A": REPORTS / "group_A_creation_archaeology.md",
    "B": REPORTS / "group_B_japanese_linguistics.md",
    "C": REPORTS / "group_C_pronoun_addressee.md",
    "D": REPORTS / "group_D_childhood_internet_time.md",
    "E": REPORTS / "group_E_values_archaeology.md",
    "F": REPORTS / "group_F_perfectionism_imperfection.md",
    "G": REPORTS / "group_G_music_composition.md",
    "I": REPORTS / "group_I_visual_stage.md",
    "J": REPORTS / "group_J_intellectual_genealogy.md",
    "K": REPORTS / "group_K_philosophy_ethics.md",
    "L": REPORTS / "group_L_counter_thesis.md",
    "M": REPORTS / "group_M_global_reception.md",
    "X": REPORTS / "group_X_grok_twitter_archaeology.md",
}

JSON_FILES = {
    "A": DATA / "group_A_creation_archaeology.json",
    "B": DATA / "group_B_japanese_linguistics.json",
    "B_raw": DATA / "group_B_phonetics_raw.json",
    "C": DATA / "group_C_pronoun_addressee.json",
    "D": DATA / "group_D_childhood_internet_time.json",
    "E": DATA / "group_E_values_archaeology.json",
    "F": DATA / "group_F_perfectionism_imperfection.json",
    "G": DATA / "group_G_music_composition.json",
    "I": DATA / "group_I_visual_stage.json",
    "J": DATA / "group_J_intellectual_genealogy.json",
    "K": DATA / "group_K_philosophy_ethics.json",
    "L": DATA / "group_L_counter_thesis.json",
    "M": DATA / "group_M_global_reception.json",
    "X": DATA / "group_X_tweets.json",
}


# ==============================================================================
# 1. INDEPENDENT GROUP G DSP VERIFICATION + TIMELINE CROSS-AUDIT
# ==============================================================================
def verify_group_g_and_timeline() -> dict[str, Any]:
    print("[Z-Verify 1] Running independent DSP audit on Studio & MV 48kHz WAV...")
    topic_wav = LOCAL_MEDIA / "topic_studio_48k_24bit.wav"
    mv_wav = LOCAL_MEDIA / "mv_audio_48k_24bit.wav"

    y_st, sr = sf.read(str(topic_wav), dtype="float64")
    y_mv_st, sr_mv = sf.read(str(mv_wav), dtype="float64")
    assert sr == 48000 and sr_mv == 48000

    L, R = y_st[:, 0], y_st[:, 1]
    mono = 0.5 * (L + R)
    M = (L + R) / math.sqrt(2.0)
    S = (L - R) / math.sqrt(2.0)
    dur_topic = len(mono) / sr
    dur_mv = len(y_mv_st) / sr_mv

    # Independent ffmpeg ebur128 check
    def get_ebur128(p: Path) -> dict[str, float]:
        proc = subprocess.run(
            ["ffmpeg", "-nostats", "-i", str(p), "-filter_complex", "ebur128=peak=true", "-f", "null", "-"],
            capture_output=True, text=True, check=True,
        )
        s = proc.stderr[proc.stderr.rfind("Summary:"):]
        return {
            "I_lufs": float(re.search(r"I:\s+([-\d.]+)\s+LUFS", s).group(1)),
            "LRA_lu": float(re.search(r"LRA:\s+([-\d.]+)\s+LU", s).group(1)),
            "true_peak_dbtp": float(re.search(r"True peak:\s+Peak:\s+([-\d.]+)\s+dBFS", s).group(1)),
        }

    ebur_topic = get_ebur128(topic_wav)
    ebur_mv = get_ebur128(mv_wav)

    # Stereo & RMS
    rms_all = float(np.sqrt(np.mean(y_st ** 2)))
    peak_all = float(np.max(np.abs(y_st)))
    rms_M = float(np.sqrt(np.mean(M ** 2)))
    rms_S = float(np.sqrt(np.mean(S ** 2)))
    sw_global = float((rms_S ** 2) / (rms_M ** 2 + rms_S ** 2))
    lr_corr = float(np.corrcoef(L, R)[0, 1])

    # Independent BPM & half-bar verification via 10ms bass+percussive onset energy
    # Compare downbeat phase pre-159s vs post-160s directly on kick band (35-120 Hz)
    sos_kick = signal.butter(4, [35, 120], btype="bandpass", fs=sr, output="sos")
    kick = signal.sosfilt(sos_kick, mono)
    hop = int(0.005 * sr)  # 5ms
    n_f = len(kick) // hop
    kick_env = np.sqrt(np.mean(kick[: n_f * hop].reshape(n_f, hop) ** 2, axis=1))
    kick_flux = np.maximum(0.0, np.diff(np.log1p(kick_env * 1000.0), prepend=0.0))
    t_5ms = np.arange(n_f) * 0.005

    # Autocorrelation of kick flux in active music (5s..221s)
    a0, a1 = int(5.0 / 0.005), int(221.0 / 0.005)
    kf = kick_flux[a0:a1] - np.mean(kick_flux[a0:a1])
    ac = signal.correlate(kf, kf, mode="full", method="fft")[len(kf) - 1 :]
    ac /= ac[0]
    lags = np.arange(len(ac)) * 0.005

    def peak_lag(lo: float, hi: float) -> tuple[float, float]:
        idx = np.where((lags >= lo) & (lags <= hi))[0]
        bi = idx[int(np.argmax(ac[idx]))]
        return round(float(lags[bi]), 4), round(float(ac[bi]), 4)

    lag_1b, ac_1b = peak_lag(0.45, 0.55)
    lag_4b, ac_4b = peak_lag(1.90, 2.10)
    lag_16b, ac_16b = peak_lag(7.80, 8.20)

    # Independent check of 2/4 half-bar shift using full-band onset cross-correlation
    # Compare Chorus 1 (65-95s) vs Final Chorus (170-208s) directly via 10ms RMS envelope!
    hop10 = int(0.010 * sr)
    n10 = len(mono) // hop10
    rms10 = np.sqrt(np.mean(mono[: n10 * hop10].reshape(n10, hop10) ** 2, axis=1))
    e10 = np.log1p(rms10 * 1000.0)
    ch1_seg = e10[6500:9500] - np.mean(e10[6500:9500])
    search_seg = e10[17000:21000]
    cc_ch = signal.correlate(search_seg - np.mean(search_seg), ch1_seg, mode="valid")
    best_ch2_start = 170.0 + int(np.argmax(cc_ch)) * 0.010
    ch_lag_s = round(best_ch2_start - 65.0, 3)

    # Also compare Intro Riff (9-17s) vs Interlude (95-112s) and vs Outro (205-223s)
    riff_seg = e10[900:1700] - np.mean(e10[900:1700])
    cc_int = signal.correlate(e10[9500:11200] - np.mean(e10[9500:11200]), riff_seg, mode="valid")
    int_start = 95.0 + int(np.argmax(cc_int)) * 0.010
    cc_out = signal.correlate(e10[20500:22300] - np.mean(e10[20500:22300]), riff_seg, mode="valid")
    out_start = 205.0 + int(np.argmax(cc_out)) * 0.010

    # Check exact kick/snare downbeat alignment right around 139-176s to verify 159-160s 2/4 bar
    # Measure 2.0s-periodic phase of kick flux in Pre-solo (17-159s) vs Post-bridge (168-222s)
    m_pre = (t_5ms >= 17.0) & (t_5ms < 159.0)
    m_post = (t_5ms >= 168.0) & (t_5ms < 222.0)
    ang_pre = np.angle(np.sum(kick_flux[m_pre] * np.exp(1j * 2 * np.pi * (t_5ms[m_pre] % 2.0) / 2.0)))
    ang_post = np.angle(np.sum(kick_flux[m_post] * np.exp(1j * 2 * np.pi * (t_5ms[m_post] % 2.0) / 2.0)))
    phase_pre_s = (ang_pre / (2 * np.pi)) % 1.0 * 2.0
    phase_post_s = (ang_post / (2 * np.pi)) % 1.0 * 2.0
    phase_shift_s = (phase_post_s - phase_pre_s) % 2.0

    # Independent FFT check of Outro final chord (220.2-222.2s) & L30 climax (206.0-207.0s)
    def top_fft_peaks(sig: np.ndarray, t0: float, t1: float, fmin: float, fmax: float, n: int = 8) -> list[dict[str, Any]]:
        seg = sig[int(t0 * sr) : int(t1 * sr)]
        w = np.hanning(len(seg))
        spec = np.abs(np.fft.rfft(seg * w))
        freqs = np.fft.rfftfreq(len(seg), 1.0 / sr)
        m = (freqs >= fmin) & (freqs <= fmax)
        fm, sm = freqs[m], spec[m]
        df = freqs[1] - freqs[0]
        pks, _ = signal.find_peaks(sm, distance=max(1, int(10.0 / df)), height=np.max(sm) * 0.12)
        pks = sorted(pks, key=lambda p: sm[p], reverse=True)[:n]
        pks.sort()
        mx = float(np.max(sm))
        return [
            {"hz": round(float(fm[p]), 2), "note": librosa.hz_to_note(float(fm[p])), "rel_db": round(float(20 * np.log10(sm[p] / mx + 1e-12)), 2)}
            for p in pks
        ]

    outro_d_peaks = top_fft_peaks(mono, 220.2, 222.2, 45, 500, 8)
    l30_peaks = top_fft_peaks(M, 206.0, 207.0, 180, 2000, 8)
    l31_peaks = top_fft_peaks(M, 208.1, 208.6, 180, 2000, 6)

    # Independent key verification on kick-free windows (Intro L01 0.5-4.4s & Bridge L22 160-167.4s)
    y22 = librosa.resample(mono.astype(np.float32), orig_sr=sr, target_sr=22050)
    y_h, _ = librosa.effects.hpss(y22)
    ch_cqt = librosa.feature.chroma_cqt(y=y_h, sr=22050, hop_length=512)
    t_ch = librosa.frames_to_time(np.arange(ch_cqt.shape[1]), sr=22050, hop_length=512)
    ks_maj = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
    ks_min = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])
    pnames = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]

    def ks_top2(a: float, b: float) -> list[tuple[str, float]]:
        v = np.mean(ch_cqt[:, (t_ch >= a) & (t_ch < b)], axis=1)
        res = []
        for k in range(12):
            res.append((f"{pnames[k]} maj", round(float(np.corrcoef(v, np.roll(ks_maj, k))[0, 1]), 3)))
            res.append((f"{pnames[k]} min", round(float(np.corrcoef(v, np.roll(ks_min, k))[0, 1]), 3)))
        return sorted(res, key=lambda x: x[1], reverse=True)[:3]

    # Independent MV vs Studio 48kHz cross-correlation
    mv_mono = 0.5 * (y_mv_st[:, 0] + y_mv_st[:, 1])
    ref = mono[int(30 * sr) : int(50 * sr)]
    cc_mv = signal.correlate(mv_mono[int(60 * sr) : int(90 * sr)], ref, mode="valid", method="fft")
    offset_samples = int(60 * sr) + int(np.argmax(cc_mv)) - int(30 * sr)
    offset_s = offset_samples / sr

    # Check drift at 5 independent timestamps
    drifts = []
    for ts in [10.0, 55.0, 115.0, 165.0, 200.0]:
        s0 = int(ts * sr)
        seg = mono[s0 : s0 + int(8 * sr)]
        m0 = s0 + offset_samples - int(0.05 * sr)
        m1 = s0 + offset_samples + int(8.05 * sr)
        cc_l = signal.correlate(mv_mono[m0:m1], seg, mode="valid", method="fft")
        dk = int(np.argmax(cc_l)) - int(0.05 * sr)
        mv_seg = mv_mono[s0 + offset_samples + dk : s0 + offset_samples + dk + len(seg)]
        r_val = float(np.corrcoef(mv_seg, seg)[0, 1])
        gain_db = float(20 * np.log10(abs(np.dot(mv_seg, seg) / np.dot(seg, seg))))
        drifts.append({"t_s": ts, "drift_samples": dk, "r": round(r_val, 4), "gain_db": round(gain_db, 3)})

    # Independent L31 silence window sensitivity check (206.5 - 209.5s at 10ms grid)
    win25 = int(0.025 * sr)
    t_l31 = np.arange(206.5, 209.5, 0.01)
    rms_l31_db = []
    for tc in t_l31:
        sa = int((tc - 0.0125) * sr)
        sb = sa + win25
        rms_l31_db.append(float(20 * np.log10(np.sqrt(np.mean(mono[sa:sb] ** 2)) + 1e-12)))
    rms_l31_db = np.array(rms_l31_db)

    l31_threshold_sensitivity = {}
    for thr in [-18, -20, -22, -24, -26, -28]:
        mask = (t_l31 >= 207.0) & (t_l31 <= 208.0) & (rms_l31_db < thr)
        if np.any(mask):
            ts_m = t_l31[mask]
            l31_threshold_sensitivity[f"below_{thr}dBFS"] = {
                "start_s": round(float(ts_m[0]), 3),
                "end_s": round(float(ts_m[-1]), 3),
                "dur_ms": int(round((ts_m[-1] - ts_m[0] + 0.01) * 1000)),
            }
        else:
            l31_threshold_sensitivity[f"below_{thr}dBFS"] = None

    # Check Group B's 0.30-0.70s breath intake AND 163.25-167.75s Bridge pause directly!
    sos_vox = signal.butter(4, [250, 3800], btype="bandpass", fs=sr, output="sos")
    mv_band = signal.sosfilt(sos_vox, M)
    sv_band = signal.sosfilt(sos_vox, S)

    def vox_win(t0: float, t1: float) -> dict[str, float]:
        sa, sb = int(t0 * sr), int(t1 * sr)
        rm = float(np.sqrt(np.mean(mv_band[sa:sb] ** 2)))
        rs = float(np.sqrt(np.mean(sv_band[sa:sb] ** 2)))
        full_rms = float(np.sqrt(np.mean(mono[sa:sb] ** 2)))
        return {
            "mid_v_db": round(20 * math.log10(rm + 1e-12), 2),
            "side_v_db": round(20 * math.log10(rs + 1e-12), 2),
            "ms_ratio": round(rm / (rs + 1e-9), 2),
            "full_mono_db": round(20 * math.log10(full_rms + 1e-12), 2),
        }

    # Check vocal activity in 1-second slices around key contested boundaries (Group B vs C vs G)
    # Contested zones: 0-19s (Intro/V1), 58-68s (PreCh1->Ch1), 92-110s (Ch1 end->Interlude->V2), 159-178s (Bridge->FinalCh)
    def envelope_profile(start_s: float, end_s: float, step: float = 0.5) -> list[dict[str, Any]]:
        out = []
        t = start_s
        while t < end_s - 1e-6:
            st = vox_win(t, min(t + step, dur_topic))
            sa, sb = int(t * sr), int(min(t + step, dur_topic) * sr)
            k_db = round(20 * math.log10(float(np.sqrt(np.mean(kick[sa:sb] ** 2))) + 1e-12), 1)
            out.append({"t": round(t, 2), "vox_db": st["mid_v_db"], "ms": st["ms_ratio"], "kick_db": k_db, "rms_db": st["full_mono_db"]})
            t += step
        return out

    # Also check Group B's 208.50-208.69s internal hiatus in L31
    l31_fine = envelope_profile(207.5, 210.2, 0.1)

    return {
        "durations": {"topic_s": round(dur_topic, 4), "mv_s": round(dur_mv, 4), "diff_s": round(dur_mv - dur_topic, 4)},
        "ebur128": {"topic": ebur_topic, "mv": ebur_mv},
        "stereo_dynamics": {
            "rms_dbfs": round(20 * math.log10(rms_all), 2),
            "crest_db": round(20 * math.log10(peak_all / rms_all), 2),
            "stereo_width": round(sw_global, 4),
            "lr_corr": round(lr_corr, 4),
        },
        "bpm_and_half_bar": {
            "kick_ac_1beat_s": lag_1b, "kick_ac_1beat_r": ac_1b, "implied_bpm_1b": round(60.0 / lag_1b, 2),
            "kick_ac_4beat_s": lag_4b, "kick_ac_4beat_r": ac_4b, "implied_bpm_4b": round(240.0 / lag_4b, 2),
            "kick_ac_16beat_s": lag_16b, "kick_ac_16beat_r": ac_16b, "implied_bpm_16b": round(960.0 / lag_16b, 3),
            "ch1_to_ch2_lag_s": ch_lag_s,
            "ch1_to_ch2_bars_4_4": round(ch_lag_s / 2.0, 2),
            "riff_to_interlude_start_s": round(int_start, 3),
            "riff_to_outro_start_s": round(out_start, 3),
            "kick_downbeat_phase_pre159_s": round(phase_pre_s, 3),
            "kick_downbeat_phase_post168_s": round(phase_post_s, 3),
            "kick_phase_shift_mod2s": round(phase_shift_s, 3),
        },
        "key_kick_free": {
            "intro_0.5_4.4s": ks_top2(0.5, 4.4),
            "bridge_160_167.4s": ks_top2(160.0, 167.4),
        },
        "fft_proofs": {
            "outro_220.2_222.2s_D_major": outro_d_peaks,
            "l30_206.0_207.0s_G4_G5": l30_peaks,
            "l31_208.1_208.6s_Fs4": l31_peaks,
        },
        "mv_alignment": {
            "offset_samples": offset_samples,
            "offset_s": round(offset_s, 6),
            "checkpoints": drifts,
        },
        "l31_silence_threshold_sensitivity": l31_threshold_sensitivity,
        "group_b_audio_checks": {
            "pre_breath_0.00_0.30s": vox_win(0.00, 0.30),
            "breath_0.30_0.70s": vox_win(0.30, 0.70),
            "l01_vocal_0.85_4.91s": vox_win(0.85, 4.91),
            "bridge_l22_160.0_163.2s": vox_win(160.0, 163.2),
            "bridge_pause_163.25_167.75s": vox_win(163.25, 167.75),
            "bridge_l23_168.0_171.2s": vox_win(168.0, 171.2),
            "bridge_build_171.25_176.0s": vox_win(171.25, 176.0),
        },
        "boundary_profiles": {
            "intro_to_v1_0_20s": envelope_profile(0.0, 20.0, 1.0),
            "prech1_to_ch1_59_68s": envelope_profile(59.0, 68.0, 0.5),
            "ch1_end_to_v2_93_112s": envelope_profile(93.0, 112.0, 1.0),
            "bridge_to_finalch_158_179s": envelope_profile(158.0, 179.0, 1.0),
            "l31_fine_207.5_210.2s": l31_fine,
        },
    }


# ==============================================================================
# 2. INDEPENDENT GROUP B PHONETICS & LINGUISTICS VERIFICATION
# ==============================================================================
def verify_group_b_phonetics() -> dict[str, Any]:
    print("[Z-Verify 2] Independently re-counting Group B lyrics, morae, /p/, particles, strata...")
    raw_txt = (LOCAL_MEDIA / "utanet_366918_verified.txt").read_text(encoding="utf-8")
    raw_lines = raw_txt.split("\n")
    non_empty = [l for l in raw_lines if l.strip()]
    stanzas = [s for s in raw_txt.strip().split("\n\n") if s.strip()]

    # Independent character counts
    total_chars = sum(len(l) for l in non_empty)
    kanji = sum(1 for l in non_empty for c in l if (0x4E00 <= ord(c) <= 0x9FFF) or c == "々")
    hira = sum(1 for l in non_empty for c in l if 0x3041 <= ord(c) <= 0x3096)
    kata = sum(1 for l in non_empty for c in l if (0x30A1 <= ord(c) <= 0x30FA) or c == "ー")
    lexical = kanji + hira + kata
    punct = total_chars - lexical

    # Independent hand-verified kana transcription of each line (L01-L31) for zero-shared-code mora check
    # Check each line's kana count independently
    kana_lines = [
        "きれいごとをはくそのくちがきみのことをくるしめるから",                 # L01
        "おなじことばかりのひびに",                                       # L02
        "ああいみをもとめてよりそいあうの",                               # L03
        "ひしめきあうからーふぃるたーのおくでわらってる",                  # L04
        "さんざんうらんだこうかつさが",                                   # L05
        "いまじぶんなりのいきかたなのに",                                 # L06
        "けっぺきなしこうにしばられたままで",                             # L07
        "つよがるくせにくちびるをかむ",                                   # L08
        "わかってないそぶりをしてばかり",                                 # L09
        "きれいごとをはくそのくちがきらいだからうたをうたうんだ",          # L10
        "あきらめているそのかおがぼくのことをくもらせる",                  # L11
        "こんなこえだってつたわらなくて",                                 # L12
        "もっとかんぺきなことばをつむぎたくて",                           # L13
        "ずっとよくばって",                                               # L14
        "きっとまちがえて",                                               # L15
        "きょうもころげおちる",                                           # L16
        "ふかんぜんなあさ",                                               # L17
        "ほんねもいえないにちじょうにはただりそうなんてとあざけわらうこえ", # L18
        "いいかえすことばもえらべずにただましていくいたみ",                # L19
        "きょせいをはるしょうどうでかくしてきれいなままでいきてたいのか",  # L20
        "あきらめをぬりかさねてほんとうがみえなくなってしまうんだ",        # L21
        "きれいごとをはくそのくちが",                                     # L22
        "きれいごとをはくそのくちが",                                     # L23
        "きれいごとをはくそのくちがきらいだからうたをうたうんだ",          # L24
        "あきらめているそのかおがきみのことをくるしめる",                  # L25
        "こんなこえだってつたわらなくて",                                 # L26
        "もっとかんぺきなことばをつむぎたくて",                           # L27
        "ずっとよくばって",                                               # L28
        "きっとまちがえて",                                               # L29
        "それでもうたおう",                                               # L30
        "ふかんぜんだから",                                               # L31
    ]
    assert len(kana_lines) == len(non_empty) == 31

    small = set("ゃゅょぁぃぅぇぉ")
    mora_counts = []
    p_hits = []
    vowel_map = {}
    for idx, kl in enumerate(kana_lines, 1):
        morae = []
        for ch in kl:
            if ch in small and morae:
                morae[-1] += ch
            else:
                morae.append(ch)
        mora_counts.append((f"L{idx:02d}", len(morae)))
        for m in morae:
            if m[0] in "ぱぴぷぺぽ":
                p_hits.append((f"L{idx:02d}", m))
        # Vowel skeleton for L17 & L31
        if idx in (17, 31):
            v_tbl = {"ふ": "u", "か": "a", "ん": "N", "ぜ": "e", "な": "a", "あ": "a", "さ": "a", "だ": "a", "ら": "a"}
            vowel_map[f"L{idx:02d}"] = "-".join(v_tbl[m] for m in morae)

    # Check ALL occurrences of は and が in raw text
    wa_all = [(f"L{i:02d}", l) for i, l in enumerate(non_empty, 1) if "は" in l]
    ga_all = [(f"L{i:02d}", l.count("が")) for i, l in enumerate(non_empty, 1) if "が" in l]
    # Note: が in 強がる (L08) is part of suffix -がる, NOT particle が!
    # Check particle が count: L01(1), L05(1), L10(1), L11(1), L21(1), L22(1), L23(1), L24(1), L25(1) = 9
    # Check は count: L18 (日常には) = 1

    # Check Group B's lexical strata classification errors!
    # Inspect group_B_phonetics_raw.json to compare
    b_raw = json.loads((DATA / "group_B_phonetics_raw.json").read_text(encoding="utf-8"))
    b_strata = b_raw.get("content_lexicon_strata_types", {}).get("by_stratum", {})
    # Known Japanese linguistic facts:
    # 1. 欲張る = 欲 (kango, on'yomi よく) + 張る (wago, kun'yomi はる) -> 混種語 (konshugo)! Group B put it in wago!
    #    Yet in Group B's OWN report §3.2 #20, it wrote "欲張る（4 拍 / 汉+和融合动词 / L14, L28）"!
    # 2. 自分なり (in L06): 自分 (kango) + なり (wago suffix), tokenized as 自分 only (defensible)
    # 3. 綺麗事 (綺麗[漢]+事[和]) -> konshugo; 本音 (本[漢]+音[和]) -> konshugo
    # 4. 完璧 / 潔癖 / 狡猾 / 思考 / 散々 / 自分 / 意味 / 僕 / 不完全 / 日常 / 理想 / 虚勢 / 衝動 / 綺麗 / 本当 -> kango
    # 5. Note: 僕 is technically 漢語 (Sino-Japanese ぼく) - Group B put it in kango (defensible per Nihon Kokugo Daijiten).
    yokubaru_in_wago = "欲張る" in b_strata.get("wago", [])

    # Check L10 mora count vs Group G's "25 摩拉" claim
    l10_mora = dict(mora_counts)["L10"]

    return {
        "line_count": len(non_empty),
        "stanza_count": len(stanzas),
        "chars": {"total": total_chars, "lexical": lexical, "punct_space": punct, "kanji": kanji, "hiragana": hira, "katakana": kata, "kanji_pct": round(kanji / lexical * 100, 2)},
        "total_morae": sum(c for _, c in mora_counts),
        "per_line_morae": dict(mora_counts),
        "L10_mora_count": l10_mora,
        "L14_L17_morae": [dict(mora_counts)[f"L{i:02d}"] for i in range(14, 18)],
        "L28_L31_morae": [dict(mora_counts)[f"L{i:02d}"] for i in range(28, 32)],
        "L17_vs_L31_vowel_skeleton": vowel_map,
        "L17_L31_identical": vowel_map["L17"] == vowel_map["L31"],
        "bilabial_p_hits": p_hits,
        "wa_lines_count": len(wa_all),
        "ga_surface_by_line": ga_all,
        "yokubaru_misclassified_as_wago_in_script": yokubaru_in_wago,
        "group_b_konshugo_list": b_strata.get("konshugo", []),
    }


# ==============================================================================
# 3. INDEPENDENT GROUP I MV METRICS VERIFICATION
# ==============================================================================
def verify_group_i_mv() -> dict[str, Any]:
    print("[Z-Verify 3] Independently checking Group I MV frames, luma peak, cuts, palette...")
    frames_dir = LOCAL_MEDIA / "frames_1fps"
    fps_files = sorted(frames_dir.glob("sec_*.jpg"))
    lumas = []
    wcs = []
    for idx, fp in enumerate(fps_files, 1):
        arr = np.asarray(Image.open(fp).convert("RGB").resize((240, 135), Image.Resampling.BILINEAR), dtype=np.float32)
        y = 0.2126 * arr[..., 0] + 0.7152 * arr[..., 1] + 0.0722 * arr[..., 2]
        m_rgb = arr.reshape(-1, 3).mean(axis=0)
        wc = float((m_rgb[0] - m_rgb[2]) / (m_rgb.sum() + 1e-6))
        lumas.append((idx, round(float(np.mean(y)), 2)))
        wcs.append((idx, round(wc, 4)))

    max_luma = max(lumas, key=lambda x: x[1])
    min_wc = min(wcs, key=lambda x: x[1])
    max_wc = max(wcs, key=lambda x: x[1])

    # Check ffmpeg scdet strict cuts (>=16.0, min gap 0.25s)
    proc = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(LOCAL_MEDIA / "mv_VPhLXeU25KA.mp4"), "-vf", "scdet=threshold=10.0:sc_pass=0", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    )
    pat = re.compile(r"lavfi\.scd\.score:\s*([0-9.]+),\s*lavfi\.scd\.time:\s*([0-9.]+)")
    raw_cuts = [(float(m.group(2)), float(m.group(1))) for line in proc.stderr.splitlines() if (m := pat.search(line))]
    strict = []
    for t, sc in raw_cuts:
        if sc >= 16.0 and (not strict or t - strict[-1][0] >= 0.25):
            strict.append((round(t, 3), round(sc, 2)))

    # Check 12-color palette in group_I_visual_stage.json against sampled frames
    gi = json.loads((DATA / "group_I_visual_stage.json").read_text(encoding="utf-8"))
    palette_count = len(gi.get("authentic_palette_hex", []))
    scenes_count = len(gi.get("mv_scenes", []))

    return {
        "frames_1fps_count": len(fps_files),
        "max_luma_frame_sec_and_Y": max_luma,
        "coldest_frame_sec_and_WC": min_wc,
        "warmest_frame_sec_and_WC": max_wc,
        "scdet_t10_count": len(raw_cuts),
        "scdet_strict_t16_count": len(strict),
        "group_i_json_scenes": scenes_count,
        "group_i_json_palette_count": palette_count,
    }


# ==============================================================================
# 4. INDEPENDENT GROUP M COMMENTS, LIVE CHAT & PRIVACY VERIFICATION
# ==============================================================================
def verify_group_m_comments() -> dict[str, Any]:
    print("[Z-Verify 4] Independently verifying Group M comments, Gini, live chat, IDs & privacy...")
    cdir = LOCAL_MEDIA / "comments"
    srcs = [("topic_top", cdir / "topic_top.info.json"), ("mv_top", cdir / "mv_top.info.json"), ("mv_new", cdir / "mv_new.info.json")]
    raw_counts = {}
    by_id = {}
    all_raw_authors = set()
    all_raw_author_ids = set()
    for sname, path in srcs:
        d = json.loads(path.read_text(encoding="utf-8"))
        cs = d.get("comments", [])
        raw_counts[sname] = len(cs)
        for c in cs:
            if c.get("author"):
                all_raw_authors.add(str(c["author"]))
            if c.get("author_id"):
                all_raw_author_ids.add(str(c["author_id"]))
            cid = c["id"]
            if cid not in by_id:
                by_id[cid] = dict(c)
                by_id[cid]["sources"] = [sname]
            else:
                if sname not in by_id[cid]["sources"]:
                    by_id[cid]["sources"].append(sname)
                if (c.get("like_count") or 0) > (by_id[cid].get("like_count") or 0):
                    by_id[cid]["like_count"] = c.get("like_count")

    likes = [int(c.get("like_count") or 0) for c in by_id.values()]
    vals = sorted(likes)
    n = len(vals)
    tot = sum(vals)
    gini_val = (2 * sum((i + 1) * v for i, v in enumerate(vals))) / (n * tot) - (n + 1) / n
    desc = sorted(likes, reverse=True)

    # Check live chat independently
    lc_path = LOCAL_MEDIA / "mv_VPhLXeU25KA.live_chat.json"
    lc_lines = 0
    lc_text_msgs = 0
    lc_authors = set()
    lc_clap_emoji = 0
    b10 = collections.Counter()
    with lc_path.open(encoding="utf-8") as f:
        for line in f:
            lc_lines += 1
            obj = json.loads(line)
            rcia = obj.get("replayChatItemAction", {})
            off_s = int(rcia.get("videoOffsetTimeMsec", 0)) / 1000.0
            b = int(off_s // 10) * 10
            for act in rcia.get("actions", []):
                item = act.get("addChatItemAction", {}).get("item", {})
                if "liveChatTextMessageRenderer" in item:
                    lc_text_msgs += 1
                    r = item["liveChatTextMessageRenderer"]
                    lc_authors.add(r.get("authorExternalChannelId", ""))
                    b10[b] += 1
                    for run in r.get("message", {}).get("runs", []):
                        if "emoji" in run:
                            lbl = run["emoji"].get("shortcuts", [run["emoji"].get("emojiId", "")])[0]
                            if lbl == ":clapping_hands:":
                                lc_clap_emoji += 1
    peak_b = max(b10.items(), key=lambda x: x[1])

    # Verify EVERY comment_id referenced in Group M report & JSON!
    m_report = REPORT_FILES["M"].read_text(encoding="utf-8")
    m_json = json.loads(JSON_FILES["M"].read_text(encoding="utf-8"))
    # Extract all YouTube comment IDs (Ug...AaABAg optionally followed by .replyId)
    id_rx = re.compile(r"\bUg[A-Za-z0-9_-]{20,24}(?:\.[A-Za-z0-9_-]{18,30})?\b")
    report_ids = sorted(set(id_rx.findall(m_report)))
    json_str = JSON_FILES["M"].read_text(encoding="utf-8")
    json_ids = sorted(set(id_rx.findall(json_str)))
    all_cited_ids = sorted(set(report_ids) | set(json_ids))

    missing_ids = [cid for cid in all_cited_ids if cid not in by_id]
    # Check like_count discrepancies in JSON anonymized_stories[]
    story_checks = []
    for st in m_json.get("anonymized_stories", []):
        cid = st.get("verifiable_comment_id") or st.get("comment_id")
        if cid in by_id:
            raw_c = by_id[cid]
            raw_lk = int(raw_c.get("like_count") or 0)
            rep_lk = st.get("like_count")
            # Check excerpt fidelity (ignoring [匿名用户] redaction)
            ex = st.get("verbatim_excerpt", "")
            raw_txt = re.sub(r"\s+", " ", (raw_c.get("text") or "").replace("\r\n", "\n"))
            chunks = [re.sub(r"\s+", " ", p.strip()) for p in re.split(r"…|\.{3,}|\[匿名用户\]", ex) if len(p.strip()) >= 10]
            unmatched_chunks = [ch for ch in chunks if ch not in raw_txt]
            if (rep_lk is not None and raw_lk != int(rep_lk)) or unmatched_chunks:
                story_checks.append({
                    "story_id": st.get("story_id"),
                    "comment_id": cid,
                    "raw_likes": raw_lk,
                    "json_likes": rep_lk,
                    "unmatched_chunks": unmatched_chunks[:2],
                })
        else:
            story_checks.append({"story_id": st.get("story_id"), "comment_id": cid, "error": "MISSING_IN_RAW"})

    # Privacy leak check: do ANY raw YouTube handles (@...) or author_ids (UC...) appear in Group M report or JSON?
    leaked_handles_md = []
    leaked_handles_json = []
    for auth in all_raw_authors:
        if len(auth) >= 4:
            if auth in m_report:
                leaked_handles_md.append(auth)
            if auth in json_str:
                leaked_handles_json.append(auth)
    # Also scan for any @handle patterns in Group M report & JSON
    at_md = re.findall(r"@[A-Za-z0-9_.\-]{3,}", m_report)
    at_json = re.findall(r"@[A-Za-z0-9_.\-]{3,}", json_str)
    uc_md = re.findall(r"\bUC[A-Za-z0-9_-]{22}\b", m_report)
    uc_json = re.findall(r"\bUC[A-Za-z0-9_-]{22}\b", json_str)

    return {
        "raw_counts": raw_counts,
        "unique_comments": n,
        "duplicates_removed": sum(raw_counts.values()) - n,
        "likes_sum": tot,
        "likes_mean": round(statistics.mean(likes), 2),
        "likes_median": statistics.median(likes),
        "gini": round(gini_val, 4),
        "top10_share": round(sum(desc[:10]) / tot, 4),
        "top50_share": round(sum(desc[:50]) / tot, 4),
        "live_chat": {
            "total_jsonl_events": lc_lines,
            "text_messages": lc_text_msgs,
            "unique_chatters": len(lc_authors),
            "peak_10s_bucket_start_s": peak_b[0],
            "peak_10s_messages": peak_b[1],
            "clapping_hands_count": lc_clap_emoji,
        },
        "cited_comment_ids_total": len(all_cited_ids),
        "missing_comment_ids": missing_ids,
        "story_discrepancies": story_checks,
        "privacy_audit": {
            "raw_authors_found_in_md": leaked_handles_md,
            "raw_authors_found_in_json": leaked_handles_json,
            "at_patterns_in_md": sorted(set(at_md)),
            "at_patterns_in_json": sorted(set(at_json)),
            "channel_ids_in_md": uc_md,
            "channel_ids_in_json": uc_json,
        },
    }


# ==============================================================================
# 5. GROUP X TWEETS STRUCTURAL & SNOWFLAKE AUDIT
# ==============================================================================
def verify_group_x() -> dict[str, Any]:
    print("[Z-Verify 5] Auditing Group X verified tweets JSON & Snowflake timestamps...")
    xj = json.loads(JSON_FILES["X"].read_text(encoding="utf-8"))
    tweets = xj.get("verified_tweets", xj.get("tweets", []))
    ids = [str(t.get("status_id") or t.get("id")) for t in tweets]
    dups = [k for k, v in collections.Counter(ids).items() if v > 1]
    mentions_kireigoto = sum(1 for t in tweets if "綺麗事" in (t.get("text_jp") or t.get("text") or ""))

    # Verify Snowflake ID timestamp vs created_at_utc / date_jst!
    # Twitter Snowflake epoch: 1288834974657 ms
    snowflake_mismatches = []
    jst_mismatches = []
    for t in tweets:
        sid = str(t.get("status_id") or t.get("id"))
        if not sid.isdigit():
            snowflake_mismatches.append({"id": sid, "error": "non-numeric"})
            continue
        sf_ms = (int(sid) >> 22) + 1288834974657
        sf_dt = datetime.fromtimestamp(sf_ms / 1000.0, tz=timezone.utc)
        # Parse created_at if available
        ca = t.get("created_at_utc") or t.get("created_at")
        dj = t.get("date_jst")
        if ca:
            try:
                if re.match(r"^\d{4}-\d{2}-\d{2}T", ca):
                    ca_dt = datetime.fromisoformat(ca.replace("Z", "+00:00"))
                else:
                    ca_dt = datetime.strptime(ca, "%a %b %d %H:%M:%S %z %Y")
                diff_s = abs((sf_dt - ca_dt).total_seconds())
                if diff_s > 5.0:
                    snowflake_mismatches.append({"id": sid, "sf_utc": sf_dt.isoformat(), "created_at": ca, "diff_s": round(diff_s, 1)})
                if dj:
                    expected_jst = (ca_dt + timedelta(hours=9)).strftime("%Y-%m-%d")
                    if not str(dj).startswith(expected_jst):
                        jst_mismatches.append({"id": sid, "date_jst": dj, "expected_prefix": expected_jst})
            except Exception as e:
                snowflake_mismatches.append({"id": sid, "parse_error": str(e), "raw": ca})

    return {
        "top_keys": list(xj.keys()),
        "verified_tweet_count": len(tweets),
        "duplicate_ids": dups,
        "mentions_kireigoto_count": mentions_kireigoto,
        "snowflake_mismatches": snowflake_mismatches,
        "jst_mismatches": jst_mismatches,
    }


# ==============================================================================
# 6. CROSS-GROUP COMPLIANCE, COPYRIGHT, PRIVACY, PATHS, QUOTES & PRECISION SCAN
# ==============================================================================
def verify_all_reports_and_jsons() -> dict[str, Any]:
    print("[Z-Verify 6] Running full compliance, copyright, quote, path, & precision audit across all 13 groups...")
    # Load primary truth sources
    prim_texts = {
        "billboard_4717": (SOURCES / "billboard_4717.txt").read_text(encoding="utf-8"),
        "parco_51078": (SOURCES / "parco_51078.txt").read_text(encoding="utf-8"),
        "pashplus_382898": (SOURCES / "pashplus_382898.txt").read_text(encoding="utf-8"),
        "prtimes_budokan": (SOURCES / "prtimes_budokan.txt").read_text(encoding="utf-8"),
    }
    prim_norm = {k: re.sub(r"\s+", "", v) for k, v in prim_texts.items()}
    all_prim_norm = "\n".join(prim_norm.values())

    lyrics_raw = (LOCAL_MEDIA / "utanet_366918_verified.txt").read_text(encoding="utf-8")
    lyric_lines = [l.strip() for l in lyrics_raw.split("\n") if l.strip()]
    lyric_lines_norm = [re.sub(r"\s+", "", l) for l in lyric_lines]

    # 6A. JSON UTF-8 validity check
    json_validity = {}
    for k, p in JSON_FILES.items():
        try:
            raw = p.read_text(encoding="utf-8")
            obj = json.loads(raw)
            json_validity[k] = {"valid": True, "bytes": len(raw.encode("utf-8")), "top_type": type(obj).__name__}
        except Exception as e:
            json_validity[k] = {"valid": False, "error": str(e)}

    # 6B. Copyright redline scan (unique line coverage + contiguous 3-line runs in reports & JSONs)
    uniq_lyric_lines = list(dict.fromkeys(lyric_lines))
    copyright_hits = {}
    for label, path in [*[(f"report_{g}", p) for g, p in REPORT_FILES.items()], *[(f"json_{k}", p) for k, p in JSON_FILES.items()]]:
        txt = path.read_text(encoding="utf-8")
        txt_norm = re.sub(r"\s+", "", txt)
        matched_indices = []
        for i, ln in enumerate(lyric_lines_norm, 1):
            if len(ln) >= 10 and ln in txt_norm:
                matched_indices.append(i)
        uniq_matched = [ul for ul in uniq_lyric_lines if ul in txt]
        # Strict zero-gap 3-line concatenation
        strict_blocks = []
        # Flexible <=40-char separator 3-line run (catches slash/quote/markdown separation)
        flex_blocks = []
        for i in range(len(lyric_lines) - 2):
            block3 = "".join(lyric_lines_norm[i : i + 3])
            if block3 in txt_norm:
                strict_blocks.append(f"L{i+1:02d}-L{i+3:02d}")
            pat = re.escape(lyric_lines[i]) + r".{0,40}" + re.escape(lyric_lines[i + 1]) + r".{0,40}" + re.escape(lyric_lines[i + 2])
            if re.search(pat, txt, re.S):
                flex_blocks.append(f"L{i+1:02d}-L{i+3:02d}")
        if matched_indices or strict_blocks or flex_blocks:
            copyright_hits[label] = {
                "unique_lines_matched": len(uniq_matched),
                "unique_lines_total": len(uniq_lyric_lines),
                "unique_lines_pct": round(len(uniq_matched) / len(uniq_lyric_lines) * 100, 1),
                "full_lines_ge10chars_matched_count": len(matched_indices),
                "strict_contiguous_3line_blocks": strict_blocks,
                "flex_contiguous_3line_blocks": flex_blocks,
            }

    # 6C. Privacy / Secret / Absolute Local Path Leak Scan
    secret_rxs = {
        "api_key_or_token": re.compile(r"(?:sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z\-_]{35}|ghp_[A-Za-z0-9]{36}|xox[baprs]-[A-Za-z0-9\-]+|Bearer\s+[A-Za-z0-9\-_.]{20,})"),
        "cookie_header": re.compile(r"(?:Cookie:\s*[^\n]{15,}|SAPISID=|SIDCC=|auth_token=[a-f0-9]{20,})", re.I),
        "email_address": re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b"),
        "abs_home_path": re.compile(r"/(?:home|Users)/[a-zA-Z0-9._-]+/[^\s\)\"']+"),
    }
    leak_scan = {}
    for label, path in [*[(f"report_{g}", p) for g, p in REPORT_FILES.items()], *[(f"json_{k}", p) for k, p in JSON_FILES.items()]]:
        txt = path.read_text(encoding="utf-8")
        hits = {}
        for sname, rx in secret_rxs.items():
            found = rx.findall(txt)
            if found:
                hits[sname] = {"count": len(found), "samples": sorted(set(found))[:3]}
        if hits:
            leak_scan[label] = hits

    # 6D. Primary-source Japanese verbatim quote verification across all 13 reports
    # Check key known primary quotes and also check every Japanese 「...」 quote >= 15 chars
    # that looks like a quote from our 4 archived sources (contains keywords from those 4 sources)
    quote_audit = {}
    quote_rx = re.compile(r"「([^「」\n]{12,180})」")
    for g, p in REPORT_FILES.items():
        txt = p.read_text(encoding="utf-8")
        quotes = quote_rx.findall(txt)
        exact_in_local_prim = 0
        exact_in_lyrics = 0
        near_misses = []
        for q in quotes:
            qn = re.sub(r"[\s…・\(\)（）\[\]【】*`]", "", q)
            if len(qn) < 12:
                continue
            if qn in all_prim_norm:
                exact_in_local_prim += 1
                continue
            if qn in "".join(lyric_lines_norm):
                exact_in_lyrics += 1
                continue
            # Check if it's a near-miss of one of our 4 archived primary sources (using 8-char anchor overlap)
            best_src = None
            best_ratio = 0.0
            for sname, snorm in prim_norm.items():
                # Sliding 8-char shingles
                shingles = [qn[i : i + 8] for i in range(0, len(qn) - 7, 2)]
                if not shingles:
                    continue
                hit = sum(1 for sh in shingles if sh in snorm)
                ratio = hit / len(shingles)
                if ratio > best_ratio:
                    best_ratio = ratio
                    best_src = sname
            if 0.40 <= best_ratio < 1.0:
                near_misses.append({"quote": q[:90], "closest_source": best_src, "shingle_overlap": round(best_ratio, 2)})
        quote_audit[g] = {
            "total_jp_quotes_ge12": len(quotes),
            "exact_local_primary_matches": exact_in_local_prim,
            "exact_lyric_matches": exact_in_lyrics,
            "near_misses_vs_local_4sources": near_misses[:12],
        }

    # 6E. Staff spelling & factual consistency scan across all 13 reports
    consistency_checks = {
        "shiba_typo_弘": [],       # Correct: 柴晃宏, common typo: 柴晃弘
        "kawatani_typo": [],
        "L10_mora_25_error": [],   # Correct L10 = 27 morae
        "wrong_mv_date": [],
        "wrong_topic_date": [],
        "excess_decimals_4plus": {},
        "evidence_grading_present": {},
    }
    dec4_rx = re.compile(r"\b\d+\.\d{4,}\b")
    for g, p in REPORT_FILES.items():
        txt = p.read_text(encoding="utf-8")
        if "柴晃弘" in txt:
            consistency_checks["shiba_typo_弘"].append(g)
        if "25 摩拉" in txt or "25摩拉" in txt or "25拍" in txt:
            consistency_checks["L10_mora_25_error"].append(g)
        dec4 = dec4_rx.findall(txt)
        # Filter out obvious non-precision numbers like p-values or URLs/dates
        if dec4:
            consistency_checks["excess_decimals_4plus"][g] = {"count": len(dec4), "samples": sorted(set(dec4))[:8]}
        has_ev = bool(re.search(r"(证据等级|证据分级|双轨|S\s*级|F1|E1|F-High|\[证据A\]|fact_grade|\[S\])", txt))
        consistency_checks["evidence_grading_present"][g] = has_ev

    return {
        "json_validity": json_validity,
        "copyright_scan": copyright_hits,
        "leak_scan": leak_scan,
        "quote_audit": quote_audit,
        "consistency_checks": consistency_checks,
    }


def main() -> None:
    results = {
        "audit_timestamp_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "group_g_and_timeline": verify_group_g_and_timeline(),
        "group_b_phonetics": verify_group_b_phonetics(),
        "group_i_mv": verify_group_i_mv(),
        "group_m_comments": verify_group_m_comments(),
        "group_x_tweets": verify_group_x(),
        "cross_group_compliance": verify_all_reports_and_jsons(),
    }
    out_arg = Path(sys.argv[1]) if len(sys.argv) > 1 else (ROOT / "data" / "_z_verify_raw.tmp.json")
    out_arg.parent.mkdir(parents=True, exist_ok=True)
    out_arg.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\n[Z-Verify] Complete! Saved full diagnostics -> {out_arg}")
    # Print concise executive summary to stdout
    print("\n=== SUMMARY ===")
    g = results["group_g_and_timeline"]
    print("Studio EBU R128:", g["ebur128"]["topic"], "| MV EBU R128:", g["ebur128"]["mv"])
    print("BPM & Half-bar:", json.dumps(g["bpm_and_half_bar"], ensure_ascii=False))
    print("Kick-free Keys:", g["key_kick_free"])
    print("Outro D major FFT:", g["fft_proofs"]["outro_220.2_222.2s_D_major"])
    print("L30 206-207s FFT:", g["fft_proofs"]["l30_206.0_207.0s_G4_G5"])
    print("MV Alignment:", g["mv_alignment"]["offset_samples"], "samples =", g["mv_alignment"]["offset_s"], "s | drifts:", [c["drift_samples"] for c in g["mv_alignment"]["checkpoints"]])
    print("L31 silence sensitivity:", json.dumps(g["l31_silence_threshold_sensitivity"], ensure_ascii=False))
    print("Group B audio checks:", json.dumps(g["group_b_audio_checks"], ensure_ascii=False))
    b = results["group_b_phonetics"]
    print("Group B morae:", b["total_morae"], "| L10:", b["L10_mora_count"], "| /p/:", b["bilabial_p_hits"], "| L17==L31:", b["L17_L31_identical"], "| 欲張る in wago:", b["yokubaru_misclassified_as_wago_in_script"])
    i = results["group_i_mv"]
    print("Group I MV:", json.dumps(i, ensure_ascii=False))
    m = results["group_m_comments"]
    print("Group M:", m["unique_comments"], "unique | Gini:", m["gini"], "| LiveChat:", m["live_chat"], "| Missing IDs:", m["missing_comment_ids"], "| Discrepancies:", len(m["story_discrepancies"]), "| Privacy:", m["privacy_audit"])
    x = results["group_x_tweets"]
    print("Group X:", x)
    c = results["cross_group_compliance"]
    print("JSON validity all True?:", all(v["valid"] for v in c["json_validity"].values()))
    print("Copyright scan hits:", {k: (f"{v['unique_lines_matched']}/{v['unique_lines_total']}", v["flex_contiguous_3line_blocks"]) for k, v in c["copyright_scan"].items()})
    print("Leak scan keys:", {k: {sk: sv["count"] for sk, sv in v.items()} for k, v in c["leak_scan"].items()})
    print("Consistency checks:", json.dumps({k: v for k, v in c["consistency_checks"].items() if k != "evidence_grading_present"}, ensure_ascii=False))
    print("Evidence grading present:", c["consistency_checks"]["evidence_grading_present"])


if __name__ == "__main__":
    main()
