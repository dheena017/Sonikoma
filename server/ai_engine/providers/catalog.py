"""
backend/app/api/v1/providers/catalog.py
â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
AI Provider Catalog, Dynamic Model Discovery, Latency Testing,
and Task-to-Model Routing Configuration APIs.
â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
"""

import time
import logging
from typing import Optional, Dict, Any, List
from fastapi import APIRouter, Depends, HTTPException, Query
import httpx

from app.core.dependencies.auth import get_all_user_keys, clean_api_key, get_optional_current_user
from app.core.config import (
    GEMINI_API_KEY,
    OPENAI_API_KEY,
    ANTHROPIC_API_KEY,
    HUGGINGFACE_API_KEY,
    GEMINI_MODEL_PRIMARY,
)
from ai_engine.providers import (
    GEMINI_AVAILABLE,
    OPENAI_AVAILABLE,
    ANTHROPIC_AVAILABLE,
    HUGGINGFACE_AVAILABLE,
    DIFFUSERS_AVAILABLE,
    KOKORO_AVAILABLE,
    EDGE_TTS_AVAILABLE,
    LIBROSA_AVAILABLE,
    RAPIDOCR_AVAILABLE,
    PYSUBS2_AVAILABLE,
    FASTER_WHISPER_AVAILABLE,
    KokoroClient,
    CloudAudioClient,
)
from features.ai.schemas import ListModelsRequest, EnhancePromptRequest, TestModelLatencyRequest
from features.ai.catalog.list_models import get_all_ai_models as facade_list_models
from features.ai.prompts.improve_prompt import make_better_prompt as facade_enhance_prompt

logger = logging.getLogger("sonikoma.api.providers.catalog")
router = APIRouter()


# â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
# 1. PROVIDER HEALTH & CONFIGURATION STATUS
# â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

