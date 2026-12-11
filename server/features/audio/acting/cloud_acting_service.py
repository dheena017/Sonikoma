"""
server/features/audio/acting/cloud_acting_service.py
─────────────────────────────────────────────────────────────────────────────
Layer 2 Cloud GPU Acting Adapters: Step-Audio-EditX, Qwen3-TTS, Fish Drama 3.
─────────────────────────────────────────────────────────────────────────────
"""

from typing import Any, Dict, List, Optional

from ai_engine.providers.cloud_audio import CLOUD_AUDIO_ENDPOINTS, CloudAudioClient
from features.audio.utils.media_paths import (
    allocate_audio_file,
    ensure_pcm_wav,
    resolve_audio_path,
)
from features.audio.utils.waveform import extract_waveform_peaks


async def edit_cloud_acting(
    adapter: str,
    source_audio_url: Optional[str] = None,
    text: Optional[str] = None,
    emotion: str = "serious",
    speakers: Optional[List[Dict[str, str]]] = None,
) -> Dict[str, Any]:
    """Dispatch Layer 2 Cloud GPU emotion editing or multi-speaker drama generation."""
    if adapter == "step-audio-editx":
        if not source_audio_url:
            raise ValueError("Step-Audio-EditX requires an existing source WAV URL or path.")
        local_src = await resolve_audio_path(source_audio_url, download_subdir="voice")
        wav_src = await ensure_pcm_wav(local_src, subdir="voice", sample_rate=24000, channels=1)
        res = await CloudAudioClient.post_wav_edit(
            adapter_id=adapter,
            wav_path=wav_src,
            params={"emotion": emotion, "text": text or ""},
        )
    else:
        if not text or not text.strip():
            raise ValueError(f"{adapter} requires dialogue or multi-speaker script text.")
        res = await CloudAudioClient.post_json_for_audio(
            adapter_id=adapter,
            payload={"text": text.strip(), "emotion": emotion, "speakers": speakers or []},
        )

    audio_bytes = res.get("audio_bytes")
    if audio_bytes:
        out_path, out_url = allocate_audio_file("voice", prefix=adapter.replace("-", "_"), ext="wav")
        with open(out_path, "wb") as f:
            f.write(audio_bytes)
        wave = await extract_waveform_peaks(out_path)
        return {
            "success": True,
            "adapter": adapter,
            "audio_url": out_url,
            "file_path": out_path,
            "duration": wave["duration"],
            "peaks": wave["peaks"],
            "license": CLOUD_AUDIO_ENDPOINTS[adapter]["license"],
        }

    return {
        "success": True,
        "adapter": adapter,
        "response": res.get("json"),
        "license": CLOUD_AUDIO_ENDPOINTS[adapter]["license"],
    }
