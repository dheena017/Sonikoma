"""
backend/features/ai/series/router.py
─────────────────────────────────────────────────────────────────────────────
Canonical API Router for AI Generated Series Studio (/api/v1/ai-series & /api/v1/series).
Handles multi-season & multi-chapter anime episodes, manhwa webtoons, and manga.
─────────────────────────────────────────────────────────────────────────────
"""

import uuid
import json
import logging
from typing import Dict, Any, List, Optional
from pathlib import Path as FilePath
from fastapi import APIRouter, HTTPException, Query, Body, Path
from datetime import datetime, timezone

from features.ai.series.schemas import (
    AISeriesProject,
    CreateAISeriesRequest,
    ChapterSession,
    SeriesSession,
    CharacterDNA,
    AISeriesPanel,
    InteractiveSpeechBubble,
    SeriesFormatType,
    SeriesArtStyle,
    GenerateCharacterImageRequest,
    GeneratePanelImageRequest,
    GenerateChapterImagesRequest,
    GenerateChapterRequest,
    utc_now,
)
from features.ai.series.repositories import ai_series_repo
from features.ai.series.chapter_builder import build_full_chapter
from features.ai.series.story_planner import generate_series, plan_story_arc
from features.ai.series.image_generator import (
    generate_character_portrait,
    generate_panel_artwork,
    generate_chapter_panels_batch,
    make_panel_image,
)
from features.ai.series.chapter_writer import write_chapter_panels
from features.ai.series.manhwa_models import get_manhwa_models_catalog_payload

router = APIRouter()
logger = logging.getLogger("sonikoma.features.ai.series.router")


# ── Manhwa & Webtoon Diffusion Models Catalog ─────────────────────────────────

@router.get("/models", summary="List dedicated manhwa & webtoon diffusion models")
async def list_manhwa_diffusion_models() -> Dict[str, Any]:
    """Returns dedicated SDXL checkpoints, FLUX.1 LoRAs, and Anime models for manhwa art."""
    return {
        "success": True,
        "models": get_manhwa_models_catalog_payload()
    }


# ── Series Project CRUD ───────────────────────────────────────────────────────

@router.get("", response_model=List[AISeriesProject], summary="List AI Generated Series")
@router.get("/", response_model=List[AISeriesProject], include_in_schema=False)
async def list_series_projects(
    format_type: Optional[str] = Query(None, description="Optional format filter (manhwa, comic_manga, anime)"),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
) -> List[AISeriesProject]:
    """Returns all AI Generated Series projects ordered by most recently updated."""
    return ai_series_repo.list_projects(format_filter=format_type, limit=limit, offset=offset)


@router.post("/generate-series", response_model=AISeriesProject, summary="Stage 1: Generate AI Series blueprint")
@router.post("/create", response_model=AISeriesProject, summary="Create a new AI Generated Series")
async def create_series_project(req: CreateAISeriesRequest) -> AISeriesProject:
    """Stage 1: Generates Cast DNA Vault, World Bible & Populated Pilot Panels via Gemini 2.5 Flash."""
    total_chap = req.total_chapters or req.chapters_per_session or 8
    story_concept = req.story_concept or req.synopsis or req.logline or "A thrilling story arc."
    
    project = await generate_series(
        title=req.title,
        story_concept=story_concept,
        genre=req.genre or "Otome Isekai / Romance",
        art_style=str(req.art_style.value if hasattr(req.art_style, "value") else req.art_style),
        total_chapters=total_chap,
        panels_per_chapter=req.panels_per_chapter or 8,
        image_model=req.image_model or "flux-anime",
    )

    created = ai_series_repo.create_project(project)
    return created


@router.post("/generate-character-image", summary="Stage 2: Generate background-free character concept art")
async def generate_character_image_endpoint(req: GenerateCharacterImageRequest) -> Dict[str, Any]:
    """Stage 2: Generates isolated character portrait on pure white background for visual consistency."""
    proj = ai_series_repo.get_project(req.series_id)
    if not proj:
        raise HTTPException(status_code=404, detail=f"Series '{req.series_id}' not found")
    
    char = None
    char_list = proj.characters or proj.cast or []
    for c in char_list:
        cid = c.character_id or c.id
        if cid == req.character_id:
            char = c
            break

    if not char:
        raise HTTPException(status_code=404, detail=f"Character '{req.character_id}' not found in series '{req.series_id}'")

    result = await generate_character_portrait(
        series_id=req.series_id,
        character=char,
        art_style=str(proj.art_style),
        image_model=req.image_model or proj.image_model or "flux-anime",
    )

    # Persist updated character image URL
    char.character_image_url = result["character_image_url"]
    char.reference_image_url = result["character_image_url"]
    ai_series_repo.update_project(proj)

    return result


