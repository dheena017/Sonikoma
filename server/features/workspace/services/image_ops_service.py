"""
server/features/workspace/services/image_ops_service.py
─────────────────────────────────────────────────────────────────────────────
Lightweight workspace image & panel processing service:
- Serves persistent/in-memory cached media assets (/api/v1/images/cached/{id})
- Image editing (rotate, flip, margin crop, auto-trim, undo)
- Vertical/horizontal panel stitching
- Strip/page layout classification, gutter-based panel detection & batch cropping
- OpenCV contour-guided speech bubble inpainting
- Concurrent ZIP archive packaging
─────────────────────────────────────────────────────────────────────────────
"""

import asyncio
import base64
import io
import logging
import os
import re
import time
import uuid
import zipfile
from typing import Any, Dict, List, Optional, Tuple

import cv2
import numpy as np
from PIL import Image, ImageColor, ImageOps

from app.core.cache import edit_history, stitched_cache
from common.image.processing import (
    convert_image_format,
    get_image_metadata,
    trim_image_borders,
)
from common.media.resolver import resolve_url_to_buffer

logger = logging.getLogger("sonikoma.features.workspace.image_ops")

_ASPECT_RATIOS: Dict[str, float] = {
    "9:16": 9.0 / 16.0,
    "16:9": 16.0 / 9.0,
    "1:1": 1.0,
    "4:5": 4.0 / 5.0,
    "4:3": 4.0 / 3.0,
}

_EXT_MAP: Dict[str, Tuple[str, str, str]] = {
    "jpg": ("JPEG", "jpg", "image/jpeg"),
    "jpeg": ("JPEG", "jpg", "image/jpeg"),
    "png": ("PNG", "png", "image/png"),
    "webp": ("WEBP", "webp", "image/webp"),
}


def _normalize_output_format(fmt: Optional[str], default: str = "webp") -> Tuple[str, str, str]:
    key = (fmt or default).strip().lower()
    return _EXT_MAP.get(key, _EXT_MAP[default])


def _cache_asset(data: bytes, content_type: str, prefix: str, ext: str) -> str:
    """Stores bytes in stitched_cache and returns the serving API path."""
    clean_ext = ext.lstrip(".") or "png"
    cache_id = f"{prefix}_{uuid.uuid4().hex[:10]}.{clean_ext}"
    stitched_cache.set(cache_id, {"data": data, "content_type": content_type})
    return f"/api/v1/images/cached/{cache_id}"


def get_cached_asset(cache_id: str) -> Optional[Dict[str, Any]]:
    """Retrieves a cached image/audio asset by ID, filename, or full cached path."""
    clean = (cache_id or "").strip().lstrip("/")
    if not clean:
        return None
    candidates = [
        clean,
        os.path.basename(clean),
        re.sub(r"_full$", "", clean),
        f"/api/v1/images/cached/{clean}",
    ]
    for key in candidates:
        entry = stitched_cache.get(key)
        if entry and entry.get("data") is not None:
            return entry
    return None


async def _load_source_bytes(
    url: Optional[str] = None,
    image_base64: Optional[str] = None,
    referer: Optional[str] = None,
) -> Tuple[bytes, str]:
    """Resolves an image URL or base64 string into raw bytes + MIME type."""
    if image_base64:
        payload = image_base64.strip()
        mime = "image/png"
        if payload.startswith("data:") and "," in payload:
            header, payload = payload.split(",", 1)
            m = re.match(r"^data:([^;]+);base64", header)
            if m:
                mime = m.group(1)
        return base64.b64decode(payload), mime

    if not url:
        raise ValueError("Must provide 'url' or 'image_base64'.")

    resolved = await resolve_url_to_buffer(url, referer=referer)
    data = resolved.get("data") if isinstance(resolved, dict) else None
    if not data:
        raise ValueError(f"Could not resolve image from URL: {url}")
    mime = resolved.get("content_type") or resolved.get("contentType") or "image/png"
    return data, mime


