"""
server/ai_engine/providers/gateway_helpers.py
─────────────────────────────────────────────────────────────────────────────
Internal helper utilities for the Unified AI Gateway.
─────────────────────────────────────────────────────────────────────────────
"""

import os
import uuid
from typing import Dict, List, Optional

from fastapi import HTTPException

from app.core.dependencies.auth import clean_api_key
from database.config import MEDIA_AUDIO_DIR
from ai_engine.providers.gateway_schemas import ChatRequest


def _resolve_key(body_key: Optional[str], user_keys: dict, provider: str) -> Optional[str]:
    """Resolve provider API key strictly from server .env credentials."""
    return clean_api_key(user_keys.get(provider))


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


async def _cache_audio(audio_bytes: bytes, ext: str = "wav") -> str:
    """Persist synthesized audio under MEDIA_AUDIO_DIR/voice and return a /media/audio URL."""
    out_dir = os.path.join(MEDIA_AUDIO_DIR, "voice")
    os.makedirs(out_dir, exist_ok=True)
    clean_ext = ext.lstrip(".") or "wav"
    filename = f"gw_{uuid.uuid4().hex[:14]}.{clean_ext}"
    with open(os.path.join(out_dir, filename), "wb") as f:
        f.write(audio_bytes)
    return f"/media/audio/voice/{filename}"


async def _cache_image(img_bytes: bytes, ext: str = "jpg") -> str:
    from app.core.cache import stitched_cache
    cache_id = f"gwi_{uuid.uuid4().hex[:14]}.{ext}"
    stitched_cache.set(cache_id, {"data": img_bytes, "content_type": f"image/jpeg"})
    return f"/api/v1/images/cached/{cache_id}"
