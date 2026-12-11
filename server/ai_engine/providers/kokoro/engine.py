"""
server/ai_engine/providers/kokoro/engine.py
─────────────────────────────────────────────────────────────────────────────
High-level Kokoro-82M engine facade matching Sonikoma AI provider conventions.
─────────────────────────────────────────────────────────────────────────────
"""

from typing import Optional, Tuple

from ai_engine.providers.kokoro.client import KokoroClient
from ai_engine.providers.kokoro.types import DEFAULT_KOKORO_VOICE


class KokoroEngine:
    def __init__(self, default_voice: str = DEFAULT_KOKORO_VOICE):
        self.default_voice = default_voice

    async def synthesize(
        self,
        text: str,
        voice: Optional[str] = None,
        speed: float = 1.0,
        lang: Optional[str] = None,
        output_path: Optional[str] = None,
    ) -> Tuple[bytes, float, int]:
        return await KokoroClient.synthesize(
            text=text,
            voice=voice or self.default_voice,
            speed=speed,
            lang=lang,
            output_path=output_path,
        )


_kokoro_engine: Optional[KokoroEngine] = None


def get_kokoro_engine(default_voice: str = DEFAULT_KOKORO_VOICE) -> KokoroEngine:
    global _kokoro_engine
    if _kokoro_engine is None:
        _kokoro_engine = KokoroEngine(default_voice=default_voice)
    return _kokoro_engine
