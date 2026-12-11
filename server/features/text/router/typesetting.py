"""Layer 4 Speech-Bubble Cleaning & Pillow Comic Typesetting Routes."""

from fastapi import APIRouter, HTTPException

from features.text.schemas import BubbleTypesetRequest
from features.text.typesetting import clean_and_typeset_panel, GOOGLE_FONT_URLS, resolve_font_path
from features.text.utils.media_paths import load_image_bytes

router = APIRouter()


@router.get("/typeset/fonts", summary="List comic fonts available for Pillow bubble typesetting")
async def list_typeset_fonts():
    fonts = [
        {"id": "comicbd", "label": "Comic Sans Bold (Built-in)", "available": bool(resolve_font_path("comicbd"))},
        {"id": "impact", "label": "Impact Bold (SFX / Shouting)", "available": bool(resolve_font_path("impact"))},
        {"id": "arialbd", "label": "Arial Bold (Clean Webtoon)", "available": bool(resolve_font_path("arialbd"))},
        {"id": "bangers", "label": "Bangers (Google OFL Comic)", "available": bool(resolve_font_path("bangers")), "url": GOOGLE_FONT_URLS["bangers"]},
        {"id": "comic_neue", "label": "Comic Neue Bold (Google OFL)", "available": bool(resolve_font_path("comic_neue")), "url": GOOGLE_FONT_URLS["comic_neue"]},
    ]
    return {"success": True, "fonts": fonts}


@router.post("/typeset", summary="Clean original bubbles (solid fill / OpenCV inpaint) and render wrapped translated text")
async def typeset_panel_endpoint(body: BubbleTypesetRequest):
    try:
        img_bytes = await load_image_bytes(body.image_url, body.image_base64)
        return await clean_and_typeset_panel(
            image_bytes=img_bytes,
            boxes=[b.model_dump() for b in body.boxes],
            translated_lines=body.translated_lines,
            font_name=body.font_name,
            max_font_size=body.max_font_size,
            min_font_size=body.min_font_size,
            padding_px=body.padding_px,
            dilation_px=body.dilation_px,
            inpaint_radius=body.inpaint_radius,
            clean_only=body.clean_only,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
