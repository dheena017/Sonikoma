"""
server/ai_engine/providers/kokoro/helpers.py
─────────────────────────────────────────────────────────────────────────────
Model storage resolution, language code mapping, and WAV encoding helpers.
─────────────────────────────────────────────────────────────────────────────
"""

import io
import os
from typing import Tuple

import soundfile as sf

from database.config import DATA_DIR
from ai_engine.providers.kokoro.types import (
    KOKORO_MODEL_FILENAME,
    KOKORO_VOICES_FILENAME,
    KOKORO_VOICE_MAP,
)


def get_kokoro_model_dir() -> str:
    model_dir = os.path.join(DATA_DIR, "models", "kokoro")
    os.makedirs(model_dir, exist_ok=True)
    return model_dir


def get_kokoro_model_paths() -> Tuple[str, str]:
    model_dir = get_kokoro_model_dir()
    return (
        os.path.join(model_dir, KOKORO_MODEL_FILENAME),
        os.path.join(model_dir, KOKORO_VOICES_FILENAME),
    )


def are_kokoro_models_downloaded() -> bool:
    onnx_path, voices_path = get_kokoro_model_paths()
    return (
        os.path.isfile(onnx_path)
        and os.path.getsize(onnx_path) > 1_000_000
        and os.path.isfile(voices_path)
        and os.path.getsize(voices_path) > 100_000
    )


def resolve_kokoro_lang(voice_id: str, explicit_lang: str | None = None) -> str:
    if explicit_lang:
        return explicit_lang
    meta = KOKORO_VOICE_MAP.get(voice_id)
    if meta:
        return meta["lang_code"]
    prefix = (voice_id or "").lower()[:1]
    return {
        "a": "en-us",
        "b": "en-gb",
        "j": "ja",
        "z": "cmn",
        "e": "es",
        "f": "fr-fr",
        "h": "hi",
        "i": "it",
        "p": "pt-br",
    }.get(prefix, "en-us")


def pcm_to_wav_bytes(samples, sample_rate: int) -> bytes:
    buffer = io.BytesIO()
    sf.write(buffer, samples, sample_rate, format="WAV", subtype="PCM_16")
    return buffer.getvalue()
