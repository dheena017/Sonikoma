"""
server/features/audio/router/voice.py
─────────────────────────────────────────────────────────────────────────────
Layer 1 Voiceover & Layer 0 Capability Telemetry Routes (/api/v1/audio/*).
─────────────────────────────────────────────────────────────────────────────
"""

import os
import shutil
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from ai_engine.providers.cloud_audio import CloudAudioClient
from ai_engine.providers.edge_tts import EDGE_TTS_AVAILABLE
from ai_engine.providers.kokoro import (
    KOKORO_AVAILABLE,
    KokoroClient,
    are_kokoro_models_downloaded,
    get_kokoro_model_dir,
)
from features.audio.mastering import DEEPFILTER_AVAILABLE, PEDALBOARD_AVAILABLE
from features.audio.schemas import (
    BatchPanelVoiceRequest,
    VoicePreviewRequest,
    VoiceSynthesizeRequest,
)
from features.audio.voiceover import (
    get_unified_voices,
    preview_studio_voice,
    synthesize_batch_panels,
    synthesize_speech_track,
)

router = APIRouter()


@router.get("/status", summary="Get 6-layer audio studio readiness & model status")
async def get_audio_studio_status():
    ffmpeg_ok = shutil.which("ffmpeg") is not None
    cloud_status = CloudAudioClient.get_status()
    return {
        "success": True,
        "layers": {
            "layer_1_voiceover": {
                "kokoro_installed": KOKORO_AVAILABLE,
                "kokoro_models_downloaded": are_kokoro_models_downloaded(),
                "kokoro_ready": KokoroClient.is_ready(),
                "kokoro_model_dir": get_kokoro_model_dir(),
                "edge_tts_ready": EDGE_TTS_AVAILABLE,
                "license": "Apache-2.0 (Kokoro-82M) + Edge-TTS Tamil/Fallback",
            },
            "layer_2_acting": {
                "local_pacing_ready": ffmpeg_ok,
                "cloud_adapters": cloud_status["adapters"],
            },
            "layer_3_mastering": {
                "pedalboard_ready": PEDALBOARD_AVAILABLE,
                "deepfilternet3_installed": DEEPFILTER_AVAILABLE,
                "ffmpeg_loudnorm_ready": ffmpeg_ok,
            },
            "layer_4_sfx": {
                "procedural_sfx_ready": True,
                "freesound_configured": bool(os.getenv("FREESOUND_API_KEY")),
            },
            "layer_5_bgm": {
                "upload_import_ready": ffmpeg_ok,
                "cloud_music_configured": any(
                    a["configured"]
                    for k, a in cloud_status["adapters"].items()
                    if k in ("ace-step-1.5", "diffrhythm-2")
                ),
            },
            "layer_6_mixing": {
                "ffmpeg_ready": ffmpeg_ok,
                "formats": ["wav", "aac", "mp3", "opus"],
                "target_lufs": -14.0,
            },
        },
    }


@router.get("/voices", summary="List Kokoro-82M and Edge-TTS studio voices")
async def list_studio_voices(
    provider: Optional[str] = Query(None, description="kokoro | edge_tts | all"),
    language: Optional[str] = Query(None, description="Filter by language e.g. 'en', 'ta', 'ja'"),
    gender: Optional[str] = Query(None, description="male | female"),
):
    voices = get_unified_voices(provider=provider, language=language, gender=gender)
    return {"success": True, "count": len(voices), "voices": voices}


@router.post("/models/download", summary="Download Kokoro-82M int8 ONNX and voices bin")
async def download_kokoro_models_endpoint(force: bool = False):
    try:
        return await KokoroClient.download_models(force=force)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Kokoro download failed: {exc}")


@router.post("/voice/synthesize", summary="Synthesize WAV voiceover track (Layer 1 + optional Layer 2 & 3)")
async def synthesize_voice_endpoint(body: VoiceSynthesizeRequest):
    try:
        return await synthesize_speech_track(
            text=body.text,
            voice=body.voice,
            engine=body.engine,
            language=body.language,
            speed=body.speed,
            emotion=body.emotion or "normal",
            pacing_mode=body.pacing_mode,
            reveal_pause_sec=body.reveal_pause_sec,
            auto_master=body.auto_master,
            mastering_preset=body.mastering_preset.value,
            denoise=body.denoise,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@router.post("/voice/batch", summary="Batch synthesize WAV voiceovers for storyboard panels")
async def synthesize_batch_endpoint(body: BatchPanelVoiceRequest):
    try:
        items = await synthesize_batch_panels(
            panels=[p.model_dump() for p in body.panels],
            voice=body.voice,
            engine=body.engine,
            speed=body.speed,
            pacing_mode=body.pacing_mode,
            auto_master=body.auto_master,
            mastering_preset=body.mastering_preset.value,
            generate_dialogue=body.generate_dialogue,
            generate_narrative=body.generate_narrative,
        )
        return {"success": True, "count": len(items), "panels": items, "results": items}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@router.post("/voice/preview", summary="Preview audition sample for any Kokoro or Edge-TTS voice")
async def preview_voice_endpoint(body: VoicePreviewRequest):
    try:
        return await preview_studio_voice(voice=body.voice, engine=body.engine, text=body.text)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
