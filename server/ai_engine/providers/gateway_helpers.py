"""
server/ai_engine/providers/gateway_helpers.py
─────────────────────────────────────────────────────────────────────────────
Internal helper utilities for the Unified AI Gateway.
─────────────────────────────────────────────────────────────────────────────
"""

import uuid
from typing import Dict, List, Optional

from fastapi import HTTPException

from app.core.dependencies.auth import clean_api_key
from ai_engine.providers.gateway_schemas import ChatRequest


def _resolve_key(body_key: Optional[str], user_keys: dict, provider: str) -> Optional[str]:
    """Priority: per-request body key -> user header key -> server env key."""
    return clean_api_key(body_key) or user_keys.get(provider)


def _messages_from_request(body: ChatRequest) -> List[Dict[str, str]]:
    """Normalise prompt/messages into openai-style message list."""
    if body.messages:
        return [{"role": m.role, "content": m.content} for m in body.messages]
    if body.prompt:
        msgs: List[Dict[str, str]] = []
        if body.system:
            msgs.append({"role": "system", "content": body.system})
        msgs.append({"role": "user", "content": body.prompt})
        return msgs
    raise HTTPException(status_code=400, detail="Provide either 'prompt' or 'messages'.")


async def _cache_audio(audio_bytes: bytes, ext: str = "mp3") -> str:
    """Store bytes in stitched_cache and return a /api/v1/images/cached/ URL."""
    from app.core.cache import stitched_cache
    cache_id = f"gw_{uuid.uuid4().hex[:14]}.{ext}"
    stitched_cache.set(cache_id, {"data": audio_bytes, "content_type": f"audio/{ext}"})
    return f"/api/v1/images/cached/{cache_id}"


async def _cache_image(img_bytes: bytes, ext: str = "jpg") -> str:
    from app.core.cache import stitched_cache
    cache_id = f"gwi_{uuid.uuid4().hex[:14]}.{ext}"
    stitched_cache.set(cache_id, {"data": img_bytes, "content_type": f"image/jpeg"})
    return f"/api/v1/images/cached/{cache_id}"
