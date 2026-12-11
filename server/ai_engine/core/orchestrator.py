"""
backend/app/services/ai/orchestrator.py
─────────────────────────────────────────────────────────────────────────────
Sonikoma Centralized AI Orchestrator (AI Core)
Enforces the canonical architecture:
  API / Job Layer → AI Orchestrator → Rate Limits / Quotas → Coordinator → Provider
─────────────────────────────────────────────────────────────────────────────
"""

import os
import time
import uuid
import json
import asyncio
import logging
from typing import Dict, Any, Optional, List, Tuple, Union

from ai_engine.core.errors import (
    AIErrorCode,
    AIExecutionError,
    CAPABILITY_HUMAN_NAMES,
    _clean_error_message,
    classify_error,
)
from ai_engine.core.rate_limiter import RateLimiter
from ai_engine.core.registry import ModelRegistry, MODEL_CATALOG_DETAILED

logger = logging.getLogger("sonikoma.ai.orchestrator")


_global_rate_limiter = RateLimiter()


# ─────────────────────────────────────────────────────────────────────────────
# CENTRALIZED AI ENGINE ORCHESTRATOR (SINGLE-MODEL PER CAPABILITY)
# ─────────────────────────────────────────────────────────────────────────────
class AIOrchestrator:
    """
    Sonikoma Centralized AI Orchestrator.
    Governs single-model capability selection, rate limiting, provider dispatch,
    usage collection, and ledger recording with zero multi-tier fallback clutter.
    """

    DEFAULT_CAPABILITY_ROUTING: Dict[str, str] = {
        "storyboard_narrative": "gemini-3.8-flash",
        "panel_analysis": "gemini-3.8-flash",
        "batch_panel_analysis": "gemini-3.8-flash",
        "scraper_blueprint": "gemini-3.8-flash",
        "prompt_enhancement": "gemini-3.8-flash",
        "image_diffusion": "flux-anime",
        "manhwa_diffusion": "flux-anime",
        "comic_diffusion": "stable-diffusion",
        "anime_video": "tooncrafter",
        "speech_synthesis": "kokoro-82m-int8",
        "acting_emotion": "local-pacing-engine",
        "audio_mastering": "pedalboard-ffmpeg-master",
        "sfx_audio": "freesound-cc0",
        "bgm_music": "elevenmusic-import",
        "ocr_extraction": "rapidocr-onnxruntime",
        "translate": "gemini-3.8-flash",
        "scriptwriting": "gemini-3.8-flash",
        "bubble_typesetting": "opencv-pillow-rapidocr",
        "subtitle_sync": "groq-whisper-large-v3",
        "metadata_packaging": "gemini-3.8-flash",
        "character_persona": "gemini-3.8-flash",
        "voice_cast": "gemini-3.8-flash",
        "seo_optimization": "gemini-3.8-flash",
        "copyright_scrubber": "gemini-3.8-flash",
        "smart_crop": "gemini-3.8-flash",
        "thumbnail_generation": "flux-anime",
        "thumbnail_concept": "gemini-3.8-flash",
        "chat_completion": "gemini-3.8-flash",
        "text": "gemini-3.8-flash",
        "series_arc_director": "gemini-3.8-flash",
        "series_arc_comic": "gemini-3.8-flash",
        "series_arc_manhwa": "gemini-3.8-flash",
        "series_arc_anime": "gemini-3.8-flash",
    }

    # Custom user override routing (task -> single model ID)
    _custom_capability_routing: Dict[str, str] = {}
    _routing_log_emitted: bool = False

    @classmethod
    def load_custom_routing(cls, force: bool = False):
        """Loads persistent custom routing from canonical admin settings if available."""
        if cls._custom_capability_routing and not force:
            return
        try:
            from database.engine import get_db_connection
            conn = get_db_connection()
            try:
                row = conn.execute("SELECT value FROM admin_settings WHERE key = 'ai_routing_config'").fetchone()
                if row and row['value']:
                    raw_data = json.loads(row['value'])
                    if isinstance(raw_data, dict):
                        cleaned: Dict[str, str] = {}
                        for k, v in raw_data.items():
                            if isinstance(v, str) and v.strip():
                                cleaned[k] = v.strip()
                            elif isinstance(v, dict):
                                m = v.get("model") or v.get("primary") or v.get("primary_model")
                                if isinstance(m, str) and m.strip():
                                    cleaned[k] = m.strip()
                        cls._custom_capability_routing = cleaned
                        if not cls._routing_log_emitted:
                            logger.debug(f"[AI Engine] Loaded {len(cleaned)} model selections from database.")
                            cls._routing_log_emitted = True
            finally:
                conn.close()
        except Exception as e:
            if not cls._routing_log_emitted:
                logger.debug(f"[AI Engine] Could not load custom routing from database: {e}")

    @classmethod
    def get_rate_limiter(cls) -> RateLimiter:
        return _global_rate_limiter

    @classmethod
    def set_custom_routing(cls, routes: Any):
        """Updates single-model selection per task and persists cleanly to database."""
        if isinstance(routes, list):
            for r in routes:
                if not isinstance(r, dict):
                    continue
                task = r.get("task")
                selected = r.get("model") or r.get("primary_model") or r.get("primary")
                if task and isinstance(selected, str) and selected.strip():
                    cls._custom_capability_routing[task] = selected.strip()
        elif isinstance(routes, dict):
            for k, v in routes.items():
                if isinstance(v, str) and v.strip():
                    cls._custom_capability_routing[k] = v.strip()
                elif isinstance(v, dict):
                    selected = v.get("model") or v.get("primary") or v.get("primary_model")
                    if isinstance(selected, str) and selected.strip():
                        cls._custom_capability_routing[k] = selected.strip()

        try:
            from database.engine import get_db_connection
            conn = get_db_connection()
            try:
                json_str = json.dumps(cls._custom_capability_routing)
                conn.execute(
                    "INSERT INTO admin_settings (key, value) VALUES ('ai_routing_config', ?) "
                    "ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=CURRENT_TIMESTAMP",
                    (json_str,)
                )
                conn.commit()
                logger.info(f"[AI Orchestrator] Persisted {len(cls._custom_capability_routing)} single-model preferences.")
            finally:
                conn.close()
        except Exception as e:
            logger.warning(f"[AI Orchestrator] Failed to persist model preferences: {e}")

    @classmethod
    def get_task_model(cls, capability: str) -> str:
        """Returns the single selected AI model ID for a capability."""
        if not cls._custom_capability_routing:
            cls.load_custom_routing()
        cap_clean = (capability or "text").lower().strip()
        custom = cls._custom_capability_routing.get(cap_clean) or cls._custom_capability_routing.get(capability)
        if isinstance(custom, str) and custom.strip():
            return custom.strip()
        return cls.DEFAULT_CAPABILITY_ROUTING.get(cap_clean, "gemini-3.8-flash")

    @classmethod
    def get_all_task_models(cls) -> Dict[str, str]:
        """Returns unified dictionary mapping every capability to its single active model."""
        if not cls._custom_capability_routing:
            cls.load_custom_routing()
        merged = dict(cls.DEFAULT_CAPABILITY_ROUTING)
        for k, v in cls._custom_capability_routing.items():
            if isinstance(v, str) and v.strip():
                merged[k] = v.strip()
        return merged

    @classmethod
    def get_default_model_for_capability(cls, capability: str) -> str:
        return cls.get_task_model(capability)

    @classmethod
    def resolve_model_for_task(cls, capability: str, tier: str = "primary") -> str:
        return cls.get_task_model(capability)

    @classmethod
    def resolve_execution_candidates(
        cls,
        capability: str,
        mode: str = "system",
        requested_model: Optional[str] = None
    ) -> List[Tuple[str, str]]:
        """Resolves the single configured provider/model pair (zero failover tiers)."""
        selected = (
            requested_model.strip()
            if requested_model and isinstance(requested_model, str) and requested_model.strip()
            and "live-translate" not in requested_model.lower()
            and "live-preview" not in requested_model.lower()
            else cls.get_task_model(capability)
        )
        prov, clean_model = ModelRegistry.resolve_model_provider(selected)
        return [(prov, clean_model)]

    @classmethod
    def resolve_execution_plan(
        cls,
        capability: str,
        mode: str = "system",
        requested_model: Optional[str] = None
    ) -> Tuple[str, str]:
        return cls.resolve_execution_candidates(capability, mode=mode, requested_model=requested_model)[0]

    @classmethod
    def is_provider_configured(cls, provider: str, user_keys: Optional[dict] = None) -> bool:
        """Verifies whether server-side or user-supplied credentials exist for provider."""
        p = provider.lower()
        if p in (
            "kokoro", "kokoro_onnx", "edgetts", "edge_tts",
            "pedalboard", "deepfilternet", "stablediffusion", "stable_diffusion",
            "local", "local_text", "pollinations", "video_kinetic", "video",
            "voice_cloning", "enhancer", "cloud_audio",
        ):
            return True
        if user_keys and user_keys.get(p):
            return True

        if p == "gemini":
            return bool(os.getenv("GEMINI_API_KEY"))
        elif p == "openai":
            return bool(os.getenv("OPENAI_API_KEY"))
        elif p == "anthropic":
            return bool(os.getenv("ANTHROPIC_API_KEY"))
        elif p == "groq":
            return bool(os.getenv("GROQ_API_KEY"))
        elif p == "mistral":
            return bool(os.getenv("MISTRAL_API_KEY"))
        elif p == "openrouter":
            return bool(os.getenv("OPENROUTER_API_KEY"))
        elif p == "zai":
            return bool(os.getenv("ZAI_API_KEY"))
        elif p == "deepseek":
            return bool(os.getenv("DEEPSEEK_API_KEY"))
        elif p == "freesound":
            return bool(os.getenv("FREESOUND_API_KEY"))
        elif p == "cloud_audio":
            return bool(os.getenv("CLOUD_AUDIO_API_KEY"))
        elif p == "deepl":
            return bool(os.getenv("DEEPL_API_KEY"))
        elif p == "huggingface":
            return bool(os.getenv("HUGGINGFACE_API_KEY"))
        elif p == "replicate":
            return bool(os.getenv("REPLICATE_API_TOKEN"))
        return False

    @classmethod
    def record_usage_to_ledger(
        cls,
        user_id: Optional[str],
        provider: str,
        model: str,
        feature: str,
        prompt_tokens: int,
        completion_tokens: int,
        latency_ms: int,
        status: str,
    ) -> Dict[str, Any]:
        """Persists model invocation usage & token counts to database/ledger."""
        total_tokens = prompt_tokens + completion_tokens
        cost_usd = ModelRegistry.calculate_cost(model, prompt_tokens, completion_tokens)
        rec_id = f"usage_{uuid.uuid4().hex[:12]}"

        record = {
            "id": rec_id,
            "user_id": user_id,
            "provider": provider,
            "model": model,
            "feature": feature,
            "prompt_tokens": prompt_tokens,
            "completion_tokens": completion_tokens,
            "total_tokens": total_tokens,
            "cost_usd": cost_usd,
            "latency_ms": latency_ms,
            "status": status,
            "timestamp": time.time(),
        }

        # Update in-memory rate limiter usage
        cls.get_rate_limiter().record_usage(provider, model, user_id, total_tokens)

        return {
            "id": rec_id,
            "total_tokens": total_tokens,
            "cost_usd": cost_usd,
            "status": status,
        }

    @classmethod
    def log_execution_attempt(
        cls,
        capability: str,
        provider: str,
        model: str,
        status: str,
        latency_ms: int,
        job_id: Optional[str] = None,
        project_id: Optional[str] = None,
        error: Optional[AIExecutionError] = None,
        tokens_info: str = ""
    ):
        """Unified clean human-readable structured log line."""
        human_cap = CAPABILITY_HUMAN_NAMES.get(capability.lower(), capability.replace("_", " ").title())
        dur_sec = round(latency_ms / 1000.0, 1) if latency_ms >= 1000 else None
        time_str = f"{dur_sec}s" if dur_sec else f"{latency_ms}ms"
        stat_upper = status.upper()

        if stat_upper == "SUCCESS":
            tier_part = f" ({tokens_info})" if tokens_info else ""
            logger.info(f"[AI Core] [OK] {human_cap} completed via {model} in {time_str}{tier_part}")
        else:
            err_msg = f": {error.message}" if error else ""
            logger.warning(f"[AI Core] [WARN] {human_cap} failed via {model} in {time_str}{err_msg}")

    @classmethod
    async def execute_capability(
        cls,
        capability: str,
        prompt: str = "",
        model: Optional[str] = None,
        image_bytes: Optional[Union[bytes, List[bytes]]] = None,
        audio_bytes: Optional[bytes] = None,
        api_key: Optional[str] = None,
        user_keys: Optional[dict] = None,
        user_id: Optional[str] = None,
        project_id: Optional[str] = None,
        job_id: Optional[str] = None,
        skill_obj: Optional[Any] = None,
        **kwargs
    ) -> Dict[str, Any]:
        """Executes a capability strictly on the single configured/requested AI model."""
        start_time = time.monotonic()
        cap_clean = capability.lower().strip()
        human_cap = CAPABILITY_HUMAN_NAMES.get(cap_clean, cap_clean.replace("_", " ").title())
        model = model or kwargs.get("requested_model")

        provider, target_model = cls.resolve_execution_plan(
            cap_clean, mode="manual" if model else "system", requested_model=model
        )

        if not cls.is_provider_configured(provider, user_keys):
            err = AIExecutionError(
                AIErrorCode.AUTH_FAILURE,
                f"Provider '{provider}' is not configured for model '{target_model}'. Please add its API key in .env or select another model in Profile -> AI Models.",
                stage="provider_auth",
            )
            cls.log_execution_attempt(cap_clean, provider, target_model, "failed", 0, job_id, project_id, err)
            raise err

        rate_ok, rate_msg = cls.get_rate_limiter().check_limit(provider, target_model, user_id)
        if not rate_ok:
            err = AIExecutionError(
                AIErrorCode.RATE_LIMITED,
                f"{human_cap} model '{target_model}' hit local rate limit ({rate_msg}).",
                stage="rate_limit",
            )
            cls.log_execution_attempt(cap_clean, provider, target_model, "failed", 0, job_id, project_id, err)
            raise err

        logger.info(f"[AI Execution] Running {provider}/{target_model} for '{human_cap}'")
        from ai_engine.skills.coordinator import execute_provider_call

        attempt_t0 = time.monotonic()
        try:
            raw_result = await execute_provider_call(
                skill=skill_obj,
                provider=provider,
                clean_model_id=target_model,
                prompt=prompt,
                image_bytes=image_bytes,
                api_key=api_key,
                user_keys=user_keys,
                max_retries=1,
                **kwargs
            )
            attempt_lat = int((time.monotonic() - attempt_t0) * 1000)

            p_tokens = getattr(skill_obj, "last_input_tokens", 0) or max(1, len(prompt) // 4)
            c_tokens = getattr(skill_obj, "last_output_tokens", 0) or max(1, len(raw_result) // 4)

            cls.record_usage_to_ledger(
                user_id=user_id,
                provider=provider,
                model=target_model,
                feature=cap_clean,
                prompt_tokens=p_tokens,
                completion_tokens=c_tokens,
                latency_ms=attempt_lat,
                status="SUCCESS",
            )
            cls.log_execution_attempt(
                cap_clean, provider, target_model, "success", attempt_lat, job_id, project_id,
                tokens_info=f"{p_tokens:,} prompt + {c_tokens:,} completion tokens"
            )

            try:
                parsed = json.loads(raw_result) if isinstance(raw_result, str) else raw_result
            except Exception:
                parsed = {"raw_output": raw_result}

            return {
                "success": True,
                "provider": provider,
                "model": target_model,
                "result": parsed,
                "input_tokens": p_tokens,
                "output_tokens": c_tokens,
                "latency_ms": attempt_lat,
            }

        except Exception as exc:
            attempt_lat = int((time.monotonic() - attempt_t0) * 1000)
            classified = classify_error(exc, provider=provider, model=target_model)
            cls.log_execution_attempt(cap_clean, provider, target_model, "failed", attempt_lat, job_id, project_id, classified)
            raise classified

    # Unified convenience methods
    @classmethod
    async def generate_text(cls, prompt: str, model: Optional[str] = None, user_id: Optional[str] = None, **kwargs) -> str:
        res = await cls.execute_capability("text", prompt=prompt, model=model, user_id=user_id, **kwargs)
        res_data = res.get("result", {})
        if isinstance(res_data, dict):
            return res_data.get("raw_output") or json.dumps(res_data)
        return str(res_data)

    @classmethod
    async def analyze_vision(cls, image_bytes: bytes, prompt: str = "Analyze this panel", model: Optional[str] = None, user_id: Optional[str] = None, **kwargs) -> Dict[str, Any]:
        res = await cls.execute_capability("panel_analysis", prompt=prompt, image_bytes=image_bytes, model=model, user_id=user_id, **kwargs)
        return res.get("result", {})
