"""Layer 2 Translation & Persistent Series Glossary Routes (/api/v1/text/*)."""

from fastapi import APIRouter, HTTPException

from features.text.schemas import GlossaryPayload, GlossaryTranslateRequest
from features.text.translation import (
    list_glossaries,
    load_glossary,
    save_glossary,
    translate_with_glossary,
)

router = APIRouter()


@router.get("/glossaries", summary="List all saved persistent series glossaries")
async def list_glossaries_endpoint():
    return {"success": True, "glossaries": list_glossaries()}


@router.get("/glossary/{series_id}", summary="Get persistent JSON glossary for a series")
async def get_glossary_endpoint(series_id: str):
    return {"success": True, **load_glossary(series_id)}


@router.put("/glossary/{series_id}", summary="Save character names, locations, power ranks & pronouns for a series")
async def put_glossary_endpoint(series_id: str, body: GlossaryPayload):
    saved = save_glossary(
        series_id=series_id,
        character_names=body.character_names,
        locations=body.locations,
        power_ranks=body.power_ranks,
        pronouns=body.pronouns,
        custom_terms=body.custom_terms,
    )
    return {"success": True, **saved}


@router.post("/translate", summary="Translate dialogue/chapters with locked series glossary")
async def translate_glossary_endpoint(body: GlossaryTranslateRequest):
    try:
        return await translate_with_glossary(
            text=body.text,
            lines=body.lines,
            target_lang=body.target_lang,
            source_lang=body.source_lang,
            tone=body.tone,
            series_id=body.series_id,
            story_context=body.story_context,
            model=body.model,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc))