def _open_rgb_or_rgba(raw_bytes: bytes) -> Image.Image:
    img = Image.open(io.BytesIO(raw_bytes))
    return img.convert("RGBA") if img.mode == "RGBA" else img.convert("RGB")


def _encode_pil(img: Image.Image, fmt: Optional[str] = "webp", quality: int = 90) -> Tuple[bytes, str, str]:
    pil_fmt, ext, mime = _normalize_output_format(fmt)
    out = io.BytesIO()
    save_img = img.convert("RGB") if pil_fmt == "JPEG" and img.mode != "RGB" else img
    save_img.save(out, format=pil_fmt, quality=quality)
    return out.getvalue(), ext, mime


def _snap_aspect_ratio(img: Image.Image, aspect_ratio: Optional[str]) -> Image.Image:
    target = _ASPECT_RATIOS.get((aspect_ratio or "free").strip())
    if not target:
        return img
    w, h = img.size
    if w <= 1 or h <= 1:
        return img
    current = w / h
    if abs(current - target) < 0.01:
        return img
    if current > target:
        new_w = max(2, int(round(h * target)))
        left = (w - new_w) // 2
        return img.crop((left, 0, left + new_w, h))
    new_h = max(2, int(round(w / target)))
    top = (h - new_h) // 2
    return img.crop((0, top, w, top + new_h))


def _crop_margins(
    img: Image.Image,
    top: float = 0.0,
    bottom: float = 0.0,
    left: float = 0.0,
    right: float = 0.0,
    unit: str = "percent",
) -> Tuple[Image.Image, Dict[str, int]]:
    w, h = img.size
    if unit == "pixels":
        px_top = max(0, int(round(top)))
        px_bottom = max(0, int(round(bottom)))
        px_left = max(0, int(round(left)))
        px_right = max(0, int(round(right)))
    else:
        px_top = max(0, int(round(h * (top / 100.0))))
        px_bottom = max(0, int(round(h * (bottom / 100.0))))
        px_left = max(0, int(round(w * (left / 100.0))))
        px_right = max(0, int(round(w * (right / 100.0))))

    x1 = min(px_left, max(0, w - 2))
    y1 = min(px_top, max(0, h - 2))
    x2 = max(x1 + 2, w - px_right)
    y2 = max(y1 + 2, h - px_bottom)
    cropped = img.crop((x1, y1, min(w, x2), min(h, y2)))
    return cropped, {"top": px_top, "bottom": px_bottom, "left": px_left, "right": px_right}


def _parse_color(color_str: Optional[str], default: Tuple[int, int, int] = (255, 255, 255)) -> Tuple[int, int, int]:
    val = (color_str or "").strip().lower()
    if not val or val == "white":
        return (255, 255, 255)
    if val == "black":
        return (0, 0, 0)
    try:
        rgb = ImageColor.getrgb(val)
        return (int(rgb[0]), int(rgb[1]), int(rgb[2]))
    except Exception:
        return default


def _transform_and_trim(
    raw_bytes: bytes,
    rotate: float = 0.0,
    flip_horizontal: bool = False,
    top: float = 0.0,
    bottom: float = 0.0,
    left: float = 0.0,
    right: float = 0.0,
    unit: str = "percent",
    aspect_ratio: Optional[str] = "free",
    out_fmt: Optional[str] = "webp",
    quality: int = 90,
    auto_trim: bool = False,
    padding_px: Optional[int] = None,
) -> Tuple[bytes, str, str, Dict[str, int], bool]:
    """Applies orientation, margin crop, aspect snap, and optional border auto-trim."""
    img = _open_rgb_or_rgba(raw_bytes)
    if rotate:
        img = img.rotate(-float(rotate), expand=True)
    if flip_horizontal:
        img = ImageOps.mirror(img)

    img, applied = _crop_margins(img, top=top, bottom=bottom, left=left, right=right, unit=unit)
    img = _snap_aspect_ratio(img, aspect_ratio)

    pil_fmt, ext, mime = _normalize_output_format(out_fmt)
    encoded, ext, mime = _encode_pil(img, out_fmt, quality)
    auto_trimmed = False
    if auto_trim:
        trimmed = trim_image_borders(encoded, crop_padding=padding_px)
        if trimmed.get("data"):
            auto_trimmed = len(trimmed["data"]) != len(encoded)
            encoded = convert_image_format(trimmed["data"], target_format=pil_fmt, quality=quality)
    return encoded, ext, mime, applied, auto_trimmed


