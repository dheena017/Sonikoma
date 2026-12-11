"""
server/features/audio/schemas.py
─────────────────────────────────────────────────────────────────────────────
Pydantic v2 contracts for Sonikoma's 6-Layer Commercial-Safe Audio Studio.
─────────────────────────────────────────────────────────────────────────────
"""

from enum import Enum
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class MasteringPresetId(str, Enum):
    STUDIO_HOST = "studio_host"
    FLASHBACK = "flashback"
    INNER_MONOLOGUE = "inner_monologue"
    PHONE_CALL = "phone_call"
    RAW_FLAT = "raw_flat"


class MixExportFormat(str, Enum):
    WAV = "wav"
    AAC = "aac"
    MP3 = "mp3"
    OPUS = "opus"


# ── Layer 1: Voiceover (TTS) ──────────────────────────────────────────────────

class VoiceSynthesizeRequest(BaseModel):
    text: str = Field(..., min_length=1, description="Dialogue or narration script.")
    voice: Optional[str] = Field(None, description="Kokoro-82M or Edge-TTS voice ID.")
    engine: Optional[Literal["auto", "kokoro", "edge_tts"]] = Field(
        "auto",
        description="auto routes English/supported to Kokoro-82M int8 and Tamil/others to Edge-TTS.",
    )
    language: Optional[str] = Field(None, description="BCP-47 or short code, e.g. 'en-us', 'ta-IN'.")
    speed: float = Field(1.0, ge=0.5, le=2.0)
    emotion: Optional[str] = Field("normal", description="normal | tension | fight | whisper | reveal")
    pacing_mode: Literal["none", "auto"] = Field(
        "auto",
        description="Apply Layer 2 programmatic beat splitting & pre-reveal pauses.",
    )
    reveal_pause_sec: float = Field(0.6, ge=0.0, le=1.5)
    auto_master: bool = Field(
        False,
        description="Run Layer 3 Pedalboard + -14 LUFS mastering automatically.",
    )
    mastering_preset: MasteringPresetId = Field(MasteringPresetId.STUDIO_HOST)
    denoise: bool = Field(False, description="Apply Layer 3 DeepFilterNet3 / FFmpeg denoising.")
    project_id: Optional[str] = None
    panel_id: Optional[int | str] = None
    track_role: Literal["dialogue", "narrative"] = "dialogue"


class BatchPanelInput(BaseModel):
    id: int | str
    speech_text: Optional[str] = ""
    dialogue: Optional[str] = ""
    narrative: Optional[str] = ""
    emotion: Optional[str] = "normal"
    voice: Optional[str] = None
    speed: Optional[float] = 1.0


class BatchPanelVoiceRequest(BaseModel):
    project_id: Optional[str] = None
    panels: List[BatchPanelInput] = Field(..., min_length=1)
    voice: Optional[str] = None
    engine: Optional[Literal["auto", "kokoro", "edge_tts"]] = "auto"
    speed: float = Field(1.0, ge=0.5, le=2.0)
    pacing_mode: Literal["none", "auto"] = "auto"
    auto_master: bool = True
    mastering_preset: MasteringPresetId = MasteringPresetId.STUDIO_HOST
    generate_dialogue: bool = True
    generate_narrative: bool = True


class VoicePreviewRequest(BaseModel):
    voice: str = "af_heart"
    engine: Optional[Literal["auto", "kokoro", "edge_tts"]] = "auto"
    text: Optional[str] = "This is a commercial-safe Kokoro studio audition."


# ── Layer 2: Acting, Emotion & Pacing ─────────────────────────────────────────

class PacingScriptRequest(BaseModel):
    text: str = Field(..., min_length=1)
    voice: Optional[str] = None
    engine: Optional[Literal["auto", "kokoro", "edge_tts"]] = "auto"
    default_emotion: str = Field("normal", description="normal | tension | fight | whisper | reveal")
    reveal_pause_sec: float = Field(0.65, ge=0.0, le=1.5)
    tension_speed: float = Field(0.88, ge=0.75, le=1.0)
    fight_speed: float = Field(1.08, ge=1.0, le=1.25)


class ActingEditRequest(BaseModel):
    adapter: Literal["step-audio-editx", "qwen3-tts", "fish-audio-drama-3"] = "step-audio-editx"
    source_audio_url: Optional[str] = Field(None, description="Existing WAV path/URL for Step-Audio-EditX.")
    text: Optional[str] = Field(None, description="Script with inline cues like [sighs] or speakers.")
    emotion: str = Field("serious", description="angry | fearful | sad | whisper | serious")
    speakers: Optional[List[Dict[str, str]]] = None


# ── Layer 3: Cleanup & Studio Mastering ───────────────────────────────────────

