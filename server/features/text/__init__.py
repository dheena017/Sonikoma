"""Sonikoma 6-Layer Low-RAM Text Processing Domain."""

from features.text.metadata import generate_packaging_metadata
from features.text.ocr import extract_panel_text_local, extract_panel_text_vision
from features.text.router import text_router
from features.text.scriptwriting import (
    generate_recap_script,
    int_to_words,
    parse_script_timeline,
    shape_tts_text,
)
from features.text.subtitles import (
    build_subtitle_files,
    build_zero_ram_segments,
    burn_captions_into_video,
    extract_word_timestamps,
)
from features.text.translation import (
    build_glossary_prompt_block,
    list_glossaries,
    load_glossary,
    save_glossary,
    translate_with_glossary,
)
from features.text.typesetting import clean_and_typeset_panel

__all__ = [
    "text_router",
    "extract_panel_text_local",
    "extract_panel_text_vision",
    "build_glossary_prompt_block",
    "list_glossaries",
    "load_glossary",
    "save_glossary",
    "translate_with_glossary",
    "generate_recap_script",
    "int_to_words",
    "parse_script_timeline",
    "shape_tts_text",
    "clean_and_typeset_panel",
    "build_subtitle_files",
    "build_zero_ram_segments",
    "burn_captions_into_video",
    "extract_word_timestamps",
    "generate_packaging_metadata",
]
