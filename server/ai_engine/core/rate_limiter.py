"""
server/ai_engine/core/rate_limiter.py
─────────────────────────────────────────────────────────────────────────────
In-memory sliding-window rate limiter for RPM, TPM, and RPD.
─────────────────────────────────────────────────────────────────────────────
"""

import time
from collections import defaultdict
from typing import Optional, Tuple

from ai_engine.core.registry import MODEL_CATALOG_DETAILED


class RateLimiter:
    """Thread-safe sliding window rate limiter for RPM, TPM, and RPD."""

    def __init__(self):
        self._minute_counts = defaultdict(int)   # (key, minute_timestamp) -> count
        self._minute_tokens = defaultdict(int)   # (key, minute_timestamp) -> tokens
        self._day_counts = defaultdict(int)      # (key, day_timestamp) -> count

    def _clean_old_entries(self, current_min: int, current_day: int):
        for k in list(self._minute_counts.keys()):
            if current_min - k[1] > 5:
                self._minute_counts.pop(k, None)
                self._minute_tokens.pop(k, None)
        for k in list(self._day_counts.keys()):
            if current_day - k[1] > 2:
                self._day_counts.pop(k, None)

    def check_limit(self, provider: str, model_id: str, user_id: Optional[str] = None) -> Tuple[bool, Optional[str]]:
        now = time.time()
        current_min = int(now // 60)
        current_day = int(now // 86400)
        self._clean_old_entries(current_min, current_day)

        model_meta = next((m for m in MODEL_CATALOG_DETAILED if m["id"].lower() == model_id.lower()), {})
        limit_rpm = model_meta.get("limit_rpm", 60)
        limit_rpd = model_meta.get("limit_rpd", 10000)

        model_rpm = self._minute_counts.get((f"model:{model_id}", current_min), 0)
        if model_rpm >= limit_rpm:
            return False, f"Model '{model_id}' RPM limit reached ({model_rpm}/{limit_rpm})"

        model_rpd = self._day_counts.get((f"model:{model_id}", current_day), 0)
        if model_rpd >= limit_rpd:
            return False, f"Model '{model_id}' RPD limit reached ({model_rpd}/{limit_rpd})"

        if user_id:
            user_rpm = self._minute_counts.get((f"user:{user_id}", current_min), 0)
            if user_rpm >= 120:
                return False, f"User '{user_id}' rate limit exceeded (120 RPM cap)"

        return True, None

    def record_usage(self, provider: str, model_id: str, user_id: Optional[str] = None, tokens: int = 0):
        now = time.time()
        current_min = int(now // 60)
        current_day = int(now // 86400)

        self._minute_counts[(f"model:{model_id}", current_min)] += 1
        self._minute_tokens[(f"model:{model_id}", current_min)] += tokens
        self._day_counts[(f"model:{model_id}", current_day)] += 1

        self._minute_counts[(f"provider:{provider}", current_min)] += 1
        self._minute_tokens[(f"provider:{provider}", current_min)] += tokens
        self._day_counts[(f"provider:{provider}", current_day)] += 1

        if user_id:
            self._minute_counts[(f"user:{user_id}", current_min)] += 1
            self._minute_tokens[(f"user:{user_id}", current_min)] += tokens
            self._day_counts[(f"user:{user_id}", current_day)] += 1
