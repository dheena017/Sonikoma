"""
backend/features/ai/series/story_planner.py
─────────────────────────────────────────────────────────────────────────────
AI Story Planner & Franchise Architect for AI Series Studio.
Orchestrates multi-chapter story generation using Google Gemini 3.8 Flash:
- Pure Character DNA Vault (no background / studio isolated attributes)
- Deep World Building (geography, magic system, factions, conflict)
- Multi-chapter story arc with full Chapter 1 pilot panel generation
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
    AISeriesProject,
    AISeriesPanel,
    ChapterSession,
    SeriesSession,
    CharacterDNA,
    InteractiveSpeechBubble,
    utc_now,
)
from ai_engine.providers.pollinations.client import PollinationsClient
from app.core.config import GEMINI_MODEL_PRIMARY, GEMINI_FALLBACK_MODELS, call_gemini_with_retry, genai_client, ai_initialized

logger = logging.getLogger("sonikoma.features.ai.series.story_planner")


def _clean_json_response(raw_text: str) -> str:
    """Strips markdown code fences and returns cleanly trimmed JSON."""
    cleaned = raw_text.strip()
    if cleaned.startswith("```"):
        match = re.search(r"```(?:json)?\s*([\s\S]*?)\s*```", cleaned)
        if match:
            cleaned = match.group(1).strip()
    return cleaned


async def generate_series(
    title: str,
    story_concept: str,
    genre: str = "Otome Isekai / Romance",
    art_style: str = "korean_webtoon_clean",
    total_chapters: int = 8,
    panels_per_chapter: int = 8,
    image_model: str = "flux-anime",
) -> AISeriesProject:
    """
    Stage 1 API implementation: Generates complete multi-chapter series blueprint.
    Calls Gemini 2.5 Flash to synthesize:
    - Pure Character DNA Vault (no background / studio isolated attributes)
    - Deep World Building (geography, magic system, factions, conflict)
    - Multi-chapter story arc with fully populated Chapter 1 pilot panels
    """
    series_id = f"ai_series_{uuid.uuid4().hex[:12]}"
    total_chapters = max(1, min(total_chapters, 25))
    pilot_panel_count = max(4, min(panels_per_chapter, 6))

    system_instruction = (
        "You are an elite Korean Webtoon & Manhwa Director and Franchise Showrunner.\n"
        "Generate a complete, production-ready AI Series Blueprint in valid JSON format.\n\n"
        "RULES:\n"
        "1. Output raw JSON only. No markdown fences or intros.\n"
        "2. Provide 2 to 4 core characters (Protagonist, Rival/Antagonist, Supporting). "
        "visual_appearance MUST contain physical traits ONLY: age, face, hair, eyes, build, clothing, accessories. No background scenery.\n"
        "3. world_building must be concise and vivid: empire_setting (name, geography, atmosphere), "
        "magic_power_system (type, rules), factions_and_hierarchy (ruling_house, noble_houses, secret_societies), core_conflict.\n"
        f"4. Chapter 1 MUST have {pilot_panel_count} pilot panels (scene_description, camera_angle, speaker_name, character_id, dialogue_text, emotion_tag, sound_effect, speech_bubbles, motion_type, duration_seconds).\n"
        "5. speech_bubbles must include pos_x, pos_y, width, height (relative floats between 0.0 and 1.0).\n"
        f"6. Chapters 2 to {total_chapters} must have chapter_number, chapter_title, synopsis, status='draft', and panels=[].\n"
    )

    prompt = (
        f"Generate a manhwa series blueprint:\n"
        f"Series ID: {series_id}\n"
        f"Title: {title}\n"
        f"Concept: {story_concept}\n"
        f"Genre: {genre}\n"
        f"Art Style: {art_style}\n"
        f"Total Chapters: {total_chapters}\n"
        f"Chapter 1 Pilot Panels: {pilot_panel_count}\n\n"
        "Required JSON schema:\n"
        "{\n"
        f'  "series_id": "{series_id}",\n'
        f'  "series_title": "{title}",\n'
        f'  "story_concept": "{story_concept}",\n'
        f'  "genre": "{genre}",\n'
        '  "format_type": "manhwa",\n'
        f'  "art_style": "{art_style}",\n'
        f'  "total_chapters": {total_chapters},\n'
        '  "status": "ready",\n'
        '  "characters": [\n'
        '    {\n'
        '      "character_id": "char_1",\n'
        '      "character_name": "Name",\n'
        '      "role": "protagonist",\n'
        '      "character_image_url": null,\n'
        '      "visual_appearance": {\n'
        '        "age": 20,\n'
        '        "face": "sharp jawline",\n'
        '        "hair": "black ruffled hair",\n'
        '        "eyes": "glowing violet eyes",\n'
        '        "build": "athletic slender",\n'
        '        "clothing": "dark academy trench coat",\n'
        '        "accessories": ["silver signet ring"]\n'
        '      },\n'
        '      "voice_id": "en-US-JennyNeural",\n'
        '      "gender": "female"\n'
        '    }\n'
        '  ],\n'
        '  "world_building": {\n'
        '    "empire_setting": { "name": "Solaria Empire", "geography": "floating crystalline isles", "atmosphere": "luminescent arcane twilight" },\n'
        '    "magic_power_system": { "type": "Aether Crests", "rules": "Resonates with emotional conviction" },\n'
        '    "factions_and_hierarchy": { "ruling_house": "Solaris Throne", "noble_houses": "House Ravencrest", "secret_societies": "The Eclipse Syndicate" },\n'
        '    "core_conflict": "An ancient seal fractures under royal intrigue."\n'
        '  },\n'
        '  "chapters": [\n'
        '    {\n'
        '      "chapter_number": 1,\n'
        '      "chapter_title": "Chapter 1: The Awaking",\n'
        '      "synopsis": "The protagonist unlocks forbidden power.",\n'
        '      "status": "ready",\n'
        '      "panels": [\n'
        '        {\n'
        '          "panel_number": 1,\n'
        '          "scene_description": "Protagonist standing on the balcony overlooking the moonlit spires.",\n'
        '          "camera_angle": "low_angle_hero_shot",\n'
        '          "speaker_name": "Protagonist",\n'
        '          "character_id": "char_1",\n'
        '          "dialogue_text": "Tonight, the fate of the realm shifts.",\n'
        '          "emotion_tag": "determined",\n'
        '          "sound_effect": "WHOOSH",\n'
        '          "speech_bubbles": [\n'
        '            { "bubble_id": "bubble_1_1", "speaker_name": "Protagonist", "text": "Tonight, the fate of the realm shifts.", "pos_x": 0.15, "pos_y": 0.65, "width": 0.70, "height": 0.18 }\n'
        '          ],\n'
        '          "motion_type": "zoom_in",\n'
        '          "duration_seconds": 3.5\n'
        '        }\n'
        '      ]\n'
        '    }\n'
        '  ]\n'
        "}"
    )

    series_dict = None

    if not ai_initialized or not genai_client:
        raise RuntimeError("Google Gemini AI is not initialized. Please configure GEMINI_API_KEY in your environment.")

    try:
        logger.info(f"Generating AI Series blueprint via Gemini ({GEMINI_MODEL_PRIMARY})...")
        
        async def _call_gemini():
            client = genai_client
            content_payload = f"{system_instruction}\n\n{prompt}"
            
            models_to_try = [GEMINI_MODEL_PRIMARY]
            for m in GEMINI_FALLBACK_MODELS:
                if m not in models_to_try:
                    models_to_try.append(m)

            # Strategy 1: Interactions API (recommended by Google for gemini-3.8-flash)
            if hasattr(client, "interactions"):
                for model_candidate in models_to_try:
                    try:
                        logger.info(f"[Interactions API] Attempting blueprint generation with '{model_candidate}'...")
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
                            logger.info(f"[Interactions API] Succeeded with model '{model_candidate}'")
                            return text_res
                    except Exception as ie:
                        logger.warning(f"[Interactions API] Failed with '{model_candidate}': {ie}")

            # Strategy 2: Synchronous models.generate_content in worker thread with AFC disabled
            if hasattr(client, "models"):
                for model_candidate in models_to_try:
                    try:
                        logger.info(f"[Models.generate_content] Attempting with model '{model_candidate}'...")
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
                            logger.info(f"[Models.generate_content] Succeeded with model '{model_candidate}'")
                            return text_res
                    except Exception as me:
                        logger.warning(f"[Models.generate_content] Failed with '{model_candidate}': {me}")

            # Strategy 3: Legacy GenerativeModel
            if hasattr(client, "GenerativeModel"):
                for model_candidate in models_to_try:
                    try:
                        def _legacy_sync(mc=model_candidate):
                            model_inst = client.GenerativeModel(mc, system_instruction=system_instruction)
                            return model_inst.generate_content(content_payload).text
                        text_res = await asyncio.to_thread(_legacy_sync)
                        if text_res and len(text_res.strip()) > 20:
                            return text_res
                    except Exception as le:
                        logger.warning(f"[GenerativeModel] Failed with '{model_candidate}': {le}")

            return None

        raw_response = await call_gemini_with_retry(_call_gemini, max_attempts=3, timeout_sec=80.0)
        if raw_response:
            clean_json = _clean_json_response(raw_response)
            parsed = json.loads(clean_json)
            if isinstance(parsed, dict) and "characters" in parsed and "chapters" in parsed:
                series_dict = parsed
                logger.info("Successfully synthesized AI Series with Gemini!")
            else:
                raise ValueError("Gemini response missing required 'characters' or 'chapters' structures.")
        else:
            raise ValueError("Empty response received from Gemini.")
    except Exception as e:
        logger.error(f"Gemini generation encountered error: {e}")
        raise RuntimeError(f"Failed to generate AI Series blueprint via Gemini: {e}") from e

    if not series_dict:
        raise RuntimeError("Failed to generate AI Series blueprint: no valid data generated by Gemini.")

    # Convert to AISeriesProject schema
    parsed_characters: List[CharacterDNA] = []
    for c in series_dict.get("characters", []):
        cid = c.get("character_id") or c.get("id") or f"char_{uuid.uuid4().hex[:6]}"
        cname = c.get("character_name") or c.get("name") or "Character"
        app = c.get("visual_appearance") or {}
        summary = (
            c.get("visual_summary")
            or f"{app.get('age', '')}yo, {app.get('hair', '')}, {app.get('eyes', '')}, {app.get('clothing', '')}".strip()
        )
        char_prompt = (
            f"full body anime character concept art, {cname}, {summary}, "
            f"isolated on solid plain white background, clean manhwa webtoon linework, masterpiece"
        )
        instant_char_url = c.get("character_image_url") or PollinationsClient.build_url(prompt=char_prompt, model=image_model or "flux-anime")
        parsed_characters.append(
            CharacterDNA(
                id=cid,
                character_id=cid,
                name=cname,
                character_name=cname,
                role=c.get("role", "supporting"),
                visual_summary=summary,
                visual_prompt=summary,
                visual_appearance=app,
                hair_color=app.get("hair"),
                eye_color=app.get("eyes"),
                clothing_palette=app.get("clothing"),
                accessories=app.get("accessories", []),
                voice_id=c.get("voice_id", "en-US-JennyNeural"),
                gender=c.get("gender", "neutral"),
                character_image_url=instant_char_url,
                reference_image_url=instant_char_url,
            )
        )

    parsed_chapters: List[ChapterSession] = []
    for ch in series_dict.get("chapters", []):
        cnum = ch.get("chapter_number", 1)
        ctitle = ch.get("chapter_title") or ch.get("title") or f"Chapter {cnum}"
        syn = ch.get("synopsis", "")
        status = ch.get("status", "draft")

        panel_list: List[AISeriesPanel] = []
        for p in ch.get("panels", []):
            pnum = p.get("panel_number") or p.get("panel_index") or 1
            pid = p.get("panel_id") or f"panel_{cnum}_{pnum}_{uuid.uuid4().hex[:6]}"
            desc = p.get("scene_description") or p.get("prompt") or ""
            dial = p.get("dialogue_text") or p.get("speech_text") or ""
            spk = p.get("speaker_name")
            cid = p.get("character_id")

            bubbles: List[InteractiveSpeechBubble] = []
            for b in p.get("speech_bubbles", []):
                bid = b.get("bubble_id") or f"bubble_{cnum}_{pnum}_{uuid.uuid4().hex[:4]}"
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

            panel_art_prompt = (
                f"korean manhwa webtoon vertical comic panel, 2:3 vertical aspect ratio, {desc}, "
                f"{p.get('camera_angle', 'medium_shot')}, dramatic lighting, dynamic composition, masterpiece, high detail, {art_style}"
            )
            instant_panel_url = p.get("image_url") or PollinationsClient.build_url(prompt=panel_art_prompt, model=image_model or "flux-anime")

            panel_list.append(
                AISeriesPanel(
                    id=pid,
                    panel_id=pid,
                    panel_index=pnum,
                    order_index=pnum,
                    panel_number=pnum,
                    scene_description=desc,
                    prompt=desc,
                    image_url=instant_panel_url,
                    image_model=image_model or "flux-anime",
                    camera_angle=p.get("camera_angle", "medium_shot"),
                    speaker_name=spk,
                    character_id=cid,
                    dialogue_text=dial,
                    speech_text=dial,
                    emotion_tag=p.get("emotion_tag", "neutral"),
                    sound_effect=p.get("sound_effect"),
                    sound_effects=p.get("sound_effect"),
                    motion_type=p.get("motion_type", "static"),
                    duration_seconds=float(p.get("duration_seconds", 3.5)),
                    duration=float(p.get("duration_seconds", 3.5)),
                    speech_bubbles=bubbles,
                )
            )

        chap_id = f"chap_1_{cnum}_{uuid.uuid4().hex[:8]}"
        parsed_chapters.append(
            ChapterSession(
                id=chap_id,
                chapter_id=chap_id,
                session_number=1,
                chapter_number=cnum,
                title=ctitle,
                chapter_title=ctitle,
                synopsis=syn,
                status=status,
                panels=panel_list,
            )
        )

    session_1 = SeriesSession(
        id="session_1",
        session_number=1,
        title="Season 1: Foundation",
        synopsis=story_concept,
        total_chapters=total_chapters,
        chapters=parsed_chapters,
        status="ready" if parsed_chapters else "draft",
    )

    project = AISeriesProject(
        id=series_id,
        series_id=series_id,
        title=title,
        series_title=title,
        story_concept=story_concept,
        synopsis=story_concept,
        logline=story_concept,
        genre=genre,
        format_type="manhwa",
        medium_type="manhwa",
        art_style=art_style,
        image_model=image_model,
        total_chapters=total_chapters,
        total_sessions=1,
        chapters_per_session=total_chapters,
        panels_per_chapter=panels_per_chapter,
        characters=parsed_characters,
        cast=parsed_characters,
        character_cast=parsed_characters,
        world_building=series_dict.get("world_building", {}),
        world_bible=series_dict.get("world_building", {}),
        chapters=parsed_chapters,
        sessions=[session_1],
        status="ready",
    )

    return project


async def plan_story_arc(
    title: str,
    genre: str,
    summary: str,
    chapter_count: int = 5,
    characters: Optional[List[Dict[str, Any]]] = None
) -> Dict[str, Any]:
    """Backward compatibility wrapper for plan_story_arc."""
    proj = await generate_series(
        title=title,
        story_concept=summary,
        genre=genre,
        total_chapters=chapter_count,
    )
    return proj.model_dump()


__all__ = ["generate_series", "plan_story_arc"]
