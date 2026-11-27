"""
backend/features/ai/router/analysis.py
─────────────────────────────────────────────────────────────────────────────
AI Vision & Panel Analysis API Router (/api/v1/ai/*).

Endpoints:
- POST /analyze-all-panels   – Full storyboard analysis with rolling story memory
- POST /analyze-single-image – Analyze a single panel (dialogue, SFX, narrative)
- POST /analyze-batch        – Batch analyze panels concurrently
- POST /analyze-sequence     – Sequential panel analysis
- POST /ai-smart-crop        – Smart panel detection & bounding boxes
- POST /ai-detect-panels     – Alias for ai-smart-crop
- POST /generate-speech-text – Generates narrative speech lines for panels
- GET  /emotion              – Detects emotion and cadence
- GET  /sound-effects        – Sound effects classifier
─────────────────────────────────────────────────────────────────────────────
"""

import logging
from typing import Dict, Any, List, Optional, Union
from fastapi import APIRouter, HTTPException, Depends, Query, Body

from app.core.dependencies.auth import get_all_user_keys, get_optional_current_user
from features.ai.schemas import (
    ReadPanelRequest,
    ReadPanelResponse,
    AnalyzeImageRequest,
    AnalyzeBatchRequest,
    AnalyzeSequenceRequest,
    AnalyzePanelSequenceRequest,
    SmartCropRequest,
    SmartCropBatchRequest,
)
from features.ai.analysis import (
    read_panel,
    read_many_panels,
    cut_out_panels,
    find_emotion,
    find_sound_effects,
)
from features.ai.narrative.story_memory import remember_story
from features.ai.narrative.write_script import write_story_script

logger = logging.getLogger("sonikoma.features.ai.router.analysis")

# Note: No prefix here so routes mount directly under /api/v1/ai/
# We also include /analysis/* aliases for backwards compatibility.
router = APIRouter(tags=["AI Vision Analysis"])


# ── 1. Batch & Storyboard Analysis (/analyze-all-panels) ──────────────────────

