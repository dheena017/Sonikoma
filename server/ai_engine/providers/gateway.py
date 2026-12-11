"""
backend/app/api/v1/providers/gateway.py
â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
Unified AI Gateway â€” Provider-Agnostic API Endpoints

Use these endpoints from ANYWHERE â€” frontend, services, external tools, n8n.
Just change the `provider` field to route to any installed AI backend.

  POST /api/v1/providers/chat            -> text generation (any LLM)
  POST /api/v1/providers/generate-image  -> image diffusion (any image model)
  POST /api/v1/providers/synthesize      -> text-to-speech (Kokoro-82M / Edge-TTS)
  POST /api/v1/providers/embed           -> text embeddings (Gemini / OpenAI)
  GET  /api/v1/providers/health          -> all providers live health summary

Supported provider values
--------------------------
  chat:           gemini · openai · anthropic · deepseek · groq
  generate-image: pollinations · huggingface · stable_diffusion
  synthesize:     kokoro · edge_tts
  embed:          gemini · openai
═════════════════════════════════════════════════════════════════════════════
"""

import os
import base64
import uuid
import time
import logging
from typing import Optional, List, Dict, Any, Union

from fastapi import APIRouter, Depends, HTTPException, Query

from app.core.dependencies.auth import get_all_user_keys, clean_api_key
from ai_engine.providers.gateway_schemas import (
    ChatMessage,
    ChatRequest,
    ImageRequest,
    SynthesizeRequest,
    EmbedRequest,
)
from ai_engine.providers.gateway_helpers import (
    _resolve_key,
    _messages_from_request,
    _cache_audio,
    _cache_image,
)

logger = logging.getLogger("sonikoma.api.providers.gateway")
router = APIRouter()


# â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
# 1.  UNIFIED CHAT / TEXT GENERATION
# â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

