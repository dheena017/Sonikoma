"""
server/features/audio/sfx/cloud_sfx_service.py
─────────────────────────────────────────────────────────────────────────────
Layer 4 Cloud GPU SFX Adapter (Meta AudioCraft).
─────────────────────────────────────────────────────────────────────────────
"""

import os
from typing import Any, Dict

from ai_engine.providers.cloud_audio import CloudAudioClient
from features.audio.sfx.sfx_catalog_service import register_sfx_file
from features.audio.utils.media_paths import allocate_audio_file


async def generate_cloud_sfx(prompt: str, duration_sec: float = 4.0) -> Dict[str, Any]:
    res = await CloudAudioClient.post_json_for_audio(
        adapter_id="audiocraft",
        payload={"prompt": prompt, "duration": duration_sec},
    )
    audio_bytes = res.get("audio_bytes")
    if not audio_bytes:
        return {"success": True, "adapter": "audiocraft", "response": res.get("json")}

    tmp_wav, _ = allocate_audio_file("previews", prefix="audiocraft", ext="wav")
    with open(tmp_wav, "wb") as f:
        f.write(audio_bytes)
    try:
        return await register_sfx_file(
            tmp_wav,
            name=prompt[:48],
            source="audiocraft",
            license_name="Meta AudioCraft (Verify Weights License)",
            tags=["audiocraft", "ai-sfx"],
        )
    finally:
        if os.path.exists(tmp_wav):
            try:
                os.remove(tmp_wav)
            except OSError:
                pass
