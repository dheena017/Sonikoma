"""
server/features/workspace/router/images.py
─────────────────────────────────────────────────────────────────────────────
Workspace Image & Panel Processing Routers:
- images_router        (/api/v1/images): cached assets, edit/undo, merge, crop, bubble clean, zip
- panels_detect_router (/api/v1/panels/detect): small-panels, long-panels, batch detection
─────────────────────────────────────────────────────────────────────────────
"""

import logging
from typing import Any, Awaitable, Callable, Dict
from fastapi import APIRouter, Body, HTTPException, Response

from app.core.cache import edit_history
from features.workspace.services.image_ops_service import (
    apply_image_edits_service,
    crop_long_panels_service,
    crop_small_panels_service,
    detect_crop_type_service,
    detect_long_panels_service,
    detect_panels_batch_service,
    detect_small_panels_service,
    get_cached_asset,
    merge_images_service,
    package_zip_archive_service,
    remove_speech_bubbles_batch_service,
    remove_speech_bubbles_service,
)

logger = logging.getLogger("sonikoma.features.workspace.images")

images_router = APIRouter(tags=["08. Image Processing & Caching"])
panels_detect_router = APIRouter(tags=["08. Panel Detection"])


async def _run_service(
    fn: Callable[[Dict[str, Any]], Awaitable[Any]],
    body: Dict[str, Any],
    label: str,
) -> Any:
    try:
        return await fn(body)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        logger.error(f"{label} failed: {exc}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(exc))


@images_router.get("/cached/{cache_id:path}", summary="Serve cached workspace image or audio bytes")
async def get_cached_image_endpoint(cache_id: str):
    entry = get_cached_asset(cache_id)
    if not entry:
        raise HTTPException(status_code=404, detail=f"Cached asset '{cache_id}' not found.")
    return Response(
        content=entry["data"],
        media_type=entry.get("content_type") or "application/octet-stream",
        headers={"Cache-Control": "public, max-age=86400"},
    )


@images_router.post("/edit", summary="Edit, rotate, flip, crop, and auto-trim a panel")
@images_router.post("/crop", include_in_schema=False)
async def edit_image_endpoint(body: Dict[str, Any] = Body(...)):
    return await _run_service(apply_image_edits_service, body, "[ImagesAPI] Edit")


@images_router.post("/undo-edit", summary="Undo last panel edit using session history")
@images_router.post("/undo-crop", include_in_schema=False)
async def undo_image_edit_endpoint(body: Dict[str, Any] = Body(...)):
    prev = edit_history.get(body.get("url") or "")
    if not prev:
        raise HTTPException(status_code=404, detail="No previous edit state found.")
    return {"success": True, "previous_url": prev}


@images_router.post("/merge", summary="Stitch multiple comic images vertically or horizontally")
async def merge_images_endpoint(body: Dict[str, Any] = Body(...)):
    return await _run_service(merge_images_service, body, "[ImagesAPI] Merge")


@images_router.post("/crop/detect-type", summary="Classify comic strip vs page layout")
async def detect_crop_type_endpoint(body: Dict[str, Any] = Body(...)):
    return await _run_service(detect_crop_type_service, body, "[ImagesAPI] detect-type")


@images_router.post("/crop/long-panels", summary="Slice multiple panel bounding boxes from a strip")
async def crop_long_panels_endpoint(body: Dict[str, Any] = Body(...)):
    return await _run_service(crop_long_panels_service, body, "[ImagesAPI] crop/long-panels")


@images_router.post("/crop/small-panels", summary="Apply directional margin crop and auto-trim")
async def crop_small_panels_endpoint(body: Dict[str, Any] = Body(...)):
    return await _run_service(crop_small_panels_service, body, "[ImagesAPI] crop/small-panels")


@images_router.post("/remove-speech-bubbles", summary="Clean speech bubbles from a single panel")
async def remove_speech_bubbles_endpoint(body: Dict[str, Any] = Body(...)):
    return await _run_service(remove_speech_bubbles_service, body, "[ImagesAPI] remove-speech-bubbles")


@images_router.post("/remove-speech-bubbles-batch", summary="Batch clean speech bubbles across multiple panels")
async def remove_speech_bubbles_batch_endpoint(body: Dict[str, Any] = Body(...)):
    return await _run_service(
        remove_speech_bubbles_batch_service,
        body,
        "[ImagesAPI] remove-speech-bubbles-batch",
    )


@images_router.post("/download-zip", summary="Bundle image URLs into a downloadable ZIP archive")
async def download_zip_endpoint(body: Dict[str, Any] = Body(...)):
    zip_bytes = await _run_service(
        lambda b: package_zip_archive_service(b.get("urls") or [], referer=b.get("url")),
        body,
        "[ImagesAPI] download-zip",
    )
    return Response(
        content=zip_bytes,
        media_type="application/zip",
        headers={"Content-Disposition": 'attachment; filename="comic_panels_archive.zip"'},
    )


@panels_detect_router.post("/long-panels", summary="Detect panel boxes in a tall vertical webtoon strip")
@panels_detect_router.post("/ultra-long-panels", include_in_schema=False)
async def detect_long_panels_endpoint(body: Dict[str, Any] = Body(...)):
    return await _run_service(detect_long_panels_service, body, "[PanelsDetectAPI] long-panels")


@panels_detect_router.post("/small-panels", summary="Detect tight frame and panels in a single comic page")
async def detect_small_panels_endpoint(body: Dict[str, Any] = Body(...)):
    return await _run_service(detect_small_panels_service, body, "[PanelsDetectAPI] small-panels")


@panels_detect_router.post("/cv-yolo", include_in_schema=False)
async def detect_panels_cv_endpoint(body: Dict[str, Any] = Body(...)):
    async def run_cv(b: Dict[str, Any]):
        type_info = await detect_crop_type_service(b)
        if type_info.get("crop_type") == "long_panels":
            return await detect_long_panels_service(b)
        return await detect_small_panels_service(b)

    return await _run_service(run_cv, body, "[PanelsDetectAPI] cv-yolo")


@panels_detect_router.post("/batch", summary="Batch detect panel bounding boxes across multiple images")
async def detect_panels_batch_endpoint(body: Dict[str, Any] = Body(...)):
    return await _run_service(detect_panels_batch_service, body, "[PanelsDetectAPI] batch")


__all__ = ["images_router", "panels_detect_router"]