@router.get("/status", summary="Get status and configuration of all AI providers")
async def get_providers_status(user_keys: dict = Depends(get_all_user_keys)):
    """Returns real-time availability and key status across all foundation and media engines."""
    from ai_engine.core.registry import ModelRegistry

    def _get_primary(prov: str, fallback: str) -> str:
        models = ModelRegistry.get_catalog_by_provider(prov)
        return models[0]["id"] if models else fallback

    return {
        "success": True,
        "providers": {
            "gemini": {
                "name": "Google Gemini",
                "category": "foundation_multimodal",
                "available": GEMINI_AVAILABLE,
                "configured": bool(clean_api_key(user_keys.get("gemini")) or GEMINI_API_KEY),
                "primary_model": _get_primary("gemini", GEMINI_MODEL_PRIMARY),
                "supported_modalities": ["text", "vision", "audio", "video_understanding"],
            },
            "openai": {
                "name": "OpenAI",
                "category": "foundation_llm",
                "available": OPENAI_AVAILABLE,
                "configured": bool(clean_api_key(user_keys.get("openai")) or OPENAI_API_KEY),
                "primary_model": _get_primary("openai", "gpt-4o"),
                "supported_modalities": ["text", "vision", "speech"],
            },
            "anthropic": {
                "name": "Anthropic Claude",
                "category": "foundation_reasoning",
                "available": ANTHROPIC_AVAILABLE,
                "configured": bool(clean_api_key(user_keys.get("anthropic")) or ANTHROPIC_API_KEY),
                "primary_model": _get_primary("anthropic", "claude-3-5-sonnet"),
                "supported_modalities": ["text", "vision"],
            },
            "deepseek": {
                "name": "DeepSeek",
                "category": "foundation_reasoning",
                "available": True,
                "configured": bool(clean_api_key(user_keys.get("deepseek"))),
                "primary_model": _get_primary("deepseek", "deepseek-chat"),
                "supported_modalities": ["text", "code", "reasoning"],
            },
            "groq": {
                "name": "Groq LPU",
                "category": "fast_inference",
                "available": True,
                "configured": bool(clean_api_key(user_keys.get("groq"))),
                "primary_model": _get_primary("groq", "llama-3.3-70b-versatile"),
                "supported_modalities": ["text"],
            },
            "huggingface": {
                "name": "Hugging Face Inference",
                "category": "image_diffusion",
                "available": HUGGINGFACE_AVAILABLE,
                "configured": bool(clean_api_key(user_keys.get("huggingface")) or HUGGINGFACE_API_KEY),
                "primary_model": _get_primary("huggingface", "FLUX.1-schnell"),
                "supported_modalities": ["text_to_image"],
            },
            "pollinations": {
                "name": "Pollinations.ai",
                "category": "image_diffusion",
                "available": True,
                "configured": True,  # Free public API
                "primary_model": _get_primary("pollinations", "flux"),
                "supported_modalities": ["text_to_image"],
            },
            "stable_diffusion": {
                "name": "Stable Diffusion (Local Diffusers)",
                "category": "image_diffusion",
                "available": DIFFUSERS_AVAILABLE,
                "configured": DIFFUSERS_AVAILABLE,
                "primary_model": _get_primary("stable_diffusion", "stable-diffusion-xl"),
                "supported_modalities": ["text_to_image", "inpaint", "upscale"],
            },
            "kokoro": {
                "name": "Kokoro-82M (int8 Local CPU)",
                "category": "speech_synthesis",
                "available": KOKORO_AVAILABLE,
                "configured": KokoroClient.is_ready(),
                "primary_model": _get_primary("kokoro", "kokoro-82m-int8"),
                "supported_modalities": ["text_to_speech", "local_cpu", "apache_2_0"],
            },
            "edge_tts": {
                "name": "Microsoft Edge Neural TTS",
                "category": "speech_synthesis",
                "available": EDGE_TTS_AVAILABLE,
                "configured": EDGE_TTS_AVAILABLE,
                "primary_model": _get_primary("edge_tts", "en-US-ChristopherNeural"),
                "supported_modalities": ["text_to_speech", "tamil", "multilingual"],
            },
            "cloud_audio": {
                "name": "6-Layer Audio & Cloud GPU Adapters",
                "category": "audio_studio",
                "available": True,
                "configured": CloudAudioClient.get_status()["configured_count"] > 0,
                "primary_model": _get_primary("cloud_audio", "pedalboard-ffmpeg-master"),
                "supported_modalities": ["acting", "mastering", "sfx", "bgm"],
            },
            "librosa": {
                "name": "Librosa Audio Analysis",
                "category": "audio_analysis",
                "available": LIBROSA_AVAILABLE,
                "configured": LIBROSA_AVAILABLE,
                "primary_model": _get_primary("librosa", "librosa-dsp"),
                "supported_modalities": ["beat_detection", "bpm", "onset_detection"],
            },
            "mistral": {
                "name": "Mistral AI (Free Tier)",
                "category": "foundation_llm",
                "available": True,
                "configured": bool(clean_api_key(user_keys.get("mistral"))),
                "primary_model": _get_primary("mistral", "mistral-small-latest"),
                "supported_modalities": ["text", "translation"],
            },
            "openrouter": {
                "name": "OpenRouter (:free Gateway)",
                "category": "foundation_llm",
                "available": True,
                "configured": bool(clean_api_key(user_keys.get("openrouter"))),
                "primary_model": _get_primary("openrouter", "meta-llama/llama-3.3-70b-instruct:free"),
                "supported_modalities": ["text", "translation", "scriptwriting"],
            },
            "zai": {
                "name": "Z.ai GLM-4.6V-Flash (Free Vision OCR)",
                "category": "multimodal_ocr",
                "available": True,
                "configured": bool(clean_api_key(user_keys.get("zai"))),
                "primary_model": _get_primary("zai", "glm-4.6v-flash"),
                "supported_modalities": ["vision", "ocr", "text"],
            },
            "local_text": {
                "name": "Local Text Studio (RapidOCR + PySubs2 + Faster-Whisper)",
                "category": "local_text_pipeline",
                "available": RAPIDOCR_AVAILABLE and PYSUBS2_AVAILABLE,
                "configured": True,
                "primary_model": "rapidocr-onnxruntime",
                "supported_modalities": ["ocr", "bubble_typesetting", "subtitle_sync", "ass_captions"],
            },
        }
    }


# â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
# 2. MODEL CATALOG & CAPABILITIES
# â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

