"""
backend/features/ai/series/manhwa_models.py
─────────────────────────────────────────────────────────────────────────────
Dedicated Manhwa, Webtoon & Anime Diffusion Model Registry.
Houses checkpoints, FLUX.1 LoRAs, trigger phrases, and multi-tier routing.
─────────────────────────────────────────────────────────────────────────────
"""

from typing import Dict, Any, List, Optional
from dataclasses import dataclass


@dataclass
class ManhwaModelSpec:
    id: str
    name: str
    repo_id: str
    category: str  # "sdxl_manhwa", "flux_lora", "anime_powerhouse", "fast_tier"
    architecture: str  # "SDXL 1.0 (Pony V6)", "SDXL 1.0", "FLUX.1-dev LoRA", "SDXL Anime", "Pollinations"
    trigger_words: List[str]
    description: str
    recommended_tags: List[str]
    is_default: bool = False


MANHWA_MODEL_CATALOG: Dict[str, ManhwaModelSpec] = {
    # ── Category 1: Dedicated Manhwa & Webtoon Checkpoints (SDXL) ─────────────
    "toonystark-korean-webtoon": ManhwaModelSpec(
        id="toonystark-korean-webtoon",
        name="ToonyStark Korean Webtoon XL",
        repo_id="John6666/toonystark-korean-webtoon-xl-pony10-sdxl",
        category="sdxl_manhwa",
        architecture="SDXL 1.0 (Pony V6)",
        trigger_words=["korean webtoon", "manhwa", "sharp line art", "dynamic pose"],
        description="Pony V6 fine-tune tailored for Korean webtoon aesthetics, expressive dynamic action poses, and vertical panel framing.",
        recommended_tags=["Action", "Fantasy", "Dynamic Poses", "Clean Lines"],
    ),
    "mam-max-manhwa": ManhwaModelSpec(
        id="mam-max-manhwa",
        name="MAM-MAX Manhwa V1",
        repo_id="John6666/mam-max-manhwa-v1-sdxl",
        category="sdxl_manhwa",
        architecture="SDXL 1.0",
        trigger_words=["manhwa style", "korean webtoon", "rich coloring", "crisp ink"],
        description="Specialized fine-tune capturing the distinct digital coloring and sharp line art typical of modern action, hunter, and regression manhwa.",
        recommended_tags=["Action Hunter", "Regression", "Vibrant Gradients"],
    ),
    "sdxl-webtoon": ManhwaModelSpec(
        id="sdxl-webtoon",
        name="YongjinChoi SDXL Webtoon",
        repo_id="yongjinchoi/sdxl-webtoon-model",
        category="sdxl_manhwa",
        architecture="SDXL 1.0",
        trigger_words=["webtoon", "korean manhwa", "clean aesthetic"],
        description="Dedicated SDXL checkpoint engineered for standard episodic webtoon characters, room scenery, and dialogue panel backgrounds.",
        recommended_tags=["Romance", "Otome Isekai", "Slice of Life"],
    ),

    # ── Category 2: FLUX.1 LoRAs (Next-Generation Quality) ────────────────────
    "flux-studio-manhwa": ManhwaModelSpec(
        id="flux-studio-manhwa",
        name="FLUX.1 Studio AI Manhwa LoRA",
        repo_id="adarshnagrikar/studio-ai-manhwa",
        category="flux_lora",
        architecture="FLUX.1-dev LoRA",
        trigger_words=["manhwa style", "korean comic masterwork"],
        description="Next-generation FLUX.1 LoRA delivering studio-quality manhwa rendering, photorealistic shading with 2D cel lines.",
        recommended_tags=["Top Quality", "Studio Cel Shading", "High Detail"],
    ),
    "flux-webtoon-strip": ManhwaModelSpec(
        id="flux-webtoon-strip",
        name="FLUX.1 Webtoon Strip LoRA",
        repo_id="dandaodn/webtoon",
        category="flux_lora",
        architecture="FLUX.1-dev LoRA",
        trigger_words=["webtoon", "vertical scrolling manhwa", "continuous panel"],
        description="Specialized FLUX LoRA trained specifically for vertical-scrolling comic art and atmospheric lighting.",
        recommended_tags=["Vertical Strip", "Atmospheric Lighting"],
    ),
    "flux-hf-manhwa": ManhwaModelSpec(
        id="flux-hf-manhwa",
        name="FLUX.1 Jinwook Manhwa-1",
        repo_id="jinwook28/HF-manhwa-1",
        category="flux_lora",
        architecture="FLUX.1-dev LoRA",
        trigger_words=["manhwa", "korean webtoon aesthetics"],
        description="State-of-the-art FLUX.1 LoRA fine-tuned on modern Korean manhwa covers, character designs, and cinematic action.",
        recommended_tags=["Character Design", "High Resolution"],
    ),

    # ── Category 3: General Anime/Manga Powerhouses ───────────────────────────
    "animagine-xl": ManhwaModelSpec(
        id="animagine-xl",
        name="Animagine XL 3.1",
        repo_id="cagliostrolab/animagine-xl-3.1",
        category="anime_powerhouse",
        architecture="SDXL 1.0 Anime",
        trigger_words=["manhwa", "webtoon", "korean comic", "masterpiece", "best quality"],
        description="Arguably the most capable open-source anime/manga checkpoint. Highly versatile for color webtoons and character sheets.",
        recommended_tags=["Versatile", "Anime Powerhouse", "Rich Palette"],
    ),
    "mangaka-bw": ManhwaModelSpec(
        id="mangaka-bw",
        name="Mangaka Monochrome Ink",
        repo_id="parsee-mizuhashi/mangaka",
        category="anime_powerhouse",
        architecture="SDXL 1.0 Manga",
        trigger_words=["monochrome", "screentone", "manga ink", "black and white comic panel"],
        description="Engineered specifically for generating black-and-white comic panels, screentones, and monochrome manga/manhwa pages.",
        recommended_tags=["Monochrome", "B&W Screentone", "Manga Print"],
    ),

    # ── Category 4: Fast Generative Free-Tier Default ─────────────────────────
    "flux-anime": ManhwaModelSpec(
        id="flux-anime",
        name="Flux Anime 2D Webtoon (Fast Free Tier)",
        repo_id="flux-anime",
        category="fast_tier",
        architecture="Pollinations Turbo",
        trigger_words=["korean manhwa", "webtoon style", "vibrant anime"],
        description="Zero-configuration, instant generation diffusion model with high uptime and free rate limits.",
        recommended_tags=["Default", "Instant", "Free Tier"],
        is_default=True,
    ),
}