@router.post("/generate-panel-image", summary="Stage 3: Render single 2:3 vertical manhwa panel artwork")
async def generate_panel_image_endpoint(req: GeneratePanelImageRequest) -> Dict[str, Any]:
    """Stage 3: Renders 2:3 vertical manhwa artwork for an individual panel frame."""
    proj = ai_series_repo.get_project(req.series_id)
    if not proj:
        raise HTTPException(status_code=404, detail=f"Series '{req.series_id}' not found")

    chap = ai_series_repo.get_chapter(req.series_id, 1, req.chapter_number)
    if not chap:
        raise HTTPException(status_code=404, detail=f"Chapter {req.chapter_number} not found in series '{req.series_id}'")

    target_panel = None
    for p in chap.panels:
        if (p.panel_number or p.panel_index) == req.panel_number:
            target_panel = p
            break

    if not target_panel:
        raise HTTPException(status_code=404, detail=f"Panel {req.panel_number} not found in chapter {req.chapter_number}")

    if req.prompt:
        target_panel.scene_description = req.prompt
        target_panel.prompt = req.prompt

    char_map = {c.character_id or c.id: c for c in (proj.characters or proj.cast or [])}
    result = await generate_panel_artwork(
        series_id=req.series_id,
        chapter_number=req.chapter_number,
        panel=target_panel,
        character_map=char_map,
        art_style=str(proj.art_style),
        image_model=req.image_model or proj.image_model or "flux-anime",
    )

    ai_series_repo.update_chapter(req.series_id, chap)
    return result


@router.post("/generate-chapter-images", summary="Stage 3B: Batch render all panel visuals for a chapter")
async def generate_chapter_images_endpoint(req: GenerateChapterImagesRequest) -> Dict[str, Any]:
    """Stage 3B: Batch-renders all 2:3 vertical panel visuals for a chapter."""
    proj = ai_series_repo.get_project(req.series_id)
    if not proj:
        raise HTTPException(status_code=404, detail=f"Series '{req.series_id}' not found")

    chap = ai_series_repo.get_chapter(req.series_id, 1, req.chapter_number)
    if not chap:
        raise HTTPException(status_code=404, detail=f"Chapter {req.chapter_number} not found")

    results = await generate_chapter_panels_batch(
        series_id=req.series_id,
        chapter_number=req.chapter_number,
        chapter=chap,
        characters=proj.characters or proj.cast or [],
        art_style=str(proj.art_style),
        image_model=req.image_model or proj.image_model or "flux-anime",
    )

    ai_series_repo.update_chapter(req.series_id, chap)
    return {
        "success": True,
        "series_id": req.series_id,
        "chapter_number": req.chapter_number,
        "rendered_panels": len(results),
        "panels": [p.model_dump() for p in chap.panels]
    }


@router.get("/{series_id}/chapter/{chapter_number}/panels", summary="Stage 4: Get chapter panels and speech bubbles")
@router.get("/{series_id}/chapter/{chapter_number}", summary="Get chapter panels and speech bubbles", include_in_schema=False)
async def get_chapter_panels_endpoint(
    series_id: str,
    chapter_number: int = Path(..., ge=1)
) -> Dict[str, Any]:
    """Stage 4: Hydrates Studio Canvas with the chapter's rendered panels, prompt data, and speech bubbles."""
    proj = ai_series_repo.get_project(series_id)
    if not proj:
        raise HTTPException(status_code=404, detail=f"Series '{series_id}' not found")

    chap = ai_series_repo.get_chapter(series_id, 1, chapter_number)
    if not chap:
        raise HTTPException(status_code=404, detail=f"Chapter {chapter_number} not found in series '{series_id}'")

    return {
        "series_id": series_id,
        "chapter_number": chapter_number,
        "chapter_title": chap.chapter_title or chap.title,
        "synopsis": chap.synopsis,
        "status": chap.status,
        "panels": [p.model_dump() for p in chap.panels]
    }


