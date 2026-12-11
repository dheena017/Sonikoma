"""Layer 0 Telemetry & Layer 1 OCR Extraction Routes (/api/v1/text/*)."""

import importlib.util
import os
import shutil

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from ai_engine.providers.groq import GroqClient
from features.text.ocr import extract_panel_text_local, extract_panel_text_vision
from features.text.schemas import OcrEngineChoice, OcrExtractRequest
from features.text.typesetting.font_manager import resolve_font_path
from features.text.utils.media_paths import load_image_bytes

router = APIRouter()


@router.get("/status", summary="Get 6-layer text processing studio readiness")
async def get_text_studio_status():
    rapid_ok = importlib.util.find_spec("rapidocr_onnxruntime") is not None
    tess_ok = importlib.util.find_spec("pytesseract") is not None
    pysubs_ok = importlib.util.find_spec("pysubs2") is not None
    fw_ok = importlib.util.find_spec("faster_whisper") is not None
    ffmpeg_ok = shutil.which("ffmpeg") is not None
    font_path = resolve_font_path("comicbd")

    return {
        "success": True,
        "layers": {
            "layer_1_ocr": {
                "rapidocr_ready": rapid_ok,
                "tesseract_ready": tess_ok,
                "gemini_vision_configured": bool(os.getenv("GEMINI_API_KEY")),
                "zai_vision_configured": bool(os.getenv("ZAI_API_KEY")),
                "ram_budget": "~100-250 MB (ONNX Runtime CPU) or 0 MB (Cloud Vision)",
            },
            "layer_2_translation": {
                "glossary_persistence_ready": True,
                "gemini_configured": bool(os.getenv("GEMINI_API_KEY")),
                "groq_configured": bool(GroqClient.get_api_key()),
                "mistral_configured": bool(os.getenv("MISTRAL_API_KEY")),
                "openrouter_configured": bool(os.getenv("OPENROUTER_API_KEY")),
            },
            "layer_3_scriptwriting": {
                "local_shaper_ready": True,
                "director_tags": [
                    "[scene:suspense]",
                    "[scene:narrator]",
                    "[scene:action]",
                    "[scene:flashback]",
                    "[scene:whisper]",
                    "[pause:0.6]",
                ],
            },
            "layer_4_typesetting": {
                "opencv_pillow_ready": True,
                "rapidocr_boxes_ready": rapid_ok,
                "default_font_ready": bool(font_path),
            },
            "layer_5_subtitles": {
                "zero_ram_beat_sync_ready": pysubs_ok,
                "pysubs2_ass_ready": pysubs_ok,
                "groq_whisper_large_v3_configured": bool(GroqClient.get_api_key()),
                "faster_whisper_installed": fw_ok,
                "ffmpeg_burnin_ready": ffmpeg_ok,
            },
            "layer_6_metadata": {
                "chapter_cursor_packager_ready": True,
                "max_mobile_title_chars": 60,
            },
        },
    }


@router.post("/ocr/extract", summary="Extract ordered comic panel text via RapidOCR ONNX, Tesseract, or Vision LLM")
async def ocr_extract_endpoint(body: OcrExtractRequest):
    try:
        img_bytes = await load_image_bytes(body.image_url, body.image_base64)
        choice = body.engine
        if choice == OcrEngineChoice.GEMINI_VISION or choice == OcrEngineChoice.ZAI_VISION or (
            choice == OcrEngineChoice.AUTO and body.model and ("gemini" in body.model.lower() or "glm" in body.model.lower())
        ):
            model = body.model or ("glm-4.6v-flash" if choice == OcrEngineChoice.ZAI_VISION else "gemini-2.5-flash")
            return await extract_panel_text_vision(
                img_bytes,
                model=model,
                reading_direction=body.reading_direction,
            )

        local_engine = "tesseract-ocr" if choice == OcrEngineChoice.TESSERACT else "rapidocr-onnxruntime"
        return await extract_panel_text_local(
            img_bytes,
            engine=local_engine,
            min_confidence=body.min_confidence,
            filter_sfx=body.filter_sfx,
            reading_direction=body.reading_direction,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@router.post("/ocr/upload", summary="Upload local panel image file and run OCR extraction")
async def ocr_upload_endpoint(
    file: UploadFile = File(...),
    engine: OcrEngineChoice = Form(OcrEngineChoice.RAPIDOCR),
    reading_direction: str = Form("vertical_webtoon"),
    min_confidence: float = Form(0.35),
):
    try:
        img_bytes = await file.read()
        if not img_bytes:
            raise HTTPException(status_code=400, detail="Uploaded image file is empty.")
        if engine in (OcrEngineChoice.GEMINI_VISION, OcrEngineChoice.ZAI_VISION):
            model = "glm-4.6v-flash" if engine == OcrEngineChoice.ZAI_VISION else "gemini-2.5-flash"
            return await extract_panel_text_vision(img_bytes, model=model, reading_direction=reading_direction)
        local_engine = "tesseract-ocr" if engine == OcrEngineChoice.TESSERACT else "rapidocr-onnxruntime"
        return await extract_panel_text_local(
            img_bytes,
            engine=local_engine,
            min_confidence=min_confidence,
            reading_direction=reading_direction,
        )
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
