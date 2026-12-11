"""
server/ai_engine/providers/cloud_audio/__init__.py
─────────────────────────────────────────────────────────────────────────────
Cloud GPU acting, SFX, and BGM adapter provider package.
─────────────────────────────────────────────────────────────────────────────
"""

from ai_engine.providers.cloud_audio.types import CLOUD_AUDIO_ENDPOINTS
from ai_engine.providers.cloud_audio.client import CloudAudioClient

__all__ = ["CLOUD_AUDIO_ENDPOINTS", "CloudAudioClient"]
