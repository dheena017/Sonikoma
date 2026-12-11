"""
server/features/audio/router/bgm.py
─────────────────────────────────────────────────────────────────────────────
Layer 5 Background Music (ElevenMusic Upload, ACE-Step 1.5, DiffRhythm 2) Routes.
─────────────────────────────────────────────────────────────────────────────
"""

import os
from typing import Optional

from fastapi import APIRouter, Body, File, Form, HTTPException, UploadFile

from features.audio.bgm import (
    generate_cloud_bgm,
    list_bgm_library,
    register_bgm_file,
)
from features.audio.schemas import BgmGenerateRequest
from features.audio.utils.media_paths import allocate_audio_file, resolve_audio_path

router = APIRouter()


@router.get("/bgm/library", summary="List imported or generated BGM tracks and license credits")
async def get_bgm_library_endpoint():
    items = list_bgm_library()
    return {"success": True, "count": len(items), "items": items}


@router.post("/bgm/upload", summary="Upload BGM track (e.g. lossless ElevenMusic WAV) with commercial attribution")
async def upload_bgm_endpoint(
    file: UploadFile = File(...),
    title: Optional[str] = Form(None),
    source: str = Form("elevenmusic"),
    license: str = Form("ElevenMusic Free Commercial (Credit Required)"),
    credit_text: Optional[str] = Form(None),
    mood: Optional[str] = Form("cinematic"),
):
    ext = os.path.splitext(file.filename or "bgm.wav")[1].lstrip(".") or "wav"
    tmp_path, _ = allocate_audio_file("previews", prefix="up_bgm", ext=ext)
    content = await file.read()
    with open(tmp_path, "wb") as f:
        f.write(content)
    try:
        item = await register_bgm_file(
            tmp_path,
            title=title or (file.filename or "Background Score"),
            source=source,
            license_name=license,
            credit_text=credit_text,
            mood=mood,
        )
        return {"success": True, "item": item}
    finally:
        if os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except OSError:
                pass


@router.post("/bgm/import", summary="Import BGM track from URL or local path")
async def import_bgm_url_endpoint(body: dict = Body(...)):
    url = str(body.get("url") or "").strip()
    if not url:
        raise HTTPException(status_code=400, detail="Missing 'url' field.")
    local_raw = await resolve_audio_path(url, download_subdir="previews")
    try:
        item = await register_bgm_file(
            local_raw,
            title=str(body.get("title") or "Imported BGM"),
            source=str(body.get("source") or "elevenmusic"),
            license_name=str(body.get("license") or "ElevenMusic Free Commercial"),
            credit_text=body.get("credit_text"),
            mood=body.get("mood"),
        )
        return {"success": True, "item": item}
    finally:
        if os.path.exists(local_raw):
            try:
                os.remove(local_raw)
            except OSError:
                pass


@router.post("/bgm/generate", summary="Generate BGM via Cloud GPU (ACE-Step 1.5 MIT / DiffRhythm 2 Apache 2.0)")
async def generate_bgm_endpoint(body: BgmGenerateRequest):
    try:
        item = await generate_cloud_bgm(
            prompt=body.prompt,
            duration_sec=body.duration_sec,
            engine=body.engine,
            lyrics=body.lyrics,
        )
        return {"success": True, "item": item}
    except RuntimeError as exc:
        raise HTTPException(status_code=412, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
