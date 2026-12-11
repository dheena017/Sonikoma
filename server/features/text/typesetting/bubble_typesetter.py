"""
server/features/text/typesetting/bubble_typesetter.py
─────────────────────────────────────────────────────────────────────────────
Layer 4 Speech-Bubble Cleaning & Comic Typesetting Engine:
1. Detects (x, y, w, h) text boxes via RapidOCR ONNX (or uses explicit coordinates).
2. Evaluates border pixel variance around each text mask:
   - Solid white/black bubbles -> crisp solid fill (no blurry artifacts)
   - Text directly over illustrated artwork -> OpenCV TELEA/NS inpainting
3. Wraps translated comic dialogue with Pillow, auto-shrinking font size
   within max_font_size..min_font_size so text fits inside bubble padding cleanly.
─────────────────────────────────────────────────────────────────────────────
"""

import asyncio
import io
import os
from typing import Any, Dict, List, Optional, Tuple

import cv2
import numpy as np
from PIL import Image, ImageDraw

from features.text.ocr.rapidocr_engine import _run_rapidocr_sync
from features.text.typesetting.font_manager import load_comic_font
from features.text.utils.media_paths import allocate_text_file


def _ring_stats(patch: np.ndarray) -> Tuple[Tuple[int, int, int], float]:
    border_pixels = np.concatenate([
        patch[0:min(3, patch.shape[0]), :, :].reshape(-1, 3),
        patch[max(0, patch.shape[0] - 3):, :, :].reshape(-1, 3),
        patch[:, 0:min(3, patch.shape[1]), :].reshape(-1, 3),
        patch[:, max(0, patch.shape[1] - 3):, :].reshape(-1, 3),
    ], axis=0)
    median_rgb = tuple(int(c) for c in np.median(border_pixels, axis=0))
    std_val = float(np.mean(np.std(border_pixels, axis=0)))
    return median_rgb, std_val


def _sample_region_fill_strategy(
    img_rgb: np.ndarray,
    x: int,
    y: int,
    bw: int,
    bh: int,
    mode: str,
) -> Tuple[str, Tuple[int, int, int], bool]:
    """Return (strategy, bg_rgb, clip_to_box) where clip_to_box avoids erasing bubble outlines."""
    h, w = img_rgb.shape[:2]
    pad = 4
    rx1, ry1 = max(0, x - pad), max(0, y - pad)
    rx2, ry2 = min(w, x + bw + pad), min(h, y + bh + pad)
    outer_patch = img_rgb[ry1:ry2, rx1:rx2]
    inner_patch = img_rgb[max(0, y):min(h, y + bh), max(0, x):min(w, x + bw)]

    if outer_patch.size == 0 or inner_patch.size == 0:
        return "solid_fill", (255, 255, 255), False

    outer_med, outer_std = _ring_stats(outer_patch)
    inner_med, inner_std = _ring_stats(inner_patch)

    if mode == "solid_fill":
        return "solid_fill", outer_med, False
    if mode == "inpaint":
        return "inpaint", outer_med, False

    # Outer ring clean: tight text box surrounded by blank speech-bubble interior
    if outer_std < 22.0 and (min(outer_med) >= 210 or max(outer_med) <= 45):
        fill = (255, 255, 255) if min(outer_med) >= 210 else (18, 18, 18)
        return "solid_fill", fill, False

    # Inner ring clean: explicit/full bubble box grazing the bubble black outline
    if inner_std < 18.0 and (min(inner_med) >= 210 or max(inner_med) <= 45):
        fill = (255, 255, 255) if min(inner_med) >= 210 else (18, 18, 18)
        return "solid_fill", fill, True

    if outer_std < 16.0:
        return "solid_fill", outer_med, False
    return "inpaint", outer_med, False


def _wrap_and_fit_text(
    draw: ImageDraw.ImageDraw,
    text: str,
    box_w: int,
    box_h: int,
    font_name: str,
    max_size: int,
    min_size: int,
    padding: int,
) -> Tuple[Any, List[str], int]:
    avail_w = max(24, box_w - padding * 2)
    avail_h = max(20, box_h - padding * 2)
    words = text.strip().split()
    if not words:
        return load_comic_font(font_name, min_size), [], min_size

    for size in range(max_size, min_size - 1, -1):
        font = load_comic_font(font_name, size)
        lines: List[str] = []
        current = ""
        too_wide = False

        for w in words:
            cand = f"{current} {w}".strip() if current else w
            bbox = draw.textbbox((0, 0), cand, font=font)
            tw = bbox[2] - bbox[0]
            if tw <= avail_w:
                current = cand
            else:
                if current:
                    lines.append(current)
                w_bbox = draw.textbbox((0, 0), w, font=font)
                if (w_bbox[2] - w_bbox[0]) > avail_w:
                    too_wide = True
                    break
                current = w
        if too_wide:
            continue
        if current:
            lines.append(current)

        line_h = int(size * 1.24)
        total_h = len(lines) * line_h
        if total_h <= avail_h:
            return font, lines, line_h

    font = load_comic_font(font_name, min_size)
    # Fallback greedy wrap at min_size
    lines = []
    cur = ""
    for w in words:
        cand = f"{cur} {w}".strip() if cur else w
        bw = draw.textbbox((0, 0), cand, font=font)[2]
        if bw <= avail_w or not cur:
            cur = cand
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return font, lines, max(12, int(min_size * 1.24))


