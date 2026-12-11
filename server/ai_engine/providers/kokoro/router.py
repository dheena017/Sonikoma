"""
server/ai_engine/providers/kokoro/router.py
─────────────────────────────────────────────────────────────────────────────
Kokoro-82M Local ONNX Provider API Routes (/api/v1/providers/kokoro/*).
─────────────────────────────────────────────────────────────────────────────
"""

import logging
import os
import uuid
from typing import Optional

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from database.config import MEDIA_AUDIO_DIR
from ai_engine.providers.kokoro.client import KOKORO_AVAILABLE, KokoroClient
from ai_engine.providers.kokoro.helpers import (
    are_kokoro_models_downloaded,
    get_kokoro_model_dir,
)
from ai_engine.providers.kokoro.types import DEFAULT_KOKORO_VOICE, KOKORO_VOICES

logger = logging.getLogger("sonikoma.api.providers.kokoro")
router = APIRouter()


class KokoroSynthesizeRequest(BaseModel):
    text: str
    voice: Optional[str] = DEFAULT_KOKORO_VOICE
    speed: float = 1.0
    lang: Optional[str] = None


@router.get("/status", summary="Check Kokoro-82M int8 local availability and model files")
async def get_kokoro_status():
    return {
        "success": True,
        "provider": "kokoro",
        "license": "Apache-2.0",
        "available": KOKORO_AVAILABLE,
        "models_downloaded": are_kokoro_models_downloaded(),
        "ready": KokoroClient.is_ready(),
        "model_dir": get_kokoro_model_dir(),
        "default_voice": DEFAULT_KOKORO_VOICE,
        "total_voices": len(KOKORO_VOICES),
    }


@router.get("/voices", summary="List Apache-2.0 Kokoro-82M local voices")
async def get_kokoro_voices(
    language: Optional[str] = Query(None),
    gender: Optional[str] = Query(None),
):
    voices = list(KOKORO_VOICES)
    if language:
        q = language.lower()
        voices = [v for v in voices if q in v["lang"].lower() or q in v["lang_code"].lower()]
    if gender:
        g = gender.lower()
        voices = [v for v in voices if v["gender"].lower() == g]
    return {"success": True, "provider": "kokoro", "count": len(voices), "voices": voices}


@router.post("/download-models", summary="Download kokoro-v1.0.int8.onnx and voices-v1.0.bin")
async def download_kokoro_models(force: bool = False):
    try:
        return await KokoroClient.download_models(force=force)
    except Exception as exc:
        logger.error(f"[Kokoro Download] Failed: {exc}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Model download failed: {exc}")


@router.post("/synthesize", summary="Synthesize WAV speech locally via Kokoro-82M int8")
async def kokoro_synthesize(body: KokoroSynthesizeRequest):
    if not KOKORO_AVAILABLE:
        raise HTTPException(status_code=503, detail="kokoro-onnx is not installed.")
    if not body.text or not body.text.strip():
        raise HTTPException(status_code=400, detail="Text cannot be empty.")

    out_dir = os.path.join(MEDIA_AUDIO_DIR, "voice")
    os.makedirs(out_dir, exist_ok=True)
    filename = f"kokoro_{uuid.uuid4().hex[:12]}.wav"
    out_path = os.path.join(out_dir, filename)

    try:
        wav_bytes, duration, sr = await KokoroClient.synthesize(
            text=body.text.strip(),
            voice=body.voice or DEFAULT_KOKORO_VOICE,
            speed=body.speed,
            lang=body.lang,
            output_path=out_path,
        )
        audio_url = f"/media/audio/voice/{filename}"
        return {
            "success": True,
            "provider": "kokoro",
            "voice": body.voice or DEFAULT_KOKORO_VOICE,
            "format": "wav",
            "sample_rate": sr,
            "duration": duration,
            "url": audio_url,
            "audio_url": audio_url,
            "bytes_length": len(wav_bytes),
        }
    except Exception as exc:
        logger.error(f"[Kokoro Synthesize] Error: {exc}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(exc))
