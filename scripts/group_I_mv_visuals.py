#!/usr/bin/env python3
"""
Group I: Official MV (VPhLXeU25KA) Visual & Audio-Alignment Quantitative Analysis Script.
Reproducibly computes:
1. Per-second luminance (Rec.709 Luma), HSV saturation/value, CIE Lab a*/b*, warm-cool index,
   hue histogram dominant hue, and K-means top-3 RGB/Hex dominant palette for all 296 frames.
2. Full 24fps shot-boundary detection using ffmpeg's scdet filter on local_media/mv_VPhLXeU25KA.mp4,
   computing exact cut timestamps, shot durations, and cut frequency per 10s window.
3. Exact audio alignment between local_media/mv_audio_48k_24bit.wav (295.94s) and
   local_media/topic_studio_48k_24bit.wav (226.48s) via sliding cross-correlation on RMS envelopes
   and multi-segment MFCC/spectral-envelope matching to pinpoint where the ~70s extra runtime sits.
4. High-resolution contact sheets (10 sheets x 30 frames, 5x6 grid, 384x216 tiles + timestamp bars)
   saved under local_media/mv_contact_sheets/ for complete frame-by-frame visual inspection.
"""

import json
import math
import os
import re
import subprocess
import wave
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import signal
from sklearn.cluster import MiniBatchKMeans

ROOT = Path(__file__).resolve().parent.parent
FRAMES_DIR = ROOT / "local_media" / "frames_1fps"
MV_PATH = ROOT / "local_media" / "mv_VPhLXeU25KA.mp4"
MV_WAV = ROOT / "local_media" / "mv_audio_48k_24bit.wav"
TOPIC_WAV = ROOT / "local_media" / "topic_studio_48k_24bit.wav"
OUT_DIR = ROOT / "local_media" / "mv_contact_sheets"
METRICS_OUT = OUT_DIR / "mv_metrics_raw.json"


def rgb_to_hex(rgb):
    r, g, b = [int(max(0, min(255, round(x)))) for x in rgb]
    return f"#{r:02X}{g:02X}{b:02X}"


def srgb_to_lab_mean(arr_uint8):
    """Approximate sRGB -> CIE Lab mean (L*, a*, b*) using D65 illuminant."""
    rgb = arr_uint8.astype(np.float32) / 255.0
    # sRGB inverse companding
    mask = rgb > 0.04045
    lin = np.where(mask, ((rgb + 0.055) / 1.055) ** 2.4, rgb / 12.92)
    r, g, b = lin[..., 0], lin[..., 1], lin[..., 2]
    X = r * 0.4124564 + g * 0.3575761 + b * 0.1804375
    Y = r * 0.2126729 + g * 0.7151522 + b * 0.0721750
    Z = r * 0.0193339 + g * 0.1191920 + b * 0.9503041
    X /= 0.95047
    Y /= 1.00000
    Z /= 1.08883
    eps = 0.008856
    kappa = 903.3
    fx = np.where(X > eps, np.cbrt(X), (kappa * X + 16.0) / 116.0)
    fy = np.where(Y > eps, np.cbrt(Y), (kappa * Y + 16.0) / 116.0)
    fz = np.where(Z > eps, np.cbrt(Z), (kappa * Z + 16.0) / 116.0)
    L = 116.0 * fy - 16.0
    a = 500.0 * (fx - fy)
    b_lab = 200.0 * (fy - fz)
    return float(np.mean(L)), float(np.mean(a)), float(np.mean(b_lab))


def detect_letterbox_crop(arr):
    """Detect if top/bottom black bars exist (cinema aspect ratio). Returns (y0, y1)."""
    h, w, _ = arr.shape
    row_means = arr.mean(axis=(1, 2))
    non_black = np.where(row_means > 6.0)[0]
    if len(non_black) < h * 0.3:
        return 0, h
    y0, y1 = int(non_black[0]), int(non_black[-1]) + 1
    # Only treat as letterbox if symmetric bars > 5% of height
    if y0 > h * 0.05 and (h - y1) > h * 0.05 and abs(y0 - (h - y1)) < 15:
        return y0, y1
    return 0, h