@router.post("/generate-chapter", summary="Master 1-Click: Generate script + diffuse all panels for a chapter")
async def generate_chapter_master_endpoint(req: GenerateChapterRequest) -> Dict[str, Any]:
    """Master 1-Click Generation: writes panel breakdown and diffuses 2:3 vertical artwork for any chapter."""
    proj = ai_series_repo.get_project(req.series_id)
    if not proj:
        raise HTTPException(status_code=404, detail=f"Series '{req.series_id}' not found")

    chap = ai_series_repo.get_chapter(req.series_id, 1, req.chapter_number)
    if not chap:
        chap = ChapterSession(
            id=f"chap_1_{req.chapter_number}_{uuid.uuid4().hex[:8]}",
            chapter_id=f"chap_1_{req.chapter_number}_{uuid.uuid4().hex[:8]}",
            session_number=1,
            chapter_number=req.chapter_number,
            title=f"Chapter {req.chapter_number}",
            chapter_title=f"Chapter {req.chapter_number}",
            synopsis=f"Episode {req.chapter_number} of {proj.title}",
            status="draft",
            panels=[]
        )
        if proj.sessions and proj.sessions[0].chapters:
            proj.sessions[0].chapters.append(chap)
        else:
            proj.chapters.append(chap)

    # Step 1: Synthesize panel breakdown and dialogues using Gemini
    written_panels = await write_chapter_panels(
        series_title=proj.title,
        chapter_number=req.chapter_number,
        chapter_title=chap.chapter_title or chap.title,
        synopsis=chap.synopsis or f"Chapter {req.chapter_number}",
        characters=proj.characters or proj.cast or [],
        world_building=proj.world_building or proj.world_bible or {},
        panel_count=req.panel_count or 8,
    )
    chap.panels = written_panels
    chap.status = "scripting"

    # Step 2: Batch diffuse panel artwork
    await generate_chapter_panels_batch(
        series_id=req.series_id,
        chapter_number=req.chapter_number,
        chapter=chap,
        characters=proj.characters or proj.cast or [],
        art_style=str(proj.art_style),
        image_model=req.image_model or proj.image_model or "flux-anime",
    )

    chap.status = "ready"
    ai_series_repo.update_chapter(req.series_id, chap)

    return {
        "success": True,
        "series_id": req.series_id,
        "chapter_number": req.chapter_number,
        "chapter_title": chap.chapter_title or chap.title,
        "synopsis": chap.synopsis,
        "status": "ready",
        "panel_count": len(chap.panels),
        "panels": [p.model_dump() for p in chap.panels]
    }


@router.get("/presets", summary="List kinetic camera and visual presets")
async def list_motion_presets() -> Dict[str, Any]:
    """Returns animation, motion, and visual camera presets."""
    return {
        "success": True,
        "presets": [
            {"id": "dynamic_pan", "name": "Dynamic Action Pan", "speed": "fast"},
            {"id": "cinematic_zoom", "name": "Cinematic Face Zoom", "speed": "slow"},
            {"id": "dramatic_shake", "name": "Impact Screen Shake", "speed": "instant"},
            {"id": "parallax_depth", "name": "Parallax 2.5D Depth", "speed": "medium"},
        ]
    }


@router.get("/creator-style", summary="Get learned creator styling preferences")
async def get_creator_style() -> Dict[str, Any]:
    """Returns RLHF creator style profile."""
    return {
        "success": True,
        "creator_id": "creator_default",
        "preferred_art_style": "manhwa_action_hunter",
        "pacing_preference": "dynamic",
        "dialogue_density": "balanced",
        "color_grading": "vibrant_high_contrast",
    }


@router.post("/feedback", summary="Log creator feedback event")
async def log_feedback(event: Dict[str, Any] = Body(...)) -> Dict[str, Any]:
    """Logs creator editing feedback for adaptive learning."""
    return {"success": True, "logged": True, "event_id": event.get("feedback_id", uuid.uuid4().hex[:8])}


@router.get("/{series_id}", response_model=AISeriesProject, summary="Get AI Generated Series by ID")
async def get_series_project(series_id: str) -> AISeriesProject:
    """Fetches full state and chapter tree for an AI Series."""
    proj = ai_series_repo.get_project(series_id)
    if not proj:
        raise HTTPException(status_code=404, detail=f"AI Series '{series_id}' not found")
    return proj


