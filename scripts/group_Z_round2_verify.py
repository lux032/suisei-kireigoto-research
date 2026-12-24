#!/usr/bin/env python3
"""
Group Z (Round 2): Independent Cross-Group Adversarial Verification & Regression Script
Project: Hoshimachi Suisei "綺麗事" (Kireigoto) Interdisciplinary Deep Research

Independently executes from scratch:
  1. Group H 48kHz Vocal Micro-Acoustics Forensics (topic_studio_48k_24bit.wav):
     a) Core range (F#3-C#5), D#3 passing notes (L03 21.85s, L18 112.29s), B4 belts
     b) New discovery audit: L15 (91.19-91.41s) & L29 (202.18-202.40s) 80ms flick/overshoot
        to 606.9 / 593.7 Hz (D5/D#5) — Mid/Side narrowband STFT subharmonic & harmonic ridge
        check to rule out guitar/piano/octave-tracking artifacts, plus L15 vs L29 C#5 H1-H2
     c) Showdown 1 (G vs H): 206.0-207.1s L30 ("それでも歌おう") 837 Hz G#5 peak —
        high-res zero-padded FFT harmonic & vibrato phase-locking forensics (f(h1) vs f(h2)/2
        vs f(h3)/3 vs f(h4)/4, M-S isolation across harmonics, L16/L01/L31 controls)
     d) Showdown 2 (B vs H vs G): 207.00-209.50s 10ms multi-band & pitch-ridge forensics
        covering BOTH 207.10-207.95s silence/207.75s onset (instrumental pickup vs vocal scoop)
        AND 208.50-208.69s "不完全｜だから" 0.19s dip (pause/breath vs /N/+/d/ occlusion)
     e) Independent recomputation of 9 repeated-phrase "zero copy-paste" correlations
        and Group H statistical tests (Kruskal-Wallis, Mann-Whitney U, Wilcoxon)
     f) Group H live performance & negative verification compliance audit (audio_measured: false)
  2. Group X1 (34) vs Group X2 (72) Reconciliation, Snowflake Audit, Live fxtwitter Check & Privacy:
     a) Exact set intersection, X1-only, X2-only, union unique Status IDs (+ RT unwrap analysis)
     b) 64-bit Twitter Snowflake UTC/JST verification across all 72 X2 + 34 X1 tweets
     c) Stratified live HTTP check (>=18 key X2 tweets) against https://api.fxtwitter.com/status/{id}
     d) Ordinary non-public user handle exposure / privacy audit on X1 & X2
  3. Round 1 Remediation Regression (ERR-01 through ERR-11):
     - Group J MV chronology, Group I 3 P0 visual fixes, Group C timeline, Group B 欲張る & script,
       Group G 27 morae & 4-decimal false precision & 620/500/850ms note, Group D quotes,
       all-repo /home/<user> leak check, all JSON UTF-8 validity, lyric density compliance.
"""

from __future__ import annotations

import html
import json
import math
import re
import time
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import numpy as np
import scipy.signal as signal
import scipy.stats as stats
import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
STUDIO_WAV = ROOT / "local_media" / "topic_studio_48k_24bit.wav"
MV_WAV = ROOT / "local_media" / "mv_audio_48k_24bit.wav"
LYRICS_TXT = ROOT / "local_media" / "utanet_366918_verified.txt"
OUT_JSON = ROOT / "data" / "group_Z_round2_verify_raw.json"

TWITTER_EPOCH_MS = 1288834974657
JST = timezone(timedelta(hours=9))


def db(x: float, floor: float = 1e-12) -> float:
    return float(20.0 * np.log10(max(float(x), floor)))


def hz_to_note(hz: float) -> str:
    if hz <= 0:
        return "N/A"
    midi = 69.0 + 12.0 * math.log2(hz / 440.0)
    nearest = int(round(midi))
    cents = (midi - nearest) * 100.0
    names = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
    note = f"{names[nearest % 12]}{nearest // 12 - 1}"
    return f"{note} ({cents:+.0f}c)"


def bandpass(x: np.ndarray, sr: int, lo: float, hi: float, order: int = 4) -> np.ndarray:
    sos = signal.butter(order, [lo / (sr / 2.0), hi / (sr / 2.0)], btype="band", output="sos")
    return signal.sosfiltfilt(sos, x)


def parabolic_peak(mag: np.ndarray, freqs: np.ndarray, f_lo: float, f_hi: float) -> tuple[float, float]:
    mask = (freqs >= f_lo) & (freqs <= f_hi)
    idxs = np.where(mask)[0]
    if len(idxs) == 0:
        return 0.0, 0.0
    sub = mag[idxs]
    k_rel = int(np.argmax(sub))
    k = int(idxs[k_rel])
    val = float(mag[k])
    f_peak = float(freqs[k])
    if 0 < k < len(mag) - 1:
        a, b, c = float(mag[k - 1]), float(mag[k]), float(mag[k + 1])
        denom = a - 2.0 * b + c
        if abs(denom) > 1e-12:
            delta = 0.5 * (a - c) / denom
            if abs(delta) < 1.0:
                df = float(freqs[1] - freqs[0])
                f_peak = float(freqs[k] + delta * df)
                val = float(b - 0.25 * (a - c) * delta)
    return f_peak, max(val, 1e-12)


def narrowband_slice(M: np.ndarray, S: np.ndarray, sr: int, t_center: float, win_ms: float = 80.0, n_fft: int = 16384):
    half = int(round((win_ms / 1000.0) * sr / 2.0))
    c = int(round(t_center * sr))
    a = max(0, c - half)
    b = min(len(M), c + half)
    m_seg = M[a:b]
    s_seg = S[a:b]
    w = np.hanning(len(m_seg))
    m_spec = np.abs(np.fft.rfft(m_seg * w, n=n_fft))
    s_spec = np.abs(np.fft.rfft(s_seg * w, n=n_fft))
    freqs = np.fft.rfftfreq(n_fft, 1.0 / sr)
    return freqs, m_spec, s_spec


def harmonic_probe(M: np.ndarray, S: np.ndarray, sr: int, t_center: float, f_est: float,
                   win_ms: float = 80.0, search_pct: float = 0.06) -> dict[str, Any]:
    freqs, m_spec, s_spec = narrowband_slice(M, S, sr, t_center, win_ms=win_ms, n_fft=32768)
    f1, m1 = parabolic_peak(m_spec, freqs, f_est * (1 - search_pct), f_est * (1 + search_pct))
    _, s1 = parabolic_peak(s_spec, freqs, f1 - 12.0, f1 + 12.0)

    def probe_mult(mult: float) -> dict[str, Any]:
        target = f1 * mult
        tol = max(12.0, target * 0.03)
        fp, mp = parabolic_peak(m_spec, freqs, target - tol, target + tol)
        _, sp = parabolic_peak(s_spec, freqs, fp - 12.0, fp + 12.0)
        return {
            "freq_hz": round(fp, 2),
            "mid_amp": round(mp, 2),
            "rel_h1_db": round(db(mp / m1), 2),
            "ms_db": round(db(mp / sp), 2),
        }

    return {
        "time_s": round(t_center, 3),
        "f0_hz": round(f1, 2),
        "note": hz_to_note(f1),
        "h05_sub": probe_mult(0.5),
        "h1": {"freq_hz": round(f1, 2), "mid_amp": round(m1, 2), "ms_db": round(db(m1 / s1), 2)},
        "h15_sub": probe_mult(1.5),
        "h2": probe_mult(2.0),
        "h25_sub": probe_mult(2.5),
        "h3": probe_mult(3.0),
        "h4": probe_mult(4.0),
        "h1_minus_h2_db": round(db(m1) - db(probe_mult(2.0)["mid_amp"]), 2),
    }


