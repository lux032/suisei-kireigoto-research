#!/usr/bin/env python3
"""
Build scholarly fair-use 1080p WebP visual specimens & lossless pixel crops
for the dedicated CloverWorks MV Archaeology Gallery (web/assets/mv/).
Reads exact verified crop_box coordinates from data/group_I3_staff_geo_microscope.json
and (when present) data/group_I2_crt_wall_and_shots.json.
"""
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "web" / "assets" / "mv"
OUT.mkdir(parents=True, exist_ok=True)


def save_webp(img: Image.Image, dest: Path, max_w: int = None, quality: int = 86, lossless: bool = False):
    dest.parent.mkdir(parents=True, exist_ok=True)
    im = img.convert("RGB")
    if max_w and im.width > max_w:
        h = round(im.height * (max_w / im.width))
        im = im.resize((max_w, h), Image.Resampling.LANCZOS)
    if lossless:
        im.save(dest, "WEBP", lossless=True, method=6)
    else:
        im.save(dest, "WEBP", quality=quality, method=6)


def crop_safe(img: Image.Image, box):
    w, h = img.size
    x1, y1, x2, y2 = [int(round(v)) for v in box]
    x1 = max(0, min(w - 1, x1))
    y1 = max(0, min(h - 1, y1))
    x2 = max(x1 + 1, min(w, x2))
    y2 = max(y1 + 1, min(h, y2))
    return img.crop((x1, y1, x2, y2))


def build_i3_assets():
    i3_path = ROOT / "data" / "group_I3_staff_geo_microscope.json"
    if not i3_path.exists():
        print("Group I3 JSON not found yet.")
        return {}
    d = json.loads(i3_path.read_text(encoding="utf-8"))
    manifest = {"microscope": {}, "star_eyes": {}, "metamorphosis": {}, "personas": {}, "scenes": {}}

    # 1. 16 Microscope specimens (full frame 960w + lossless/high-Q native crop)
    for sp in d.get("microscope_specimens", []):
        sid = sp["id"]
        src = ROOT / sp["source_frame_rel"]
        if not src.exists():
            print("MISSING I3 frame:", src)
            continue
        im = Image.open(src)
        full_rel = f"assets/mv/ms_{sid}_full.webp"
        crop_rel = f"assets/mv/ms_{sid}_crop.webp"
        save_webp(im, ROOT / "web" / full_rel, max_w=960, quality=84)
        cr = crop_safe(im, sp["crop_box"])
        save_webp(cr, ROOT / "web" / crop_rel, max_w=960, quality=90)
        entry = {"full": full_rel, "crop": crop_rel}
        if sp.get("paired_frame_rel") and sp.get("paired_crop_box"):
            psrc = ROOT / sp["paired_frame_rel"]
            if psrc.exists():
                pim = Image.open(psrc)
                pfull_rel = f"assets/mv/ms_{sid}_pair_full.webp"
                pcrop_rel = f"assets/mv/ms_{sid}_pair_crop.webp"
                save_webp(pim, ROOT / "web" / pfull_rel, max_w=960, quality=84)
                save_webp(crop_safe(pim, sp["paired_crop_box"]), ROOT / "web" / pcrop_rel, max_w=960, quality=90)
                entry["pair_full"] = pfull_rel
                entry["pair_crop"] = pcrop_rel
        manifest["microscope"][sid] = entry

    # 2. 7 Star-Eye arc frames (sharp native crop, small files -> lossless WebP!)
    for ey in d.get("star_eye_arc", []):
        eid = ey["id"]
        src = ROOT / ey["source_frame_rel"]
        if not src.exists():
            print("MISSING eye frame:", src)
            continue
        im = Image.open(src)
        crop_rel = f"assets/mv/eye_{eid}.webp"
        full_rel = f"assets/mv/eye_{eid}_full.webp"
        save_webp(crop_safe(im, ey["crop_box"]), ROOT / "web" / crop_rel, max_w=640, quality=92)
        save_webp(im, ROOT / "web" / full_rel, max_w=800, quality=82)
        manifest["star_eyes"][eid] = {"crop": crop_rel, "full": full_rel}

    # 3. 3 Metamorphosis 24fps frames (full + crop)
    for mf in d.get("metamorphosis_frames", []):
        mid = mf["id"]
        src = ROOT / mf["best_frame_rel"]
        if not src.exists():
            print("MISSING meta frame:", src)
            continue
        im = Image.open(src)
        full_rel = f"assets/mv/meta_{mid}_full.webp"
        crop_rel = f"assets/mv/meta_{mid}_crop.webp"
        save_webp(im, ROOT / "web" / full_rel, max_w=960, quality=86)
        save_webp(crop_safe(im, mf["crop_box"]), ROOT / "web" / crop_rel, max_w=720, quality=90)
        manifest["metamorphosis"][mid] = {"full": full_rel, "crop": crop_rel}

    # 4. 5 Persona portraits
    for pp in d.get("personas_portraits", []):
        pid = pp["persona_id"]
        src = ROOT / pp["source_frame_rel"]
        if not src.exists():
            print("MISSING persona frame:", src)
            continue
        im = Image.open(src)
        rel = f"assets/mv/persona_{pid}.webp"
        save_webp(crop_safe(im, pp["crop_box"]), ROOT / "web" / rel, max_w=640, quality=86)
        entry = {"portrait": rel}
        if pp.get("restored_frame_rel") and pp.get("restored_crop_box"):
            rsrc = ROOT / pp["restored_frame_rel"]
            if rsrc.exists():
                rrel = f"assets/mv/persona_{pid}_restored.webp"
                save_webp(crop_safe(Image.open(rsrc), pp["restored_crop_box"]), ROOT / "web" / rrel, max_w=640, quality=86)
                entry["restored"] = rrel
        manifest["personas"][pid] = entry

    # 5. 19 Scene thumbnails from frames_1fps (midpoint of each scene)
    gi_path = ROOT / "data" / "group_I_visual_stage.json"
    if gi_path.exists():
        gi = json.loads(gi_path.read_text(encoding="utf-8"))
        for sc in gi.get("mv_scenes", []):
            scid = sc["scene_id"]
            mid = max(1, min(296, int(round((sc["start_sec"] + sc["end_sec"]) / 2.0))))
            # Use better curated moments for key scenes
            overrides = {"S01": 2, "S02": 27, "S03": 37, "S04": 49, "S06": 76, "S08": 115, "S09": 126, "S11": 151, "S13": 186, "S14": 203, "S15": 214, "S16": 239, "S17": 255, "S18": 265, "S19": 288}
            sec = overrides.get(scid, mid)
            fsrc = ROOT / "local_media" / "frames_1fps" / f"sec_{sec:03d}.jpg"
            if fsrc.exists():
                srel = f"assets/mv/scene_{scid}.webp"
                save_webp(Image.open(fsrc), ROOT / "web" / srel, max_w=720, quality=80)
                manifest["scenes"][scid] = srel

    return manifest


