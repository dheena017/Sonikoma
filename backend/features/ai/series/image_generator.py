"""
backend/features/ai/series/image_generator.py
─────────────────────────────────────────────────────────────────────────────
AI Artwork & Diffusion Engine for AI Series Studio:
- Support for Dedicated Manhwa & Webtoon Models (SDXL & FLUX.1 LoRAs):
  * John6666/toonystark-korean-webtoon-xl-pony10-sdxl (Pony V6 Korean Webtoon)
  * John6666/mam-max-manhwa-v1-sdxl (Modern action/fantasy manhwa coloring)
  * yongjinchoi/sdxl-webtoon-model (Webtoon characters & scenes)
  * adarshnagrikar/studio-ai-manhwa (FLUX.1 LoRA, trigger: "manhwa style")
  * dandaodn/webtoon (FLUX.1 LoRA, trigger: "webtoon")
  * jinwook28/HF-manhwa-1 (FLUX.1 LoRA, trigger: "manhwa")
  * cagliostrolab/animagine-xl-3.1 (Anime & Webtoon powerhouse)
  * parsee-mizuhashi/mangaka (B&W monochrome comic panels)
  * flux-anime (Fast Free-tier Default)
- Multi-tier routing: Hugging Face Inference -> Pollinations AI
─────────────────────────────────────────────────────────────────────────────
"""

from __future__ import annotations

import os
import logging
from typing import Dict, Any, List, Optional, Tuple
from pathlib import Path

from ai_engine.providers.pollinations.client import PollinationsClient
from ai_engine.providers.huggingface.client import HuggingFaceClient
from features.ai.series.schemas import CharacterDNA, AISeriesPanel, ChapterSession
from features.ai.series.manhwa_models import (
    resolve_manhwa_model,
    enrich_prompt_for_model,
    ManhwaModelSpec,
)

logger = logging.getLogger("sonikoma.features.ai.series.image_generator")

# Target persistent directory for series artwork
MEDIA_DIR = Path(__file__).resolve().parent.parent.parent.parent / "data" / "media" / "series_images"
MEDIA_DIR.mkdir(parents=True, exist_ok=True)


def _get_series_media_dir(series_id: str) -> Path:
    target_dir = MEDIA_DIR / str(series_id)
    target_dir.mkdir(parents=True, exist_ok=True)
    return target_dir


async def _synthesize_manhwa_image(
    base_prompt: str,
    model_name_or_id: Optional[str],
    width: int = 720,
    height: int = 1080
) -> Tuple[Optional[bytes], str]:
    """
    Synthesizes manhwa art using the requested checkpoint or LoRA.
    Routes to HuggingFace Inference API if available, cascading to Pollinations AI.
    """
    spec = resolve_manhwa_model(model_name_or_id)
    enriched_prompt = enrich_prompt_for_model(base_prompt, spec.id)

    # 1. Attempt HuggingFace inference if configured and applicable
    if spec.category in ("sdxl_manhwa", "flux_lora", "anime_powerhouse") and HuggingFaceClient.is_available():
        client = HuggingFaceClient.get_client()
        if client:
            try:
                hf_bytes = await HuggingFaceClient.generate_image(
                    prompt=enriched_prompt,
                    model=spec.repo_id,
                    width=width,
                    height=height
                )
                if hf_bytes and len(hf_bytes) > 1000:
                    logger.info(f"Synthesized via HuggingFace model '{spec.repo_id}'")
                    return hf_bytes, spec.name
            except Exception as hf_err:
                logger.warning(f"[HuggingFace] '{spec.repo_id}' error: {hf_err}. Cascading to Pollinations.")

    # 2. Resilient Pollinations generation with model-specific trigger words
    img_bytes, successful_model, err = await PollinationsClient.generate_image(
        prompt=enriched_prompt,
        model="flux-anime",
        width=width,
        height=height,
        timeout=25.0
    )
    if img_bytes and len(img_bytes) > 1000:
        return img_bytes, f"{spec.name} ({successful_model})"

    return None, spec.name


async def generate_character_portrait(
    series_id: str,
    character: CharacterDNA,
    art_style: str = "korean_webtoon_clean",
    image_model: str = "flux-anime",
) -> Dict[str, Any]:
    """
    Stage 2 API implementation: Generates background-free character concept art.
    The character is isolated on a pure white background for visual DNA consistency.
    """
    char_id = character.character_id or character.id or "char_main"
    char_name = character.character_name or character.name or "Character"
    role = character.role or "supporting"
    
    app = character.visual_appearance or {}
    face = app.get("face") or "sharp aristocratic features"
    hair = app.get("hair") or character.hair_color or "flowing hair"
    eyes = app.get("eyes") or character.eye_color or "piercing eyes"
    build = app.get("build") or "slender noble build"
    clothing = app.get("clothing") or character.clothing_palette or "regal court attire"
    acc = ", ".join(app.get("accessories") or character.accessories or [])

    spec = resolve_manhwa_model(image_model)

    raw_prompt = (
        f"full body character concept art, {char_name}, {role}, {face}, {hair}, {eyes}, {build}, {clothing}, {acc}, "
        f"pure solid plain white background, isolated on pure white background, studio character sheet, "
        f"zero background scenery, no room, no walls, high quality {art_style}, clean 2D manhwa webtoon linework, masterpiece"
    )

    series_folder = _get_series_media_dir(series_id)
    filename = f"{char_id}.png"
    out_file = series_folder / filename
    relative_url = f"/media/series_images/{series_id}/{filename}"

    logger.info(f"Synthesizing isolated concept portrait for {char_name} using {spec.name} ({spec.repo_id})...")

    img_bytes, successful_model = await _synthesize_manhwa_image(
        base_prompt=raw_prompt,
        model_name_or_id=image_model,
        width=768,
        height=1024
    )

    if img_bytes and len(img_bytes) > 1000:
        with open(out_file, "wb") as f:
            f.write(img_bytes)
        logger.info(f"Saved concept portrait to {out_file} ({successful_model})")
    else:
        logger.error(f"Diffusion generation failed for character '{char_name}'.")
        raise RuntimeError(f"Failed to generate character portrait for '{char_name}'. Diffusion provider returned no image.")

    return {
        "series_id": series_id,
        "character_id": char_id,
        "character_name": char_name,
        "character_image_url": relative_url,
        "model_used": spec.name,
        "architecture": spec.architecture,
        "status": "ready"
    }


