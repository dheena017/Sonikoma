"""
server/features/audio/router/settings.py
─────────────────────────────────────────────────────────────────────────────
6-Layer Audio Studio Settings & Attribution Export Routes.
─────────────────────────────────────────────────────────────────────────────
"""

from fastapi import APIRouter

from features.audio.schemas import StudioSettingsModel
from features.audio.settings import (
    collect_attribution_summary,
    get_studio_settings,
    update_studio_settings,
)

router = APIRouter()


@router.get("/settings", summary="Get saved 6-layer audio studio settings")
async def get_settings_endpoint():
    settings = get_studio_settings()
    return {"success": True, "settings": settings.model_dump()}


@router.put("/settings", summary="Update 6-layer audio studio settings")
async def update_settings_endpoint(body: StudioSettingsModel):
    saved = update_studio_settings(body)
    return {"success": True, "settings": saved.model_dump()}


@router.get("/project/{project_id}/attributions", summary="Get aggregated commercial credit string for project description")
async def get_project_attributions_endpoint(project_id: str):
    summary = collect_attribution_summary()
    return {"project_id": project_id, **summary}
