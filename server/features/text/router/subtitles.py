"""Layer 5 Subtitles (.srt / .ass Karaoke) & FFmpeg Hardsub Burn-In Routes."""

from fastapi import APIRouter, HTTPException

from features.text.schemas import SubtitleBurnRequest, SubtitleGenerateRequest, SubtitleSyncEngine
from features.text.subtitles import (
    build_subtitle_files,
    build_zero_ram_segments,
    burn_captions_into_video,
    extract_word_timestamps,
)

router = APIRouter()


@router.post("/subtitles/generate", summary="Generate synced .srt and styled karaoke .ass captions")
async def generate_subtitles_endpoint(body: SubtitleGenerateRequest):
    try:
        if body.sync_mode == SubtitleSyncEngine.ZERO_RAM_BEAT:
            synced = await build_zero_ram_segments(
                beats=[b.model_dump() for b in body.beats],
                script_text=body.script_text,
            )
        else:
            if not body.audio_url:
                raise ValueError("audio_url is required for Groq whisper-large-v3 or faster-whisper word sync.")
            synced = await extract_word_timestamps(
                audio_url=body.audio_url,
                sync_mode=body.sync_mode.value,
                language=body.language,
            )

        files = build_subtitle_files(
            segments=synced["segments"],
            fmt=body.format,
            font_name=body.font_name,
            font_size=body.font_size,
            primary_color=body.primary_color,
            highlight_color=body.highlight_color,
            outline_color=body.outline_color,
            box_background=body.box_background,
            karaoke_highlight=body.karaoke_highlight,
            aspect_ratio=body.aspect_ratio,
        )
        return {
            **files,
            "engine": synced["engine"],
            "total_duration_sec": synced["total_duration_sec"],
            "segments": synced["segments"],
        }
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@router.post("/subtitles/burn", summary="Burn styled .ass or .srt captions into .mp4 via FFmpeg")
async def burn_subtitles_endpoint(body: SubtitleBurnRequest):
    try:
        return await burn_captions_into_video(video_url=body.video_url, subtitle_url=body.subtitle_url)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
