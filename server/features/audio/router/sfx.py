"""
server/features/audio/router/sfx.py
─────────────────────────────────────────────────────────────────────────────
Layer 4 SFX & Foley Library, Freesound Search, Upload & Generation Routes.
─────────────────────────────────────────────────────────────────────────────
"""

import os
from typing import Optional

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from features.audio.schemas import (
    SfxGenerateRequest,
    SfxImportUrlRequest,
    SfxSearchRequest,
)
from features.audio.sfx import (
    generate_cloud_sfx,
    generate_procedural_sfx,
    import_sfx_from_url,
    list_sfx_library,
    register_sfx_file,
    search_sfx_sources,
)
from features.audio.utils.media_paths import allocate_audio_file

router = APIRouter()


@router.get("/sfx/library", summary="List cached/imported SFX clips with license metadata")
async def get_sfx_library_endpoint():
    items = list_sfx_library()
    return {"success": True, "count": len(items), "items": items}


@router.post("/sfx/search", summary="Search Freesound API v2 (CC0) & get Pixabay SFX browser link")
async def search_sfx_endpoint(body: SfxSearchRequest):
    try:
        return await search_sfx_sources(
            query=body.query,
            cc0_only=body.cc0_only,
            page_size=body.page_size,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@router.post("/sfx/import", summary="Import Freesound preview or remote SFX URL into WAV library")
async def import_sfx_endpoint(body: SfxImportUrlRequest):
    try:
        item = await import_sfx_from_url(
            name=body.name,
            url=body.url,
            source=body.source,
            license_name=body.license,
            author=body.author,
            tags=body.tags,
        )
        return {"success": True, "item": item}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@router.post("/sfx/upload", summary="Upload local SFX audio (e.g. Pixabay/Audo download) into WAV library")
async def upload_sfx_endpoint(
    file: UploadFile = File(...),
    name: Optional[str] = Form(None),
    source: str = Form("pixabay"),
    license: str = Form("Pixabay Content License (No Attribution)"),
    author: Optional[str] = Form(None),
):
    ext = os.path.splitext(file.filename or "sfx.mp3")[1].lstrip(".") or "mp3"
    tmp_path, _ = allocate_audio_file("previews", prefix="up_sfx", ext=ext)
    content = await file.read()
    with open(tmp_path, "wb") as f:
        f.write(content)
    try:
        item = await register_sfx_file(
            tmp_path,
            name=name or (file.filename or "Custom SFX"),
            source=source,
            license_name=license,
            author=author,
            tags=[source, "sfx"],
        )
        return {"success": True, "item": item}
    finally:
        if os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except OSError:
                pass


@router.post("/sfx/generate", summary="Generate SFX via local CPU synth or Meta AudioCraft Cloud GPU")
async def generate_sfx_endpoint(body: SfxGenerateRequest):
    try:
        if body.engine == "audiocraft":
            item = await generate_cloud_sfx(prompt=body.prompt, duration_sec=body.duration_sec)
        else:
            item = await generate_procedural_sfx(
                prompt=body.prompt, preset=body.preset, duration_sec=body.duration_sec
            )
        return {"success": True, "item": item}
    except RuntimeError as exc:
        raise HTTPException(status_code=412, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
