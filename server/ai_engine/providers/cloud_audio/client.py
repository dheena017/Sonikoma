"""
server/ai_engine/providers/cloud_audio/client.py
─────────────────────────────────────────────────────────────────────────────
HTTP adapter client dispatching Cloud GPU jobs for Layers 2, 4, and 5 when
corresponding endpoint URLs are configured in environment variables.
─────────────────────────────────────────────────────────────────────────────
"""

import os
import logging
from typing import Any, Dict, Optional

import httpx

from ai_engine.providers.cloud_audio.types import CLOUD_AUDIO_ENDPOINTS

logger = logging.getLogger("sonikoma.providers.cloud_audio.client")


class CloudAudioClient:
    """Adapter for optional remote Cloud GPU acting, SFX, and BGM servers."""

    @staticmethod
    def get_status() -> Dict[str, Any]:
        endpoints = {}
        configured_count = 0
        for key, meta in CLOUD_AUDIO_ENDPOINTS.items():
            url = (os.getenv(meta["env_var"]) or "").strip()
            is_cfg = bool(url)
            if is_cfg:
                configured_count += 1
            endpoints[key] = {
                **meta,
                "configured": is_cfg,
                "endpoint_set": is_cfg,
            }
        return {
            "success": True,
            "configured_count": configured_count,
            "total_adapters": len(endpoints),
            "adapters": endpoints,
        }

    @staticmethod
    def resolve_endpoint(adapter_id: str) -> tuple[str, Dict[str, Any]]:
        key = (adapter_id or "").strip().lower()
        meta = CLOUD_AUDIO_ENDPOINTS.get(key)
        if not meta:
            raise ValueError(f"Unknown Cloud Audio adapter '{adapter_id}'.")
        url = (os.getenv(meta["env_var"]) or "").strip()
        if not url:
            raise RuntimeError(
                f"{meta['label']} endpoint not configured. Set {meta['env_var']} in .env to enable Cloud GPU execution."
            )
        return url, meta

    @staticmethod
    def _headers() -> Dict[str, str]:
        api_key = (os.getenv("CLOUD_AUDIO_API_KEY") or "").strip()
        return {"Authorization": f"Bearer {api_key}"} if api_key else {}

    @classmethod
    async def post_json_for_audio(
        cls,
        adapter_id: str,
        payload: Dict[str, Any],
        timeout_sec: float = 120.0,
    ) -> Dict[str, Any]:
        url, meta = cls.resolve_endpoint(adapter_id)
        async with httpx.AsyncClient(timeout=timeout_sec) as client:
            resp = await client.post(url, json=payload, headers=cls._headers())
            resp.raise_for_status()
            ctype = resp.headers.get("content-type", "")
            if "application/json" in ctype:
                return {"meta": meta, "json": resp.json(), "audio_bytes": None}
            return {"meta": meta, "json": None, "audio_bytes": resp.content}

    @classmethod
    async def post_wav_edit(
        cls,
        adapter_id: str,
        wav_path: str,
        params: Dict[str, Any],
        timeout_sec: float = 120.0,
    ) -> Dict[str, Any]:
        url, meta = cls.resolve_endpoint(adapter_id)
        if not os.path.isfile(wav_path):
            raise FileNotFoundError(f"Source WAV file not found: {wav_path}")

        async with httpx.AsyncClient(timeout=timeout_sec) as client:
            with open(wav_path, "rb") as f:
                files = {"audio": (os.path.basename(wav_path), f, "audio/wav")}
                resp = await client.post(url, data=params, files=files, headers=cls._headers())
            resp.raise_for_status()
            ctype = resp.headers.get("content-type", "")
            if "application/json" in ctype:
                return {"meta": meta, "json": resp.json(), "audio_bytes": None}
            return {"meta": meta, "json": resp.content}