def audit_group_h_dsp() -> dict[str, Any]:
    audio, sr = sf.read(str(STUDIO_WAV), always_2d=True)
    assert sr == 48000, f"Unexpected sr={sr}"
    L, R = audio[:, 0], audio[:, 1]
    M = 0.5 * (L + R)
    S = 0.5 * (L - R)

    res: dict[str, Any] = {"sample_rate_hz": sr, "duration_s": round(len(M) / sr, 4)}

    # 1. Core range + D#3 passing notes + B4 belt checks
    range_probes = [
        ("L02_F#3_unambiguous", 20.85, 185.0, 90.0),
        ("L08_F#3_unambiguous", 51.19, 185.0, 90.0),
        ("L18_F#3_unambiguous", 110.80, 185.0, 90.0),
        ("L03_D#3_passing", 21.85, 155.6, 100.0),
        ("L18_D#3_passing", 112.29, 155.6, 100.0),
        ("L06_D#3_bass_overlap_check", 37.86, 155.6, 100.0),
        ("L01_B4_belt", 7.26, 493.9, 80.0),
        ("L09_B4_belt", 62.99, 493.9, 80.0),
        ("L11_B4_belt", 79.22, 493.9, 80.0),
        ("L21_B4_belt", 137.17, 493.9, 80.0),
        ("L25_B4_belt", 190.29, 493.9, 80.0),
    ]
    res["range_probes"] = {
        name: harmonic_probe(M, S, sr, t, f_est, win_ms=w)
        for name, t, f_est, w in range_probes
    }

    # 2. L15 (91.10-91.50s) & L29 (202.10-202.50s) 80ms overshoot/flick audit
    def trace_flick(t_start: float, t_end: float, step_s: float = 0.020) -> list[dict[str, Any]]:
        rows = []
        t = t_start
        while t <= t_end + 1e-6:
            freqs, m_spec, s_spec = narrowband_slice(M, S, sr, t, win_ms=50.0, n_fft=32768)
            # Peak in 500-660 Hz band
            fp, mp = parabolic_peak(m_spec, freqs, 500.0, 660.0)
            _, sp = parabolic_peak(s_spec, freqs, fp - 12.0, fp + 12.0)
            # Check 0.5f, 1.5f, 2f, 3f
            _, m05 = parabolic_peak(m_spec, freqs, fp * 0.5 - 12.0, fp * 0.5 + 12.0)
            _, m15 = parabolic_peak(m_spec, freqs, fp * 1.5 - 15.0, fp * 1.5 + 15.0)
            f2, m2 = parabolic_peak(m_spec, freqs, fp * 2.0 - 20.0, fp * 2.0 + 20.0)
            _, s2 = parabolic_peak(s_spec, freqs, f2 - 15.0, f2 + 15.0)
            f3, m3 = parabolic_peak(m_spec, freqs, fp * 3.0 - 25.0, fp * 3.0 + 25.0)
            _, s3 = parabolic_peak(s_spec, freqs, f3 - 15.0, f3 + 15.0)
            rows.append({
                "t_s": round(t, 3),
                "f1_hz": round(fp, 1),
                "note": hz_to_note(fp),
                "h1_amp": round(mp, 1),
                "h1_ms_db": round(db(mp / sp), 1),
                "h05_rel_db": round(db(m05 / mp), 1),
                "h15_rel_db": round(db(m15 / mp), 1),
                "h2_hz": round(f2, 1),
                "h2_rel_db": round(db(m2 / mp), 1),
                "h2_ms_db": round(db(m2 / s2), 1),
                "h3_rel_db": round(db(m3 / mp), 1),
                "h3_ms_db": round(db(m3 / s3), 1),
                "h1_minus_h2_db": round(db(mp / m2), 2),
            })
            t += step_s
        return rows

    res["l15_flick_trace"] = trace_flick(91.12, 91.48, 0.020)
    res["l29_flick_trace"] = trace_flick(202.12, 202.48, 0.020)

    # Check if there is any competing lower vocal note (240-500 Hz) simultaneously during the flick
    def check_competing_band(t_center: float) -> dict[str, Any]:
        freqs, m_spec, s_spec = narrowband_slice(M, S, sr, t_center, win_ms=60.0, n_fft=32768)
        f_hi, m_hi = parabolic_peak(m_spec, freqs, 580.0, 630.0)
        f_lo, m_lo = parabolic_peak(m_spec, freqs, 240.0, 500.0)
        _, s_lo = parabolic_peak(s_spec, freqs, f_lo - 12.0, f_lo + 12.0)
        return {
            "t_s": t_center,
            "flick_f_hz": round(f_hi, 1),
            "flick_amp": round(m_hi, 1),
            "max_240_500_hz": round(f_lo, 1),
            "max_240_500_amp": round(m_lo, 1),
            "max_240_500_rel_db": round(db(m_lo / m_hi), 1),
            "max_240_500_ms_db": round(db(m_lo / s_lo), 1),
        }

    res["flick_competing_band_check"] = {
        "L15_91.22": check_competing_band(91.22),
        "L29_202.22": check_competing_band(202.22),
    }

    # 3. SHOWDOWN 1 (G vs H): 206.0-207.1s L30 "それでも歌おう" 837 Hz G#5 peak forensics
    # Measure f(h1), f(h2)/2, f(h3)/3, f(h4)/4 across 205.85-207.00s at 25ms step (70ms window)
    l30_frames = []
    t = 205.85
    while t <= 207.02:
        freqs, m_spec, s_spec = narrowband_slice(M, S, sr, t, win_ms=75.0, n_fft=65536)
        f1, m1 = parabolic_peak(m_spec, freqs, 395.0, 440.0)
        _, s1 = parabolic_peak(s_spec, freqs, f1 - 10.0, f1 + 10.0)
        f2, m2 = parabolic_peak(m_spec, freqs, 790.0, 880.0)
        _, s2 = parabolic_peak(s_spec, freqs, f2 - 12.0, f2 + 12.0)
        f3, m3 = parabolic_peak(m_spec, freqs, 1185.0, 1320.0)
        _, s3 = parabolic_peak(s_spec, freqs, f3 - 15.0, f3 + 15.0)
        f4, m4 = parabolic_peak(m_spec, freqs, 1580.0, 1760.0)
        _, s4 = parabolic_peak(s_spec, freqs, f4 - 18.0, f4 + 18.0)
        # Also check 1.5*f2 = 1255.5 vs 3*f1, and check if h2 peak has sideband/split
        # Also check 300-3500 Hz sideband width around 837 Hz
        l30_frames.append({
            "t_s": round(t, 3),
            "f1": round(f1, 2), "h1_db": round(db(m1), 2), "h1_ms_db": round(db(m1 / s1), 2),
            "f2": round(f2, 2), "f2_div2": round(f2 / 2.0, 2), "h2_db": round(db(m2), 2), "h2_ms_db": round(db(m2 / s2), 2),
            "f3": round(f3, 2), "f3_div3": round(f3 / 3.0, 2), "h3_db": round(db(m3), 2), "h3_ms_db": round(db(m3 / s3), 2),
            "f4": round(f4, 2), "f4_div4": round(f4 / 4.0, 2), "h4_db": round(db(m4), 2), "h4_ms_db": round(db(m4 / s4), 2),
            "h2_minus_h1_db": round(db(m2 / m1), 2),
            "h3_minus_h1_db": round(db(m3 / m1), 2),
            "h4_minus_h2_db": round(db(m4 / m2), 2),
            "cents_f2div2_vs_f1": round(1200.0 * math.log2((f2 / 2.0) / f1), 2),
            "cents_f3div3_vs_f1": round(1200.0 * math.log2((f3 / 3.0) / f1), 2),
            "cents_f4div4_vs_f2div2": round(1200.0 * math.log2((f4 / 4.0) / (f2 / 2.0)), 2),
        })
        t += 0.025

    # Compute vibrato phase correlation across sustained window 206.00-206.95s
    sust = [r for r in l30_frames if 206.00 <= r["t_s"] <= 206.95]
    f1_arr = np.array([r["f1"] for r in sust])
    f2_arr = np.array([r["f2_div2"] for r in sust])
    f3_arr = np.array([r["f3_div3"] for r in sust])
    f4_arr = np.array([r["f4_div4"] for r in sust])

    r12, p12 = stats.pearsonr(f1_arr, f2_arr)
    r13, p13 = stats.pearsonr(f1_arr, f3_arr)
    r24, p24 = stats.pearsonr(f2_arr, f4_arr)
    r14, p14 = stats.pearsonr(f1_arr, f4_arr)

    # Also measure L16 (95.0-96.1s) and L01 (1.0-2.0s F#4) and L31 (208.8-209.6s F#4) controls
    def control_h2_minus_h1(t_a: float, t_b: float, f_lo: float, f_hi: float) -> dict[str, Any]:
        vals_diff, vals_ms1, vals_ms2, vals_c = [], [], [], []
        t = t_a
        while t <= t_b:
            freqs, m_spec, s_spec = narrowband_slice(M, S, sr, t, win_ms=75.0, n_fft=65536)
            f1, m1 = parabolic_peak(m_spec, freqs, f_lo, f_hi)
            _, s1 = parabolic_peak(s_spec, freqs, f1 - 10.0, f1 + 10.0)
            f2, m2 = parabolic_peak(m_spec, freqs, f1 * 2.0 - 20.0, f1 * 2.0 + 20.0)
            _, s2 = parabolic_peak(s_spec, freqs, f2 - 12.0, f2 + 12.0)
            vals_diff.append(db(m2 / m1))
            vals_ms1.append(db(m1 / s1))
            vals_ms2.append(db(m2 / s2))
            vals_c.append(1200.0 * math.log2((f2 / 2.0) / f1))
            t += 0.030
        return {
            "median_h2_minus_h1_db": round(float(np.median(vals_diff)), 2),
            "max_h2_minus_h1_db": round(float(np.max(vals_diff)), 2),
            "median_h1_ms_db": round(float(np.median(vals_ms1)), 2),
            "median_h2_ms_db": round(float(np.median(vals_ms2)), 2),
            "median_abs_cents_err": round(float(np.median(np.abs(vals_c))), 2),
        }

    # Clean center (|M| - 1.2*|S|) vibrato-locking check across h2, h3(odd), h4, h5(odd)
    c_f1m, c_f1v, c_f2, c_f3, c_f4, c_f5 = [], [], [], [], [], []
    t = 206.00
    while t <= 206.96:
        freqs, m_sp, s_sp = narrowband_slice(M, S, sr, t, win_ms=75.0, n_fft=65536)
        v_sp = np.maximum(0.0, m_sp - 1.2 * s_sp)
        p1m, _ = parabolic_peak(m_sp, freqs, 395.0, 440.0)
        p1v, _ = parabolic_peak(v_sp, freqs, 395.0, 440.0)
        p2, _ = parabolic_peak(v_sp, freqs, 790.0, 880.0)
        p3, _ = parabolic_peak(v_sp, freqs, 1185.0, 1320.0)
        p4, _ = parabolic_peak(v_sp, freqs, 1580.0, 1760.0)
        p5, _ = parabolic_peak(v_sp, freqs, 1975.0, 2200.0)
        c_f1m.append(p1m); c_f1v.append(p1v)
        c_f2.append(p2 / 2.0); c_f3.append(p3 / 3.0); c_f4.append(p4 / 4.0); c_f5.append(p5 / 5.0)
        t += 0.025
    c_f2a, c_f3a, c_f4a, c_f5a = map(np.array, (c_f2, c_f3, c_f4, c_f5))
    r23, p23 = stats.pearsonr(c_f2a, c_f3a)
    r24c, p24c = stats.pearsonr(c_f2a, c_f4a)
    r34, p34 = stats.pearsonr(c_f3a, c_f4a)
    r25, p25 = stats.pearsonr(c_f2a, c_f5a)
    freqs_pad, m_pad, s_pad = narrowband_slice(M, S, sr, 206.45, win_ms=300.0, n_fft=65536)
    pad_fm, pad_am = parabolic_peak(m_pad, freqs_pad, 410.0, 417.0)
    pad_fs, pad_as = parabolic_peak(s_pad, freqs_pad, 410.0, 417.0)

    # Check if there is a stereo difference between h1 and h2 in L30 (e.g., if double-tracked octave is panned or wider!)
    # Also check high-res FFT over the whole 206.0-206.95s window for split peaks around 837 Hz
    res["showdown1_L30_837Hz"] = {
        "sustained_window_s": [206.00, 206.95],
        "n_frames": len(sust),
        "median_h2_minus_h1_db": round(float(np.median([r["h2_minus_h1_db"] for r in sust])), 2),
        "max_h2_minus_h1_db": round(float(np.max([r["h2_minus_h1_db"] for r in sust])), 2),
        "median_h3_minus_h1_db": round(float(np.median([r["h3_minus_h1_db"] for r in sust])), 2),
        "median_h4_minus_h2_db": round(float(np.median([r["h4_minus_h2_db"] for r in sust])), 2),
        "median_h1_ms_db": round(float(np.median([r["h1_ms_db"] for r in sust])), 2),
        "median_h2_ms_db": round(float(np.median([r["h2_ms_db"] for r in sust])), 2),
        "median_h3_ms_db": round(float(np.median([r["h3_ms_db"] for r in sust])), 2),
        "median_h4_ms_db": round(float(np.median([r["h4_ms_db"] for r in sust])), 2),
        "stereo_pad_masking_410_417Hz": {
            "mid_peak_hz": round(pad_fm, 2), "mid_amp": round(pad_am, 1),
            "side_peak_hz": round(pad_fs, 2), "side_amp": round(pad_as, 1),
            "side_exceeds_mid": bool(pad_as > pad_am),
        },
        "clean_center_harmonic_vibrato_lock": {
            "f2div2_vs_f3div3_odd": {"r": round(float(r23), 4), "p": float(f"{p23:.2e}"), "med_abs_cents": round(float(np.median(np.abs(1200.0 * np.log2(c_f2a / c_f3a)))), 2)},
            "f2div2_vs_f4div4": {"r": round(float(r24c), 4), "p": float(f"{p24c:.2e}"), "med_abs_cents": round(float(np.median(np.abs(1200.0 * np.log2(c_f2a / c_f4a)))), 2)},
            "f3div3_vs_f4div4": {"r": round(float(r34), 4), "p": float(f"{p34:.2e}"), "med_abs_cents": round(float(np.median(np.abs(1200.0 * np.log2(c_f3a / c_f4a)))), 2)},
            "f2div2_vs_f5div5_odd": {"r": round(float(r25), 4), "p": float(f"{p25:.2e}"), "med_abs_cents": round(float(np.median(np.abs(1200.0 * np.log2(c_f2a / c_f5a)))), 2)},
        },
        "vibrato_corr_f1_vs_f2div2": {"r": round(float(r12), 4), "p": float(f"{p12:.3e}"),
                                      "median_abs_cents_diff": round(float(np.median(np.abs([r["cents_f2div2_vs_f1"] for r in sust]))), 2),
                                      "mean_signed_cents_diff": round(float(np.mean([r["cents_f2div2_vs_f1"] for r in sust])), 2)},
        "vibrato_corr_f1_vs_f3div3": {"r": round(float(r13), 4), "p": float(f"{p13:.3e}"),
                                      "median_abs_cents_diff": round(float(np.median(np.abs([r["cents_f3div3_vs_f1"] for r in sust]))), 2)},
        "vibrato_corr_f2div2_vs_f4div4": {"r": round(float(r24), 4), "p": float(f"{p24:.3e}"),
                                          "median_abs_cents_diff": round(float(np.median(np.abs([r["cents_f4div4_vs_f2div2"] for r in sust]))), 2)},
        "vibrato_corr_f1_vs_f4div4": {"r": round(float(r14), 4), "p": float(f"{p14:.3e}")},
        "controls": {
            "L16_G#4_95.1_96.0s": control_h2_minus_h1(95.10, 96.00, 395.0, 440.0),
            "L01_F#4_1.05_1.60s": control_h2_minus_h1(1.05, 1.60, 350.0, 390.0),
            "L31_F#4_209.0_209.6s": control_h2_minus_h1(209.00, 209.60, 350.0, 390.0),
        },
        "sample_frames": sust[::4],
    }

    # 4. SHOWDOWN 2 (B vs H vs G): 207.00-209.40s 10ms multi-band & harmonic onset/dip forensics
    M_low = bandpass(M, sr, 100.0, 350.0)     # voice bar / nasal murmur / low scoop
    M_mid = bandpass(M, sr, 350.0, 1500.0)    # vocal F1/F2 core
    M_hi = bandpass(M, sr, 1500.0, 4000.0)    # F3 / consonant burst / singer formant
    M_fric = bandpass(M, sr, 4000.0, 10000.0) # breath / frication / /f/ /s/
    S_vox = bandpass(S, sr, 300.0, 3500.0)
    M_vox = bandpass(M, sr, 300.0, 3500.0)

    win_s = 0.020
    step_s = 0.010
    win_n = int(round(win_s * sr))
    step_n = int(round(step_s * sr))
    scan_rows = []
    t = 207.00
    while t <= 209.40 + 1e-6:
        i0 = int(round((t - win_s / 2.0) * sr))
        i1 = i0 + win_n
        rms_full = float(np.sqrt(np.mean(0.5 * (L[i0:i1] ** 2 + R[i0:i1] ** 2))))
        rms_m = float(np.sqrt(np.mean(M[i0:i1] ** 2)))
        rms_s = float(np.sqrt(np.mean(S[i0:i1] ** 2)))
        rms_mvox = float(np.sqrt(np.mean(M_vox[i0:i1] ** 2)))
        rms_svox = float(np.sqrt(np.mean(S_vox[i0:i1] ** 2)))
        rms_low = float(np.sqrt(np.mean(M_low[i0:i1] ** 2)))
        rms_mid = float(np.sqrt(np.mean(M_mid[i0:i1] ** 2)))
        rms_hi = float(np.sqrt(np.mean(M_hi[i0:i1] ** 2)))
        rms_fric = float(np.sqrt(np.mean(M_fric[i0:i1] ** 2)))
        # Peak frequency in 120-900 Hz for Mid
        freqs, m_sp, s_sp = narrowband_slice(M, S, sr, t, win_ms=40.0, n_fft=16384)
        fp, mp = parabolic_peak(m_sp, freqs, 120.0, 900.0)
        _, sp = parabolic_peak(s_sp, freqs, fp - 15.0, fp + 15.0)
        scan_rows.append({
            "t_s": round(t, 3),
            "full_db": round(db(rms_full), 2),
            "mvox_db": round(db(rms_mvox), 2),
            "vox_ms_db": round(db(rms_mvox / max(rms_svox, 1e-12)), 1),
            "low100_350_db": round(db(rms_low), 2),
            "mid350_1500_db": round(db(rms_mid), 2),
            "hi1500_4000_db": round(db(rms_hi), 2),
            "fric4k_10k_db": round(db(rms_fric), 2),
            "peak_120_900_hz": round(fp, 1),
            "peak_ms_db": round(db(mp / sp), 1),
        })
        t += step_s

    # Zoom specifically on:
    # A) 207.65-208.15s (is 207.72-207.90s vocal scoop or instrumental pickup?)
    # B) 208.35-208.90s ("不完全｜だから" 208.50-208.69s 0.19s dip)
    onset_zoom = [r for r in scan_rows if 207.65 <= r["t_s"] <= 208.15]
    dip_zoom = [r for r in scan_rows if 208.35 <= r["t_s"] <= 208.90]

    # Also inspect harmonic stack at 207.76s, 207.82s, 207.90s, 208.00s!
    onset_harmonics = {
        f"t_{tc:.2f}": harmonic_probe(M, S, sr, tc, fe, win_ms=50.0, search_pct=0.12)
        for tc, fe in [(207.76, 250.0), (207.80, 260.0), (207.84, 310.0), (207.90, 350.0), (208.00, 370.0)]
    }
    # Inspect harmonic stack & silence inside 208.45-208.75s
    dip_min_full = min(dip_zoom, key=lambda r: r["full_db"])
    dip_min_mvox = min(dip_zoom, key=lambda r: r["mvox_db"])
    dip_min_low = min(dip_zoom, key=lambda r: r["low100_350_db"])

    res["showdown2_L31_onset_and_dip"] = {
        "silence_floor_207_15_to_207_65": {
            "min_full_db": min(r["full_db"] for r in scan_rows if 207.15 <= r["t_s"] <= 207.65),
            "median_full_db": round(float(np.median([r["full_db"] for r in scan_rows if 207.15 <= r["t_s"] <= 207.65])), 2),
            "min_mvox_db": min(r["mvox_db"] for r in scan_rows if 207.15 <= r["t_s"] <= 207.65),
        },
        "onset_207_65_to_208_15": onset_zoom,
        "onset_harmonics": onset_harmonics,
        "dip_208_35_to_208_90": dip_zoom,
        "dip_min_full": dip_min_full,
        "dip_min_mvox": dip_min_mvox,
        "dip_min_low": dip_min_low,
    }

    # 5. Re-verify Group H 9 fresh-take pairs & statistical tests
    h_json = json.loads((ROOT / "data" / "group_H_vocal_acoustics.json").read_text(encoding="utf-8"))
    lines_by_id = {x["line_id"]: x for x in h_json["lines_31"]}

    # Independent 300-3500Hz Mid waveform normalized cross-correlation for 9 pairs
    pair_specs = [
        ("L10_vs_L24", (65.00, 72.45), (176.00, 183.45)),
        ("L11a_vs_L25a", (73.00, 76.25), (184.00, 187.25)),
        ("L12_vs_L26", (81.00, 84.60), (192.00, 195.60)),
        ("L13_vs_L27", (85.00, 88.95), (196.00, 199.95)),
        ("L14_vs_L28", (89.10, 90.75), (200.10, 201.75)),
        ("L15_vs_L29", (90.95, 92.65), (201.95, 203.65)),
        ("L01a_vs_L22", (0.95, 4.22), (159.98, 163.25)),
        ("L22_vs_L23", (159.98, 163.25), (168.02, 171.30)),
        ("L10a_vs_L24a", (65.00, 68.35), (176.00, 179.35)),
    ]
    fresh_check = []
    max_lag_samples = int(0.15 * sr)
    for label, (a1, b1), (a2, b2) in pair_specs:
        x = M_vox[int(a1 * sr):int(b1 * sr)]
        y = M_vox[int(a2 * sr):int(b2 * sr)]
        n = min(len(x), len(y))
        x = x[:n] - np.mean(x[:n])
        y = y[:n] - np.mean(y[:n])
        corr = signal.correlate(x, y, mode="full", method="fft")
        mid_idx = n - 1
        sub = corr[mid_idx - max_lag_samples:mid_idx + max_lag_samples + 1]
        norm = np.sqrt(np.sum(x ** 2) * np.sum(y ** 2)) + 1e-12
        sub_norm = sub / norm
        k = int(np.argmax(np.abs(sub_norm)))
        r_peak = float(sub_norm[k])
        fresh_check.append({
            "pair": label,
            "indep_max_abs_r": round(abs(r_peak), 4),
            "indep_signed_r": round(r_peak, 4),
            "verdict": "FRESH_TAKE" if abs(r_peak) < 0.35 else "SUSPECT_COPY",
        })
    res["fresh_take_recheck"] = fresh_check

    # Re-verify statistical tests directly on Group H lines_31 metrics
    regimes = {
        "Verse": ["L02", "L03", "L04", "L05", "L06", "L07", "L18", "L19"],
        "Pre-Chorus": ["L08", "L09", "L20", "L21"],
        "Exposed": ["L01", "L22", "L23"],
        "Chorus": ["L10", "L11", "L12", "L13", "L14", "L15", "L16", "L24", "L25", "L26", "L27", "L28", "L29", "L30"],
    }
    stat_recheck = {}
    for metric in ["f0_median_hz", "f0_max_hz", "h1_h2_db", "vocal_rms_rel_db", "mid_side_isolation_db"]:
        groups = [[lines_by_id[lid][metric] for lid in ids] for ids in regimes.values()]
        H_val, p_kw = stats.kruskal(*groups)
        u_val, p_mw = stats.mannwhitneyu(groups[0], groups[3], alternative="two-sided")
        # Also check C1 (L10-L17) vs C2 (L24-L31) paired Wilcoxon
        c1 = [lines_by_id[f"L{i}"][metric] for i in range(10, 18)]
        c2 = [lines_by_id[f"L{i}"][metric] for i in range(24, 32)]
        try:
            w_stat, p_wil = stats.wilcoxon(c1, c2)
        except Exception:
            w_stat, p_wil = None, None
        stat_recheck[metric] = {
            "kruskal_H": round(float(H_val), 3),
            "kruskal_p": round(float(p_kw), 6),
            "verse_vs_chorus_p": round(float(p_mw), 6),
            "c1_vs_c2_mean_diff": round(float(np.mean(np.array(c2) - np.array(c1))), 3),
            "c1_vs_c2_wilcoxon_p": round(float(p_wil), 6) if p_wil is not None else None,
        }
    res["stat_tests_recheck"] = stat_recheck

    # 6. Live performance audio_measured compliance check
    live = h_json.get("live_performances_verified", [])
    neg = h_json.get("live_performances_negative_checks", [])
    res["live_compliance"] = {
        "verified_groups_count": len(live),
        "negative_checks_count": len(neg),
        "all_audio_measured_false": all(item.get("audio_measured") is False for item in live),
        "audio_measured_flags": [(item.get("id"), item.get("audio_measured")) for item in live],
    }

    return res


