"""Layer 6 Packaging & Metadata Routes (Titles <=60 chars, Thumbnail Text, Chapters)."""

from fastapi import APIRouter, HTTPException

from features.text.metadata import generate_packaging_metadata
from features.text.schemas import MetadataPackageRequest

router = APIRouter()


@router.post("/metadata/package", summary="Generate mobile-safe <=60c titles, 2-4 word thumbnail text & chapter markers")
async def package_metadata_endpoint(body: MetadataPackageRequest):
    try:
        return await generate_packaging_metadata(
            title=body.title,
            genre=body.genre,
            script_text=body.script_text,
            beat_cursors=body.beat_cursors,
            credits=body.credits,
            is_short=body.is_short,
            use_ai=body.use_ai,
            model=body.model,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
