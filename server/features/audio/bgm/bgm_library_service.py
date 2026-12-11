"""
server/features/audio/bgm/bgm_library_service.py
─────────────────────────────────────────────────────────────────────────────
Layer 5 Background Music (BGM) Library & Attribution Tracker:
- Upload/import lossless ElevenMusic WAV or custom MP3/FLAC/AAC tracks
- Standardizes working BGM to 48 kHz PCM WAV
- Auto-generates required commercial credits (e.g., "Made with ElevenMusic")
─────────────────────────────────────────────────────────────────────────────
"""

import json
import os
import uuid
from typing import Any, Dict, List, Optional

from features.audio.utils.media_paths import (
    allocate_audio_file,
    ensure_pcm_wav,
    get_audio_subdir,
)
from features.audio.utils.waveform import extract_waveform_peaks

BGM_LICENSE_CREDITS: Dict[str, str] = {
    "elevenmusic": "Music: Made with ElevenMusic",
    "elevenmusic_free_commercial": "Music: Made with ElevenMusic",
    "ace-step-1.5": "",
    "diffrhythm-2": "",
    "royalty_free": "",
}


def _bgm_index_path() -> str:
    return os.path.join(get_audio_subdir("bgm"), "index.json")


def _load_bgm_index() -> List[Dict[str, Any]]:
    path = _bgm_index_path()
    if not os.path.isfile(path):
        return []
    try:
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)
            return data if isinstance(data, list) else []
    except Exception:
        return []


def _save_bgm_index(items: List[Dict[str, Any]]) -> None:
    path = _bgm_index_path()
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(items, f, indent=2)


def list_bgm_library() -> List[Dict[str, Any]]:
    return [i for i in _load_bgm_index() if i.get("file_path") and os.path.isfile(i["file_path"])]


def build_bgm_credit(source: str, title: Optional[str] = None, custom_credit: Optional[str] = None) -> str:
    if custom_credit and custom_credit.strip():
        return custom_credit.strip()
    src = (source or "").lower().strip()
    if "elevenmusic" in src:
        return "Music: Made with ElevenMusic"
    return BGM_LICENSE_CREDITS.get(src, "")


async def register_bgm_file(
    source_path: str,
    title: str,
    source: str = "elevenmusic",
    license_name: str = "ElevenMusic Commercial (Free Credit)",
    credit_text: Optional[str] = None,
    mood: Optional[str] = "cinematic",
) -> Dict[str, Any]:
    wav_path, wav_url = allocate_audio_file("bgm", prefix="bgm", ext="wav")
    await ensure_pcm_wav(source_path, subdir="bgm", sample_rate=48000, channels=2, output_path=wav_path)
    wave = await extract_waveform_peaks(wav_path)

    credit = build_bgm_credit(source, title=title, custom_credit=credit_text)
    entry = {
        "id": f"bgm_{uuid.uuid4().hex[:10]}",
        "title": title.strip() or os.path.basename(wav_path),
        "source": source,
        "license": license_name,
        "credit_text": credit,
        "mood": mood or "cinematic",
        "audio_url": wav_url,
        "file_path": wav_path,
        "duration": wave["duration"],
        "peaks": wave["peaks"],
    }
    items = _load_bgm_index()
    items.insert(0, entry)
    _save_bgm_index(items)
    return entry
