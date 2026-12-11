"""
server/features/text/ocr/rapidocr_engine.py
─────────────────────────────────────────────────────────────────────────────
Layer 1 Offline Low-RAM Comic OCR Engine:
- Primary: rapidocr-onnxruntime (~100-250 MB RAM, ONNX Runtime CPU, no heavy torch/paddle)
- Secondary: pytesseract (ultra-light CPU for clean horizontal blocks)
- Sorts extracted text blocks in proper reading order (webtoon vertical / manga RTL / comic LTR)
─────────────────────────────────────────────────────────────────────────────
"""

import asyncio
import io
import logging
from typing import Any, Dict, List

import numpy as np
from PIL import Image

logger = logging.getLogger("sonikoma.features.text.ocr.rapidocr")

_rapidocr_instance: Any = None


def _get_rapidocr():
    global _rapidocr_instance
    if _rapidocr_instance is None:
        from rapidocr_onnxruntime import RapidOCR
        _rapidocr_instance = RapidOCR()
    return _rapidocr_instance


def _sort_blocks(blocks: List[Dict[str, Any]], direction: str) -> List[Dict[str, Any]]:
    if direction == "manga_rtl":
        # Group rows in ~60px bands top-to-bottom, then right-to-left
        return sorted(blocks, key=lambda b: (round(b["y"] / 60), -(b["x"] + b["width"])))
    if direction == "comic_ltr":
        return sorted(blocks, key=lambda b: (round(b["y"] / 60), b["x"]))
    # Default vertical_webtoon: strict top-to-bottom with slight left-to-right tie-break
    return sorted(blocks, key=lambda b: (b["y"] // 24, b["x"]))


def _run_rapidocr_sync(
    image_bytes: bytes,
    min_confidence: float = 0.35,
    filter_sfx: bool = True,
    reading_direction: str = "vertical_webtoon",
) -> Dict[str, Any]:
    pil_im = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    img_np = np.array(pil_im)
    img_h, img_w = img_np.shape[:2]

    engine = _get_rapidocr()
    result, elapsed = engine(img_np)
    blocks: List[Dict[str, Any]] = []

    if result:
        for item in result:
            # item = [quad_points, text, confidence]
            if not item or len(item) < 3:
                continue
            quad, raw_txt, conf = item[0], str(item[1] or "").strip(), float(item[2] or 0.0)
            if not raw_txt or conf < min_confidence:
                continue

            xs = [float(p[0]) for p in quad]
            ys = [float(p[1]) for p in quad]
            x1, y1 = max(0, int(min(xs))), max(0, int(min(ys)))
            x2, y2 = min(img_w, int(max(xs))), min(img_h, int(max(ys)))
            bw, bh = max(1, x2 - x1), max(1, y2 - y1)

            if filter_sfx and len(raw_txt) <= 2 and bw < 18 and bh < 18:
                continue

            blocks.append({
                "text": raw_txt,
                "confidence": round(conf, 3),
                "x": x1,
                "y": y1,
                "width": bw,
                "height": bh,
                "kind": "dialogue",
            })

    ordered = _sort_blocks(blocks, reading_direction)
    for idx, b in enumerate(ordered):
        b["order"] = idx + 1

    return {
        "success": True,
        "engine": "rapidocr-onnxruntime",
        "image_width": img_w,
        "image_height": img_h,
        "blocks": ordered,
        "combined_text": "\n".join(b["text"] for b in ordered),
        "elapsed": elapsed if isinstance(elapsed, (int, float)) else None,
    }


def _run_tesseract_sync(
    image_bytes: bytes,
    min_confidence: float = 0.30,
    reading_direction: str = "vertical_webtoon",
) -> Dict[str, Any]:
    import pytesseract

    pil_im = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    img_w, img_h = pil_im.size
    data = pytesseract.image_to_data(pil_im, output_type=pytesseract.Output.DICT)
    lines_map: Dict[tuple, Dict[str, Any]] = {}

    n = len(data.get("text", []))
    for i in range(n):
        txt = str(data["text"][i] or "").strip()
        try:
            conf = float(data["conf"][i]) / 100.0
        except Exception:
            conf = 0.0
        if not txt or conf < min_confidence:
            continue
        key = (data["block_num"][i], data["par_num"][i], data["line_num"][i])
        x, y, bw, bh = int(data["left"][i]), int(data["top"][i]), int(data["width"][i]), int(data["height"][i])
        if key not in lines_map:
            lines_map[key] = {
                "words": [txt],
                "confs": [conf],
                "x1": x,
                "y1": y,
                "x2": x + bw,
                "y2": y + bh,
            }
        else:
            e = lines_map[key]
            e["words"].append(txt)
            e["confs"].append(conf)
            e["x1"] = min(e["x1"], x)
            e["y1"] = min(e["y1"], y)
            e["x2"] = max(e["x2"], x + bw)
            e["y2"] = max(e["y2"], y + bh)

    blocks = []
    for entry in lines_map.values():
        blocks.append({
            "text": " ".join(entry["words"]),
            "confidence": round(sum(entry["confs"]) / len(entry["confs"]), 3),
            "x": entry["x1"],
            "y": entry["y1"],
            "width": max(1, entry["x2"] - entry["x1"]),
            "height": max(1, entry["y2"] - entry["y1"]),
            "kind": "dialogue",
        })

    ordered = _sort_blocks(blocks, reading_direction)
    for idx, b in enumerate(ordered):
        b["order"] = idx + 1

    return {
        "success": True,
        "engine": "tesseract-ocr",
        "image_width": img_w,
        "image_height": img_h,
        "blocks": ordered,
        "combined_text": "\n".join(b["text"] for b in ordered),
    }


async def extract_panel_text_local(
    image_bytes: bytes,
    engine: str = "rapidocr-onnxruntime",
    min_confidence: float = 0.35,
    filter_sfx: bool = True,
    reading_direction: str = "vertical_webtoon",
) -> Dict[str, Any]:
    """Run offline CPU OCR via RapidOCR ONNX (default) or Tesseract."""
    if engine == "tesseract-ocr":
        return await asyncio.to_thread(
            _run_tesseract_sync, image_bytes, min_confidence, reading_direction
        )
    return await asyncio.to_thread(
        _run_rapidocr_sync, image_bytes, min_confidence, filter_sfx, reading_direction
    )
