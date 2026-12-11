"""
server/features/text/utils/llm_helper.py
─────────────────────────────────────────────────────────────────────────────
Unified single-model LLM & Vision dispatcher for the 6-Layer Text Domain.
Supports Gemini Flash, Groq LPU, Mistral, OpenRouter (:free), Z.ai GLM-4.6V-Flash,
OpenAI, Anthropic, and DeepSeek using Profile -> AI Models routing.
─────────────────────────────────────────────────────────────────────────────
"""

import json
import logging
import re
from typing import Any, Dict, Optional

from ai_engine.core.orchestrator import AIOrchestrator

logger = logging.getLogger("sonikoma.features.text.llm")


def extract_json_block(text: str) -> Any:
    if not text:
        return None
    raw = text.strip()
    m = re.search(r"```(?:json)?\s*([\s\S]*?)\s*```", raw, re.IGNORECASE)
    if m:
        raw = m.group(1).strip()
    for candidate in (raw,):
        try:
            return json.loads(candidate)
        except Exception:
            pass
    for pat in (r"(\{[\s\S]*\})", r"(\[[\s\S]*\])"):
        found = re.search(pat, raw)
        if found:
            try:
                return json.loads(found.group(1))
            except Exception:
                pass
    return None


async def run_text_llm(
    capability: str,
    prompt: str,
    requested_model: Optional[str] = None,
    image_bytes: Optional[bytes] = None,
    system_instruction: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Executes single-model AI capability for text layers (zero failover cascades).
    Returns {"success": bool, "provider": str, "model": str, "text": str, "json": Any, "error": str?}.
    """
    provider, model_id = AIOrchestrator.resolve_execution_plan(
        capability, mode="manual" if requested_model else "system", requested_model=requested_model
    )

    # Check if local tool selected where an LLM is needed (fallback gracefully to configured LLM model)
    if provider == "local_text":
        provider, model_id = AIOrchestrator.resolve_execution_plan("text", mode="system")

    full_prompt = f"{system_instruction.strip()}\n\n{prompt}" if system_instruction else prompt

    try:
        res = await AIOrchestrator.execute_capability(
            capability=capability,
            prompt=full_prompt,
            model=model_id,
            image_bytes=image_bytes,
        )
        raw_result = res.get("result")
        if isinstance(raw_result, dict) and "raw_output" in raw_result:
            text_out = str(raw_result["raw_output"])
        elif isinstance(raw_result, (dict, list)):
            text_out = json.dumps(raw_result)
        else:
            text_out = str(raw_result or "")

        parsed_json = raw_result if isinstance(raw_result, (dict, list)) and "raw_output" not in (raw_result if isinstance(raw_result, dict) else {}) else extract_json_block(text_out)
        return {
            "success": True,
            "provider": res.get("provider", provider),
            "model": res.get("model", model_id),
            "text": text_out,
            "json": parsed_json,
        }
    except Exception as exc:
        logger.debug(f"[TextLLM] {capability} ({provider}/{model_id}) notice: {exc}")
        return {
            "success": False,
            "provider": provider,
            "model": model_id,
            "text": "",
            "json": None,
            "error": str(exc),
        }
