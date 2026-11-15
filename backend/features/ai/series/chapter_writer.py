"""
backend/features/ai/series/chapter_writer.py
─────────────────────────────────────────────────────────────────────────────
Chapter Script & Panel Writer for AI Series Studio:
Synthesizes panel-by-panel breakdowns for subsequent chapters (Chapters 2 to 8),
preserving character DNA, emotional continuity, camera work, dialogues, SFX,
and floating interactive speech bubbles.
─────────────────────────────────────────────────────────────────────────────
"""

from __future__ import annotations

import asyncio
import json
import logging
import re
import uuid
from typing import Any, Dict, List, Optional

from features.ai.series.schemas import (
    AISeriesPanel,
    CharacterDNA,
    InteractiveSpeechBubble,
)
from app.core.config import GEMINI_MODEL_PRIMARY, GEMINI_FALLBACK_MODELS, call_gemini_with_retry, genai_client, ai_initialized

logger = logging.getLogger("sonikoma.features.ai.series.chapter_writer")


def _clean_json_response(raw_text: str) -> str:
    cleaned = raw_text.strip()
    if cleaned.startswith("```"):
        match = re.search(r"```(?:json)?\s*([\s\S]*?)\s*```", cleaned)
        if match:
            cleaned = match.group(1).strip()
    return cleaned