class MasterAudioRequest(BaseModel):
    audio_url: str = Field(..., description="Local /media/audio/... URL or file path.")
    preset: MasteringPresetId = MasteringPresetId.STUDIO_HOST
    denoise: bool = Field(True, description="Run DeepFilterNet3 (with FFmpeg afftdn fallback).")
    highpass_hz: float = Field(90.0, ge=40.0, le=300.0)
    low_shelf_db: float = Field(2.5, ge=-6.0, le=8.0)
    presence_db: float = Field(3.0, ge=-6.0, le=8.0)
    limiter_ceiling_db: float = Field(-1.5, ge=-6.0, le=-0.3)
    target_lufs: float = Field(-14.0, ge=-24.0, le=-8.0)
    normalize_loudness: bool = Field(True, description="Normalize integrated loudness via FFmpeg loudnorm.")


# ── Layer 4: Sound Effects (SFX) ──────────────────────────────────────────────

class SfxSearchRequest(BaseModel):
    query: str = Field(..., min_length=1)
    cc0_only: bool = Field(True, description="Prefer CC0 zero-attribution Freesound results.")
    page_size: int = Field(12, ge=1, le=30)


class SfxImportUrlRequest(BaseModel):
    name: str = Field(..., min_length=1)
    url: str = Field(..., min_length=1)
    source: Literal["freesound", "pixabay", "audo_ai", "audiocraft", "custom"] = "freesound"
    license: str = Field("CC0", description="License string for attribution tracking.")
    author: Optional[str] = None
    tags: List[str] = Field(default_factory=list)


class SfxGenerateRequest(BaseModel):
    prompt: str = Field(..., min_length=1)
    preset: Optional[Literal["impact", "whoosh", "riser", "rain", "sword_clash"]] = None
    duration_sec: float = Field(2.0, ge=0.3, le=15.0)
    engine: Literal["local_procedural", "audiocraft"] = "local_procedural"


# ── Layer 5: Background Music (BGM) ───────────────────────────────────────────

class BgmGenerateRequest(BaseModel):
    prompt: str = Field(..., min_length=1)
    duration_sec: float = Field(30.0, ge=5.0, le=180.0)
    engine: Literal["ace-step-1.5", "diffrhythm-2"] = "ace-step-1.5"
    lyrics: Optional[str] = None


# ── Layer 6: Multi-Track Mixing, Ducking & Export ─────────────────────────────

class SfxTrackCue(BaseModel):
    audio_url: str = Field(..., description="Local /media/audio/... path or URL to SFX WAV.")
    offset_ms: int = Field(0, ge=0, description="Timeline insertion offset in milliseconds.")
    gain_db: float = Field(-9.0, ge=-18.0, le=0.0, description="Recommended -6 dB to -12 dB below voice.")
    name: Optional[str] = None
    license: Optional[str] = None
    author: Optional[str] = None
    source: Optional[str] = None


class MultiTrackMixRequest(BaseModel):
    voice_url: str = Field(..., description="Mastered or raw Voiceover WAV URL/path.")
    sfx_cues: List[SfxTrackCue] = Field(default_factory=list)
    bgm_url: Optional[str] = Field(None, description="Optional BGM track URL/path.")
    bgm_level_db: float = Field(-20.0, ge=-30.0, le=-10.0, description="Recommended -18 to -24 dB below voice.")
    ducking_enabled: bool = Field(True, description="Enable FFmpeg sidechaincompress auto-ducking.")
    ducking_db: float = Field(8.0, ge=4.0, le=14.0, description="BGM dip under speech (6-10 dB recommended).")
    normalize_lufs: bool = Field(True)
    target_lufs: float = Field(-14.0, ge=-20.0, le=-9.0)
    export_format: MixExportFormat = MixExportFormat.AAC
    project_id: Optional[str] = None
    bgm_source: Optional[str] = None
    bgm_title: Optional[str] = None


class TimingAlignRequest(BaseModel):
    panel_id: Optional[int | str] = None
    audio_url: str
    dialogue_lines: List[str] = Field(default_factory=list)


class StudioSettingsModel(BaseModel):
    voice_engine: Literal["auto", "kokoro", "edge_tts"] = "auto"
    default_voice_en: str = "af_heart"
    default_voice_tamil: str = "ta-IN-PallaviNeural"
    default_speed: float = Field(1.0, ge=0.5, le=2.0)
    pacing_mode: Literal["none", "auto"] = "auto"
    reveal_pause_sec: float = Field(0.65, ge=0.0, le=1.5)
    denoise_enabled: bool = True
    mastering_preset: MasteringPresetId = MasteringPresetId.STUDIO_HOST
    target_lufs: float = Field(-14.0, ge=-20.0, le=-9.0)
    limiter_ceiling_db: float = Field(-1.5, ge=-6.0, le=-0.3)
    sfx_default_gain_db: float = Field(-9.0, ge=-18.0, le=0.0)
    bgm_default_level_db: float = Field(-20.0, ge=-30.0, le=-12.0)
    ducking_enabled: bool = True
    ducking_db: float = Field(8.0, ge=4.0, le=14.0)
    default_export_format: MixExportFormat = MixExportFormat.AAC