def decode_snowflake_utc(status_id_str: str) -> datetime:
    sid = int(status_id_str)
    ms = (sid >> 22) + TWITTER_EPOCH_MS
    return datetime.fromtimestamp(ms / 1000.0, tz=timezone.utc)


def parse_dt_utc(s: str) -> datetime | None:
    if not s:
        return None
    s = s.strip()
    # Try ISO formats
    for fmt in (
        "%Y-%m-%dT%H:%M:%SZ",
        "%Y-%m-%dT%H:%M:%S+00:00",
        "%Y-%m-%d %H:%M:%S UTC",
        "%Y-%m-%d %H:%M UTC",
        "%a %b %d %H:%M:%S %z %Y",
    ):
        try:
            dt = datetime.strptime(s, fmt)
            return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
        except ValueError:
            pass
    try:
        dt = datetime.fromisoformat(s.replace("Z", "+00:00"))
        return dt.astimezone(timezone.utc)
    except Exception:
        return None


def parse_dt_jst(s: str) -> datetime | None:
    if not s:
        return None
    s = s.strip()
    for fmt in (
        "%Y-%m-%d %H:%M:%S JST",
        "%Y-%m-%d %H:%M JST",
        "%Y-%m-%dT%H:%M:%S+09:00",
        "%Y-%m-%d %H:%M:%S",
        "%Y-%m-%d %H:%M",
    ):
        try:
            dt = datetime.strptime(s, fmt)
            return dt if dt.tzinfo else dt.replace(tzinfo=JST)
        except ValueError:
            pass
    try:
        dt = datetime.fromisoformat(s)
        return dt.astimezone(JST) if dt.tzinfo else dt.replace(tzinfo=JST)
    except Exception:
        return None


