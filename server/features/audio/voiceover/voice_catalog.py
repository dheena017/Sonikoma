"""
server/features/audio/voiceover/voice_catalog.py
─────────────────────────────────────────────────────────────────────────────
Unified Layer 1 Voice Catalog merging Apache 2.0 Kokoro-82M (local CPU int8)
and Microsoft Edge-TTS (Tamil & 100+ languages fallback).
─────────────────────────────────────────────────────────────────────────────
"""

from typing import Dict, List, Optional

from ai_engine.providers.edge_tts import EDGE_TTS_AVAILABLE, VOICE_LIST as EDGE_VOICES
from ai_engine.providers.kokoro import (
    DEFAULT_KOKORO_VOICE,
    KOKORO_AVAILABLE,
    KOKORO_VOICE_MAP,
    KOKORO_VOICES,
    KokoroClient,
)

DEFAULT_EDGE_VOICE = "en-US-ChristopherNeural"
DEFAULT_TAMIL_VOICE = "ta-IN-PallaviNeural"


def is_tamil_request(voice: Optional[str] = None, language: Optional[str] = None) -> bool:
    v = (voice or "").lower()
    lang = (language or "").lower()
    return v.startswith("ta-") or lang.startswith("ta") or "tamil" in lang


def resolve_voice_and_engine(
    voice: Optional[str] = None,
    engine: Optional[str] = "auto",
    language: Optional[str] = None,
) -> tuple[str, str]:
    """
    Resolve `(resolved_engine, resolved_voice)` following Layer 1 rules:
    - Tamil or explicit Edge Neural voices -> `edge_tts`
    - English / supported Kokoro locales -> `kokoro` (falls back to `edge_tts` if weights missing)
    """
    req_engine = (engine or "auto").lower().strip()
    req_voice = (voice or "").strip()

    # Map legacy ElevenLabs/old preset names safely if stored in old project rows
    if req_voice.lower().startswith("elevenlabs") or req_voice in ("rachel", "adam"):
        req_voice = "am_adam" if "adam" in req_voice.lower() else "af_heart"

    if is_tamil_request(req_voice, language):
        return "edge_tts", req_voice if req_voice.lower().startswith("ta-") else DEFAULT_TAMIL_VOICE

    if req_engine == "edge_tts" or "neural" in req_voice.lower():
        return "edge_tts", req_voice or DEFAULT_EDGE_VOICE

    if req_engine == "kokoro" or (req_engine == "auto" and KokoroClient.is_ready()):
        chosen = req_voice if req_voice in KOKORO_VOICE_MAP else DEFAULT_KOKORO_VOICE
        if KokoroClient.is_ready():
            return "kokoro", chosen

    # Clean fallback when Kokoro int8 files haven't been downloaded yet
    fallback_voice = req_voice if "neural" in req_voice.lower() else DEFAULT_EDGE_VOICE
    return "edge_tts", fallback_voice


def get_unified_voices(
    provider: Optional[str] = None,
    language: Optional[str] = None,
    gender: Optional[str] = None,
) -> List[Dict[str, str]]:
    """Return combined Kokoro-82M (Apache 2.0) and Edge-TTS voice catalog."""
    unified: List[Dict[str, str]] = []

    if provider in (None, "", "all", "kokoro"):
        kokoro_ready = KokoroClient.is_ready()
        for v in KOKORO_VOICES:
            unified.append({
                "id": v["id"],
                "name": v["name"],
                "provider": "kokoro",
                "provider_label": "Kokoro-82M (int8 Local CPU)",
                "gender": v["gender"],
                "lang": v["lang"],
                "lang_code": v["lang_code"],
                "license": "Apache-2.0 (Commercial-Safe)",
                "ready": str(kokoro_ready).lower(),
            })

    if provider in (None, "", "all", "edge_tts"):
        for v in EDGE_VOICES:
            unified.append({
                "id": v["id"],
                "name": v["name"],
                "provider": "edge_tts",
                "provider_label": "Microsoft Edge-TTS",
                "gender": v["gender"],
                "lang": v["lang"],
                "lang_code": "-".join(v["id"].split("-")[:2]).lower(),
                "license": "Edge Endpoint (Fallback / Tamil)",
                "ready": str(EDGE_TTS_AVAILABLE).lower(),
            })

    if language:
        q = language.lower().strip()
        unified = [
            item for item in unified
            if q in item["lang"].lower() or q in item["lang_code"].lower() or q in item["id"].lower()
        ]
    if gender:
        g = gender.lower().strip()
        unified = [item for item in unified if item["gender"].lower() == g]

    return unified
