"""
server/features/audio/router/__init__.py
─────────────────────────────────────────────────────────────────────────────
Assembles all 6-layer audio production routers into `/api/v1/audio`.
─────────────────────────────────────────────────────────────────────────────
"""

from fastapi import APIRouter

from features.audio.router.acting import router as acting_router
from features.audio.router.bgm import router as bgm_router
from features.audio.router.mastering import router as mastering_router
from features.audio.router.mixing import router as mixing_router
from features.audio.router.settings import router as settings_router
from features.audio.router.sfx import router as sfx_router
from features.audio.router.voice import router as voice_router

audio_router = APIRouter(tags=["09. 6-Layer Audio Studio"])
audio_router.include_router(voice_router)
audio_router.include_router(acting_router)
audio_router.include_router(mastering_router)
audio_router.include_router(sfx_router)
audio_router.include_router(bgm_router)
audio_router.include_router(mixing_router)
audio_router.include_router(settings_router)

router = audio_router

__all__ = ["audio_router", "router"]