async def write_chapter_panels(
    series_title: str,
    chapter_number: int,
    chapter_title: str,
    synopsis: str,
    characters: List[CharacterDNA],
    world_building: Dict[str, Any],
    panel_count: int = 8,
) -> List[AISeriesPanel]:
    """
    Writes out the complete panels array for any chapter, using Gemini 3.8 Flash
    with Character DNA & World Building context.
    """
    panel_count = max(4, min(panel_count, 24))
    char_summary = "\n".join([
        f"- {c.character_name or c.name} ({c.role}): {c.visual_summary or ''}"
        for c in characters
    ])
    conflict = world_building.get("core_conflict", "")

    system_instruction = (
        "You are an elite Korean Webtoon & Manhwa Director. "
        "Write a dramatic panel breakdown for this manhwa chapter. "
        "Output valid JSON ONLY as an array of panel objects. No explanations."
    )

    prompt = (
        f"Series: {series_title}\n"
        f"Chapter {chapter_number}: {chapter_title}\n"
        f"Synopsis: {synopsis}\n"
        f"Core Conflict: {conflict}\n"
        f"Characters:\n{char_summary}\n\n"
        f"Generate exactly {panel_count} panels in JSON array format:\n"
        "[\n"
        "  {\n"
        '    "panel_number": 1,\n'
        '    "scene_description": "...",\n'
        '    "camera_angle": "low_angle_hero_shot",\n'
        '    "speaker_name": "...",\n'
        '    "character_id": "...",\n'
        '    "dialogue_text": "...",\n'
        '    "emotion_tag": "...",\n'
        '    "sound_effect": "...",\n'
        '    "motion_type": "zoom_in",\n'
        '    "duration_seconds": 4.0,\n'
        '    "speech_bubbles": [\n'
        '      { "speaker_name": "...", "text": "...", "pos_x": 0.15, "pos_y": 0.65, "width": 0.70, "height": 0.18 }\n'
        '    ]\n'
        "  }\n"
        "]"
    )

    raw_panels: List[Dict[str, Any]] = []

    if not ai_initialized or not genai_client:
        raise RuntimeError("Google Gemini AI is not initialized. Please configure GEMINI_API_KEY in your environment.")

    try:
        async def _call():
            client = genai_client
            content_payload = f"{system_instruction}\n\n{prompt}"

            models_to_try = [GEMINI_MODEL_PRIMARY]
            for m in GEMINI_FALLBACK_MODELS:
                if m not in models_to_try:
                    models_to_try.append(m)

            # Strategy 1: Interactions API
            if hasattr(client, "interactions"):
                for model_candidate in models_to_try:
                    try:
                        logger.info(f"[Interactions API] Attempting chapter writing with '{model_candidate}'...")
                        def _interactions_sync(mc=model_candidate):
                            try:
                                inter = client.interactions.create(
                                    model=mc,
                                    input=content_payload,
                                    generation_config={"thinking_level": "low"},
                                )
                            except Exception:
                                inter = client.interactions.create(
                                    model=mc,
                                    input=content_payload,
                                )
                            return getattr(inter, "output_text", None) or str(inter)

                        text_res = await asyncio.to_thread(_interactions_sync)
                        if text_res and len(text_res.strip()) > 20:
                            return text_res
                    except Exception as ie:
                        logger.warning(f"[Interactions API] Chapter writing failed with '{model_candidate}': {ie}")

            # Strategy 2: Synchronous models.generate_content in worker thread with AFC disabled
            if hasattr(client, "models"):
                for model_candidate in models_to_try:
                    try:
                        logger.info(f"[Models.generate_content] Attempting chapter writing with '{model_candidate}'...")
                        def _models_sync(mc=model_candidate):
                            from google.genai import types
                            try:
                                cfg = types.GenerateContentConfig(
                                    response_mime_type="application/json",
                                    automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=True),
                                )
                            except Exception:
                                cfg = {"response_mime_type": "application/json"}
                            resp = client.models.generate_content(
                                model=mc,
                                contents=content_payload,
                                config=cfg,
                            )
                            return getattr(resp, "text", str(resp))

                        text_res = await asyncio.to_thread(_models_sync)
                        if text_res and len(text_res.strip()) > 20:
                            return text_res
                    except Exception as me:
                        logger.warning(f"[Models.generate_content] Chapter writing failed with '{model_candidate}': {me}")

            # Strategy 3: Legacy GenerativeModel
            if hasattr(client, "GenerativeModel"):
                for model_candidate in models_to_try:
                    try:
                        def _legacy_sync(mc=model_candidate):
                            m = client.GenerativeModel(mc, system_instruction=system_instruction)
                            return m.generate_content(content_payload).text
                        text_res = await asyncio.to_thread(_legacy_sync)
                        if text_res and len(text_res.strip()) > 20:
                            return text_res
                    except Exception as le:
                        logger.warning(f"[GenerativeModel] Chapter writing failed with '{model_candidate}': {le}")

            return None

        raw_res = await call_gemini_with_retry(_call, max_attempts=3, timeout_sec=80.0)
        if raw_res:
            cleaned = _clean_json_response(raw_res)
            parsed = json.loads(cleaned)
            if isinstance(parsed, list):
                raw_panels = parsed
            elif isinstance(parsed, dict) and "panels" in parsed:
                raw_panels = parsed["panels"]
    except Exception as e:
        logger.error(f"Gemini chapter writing failed: {e}")
        raise RuntimeError(f"Failed to write chapter panels via Gemini: {e}") from e

    if not raw_panels:
        raise RuntimeError(f"Failed to write chapter {chapter_number} panels: empty or invalid panel breakdown from Gemini.")

    output_panels: List[AISeriesPanel] = []
    for p in raw_panels:
        p_num = p.get("panel_number", 1)
        pid = f"panel_{chapter_number}_{p_num}_{uuid.uuid4().hex[:6]}"
        desc = p.get("scene_description") or p.get("prompt") or ""
        dial = p.get("dialogue_text") or p.get("speech_text") or ""
        spk = p.get("speaker_name")
        cid = p.get("character_id")

        bubbles: List[InteractiveSpeechBubble] = []
        for b in p.get("speech_bubbles", []):
            bid = f"bubble_{chapter_number}_{p_num}_{uuid.uuid4().hex[:4]}"
            bubbles.append(
                InteractiveSpeechBubble(
                    id=bid,
                    bubble_id=bid,
                    panel_id=pid,
                    speaker_name=b.get("speaker_name") or spk,
                    character_id=b.get("character_id") or cid,
                    text=b.get("text", dial),
                    pos_x=float(b.get("pos_x", 15.0)),
                    pos_y=float(b.get("pos_y", 65.0)),
                    width=float(b.get("width", 70.0)),
                    height=float(b.get("height", 18.0)),
                )
            )

        output_panels.append(
            AISeriesPanel(
                id=pid,
                panel_id=pid,
                panel_index=p_num,
                order_index=p_num,
                panel_number=p_num,
                scene_description=desc,
                prompt=desc,
                camera_angle=p.get("camera_angle", "medium_shot"),
                speaker_name=spk,
                character_id=cid,
                dialogue_text=dial,
                speech_text=dial,
                emotion_tag=p.get("emotion_tag", "neutral"),
                sound_effect=p.get("sound_effect"),
                sound_effects=p.get("sound_effect"),
                motion_type=p.get("motion_type", "static"),
                duration_seconds=float(p.get("duration_seconds", 4.0)),
                duration=float(p.get("duration_seconds", 4.0)),
                speech_bubbles=bubbles,
            )
        )

    return output_panels


async def write_chapter(
    series_title: str,
    chapter_number: int,
    synopsis: str,
    panel_count: int = 10
) -> List[Dict[str, Any]]:
    """Legacy backward compatibility wrapper."""
    panels = await write_chapter_panels(
        series_title=series_title,
        chapter_number=chapter_number,
        chapter_title=f"Chapter {chapter_number}",
        synopsis=synopsis,
        characters=[],
        world_building={},
        panel_count=panel_count,
    )
    return [p.model_dump() for p in panels]


__all__ = ["write_chapter_panels", "write_chapter"]
