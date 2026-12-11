"""
server/ai_engine/providers/kokoro/client.py
─────────────────────────────────────────────────────────────────────────────
Local CPU int8 inference client for Kokoro-82M ONNX voice synthesis.
─────────────────────────────────────────────────────────────────────────────
"""

import asyncio
import logging
import os
from typing import Any, Dict, List, Optional, Tuple

import httpx

from ai_engine.providers.kokoro.helpers import (
    are_kokoro_models_downloaded,
    get_kokoro_model_paths,
    pcm_to_wav_bytes,
    resolve_kokoro_lang,
)
from ai_engine.providers.kokoro.types import (
    DEFAULT_KOKORO_VOICE,
    KOKORO_MODEL_URL,
    KOKORO_VOICES,
    KOKORO_VOICES_URL,
)

logger = logging.getLogger("sonikoma.providers.kokoro.client")

try:
    from kokoro_onnx import Kokoro  # type: ignore[import-not-found]
    KOKORO_AVAILABLE = True
except ImportError:
    Kokoro = None  # type: ignore[assignment]
    KOKORO_AVAILABLE = False


class KokoroClient:
    """Thread-safe lazy singleton client wrapping quantized Kokoro-82M int8 ONNX."""

    _instance: Any = None

    @classmethod
    def is_available(cls) -> bool:
        return KOKORO_AVAILABLE and Kokoro is not None

    @classmethod
    def is_ready(cls) -> bool:
        return cls.is_available() and are_kokoro_models_downloaded()

    @classmethod
    def get_voice_list(cls) -> List[Dict[str, str]]:
        return KOKORO_VOICES

    @classmethod
    async def download_models(cls, force: bool = False) -> Dict[str, Any]:
        onnx_path, voices_path = get_kokoro_model_paths()
        if not force and are_kokoro_models_downloaded():
            return {
                "success": True,
                "already_present": True,
                "onnx_path": onnx_path,
                "voices_path": voices_path,
            }

        async def _fetch_file(url: str, dest: str) -> int:
            tmp_dest = f"{dest}.part"
            async with httpx.AsyncClient(timeout=120.0, follow_redirects=True) as client:
                async with client.stream("GET", url) as resp:
                    resp.raise_for_status()
                    with open(tmp_dest, "wb") as f:
                        async for chunk in resp.aiter_bytes(chunk_size=1024 * 256):
                            f.write(chunk)
            os.replace(tmp_dest, dest)
            return os.path.getsize(dest)

        onnx_size, voices_size = await asyncio.gather(
            _fetch_file(KOKORO_MODEL_URL, onnx_path),
            _fetch_file(KOKORO_VOICES_URL, voices_path),
        )
        cls._instance = None
        logger.info(
            f"[KokoroClient] Downloaded int8 model ({onnx_size} B) and voices ({voices_size} B)"
        )
        return {
            "success": True,
            "already_present": False,
            "onnx_path": onnx_path,
            "voices_path": voices_path,
            "onnx_bytes": onnx_size,
            "voices_bytes": voices_size,
        }

    @classmethod
    def _get_session(cls):
        if not cls.is_available():
            raise RuntimeError(
                "kokoro-onnx package is not installed. Run: pip install kokoro-onnx"
            )
        if not are_kokoro_models_downloaded():
            raise RuntimeError(
                "Kokoro-82M int8 model files missing. Call /api/v1/audio/models/download first."
            )
        if cls._instance is None:
            onnx_path, voices_path = get_kokoro_model_paths()
            cls._instance = Kokoro(onnx_path, voices_path)
            logger.info("[KokoroClient] Initialized local int8 ONNX runtime session.")
        return cls._instance

    @classmethod
    async def synthesize(
        cls,
        text: str,
        voice: str = DEFAULT_KOKORO_VOICE,
        speed: float = 1.0,
        lang: Optional[str] = None,
        output_path: Optional[str] = None,
    ) -> Tuple[bytes, float, int]:
        """Synthesize spoken WAV PCM audio locally on CPU using Kokoro-82M int8."""
        clean_text = (text or "").strip()
        if not clean_text:
            raise ValueError("Cannot synthesize empty text with Kokoro-82M.")

        resolved_voice = voice or DEFAULT_KOKORO_VOICE
        resolved_lang = resolve_kokoro_lang(resolved_voice, lang)
        clamped_speed = max(0.5, min(2.0, float(speed or 1.0)))

        def _run_sync():
            session = cls._get_session()
            samples, sr = session.create(
                clean_text,
                voice=resolved_voice,
                speed=clamped_speed,
                lang=resolved_lang,
            )
            wav_bytes = pcm_to_wav_bytes(samples, int(sr))
            duration = round(len(samples) / float(sr), 3) if sr else 0.0
            if output_path:
                os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
                with open(output_path, "wb") as f:
                    f.write(wav_bytes)
            return wav_bytes, duration, int(sr)

        return await asyncio.to_thread(_run_sync)