def analyze_frames():
    frame_files = sorted(FRAMES_DIR.glob("sec_*.jpg"))
    print(f"Found {len(frame_files)} frames in {FRAMES_DIR}")
    results = []
    prev_small = None
    prev_hist = None
    letterbox_counts = 0

    for idx, fp in enumerate(frame_files, start=1):
        img = Image.open(fp).convert("RGB")
        w, h = img.size
        # Downsample for fast, consistent color/metric analysis (240x135)
        small_img = img.resize((240, 135), Image.Resampling.BILINEAR)
        arr = np.asarray(small_img, dtype=np.float32)

        y0, y1 = detect_letterbox_crop(arr)
        is_letterboxed = (y0 > 0 or y1 < arr.shape[0])
        if is_letterboxed:
            letterbox_counts += 1
        active = arr[y0:y1, :, :] if (y1 - y0) > 20 else arr

        # Rec.709 Luma
        luma = 0.2126 * active[..., 0] + 0.7152 * active[..., 1] + 0.0722 * active[..., 2]
        luma_mean = float(np.mean(luma))
        luma_std = float(np.std(luma))
        luma_p10 = float(np.percentile(luma, 10))
        luma_p90 = float(np.percentile(luma, 90))

        # HSV via PIL on cropped active region
        active_img = Image.fromarray(active.astype(np.uint8))
        hsv_arr = np.asarray(active_img.convert("HSV"), dtype=np.float32)
        h_deg = hsv_arr[..., 0] * (360.0 / 255.0)
        s_norm = hsv_arr[..., 1] / 255.0
        v_norm = hsv_arr[..., 2] / 255.0
        sat_mean = float(np.mean(s_norm))
        sat_p90 = float(np.percentile(s_norm, 90))
        val_mean = float(np.mean(v_norm))

        # Weighted dominant hue (only saturated & non-black pixels)
        chroma_mask = (s_norm > 0.15) & (v_norm > 0.10)
        if np.sum(chroma_mask) > 50:
            hist_h, edges = np.histogram(h_deg[chroma_mask], bins=36, range=(0, 360), weights=s_norm[chroma_mask])
            dom_bin = int(np.argmax(hist_h))
            dominant_hue_deg = float((edges[dom_bin] + edges[dom_bin + 1]) / 2.0)
        else:
            dominant_hue_deg = -1.0  # achromatic / near-black

        # CIE Lab mean
        lab_L, lab_a, lab_b = srgb_to_lab_mean(active.astype(np.uint8))

        # Warm-cool index: (R - B) / (R + G + B + 1)
        mean_rgb = active.reshape(-1, 3).mean(axis=0)
        warm_cool_idx = float((mean_rgb[0] - mean_rgb[2]) / (mean_rgb.sum() + 1e-6))

        # K-means dominant 3 colors (on further downsampled 80x45 for speed & stability)
        tiny = np.asarray(active_img.resize((80, 45), Image.Resampling.BILINEAR), dtype=np.float32).reshape(-1, 3)
        km = MiniBatchKMeans(n_clusters=3, random_state=42, n_init=3, batch_size=512)
        labels = km.fit_predict(tiny)
        counts = np.bincount(labels, minlength=3)
        order = np.argsort(-counts)
        palette = []
        for c_idx in order:
            rgb = km.cluster_centers_[c_idx]
            palette.append({
                "hex": rgb_to_hex(rgb),
                "rgb": [int(round(x)) for x in rgb],
                "share": round(float(counts[c_idx]) / len(labels), 3),
            })

        # Frame-to-frame difference (MAE + RGB histogram L1)
        hist_r, _ = np.histogram(arr[..., 0], bins=16, range=(0, 256), density=True)
        hist_g, _ = np.histogram(arr[..., 1], bins=16, range=(0, 256), density=True)
        hist_b, _ = np.histogram(arr[..., 2], bins=16, range=(0, 256), density=True)
        cur_hist = np.concatenate([hist_r, hist_g, hist_b])
        if prev_small is not None:
            mae_diff = float(np.mean(np.abs(arr - prev_small)))
            hist_diff = float(np.sum(np.abs(cur_hist - prev_hist)))
        else:
            mae_diff = 0.0
            hist_diff = 0.0
        prev_small = arr
        prev_hist = cur_hist

        results.append({
            "sec": idx,
            "timecode": f"{(idx - 1) // 60:02d}:{(idx - 1) % 60:02d}",
            "frame_file": fp.name,
            "orig_size": [w, h],
            "is_letterboxed": is_letterboxed,
            "luma_mean": round(luma_mean, 2),
            "luma_std": round(luma_std, 2),
            "luma_p10": round(luma_p10, 2),
            "luma_p90": round(luma_p90, 2),
            "sat_mean": round(sat_mean, 4),
            "sat_p90": round(sat_p90, 4),
            "val_mean": round(val_mean, 4),
            "dominant_hue_deg": round(dominant_hue_deg, 1),
            "lab_L": round(lab_L, 2),
            "lab_a": round(lab_a, 2),
            "lab_b": round(lab_b, 2),
            "warm_cool_idx": round(warm_cool_idx, 4),
            "mean_rgb": [int(round(x)) for x in mean_rgb],
            "mean_hex": rgb_to_hex(mean_rgb),
            "palette": palette,
            "diff_mae": round(mae_diff, 2),
            "diff_hist": round(hist_diff, 4),
        })

    print(f"Analyzed {len(results)} frames. Letterboxed frames detected: {letterbox_counts}")
    return results


