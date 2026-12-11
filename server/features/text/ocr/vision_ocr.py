"""
server/features/text/ocr/vision_ocr.py
─────────────────────────────────────────────────────────────────────────────
Layer 1 Zero-RAM Multimodal Vision OCR:
Routes panel image bytes to Gemini Flash or Z.ai GLM-4.6V-Flash to extract
bubbles in natural reading order, separate narration from SFX, and ignore art.
─────────────────────────────────────────────────────────────────────────────
"""

import io
from typing import Any, Dict, Optional

from PIL import Image

from features.text.utils.llm_helper import run_text_llm


async def extract_panel_text_vision(
    image_bytes: bytes,
    model: Optional[str] = None,
    reading_direction: str = "vertical_webtoon",
) -> Dict[str, Any]:
    im = Image.open(io.BytesIO(image_bytes))
    img_w, img_h = im.size

    prompt = (
        f"Extract all comic panel text in {reading_direction} reading order.\n"
        "Separate spoken speech bubbles from narration caption boxes, and omit decorative background lines.\n"
        "Return STRICT JSON ONLY:\n"
        '{"blocks": [{"text": "...", "kind": "dialogue|narration|sfx", "speaker": "Character|Narrator"}], '
        '"combined_text": "All spoken dialogue and captions joined with newlines"}'
    )

    chosen_model = model or "gemini-2.5-flash"
    res = await run_text_llm(
        capability="ocr_extraction",
        prompt=prompt,
        requested_model=chosen_model,
        image_bytes=image_bytes,
    )
    if not res["success"]:
        raise RuntimeError(res.get("error") or f"Vision OCR failed for model '{chosen_model}'.")

    parsed = res.get("json") if isinstance(res.get("json"), dict) else {}
    blocks = parsed.get("blocks") if isinstance(parsed.get("blocks"), list) else []
    normalized = []
    for idx, b in enumerate(blocks):
        if isinstance(b, dict) and str(b.get("text") or "").strip():
            normalized.append({
                "order": idx + 1,
                "text": str(b["text"]).strip(),
                "kind": str(b.get("kind") or "dialogue").lower(),
                "speaker": str(b.get("speaker") or "Narrator"),
                "confidence": 0.95,
            })

    combined = str(parsed.get("combined_text") or "").strip()
    if not combined:
        combined = "\n".join(item["text"] for item in normalized) if normalized else res["text"].strip()

    return {
        "success": True,
        "engine": f"{res['provider']}:{res['model']}",
        "image_width": img_w,
        "image_height": img_h,
        "blocks": normalized,
        "combined_text": combined,
    }