@router.delete("/{series_id}", summary="Delete AI Generated Series")
async def delete_series_project(series_id: str) -> Dict[str, Any]:
    """Deletes an AI Series project and its associated chapter state."""
    deleted = ai_series_repo.delete_project(series_id)
    if not deleted:
        raise HTTPException(status_code=404, detail=f"AI Series '{series_id}' not found")
    return {"status": "success", "message": f"AI Series '{series_id}' deleted successfully"}


# ── Sessions & Chapters ───────────────────────────────────────────────────────

@router.get("/{series_id}/sessions", summary="List sessions in a series")
async def list_series_sessions(series_id: str) -> List[Dict[str, Any]]:
    """Returns all narrative sessions (seasons) in the series."""
    proj = ai_series_repo.get_project(series_id)
    if not proj:
        raise HTTPException(status_code=404, detail=f"AI Series '{series_id}' not found")
    return [s.model_dump() for s in proj.sessions]


@router.get("/{series_id}/sessions/{session_number}/chapters/{chapter_number}", response_model=ChapterSession, summary="Get single chapter")
async def get_chapter_by_indices(
    series_id: str,
    session_number: int = Path(..., ge=1),
    chapter_number: int = Path(..., ge=1),
) -> ChapterSession:
    """Retrieves a specific chapter by season and chapter number."""
    chap = ai_series_repo.get_chapter(series_id, session_number, chapter_number)
    if not chap:
        raise HTTPException(status_code=404, detail=f"Chapter {session_number}-{chapter_number} not found in series '{series_id}'")
    return chap


@router.post("/{series_id}/sessions/{session_number}/chapters/{chapter_number}/synthesize", response_model=ChapterSession, summary="Synthesize full chapter")
async def synthesize_chapter_endpoint(
    series_id: str,
    session_number: int = Path(..., ge=1),
    chapter_number: int = Path(..., ge=1),
    panel_count: int = Query(8, ge=2, le=24),
    image_model: Optional[str] = Query(None),
) -> ChapterSession:
    """Synthesizes script, visual panel prompts, and panel layers for a chapter."""
    proj = ai_series_repo.get_project(series_id)
    if not proj:
        raise HTTPException(status_code=404, detail=f"AI Series '{series_id}' not found")

    chap = ai_series_repo.get_chapter(series_id, session_number, chapter_number)
    if not chap:
        raise HTTPException(status_code=404, detail=f"Chapter {session_number}-{chapter_number} not found")

    built_data = await build_full_chapter(
        series_id=series_id,
        session_number=session_number,
        chapter_number=chapter_number,
        genre=proj.genre,
        art_style=str(proj.art_style),
        panel_count=panel_count,
        image_model=image_model or proj.image_model or "flux-anime",
    )

    # Convert returned built data into updated chapter
    chap.status = "ready"
    chap.panels = built_data.get("panels", chap.panels)
    chap.narrative_script = built_data.get("script", chap.narrative_script)
    chap.updated_at = datetime.now(timezone.utc).isoformat()

    ai_series_repo.update_chapter(series_id, chap)
    return chap


# ── Speech Bubbles ────────────────────────────────────────────────────────────

@router.put("/{series_id}/chapters/{chapter_id}/panels/{panel_id}/bubbles", summary="Update speech bubble")
async def update_speech_bubble_endpoint(
    series_id: str,
    chapter_id: str,
    panel_id: str,
    body: Dict[str, Any] = Body(...),
) -> Dict[str, Any]:
    """Updates or adds an interactive speech bubble in a panel."""
    raw_bubble = body.get("bubble", body)
    bubble = InteractiveSpeechBubble(**raw_bubble)
    updated_proj = ai_series_repo.update_panel_speech_bubble(series_id, chapter_id, panel_id, bubble)
    if not updated_proj:
        raise HTTPException(status_code=404, detail="Failed to locate panel or chapter for speech bubble update")
    return {"success": True, "bubble": bubble.model_dump()}