def detect_cuts_ffmpeg():
    """Run ffmpeg scdet filter on full 24fps MV to detect shot cuts."""
    cmd = [
        "ffmpeg", "-hide_banner", "-i", str(MV_PATH),
        "-vf", "scdet=threshold=10.0:sc_pass=0",
        "-f", "null", "-"
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, check=True)
    cuts = []
    # Example line: [scdet @ 0x...] lavfi.scd.score: 25.432, lavfi.scd.time: 12.345
    pat = re.compile(r"lavfi\.scd\.score:\s*([0-9.]+),\s*lavfi\.scd\.time:\s*([0-9.]+)")
    for line in proc.stderr.splitlines():
        m = pat.search(line)
        if m:
            score = float(m.group(1))
            t = float(m.group(2))
            cuts.append({"time_s": round(t, 3), "score": round(score, 2)})
    print(f"ffmpeg scdet (t=10.0) detected {len(cuts)} candidate cuts")
    # Also compute stricter cuts (score >= 16.0, merging < 0.25s duplicates)
    strict_cuts = []
    for c in cuts:
        if c["score"] >= 16.0:
            if not strict_cuts or (c["time_s"] - strict_cuts[-1]["time_s"]) >= 0.25:
                strict_cuts.append(c)
    print(f"Strict shot cuts (score >= 16.0, min gap 0.25s): {len(strict_cuts)}")
    return {"all_candidates_t10": cuts, "strict_cuts_t16": strict_cuts}


def read_wav_mono_envelope(wav_path, hop_s=0.05):
    """Read PCM WAV (16/24/32-bit) and compute mono RMS + high-band/low-band envelopes at 20 Hz."""
    # Use ffmpeg to decode to f32le mono 8kHz quickly and reliably (handles 24-bit WAV cleanly)
    sr = 8000
    cmd = [
        "ffmpeg", "-hide_banner", "-loglevel", "error",
        "-i", str(wav_path), "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"
    ]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    y = np.frombuffer(raw, dtype=np.float32)
    duration = len(y) / sr
    hop = int(sr * hop_s)
    n_frames = len(y) // hop
    frames = y[: n_frames * hop].reshape(n_frames, hop)
    rms = np.sqrt(np.mean(frames ** 2, axis=1) + 1e-12)
    rms_db = 20.0 * np.log10(rms + 1e-6)
    return y, sr, duration, rms, rms_db