@router.post(
    "/chat",
    summary="Unified LLM chat â€” routes to any provider by name",
    description=(
        "Single endpoint for all text/chat generation. "
        "Set `provider` to `gemini`, `openai`, `anthropic`, `deepseek`, or `groq`. "
        "Use `prompt` for single-turn or `messages` for multi-turn conversation."
    ),
)
async def unified_chat(body: ChatRequest, user_keys: dict = Depends(get_all_user_keys)):
    t0 = time.perf_counter()
    provider = (body.provider or "gemini").lower().strip()
    messages  = _messages_from_request(body)
    api_key   = _resolve_key(body.api_key, user_keys, provider)
    content: Optional[str] = None

    # â”€â”€ Gemini â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    if provider == "gemini":
        from ai_engine.providers.gemini import GeminiClient, GEMINI_AVAILABLE
        from app.core.config import GEMINI_MODEL_PRIMARY
        if not GEMINI_AVAILABLE:
            raise HTTPException(503, "google-genai package is not installed.")
        if not api_key:
            raise HTTPException(400, "GEMINI_API_KEY is required in backend .env.")
        model = body.model or GEMINI_MODEL_PRIMARY
        # Convert messages â†’ single contents string (Gemini v2 style)
        user_parts = [m["content"] for m in messages if m["role"] in ("user", "system")]
        contents   = "\n".join(user_parts)
        cfg: Dict[str, Any] = {
            "temperature": body.temperature,
            "max_output_tokens": body.max_tokens,
        }
        if body.system:
            cfg["system_instruction"] = body.system
        client   = GeminiClient.get_client(api_key=api_key)
        response = await GeminiClient.generate_content_with_retry(client, model, contents, cfg)
        content  = getattr(response, "text", str(response)) if response else None

    # â”€â”€ OpenAI â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    elif provider == "openai":
        from ai_engine.providers.openai import OpenAIClient, OPENAI_AVAILABLE
        if not OPENAI_AVAILABLE:
            raise HTTPException(503, "openai package is not installed.")
        if not api_key:
            raise HTTPException(400, "OpenAI API key is required.")
        content = await OpenAIClient.chat_completion(
            messages=messages,
            model=body.model or "gpt-4o",
            temperature=body.temperature or 0.7,
            max_tokens=body.max_tokens,
            api_key=api_key,
        )

    # â”€â”€ Anthropic â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    elif provider == "anthropic":
        from ai_engine.providers.anthropic import AnthropicClient, ANTHROPIC_AVAILABLE
        if not ANTHROPIC_AVAILABLE:
            raise HTTPException(503, "anthropic package is not installed.")
        if not api_key:
            raise HTTPException(400, "Anthropic API key is required.")
        # Separate system from messages
        system_txt = body.system or next(
            (m["content"] for m in messages if m["role"] == "system"), None
        )
        non_sys = [m for m in messages if m["role"] != "system"]
        content = await AnthropicClient.create_message(
            messages=non_sys,
            system=system_txt,
            model=body.model or "claude-3-5-sonnet-20241022",
            max_tokens=body.max_tokens or 2048,
            temperature=body.temperature,
            api_key=api_key,
        )

    # â”€â”€ DeepSeek â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    elif provider == "deepseek":
        from ai_engine.providers.deepseek import DeepSeekClient
        if not api_key:
            api_key = DeepSeekClient.get_api_key()
        if not api_key:
            raise HTTPException(400, "DeepSeek API key is required.")
        content = await DeepSeekClient.chat_completion(
            messages=messages,
            model=body.model or "deepseek-chat",
            temperature=body.temperature or 0.7,
            max_tokens=body.max_tokens,
            api_key=api_key,
        )

    # â”€â”€ Groq â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    elif provider == "groq":
        from ai_engine.providers.groq import GroqClient
        if not api_key:
            api_key = GroqClient.get_api_key()
        if not api_key:
            raise HTTPException(400, "Groq API key is required.")
        content = await GroqClient.chat_completion(
            messages=messages,
            model=body.model or "llama-3.3-70b-versatile",
            temperature=body.temperature or 0.6,
            max_tokens=body.max_tokens,
            api_key=api_key,
        )

    elif provider == "mistral":
        from ai_engine.providers.mistral import MistralClient
        api_key = api_key or MistralClient.get_api_key()
        if not api_key:
            raise HTTPException(400, "Mistral API key is required.")
        content = await MistralClient.chat_completion(
            messages=messages,
            model=body.model or "mistral-small-latest",
            temperature=body.temperature or 0.4,
            max_tokens=body.max_tokens,
            api_key=api_key,
        )

    elif provider == "openrouter":
        from ai_engine.providers.openrouter import OpenRouterClient
        api_key = api_key or OpenRouterClient.get_api_key()
        if not api_key:
            raise HTTPException(400, "OpenRouter API key is required.")
        content = await OpenRouterClient.chat_completion(
            messages=messages,
            model=body.model or "meta-llama/llama-3.3-70b-instruct:free",
            temperature=body.temperature or 0.5,
            max_tokens=body.max_tokens,
            api_key=api_key,
        )

    elif provider == "zai":
        from ai_engine.providers.zai import ZaiClient
        api_key = api_key or ZaiClient.get_api_key()
        if not api_key:
            raise HTTPException(400, "Z.ai API key is required.")
        content = await ZaiClient.chat_completion(
            messages=messages,
            model=body.model or "glm-4.6v-flash",
            temperature=body.temperature or 0.2,
            max_tokens=body.max_tokens,
            api_key=api_key,
        )

    else:
        raise HTTPException(
            400,
            f"Unknown chat provider '{provider}'. Valid: gemini | openai | anthropic | deepseek | groq | mistral | openrouter | zai"
        )

    if content is None:
        raise HTTPException(502, f"[{provider}] returned empty response. Check your API key or quota.")

    elapsed_ms = round((time.perf_counter() - t0) * 1000, 1)
    return {
        "success":    True,
        "provider":   provider,
        "model":      body.model,
        "content":    content,
        "latency_ms": elapsed_ms,
    }


# â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
# 2.  UNIFIED IMAGE GENERATION
# â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