def fetch_fxtwitter(status_id: str) -> dict[str, Any]:
    url = f"https://api.fxtwitter.com/status/{status_id}"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (GroupZ-Round2-Audit)"})
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            code = resp.status
            body = json.loads(resp.read().decode("utf-8"))
            tw = body.get("tweet", {})
            return {
                "http_status": code,
                "returned_id": str(tw.get("id", "")),
                "author_handle": tw.get("author", {}).get("screen_name", ""),
                "created_at": tw.get("created_at", ""),
                "text": tw.get("text", ""),
                "likes": tw.get("likes"),
                "retweets": tw.get("retweets"),
                "replies": tw.get("replies"),
                "views": tw.get("views"),
            }
    except urllib.error.HTTPError as e:
        return {"http_status": e.code, "error": str(e)}
    except Exception as e:
        return {"http_status": -1, "error": str(e)}


def audit_x1_vs_x2() -> dict[str, Any]:
    x1 = json.loads((ROOT / "data" / "group_X_tweets.json").read_text(encoding="utf-8"))
    x2 = json.loads((ROOT / "data" / "group_X2_tweets.json").read_text(encoding="utf-8"))
    t1 = x1["verified_tweets"]
    t2 = x2["verified_tweets"]

    ids1 = [str(x["status_id"]) for x in t1]
    ids2 = [str(x["status_id"]) for x in t2]
    set1, set2 = set(ids1), set(ids2)

    # Also inspect unwrapped/repost relationships in X2
    x2_by_id = {str(x["status_id"]): x for x in t2}
    x1_by_id = {str(x["status_id"]): x for x in t1}

    # Snowflake verification on ALL 72 X2 tweets
    sf_errors_x2 = []
    jst_errors_x2 = []
    sf_max_diff_s = 0.0
    for item in t2:
        sid = str(item["status_id"])
        sf_utc = decode_snowflake_utc(sid)
        sf_jst = sf_utc.astimezone(JST)
        rec_utc = parse_dt_utc(item.get("date_utc", ""))
        rec_jst = parse_dt_jst(item.get("date_jst", ""))
        if rec_utc is not None:
            diff = abs((sf_utc - rec_utc).total_seconds())
            sf_max_diff_s = max(sf_max_diff_s, diff)
            # allow 60s if date_utc is truncated to minute
            if diff > 65.0:
                sf_errors_x2.append({
                    "status_id": sid,
                    "sf_utc": sf_utc.isoformat(),
                    "rec_utc": item.get("date_utc"),
                    "diff_s": round(diff, 1),
                    "discovery": item.get("discovery"),
                })
        else:
            sf_errors_x2.append({"status_id": sid, "error": "unparseable date_utc", "rec_utc": item.get("date_utc")})
        if rec_jst is not None:
            diff_j = abs((sf_jst - rec_jst).total_seconds())
            if diff_j > 65.0:
                jst_errors_x2.append({
                    "status_id": sid,
                    "sf_jst": sf_jst.strftime("%Y-%m-%d %H:%M:%S JST"),
                    "rec_jst": item.get("date_jst"),
                    "diff_s": round(diff_j, 1),
                })
        else:
            jst_errors_x2.append({"status_id": sid, "error": "unparseable date_jst", "rec_jst": item.get("date_jst")})

    # Live stratified HTTP check on 18 key NEW X2 tweets
    key_x2_ids = [
        "1866466390460535140",  # TAKU INOUE 2024-12-10 M11 ガチです
        "1924436301836857662",  # TAKU INOUE 2025-05-19 ワンフレーズからスタートしたデモ
        "1882048049394127211",  # TAKU INOUE 2025-01-22 credits
        "1882037740440891887",  # Nagayama piano
        "1881889829056860443",  # Yoshii Rec.Mix
        "1924441224834101293",  # Goto guitar solo
        "1154380953097129984",  # 2019-07-25 20k sub #1
        "1154380955739541506",  # 2019-07-25 20k sub #2
        "1154380956699992065",  # 2019-07-25 20k sub #3
        "1219958906845196288",  # 2020-01-22 泥棒の話です
        "1358363429317214208",  # 2021-02-07 Mario Kart 努力が実らないことなんかざら
        "1973323056614613030",  # 2025-10-01 綺麗事のライブステージで歌ってみた
        "1993140597264466281",  # 2025-11-25 DAM bronze
        "1924431478621913531",  # 2025-05-19 CloverWorks 寄せ書き
        "1928396140594020814",  # 2025-05-30 Takasemaru costume
        "1924434503046766780",  # 2025-05-19 Fukushima producer
        "1882247810625736915",  # 2025-01-23 KAI-YOU 怒り
        "1924533156444778813",  # 2025-05-20 fan persona analysis
        "2123984223526924467",  # 2026-11-21 Rei Rain だって僕は response
    ]
    live_results = []
    for sid in key_x2_ids:
        rec = x2_by_id.get(sid)
        fx = fetch_fxtwitter(sid)
        time.sleep(0.25)
        handle_match = False
        text_overlap = False
        if rec and fx.get("http_status") == 200:
            rec_h = (rec.get("author_handle") or "").lstrip("@").lower()
            fx_h = (fx.get("author_handle") or "").lstrip("@").lower()
            handle_match = (rec_h == fx_h)
            rec_txt = re.sub(r"\s+", "", html.unescape(rec.get("text_jp", "")))
            fx_txt = re.sub(r"\s+", "", html.unescape(fx.get("text", "")))
            # Check substring match of core 15 chars (excluding URLs)
            core = re.sub(r"https?://\S+", "", rec_txt)[:20]
            text_overlap = (core in fx_txt) if core else False
        live_results.append({
            "status_id": sid,
            "in_x2": rec is not None,
            "in_x1": sid in set1,
            "http_status": fx.get("http_status"),
            "rec_handle": rec.get("author_handle") if rec else None,
            "fx_handle": fx.get("author_handle"),
            "handle_match": handle_match,
            "text_core_match": text_overlap,
            "fx_text_preview": (fx.get("text") or "")[:120],
            "rec_text_preview": (rec.get("text_jp") or "")[:120] if rec else None,
        })

    # Privacy check: list all non-official / non-creator / non-media handles in X2 and X1
    def find_ordinary_users(tweets: list[dict[str, Any]], report_text: str) -> list[dict[str, Any]]:
        out = []
        for item in tweets:
            role = (item.get("author_role") or "").lower()
            cat = (item.get("category") or item.get("theme") or "").lower()
            handle = (item.get("author_handle") or "").lstrip("@")
            if any(k in role for k in ["fan", "listener", "听众", "粉丝", "一般", "audience", "viewer", "user", "commentator", "critic", "writer", "考察"]) or "audience" in cat or "listener" in cat or "听众" in cat or "community" in cat:
                in_report_handle = (handle.lower() in report_text.lower()) if handle else False
                out.append({
                    "status_id": str(item["status_id"]),
                    "author_handle": handle,
                    "author_name": item.get("author_name"),
                    "author_role": item.get("author_role"),
                    "category": item.get("category") or item.get("theme"),
                    "handle_appears_in_md_report": in_report_handle,
                })
        return out

    rep_x1 = (ROOT / "reports" / "group_X_grok_twitter_archaeology.md").read_text(encoding="utf-8")
    rep_x2 = (ROOT / "reports" / "group_X2_native_grok_twitter_archaeology.md").read_text(encoding="utf-8")

    # Also check ALL unique author_roles in X2 so we don't miss any non-public category
    x2_roles = {}
    for item in t2:
        r = item.get("author_role", "UNKNOWN")
        x2_roles.setdefault(r, []).append(item.get("author_handle"))

    return {
        "x1_count": len(t1),
        "x1_unique": len(set1),
        "x2_count": len(t2),
        "x2_unique": len(set2),
        "intersection_count": len(set1 & set2),
        "intersection_ids": sorted(set1 & set2),
        "x1_only_count": len(set1 - set2),
        "x1_only_ids": sorted(set1 - set2),
        "x2_only_count": len(set2 - set1),
        "union_unique_count": len(set1 | set2),
        "x1_only_notable": [
            {
                "status_id": sid,
                "author_handle": x1_by_id[sid].get("author_handle"),
                "date_jst": x1_by_id[sid].get("date_jst"),
                "text_preview": (x1_by_id[sid].get("text_jp") or "")[:90],
            }
            for sid in sorted(set1 - set2)
        ],
        "x2_snowflake_audit": {
            "total_checked": len(t2),
            "utc_mismatch_gt65s_count": len(sf_errors_x2),
            "jst_mismatch_gt65s_count": len(jst_errors_x2),
            "max_utc_diff_s": round(sf_max_diff_s, 2),
            "utc_mismatches": sf_errors_x2,
            "jst_mismatches": jst_errors_x2,
        },
        "x2_live_fxtwitter_check": {
            "total_sampled": len(live_results),
            "http_200_count": sum(1 for r in live_results if r["http_status"] == 200),
            "handle_match_count": sum(1 for r in live_results if r["handle_match"]),
            "text_core_match_count": sum(1 for r in live_results if r["text_core_match"]),
            "details": live_results,
        },
        "x2_author_roles_summary": {k: sorted(set(v)) for k, v in x2_roles.items()},
        "ordinary_users_in_x1": find_ordinary_users(t1, rep_x1),
        "ordinary_users_in_x2": find_ordinary_users(t2, rep_x2),
    }


