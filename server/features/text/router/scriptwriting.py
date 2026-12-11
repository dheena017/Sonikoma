"""Layer 3 Recap Scriptwriting, Audio Director Tags & Punctuation Shaping Routes."""

from fastapi import APIRouter, HTTPException

from features.text.schemas import ScriptGenerateRequest, ScriptShapeRequest
from features.text.scriptwriting import generate_recap_script, parse_script_timeline

router = APIRouter()


@router.post("/script/generate", summary="Generate high-retention recap narration with [scene:*] and [pause:*] tags")
async def generate_script_endpoint(body: ScriptGenerateRequest):
    try:
        return await generate_recap_script(
            title=body.title,
            genre=body.genre,
            panels=[p.model_dump() for p in body.panels],
            series_id=body.series_id,
            style=body.style,
            target_words_per_beat=body.target_words_per_beat,
            include_director_tags=body.include_director_tags,
            shape_for_tts=body.shape_for_tts,
            use_ai=body.use_ai,
            model=body.model,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@router.post("/script/shape", summary="Shape script punctuation/abbreviations for Kokoro-82M and compute beat cursors")
async def shape_script_endpoint(body: ScriptShapeRequest):
    try:
        return parse_script_timeline(
            script=body.script,
            max_words_per_beat=body.max_words_per_beat,
            words_per_second=body.words_per_second,
        )
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))
