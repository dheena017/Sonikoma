"""
server/ai_engine/skills/schemas/audio.py
─────────────────────────────────────────────────────────────────────────────
Pydantic schemas for voice casting, dramatization, translation, SFX, and BGM.
─────────────────────────────────────────────────────────────────────────────
"""

from typing import List
from pydantic import BaseModel, Field


class DramatizedScriptModel(BaseModel):
    narrator_line: str = Field(description="Enhanced cinematic narrator script line")
    voice_tone: str = Field(description="Target narrative voice over tone")


class SFXAudioPromptModel(BaseModel):
    audio_prompt: str = Field(description="Descriptive prompt for sound effect synthesis")
    suggested_volume: float = Field(description="Volume level from 0.0 to 1.0")


class TranslationModel(BaseModel):
    translated_text: str = Field(description="Translated text content")
    accuracy_rating: float = Field(description="Confidence rating from 0.0 to 1.0")


class VoiceCastingModel(BaseModel):
    gender: str = Field(description="Suggested voice gender")
    suggested_age: str = Field(description="Suggested age profile")
    voice_tone: str = Field(description="Suggested speech tone qualities")
    speech_tempo: float = Field(description="Tempo speed multiplier")
    accent: str = Field(description="Voice accent tag")


class NarrativePacingModel(BaseModel):
    duration_multiplier: float = Field(description="Duration adjustment multiplier")
    transition_speed_sec: float = Field(description="Transition speed in seconds")
    bgm_volume_dampen: float = Field(description="BGM volume reduction ratio")


class BGMVibeModel(BaseModel):
    music_vibe_tags: List[str] = Field(description="Ambiance vibe keyword tags")
    target_bpm: int = Field(description="Target track tempo BPM")


class SFXOverlayModel(BaseModel):
    ambient_track_type: str = Field(description="Ambient environmental sound style")
    ambient_volume_ratio: float = Field(description="Relative ambient volume")
    sfx_delay_ms: int = Field(description="Delay offset timing in milliseconds")


class CharacterEmotionModel(BaseModel):
    emotional_state: str = Field(description="Categorized emotional state, e.g. terrified, smug, enraged, affectionate, analytical")
    voice_stability: float = Field(description="Target voice stability score from 0.0 to 1.0 (lower means trembling, higher means stable)")
    expression_reasoning: str = Field(description="Brief description of visual cues justifying this emotional state")


class SubtitleStylerModel(BaseModel):
    font_name: str = Field(description="Recommended subtitle font (e.g. Impact, Montserrat, Arial, BadaBoom)")
    scale_size: float = Field(description="Font scale size multiplier (e.g., 1.0 to 2.5)")
    primary_fill_color: str = Field(description="Primary fill color hex code (e.g. #FFFFFF, #FFCC00)")
    outline_stroke_thickness: float = Field(description="Outline border thickness in pixels")
    bounce_animation_style: str = Field(description="Animation style tag (e.g., pop, shake, static, drift)")
