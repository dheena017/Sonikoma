"""
server/ai_engine/skills/schemas/panel.py
─────────────────────────────────────────────────────────────────────────────
Pydantic schemas for panel vision analysis, cropping, and storyboarding.
─────────────────────────────────────────────────────────────────────────────
"""

from typing import List, Optional
from pydantic import BaseModel, Field


class DialogueTurnItem(BaseModel):
    speaker_name: str = Field(default="", description="Name of speaker for this bubble")
    speaker_gender: str = Field(default="neutral", description="'male', 'female', 'child', or 'neutral'")
    text: str = Field(default="", description="Spoken dialogue text")
    emotion: str = Field(default="neutral", description="'neutral', 'tender', 'whisper', 'shouting', 'panicked'")


class GeminiAnalysisModel(BaseModel):
    speech_text: str = Field(default="", description="Spoken character dialogue strictly from speech bubbles or character lettering. Empty string if silent or no speech bubbles. NEVER recap or narrator exposition.")
    dialogue_turns: List[DialogueTurnItem] = Field(default=[], description="Chronological dialogue turns if multiple speech bubbles exist in the panel")
    narrative: str = Field(default="", description="Third-person YouTube comic/manhwa recap voiceover narrative (85-150 words). Dramatically recounts the scene, atmosphere, character emotions, and story stakes. CRITICAL: NEVER copy, quote, or duplicate speech_text.")
    speaker_name: str = Field(default="", description="Primary speaking character name, title, or role (e.g., 'Arthur', 'Jinwoo', 'Gojo', 'Emperor', 'Commander', 'Doctor', 'Villain', 'Father', or empty if silent)")
    speaker_gender: str = Field(default="neutral", description="Gender of primary speaker: 'male', 'female', 'child', or 'neutral'")
    emotion: str = Field(default="neutral", description="Emotional vocal delivery: 'neutral', 'tender', 'whisper', 'shouting', 'panicked'")
    scene_context: str = Field(default="", description="Concise 1-sentence summary of ongoing scene location, mood, and character activity")
    is_scene_transition: bool = Field(default=False, description="True if this panel begins a new location or time-jump scene")
    is_internal_thought: bool = Field(default=False, description="True if the text bubble is an internal thought cloud")
    sfx: str = Field(default="[Atmosphere]", description="Bracketed sound effect text")
    duration: Optional[float] = Field(default=None, description="Suggested scene duration in seconds")
    motion_type: Optional[str] = Field(default=None, description="Camera movement motion tag")
    visual_description: str = Field(default="", description="Visual description of the scene composition for camera animation (not for voiceover audio)")


class StoryboardPanelModel(BaseModel):
    speech_text: str = Field(description="Narration or panel speech line")
    sfx: str = Field(description="Sound effect in brackets")
    motion_type: str = Field(description="Camera motion direction tag")
    visual_description: str = Field(description="Vivid description of the visual scene action and layout (10-25 words)")
    duration: float = Field(description="Suggested panel duration in seconds (typically between 3.0 and 7.0)")


class StoryboardModel(BaseModel):
    panels: List[StoryboardPanelModel] = Field(description="List of chronological panels")


class CropBox(BaseModel):
    cropTop: float = Field(description="Top coordinate (0 to 100 percentage)")
    cropBottom: float = Field(description="Bottom coordinate (0 to 100 percentage)")
    cropLeft: float = Field(description="Left coordinate (0 to 100 percentage)")
    cropRight: float = Field(description="Right coordinate (0 to 100 percentage)")


class CropList(BaseModel):
    panels: List[CropBox] = Field(description="List of panel bounding boxes detected")


class SceneCompositionModel(BaseModel):
    visual_prompt: str = Field(description="Detailed image prompt for image generation AI (Stable Diffusion/SDXL)")
    camera_angle: str = Field(description="Suggested shot type and angle (e.g., extreme close-up, low-angle)")
    lighting: str = Field(description="Lighting style description (e.g., dramatic backlighting, neon highlights)")
    style_description: str = Field(description="Drawing or rendering style description (e.g., detailed manhwa, watercolor)")


class CameraShakeModel(BaseModel):
    shake_amplitude: float = Field(description="Camera offset amplitude")
    shake_frequency: float = Field(description="Camera shake speed frequency")
    ffmpeg_offset_formula: str = Field(description="FFmpeg offset filter string expression")


class TransitionSpeedModel(BaseModel):
    transition_style: str = Field(description="Transition type (e.g. crossfade, cut, flash, zoom)")
    duration_frames: int = Field(description="Exact transition duration in frames at 30fps")
    pacing_rationale: str = Field(description="Pacing rationale matching dialogue/actions")


class PanelNarrativeModel(BaseModel):
    id: int = Field(description="The matching panel ID")
    narrative: str = Field(description="The storytelling narrative text for this panel (strictly 25-50 words, motion comic style)")


class BatchPanelItemAnalysisModel(BaseModel):
    panel_index: int = Field(default=1, description="1-based index corresponding to PANEL IMAGE 1, 2, 3...")
    speech_text: str = Field(default="", description="Spoken character dialogue strictly from speech bubbles or character lettering in this panel. Empty string if silent or no speech bubbles. NEVER recap or narrator exposition.")
    dialogue_turns: List[DialogueTurnItem] = Field(default=[], description="Chronological dialogue turns if multiple speech bubbles exist in the panel")
    narrative: str = Field(default="", description="Third-person YouTube comic/manhwa recap voiceover narrative (40-80 words). Dramatically recounts the scene, atmosphere, character emotions, and story stakes. CRITICAL: NEVER copy, quote, or duplicate speech_text.")
    speaker_name: str = Field(default="", description="Primary speaking character name, title, or role (e.g., 'Arthur', 'Jinwoo', 'Gojo', 'Emperor', 'Commander', 'Doctor', 'Villain', 'Father', or empty if silent)")
    speaker_gender: str = Field(default="neutral", description="Gender of primary speaker: 'male', 'female', 'child', or 'neutral'")
    emotion: str = Field(default="neutral", description="Emotional vocal delivery: 'neutral', 'tender', 'whisper', 'shouting', 'panicked'")
    scene_context: str = Field(default="", description="Concise 1-sentence summary of ongoing scene location, mood, and character activity")
    is_scene_transition: bool = Field(default=False, description="True if this panel begins a new location or time-jump scene")
    is_internal_thought: bool = Field(default=False, description="True if the text bubble is an internal thought cloud")
    sfx: str = Field(default="[Atmosphere]", description="Bracketed sound effect text")
    duration: float = Field(default=4.0, description="Suggested scene duration in seconds")
    motion_type: Optional[str] = Field(default=None, description="Camera movement motion tag: 'pan_left', 'pan_right', 'pan_up', 'pan_down', 'zoom_in', 'zoom_out', 'static'")
    visual_description: str = Field(default="", description="Visual description of the scene composition for camera animation")


class BatchPanelAnalysisModel(BaseModel):
    panels: List[BatchPanelItemAnalysisModel] = Field(default=[], description="Ordered list of analyses for each panel image in the batch")
    overall_scene_summary: str = Field(default="", description="Brief narrative summary of this entire sequence of panels")


class SequenceNarrativeModel(BaseModel):
    panels: List[PanelNarrativeModel] = Field(description="Chronological narrative texts matching each panel")
