"""
server/features/text/schemas.py
─────────────────────────────────────────────────────────────────────────────
Pydantic v2 contracts for Sonikoma's 6-Layer Low-RAM Text Processing Studio.
─────────────────────────────────────────────────────────────────────────────
"""

from enum import Enum
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class OcrEngineChoice(str, Enum):
    AUTO = "auto"
    RAPIDOCR = "rapidocr-onnxruntime"
    GEMINI_VISION = "gemini-vision"
    ZAI_VISION = "glm-4.6v-flash"
    TESSERACT = "tesseract-ocr"


class SubtitleSyncEngine(str, Enum):
    ZERO_RAM_BEAT = "zero-ram-beat-sync"
    GROQ_WHISPER = "groq-whisper-large-v3"
    FASTER_WHISPER = "faster-whisper-tiny-int8"


# ── Layer 1: OCR Extraction ───────────────────────────────────────────────────

class OcrExtractRequest(BaseModel):
    image_url: Optional[str] = Field(None, description="Panel image URL, /media/ path, cached ID, or file path.")
    image_base64: Optional[str] = Field(None, description="Optional base64 or data URI image.")
    engine: OcrEngineChoice = OcrEngineChoice.RAPIDOCR
    model: Optional[str] = Field(None, description="Optional override model ID (e.g. gemini-2.5-flash, glm-4.6v-flash).")
    min_confidence: float = Field(0.35, ge=0.0, le=1.0)
    filter_sfx: bool = Field(True, description="Filter tiny noisy artifacts outside bubble blocks.")
    reading_direction: Literal["vertical_webtoon", "manga_rtl", "comic_ltr"] = "vertical_webtoon"


# ── Layer 2: Translation & Persistent Glossary ────────────────────────────────

class GlossaryPayload(BaseModel):
    series_id: str = Field(..., min_length=1)
    character_names: Dict[str, str] = Field(default_factory=dict)
    locations: Dict[str, str] = Field(default_factory=dict)
    power_ranks: Dict[str, str] = Field(default_factory=dict)
    pronouns: Dict[str, str] = Field(default_factory=dict)
    custom_terms: Dict[str, str] = Field(default_factory=dict)


class GlossaryTranslateRequest(BaseModel):
    text: Optional[str] = Field(None, description="Single line or dialogue block.")
    lines: List[Dict[str, Any]] = Field(default_factory=list, description="Batch dialogue lines.")
    target_lang: str = Field("English", description="Target language e.g. English, Tamil, Spanish.")
    source_lang: str = Field("auto", description="Source language e.g. Korean, Japanese, auto.")
    tone: str = Field("natural", description="natural | shonen | sakuga | slang")
    series_id: Optional[str] = Field(None, description="Loads persistent glossary JSON for locking names/ranks.")
    story_context: Optional[str] = None
    model: Optional[str] = Field(None, description="Optional model override (Gemini Flash, Groq Llama 3.3, Mistral, OpenRouter :free).")


# ── Layer 3: Scriptwriting, Scene Tags & Punctuation Shaping ──────────────────

class ScriptPanelInput(BaseModel):
    id: Optional[int | str] = None
    speech_text: Optional[str] = ""
    visual_description: Optional[str] = ""
    narrative: Optional[str] = ""
    emotion: Optional[str] = "normal"
    duration_sec: Optional[float] = None


class ScriptGenerateRequest(BaseModel):
    title: str = "Untitled Chapter"
    genre: str = "Action Fantasy"
    series_id: Optional[str] = None
    panels: List[ScriptPanelInput] = Field(..., min_length=1)
    style: Literal["hook_recap", "dramatic", "concise"] = "hook_recap"
    target_words_per_beat: int = Field(16, ge=8, le=30)
    include_director_tags: bool = True
    shape_for_tts: bool = True
    use_ai: bool = True
    model: Optional[str] = None


class ScriptShapeRequest(BaseModel):
    script: str = Field(..., min_length=1)
    max_words_per_beat: int = Field(22, ge=8, le=35)
    words_per_second: float = Field(2.6, ge=1.2, le=4.5)


# ── Layer 4: Speech-Bubble Cleaning & Comic Typesetting ───────────────────────

class TypesetBoxInput(BaseModel):
    x: int
    y: int
    width: int
    height: int
    translated_text: str = ""
    fill_mode: Literal["auto", "solid_fill", "inpaint"] = "auto"


class BubbleTypesetRequest(BaseModel):
    image_url: Optional[str] = None
    image_base64: Optional[str] = None
    boxes: List[TypesetBoxInput] = Field(default_factory=list, description="Explicit boxes; auto-detects via RapidOCR/OpenCV when omitted.")
    translated_lines: List[str] = Field(default_factory=list, description="Ordered translations matching auto-detected bubbles if boxes omitted.")
    font_name: str = Field("comicbd", description="bangers | comic_neue | comicbd | arialbd | impact")
    max_font_size: int = Field(34, ge=12, le=96)
    min_font_size: int = Field(11, ge=8, le=36)
    padding_px: int = Field(10, ge=2, le=40)
    dilation_px: int = Field(4, ge=1, le=16)
    inpaint_radius: int = Field(5, ge=1, le=15)
    clean_only: bool = Field(False, description="Skip drawing text if you only want bubbles erased.")


# ── Layer 5: Subtitles (.srt / .ass Karaoke) & FFmpeg Burn-In ─────────────────

class BeatTimingInput(BaseModel):
    text: str
    duration_sec: Optional[float] = None
    audio_url: Optional[str] = None
    scene_tag: Optional[str] = "narrator"


class SubtitleGenerateRequest(BaseModel):
    sync_mode: SubtitleSyncEngine = SubtitleSyncEngine.ZERO_RAM_BEAT
    audio_url: Optional[str] = Field(None, description="Lead narration WAV for Groq whisper-large-v3 / faster-whisper.")
    beats: List[BeatTimingInput] = Field(default_factory=list)
    script_text: Optional[str] = None
    format: Literal["ass", "srt", "both"] = "both"
    language: Optional[str] = None
    font_name: str = "Arial"
    font_size: int = Field(54, ge=18, le=120)
    primary_color: str = "#FFFFFF"
    highlight_color: str = "#FFD400"
    outline_color: str = "#000000"
    box_background: bool = False
    karaoke_highlight: bool = True
    aspect_ratio: Literal["16:9", "9:16", "1:1"] = "16:9"


class SubtitleBurnRequest(BaseModel):
    video_url: str = Field(..., min_length=1)
    subtitle_url: str = Field(..., min_length=1)


# ── Layer 6: Metadata Packaging ───────────────────────────────────────────────

class MetadataPackageRequest(BaseModel):
    title: str = Field(..., min_length=1)
    genre: str = "Action Fantasy"
    script_text: str = Field("", description="Locked narration script with optional [scene:*] and [pause:*] tags.")
    beat_cursors: List[Dict[str, Any]] = Field(default_factory=list)
    credits: List[str] = Field(default_factory=list, description="e.g. Music: Made with ElevenMusic")
    is_short: bool = False
    use_ai: bool = True
    model: Optional[str] = None