def _process_bubble_typeset_sync(
    image_bytes: bytes,
    boxes: List[Dict[str, Any]],
    translated_lines: List[str],
    font_name: str,
    max_font_size: int,
    min_font_size: int,
    padding_px: int,
    dilation_px: int,
    inpaint_radius: int,
    clean_only: bool,
) -> Dict[str, Any]:
    pil_im = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    img_rgb = np.array(pil_im)
    img_h, img_w = img_rgb.shape[:2]

    resolved_boxes: List[Dict[str, Any]] = []
    if boxes:
        for idx, b in enumerate(boxes):
            txt = str(b.get("translated_text") or (translated_lines[idx] if idx < len(translated_lines) else "") or "").strip()
            resolved_boxes.append({
                "x": max(0, int(b["x"])),
                "y": max(0, int(b["y"])),
                "width": max(10, int(b["width"])),
                "height": max(10, int(b["height"])),
                "translated_text": txt,
                "fill_mode": str(b.get("fill_mode") or "auto"),
            })
    else:
        ocr = _run_rapidocr_sync(image_bytes, min_confidence=0.35, filter_sfx=True)
        for idx, ob in enumerate(ocr.get("blocks", [])):
            txt = translated_lines[idx] if idx < len(translated_lines) else ""
            resolved_boxes.append({
                "x": ob["x"],
                "y": ob["y"],
                "width": ob["width"],
                "height": ob["height"],
                "translated_text": txt,
                "fill_mode": "auto",
            })

    work_rgb = img_rgb.copy()
    inpaint_mask = np.zeros((img_h, img_w), dtype=np.uint8)
    render_items: List[Dict[str, Any]] = []

    for b in resolved_boxes:
        x, y, bw, bh = b["x"], b["y"], b["width"], b["height"]
        x2, y2 = min(img_w, x + bw), min(img_h, y + bh)
        strategy, bg_rgb, clip_to_box = _sample_region_fill_strategy(work_rgb, x, y, bw, bh, b["fill_mode"])

        pad = 0 if clip_to_box else max(1, min(12, dilation_px))
        fx1, fy1 = max(0, x - pad), max(0, y - pad)
        fx2, fy2 = min(img_w, x2 + pad), min(img_h, y2 + pad)

        if strategy == "solid_fill":
            cv2.rectangle(work_rgb, (fx1, fy1), (fx2, fy2), bg_rgb, thickness=-1)
        else:
            cv2.rectangle(inpaint_mask, (fx1, fy1), (fx2, fy2), 255, thickness=-1)

        render_items.append({
            **b,
            "strategy": strategy,
            "bg_rgb": bg_rgb,
        })

    if np.any(inpaint_mask):
        bgr = cv2.cvtColor(work_rgb, cv2.COLOR_RGB2BGR)
        healed = cv2.inpaint(bgr, inpaint_mask, max(1, min(15, inpaint_radius)), cv2.INPAINT_TELEA)
        work_rgb = cv2.cvtColor(healed, cv2.COLOR_BGR2RGB)

    out_im = Image.fromarray(work_rgb)
    draw = ImageDraw.Draw(out_im)

    if not clean_only:
        for item in render_items:
            txt = str(item.get("translated_text") or "").strip()
            if not txt:
                continue
            bx, by, bw, bh = item["x"], item["y"], item["width"], item["height"]
            bg_rgb = item["bg_rgb"]
            luma = 0.299 * bg_rgb[0] + 0.587 * bg_rgb[1] + 0.114 * bg_rgb[2]
            ink = (16, 16, 16) if luma >= 135 else (248, 248, 248)
            stroke = (255, 255, 255) if ink[0] < 100 else (0, 0, 0)

            font, lines, line_h = _wrap_and_fit_text(
                draw,
                txt,
                box_w=bw,
                box_h=bh,
                font_name=font_name,
                max_size=max_font_size,
                min_size=min_font_size,
                padding=padding_px,
            )
            total_text_h = len(lines) * line_h
            cur_y = by + max(2, (bh - total_text_h) // 2)
            for line in lines:
                lbox = draw.textbbox((0, 0), line, font=font)
                lw = lbox[2] - lbox[0]
                cx = bx + max(2, (bw - lw) // 2)
                draw.text(
                    (cx, cur_y),
                    line,
                    font=font,
                    fill=ink,
                    stroke_width=1 if item["strategy"] == "inpaint" else 0,
                    stroke_fill=stroke,
                )
                cur_y += line_h
            item["rendered_lines"] = lines

    out_path, out_url = allocate_text_file("typeset", prefix="typeset", ext="png")
    out_im.save(out_path, format="PNG")

    return {
        "success": True,
        "image_url": out_url,
        "url": out_url,
        "file_path": out_path,
        "bubbles_processed": len(render_items),
        "font_used": font_name,
        "boxes": [
            {
                "x": r["x"],
                "y": r["y"],
                "width": r["width"],
                "height": r["height"],
                "strategy": r["strategy"],
                "translated_text": r["translated_text"],
            }
            for r in render_items
        ],
    }


async def clean_and_typeset_panel(
    image_bytes: bytes,
    boxes: Optional[List[Dict[str, Any]]] = None,
    translated_lines: Optional[List[str]] = None,
    font_name: str = "comicbd",
    max_font_size: int = 34,
    min_font_size: int = 11,
    padding_px: int = 10,
    dilation_px: int = 4,
    inpaint_radius: int = 5,
    clean_only: bool = False,
) -> Dict[str, Any]:
    return await asyncio.to_thread(
        _process_bubble_typeset_sync,
        image_bytes,
        boxes or [],
        translated_lines or [],
        font_name,
        max_font_size,
        min_font_size,
        padding_px,
        dilation_px,
        inpaint_radius,
        clean_only,
    )
