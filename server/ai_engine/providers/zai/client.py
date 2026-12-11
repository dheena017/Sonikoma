"""Z.ai GLM-4.6V-Flash Provider Client (Zero-RAM Cloud Multimodal OCR & Chat)."""

import base64
import logging
import os
from typing import Any, Dict, List, Optional

import httpx

logger = logging.getLogger("sonikoma.providers.zai.client")


class ZaiClient:
    BASE_URL = "https://open.bigmodel.cn/api/paas/v4"

    @classmethod
    def get_api_key(cls, api_key: Optional[str] = None) -> Optional[str]:
        return api_key or os.getenv("ZAI_API_KEY", "").strip() or None

    @classmethod
    async def chat_completion(
        cls,
        messages: List[Dict[str, Any]],
        model: str = "glm-4.6v-flash",
        temperature: float = 0.2,
        max_tokens: Optional[int] = None,
        api_key: Optional[str] = None,
    ) -> Optional[str]:
        key = cls.get_api_key(api_key)
        if not key:
            logger.warning("[ZaiClient] No ZAI_API_KEY configured.")
            return None

        payload: Dict[str, Any] = {
            "model": model or "glm-4.6v-flash",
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
                logger.warning(f"[ZaiClient] Request failed ({resp.status_code}): {resp.text[:120]}")
                return None
        except Exception as exc:
            logger.error(f"[ZaiClient] Error: {exc}")
            return None

    @classmethod
    async def vision_ocr(
        cls,
        prompt: str,
        image_bytes: bytes,
        model: str = "glm-4.6v-flash",
        api_key: Optional[str] = None,
    ) -> Optional[str]:
        b64 = base64.b64encode(image_bytes).decode("utf-8")
        messages = [
            {
                "role": "user",
                "content": [
                    {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{b64}"}},
                    {"type": "text", "text": prompt},
                ],
            }
        ]
        return await cls.chat_completion(messages=messages, model=model, temperature=0.1, api_key=api_key)


ZaiProvider = ZaiClient
