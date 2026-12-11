"""OpenRouter Provider Client (:free multi-model gateway for script & translation)."""

import logging
import os
from typing import Any, Dict, List, Optional

import httpx

logger = logging.getLogger("sonikoma.providers.openrouter.client")


class OpenRouterClient:
    BASE_URL = "https://openrouter.ai/api/v1"

    @classmethod
    def get_api_key(cls, api_key: Optional[str] = None) -> Optional[str]:
        return api_key or os.getenv("OPENROUTER_API_KEY", "").strip() or None

    @classmethod
    async def chat_completion(
        cls,
        messages: List[Dict[str, str]],
        model: str = "meta-llama/llama-3.3-70b-instruct:free",
        temperature: float = 0.5,
        max_tokens: Optional[int] = None,
        api_key: Optional[str] = None,
    ) -> Optional[str]:
        key = cls.get_api_key(api_key)
        if not key:
            logger.warning("[OpenRouterClient] No OPENROUTER_API_KEY configured.")
            return None

        payload: Dict[str, Any] = {
            "model": model or "meta-llama/llama-3.3-70b-instruct:free",
            "messages": messages,
            "temperature": temperature,
        }
        if max_tokens is not None:
            payload["max_tokens"] = max_tokens

        headers = {
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
            "X-Title": "Sonikoma Media Studio",
        }
        try:
            async with httpx.AsyncClient(timeout=50.0) as client:
                resp = await client.post(f"{cls.BASE_URL}/chat/completions", json=payload, headers=headers)
                if resp.status_code == 200:
                    data = resp.json()
                    return data["choices"][0]["message"]["content"]
                logger.warning(f"[OpenRouterClient] Request failed ({resp.status_code}): {resp.text[:120]}")
                return None
        except Exception as exc:
            logger.error(f"[OpenRouterClient] Error: {exc}")
            return None


OpenRouterProvider = OpenRouterClient
