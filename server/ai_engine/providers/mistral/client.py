"""Mistral AI Provider Client (Free API tier for fast translation & text tasks)."""

import logging
import os
from typing import Any, Dict, List, Optional

import httpx

logger = logging.getLogger("sonikoma.providers.mistral.client")


class MistralClient:
    BASE_URL = "https://api.mistral.ai/v1"

    @classmethod
    def get_api_key(cls, api_key: Optional[str] = None) -> Optional[str]:
        return api_key or os.getenv("MISTRAL_API_KEY", "").strip() or None

    @classmethod
    async def chat_completion(
        cls,
        messages: List[Dict[str, str]],
        model: str = "mistral-small-latest",
        temperature: float = 0.4,
        max_tokens: Optional[int] = None,
        api_key: Optional[str] = None,
    ) -> Optional[str]:
        key = cls.get_api_key(api_key)
        if not key:
            logger.warning("[MistralClient] No MISTRAL_API_KEY configured.")
            return None

        payload: Dict[str, Any] = {
            "model": model or "mistral-small-latest",
            "messages": messages,
            "temperature": temperature,
        }
        if max_tokens is not None:
            payload["max_tokens"] = max_tokens

        headers = {"Authorization": f"Bearer {key}", "Content-Type": "application/json"}
        try:
            async with httpx.AsyncClient(timeout=45.0) as client:
                resp = await client.post(f"{cls.BASE_URL}/chat/completions", json=payload, headers=headers)
                if resp.status_code == 200:
                    data = resp.json()
                    return data["choices"][0]["message"]["content"]
                logger.warning(f"[MistralClient] Request failed ({resp.status_code}): {resp.text[:120]}")
                return None
        except Exception as exc:
            logger.error(f"[MistralClient] Error: {exc}")
            return None


MistralProvider = MistralClient