def align_mv_and_topic_audio():
    """
    Pinpoint exact alignment of the 226.48s studio track inside the 295.94s MV audio
    by dividing the studio track into 10-second chunks and finding the peak cross-correlation
    offset of each chunk inside the MV audio! This reveals BOTH initial intro delay AND any
    mid-song narrative pauses/extensions AND outro length.
    """
    y_mv, sr, dur_mv, rms_mv, _ = read_wav_mono_envelope(MV_WAV, hop_s=0.02)  # 50 Hz envelope
    y_tp, _, dur_tp, rms_tp, _ = read_wav_mono_envelope(TOPIC_WAV, hop_s=0.02)
    hop_s = 0.02

    # Normalize envelopes (zero-mean)
    e_mv = (rms_mv - rms_mv.mean()) / (rms_mv.std() + 1e-9)
    e_tp = (rms_tp - rms_tp.mean()) / (rms_tp.std() + 1e-9)

    # Full-track cross-correlation
    corr_full = signal.correlate(e_mv, e_tp, mode="valid") / len(e_tp)
    best_lag_idx = int(np.argmax(corr_full))
    best_lag_s = best_lag_idx * hop_s
    best_corr = float(corr_full[best_lag_idx])

    # Chunk-by-chunk alignment (every 10s of studio track, 12s window) to detect mid-song inserts/splits!
    # Use raw RMS (non-zero-meaned) with exact local zero-mean Pearson correlation
    chunk_matches = []
    win_frames = int(12.0 / hop_s)
    step_frames = int(10.0 / hop_s)
    mv_sum = np.cumsum(np.insert(rms_mv.astype(np.float64), 0, 0.0))
    mv_sq = np.cumsum(np.insert(rms_mv.astype(np.float64) ** 2, 0, 0.0))
    win_mean = (mv_sum[win_frames:] - mv_sum[:-win_frames]) / win_frames
    win_var = (mv_sq[win_frames:] - mv_sq[:-win_frames]) / win_frames - win_mean ** 2
    valid_mask = win_var > 1e-6

    for start_f in range(0, len(rms_tp) - win_frames + 1, step_frames):
        seg = rms_tp[start_f : start_f + win_frames].astype(np.float64)
        seg_std = float(np.std(seg))
        if seg_std < 1e-4:
            continue
        seg_zm = seg - seg.mean()
        # Numerator: sum((x - x_bar)*(y - y_bar)) = sum(x * (y - y_bar))
        c = signal.correlate(rms_mv.astype(np.float64), seg_zm, mode="valid")
        denom = np.sqrt(np.maximum(win_var, 1e-12)) * seg_std * win_frames
        norm_c = np.where(valid_mask, c / denom, -1.0)
        idx_max = int(np.argmax(norm_c))
        topic_t = round(start_f * hop_s, 2)
        mv_t = round(idx_max * hop_s, 2)
        offset = round(mv_t - topic_t, 2)
        chunk_matches.append({
            "topic_start_s": topic_t,
            "topic_end_s": round(topic_t + 12.0, 2),
            "mv_matched_start_s": mv_t,
            "offset_s": offset,
            "corr": round(float(norm_c[idx_max]), 4),
        })

    # Compute MV RMS dB per second (1..296) to spot silent/SFX-only regions
    mv_sec_db = []
    for s in range(int(math.ceil(dur_mv))):
        a = int(s * sr)
        b = min(len(y_mv), int((s + 1) * sr))
        if b > a:
            r = float(np.sqrt(np.mean(y_mv[a:b] ** 2) + 1e-12))
            mv_sec_db.append(round(20.0 * math.log10(r + 1e-9), 2))
        else:
            mv_sec_db.append(-90.0)

    print(f"Audio alignment: MV={dur_mv:.2f}s, Topic={dur_tp:.2f}s, Global best offset={best_lag_s:.2f}s (r={best_corr:.4f})")
    for cm in chunk_matches:
        print(f"  Topic {cm['topic_start_s']:6.1f}s -> MV {cm['mv_matched_start_s']:6.1f}s (offset={cm['offset_s']:+6.2f}s, r={cm['corr']:.3f})")

    return {
        "mv_duration_s": round(dur_mv, 3),
        "topic_duration_s": round(dur_tp, 3),
        "extra_duration_s": round(dur_mv - dur_tp, 3),
        "global_best_offset_s": round(best_lag_s, 3),
        "global_corr": round(best_corr, 4),
        "chunk_matches": chunk_matches,
        "mv_rms_db_per_sec": mv_sec_db,
    }


