"""
server/features/audio/router/mixing.py
─────────────────────────────────────────────────────────────────────────────
Layer 6 Multi-Track FFmpeg Mixing, sidechaincompress Ducking & Timing Routes.
─────────────────────────────────────────────────────────────────────────────
"""

from fastapi import APIRouter, HTTPException

from features.audio.mixing import align_dialogue_waveform_timing, mix_multitrack_studio
from features.audio.schemas import MultiTrackMixRequest, TimingAlignRequest

router = APIRouter()


@router.post("/mix", summary="Layer Voiceover + timed SFX + sidechain-ducked BGM and export (.wav/.aac/.mp3/.opus)")
async def mix_tracks_endpoint(body: MultiTrackMixRequest):
    try:
        return await mix_multitrack_studio(
            voice_source=body.voice_url,
            sfx_cues=[c.model_dump() for c in body.sfx_cues],
            bgm_source=body.bgm_url,
            bgm_level_db=body.bgm_level_db,
            ducking_enabled=body.ducking_enabled,
            ducking_db=body.ducking_db,
            normalize_lufs_flag=body.normalize_lufs,
            target_lufs=body.target_lufs,
            export_format=body.export_format.value,
            bgm_source_tag=body.bgm_source,
            bgm_title=body.bgm_title,
        )
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@router.post("/sync/waveform-timing", summary="Extract RMS peaks and proportional dialogue timing (No ASR)")
async def waveform_timing_endpoint(body: TimingAlignRequest):
    try:
        return await align_dialogue_waveform_timing(
            audio_source=body.audio_url,
            dialogue_lines=body.dialogue_lines,
        )
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