@router.post(
    "/generate-image",
    summary="Unified image generation â€” routes to any diffusion provider",
    description=(
        "Single endpoint for all text-to-image generation. "
        "Set `provider` to `pollinations` (free), `huggingface`, or `stable_diffusion` (local). "
        "Returns a cached image URL and base64 data URI."
    ),
)
async def unified_generate_image(body: ImageRequest, user_keys: dict = Depends(get_all_user_keys)):
    t0 = time.perf_counter()
    provider = (body.provider or "pollinations").lower().strip()
    api_key  = _resolve_key(body.api_key, user_keys, provider)
    img_bytes: Optional[bytes] = None
    used_model: Optional[str]  = None

    # â”€â”€ Pollinations (free, no key needed) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    if provider == "pollinations":
        from ai_engine.providers.pollinations import PollinationsClient
        from ai_engine.core.registry import ModelRegistry
        pm_list = ModelRegistry.get_catalog_by_provider("pollinations")
        default_poll_model = pm_list[0]["id"] if pm_list else "flux-anime"
        img_bytes, used_model, err = await PollinationsClient.generate_image(
            prompt=body.prompt,
            model=body.model or default_poll_model,
            width=body.width or 768,
            height=body.height or 1024,
            seed=body.seed,
        )
        if not img_bytes:
            raise HTTPException(502, f"Pollinations failed: {err}")

    # â”€â”€ Hugging Face â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    elif provider == "huggingface":
        from ai_engine.providers.huggingface import HuggingFaceClient, HUGGINGFACE_AVAILABLE
        if not HUGGINGFACE_AVAILABLE:
            raise HTTPException(503, "huggingface_hub package is not installed.")
        if not api_key:
            raise HTTPException(400, "HUGGINGFACE_API_KEY is required in backend .env.")
        used_model = body.model or "black-forest-labs/FLUX.1-schnell"
        img_bytes  = await HuggingFaceClient.generate_image(
            prompt=body.prompt,
            model=used_model,
            width=body.width or 768,
            height=body.height or 1024,
            quality=body.quality or 90,
            api_key=api_key,
        )
        if not img_bytes:
            raise HTTPException(502, "Hugging Face returned empty image data.")

    # â”€â”€ Stable Diffusion (local) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    elif provider in ("stable_diffusion", "sd", "local"):
        from ai_engine.providers.stable_diffusion import get_stable_diffusion_engine, DIFFUSERS_AVAILABLE
        import tempfile
        if not DIFFUSERS_AVAILABLE:
            raise HTTPException(503, "diffusers / torch not installed. Run: pip install diffusers torch")
        engine = get_stable_diffusion_engine()
        used_model = body.model or "runwayml/stable-diffusion-v1-5"
        results = await engine.generate_images(
            prompt=body.prompt,
            negative_prompt=body.negative_prompt or "",
            num_images=1,
            width=body.width or 512,
            height=body.height or 512,
            seed=body.seed,
            output_dir=tempfile.gettempdir(),
        )
        if not results:
            raise HTTPException(502, "Stable Diffusion produced no output.")
        # Read first image back to bytes
        img_path = results[0].image_path
        with open(img_path, "rb") as f:
            img_bytes = f.read()
        used_model = used_model

    else:
        raise HTTPException(
            400,
            f"Unknown image provider '{provider}'. Valid: pollinations Â· huggingface Â· stable_diffusion"
        )

    image_url = await _cache_image(img_bytes)
    b64       = base64.b64encode(img_bytes).decode("ascii")
    elapsed_ms = round((time.perf_counter() - t0) * 1000, 1)

    return {
        "success":    True,
        "provider":   provider,
        "model":      used_model,
        "url":        image_url,
        "image_url":  image_url,
        "image_base64": f"data:image/jpeg;base64,{b64}",
        "bytes_length": len(img_bytes),
        "latency_ms": elapsed_ms,
    }


# â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
# 3.  UNIFIED TEXT-TO-SPEECH
# â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