def audit_round1_regression_and_compliance() -> dict[str, Any]:
    reg: dict[str, Any] = {}

    # 1. All JSON UTF-8 validity in data/
    json_files = sorted((ROOT / "data").glob("*.json"))
    json_status = []
    for jf in json_files:
        try:
            json.loads(jf.read_text(encoding="utf-8"))
            json_status.append({"file": jf.name, "valid": True})
        except Exception as e:
            json_status.append({"file": jf.name, "valid": False, "error": str(e)})
    reg["json_validity"] = {
        "total": len(json_status),
        "all_valid": all(x["valid"] for x in json_status),
        "invalid": [x for x in json_status if not x["valid"]],
    }

    # 2. Absolute /home/<user> path leak scan across reports/, data/, scripts/
    path_pat = re.compile(r"/home/[a-zA-Z0-9_.-]+/")
    path_leaks = {}
    for folder in ["reports", "data", "scripts"]:
        for p in sorted((ROOT / folder).glob("*")):
            if not p.is_file():
                continue
            # Exclude Round 1 audit files which document the path issue? No, scan ALL and report cleanly!
            txt = p.read_text(encoding="utf-8", errors="ignore")
            hits = path_pat.findall(txt)
            if hits:
                path_leaks[f"{folder}/{p.name}"] = len(hits)
    # Also check sources/PRIMARY_SOURCES_INDEX.md just for visibility
    psi = ROOT / "sources" / "PRIMARY_SOURCES_INDEX.md"
    if psi.exists():
        h_psi = path_pat.findall(psi.read_text(encoding="utf-8", errors="ignore"))
        if h_psi:
            path_leaks["sources/PRIMARY_SOURCES_INDEX.md"] = len(h_psi)
    reg["abs_path_leaks"] = path_leaks

    # 3. ERR-01 (Group J 《だって僕は》MV chronology)
    j_md = (ROOT / "reports" / "group_J_intellectual_genealogy.md").read_text(encoding="utf-8")
    j_json = (ROOT / "data" / "group_J_intellectual_genealogy.json").read_text(encoding="utf-8")
    reg["ERR-01_Group_J"] = {
        "old_error_in_md": bool(re.search(r"青空昼景开场|从午后日光启程入夜", j_md)),
        "old_error_in_json": bool(re.search(r"青空昼景开场|从午后日光启程入夜", j_json)),
        "fixed_marker_in_md": ("03:20" in j_md and "声画逆向对位" in j_md),
        "fixed_marker_in_json": ("03:20" in j_json and ("逆向对位" in j_json or "白昼晴空" in j_json)),
    }

    # 4. ERR-02, ERR-03, ERR-04 (Group I 3 P0 visual fixes)
    i_md = (ROOT / "reports" / "group_I_visual_stage.md").read_text(encoding="utf-8")
    i_json = (ROOT / "data" / "group_I_visual_stage.json").read_text(encoding="utf-8")
    reg["ERR-02_Group_I_P3_star_eye"] = {
        "old_p3_no_star_in_md": bool(re.search(r"卫衣星街[^。]{0,40}完全没有[^。]{0,20}星", i_md)),
        "old_p3_no_star_in_json": bool(re.search(r"卫衣星街[^。\"]{0,40}完全没有[^。\"]{0,20}星", i_json)),
        "fixed_01_19_35_in_md": ("01:19.35" in i_md and "03:48.5" in i_md),
        "fixed_01_19_35_in_json": ("01:19.35" in i_json or "金色四角星" in i_json),
    }
    reg["ERR-03_Group_I_sketchbook"] = {
        "old_blank_in_md": ("翻飞皆为空白" in i_md),
        "old_blank_in_json": ("翻飞皆为空白" in i_json or "皆为空白" in i_json),
        "fixed_01_18_80_budokan_in_md": ("01:18.80" in i_md and "武道館!!" in i_md),
        "fixed_01_18_80_budokan_in_json": ("01:18.80" in i_json and "武道館!!" in i_json),
    }
    reg["ERR-04_Group_I_0237_sequence"] = {
        "old_order_in_md": bool(re.search(r"蓑虫茧\s*→\s*[^→\n]{0,12}凤蝶", i_md)),
        "old_order_in_json": bool(re.search(r"蓑虫茧\s*→\s*[^→\"\n]{0,12}凤蝶", i_json)),
        "fixed_order_in_md": bool(re.search(r"蓑虫茧[^→\n]{0,25}→[^→\n]{0,20}蝉蜕[^→\n]{0,25}→[^→\n]{0,20}凤蝶", i_md)),
        "fixed_order_in_json": bool(re.search(r"(蓑虫茧|bagworm cocoon)[^→\-\"\n]{0,45}(→|->)[^→\-\"\n]{0,35}(蝉蜕|cicada shell)[^→\-\"\n]{0,45}(→|->)[^→\-\"\n]{0,35}(凤蝶|butterfly|swallowtail)", i_json, re.I)),
    }

    # 5. ERR-05 (Group C timeline)
    c_md = (ROOT / "reports" / "group_C_pronoun_addressee.md").read_text(encoding="utf-8")
    c_json_txt = (ROOT / "data" / "group_C_pronoun_addressee.json").read_text(encoding="utf-8")
    c_json = json.loads(c_json_txt)
    l_map = {x["line_id"]: x.get("studio_approx_time_sec") for x in c_json.get("line_deixis_map", [])}
    reg["ERR-05_Group_C_timeline"] = {
        "old_172s_blast_in_md": ("推爆172s" in c_md or "172.0–178.0s" in c_md or "61.0–67.5s" in c_md),
        "old_172s_blast_in_json": ("推爆172s" in c_json_txt or "172.0–178.0" in c_json_txt or "61.0–67.5" in c_json_txt),
        "json_L10_time": l_map.get("L10"),
        "json_L17_time": l_map.get("L17"),
        "json_L24_time": l_map.get("L24"),
        "fixed_176s_in_md": ("176.0s" in c_md and "65.0s" in c_md),
    }

    # 6. ERR-06 (Group B 欲張る & script)
    b_py = (ROOT / "scripts" / "group_B_phonetics_stats.py").read_text(encoding="utf-8")
    b_md = (ROOT / "reports" / "group_B_japanese_linguistics.md").read_text(encoding="utf-8")
    b_json_txt = (ROOT / "data" / "group_B_japanese_linguistics.json").read_text(encoding="utf-8")
    reg["ERR-06_Group_B_yokubaru"] = {
        "old_wago_in_py": ('("欲張る", "wago"' in b_py),
        "fixed_konshugo_in_py": ('("欲張る", "konshugo"' in b_py),
        "converged_noun_claim_in_md": ("唯二跨层重箱读混种名词" in b_md and "4.62%" in b_md),
        "converged_in_json": ("4.62" in b_json_txt and "混种名词" in b_json_txt),
    }

    # 7. ERR-07 & ERR-09 (Group G 27 morae, 4-decimal false precision, 620/500/850ms note)
    g_md = (ROOT / "reports" / "group_G_music_composition.md").read_text(encoding="utf-8")
    # Count 4-decimal numbers in Group G MD (excluding URLs/DOIs)
    g_no_urls = re.sub(r"https?://\S+", "", g_md)
    four_dec_hits = re.findall(r"(?<![\d.])\d+\.\d{4,}(?!\d)", g_no_urls)
    reg["ERR-07_09_Group_G"] = {
        "old_25_mora_in_md": ("25 摩拉" in g_md or "25摩拉" in g_md),
        "fixed_27_mora_in_md": ("27 摩拉" in g_md),
        "four_decimal_hits_remaining": len(four_dec_hits),
        "four_decimal_samples": four_dec_hits[:10],
        "silence_3way_reconcile_note": ("620 ms" in g_md and "500 ms" in g_md and "850 ms" in g_md),
    }

    # 8. ERR-11 (Group D quotes)
    d_md = (ROOT / "reports" / "group_D_childhood_internet_time.md").read_text(encoding="utf-8")
    reg["ERR-11_Group_D_quotes"] = {
        "old_unmarked_billboard_elision": ("「私自身の綺麗事も嫌い、だから私、とりあえず歌います」" in d_md),
        "old_prtimes_direct_quote": ("「音楽が楽しめなくなり、やめようと思った」" in d_md),
        "full_billboard_quote_present": ("私自身の綺麗事も嫌いだし、相手が言ってくる綺麗事も嫌いだし" in d_md),
    }

    # 9. ERR-10: Lyric snippet coverage across ALL 16 reports & all group JSONs
    raw_lines = [ln.strip() for ln in LYRICS_TXT.read_text(encoding="utf-8").splitlines() if ln.strip()]
    uniq_lines = list(dict.fromkeys(raw_lines))
    lyric_scan = {}
    for p in sorted(list((ROOT / "reports").glob("group_*.md")) + list((ROOT / "data").glob("group_*.json"))):
        if "round1" in p.name or "round2" in p.name or "final_verdicts" in p.name or "phonetics_raw" in p.name:
            continue
        txt = p.read_text(encoding="utf-8")
        matched = [ln for ln in uniq_lines if ln in txt]
        if len(matched) >= 10:
            lyric_scan[f"{p.parent.name}/{p.name}"] = {
                "unique_full_lines_matched": len(matched),
                "pct_of_25": round(100.0 * len(matched) / len(uniq_lines), 1),
            }
    reg["ERR-10_lyric_coverage_ge10"] = lyric_scan

    # 10. Validate Round 2 final verdicts JSON schema & self-hygiene
    fv_path = ROOT / "data" / "group_Z_final_verdicts.json"
    r2_md_path = ROOT / "reports" / "group_Z_round2_final_adversarial_review.md"
    if fv_path.exists():
        fv = json.loads(fv_path.read_text(encoding="utf-8"))
        req_keys = [
            "audit_meta", "group_final_scores", "round1_remediation_regression",
            "bedrock_facts", "errata_and_corrections", "cross_group_resolutions",
            "downgraded_or_contested_claims", "authorship_attribution_matrix",
            "prompt_assumptions_audit", "x1_x2_reconciliation", "independence_honesty_statement",
        ]
        missing = [k for k in req_keys if k not in fv]
        bf_ok = all(
            all(fk in bf for fk in ("fact_grade", "intent_grade", "competing_explanations", "falsifiers"))
            for bf in fv.get("bedrock_facts", [])
        )
        reg["final_verdicts_self_check"] = {
            "missing_top_keys": missing,
            "groups_scored": len(fv.get("group_final_scores", [])),
            "bedrock_facts_count": len(fv.get("bedrock_facts", [])),
            "all_bedrock_facts_complete": bf_ok,
            "errata_count": len(fv.get("errata_and_corrections", [])),
            "cross_group_resolutions_count": len(fv.get("cross_group_resolutions", [])),
            "prompt_assumptions_count": len(fv.get("prompt_assumptions_audit", [])),
            "r2_md_exists": r2_md_path.exists(),
            "r2_md_abs_path_leaks": len(path_pat.findall(r2_md_path.read_text(encoding="utf-8"))) if r2_md_path.exists() else -1,
            "fv_json_abs_path_leaks": len(path_pat.findall(fv_path.read_text(encoding="utf-8"))),
        }

    return reg


