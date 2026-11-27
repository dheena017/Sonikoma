"""
server/ai_engine/core/validation/benchmarker.py
─────────────────────────────────────────────────────────────────────────────
Side-by-side latency and quality benchmarking across models.
─────────────────────────────────────────────────────────────────────────────
"""

from typing import Any, Dict, List, Optional

from ai_engine.core.validation.diagnostics import run_provider_diagnostic


def benchmark_models(
    provider: str,
    models_list: List[Any],
    prompt: str,
    api_key: str,
    client_instance: Optional[Any] = None,
) -> List[Dict[str, Any]]:
    """Run side-by-side benchmark diagnostics for multiple models."""
    benchmark_results = []
    for m in models_list:
        model_name = getattr(m, "name", "") if provider == "gemini" else m.get("id")
        clean_name = model_name.replace("models/", "")
        diag = run_provider_diagnostic(
            provider=provider,
            model_id=clean_name,
            prompt=prompt,
            api_key=api_key,
            client_instance=client_instance,
        )
        diag["model"] = clean_name
        benchmark_results.append(diag)
    return benchmark_results