@router.post(
    "/synthesize",
    summary="Unified TTS — routes to Kokoro-82M (int8 local) or Edge-TTS",
    description=(
        "Single endpoint for speech synthesis. "
        "Set `provider` to `kokoro` (Apache 2.0 int8 local CPU, default) or `edge_tts` (Tamil & 100+ languages). "
        "Returns WAV/MP3 URL and base64 data URI."
    ),
)
async def unified_synthesize(body: SynthesizeRequest, user_keys: dict = Depends(get_all_user_keys)):
    t0 = time.perf_counter()
    provider = (body.provider or "kokoro").lower().strip()

    if not body.text or not body.text.strip():
        raise HTTPException(400, "The 'text' field cannot be empty.")

    audio_bytes: Optional[bytes] = None
    out_ext = "wav"
    mime_type = "audio/wav"

    # Kokoro-82M int8 (local Apache 2.0) — falls back cleanly to Edge-TTS if model weights aren't downloaded
    if provider in ("kokoro", "kokoro_onnx", "kokoro-82m-int8"):
        from ai_engine.providers.kokoro import KokoroClient
        if KokoroClient.is_ready():
            audio_bytes, _, _ = await KokoroClient.synthesize(
                text=body.text.strip(),
                voice=body.voice or "af_heart",
                speed=body.speed,
            )
            out_ext = "wav"
            mime_type = "audio/wav"
        else:
            provider = "edge_tts"

    # Edge-TTS (Tamil & multilingual fallback)
    if provider in ("edge_tts", "edge", "microsoft", "edgetts"):
        from ai_engine.providers.edge_tts import EdgeTTSClient, EDGE_TTS_AVAILABLE
        if not EDGE_TTS_AVAILABLE:
            raise HTTPException(503, "edge-tts not installed and Kokoro-82M int8 models are not ready.")
        clean_text = EdgeTTSClient.sanitize_text(body.text)
        audio_bytes = await EdgeTTSClient.synthesize(
            text=clean_text,
            voice=body.voice or "en-US-GuyNeural",
            rate=body.rate or "+0%",
            pitch=body.pitch or "+0Hz",
        )
        out_ext = "mp3"
        mime_type = "audio/mpeg"
    elif provider not in ("kokoro", "kokoro_onnx", "kokoro-82m-int8"):
        raise HTTPException(
            400,
            f"Unknown TTS provider '{provider}'. Valid: kokoro · edge_tts"
        )

    if not audio_bytes:
        raise HTTPException(502, f"[{provider}] synthesis returned empty audio.")

    audio_url  = await _cache_audio(audio_bytes, out_ext)
    b64        = base64.b64encode(audio_bytes).decode("ascii")
    elapsed_ms = round((time.perf_counter() - t0) * 1000, 1)

    return {
        "success":      True,
        "provider":     provider,
        "voice":        body.voice,
        "format":       out_ext,
        "url":          audio_url,
        "audio_url":    audio_url,
        "audio_base64": f"data:{mime_type};base64,{b64}",
        "bytes_length": len(audio_bytes),
        "latency_ms":   elapsed_ms,
    }


# â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
# 5.  UNIFIED TEXT EMBEDDINGS
# â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

