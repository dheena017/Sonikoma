"""
server/ai_engine/core/model_validator.py
─────────────────────────────────────────────────────────────────────────────
AI Model Validator, Latency Benchmarker, & API Key Diagnostic Engine.
Facade delegating to the modular `ai_engine.core.validation` package.
─────────────────────────────────────────────────────────────────────────────
"""

from typing import Any, Dict, List, Optional

from ai_engine.core.validation import (
    benchmark_models,
    count_tokens,
    detect_key_provider,
    run_provider_diagnostic,
)


class ModelValidator:
    """Validates API keys, runs diagnostics/latency/quota tests, counts tokens, and benchmarks models."""

    @staticmethod
    def check_key_issues(key: str) -> str:
        """Detect key format and return guessed provider."""
        return detect_key_provider(key)

    @staticmethod
    def run_provider_diagnostic(
        provider: str,
        model_id: str,
        prompt: str,
        api_key: str,
        client_instance: Optional[Any] = None,
    ) -> Dict[str, Any]:
        """Send a test request to a provider and return latency, usage, and response data."""
        return run_provider_diagnostic(
            provider=provider,
            model_id=model_id,
            prompt=prompt,
            api_key=api_key,
            client_instance=client_instance,
        )

    @staticmethod
    def count_tokens(
        provider: str,
        model_name: str,
        text_content: str,
        api_key: str,
        client_instance: Optional[Any] = None,
    ) -> Dict[str, Any]:
        """Count or estimate tokens for the given text and model."""
        return count_tokens(
            provider=provider,
            model_name=model_name,
            text_content=text_content,
            api_key=api_key,
            client_instance=client_instance,
        )

    @classmethod
    def benchmark_models(
        cls,
        provider: str,
        models_list: List[Any],
        prompt: str,
        api_key: str,
        client_instance: Optional[Any] = None,
    ) -> List[Dict[str, Any]]:
        """Run side-by-side benchmark for multiple models."""
        return benchmark_models(
            provider=provider,
            models_list=models_list,
            prompt=prompt,
            api_key=api_key,
            client_instance=client_instance,
        )
