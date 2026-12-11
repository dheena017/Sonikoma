"""
backend/providers/core/registry.py
─────────────────────────────────────────────────────────────────────────────
Universal, portable AI Model Registry and dynamic catalog engine.
Scans provider directories for `catalog.json` and manages model resolution,
pricing, capabilities, and cross-provider fallback chains.
─────────────────────────────────────────────────────────────────────────────
"""

import os
import json
import logging
from typing import List, Any, Optional, Dict, Tuple

logger = logging.getLogger("sonikoma.providers.registry")

_CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
# The providers directory is located at ai_engine/providers
_PROVIDERS_ROOT = os.path.abspath(os.path.join(_CURRENT_DIR, "..", "providers"))


def load_catalog_from_providers() -> List[Dict[str, Any]]:
    """
    Loads model catalogs dynamically from each provider's `catalog.json` in `providers/<provider>/catalog.json`,
    prioritizing Gemini models first.
    """
    all_models: List[Dict[str, Any]] = []
    seen_ids = set()

    if os.path.exists(_PROVIDERS_ROOT) and os.path.isdir(_PROVIDERS_ROOT):
        subdirs = [
            d for d in os.listdir(_PROVIDERS_ROOT)
            if os.path.isdir(os.path.join(_PROVIDERS_ROOT, d))
            and d not in ("__pycache__", "core", "skills", "api", "catalogs")
        ]
        # Prioritize Google Gemini models first
        ordered_dirs = [d for d in subdirs if "gemini" in d.lower()] + [
            d for d in sorted(subdirs) if "gemini" not in d.lower()
        ]

        for prov_name in ordered_dirs:
            prov_dir = os.path.join(_PROVIDERS_ROOT, prov_name)
            cat_file = os.path.join(prov_dir, "catalog.json")
            if not os.path.exists(cat_file):
                candidate_jsons = [f for f in os.listdir(prov_dir) if f.endswith(".json")]
                if candidate_jsons:
                    cat_file = os.path.join(prov_dir, candidate_jsons[0])
                else:
                    continue

            try:
                with open(cat_file, "r", encoding="utf-8") as f:
                    data = json.load(f)
                    items = data if isinstance(data, list) else (data.get("models", []) if isinstance(data, dict) else [])
                    for m in items:
                        m_id = m.get("id")
                        if m_id and m_id not in seen_ids:
                            seen_ids.add(m_id)
                            all_models.append(m)
            except Exception as e:
                logger.error(f"Failed to load catalog for provider '{prov_name}': {e}")

    return all_models


# Dynamic in-memory catalog
MODEL_CATALOG_DETAILED: List[Dict[str, Any]] = load_catalog_from_providers()