@router.post(
    "/embed",
    summary="Unified text embeddings â€” Gemini or OpenAI",
    description=(
        "Generate vector embeddings for semantic search, RAG, or similarity ranking. "
        "Set `provider` to `gemini` (text-embedding-004) or `openai` (text-embedding-3-small)."
    ),
)
async def unified_embed(body: EmbedRequest, user_keys: dict = Depends(get_all_user_keys)):
    t0 = time.perf_counter()
    provider = (body.provider or "gemini").lower().strip()
    api_key  = _resolve_key(body.api_key, user_keys, provider)

    if not body.texts:
        raise HTTPException(400, "The 'texts' list cannot be empty.")

    embeddings: List[List[float]] = []

    # â”€â”€ Gemini â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    if provider == "gemini":
        from ai_engine.providers.gemini import GeminiClient, GEMINI_AVAILABLE
        if not GEMINI_AVAILABLE:
            raise HTTPException(503, "google-genai not installed.")
        if not api_key:
            raise HTTPException(400, "Gemini API key required.")
        model = body.model or "models/text-embedding-004"
        client = GeminiClient.get_client(api_key=api_key)
        for text in body.texts:
            try:
                resp = await __import__("asyncio").to_thread(
                    client.models.embed_content,
                    model=model,
                    contents=text,
                )
                vec = resp.embeddings[0].values if resp.embeddings else []
                embeddings.append(list(vec))
            except Exception as exc:
                logger.warning(f"[Gateway Embed Gemini] {exc}")
                embeddings.append([])

    # â”€â”€ OpenAI â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    elif provider == "openai":
        from ai_engine.providers.openai import OpenAIClient, OPENAI_AVAILABLE
        if not OPENAI_AVAILABLE:
            raise HTTPException(503, "openai package not installed.")
        if not api_key:
            raise HTTPException(400, "OpenAI API key required.")
        model = body.model or "text-embedding-3-small"
        oa_client = OpenAIClient.get_client(api_key)
        if not oa_client:
            raise HTTPException(400, "Could not init OpenAI client.")
        try:
            resp = await oa_client.embeddings.create(input=body.texts, model=model)
            embeddings = [item.embedding for item in resp.data]
        except Exception as exc:
            raise HTTPException(502, f"OpenAI embeddings error: {exc}")

    else:
        raise HTTPException(400, f"Unknown embed provider '{provider}'. Valid: gemini Â· openai")

    elapsed_ms = round((time.perf_counter() - t0) * 1000, 1)
    return {
        "success":    True,
        "provider":   provider,
        "model":      body.model,
        "count":      len(embeddings),
        "dimensions": len(embeddings[0]) if embeddings else 0,
        "embeddings": embeddings,
        "latency_ms": elapsed_ms,
    }


# â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
# 6.  LIVE HEALTH SUMMARY  (all providers at once)
# â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