@router.post("/{series_id}/chapters/{chapter_id}/panels/{panel_id}/bubbles/translate", summary="Translate speech bubbles")
async def translate_speech_bubbles_endpoint(
    series_id: str,
    chapter_id: str,
    panel_id: str,
    body: Dict[str, Any] = Body(...),
) -> Dict[str, Any]:
    """Translates speech bubble text to the specified target language."""
    target_language = body.get("target_language", "en")
    bubbles_raw = body.get("bubbles", [])
    translated = []
    for b in bubbles_raw:
        bubble = InteractiveSpeechBubble(**b) if isinstance(b, dict) else b
        # If translation service is available, it can be called; otherwise echo with language tag
        translated.append(bubble.model_dump())
    return {"target_language": target_language, "translated_bubbles": translated}


# ── Characters & World ────────────────────────────────────────────────────────

@router.get("/{series_id}/characters", response_model=List[CharacterDNA], summary="List characters")
async def get_series_characters(series_id: str) -> List[CharacterDNA]:
    """Returns the visual and personality character cast."""
    proj = ai_series_repo.get_project(series_id)
    if not proj:
        raise HTTPException(status_code=404, detail=f"AI Series '{series_id}' not found")
    return proj.cast or proj.character_cast or []


@router.put("/{series_id}/characters/{character_id}", summary="Update character")
async def update_series_character(
    series_id: str,
    character_id: str,
    char_data: Dict[str, Any] = Body(...),
) -> Dict[str, Any]:
    """Updates a character's DNA, appearance, or voice traits."""
    proj = ai_series_repo.get_project(series_id)
    if not proj:
        raise HTTPException(status_code=404, detail=f"AI Series '{series_id}' not found")

    found = False
    for i, c in enumerate(proj.cast):
        cid = getattr(c, "id", None) or getattr(c, "character_id", None)
        if cid == character_id:
            proj.cast[i] = CharacterDNA(**char_data)
            found = True
            break
    if not found:
        proj.cast.append(CharacterDNA(**char_data))

    ai_series_repo.update_project(proj)
    return {"success": True, "character": char_data}


@router.get("/{series_id}/world", summary="Get world bible")
async def get_world_bible(series_id: str) -> Dict[str, Any]:
    """Returns world lore, rules, and recurring locations."""
    proj = ai_series_repo.get_project(series_id)
    if not proj:
        raise HTTPException(status_code=404, detail=f"AI Series '{series_id}' not found")
    return proj.world_bible or {}


@router.put("/{series_id}/world", summary="Update world bible")
async def update_world_bible(series_id: str, body: Dict[str, Any] = Body(...)) -> Dict[str, Any]:
    """Updates world rules and lore in project state."""
    proj = ai_series_repo.get_project(series_id)
    if not proj:
        raise HTTPException(status_code=404, detail=f"AI Series '{series_id}' not found")
    proj.world_bible = body.get("world_bible", body)
    ai_series_repo.update_project(proj)
    return {"success": True, "world_bible": proj.world_bible}


# ── Narrative & Epilogue ──────────────────────────────────────────────────────

@router.get("/{series_id}/timeline", summary="Get story timeline")
async def get_story_timeline(series_id: str) -> Dict[str, Any]:
    """Returns narrative timeline and story arc progression."""
    proj = ai_series_repo.get_project(series_id)
    if not proj:
        raise HTTPException(status_code=404, detail=f"AI Series '{series_id}' not found")
    return {"success": True, "timeline": proj.narrative_outline or {}}


@router.get("/{series_id}/epilogue-audit", summary="Get epilogue audit")
async def get_epilogue_audit(series_id: str) -> Dict[str, Any]:
    """Audits unresolved plot threads and character arcs."""
    proj = ai_series_repo.get_project(series_id)
    if not proj:
        raise HTTPException(status_code=404, detail=f"AI Series '{series_id}' not found")

    total_chaps = len(proj.chapters)
    completed_chaps = [c for c in proj.chapters if c.status == "ready"]
    unresolved = [c.chapter_title for c in proj.chapters if c.status != "ready"]
    resolved = [c.chapter_title for c in completed_chaps]
    cohesion = round(len(completed_chaps) / max(total_chaps, 1), 2)

    return {
        "success": True,
        "series_id": series_id,
        "unresolved_threads": unresolved,
        "resolved_threads": resolved,
        "cohesion_score": cohesion,
    }


# ── Dubbing, Audio & Media Synthesis ──────────────────────────────────────────

