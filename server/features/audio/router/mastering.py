"""
server/features/audio/router/mastering.py
─────────────────────────────────────────────────────────────────────────────
Layer 3 Cleanup, Pedalboard Processing & -14 LUFS Normalization Routes.
─────────────────────────────────────────────────────────────────────────────
"""

from fastapi import APIRouter, HTTPException

from features.audio.mastering import list_mastering_presets, master_audio_track
from features.audio.schemas import MasterAudioRequest

router = APIRouter()


@router.get("/master/presets", summary="List available Pedalboard mastering & scene presets")
async def get_mastering_presets():
    presets = list_mastering_presets()
    return {"success": True, "presets": presets}


@router.post("/master", summary="Denoise, master with Pedalboard EQ/Comp/Limiter, and normalize to -14 LUFS")
async def master_audio_endpoint(body: MasterAudioRequest):
    try:
        return await master_audio_track(
            audio_source=body.audio_url,
            preset=body.preset.value,
            denoise=body.denoise,
            highpass_hz=body.highpass_hz,
            low_shelf_db=body.low_shelf_db,
            presence_db=body.presence_db,
            limiter_ceiling_db=body.limiter_ceiling_db,
            target_lufs=body.target_lufs,
            normalize_loudness_flag=body.normalize_loudness,
        )
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
