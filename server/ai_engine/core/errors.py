"""
server/ai_engine/core/errors.py
─────────────────────────────────────────────────────────────────────────────
Canonical AI error codes, structured exception, and provider error classifier.
─────────────────────────────────────────────────────────────────────────────
"""

import re
from enum import Enum
from typing import Any, Dict, Optional, Tuple


class AIErrorCode(str, Enum):
    PROVIDER_UNAVAILABLE = "PROVIDER_UNAVAILABLE"
    MODEL_NOT_FOUND = "MODEL_NOT_FOUND"
    AUTH_FAILURE = "AUTH_FAILURE"
    RATE_LIMITED = "RATE_LIMITED"
    TIMEOUT = "TIMEOUT"
    INVALID_REQUEST = "INVALID_REQUEST"
    INSUFFICIENT_CREDITS = "INSUFFICIENT_CREDITS"
    DEPENDENCY_FAILURE = "DEPENDENCY_FAILURE"
    INTERNAL_ERROR = "INTERNAL_ERROR"


CAPABILITY_HUMAN_NAMES: Dict[str, str] = {
    "panel_analysis": "Panel Vision Analysis",
    "batch_panel_analysis": "Batch Panel Vision Analysis",
    "storyboard_narrative": "Story Narrative",
    "smart_crop": "AI Smart Crop",
    "speech_synthesis": "Voice Generation",
    "tts": "Voice Generation",
    "translate": "Dialogue Translation",
    "character_persona": "Character Casting",
    "seo_optimization": "SEO Optimization",
    "sfx_audio": "SFX Generation",
    "bgm_vibe": "BGM Match",
    "prompt_enhancement": "Prompt Optimization",
    "script_dramatization": "Script Dramatization",
    "voice_casting": "Voice Casting",
    "copyright_scrubber": "Copyright Scrubbing",
    "thumbnail_concept": "Thumbnail Concept",
    "thumbnail_layout": "Thumbnail Layout",
    "thumbnail_visual_comp": "Thumbnail Visual",
    "thumbnail_generation": "YouTube Thumbnail Synthesis",
    "video_seo_metadata": "Video SEO",
}


class AIExecutionError(Exception):
    """Structured error raised during AI capability execution."""

    def __init__(
        self,
        error_code: AIErrorCode,
        message: str,
        provider: Optional[str] = None,
        model: Optional[str] = None,
        stage: Optional[str] = None,
        original_exception: Optional[Exception] = None,
    ):
        super().__init__(message)
        self.error_code = error_code
        self.message = message
        self.provider = provider
        self.model = model
        self.stage = stage
        self.original_exception = original_exception

    def to_dict(self) -> Dict[str, Any]:
        return {
            "error_code": self.error_code.value if isinstance(self.error_code, AIErrorCode) else str(self.error_code),
            "error_message": self.message,
            "provider": self.provider,
            "model": self.model,
            "stage": self.stage,
        }


def _clean_error_message(
    exc: Exception,
    provider: Optional[str] = None,
    model: Optional[str] = None,
) -> Tuple[AIErrorCode, str]:
    """Parse raw provider exceptions into canonical AIErrorCode and a user-friendly message."""
    err_str = str(exc)
    err_lower = err_str.lower()
    prov_label = (provider or "AI Provider").capitalize()
    model_label = model or "default model"

    if "missing" in err_lower and ("key" in err_lower or "token" in err_lower):
        return (AIErrorCode.AUTH_FAILURE, err_str)

    if "429" in err_lower or "quota" in err_lower or "rate limit" in err_lower or "resource_exhausted" in err_lower:
        if "free_tier_requests" in err_lower or "freetier" in err_lower or "generaterequestsperday" in err_lower:
            return (
                AIErrorCode.RATE_LIMITED,
                f"Google Gemini Free Tier daily quota exhausted (limit reached on {model_label}). "
                "Please enable pay-as-you-go billing in Google AI Studio or switch to another model in AI Settings.",
            )

        retry_match = re.search(r"retry in\s+([0-9\.]+)s", err_str, re.IGNORECASE)
        if retry_match:
            sec = max(1, int(float(retry_match.group(1))))
            return (
                AIErrorCode.RATE_LIMITED,
                f"Rate limit exceeded on {prov_label} ({model_label}). Please wait {sec}s or upgrade your quota plan.",
            )

        return (
            AIErrorCode.RATE_LIMITED,
            f"Rate limit or request quota exceeded on {prov_label} for model '{model_label}'. Please retry shortly or switch models in AI Routing.",
        )

    if "insufficient credits" in err_lower or "low credit balance" in err_lower:
        return (
            AIErrorCode.INSUFFICIENT_CREDITS,
            f"Insufficient credits to execute AI request with model '{model_label}'. Please add credits to continue.",
        )

    if "404" in err_lower or "not found" in err_lower or "model not found" in err_lower:
        return (
            AIErrorCode.MODEL_NOT_FOUND,
            f"Model '{model_label}' was not found or is unsupported on {prov_label}. Please select a different model.",
        )

    if (
        "401" in err_lower
        or "403" in err_lower
        or "api key" in err_lower
        or "permission" in err_lower
        or "unauthorized" in err_lower
        or "forbidden" in err_lower
    ):
        return (
            AIErrorCode.AUTH_FAILURE,
            f"Invalid or unauthorized API key for {prov_label}. Please check your API key in website settings (AI Vault) or .env file.",
        )

    if (
        "503" in err_lower
        or "unavailable" in err_lower
        or "connection" in err_lower
        or "econnrefused" in err_lower
        or "dns" in err_lower
        or "getaddrinfo" in err_lower
    ):
        return (
            AIErrorCode.PROVIDER_UNAVAILABLE,
            f"{prov_label} service is temporarily unavailable or unreachable. Please try again in a few moments.",
        )

    if "timeout" in err_lower or "timed out" in err_lower:
        return (
            AIErrorCode.TIMEOUT,
            f"Request to {prov_label} timed out for model '{model_label}'. The provider took too long to respond.",
        )

    if "400" in err_lower or "422" in err_lower or "validation" in err_lower or "invalid" in err_lower:
        msg_match = re.search(r"['\"]message['\"]\s*:\s*['\"]([^'\"]+)['\"]", err_str)
        short_detail = msg_match.group(1) if msg_match else err_str[:160]
        return (AIErrorCode.INVALID_REQUEST, f"Invalid request for {prov_label} ({model_label}): {short_detail}")

    msg_match = re.search(r"['\"]message['\"]\s*:\s*['\"]([^'\"]+)['\"]", err_str)
    if msg_match:
        return (AIErrorCode.INTERNAL_ERROR, f"{prov_label} error: {msg_match.group(1)}")

    clean_fallback = err_str[:200] if len(err_str) > 200 else err_str
    return (AIErrorCode.INTERNAL_ERROR, f"{prov_label} error ({model_label}): {clean_fallback}")


def classify_error(
    exc: Exception,
    provider: Optional[str] = None,
    model: Optional[str] = None,
) -> AIExecutionError:
    """Classify any raw Python/network/provider exception into canonical AIErrorCode with clean message."""
    code, clean_msg = _clean_error_message(exc, provider=provider, model=model)
    return AIExecutionError(code, clean_msg, provider, model, original_exception=exc)