@router.post("/analyze-all-panels", summary="Analyze all storyboard panels with rolling story memory")
@router.post("/analyze-panels", include_in_schema=False)
@router.post("/analysis/analyze-all-panels", include_in_schema=False)
@router.post("/analysis/analyze-panels", include_in_schema=False)
async def endpoint_analyze_all_panels(
    req: AnalyzePanelSequenceRequest,
    user_keys: dict = Depends(get_all_user_keys),
    current_user: Optional[dict] = Depends(get_optional_current_user),
) -> Dict[str, Any]:
    """Analyzes all storyboard panels, extracting dialogue, speaker names, emotion,

    SFX, visual description, camera motion cues, and cinematic narrative.
    """
    panels = req.panels or []
    if not panels:
        raise HTTPException(
            status_code=400,
            detail="Either 'panels' or 'urls' must be provided and non-empty."
        )

    provider = "gemini"
    api_key = user_keys.get("gemini")
    model_name = req.model or req.model_name or "gemini-2.5-flash"

    # Convert request panels to dict items for read_many_panels
    panel_inputs: List[Dict[str, Any]] = []
    for idx, p in enumerate(panels):
        panel_url = p.url or p.image_url or p.image or ""
        p_context = p.story_context or req.story_context or req.story_notes
        panel_inputs.append({
            "image": panel_url,
            "url": panel_url,
            "context": p_context,
            "id": getattr(p, "id", None) or f"panel_{idx}",
            "speaker_name": getattr(p, "speaker_name", None),
        })

    try:
        raw_analyses = await read_many_panels(
            panels=panel_inputs,
            parallel_limit=4,
            ai_provider=provider,
            model_name=model_name,
            api_key=api_key,
            remember_story=True,
        )
    except Exception as exc:
        logger.error(f"Batch panel analysis failed: {exc}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(exc))

    # Initialize rolling memory
    rolling_memory: Dict[str, Any] = req.story_memory if isinstance(req.story_memory, dict) else {}
    if not rolling_memory and req.story_context:
        rolling_memory = {"current_scene": req.story_context}

    results: List[Dict[str, Any]] = []
    overall_scene_parts: List[str] = []

    for idx, p in enumerate(panels):
        panel_url = p.url or p.image_url or p.image or ""
        analysis = raw_analyses[idx] if idx < len(raw_analyses) else {}
        if isinstance(analysis, dict) and analysis.get("analysis"):
            analysis_dict = analysis["analysis"]
        else:
            analysis_dict = analysis if isinstance(analysis, dict) else {}

        # Update rolling memory with this panel's turn
        rolling_memory = remember_story(rolling_memory, analysis_dict, idx)

        vis = analysis_dict.get("visual_description", "")
        if vis and len(overall_scene_parts) < 3:
            overall_scene_parts.append(vis)

        narrative_text = (
            analysis_dict.get("narrative")
            or analysis_dict.get("narrativeText")
            or "The scene progresses forward."
        )

        item = {
            "url": panel_url,
            "panel_index": idx,
            "id": getattr(p, "id", None) or f"panel_{idx}",
            "speech_text": analysis_dict.get("speech_text", ""),
            "speaker_name": analysis_dict.get("speaker_name", "Narrator"),
            "speaker_gender": analysis_dict.get("speaker_gender", "neutral"),
            "emotion": analysis_dict.get("emotion", "neutral"),
            "sfx": analysis_dict.get("sfx", ""),
            "motion_type": analysis_dict.get("motion_type", "zoom_in"),
            "visual_description": vis,
            "narrative": narrative_text,
            "narrativeText": narrative_text,
            "duration": analysis_dict.get("duration", 3.0),
            "model": model_name,
            "success": True,
            "analysis": analysis_dict,
        }
        results.append(item)

    success_count = len([r for r in results if r.get("success")])
    overall_summary = " ".join(overall_scene_parts) if overall_scene_parts else "Story progression."

    return {
        "success": success_count > 0,
        "results": results,
        "combined_analysis": {
            "panels": results,
            "overall_scene_summary": overall_summary,
            "story_memory": rolling_memory,
        },
        "model": model_name,
        "success_count": success_count,
        "total_count": len(results),
        "story_memory": rolling_memory,
    }


# ── 2. Single Panel Vision Analysis (/analyze-single-image) ──────────────────

@router.post("/analyze-single-image", summary="Analyze a single storyboard panel")
@router.post("/analyze-image", include_in_schema=False)
@router.post("/read-panel", include_in_schema=False)
@router.post("/analysis/read-panel", include_in_schema=False)
@router.post("/analysis/analyze-single-image", include_in_schema=False)
async def endpoint_analyze_single_image(
    req: AnalyzeImageRequest,
    user_keys: dict = Depends(get_all_user_keys),
    current_user: Optional[dict] = Depends(get_optional_current_user),
) -> Dict[str, Any]:
    """Reads a single comic panel image and extracts dialogue, characters,

    emotion, motion cues, and cinematic narration.
    """
    pic_url = req.url or req.picture_url
    if not pic_url:
        raise HTTPException(status_code=400, detail="Missing required 'url' or 'picture_url'.")

    provider = "gemini"
    api_key = user_keys.get("gemini")
    model_name = req.model or req.model_name or "gemini-2.5-flash"

    try:
        raw = await read_panel(
            picture=pic_url,
            story_notes=req.story_context or req.story_notes,
            past_events=None,
            ai_provider=provider,
            model_name=model_name,
            api_key=api_key,
        )
    except Exception as exc:
        logger.error(f"Single image analysis failed: {exc}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(exc))

    analysis = raw.get("analysis", {})
    narrative_text = (
        analysis.get("narrative")
        or analysis.get("narrativeText")
        or "The scene progresses forward."
    )

    return {
        "success": raw.get("success", True),
        "url": pic_url,
        "speech_text": analysis.get("speech_text", ""),
        "speaker_name": analysis.get("speaker_name", "Narrator"),
        "speaker_gender": analysis.get("speaker_gender", "neutral"),
        "emotion": analysis.get("emotion", "neutral"),
        "sfx": analysis.get("sfx", ""),
        "motion_type": analysis.get("motion_type", "zoom_in"),
        "visual_description": analysis.get("visual_description", ""),
        "narrative": narrative_text,
        "narrativeText": narrative_text,
        "duration": analysis.get("duration", 3.0),
        "model": model_name,
        "analysis": analysis,
    }


# ── 3. Batch Panel Vision Analysis (/analyze-batch) ──────────────────────────

@router.post("/analyze-batch", summary="Batch analyze up to 20 panels concurrently")
@router.post("/analysis/analyze-batch", include_in_schema=False)
async def endpoint_analyze_batch(
    req: AnalyzeBatchRequest,
    user_keys: dict = Depends(get_all_user_keys),
    current_user: Optional[dict] = Depends(get_optional_current_user),
) -> Dict[str, Any]:
    """Concurrent batch panel analysis with bounded parallelism."""
    urls = req.urls or []
    if not urls:
        raise HTTPException(status_code=400, detail="The 'urls' list cannot be empty.")

    provider = "gemini"
    api_key = user_keys.get("gemini")
    model_name = req.model or "gemini-2.5-flash"

    panel_inputs = [{"image": u, "url": u, "id": f"p_{i}"} for i, u in enumerate(urls)]
    results = await read_many_panels(
        panels=panel_inputs,
        parallel_limit=4,
        ai_provider=provider,
        model_name=model_name,
        api_key=api_key,
    )
    return {"success": True, "results": results, "total": len(results)}


# ── 4. Sequence Analysis (/analyze-sequence) ──────────────────────────────────

@router.post("/analyze-sequence", summary="Sequential panel analysis")
@router.post("/analysis/analyze-sequence", include_in_schema=False)
async def endpoint_analyze_sequence(
    req: AnalyzeSequenceRequest,
    user_keys: dict = Depends(get_all_user_keys),
    current_user: Optional[dict] = Depends(get_optional_current_user),
) -> Dict[str, Any]:
    """Evaluates sequential comic images to preserve character voice and mood."""
    target_urls = req.urls or req.panels or []
    if not target_urls:
        raise HTTPException(status_code=400, detail="The 'urls' or 'panels' list cannot be empty.")

    panel_inputs = [{"image": u, "url": u, "id": f"p_{i}"} for i, u in enumerate(target_urls)]
    results = await read_many_panels(
        panels=panel_inputs,
        parallel_limit=4,
        ai_provider="gemini",
        model_name=req.model or "gemini-2.5-flash",
        api_key=user_keys.get("gemini"),
    )
    return {"success": True, "results": results}


# ── 5. AI Smart Crop & Panel Detection (/ai-smart-crop, /ai-detect-panels) ────

@router.post("/ai-smart-crop", summary="Smart crop long webtoon strips into distinct comic panels")
@router.post("/smart-crop", include_in_schema=False)
@router.post("/ai-detect-panels", include_in_schema=False)
@router.post("/detect-panels", include_in_schema=False)
@router.post("/analysis/smart-crop", include_in_schema=False)
async def endpoint_smart_crop(
    req: SmartCropRequest,
    user_keys: dict = Depends(get_all_user_keys),
    current_user: Optional[dict] = Depends(get_optional_current_user),
) -> Dict[str, Any]:
    """Detects comic panel bounding boxes and cuts strips into individual panel files."""
    target_url = req.url or req.image_url or req.picture_url
    if not target_url:
        raise HTTPException(status_code=400, detail="Missing required 'url' field.")

    res = await cut_out_panels(
        strip_picture=target_url,
        smallest_height=int(req.minHeightPx or 60),
        auto_cut=True,
        ai_provider="gemini",
        api_key=user_keys.get("gemini"),
    )
    return res


@router.post("/ai-smart-crop-batch", summary="Batch smart crop across multiple webtoon strips")
@router.post("/analysis/smart-crop-batch", include_in_schema=False)
async def endpoint_smart_crop_batch(
    req: SmartCropBatchRequest,
    user_keys: dict = Depends(get_all_user_keys),
    current_user: Optional[dict] = Depends(get_optional_current_user),
) -> Dict[str, Any]:
    """Batch processes multiple strip URLs through smart panel detection."""
    urls = req.urls or []
    if not urls:
        raise HTTPException(status_code=400, detail="The 'urls' list cannot be empty.")

    batch_results = []
    for u in urls:
        r = await cut_out_panels(
            strip_picture=u,
            smallest_height=int(req.minHeightPx or 60),
            auto_cut=True,
            ai_provider="gemini",
            api_key=user_keys.get("gemini"),
        )
        batch_results.append({"url": u, "result": r})

    return {"success": True, "results": batch_results, "total": len(batch_results)}


# ── 6. Speech & Narration Script Synthesis (/generate-speech-text) ────────────

@router.post("/generate-speech-text", summary="Generates spoken narrative script from comic panels")
@router.post("/analysis/generate-speech-text", include_in_schema=False)
async def endpoint_generate_speech_text(
    body: Dict[str, Any] = Body(...),
    user_keys: dict = Depends(get_all_user_keys),
) -> Dict[str, Any]:
    """Turns panel dialogue or scene description into clean voiceover speech lines."""
    panels = body.get("panels") or []
    if not panels and body.get("dialogue"):
        panels = [{"speech_text": body.get("dialogue")}]
    elif not panels and body.get("text"):
        panels = [{"speech_text": body.get("text")}]

    script = await write_story_script(
        panels=panels,
        voice_tone=body.get("voice_tone", "cinematic"),
        ai_provider="gemini",
        api_key=user_keys.get("gemini"),
    )
    return {"success": True, "script": script}


# ── 7. Emotion & SFX Classifier Endpoints ─────────────────────────────────────

@router.get("/emotion", summary="Detect emotion and cadence from dialogue")
@router.get("/analysis/emotion", include_in_schema=False)
def endpoint_find_emotion(line: str = Query(...), look: str = Query("")) -> Dict[str, Any]:
    """Detects emotion and speaking cadence from dialogue line."""
    return find_emotion(speech_line=line, face_look=look or None)


@router.get("/sound-effects", summary="Match comic SFX words to sound categories")
@router.get("/analysis/sound-effects", include_in_schema=False)
def endpoint_find_sfx(word: str = Query(...), genre: str = Query("action")) -> Dict[str, Any]:
    """Matches comic sound effect word to audio effect categories."""
    return find_sound_effects(sound_word=word, genre=genre)


__all__ = ["router"]