@router.get(
    "/health",
    summary="Live health check across all AI providers",
    description=(
        "Returns availability, configuration state, and package install status "
        "for every AI provider in the registry."
    ),
)
async def gateway_health(user_keys: dict = Depends(get_all_user_keys)):
    """One-shot overview of every AI backend â€” great for dashboards and system checks."""
    from ai_engine.providers import (
        GEMINI_AVAILABLE, OPENAI_AVAILABLE, ANTHROPIC_AVAILABLE,
        HUGGINGFACE_AVAILABLE, DIFFUSERS_AVAILABLE,
        KOKORO_AVAILABLE, EDGE_TTS_AVAILABLE, LIBROSA_AVAILABLE,
        RAPIDOCR_AVAILABLE, PYSUBS2_AVAILABLE, FASTER_WHISPER_AVAILABLE,
        KokoroClient, CloudAudioClient,
    )

    def _kc(provider: str) -> bool:
        return bool(user_keys.get(provider))

    def _pm(prov: str, fallback: str) -> str:
        try:
            from ai_engine.core.registry import ModelRegistry
            models = ModelRegistry.get_catalog_by_provider(prov)
            if models and len(models) > 0:
                return models[0]["id"]
        except Exception:
            pass
        return fallback

    providers = {
        # ── LLMs ──
        "gemini": {
            "category": "llm",
            "package_installed": GEMINI_AVAILABLE,
            "key_configured": _kc("gemini"),
            "ready": GEMINI_AVAILABLE and _kc("gemini"),
            "primary_model": _pm("gemini", "gemini-2.5-flash"),
        },
        "openai": {
            "category": "llm",
            "package_installed": OPENAI_AVAILABLE,
            "key_configured": _kc("openai"),
            "ready": OPENAI_AVAILABLE and _kc("openai"),
            "primary_model": _pm("openai", "gpt-4o"),
        },
        "anthropic": {
            "category": "llm",
            "package_installed": ANTHROPIC_AVAILABLE,
            "key_configured": _kc("anthropic"),
            "ready": ANTHROPIC_AVAILABLE and _kc("anthropic"),
            "primary_model": _pm("anthropic", "claude-3-5-sonnet-20241022"),
        },
        "deepseek": {
            "category": "llm",
            "package_installed": True,   # pure HTTP, no SDK needed
            "key_configured": _kc("deepseek"),
            "ready": _kc("deepseek"),
            "primary_model": _pm("deepseek", "deepseek-chat"),
        },
        "groq": {
            "category": "llm",
            "package_installed": True,
            "key_configured": _kc("groq"),
            "ready": _kc("groq"),
            "primary_model": _pm("groq", "llama-3.3-70b-versatile"),
        },
        "mistral": {
            "category": "llm",
            "package_installed": True,
            "key_configured": _kc("mistral"),
            "ready": _kc("mistral"),
            "primary_model": _pm("mistral", "mistral-small-latest"),
        },
        "openrouter": {
            "category": "llm",
            "package_installed": True,
            "key_configured": _kc("openrouter"),
            "ready": _kc("openrouter"),
            "primary_model": _pm("openrouter", "meta-llama/llama-3.3-70b-instruct:free"),
        },
        "zai": {
            "category": "vision_ocr",
            "package_installed": True,
            "key_configured": _kc("zai"),
            "ready": _kc("zai"),
            "primary_model": _pm("zai", "glm-4.6v-flash"),
        },
        "local_text": {
            "category": "text_ocr_subtitles",
            "package_installed": RAPIDOCR_AVAILABLE and PYSUBS2_AVAILABLE,
            "key_configured": True,
            "ready": RAPIDOCR_AVAILABLE and PYSUBS2_AVAILABLE,
            "faster_whisper_installed": FASTER_WHISPER_AVAILABLE,
            "primary_model": "rapidocr-onnxruntime",
        },
        # ── Image ──
        "pollinations": {
            "category": "image",
            "package_installed": True,
            "key_configured": True,      # free public API
            "ready": True,
            "primary_model": _pm("pollinations", "flux-anime"),
        },
        "huggingface": {
            "category": "image",
            "package_installed": HUGGINGFACE_AVAILABLE,
            "key_configured": _kc("huggingface"),
            "ready": HUGGINGFACE_AVAILABLE and _kc("huggingface"),
            "primary_model": _pm("huggingface", "black-forest-labs/FLUX.1-schnell"),
        },
        "stable_diffusion": {
            "category": "image",
            "package_installed": DIFFUSERS_AVAILABLE,
            "key_configured": True,      # local, no key
            "ready": DIFFUSERS_AVAILABLE,
            "primary_model": _pm("stable_diffusion", "runwayml/stable-diffusion-v1-5"),
        },
        # ── 6-Layer Audio Studio ──
        "kokoro": {
            "category": "tts",
            "package_installed": KOKORO_AVAILABLE,
            "key_configured": True,
            "ready": KokoroClient.is_ready(),
            "primary_model": _pm("kokoro", "kokoro-82m-int8"),
        },
        "edge_tts": {
            "category": "tts",
            "package_installed": EDGE_TTS_AVAILABLE,
            "key_configured": True,
            "ready": EDGE_TTS_AVAILABLE,
            "primary_model": _pm("edge_tts", "en-US-GuyNeural"),
        },
        "cloud_audio": {
            "category": "audio_cloud_gpu",
            "package_installed": True,
            "key_configured": CloudAudioClient.get_status()["configured_count"] > 0,
            "ready": True,
            "primary_model": _pm("cloud_audio", "step-audio-editx"),
        },
        "librosa": {
            "category": "audio_analysis",
            "package_installed": LIBROSA_AVAILABLE,
            "key_configured": True,
            "ready": LIBROSA_AVAILABLE,
            "primary_model": _pm("librosa", "librosa-dsp"),
        },
    }

    ready_count = sum(1 for p in providers.values() if p["ready"])
    total_count = len(providers)

    return {
        "success":       True,
        "ready":         ready_count,
        "total":         total_count,
        "coverage_pct":  round(ready_count / total_count * 100, 1),
        "providers":     providers,
    }