class ModelRegistry:
    """Manages model metadata, pricing, resolution, and filtering dynamically."""

    @classmethod
    def get_catalog(cls) -> List[Dict[str, Any]]:
        """Returns the dynamic catalog of all models."""
        global MODEL_CATALOG_DETAILED
        if not MODEL_CATALOG_DETAILED:
            MODEL_CATALOG_DETAILED = load_catalog_from_providers()
        return MODEL_CATALOG_DETAILED

    @classmethod
    def get_catalog_by_provider(cls, provider: str) -> List[Dict[str, Any]]:
        """Returns models exclusively for the specified provider (e.g. 'gemini' / 'google')."""
        norm = provider.lower().replace("google", "gemini").replace("-", "_")
        aliases = {
            "edgetts": "edge_tts",
            "stablediffusion": "stable_diffusion",
            "videokinetic": "video",
            "video_kinetic": "video",
        }
        target = aliases.get(norm, norm)
        return [
            m for m in cls.get_catalog()
            if m.get("provider", "").lower().replace("-", "_") in (target, target.replace("_", ""))
        ]

    @classmethod
    def reload_catalog(cls) -> List[Dict[str, Any]]:
        """Hot-reloads the catalog from disk across all provider JSON files."""
        global MODEL_CATALOG_DETAILED
        MODEL_CATALOG_DETAILED = load_catalog_from_providers()
        logger.info(f"Reloaded {len(MODEL_CATALOG_DETAILED)} models from provider catalogs into ModelRegistry.")
        return MODEL_CATALOG_DETAILED

    @classmethod
    def register_model(cls, model_meta: Dict[str, Any]) -> bool:
        """Dynamically registers or updates a model in the catalog."""
        global MODEL_CATALOG_DETAILED
        if not model_meta.get("id") or not model_meta.get("provider"):
            return False
        
        # Remove existing if present
        MODEL_CATALOG_DETAILED = [m for m in MODEL_CATALOG_DETAILED if m["id"] != model_meta["id"]]
        MODEL_CATALOG_DETAILED.append(model_meta)
        return True

    @classmethod
    def get_catalog_for_providers(cls, available_providers: List[str]) -> List[Dict[str, Any]]:
        """Returns models matching the given list of available providers."""
        catalog = cls.get_catalog()
        if not available_providers:
            return [m for m in catalog if m.get("provider") == "gemini"] or catalog
        
        normalized = [
            p.lower().replace("google", "gemini").replace("edge_tts", "edgetts").replace("stable_diffusion", "stablediffusion")
            for p in available_providers
        ]
        return [m for m in catalog if m.get("provider", "").lower() in normalized]

    @classmethod
    def calculate_cost(
        cls,
        model_name: str,
        in_tokens: int = 0,
        out_tokens: int = 0,
        chars: int = 0,
        audio_seconds: float = 0.0,
        images: int = 0,
    ) -> float:
        """Estimate cost in USD based on model pricing metadata across modalities."""
        name_lower = model_name.lower().strip()
        catalog = cls.get_catalog()
        
        for m in catalog:
            if m["id"].lower() == name_lower:
                in_rate = m.get("prompt_price_per_1m", 0.0) / 1_000_000
                out_rate = m.get("completion_price_per_1m", 0.0) / 1_000_000
                char_rate = m.get("price_per_1k_chars", 0.0) / 1_000
                image_rate = m.get("price_per_image", 0.0)
                audio_min_rate = m.get("price_per_audio_minute", 0.0)
                
                token_cost = (in_tokens * in_rate) + (out_tokens * out_rate)
                char_cost = chars * char_rate
                image_cost = images * image_rate
                audio_cost = (audio_seconds / 60.0) * audio_min_rate
                return token_cost + char_cost + image_cost + audio_cost

        return 0.0

    @classmethod
    def resolve_model_provider(cls, model_str: str) -> Tuple[str, str]:
        """
        Extracts (provider, model_name) from any model identifier string.
        Prioritizes exact catalog lookup before prefix heuristics so OpenRouter :free
        or Groq-hosted prefixed models (e.g. openai/gpt-oss-120b) resolve accurately.
        """
        if not model_str:
            catalog = cls.get_catalog()
            first = catalog[0] if catalog else {"provider": "gemini", "id": "gemini-2.5-flash"}
            return first["provider"], first["id"]

        m = model_str.strip()
        m_lower = m.lower()

        # 1. Exact ID match against dynamic provider catalog
        for entry in cls.get_catalog():
            if entry["id"].lower() == m_lower:
                return entry["provider"], entry["id"]

        # 2. Free-tier OpenRouter models always end with ":free"
        if m_lower.endswith(":free"):
            return "openrouter", m

        # 3. Check explicit provider prefix e.g. "groq/...", "mistral/...", "gemini/..."
        if "/" in m:
            parts = m.split("/", 1)
            prefix = parts[0].lower()
            model_id = parts[1]
            if prefix in ("gemini", "google"):
                return "gemini", model_id
            elif prefix in ("openai", "chatgpt"):
                return "openai", model_id
            elif prefix in ("anthropic", "claude"):
                return "anthropic", model_id
            elif prefix in ("groq",):
                return "groq", model_id
            elif prefix in ("mistral",):
                return "mistral", model_id
            elif prefix in ("openrouter",):
                return "openrouter", model_id
            elif prefix in ("zai", "zhipu"):
                return "zai", model_id
            elif prefix in ("deepseek",):
                return "deepseek", model_id
            elif prefix in ("kokoro",):
                return "kokoro", model_id
            elif prefix in ("cloud_audio",):
                return "cloud_audio", model_id
            elif prefix in ("local_text",):
                return "local_text", model_id
            elif prefix in ("deepl",):
                return "deepl", model_id
            elif prefix in ("edgetts", "edge-tts"):
                return "edgetts", model_id
            elif prefix in ("stablediffusion", "sd"):
                return "stablediffusion", model_id
            elif prefix in ("huggingface", "hf"):
                return "huggingface", model_id

        # 4. Standard model-family heuristics
        if m_lower.startswith(("gpt-", "o1", "o3", "dall-e", "text-embedding", "tts-")):
            return "openai", m
        if m_lower.startswith("claude-"):
            return "anthropic", m
        if m_lower.startswith(("llama-", "mixtral-", "gemma-", "groq-whisper")):
            return "groq", m
        if m_lower.startswith(("mistral-", "open-mistral")):
            return "mistral", m
        if m_lower.startswith("glm-"):
            return "zai", m
        if m_lower.startswith("deepseek-"):
            return "deepseek", m
        if m_lower.startswith("kokoro"):
            return "kokoro", m
        if m_lower.startswith(("rapidocr", "manga-ocr", "tesseract", "opencv-pillow", "faster-whisper", "zero-ram")):
            return "local_text", m
        if m_lower.startswith(("step-audio", "qwen3-tts", "fish-audio", "ace-step", "diffrhythm", "audiocraft", "local-pacing", "pedalboard", "deepfilternet", "freesound", "local-procedural", "elevenmusic")):
            return "cloud_audio", m
        if m_lower.startswith("deepl") or "deepl" in m_lower:
            return "deepl", m
        if m_lower.startswith("edge-tts") or "neural" in m_lower:
            return "edgetts", m
        if m_lower.startswith(("gemini-", "models/gemini-", "veo-", "lyria-", "deep-research", "antigravity-")):
            clean = m.replace("models/", "")
            return "gemini", clean
        if m_lower.startswith(("flux.", "sdxl", "stabilityai/", "qwen", "meta-llama/", "mistralai/")):
            return "huggingface", m
        if "/" in m:
            return "openrouter", m

        return "gemini", m

    @classmethod
    def get_cross_provider_fallback_chain(cls, capability: str) -> List[Tuple[str, str]]:
        """Resolves the single assigned model for a capability as a 1-element list."""
        from ai_engine.core.orchestrator import AIOrchestrator
        model_id = AIOrchestrator.get_task_model(capability)
        if model_id:
            return [cls.resolve_model_provider(model_id)]
        return [(m["provider"], m["id"]) for m in cls.get_catalog()[:1]]

    @classmethod
    def get_primary_model_for_capability(cls, capability: str) -> str:
        """Dynamically resolves the single configured model for any capability."""
        from ai_engine.core.orchestrator import AIOrchestrator
        return AIOrchestrator.get_task_model(capability) or (
            cls.get_catalog()[0]["id"] if cls.get_catalog() else "gemini-2.5-flash"
        )
