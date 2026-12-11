"""
server/ai_engine/providers/kokoro/__init__.py
─────────────────────────────────────────────────────────────────────────────
Local CPU int8 speech synthesis provider powered by Kokoro-82M (Apache 2.0).
─────────────────────────────────────────────────────────────────────────────
"""

from ai_engine.providers.kokoro.types import (
    KOKORO_MODEL_FILENAME,
    KOKORO_VOICES_FILENAME,
    DEFAULT_KOKORO_VOICE,
    DEFAULT_KOKORO_VOICES,
    KOKORO_VOICES,
    KOKORO_VOICE_MAP,
)
from ai_engine.providers.kokoro.helpers import (
    get_kokoro_model_dir,
    get_kokoro_model_paths,
    are_kokoro_models_downloaded,
    resolve_kokoro_lang,
)
from ai_engine.providers.kokoro.client import KokoroClient, KOKORO_AVAILABLE
from ai_engine.providers.kokoro.engine import KokoroEngine, get_kokoro_engine

__all__ = [
    "KOKORO_MODEL_FILENAME",
    "KOKORO_VOICES_FILENAME",
    "DEFAULT_KOKORO_VOICE",
    "DEFAULT_KOKORO_VOICES",
    "KOKORO_VOICES",
    "KOKORO_VOICE_MAP",
    "get_kokoro_model_dir",
    "get_kokoro_model_paths",
    "are_kokoro_models_downloaded",
    "resolve_kokoro_lang",
    "KokoroClient",
    "KokoroEngine",
    "get_kokoro_engine",
    "KOKORO_AVAILABLE",
]
