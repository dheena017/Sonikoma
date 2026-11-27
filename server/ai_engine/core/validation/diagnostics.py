"""
server/ai_engine/core/validation/diagnostics.py
─────────────────────────────────────────────────────────────────────────────
Per-provider diagnostic latency, usage, and connectivity checks.
─────────────────────────────────────────────────────────────────────────────
"""

import time
from typing import Any, Callable, Dict, Optional

import requests

from ai_engine.core.registry import ModelRegistry


def _diagnose_gemini(
    model_id: str,
    prompt: str,
    api_key: str,
    client_instance: Optional[Any] = None,
    start_time: float = 0.0,
) -> Dict[str, Any]:
    if not client_instance:
        from google import genai
        client_instance = genai.Client(api_key=api_key)

    response = client_instance.models.generate_content(model=model_id, contents=prompt)
    latency_ms = int((time.monotonic() - start_time) * 1000)
    usage = getattr(response, "usage_metadata", None)
    p_tokens = getattr(usage, "prompt_token_count", 0) if usage else 0
    c_tokens = getattr(usage, "candidates_token_count", 0) if usage else 0
    cost = ModelRegistry.calculate_cost(model_id, p_tokens, c_tokens)

    return {
        "success": True,
        "latency_ms": latency_ms,
        "prompt_tokens": p_tokens,
        "completion_tokens": c_tokens,
        "cost": cost,
        "response_text": response.text or "",
    }


def _diagnose_huggingface(
    model_id: str,
    prompt: str,
    api_key: str,
    client_instance: Optional[Any] = None,
    start_time: float = 0.0,
) -> Dict[str, Any]:
    url = f"https://api-inference.huggingface.co/models/{model_id}"
    headers = {"Authorization": f"Bearer {api_key}"}
    r = requests.post(url, json={"inputs": prompt, "parameters": {"max_new_tokens": 50}}, headers=headers)
    latency_ms = int((time.monotonic() - start_time) * 1000)
    if r.status_code != 200:
        return {"success": False, "error": f"HF Inference Error (HTTP {r.status_code}): {r.text}"}

    res_data = r.json()
    reply = str(res_data)
    if isinstance(res_data, list) and len(res_data) > 0:
        reply = res_data[0].get("generated_text", reply)
    return {
        "success": True,
        "latency_ms": latency_ms,
        "prompt_tokens": max(1, len(prompt) // 4),
        "completion_tokens": max(1, len(reply) // 4),
        "cost": 0.0,
        "response_text": reply,
    }


def _diagnose_openai(
    model_id: str,
    prompt: str,
    api_key: str,
    client_instance: Optional[Any] = None,
    start_time: float = 0.0,
) -> Dict[str, Any]:
    url = "https://api.openai.com/v1/chat/completions"
    headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
    payload = {
        "model": model_id,
        "messages": [{"role": "user", "content": prompt}],
        "max_tokens": 50,
    }
    r = requests.post(url, json=payload, headers=headers)
    latency_ms = int((time.monotonic() - start_time) * 1000)
    if r.status_code != 200:
        return {"success": False, "error": f"OpenAI API Error (HTTP {r.status_code}): {r.text}"}

    res_data = r.json()
    reply = res_data["choices"][0]["message"]["content"]
    usage = res_data.get("usage", {})
    return {
        "success": True,
        "latency_ms": latency_ms,
        "prompt_tokens": usage.get("prompt_tokens", 0),
        "completion_tokens": usage.get("completion_tokens", 0),
        "cost": 0.0,
        "response_text": reply,
    }


def _diagnose_anthropic(
    model_id: str,
    prompt: str,
    api_key: str,
    client_instance: Optional[Any] = None,
    start_time: float = 0.0,
) -> Dict[str, Any]:
    url = "https://api.anthropic.com/v1/messages"
    headers = {
        "x-api-key": api_key,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
    }
    payload = {
        "model": model_id,
        "max_tokens": 100,
        "messages": [{"role": "user", "content": prompt}],
    }
    r = requests.post(url, json=payload, headers=headers)
    latency_ms = int((time.monotonic() - start_time) * 1000)
    if r.status_code != 200:
        return {"success": False, "error": f"Anthropic API Error (HTTP {r.status_code}): {r.text}"}

    res_data = r.json()
    reply = res_data["content"][0]["text"]
    usage = res_data.get("usage", {})
    return {
        "success": True,
        "latency_ms": latency_ms,
        "prompt_tokens": usage.get("input_tokens", 0),
        "completion_tokens": usage.get("output_tokens", 0),
        "cost": 0.0,
        "response_text": reply,
    }


PROVIDER_DIAGNOSTIC_HANDLERS: Dict[str, Callable[..., Dict[str, Any]]] = {
    "gemini": _diagnose_gemini,
    "huggingface": _diagnose_huggingface,
    "openai": _diagnose_openai,
    "anthropic": _diagnose_anthropic,
}


def run_provider_diagnostic(
    provider: str,
    model_id: str,
    prompt: str,
    api_key: str,
    client_instance: Optional[Any] = None,
) -> Dict[str, Any]:
    """Send a test request to a provider and return latency, usage, and response data."""
    handler = PROVIDER_DIAGNOSTIC_HANDLERS.get(provider)
    if not handler:
        return {"success": False, "error": f"Unsupported provider: {provider}"}

    start_time = time.monotonic()
    try:
        return handler(
            model_id=model_id,
            prompt=prompt,
            api_key=api_key,
            client_instance=client_instance,
            start_time=start_time,
        )
    except Exception as e:
        return {"success": False, "error": str(e)}