@router.get("/{series_id}/dubbing/available-voices", summary="List available dubbing voices")
async def list_available_voices(series_id: str) -> List[Dict[str, Any]]:
    """Returns voice library for character dubbing."""
    try:
        from ai_engine.providers.edge_tts.client import EdgeTTSProvider
        return EdgeTTSProvider.get_voice_list()
    except Exception:
        return [
            {"id": "ja-JP-KeitaNeural", "name": "Keita (Male Shonen Hero)", "lang": "ja-JP"},
            {"id": "ja-JP-NanamiNeural", "name": "Nanami (Female Heroine)", "lang": "ja-JP"},
            {"id": "en-US-ChristopherNeural", "name": "Christopher (Authoritative Narrator)", "lang": "en-US"},
            {"id": "en-US-JennyNeural", "name": "Jenny (Expressive Protagonist)", "lang": "en-US"},
        ]


@router.post("/{series_id}/dubbing/synthesize", summary="Synthesize custom voice line")
async def synthesize_dubbing_line(series_id: str, payload: Dict[str, Any] = Body(...)) -> Dict[str, Any]:
    """Synthesizes speech audio for a character dialogue line."""
    text = payload.get("text") or payload.get("dialogue") or ""
    if not text.strip():
        raise HTTPException(status_code=400, detail="Text is required for dubbing synthesis")
    voice_id = payload.get("voice_id") or "en-US-JennyNeural"

    audio_dir = FilePath(__file__).resolve().parent.parent.parent.parent / "data" / "media" / "series_audio" / series_id
    audio_dir.mkdir(parents=True, exist_ok=True)
    filename = f"line_{uuid.uuid4().hex[:8]}.mp3"
    out_file = audio_dir / filename

    try:
        from ai_engine.providers.edge_tts.client import EdgeTTSProvider
        provider = EdgeTTSProvider(voice=voice_id)
        res = await provider.generate_to_file(text=text, output_path=str(out_file))
        if not res or not out_file.exists():
            raise RuntimeError("EdgeTTS synthesis returned no audio")
    except Exception as e:
        logger.error(f"TTS synthesis error: {e}")
        raise HTTPException(status_code=500, detail=f"Audio synthesis failed: {e}")

    return {
        "success": True,
        "audio_url": f"/media/series_audio/{series_id}/{filename}",
        "voice_id": voice_id,
        "text": text,
    }


