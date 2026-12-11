"""
server/features/audio/router/acting.py
─────────────────────────────────────────────────────────────────────────────
Layer 2 Acting, Emotion & Programmatic Pacing Routes (/api/v1/audio/acting/*).
─────────────────────────────────────────────────────────────────────────────
"""

from fastapi import APIRouter, HTTPException

from features.audio.acting import apply_programmatic_pacing, edit_cloud_acting
from features.audio.schemas import ActingEditRequest, PacingScriptRequest
from features.audio.utils.media_paths import path_to_media_url
from features.audio.utils.waveform import extract_waveform_peaks
from features.audio.voiceover.synthesizer import _synthesize_raw_segment
from features.audio.voiceover.voice_catalog import resolve_voice_and_engine

router = APIRouter()


@router.post("/acting/pace", summary="Apply Layer 2 local programmatic beat pacing and silence gaps")
async def pace_script_endpoint(body: PacingScriptRequest):
    try:
        resolved_engine, resolved_voice = resolve_voice_and_engine(
            voice=body.voice, engine=body.engine
        )
        res = await apply_programmatic_pacing(
            script_text=body.text,
            synth_beat_fn=lambda txt, spd: _synthesize_raw_segment(txt, resolved_engine, resolved_voice, spd),
            default_emotion=body.default_emotion,
            reveal_pause_sec=body.reveal_pause_sec,
            tension_speed=body.tension_speed,
            fight_speed=body.fight_speed,
        )
        wave = await extract_waveform_peaks(res["file_path"])
        return {
            **res,
            "engine": resolved_engine,
            "voice": resolved_voice,
            "audio_url": path_to_media_url(res["file_path"]),
            "peaks": wave["peaks"],
        }
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@router.post("/acting/edit", summary="Dispatch Cloud GPU emotion editing (Step-Audio-EditX / Qwen3-TTS / Fish Drama 3)")
async def cloud_acting_edit_endpoint(body: ActingEditRequest):
    try:
        return await edit_cloud_acting(
            adapter=body.adapter,
            source_audio_url=body.source_audio_url,
            text=body.text,
            emotion=body.emotion,
            speakers=body.speakers,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=412, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
