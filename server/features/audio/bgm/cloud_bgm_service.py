"""
server/features/audio/bgm/cloud_bgm_service.py
─────────────────────────────────────────────────────────────────────────────
Layer 5 Cloud GPU Background Music Adapters: ACE-Step 1.5 (MIT) & DiffRhythm 2 (Apache 2.0).
─────────────────────────────────────────────────────────────────────────────
"""

import os
from typing import Any, Dict, Optional

from ai_engine.providers.cloud_audio import CLOUD_AUDIO_ENDPOINTS, CloudAudioClient
from features.audio.bgm.bgm_library_service import register_bgm_file
from features.audio.utils.media_paths import allocate_audio_file


async def generate_cloud_bgm(
    prompt: str,
    duration_sec: float = 30.0,
    engine: str = "ace-step-1.5",
    lyrics: Optional[str] = None,
) -> Dict[str, Any]:
    res = await CloudAudioClient.post_json_for_audio(
        adapter_id=engine,
        payload={
            "prompt": prompt,
            "duration": duration_sec,
            "lyrics": lyrics or "",
            "instrumental": not bool(lyrics),
        },
        timeout_sec=180.0,
    )
    audio_bytes = res.get("audio_bytes")
    if not audio_bytes:
        return {
            "success": True,
            "engine": engine,
            "license": CLOUD_AUDIO_ENDPOINTS[engine]["license"],
            "response": res.get("json"),
        }

    tmp_wav, _ = allocate_audio_file("previews", prefix="cloud_bgm", ext="wav")
    with open(tmp_wav, "wb") as f:
        f.write(audio_bytes)
    try:
        meta = CLOUD_AUDIO_ENDPOINTS[engine]
        return await register_bgm_file(
            tmp_wav,
            title=prompt[:48],
            source=engine,
            license_name=meta["license"],
            credit_text="",
        )
    finally:
        if os.path.exists(tmp_wav):
            try:
                os.remove(tmp_wav)
            except OSError:
                pass
