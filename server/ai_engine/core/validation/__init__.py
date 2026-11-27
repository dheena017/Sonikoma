"""
server/ai_engine/core/validation/__init__.py
─────────────────────────────────────────────────────────────────────────────
Modular validation, diagnostics, token counting, and benchmarking package.
─────────────────────────────────────────────────────────────────────────────
"""

from ai_engine.core.validation.benchmarker import benchmark_models
from ai_engine.core.validation.diagnostics import (
    PROVIDER_DIAGNOSTIC_HANDLERS,
    run_provider_diagnostic,
)
from ai_engine.core.validation.key_detector import detect_key_provider
from ai_engine.core.validation.token_counter import count_tokens

__all__ = [
    "PROVIDER_DIAGNOSTIC_HANDLERS",
    "benchmark_models",
    "count_tokens",
    "detect_key_provider",
    "run_provider_diagnostic",
]
