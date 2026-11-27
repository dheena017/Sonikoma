"""
AI Series Studio Domain Module.
"""

from .story_planner import generate_series, plan_story_arc
from .chapter_writer import write_chapter, write_chapter_panels
from .panel_prompts import make_panel_prompts
from .image_generator import (
    generate_character_portrait,
    generate_panel_artwork,
    generate_chapter_panels_batch,
    make_panel_image,
)
from .voice_dubber import dub_chapter_voices
from .series_memory import save_series_memory
from .chapter_builder import build_full_chapter
from .repositories import AISeriesRepository

from .router import router as ai_series_master_router

__all__ = [
    "generate_series",
    "plan_story_arc",
    "write_chapter",
    "write_chapter_panels",
    "make_panel_prompts",
    "generate_character_portrait",
    "generate_panel_artwork",
    "generate_chapter_panels_batch",
    "make_panel_image",
    "dub_chapter_voices",
    "save_series_memory",
    "build_full_chapter",
    "AISeriesRepository",
    "ai_series_master_router",
]
