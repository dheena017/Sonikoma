"""
backend/ai_engine/providers/__init__.py
─────────────────────────────────────────────────────────────────────────────
Unified barrel export for Media Processing & AI Provider Engines:
- gemini, openai, anthropic, deepseek, groq: Foundation LLMs
- huggingface, pollinations, stable_diffusion: Diffusion / Image Synthesis
- kokoro: Local CPU Kokoro-82M int8 TTS engine (Apache 2.0)
- edge_tts: Microsoft Edge Neural TTS fallback (Tamil & 100+ languages)
- cloud_audio: Optional Cloud GPU adapters (Step-Audio-EditX, Qwen3-TTS, Fish Drama 3, AudioCraft, ACE-Step 1.5, DiffRhythm 2)
- ffmpeg, librosa, video: Media processing & rendering engines
─────────────────────────────────────────────────────────────────────────────
"""

from ai_engine.providers.gemini import GeminiProvider, GEMINI_AVAILABLE
from ai_engine.providers.huggingface import HuggingFaceProvider, HUGGINGFACE_AVAILABLE
from ai_engine.providers.pollinations import PollinationsProvider, PollinationsClient
from ai_engine.providers.kokoro import (
    KokoroClient,
    KokoroEngine,
    get_kokoro_engine,
    KOKORO_AVAILABLE,
    KOKORO_VOICES,
    DEFAULT_KOKORO_VOICES,
    are_kokoro_models_downloaded,
)
from ai_engine.providers.edge_tts import (
    EdgeTTSProvider,
    EdgeTTSClient,
    EDGE_TTS_AVAILABLE,
    DEFAULT_VOICES,
    VOICE_LIST,
)
from ai_engine.providers.cloud_audio import CLOUD_AUDIO_ENDPOINTS, CloudAudioClient
from ai_engine.providers.openai import OpenAIProvider, OPENAI_AVAILABLE
from ai_engine.providers.anthropic import AnthropicProvider, ANTHROPIC_AVAILABLE
from ai_engine.providers.deepseek import DeepSeekProvider
from ai_engine.providers.groq import GroqProvider
from ai_engine.providers.mistral import MistralProvider
from ai_engine.providers.openrouter import OpenRouterProvider
from ai_engine.providers.zai import ZaiProvider
from ai_engine.providers.local_text import (
    RAPIDOCR_AVAILABLE,
    TESSERACT_AVAILABLE,
    PYSUBS2_AVAILABLE,
    FASTER_WHISPER_AVAILABLE,
)
from ai_engine.providers.ffmpeg import (
    FFmpegEngine,
    get_ffmpeg_engine,
)
from ai_engine.providers.librosa import (
    LibrosaEngine,
    get_librosa_engine,
    LIBROSA_AVAILABLE,
)
from ai_engine.providers.stable_diffusion import (
    StableDiffusionEngine,
    StableDiffusionClient,
    get_stable_diffusion_engine,
    DIFFUSERS_AVAILABLE,
)
from ai_engine.providers.video import (
    VideoEngine,
    VideoClient,
    get_video_engine,
    get_ffmpeg_filter_string,
    format_duration,
)

__all__ = [
    # AI Foundation & Diffusion Providers
    "GeminiProvider",
    "GEMINI_AVAILABLE",
    "HuggingFaceProvider",
    "HUGGINGFACE_AVAILABLE",
    "PollinationsProvider",
    "PollinationsClient",
    "OpenAIProvider",
    "OPENAI_AVAILABLE",
    "AnthropicProvider",
    "ANTHROPIC_AVAILABLE",
    "DeepSeekProvider",
    "GroqProvider",
    "MistralProvider",
    "OpenRouterProvider",
    "ZaiProvider",
    "RAPIDOCR_AVAILABLE",
    "TESSERACT_AVAILABLE",
    "PYSUBS2_AVAILABLE",
    "FASTER_WHISPER_AVAILABLE",
    "StableDiffusionEngine",
    "StableDiffusionClient",
    "get_stable_diffusion_engine",
    "DIFFUSERS_AVAILABLE",

    # Voice & Audio Providers
    "KokoroClient",
    "KokoroEngine",
    "get_kokoro_engine",
    "KOKORO_AVAILABLE",
    "KOKORO_VOICES",
    "DEFAULT_KOKORO_VOICES",
    "are_kokoro_models_downloaded",
    "EdgeTTSProvider",
    "EdgeTTSClient",
    "EDGE_TTS_AVAILABLE",
    "DEFAULT_VOICES",
    "VOICE_LIST",
    "CLOUD_AUDIO_ENDPOINTS",
    "CloudAudioClient",
    "LibrosaEngine",
    "get_librosa_engine",
    "LIBROSA_AVAILABLE",

    # Video & Media Compilation Engines
    "FFmpegEngine",
    "get_ffmpeg_engine",
    "VideoEngine",
    "VideoClient",
    "get_video_engine",
    "get_ffmpeg_filter_string",
    "format_duration",
]