def build_i2_crt_assets(manifest):
    i2_path = ROOT / "data" / "group_I2_crt_wall_and_shots.json"
    if not i2_path.exists():
        print("Group I2 JSON not ready yet; skipping CRT wall assets for now.")
        return manifest
    d = json.loads(i2_path.read_text(encoding="utf-8"))
    manifest["crt_walls"] = {}
    for key in ("intro_wall", "outro_wall"):
        wall = d.get(key)
        if not wall or not wall.get("source_frame"):
            continue
        src = ROOT / wall["source_frame"]
        if not src.exists():
            print("MISSING CRT wall frame:", src)
            continue
        im = Image.open(src)
        w, h = im.size
        wrel = f"assets/mv/crt_{key}.webp"
        save_webp(im, ROOT / "web" / wrel, max_w=1280, quality=86)
        cell_map = {}
        for cell in wall.get("cells", []):
            cid = cell["cell_id"]
            x1 = int(round((cell["x_pct"] / 100.0) * w))
            y1 = int(round((cell["y_pct"] / 100.0) * h))
            x2 = int(round(((cell["x_pct"] + cell["w_pct"]) / 100.0) * w))
            y2 = int(round(((cell["y_pct"] + cell["h_pct"]) / 100.0) * h))
            crel = f"assets/mv/crt_{key}_{cid}.webp"
            save_webp(crop_safe(im, [x1, y1, x2, y2]), ROOT / "web" / crel, max_w=480, quality=90)
            cell_map[cid] = crel
        manifest["crt_walls"][key] = {"full": wrel, "cells": cell_map}
    return manifest


if __name__ == "__main__":
    m = build_i3_assets()
    m = build_i2_crt_assets(m)
    out_json = ROOT / "data" / "mv_assets_manifest.json"
    out_json.write_text(json.dumps(m, ensure_ascii=False, indent=2), encoding="utf-8")
    total_files = len(list(OUT.glob("*.webp")))
    total_kb = sum(p.stat().st_size for p in OUT.glob("*.webp")) / 1024
    print(f"Built {total_files} WebP assets in web/assets/mv/ ({total_kb:.1f} KB total)")