def resolve_manhwa_model(model_name_or_id: Optional[str]) -> ManhwaModelSpec:
    """Resolves an ID, repo_id, or alias to a ManhwaModelSpec."""
    if not model_name_or_id:
        return MANHWA_MODEL_CATALOG["flux-anime"]

    query = model_name_or_id.strip().lower()

    # Direct match by catalog ID
    if query in MANHWA_MODEL_CATALOG:
        return MANHWA_MODEL_CATALOG[query]

    # Match by repo_id
    for spec in MANHWA_MODEL_CATALOG.values():
        if spec.repo_id.lower() == query or query in spec.repo_id.lower():
            return spec

    # Fuzzy matches
    if "toonystark" in query or "pony" in query:
        return MANHWA_MODEL_CATALOG["toonystark-korean-webtoon"]
    if "mam-max" in query or "mam_max" in query:
        return MANHWA_MODEL_CATALOG["mam-max-manhwa"]
    if "yongjin" in query:
        return MANHWA_MODEL_CATALOG["sdxl-webtoon"]
    if "studio-ai" in query or "studio_ai" in query or "adarsh" in query:
        return MANHWA_MODEL_CATALOG["flux-studio-manhwa"]
    if "dandaodn" in query or "webtoon" in query and "flux" in query:
        return MANHWA_MODEL_CATALOG["flux-webtoon-strip"]
    if "jinwook" in query or "hf-manhwa" in query:
        return MANHWA_MODEL_CATALOG["flux-hf-manhwa"]
    if "animagine" in query or "cagliostro" in query:
        return MANHWA_MODEL_CATALOG["animagine-xl"]
    if "mangaka" in query or "bw" in query or "monochrome" in query:
        return MANHWA_MODEL_CATALOG["mangaka-bw"]

    # Fallback to default
    return MANHWA_MODEL_CATALOG["flux-anime"]


def enrich_prompt_for_model(base_prompt: str, model_id_or_repo: Optional[str]) -> str:
    """Prepends required trigger phrases and aesthetic tokens for the specific model."""
    spec = resolve_manhwa_model(model_id_or_repo)
    triggers = ", ".join(spec.trigger_words)
    
    # Avoid duplicating trigger words
    cleaned_prompt = base_prompt.strip()
    if any(tw.lower() in cleaned_prompt.lower() for tw in spec.trigger_words):
        return cleaned_prompt

    return f"{triggers}, {cleaned_prompt}"


def get_manhwa_models_catalog_payload() -> List[Dict[str, Any]]:
    """Returns serialized catalog for the frontend model selector."""
    return [
        {
            "id": spec.id,
            "name": spec.name,
            "repo_id": spec.repo_id,
            "category": spec.category,
            "architecture": spec.architecture,
            "trigger_words": spec.trigger_words,
            "description": spec.description,
            "recommended_tags": spec.recommended_tags,
            "is_default": spec.is_default,
        }
        for spec in MANHWA_MODEL_CATALOG.values()
    ]


__all__ = [
    "ManhwaModelSpec",
    "MANHWA_MODEL_CATALOG",
    "resolve_manhwa_model",
    "enrich_prompt_for_model",
    "get_manhwa_models_catalog_payload",
]