def main() -> None:
    print("[1/3] Running independent 48kHz DSP audit of Group H + Showdowns 1 & 2...")
    h_audit = audit_group_h_dsp()
    print("[2/3] Running Group X1 vs X2 reconciliation, Snowflake check, live fxtwitter & privacy audit...")
    x_audit = audit_x1_vs_x2()
    print("[3/3] Running Round 1 ERR-01..11 regression & all-repo compliance scan...")
    reg_audit = audit_round1_regression_and_compliance()

    out = {
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
        "module1_group_H_dsp": h_audit,
        "module1_group_X1_X2": x_audit,
        "module2_round1_regression": reg_audit,
    }
    OUT_JSON.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nSaved raw verification results to {OUT_JSON.relative_to(ROOT)}")

    # Print executive console digest
    print("\n=== GROUP H RANGE PROBES ===")
    for k, v in h_audit["range_probes"].items():
        print(f"  {k:28s}: f0={v['f0_hz']:6.1f}Hz {v['note']:12s} | h1_ms={v['h1']['ms_db']:+5.1f}dB | 0.5f={v['h05_sub']['rel_h1_db']:+5.1f}dB | h1-h2={v['h1_minus_h2_db']:+5.2f}dB")

    print("\n=== L15 & L29 80ms FLICK TRACE ===")
    for lbl, tr in [("L15", h_audit["l15_flick_trace"]), ("L29", h_audit["l29_flick_trace"])]:
        print(f"  -- {lbl} --")
        for r in tr:
            if 91.16 <= r["t_s"] <= 91.42 or 202.16 <= r["t_s"] <= 202.42:
                print(f"    t={r['t_s']:7.3f}s f1={r['f1_hz']:5.1f}Hz {r['note']:11s} amp={r['h1_amp']:6.1f} M-S={r['h1_ms_db']:+5.1f} | 0.5f={r['h05_rel_db']:+5.1f} 1.5f={r['h15_rel_db']:+5.1f} | h2={r['h2_rel_db']:+5.1f}(M-S {r['h2_ms_db']:+5.1f}) h3={r['h3_rel_db']:+5.1f} | H1-H2={r['h1_minus_h2_db']:+5.2f}")

    print("\n=== SHOWDOWN 1: L30 206-207s 837Hz G#5 FORENSICS ===")
    s1 = h_audit["showdown1_L30_837Hz"]
    print(f"  H2-H1 median={s1['median_h2_minus_h1_db']:+.2f} dB (max {s1['max_h2_minus_h1_db']:+.2f} dB)")
    print(f"  H3-H1 median={s1['median_h3_minus_h1_db']:+.2f} dB | H4-H2 median={s1['median_h4_minus_h2_db']:+.2f} dB")
    print(f"  M-S isolation: h1={s1['median_h1_ms_db']:+.2f} dB, h2={s1['median_h2_ms_db']:+.2f} dB, h3={s1['median_h3_ms_db']:+.2f} dB, h4={s1['median_h4_ms_db']:+.2f} dB")
    print(f"  Vibrato lock f1 vs f2/2: r={s1['vibrato_corr_f1_vs_f2div2']['r']} (p={s1['vibrato_corr_f1_vs_f2div2']['p']}), med|cents|={s1['vibrato_corr_f1_vs_f2div2']['median_abs_cents_diff']}c, mean_signed={s1['vibrato_corr_f1_vs_f2div2']['mean_signed_cents_diff']:+.2f}c")
    print(f"  Vibrato lock f1 vs f3/3: r={s1['vibrato_corr_f1_vs_f3div3']['r']}, med|cents|={s1['vibrato_corr_f1_vs_f3div3']['median_abs_cents_diff']}c")
    print(f"  Vibrato lock f2/2 vs f4/4: r={s1['vibrato_corr_f2div2_vs_f4div4']['r']}, med|cents|={s1['vibrato_corr_f2div2_vs_f4div4']['median_abs_cents_diff']}c")
    print(f"  Controls: {json.dumps(s1['controls'], ensure_ascii=False)}")

    print("\n=== SHOWDOWN 2: L31 ONSET (207.65-208.10s) & DIP (208.40-208.85s) ===")
    s2 = h_audit["showdown2_L31_onset_and_dip"]
    print("  Silence floor 207.15-207.65s:", s2["silence_floor_207_15_to_207_65"])
    print("  -- Onset 207.70-208.06s (20ms step display) --")
    for r in s2["onset_207_65_to_208_15"]:
        if 207.70 <= r["t_s"] <= 208.06 and int(round(r["t_s"] * 100)) % 2 == 0:
            print(f"    t={r['t_s']:7.3f}s full={r['full_db']:6.2f} mvox={r['mvox_db']:6.2f}(M-S {r['vox_ms_db']:+4.1f}) low={r['low100_350_db']:6.2f} mid={r['mid350_1500_db']:6.2f} hi={r['hi1500_4000_db']:6.2f} fric={r['fric4k_10k_db']:6.2f} pk={r['peak_120_900_hz']:5.1f}Hz(M-S {r['peak_ms_db']:+4.1f})")
    print("  -- Dip 208.42-208.82s (10ms step display) --")
    for r in s2["dip_208_35_to_208_90"]:
        if 208.42 <= r["t_s"] <= 208.82:
            print(f"    t={r['t_s']:7.3f}s full={r['full_db']:6.2f} mvox={r['mvox_db']:6.2f}(M-S {r['vox_ms_db']:+4.1f}) low={r['low100_350_db']:6.2f} mid={r['mid350_1500_db']:6.2f} hi={r['hi1500_4000_db']:6.2f} fric={r['fric4k_10k_db']:6.2f} pk={r['peak_120_900_hz']:5.1f}Hz")

    print("\n=== GROUP H FRESH-TAKE & STATS RECHECK ===")
    for fc in h_audit["fresh_take_recheck"]:
        print(f"  {fc['pair']:14s}: r={fc['indep_signed_r']:+.4f} -> {fc['verdict']}")
    print("  Stats:", json.dumps(h_audit["stat_tests_recheck"], ensure_ascii=False))
    print("  Live compliance:", h_audit["live_compliance"])

    print("\n=== X1 vs X2 RECONCILIATION & LIVE FXTWITTER ===")
    print(f"  X1={x_audit['x1_unique']}, X2={x_audit['x2_unique']}, Inter={x_audit['intersection_count']}, X1-only={x_audit['x1_only_count']}, X2-only={x_audit['x2_only_count']}, Union={x_audit['union_unique_count']}")
    print(f"  X2 Snowflake: {x_audit['x2_snowflake_audit']}")
    fx_sum = x_audit["x2_live_fxtwitter_check"]
    print(f"  X2 Live fxtwitter: {fx_sum['http_200_count']}/{fx_sum['total_sampled']} HTTP 200 | handle_match={fx_sum['handle_match_count']} | text_match={fx_sum['text_core_match_count']}")
    for d in fx_sum["details"]:
        if not (d["http_status"] == 200 and d["handle_match"] and d["text_core_match"]):
            print("    ALERT:", d)
    print(f"  Ordinary users in X1: {len(x_audit['ordinary_users_in_x1'])}, in X2: {len(x_audit['ordinary_users_in_x2'])}")
    print("  X2 roles summary:", json.dumps(x_audit["x2_author_roles_summary"], ensure_ascii=False))

    print("\n=== ROUND 1 REGRESSION ===")
    print(json.dumps(reg_audit, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