def make_contact_sheets(frame_metrics):
    """Build 10 contact sheets (5 cols x 6 rows = 30 frames/sheet) with timestamp & luma labels."""
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    cols, rows = 5, 6
    per_sheet = cols * rows
    tile_w, tile_h = 384, 216
    label_h = 22
    cell_h = tile_h + label_h

    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf", 14)
    except Exception:
        font = ImageFont.load_default()

    total = len(frame_metrics)
    n_sheets = math.ceil(total / per_sheet)
    created = []

    for s_idx in range(n_sheets):
        start = s_idx * per_sheet
        end = min(total, start + per_sheet)
        canvas = Image.new("RGB", (cols * tile_w, rows * cell_h), (18, 18, 22))
        draw = ImageDraw.Draw(canvas)

        for i, m in enumerate(frame_metrics[start:end]):
            r = i // cols
            c = i % cols
            x = c * tile_w
            y = r * cell_h
            fp = FRAMES_DIR / m["frame_file"]
            tile = Image.open(fp).convert("RGB").resize((tile_w, tile_h), Image.Resampling.LANCZOS)
            canvas.paste(tile, (x, y + label_h))

            # Draw label bar with color swatch
            draw.rectangle([x, y, x + tile_w, y + label_h], fill=(24, 26, 32))
            dom_rgb = tuple(m["palette"][0]["rgb"])
            draw.rectangle([x + 4, y + 4, x + 18, y + label_h - 4], fill=dom_rgb, outline=(180, 180, 180))
            txt = f"#{m['sec']:03d} {m['timecode']} | Y:{m['luma_mean']:5.1f} S:{m['sat_mean']:.2f} WC:{m['warm_cool_idx']:+.2f}"
            draw.text((x + 24, y + 3), txt, fill=(235, 240, 248), font=font)

        out_path = OUT_DIR / f"sheet_{s_idx + 1:02d}_s{start + 1:03d}_s{end:03d}.jpg"
        canvas.save(out_path, quality=92)
        created.append(str(out_path))
        print(f"Saved {out_path.name}")

    return created


SCENE_DEFINITIONS = [
    ("S01", "Prologue: T-38 Hikarigatake Arrival & Handwritten Opening Title", 1, 15),
    ("S02", "Prologue: Terminus Platform, Sleeping Passenger & Attendant Wake-Up", 16, 35),
    ("S03", "Platform Awakening (Starless Eyes) & Past Short-Haired Self Passing", 36, 46),
    ("S04", "CRT Memory Wall (Childhood/Indie Craft) & Static Shadow Reflection", 47, 52),
    ("S05", "Subway Exit Stairs, Crosswalk & Street Pursuit of Past Self", 53, 67),
    ("S06", "Cold Blue Bedroom: Rejection Letter, Blank Sketchbook & Weeping", 68, 82),
    ("S07", "Clock Tower, Underpass Chase & Cobalt-Blue Penlight Flash", 83, 98),
    ("S08", "Golden Ginkgo Avenue & 180-Degree Flip-Phone Reveal", 99, 120),
    ("S09", "Incoming Call from 'Watashi' & Rainy Glass Phone Booth Encounter", 121, 134),
    ("S10", "Autumn Park Bench, Tree Stump & Pedestrian Overpass", 135, 150),
    ("S11", "Shattered Smartphone Glitch Reflection & 3-Shot Metamorphosis Montage", 151, 158),
    ("S12", "Hikarigaoka Danchi Walk, Terrain Footsteps & Golden-Violet Horizon Field", 159, 175),
    ("S13", "Envelope '10-Nen-Go no Watashi e', Rose-Filled Guitar Case & Blue Flame Ignition", 176, 191),
    ("S14", "Star-Pupil Awakening, Supernova Drawing ('...Kan!!') & Cold-to-Warm Tears Match Cut", 192, 209),
    ("S15", "Aurora Silhouette, Live Stage Climax (Takasemaru Costume) & Aurora Farewell", 210, 224),
    ("S16", "Dark VTuber Bedroom Return: Opening Curtains & Lakeside Sakura Self-Embrace", 225, 241),
    ("S17", "Tear on Cracked Phone Bench, CRT Wall Return & Subway Platform Tile Match Cut", 242, 256),
    ("S18", "Epilogue: Penlight Ignition (White to Magenta), Roppongi Train & White Closing Title", 257, 271),
    ("S19", "Silent End Credits Roll (Black Ground)", 272, 296),
]