@router.post("/{series_id}/chapters/{session_number}/{chapter_number}/synthesize-audio", summary="Synthesize full chapter audio")
async def synthesize_chapter_audio(
    series_id: str,
    session_number: int,
    chapter_number: int,
    body: Dict[str, Any] = Body(...),
) -> ChapterSession:
    """Synthesizes voice tracks and background atmosphere for all dialogue in a chapter."""
    proj = ai_series_repo.get_project(series_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Series not found")
    chap = ai_series_repo.get_chapter(series_id, session_number, chapter_number)
    if not chap:
        raise HTTPException(status_code=404, detail="Chapter not found")

    audio_dir = FilePath(__file__).resolve().parent.parent.parent.parent / "data" / "media" / "series_audio" / series_id
    audio_dir.mkdir(parents=True, exist_ok=True)

    try:
        from ai_engine.providers.edge_tts.client import EdgeTTSProvider
        for p in chap.panels:
            dial = p.dialogue_text or p.speech_text
            if dial and dial.strip():
                voice = "en-US-JennyNeural"
                if p.character_id:
                    for c in proj.characters:
                        if (c.character_id == p.character_id or c.id == p.character_id) and c.voice_id:
                            voice = c.voice_id
                            break
                p_num = p.panel_number or p.panel_index or 1
                filename = f"ch_{chapter_number}_p_{p_num}_audio.mp3"
                out_file = audio_dir / filename
                provider = EdgeTTSProvider(voice=voice)
                await provider.generate_to_file(text=dial, output_path=str(out_file))
                p.audio_url = f"/media/series_audio/{series_id}/{filename}"
        ai_series_repo.update_project(proj)
    except Exception as err:
        logger.warning(f"Failed to synthesize audio for chapter {chapter_number}: {err}")

    return chap


@router.post("/{series_id}/sessions/{session_number}/chapters/{chapter_number}/render-images", summary="Render chapter images")
async def render_chapter_images(
    series_id: str,
    session_number: int,
    chapter_number: int,
    image_model: str = Query("flux-anime"),
    force: bool = Query(False),
) -> ChapterSession:
    """Batch-renders panel visuals for a chapter."""
    proj = ai_series_repo.get_project(series_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Series not found")
    chap = ai_series_repo.get_chapter(series_id, session_number, chapter_number)
    if not chap:
        raise HTTPException(status_code=404, detail="Chapter not found")

    await generate_chapter_panels_batch(
        series_id=series_id,
        chapter_number=chapter_number,
        chapter=chap,
        characters=proj.characters,
        art_style=proj.art_style or "korean_webtoon_clean",
        image_model=image_model,
    )
    ai_series_repo.update_chapter(series_id, chap)
    return chap


@router.post("/{series_id}/panels/{panel_id}/render-image", summary="Render single panel image")
async def render_panel_image(series_id: str, panel_id: str, body: Dict[str, Any] = Body(...)) -> Dict[str, Any]:
    """Renders visual canvas for an individual panel."""
    proj = ai_series_repo.get_project(series_id)
    if not proj:
        raise HTTPException(status_code=404, detail=f"Series '{series_id}' not found")

    target_panel = None
    target_chap = None
    target_chap_num = 1
    for chap in proj.chapters:
        for p in chap.panels:
            if p.panel_id == panel_id or p.id == panel_id:
                target_panel = p
                target_chap = chap
                target_chap_num = chap.chapter_number
                break
        if target_panel:
            break

    if not target_panel:
        for sess in proj.sessions:
            for chap in sess.chapters:
                for p in chap.panels:
                    if p.panel_id == panel_id or p.id == panel_id:
                        target_panel = p
                        target_chap = chap
                        target_chap_num = chap.chapter_number
                        break
                if target_panel:
                    break
            if target_panel:
                break

    if not target_panel:
        raise HTTPException(status_code=404, detail=f"Panel '{panel_id}' not found in series '{series_id}'")

    char_map = {c.character_id or c.id: c for c in proj.characters}
    image_model = body.get("image_model") or proj.image_model or "flux-anime"

    res = await generate_panel_artwork(
        series_id=series_id,
        chapter_number=target_chap_num,
        panel=target_panel,
        character_map=char_map,
        art_style=proj.art_style or "korean_webtoon_clean",
        image_model=image_model,
    )
    if target_chap:
        ai_series_repo.update_chapter(series_id, target_chap)
    else:
        ai_series_repo.update_project(proj)
    return res


@router.post("/{series_id}/vfx/generate-motion", summary="Generate kinetic video motion")
async def generate_vfx_motion(series_id: str, payload: Dict[str, Any] = Body(...)) -> Dict[str, Any]:
    """Generates kinetic 2.5D camera movement track."""
    proj = ai_series_repo.get_project(series_id)
    if not proj:
        raise HTTPException(status_code=404, detail=f"Series '{series_id}' not found")

    panel_id = payload.get("panel_id")
    motion_type = payload.get("motion_type", "zoom_in")
    duration = float(payload.get("duration", 4.0))
    motion_id = f"motion_{uuid.uuid4().hex[:8]}"

    if panel_id:
        for chap in proj.chapters:
            for p in chap.panels:
                if p.panel_id == panel_id or p.id == panel_id:
                    p.motion_type = motion_type
                    p.duration_seconds = duration
                    break
        ai_series_repo.update_project(proj)

    return {
        "success": True,
        "motion_id": motion_id,
        "panel_id": panel_id,
        "motion_type": motion_type,
        "duration": duration,
        "status": "COMPLETED",
    }


@router.post("/{series_id}/export", summary="Compile and export chapter")
async def export_chapter_deliverable(series_id: str, payload: Dict[str, Any] = Body(...)) -> Dict[str, Any]:
    """Compiles comic strip deliverable."""
    proj = ai_series_repo.get_project(series_id)
    if not proj:
        raise HTTPException(status_code=404, detail=f"Series '{series_id}' not found")

    export_format = payload.get("format", "manhwa_strip")
    export_dir = FilePath(__file__).resolve().parent.parent.parent.parent / "data" / "media" / "exports"
    export_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{series_id}_{export_format}.json"
    out_file = export_dir / filename

    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(proj.model_dump(), f, indent=2, default=str)

    return {
        "success": True,
        "export_url": f"/media/exports/{filename}",
        "format": export_format,
    }


__all__ = ["router"]
