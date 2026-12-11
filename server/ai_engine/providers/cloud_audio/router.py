"""
server/ai_engine/providers/cloud_audio/router.py
─────────────────────────────────────────────────────────────────────────────
Status & diagnostic routes for optional Cloud GPU audio adapters.
─────────────────────────────────────────────────────────────────────────────
"""

from fastapi import APIRouter
from ai_engine.providers.cloud_audio.client import CloudAudioClient

router = APIRouter()


@router.get("/status", summary="Get Cloud GPU acting/SFX/BGM adapter configuration status")
async def get_cloud_audio_status():
    return CloudAudioClient.get_status()