async def apply_image_edits_service(body: Dict[str, Any]) -> Dict[str, Any]:
    raw_bytes, _ = await _load_source_bytes(url=body.get("url"))
    encoded, ext, mime, _, auto_trimmed = _transform_and_trim(
        raw_bytes,
        rotate=float(body.get("rotate") or 0),
        flip_horizontal=bool(body.get("flipHorizontal")),
        top=float(body.get("cropTop") or 0),
        bottom=float(body.get("cropBottom") or 0),
        left=float(body.get("cropLeft") or 0),
        right=float(body.get("cropRight") or 0),
        unit="percent",
        aspect_ratio=body.get("aspectRatio"),
        out_fmt=body.get("outputFormat") or "jpeg",
        quality=int(body.get("cropQuality") or 90),
        auto_trim=bool(body.get("autoTrim")),
    )

    final_url = _cache_asset(encoded, mime, "edit", ext)
    if body.get("url"):
        edit_history.set(final_url, body["url"])
    meta = get_image_metadata(encoded)
    return {
        "success": True,
        "url": final_url,
        "previous_url": body.get("url"),
        "width": meta.get("width", 0),
        "height": meta.get("height", 0),
        "aspectRatio": meta.get("aspect_ratio", 1.0),
        "autoTrimmed": auto_trimmed,
    }