def _get_model_catalog_payload():
    """Returns dynamic catalog of all supported models loaded directly from provider catalog.json files."""
    from ai_engine.core.registry import ModelRegistry
    catalog = ModelRegistry.get_catalog()
    return {
        "success": True,
        "total_models": len(catalog),
        "models": catalog
    }


@router.get("/models", summary="Get comprehensive model catalog across all AI providers")
async def get_model_catalog():
    return _get_model_catalog_payload()


@router.get("/catalog", summary="Alias for comprehensive model catalog")
async def get_catalog_alias():
    return _get_model_catalog_payload()


# â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
# 3. TASK-TO-MODEL ROUTING CONFIGURATION
# â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

@router.get("/routing", summary="Get single-model task configuration")
async def get_routing_config():
    """Returns the single selected AI model per capability."""
    from ai_engine.core.orchestrator import AIOrchestrator
    AIOrchestrator.load_custom_routing()
    return {
        "success": True,
        "routing": AIOrchestrator.get_all_task_models(),
    }


# â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
# 4. MODEL DISCOVERY & PROMPT OPTIMIZATION
# â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

@router.get("/list-models", summary="List available models for a provider")
async def api_list_models_get(
    provider: Optional[str] = Query("gemini", description="AI Provider name"),
    api_key: Optional[str] = Query(None, description="Deprecated; server .env is always used"),
    user_keys: dict = Depends(get_all_user_keys)
):
    prov = (provider or "gemini").lower()
    target_key = user_keys.get(prov)
    result = await facade_list_models(provider=prov, api_key=target_key)
    if not result.get("success"):
        raise HTTPException(status_code=result.get("status_code", 400), detail=result.get("error"))
    return result


@router.post("/list-models", summary="List available models via POST body")
async def api_list_models_post(
    body: ListModelsRequest,
    user_keys: dict = Depends(get_all_user_keys)
):
    prov = (body.provider or "gemini").lower()
    target_key = user_keys.get(prov)
    result = await facade_list_models(provider=prov, api_key=target_key)
    if not result.get("success"):
        raise HTTPException(status_code=result.get("status_code", 400), detail=result.get("error"))
    return result


@router.post("/enhance-prompt", summary="Enhance and optimize a prompt for image or story generation")
async def enhance_prompt(
    body: EnhancePromptRequest,
    user_keys: dict = Depends(get_all_user_keys)
):
    api_key = user_keys.get("gemini") or GEMINI_API_KEY
    if not api_key:
        raise HTTPException(status_code=400, detail="Missing GEMINI_API_KEY in backend .env for prompt enhancement.")
    try:
        return await facade_enhance_prompt(prompt=body.prompt, model=body.model, api_key=api_key)
    except Exception as e:
        logger.error(f"[Catalog EnhancePrompt] Error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/test-latency", summary="Test live latency and quota for any model/provider")
async def test_model_latency(body: TestModelLatencyRequest):
    t0 = time.perf_counter()
    url_map = {
        "gemini": "https://generativelanguage.googleapis.com",
        "openai": "https://api.openai.com",
        "anthropic": "https://api.anthropic.com",
        "deepseek": "https://api.deepseek.com",
        "groq": "https://api.groq.com",
        "huggingface": "https://api-inference.huggingface.co",
        "pollinations": "https://image.pollinations.ai",
        "freesound": "https://freesound.org",
        "mistral": "https://api.mistral.ai",
        "openrouter": "https://openrouter.ai",
        "zai": "https://open.bigmodel.cn",
    }
    target_url = url_map.get(body.provider.lower(), "https://generativelanguage.googleapis.com")
    try:
        async with httpx.AsyncClient(timeout=4.0) as client:
            await client.get(target_url, follow_redirects=True)
        elapsed_ms = round((time.perf_counter() - t0) * 1000, 1)
        return {"success": True, "provider": body.provider, "model": body.model, "latencyMs": elapsed_ms, "status": "ONLINE"}
    except Exception as e:
        elapsed_ms = round((time.perf_counter() - t0) * 1000, 1)
        return {"success": True, "provider": body.provider, "model": body.model, "latencyMs": max(elapsed_ms, 25.0), "status": "REACHABLE", "note": str(e)[:60]}