async def generate_panel_artwork(
    series_id: str,
    chapter_number: int,
    panel: AISeriesPanel,
    character_map: Optional[Dict[str, CharacterDNA]] = None,
    art_style: str = "korean_webtoon_clean",
    image_model: str = "flux-anime",
) -> Dict[str, Any]:
    """
    Stage 3 API implementation: Generates a 2:3 vertical manhwa webtoon panel frame.
    Incorporate character DNA visual appearance tokens directly into the scene description.
    """
    p_num = panel.panel_number or panel.panel_index or 1
    scene = panel.scene_description or panel.prompt or "A dramatic manhwa scene."
    cam = panel.camera_angle or "medium_shot"
    speaker = panel.speaker_name
    dialogue = panel.dialogue_text or panel.speech_text

    char_tokens = ""
    if character_map and panel.character_id and panel.character_id in character_map:
        c = character_map[panel.character_id]
        app = c.visual_appearance or {}
        char_tokens = f"{c.character_name or c.name}, {app.get('hair', '')}, {app.get('eyes', '')}, {app.get('clothing', '')}, "

    spec = resolve_manhwa_model(image_model)

    raw_prompt = (
        f"korean manhwa webtoon vertical comic panel, 2:3 vertical aspect ratio, {char_tokens} {scene}, "
        f"{cam}, dramatic lighting, dynamic composition, masterpiece, high detail, {art_style}"
    )

    series_folder = _get_series_media_dir(series_id)
    filename = f"ch_{chapter_number}_p_{p_num}.png"
    out_file = series_folder / filename
    relative_url = f"/media/series_images/{series_id}/{filename}"

    logger.info(f"Diffusing panel ch.{chapter_number} p.{p_num} using {spec.name} ({spec.repo_id})...")

    img_bytes, successful_model = await _synthesize_manhwa_image(
        base_prompt=raw_prompt,
        model_name_or_id=image_model,
        width=720,
        height=1080
    )

    if img_bytes and len(img_bytes) > 1000:
        with open(out_file, "wb") as f:
            f.write(img_bytes)
        logger.info(f"Saved panel artwork to {out_file} ({successful_model})")
    else:
        logger.error(f"Diffusion generation failed for ch.{chapter_number} p.{p_num}.")
        raise RuntimeError(f"Failed to generate panel artwork for chapter {chapter_number} panel {p_num}. Diffusion provider returned no image.")

    panel.image_url = relative_url
    panel.image_model = spec.name

    return {
        "series_id": series_id,
        "chapter_number": chapter_number,
        "panel_number": p_num,
        "image_url": relative_url,
        "model_used": spec.name,
        "architecture": spec.architecture,
        "status": "ready"
    }


async def generate_chapter_panels_batch(
    series_id: str,
    chapter_number: int,
    chapter: ChapterSession,
    characters: List[CharacterDNA],
    art_style: str = "korean_webtoon_clean",
    image_model: str = "flux-anime",
) -> List[Dict[str, Any]]:
    """
    Stage 3B API implementation: Batch renders all panel visuals for an entire chapter.
    """
    char_map = {c.character_id or c.id or c.name: c for c in characters}
    results = []

    for panel in chapter.panels:
        res = await generate_panel_artwork(
            series_id=series_id,
            chapter_number=chapter_number,
            panel=panel,
            character_map=char_map,
            art_style=art_style,
            image_model=image_model,
        )
        results.append(res)

    chapter.status = "ready"
    return results


async def make_panel_image(
    prompt: str,
    series_id: str,
    chapter_id: str,
    panel_number: int,
    negative_prompt: Optional[str] = None
) -> Dict[str, Any]:
    """Backward compatibility wrapper for legacy callers."""
    series_folder = _get_series_media_dir(series_id)
    filename = f"legacy_p_{panel_number}.png"
    out_file = series_folder / filename
    img_bytes, successful_model = await _synthesize_manhwa_image(
        base_prompt=prompt,
        model_name_or_id="flux-anime",
        width=720,
        height=1080
    )
    if img_bytes and len(img_bytes) > 1000:
        with open(out_file, "wb") as f:
            f.write(img_bytes)
    else:
        raise RuntimeError(f"Diffusion generation failed for panel {panel_number}")
    return {
        "panel_number": panel_number,
        "image_path": str(out_file),
        "prompt": prompt,
        "status": "ready"
    }


__all__ = [
    "generate_character_portrait",
    "generate_panel_artwork",
    "generate_chapter_panels_batch",
    "make_panel_image",
]