async def merge_images_service(body: Dict[str, Any]) -> Dict[str, Any]:
    urls: List[str] = body.get("urls") or []
    if len(urls) < 2:
        raise ValueError("At least 2 image URLs are required to merge.")

    resolved = await asyncio.gather(*[resolve_url_to_buffer(u) for u in urls])
    images = [_open_rgb_or_rgba(item["data"]).convert("RGB") for item in resolved if item and item.get("data")]
    if not images:
        raise ValueError("Could not decode any source images for stitching.")

    layout = str(body.get("layout") or body.get("direction") or "vertical").lower()
    spacing = max(0, int(body.get("spacing") if body.get("spacing") is not None else (body.get("gap") or 0)))
    padding = max(0, int(body.get("padding") or 0))
    scale_to_fit = bool(body.get("scaleToFit", True))
    align_mode = str(body.get("alignMode") or body.get("alignment") or "center").lower()
    bg_rgb = _parse_color(body.get("spacingColor") or body.get("backgroundColor") or "white")

    if layout == "horizontal":
        target_h = max(im.height for im in images)
        prepared = [
            im.resize((max(1, int(round(im.width * (target_h / im.height)))), target_h), Image.Resampling.LANCZOS)
            if scale_to_fit and im.height != target_h
            else im
            for im in images
        ]
        total_w = sum(im.width for im in prepared) + spacing * (len(prepared) - 1) + padding * 2
        total_h = max(im.height for im in prepared) + padding * 2
        canvas = Image.new("RGB", (total_w, total_h), bg_rgb)
        cursor_x = padding
        for im in prepared:
            free_y = total_h - padding * 2 - im.height
            y = padding if align_mode == "start" else (padding + free_y if align_mode == "end" else padding + free_y // 2)
            canvas.paste(im, (cursor_x, y))
            cursor_x += im.width + spacing
    else:
        target_w = max(im.width for im in images)
        prepared = [
            im.resize((target_w, max(1, int(round(im.height * (target_w / im.width))))), Image.Resampling.LANCZOS)
            if scale_to_fit and im.width != target_w
            else im
            for im in images
        ]
        total_w = max(im.width for im in prepared) + padding * 2
        total_h = sum(im.height for im in prepared) + spacing * (len(prepared) - 1) + padding * 2
        canvas = Image.new("RGB", (total_w, total_h), bg_rgb)
        cursor_y = padding
        for im in prepared:
            free_x = total_w - padding * 2 - im.width
            x = padding if align_mode == "start" else (padding + free_x if align_mode == "end" else padding + free_x // 2)
            canvas.paste(im, (x, cursor_y))
            cursor_y += im.height + spacing

    encoded, ext, mime = _encode_pil(canvas, body.get("format") or "webp", 92)
    final_url = _cache_asset(encoded, mime, "stitch", ext)
    return {
        "success": True,
        "url": final_url,
        "width": canvas.width,
        "height": canvas.height,
    }


def _scan_vertical_panels(
    gray: np.ndarray,
    sensitivity: float = 50.0,
    min_panel_height: int = 80,
    auto_split: bool = True,
    background_mode: str = "auto",
) -> Tuple[List[Dict[str, Any]], int]:
    """Finds comic panels separated by uniform background gutter bands."""
    h, w = gray.shape
    row_std = np.std(gray, axis=1)
    row_med = np.median(gray, axis=1)
    sens = float(sensitivity)
    if 0 < sens < 1.0:
        sens *= 100.0

    # Higher sensitivity treats slightly noisier solid gutters as cut boundaries
    std_threshold = max(1.5, min(28.0, 2.0 + (sens / 100.0) * 18.0))
    bg_mode = str(background_mode or "auto").strip().lower()
    if bg_mode == "white":
        bg_lum = 255.0
    elif bg_mode == "black":
        bg_lum = 0.0
    else:
        edge_samples = np.concatenate([gray[:4, :].ravel(), gray[-4:, :].ravel(), gray[:, :3].ravel(), gray[:, -3:].ravel()])
        bg_lum = float(np.median(edge_samples))

    color_tol = max(14.0, min(40.0, 14.0 + (sens / 100.0) * 18.0))
    is_gutter = (row_std <= std_threshold) & (np.abs(row_med - bg_lum) <= color_tol)

    regions: List[Tuple[int, int]] = []
    in_panel = False
    start_y = 0
    gutter_count = 0
    min_gutter_run = 6
    gutter_run = 0

    for y in range(h):
        if is_gutter[y]:
            gutter_run += 1
            if in_panel and gutter_run >= min_gutter_run:
                end_y = y - gutter_run + 1
                if end_y - start_y >= max(24, min_panel_height // 2):
                    regions.append((start_y, end_y))
                in_panel = False
                gutter_count += 1
        else:
            if not in_panel:
                start_y = y
                in_panel = True
            gutter_run = 0

    if in_panel and h - start_y >= 24:
        regions.append((start_y, h))

    # Fallback chunking for continuous borderless art strips
    if not regions:
        chunk_h = max(min_panel_height, min(1400, h // 3 if h > 2200 else h))
        y = 0
        while y < h:
            next_y = min(h, y + chunk_h)
            regions.append((y, next_y))
            y = next_y
    elif auto_split:
        max_panel_h = 2200
        split_regions: List[Tuple[int, int]] = []
        for y1, y2 in regions:
            if y2 - y1 > max_panel_h:
                cur = y1
                while cur < y2:
                    nxt = min(y2, cur + max_panel_h)
                    split_regions.append((cur, nxt))
                    cur = nxt
            else:
                split_regions.append((y1, y2))
        regions = split_regions

    boxes: List[Dict[str, Any]] = []
    for idx, (y1, y2) in enumerate(regions):
        ph = y2 - y1
        if ph < 20:
            continue
        boxes.append({
            "id": f"panel_{idx + 1}",
            "panel_id": f"panel_{idx + 1}",
            "index": len(boxes),
            "x": 0,
            "y": int(y1),
            "width": int(w),
            "height": int(ph),
            "confidence": 0.92,
            "label": "panel",
        })
    return boxes, gutter_count


async def detect_crop_type_service(body: Dict[str, Any]) -> Dict[str, Any]:
    raw_bytes, _ = await _load_source_bytes(url=body.get("url"), image_base64=body.get("image_base64"))
    img = _open_rgb_or_rgba(raw_bytes).convert("RGB")
    w, h = img.size
    tall_ratio = round(h / max(1, w), 4)
    arr = np.array(img)
    gray = cv2.cvtColor(arr, cv2.COLOR_RGB2GRAY)

    boxes, _ = _scan_vertical_panels(gray, sensitivity=50.0, min_panel_height=80)
    is_tall = tall_ratio >= 2.0 or len(boxes) >= 3
    crop_type = "long_panels" if is_tall else "small_panels"

    border_pixels = np.concatenate([arr[0, :, :], arr[-1, :, :]], axis=0)
    med = np.median(border_pixels, axis=0).astype(int)
    bg_hex = f"#{int(med[0]):02x}{int(med[1]):02x}{int(med[2]):02x}"

    edges = cv2.Canny(gray, 40, 120)
    edge_density = float(np.mean(edges > 0))
    complexity = "high" if edge_density > 0.14 else ("medium" if edge_density > 0.05 else "low")

    return {
        "success": True,
        "crop_type": crop_type,
        "type_label": "Vertical Webtoon Strip" if is_tall else "Comic Page / Single Frame",
        "confidence": 0.9,
        "width": w,
        "height": h,
        "aspect_ratio": tall_ratio,
        "estimated_panel_count": max(1, len(boxes)),
        "reading_flow": "top_to_bottom",
        "detected_bg_color": bg_hex,
        "edge_complexity": complexity,
        "optimal_canny_thresholds": {"low": 30, "high": 110},
        "recommended_endpoint": "/api/v1/images/crop/long-panels" if is_tall else "/api/v1/images/crop/small-panels",
        "suggested_strategy": "gutter_slice" if is_tall else "margin_trim",
    }


async def detect_long_panels_service(body: Dict[str, Any]) -> Dict[str, Any]:
    raw_bytes, _ = await _load_source_bytes(url=body.get("url"), image_base64=body.get("image_base64"))
    img = _open_rgb_or_rgba(raw_bytes).convert("RGB")
    w, h = img.size
    gray = cv2.cvtColor(np.array(img), cv2.COLOR_RGB2GRAY)
    boxes, gutter_count = _scan_vertical_panels(
        gray,
        sensitivity=float(body.get("sensitivity") or 50.0),
        min_panel_height=int(body.get("min_panel_height") or body.get("minHeightPx") or 80),
        auto_split=bool(body.get("auto_split", body.get("autoSplit", True))),
        background_mode=str(body.get("background_mode") or body.get("backgroundColorMode") or "auto"),
    )
    return {
        "success": True,
        "crop_type": "long_panels",
        "total_panels": len(boxes),
        "total_speech_bubbles_count": 0,
        "image_width": w,
        "image_height": h,
        "reading_flow": "top_to_bottom",
        "panels": boxes,
        "gutter_count": gutter_count,
    }


async def detect_small_panels_service(body: Dict[str, Any]) -> Dict[str, Any]:
    raw_bytes, _ = await _load_source_bytes(url=body.get("url"), image_base64=body.get("image_base64"))
    img = _open_rgb_or_rgba(raw_bytes).convert("RGB")
    w, h = img.size
    arr = np.array(img)
    gray = cv2.cvtColor(arr, cv2.COLOR_RGB2GRAY)

    # Estimate uniform margins from corners/edges
    bg_lum = float(np.median(np.concatenate([gray[:5, :].ravel(), gray[-5:, :].ravel()])))
    non_bg = np.abs(gray.astype(np.float32) - bg_lum) > 18.0
    ys, xs = np.where(non_bg)
    if len(xs) > 0 and len(ys) > 0:
        crop_left = int(xs.min())
        crop_right = max(0, w - 1 - int(xs.max()))
        crop_top = int(ys.min())
        crop_bottom = max(0, h - 1 - int(ys.max()))
    else:
        crop_left = crop_right = crop_top = crop_bottom = 0

    # Detect distinct framed contours inside comic pages
    mask = non_bg.astype(np.uint8) * 255
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (7, 7))
    closed = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel)
    contours, _ = cv2.findContours(closed, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    min_area = (w * h) * 0.04
    boxes: List[Dict[str, Any]] = []
    for cnt in contours:
        x, y, bw, bh = cv2.boundingRect(cnt)
        if bw * bh >= min_area and bw >= 60 and bh >= 60:
            boxes.append({
                "id": f"panel_{len(boxes) + 1}",
                "panel_id": f"panel_{len(boxes) + 1}",
                "x": int(x),
                "y": int(y),
                "width": int(bw),
                "height": int(bh),
                "confidence": 0.88,
                "label": "panel",
            })

    if not boxes:
        boxes = [{
            "id": "panel_1",
            "panel_id": "panel_1",
            "x": crop_left,
            "y": crop_top,
            "width": max(1, w - crop_left - crop_right),
            "height": max(1, h - crop_top - crop_bottom),
            "confidence": 0.9,
            "label": "panel",
        }]
    else:
        boxes.sort(key=lambda b: (round(b["y"] / 30), b["x"]))
        for idx, box in enumerate(boxes):
            box["id"] = f"panel_{idx + 1}"
            box["panel_id"] = f"panel_{idx + 1}"

    return {
        "success": True,
        "crop_type": "small_panels",
        "image_width": w,
        "image_height": h,
        "panel": boxes[0],
        "panels": boxes,
        "speech_bubbles": [],
        "total_speech_bubbles_count": 0,
        "bound_speech_bubbles_count": 0,
        "margins": {
            "crop_top": crop_top,
            "crop_bottom": crop_bottom,
            "crop_left": crop_left,
            "crop_right": crop_right,
            "unit": "pixels",
        },
    }


async def detect_panels_batch_service(body: Dict[str, Any]) -> Dict[str, Any]:
    urls: List[str] = body.get("urls") or []
    if not urls:
        return {"success": True, "results": []}

    async def detect_one(u: str) -> Dict[str, Any]:
        try:
            single_body = {**body, "url": u}
            type_info = await detect_crop_type_service({"url": u})
            res = (
                await detect_long_panels_service(single_body)
                if type_info.get("crop_type") == "long_panels"
                else await detect_small_panels_service(single_body)
            )
            return {"url": u, "success": True, "data": res}
        except Exception as exc:
            return {"url": u, "success": False, "error": str(exc), "data": {"panels": []}}

    results = await asyncio.gather(*[detect_one(u) for u in urls])
    return {"success": True, "results": list(results)}


async def crop_long_panels_service(body: Dict[str, Any]) -> Dict[str, Any]:
    t0 = time.perf_counter()
    raw_bytes, _ = await _load_source_bytes(url=body.get("url"), image_base64=body.get("image_base64"))
    img = _open_rgb_or_rgba(raw_bytes)
    img_w, img_h = img.size
    bleed = max(0, int(body.get("bleed_guard_px") or 0))
    out_fmt = body.get("output_format") or "webp"
    quality = int(body.get("quality") or 90)
    panels = body.get("panels") or []

    slices: List[Dict[str, Any]] = []
    for idx, box in enumerate(panels):
        bx = max(0, int(box.get("x") or 0) - bleed)
        by = max(0, int(box.get("y") or 0) - bleed)
        bw = int(box.get("width") or box.get("w") or img_w) + bleed * 2
        bh = int(box.get("height") or box.get("h") or img_h) + bleed * 2
        x2 = min(img_w, max(bx + 2, bx + bw))
        y2 = min(img_h, max(by + 2, by + bh))

        crop_im = img.crop((bx, by, x2, y2))
        encoded, ext, mime = _encode_pil(crop_im, out_fmt, quality)
        slice_url = _cache_asset(encoded, mime, "slice", ext)
        cw, ch = crop_im.size
        slices.append({
            "index": idx,
            "panel_id": str(box.get("panel_id") or box.get("id") or f"panel_{idx + 1}"),
            "url": slice_url,
            "x": bx,
            "y": by,
            "width": cw,
            "height": ch,
            "crop_width": cw,
            "crop_height": ch,
            "aspect_ratio": round(cw / max(1, ch), 4),
            "gutter_after_px": 0,
            "file_size_bytes": len(encoded),
        })

    elapsed_ms = int(round((time.perf_counter() - t0) * 1000))
    return {
        "success": True,
        "crop_type": "long_panels",
        "total_slices": len(slices),
        "processing_time_ms": elapsed_ms,
        "slices": slices,
    }


async def crop_small_panels_service(body: Dict[str, Any]) -> Dict[str, Any]:
    t0 = time.perf_counter()
    raw_bytes, _ = await _load_source_bytes(url=body.get("url"), image_base64=body.get("image_base64"))
    encoded, ext, mime, applied, auto_trimmed = _transform_and_trim(
        raw_bytes,
        rotate=float(body.get("rotate") or 0),
        flip_horizontal=bool(body.get("flip_horizontal") or body.get("flipHorizontal")),
        top=float(body.get("crop_top") if body.get("crop_top") is not None else (body.get("cropTop") or 0)),
        bottom=float(body.get("crop_bottom") if body.get("crop_bottom") is not None else (body.get("cropBottom") or 0)),
        left=float(body.get("crop_left") if body.get("crop_left") is not None else (body.get("cropLeft") or 0)),
        right=float(body.get("crop_right") if body.get("crop_right") is not None else (body.get("cropRight") or 0)),
        unit=str(body.get("unit") or "pixels").lower(),
        aspect_ratio=body.get("aspect_ratio") or body.get("aspectRatio"),
        out_fmt=body.get("output_format") or body.get("outputFormat") or "webp",
        quality=int(body.get("quality") or 90),
        auto_trim=bool(body.get("auto_trim") or body.get("autoTrim")),
        padding_px=body.get("padding_px"),
    )

    final_url = _cache_asset(encoded, mime, "crop", ext)
    meta = get_image_metadata(encoded)
    elapsed_ms = int(round((time.perf_counter() - t0) * 1000))
    return {
        "success": True,
        "crop_type": "small_panels",
        "url": final_url,
        "width": meta.get("width", 0),
        "height": meta.get("height", 0),
        "aspect_ratio": str(body.get("aspect_ratio") or meta.get("aspect_ratio") or "free"),
        "applied_margins": applied,
        "auto_trimmed": auto_trimmed,
        "processing_time_ms": elapsed_ms,
    }


def _inpaint_speech_bubbles(img_rgb: np.ndarray, sensitivity: float = 50.0, dilation: int = 4, inpaint_radius: int = 5, method: str = "ns") -> Tuple[bytes, List[Dict[str, int]]]:
    """Detects light speech-bubble contours via OpenCV and inpaints them cleanly."""
    h, w = img_rgb.shape[:2]
    gray = cv2.cvtColor(img_rgb, cv2.COLOR_RGB2GRAY)
    thresh_val = max(210, min(250, int(248 - (sensitivity / 100.0) * 32)))
    _, bright = cv2.threshold(gray, thresh_val, 255, cv2.THRESH_BINARY)

    contours, _ = cv2.findContours(bright, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    mask = np.zeros((h, w), dtype=np.uint8)
    boxes: List[Dict[str, int]] = []
    img_area = float(h * w)

    for cnt in contours:
        x, y, bw, bh = cv2.boundingRect(cnt)
        area = float(bw * bh)
        if area < 450 or area > img_area * 0.25:
            continue
        # Exclude edge-touching full gutters
        if bw > w * 0.92 or bh > h * 0.45:
            continue
        cnt_area = cv2.contourArea(cnt)
        fill_ratio = cnt_area / max(1.0, area)
        if fill_ratio < 0.45:
            continue
        cv2.drawContours(mask, [cnt], -1, 255, thickness=-1)
        boxes.append({"x": int(x), "y": int(y), "width": int(bw), "height": int(bh)})

    if boxes:
        dilate_px = max(1, min(15, int(dilation)))
        kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (dilate_px * 2 + 1, dilate_px * 2 + 1))
        mask = cv2.dilate(mask, kernel, iterations=1)
        bgr = cv2.cvtColor(img_rgb, cv2.COLOR_RGB2BGR)
        flags = cv2.INPAINT_TELEA if str(method).lower() == "telea" else cv2.INPAINT_NS
        cleaned_bgr = cv2.inpaint(bgr, mask, max(1, min(15, int(inpaint_radius))), flags)
        cleaned_rgb = cv2.cvtColor(cleaned_bgr, cv2.COLOR_BGR2RGB)
    else:
        cleaned_rgb = img_rgb

    out_im = Image.fromarray(cleaned_rgb)
    encoded, _, _ = _encode_pil(out_im, "png", 95)
    return encoded, boxes


async def remove_speech_bubbles_service(body: Dict[str, Any]) -> Dict[str, Any]:
    raw_bytes, _ = await _load_source_bytes(url=body.get("url"))
    img_rgb = np.array(_open_rgb_or_rgba(raw_bytes).convert("RGB"))
    sensitivity = float(body.get("sensitivity") or body.get("confidence") or 50.0)
    if sensitivity <= 1.0:
        sensitivity *= 100.0
    cleaned_bytes, boxes = await asyncio.to_thread(
        _inpaint_speech_bubbles,
        img_rgb,
        sensitivity,
        int(body.get("dilation") or 4),
        int(body.get("inpaint_radius") or 5),
        str(body.get("method") or "ns"),
    )
    final_url = _cache_asset(cleaned_bytes, "image/png", "clean", "png")
    return {
        "success": True,
        "url": final_url,
        "bubbles_removed": len(boxes),
        "boxes": boxes,
    }


async def remove_speech_bubbles_batch_service(body: Dict[str, Any]) -> Dict[str, Any]:
    urls: List[str] = body.get("urls") or []

    async def clean_one(u: str) -> Dict[str, Any]:
        try:
            res = await remove_speech_bubbles_service({**body, "url": u})
            return {
                "url": u,
                "new_url": res["url"],
                "bubbles_removed": res["bubbles_removed"],
                "success": True,
            }
        except Exception as exc:
            return {"url": u, "error": str(exc), "success": False}

    results = await asyncio.gather(*[clean_one(u) for u in urls])
    return {"success": True, "results": list(results)}


async def package_zip_archive_service(urls: List[str], referer: Optional[str] = None) -> bytes:
    if not urls:
        raise ValueError("List of image URLs cannot be empty.")
    resolved = await asyncio.gather(*[resolve_url_to_buffer(u, referer=referer) for u in urls], return_exceptions=True)

    buf = io.BytesIO()
    added = 0
    with zipfile.ZipFile(buf, mode="w", compression=zipfile.ZIP_DEFLATED) as zf:
        for idx, item in enumerate(resolved):
            if isinstance(item, Exception) or not isinstance(item, dict) or not item.get("data"):
                continue
            mime = str(item.get("content_type") or item.get("contentType") or "image/jpeg").lower()
            ext = "png" if "png" in mime else ("webp" if "webp" in mime else "jpg")
            zf.writestr(f"panel_{idx + 1:03d}.{ext}", item["data"])
            added += 1
    if added == 0:
        raise ValueError("Could not download any images to include in ZIP archive.")
    return buf.getvalue()