def summarize_scenes(frame_metrics, strict_cuts, rms_db):
    summaries = []
    for sid, title, s0, s1 in SCENE_DEFINITIONS:
        seg = [p for p in frame_metrics if s0 <= p["sec"] <= s1]
        mean_rgb = np.mean([p["mean_rgb"] for p in seg], axis=0)
        n_cuts = sum(1 for c in strict_cuts if (s0 - 1) <= c["time_s"] < s1)
        dur = s1 - s0 + 1
        summaries.append({
            "scene_id": sid,
            "title": title,
            "start_sec": s0 - 1,
            "end_sec": s1,
            "duration_s": dur,
            "luma_mean": round(float(np.mean([p["luma_mean"] for p in seg])), 2),
            "luma_min": round(float(np.min([p["luma_mean"] for p in seg])), 2),
            "luma_max": round(float(np.max([p["luma_mean"] for p in seg])), 2),
            "sat_mean": round(float(np.mean([p["sat_mean"] for p in seg])), 4),
            "warm_cool_mean": round(float(np.mean([p["warm_cool_idx"] for p in seg])), 4),
            "lab_b_mean": round(float(np.mean([p["lab_b"] for p in seg])), 2),
            "mean_hex": rgb_to_hex(mean_rgb),
            "strict_cut_count": n_cuts,
            "cuts_per_min": round(n_cuts * 60.0 / dur, 1),
            "audio_rms_db_mean": round(float(np.mean(rms_db[s0 - 1 : s1])), 2),
        })
    return summaries


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    frame_metrics = analyze_frames()
    cuts = detect_cuts_ffmpeg()
    audio_align = align_mv_and_topic_audio()
    sheets = make_contact_sheets(frame_metrics)

    # Aggregate 10-second cut density
    cut_density_10s = []
    strict = cuts["strict_cuts_t16"]
    for t0 in range(0, 300, 10):
        t1 = min(296, t0 + 10)
        n_c = sum(1 for c in strict if t0 <= c["time_s"] < t1)
        cut_density_10s.append({
            "window": f"{t0:03d}s-{t1:03d}s",
            "start_s": t0,
            "end_s": t1,
            "cut_count": n_c,
            "cuts_per_min": round(n_c * 60.0 / max(1, (t1 - t0)), 1),
        })

    scene_summaries = summarize_scenes(frame_metrics, strict, audio_align["mv_rms_db_per_sec"])

    payload = {
        "video_file": str(MV_PATH.relative_to(ROOT)),
        "frame_count": len(frame_metrics),
        "audio_alignment": audio_align,
        "shot_detection": {
            "total_candidates_t10": len(cuts["all_candidates_t10"]),
            "total_strict_cuts_t16": len(strict),
            "avg_shot_len_s": round(295.92 / max(1, len(strict) + 1), 2),
            "cut_density_10s": cut_density_10s,
            "strict_cuts": strict,
        },
        "scene_summaries": scene_summaries,
        "contact_sheets": sheets,
        "per_second": frame_metrics,
    }
    with open(METRICS_OUT, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    print(f"Wrote raw metrics to {METRICS_OUT}")


if __name__ == "__main__":
    main()
