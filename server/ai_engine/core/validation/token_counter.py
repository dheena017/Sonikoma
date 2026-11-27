"""
server/ai_engine/core/validation/token_counter.py
─────────────────────────────────────────────────────────────────────────────
Token counting and estimation utilities.
─────────────────────────────────────────────────────────────────────────────
"""

from typing import Any, Dict, Optional


def count_tokens(
    provider: str,
    model_name: str,
    text_content: str,
    api_key: str,
    client_instance: Optional[Any] = None,
) -> Dict[str, Any]:
    """Count or estimate tokens for the given text and model."""
    if provider != "gemini":
        chars = len(text_content)
        return {
            "success": True,
            "is_estimate": True,
            "total_tokens": int(chars / 4),
            "characters": chars,
        }

    try:
        if not client_instance:
            from google import genai
            client_instance = genai.Client(api_key=api_key)
        response = client_instance.models.count_tokens(model=model_name, contents=text_content)
        return {
            "success": True,
            "is_estimate": False,
            "total_tokens": getattr(response, "total_tokens", 0),
            "characters": len(text_content),
        }
    except Exception as e:
        return {"success": False, "error": str(e)}
