"""
server/ai_engine/skills/schemas/youtube.py
─────────────────────────────────────────────────────────────────────────────
Pydantic schemas for YouTube thumbnails, SEO, Shorts, hooks, and monetization.
─────────────────────────────────────────────────────────────────────────────
"""

from typing import List, Optional
from pydantic import BaseModel, Field


class ThumbnailConceptModel(BaseModel):
    image_generation_prompt: str = Field(description="Visual prompt for image generators")
    overlay_text: str = Field(description="Bold clickbait text overlay")
    ctr_explanation: str = Field(description="CTR justification")


class VideoSEOMetadataModel(BaseModel):
    youtube_title: str = Field(description="SEO-optimized title")
    youtube_description: str = Field(description="SEO-optimized description")
    tags: List[str] = Field(description="Optimized search tags")
    timestamps: List[str] = Field(description="List of timeline chapters e.g. 00:00 - Intro")


class ThumbnailLayoutModel(BaseModel):
    background_style: str = Field(description="Canvas background elements")
    subject_placement: str = Field(description="Subject alignment: left, center, right")
    glowing_elements: List[str] = Field(description="Glowing highlight overlays")
    face_expression: str = Field(description="Main character facial expression")


class SeriesIntroHookModel(BaseModel):
    hook_speech: str = Field(description="High-retention intro hook narration line")
    visual_background_prompt: str = Field(description="Visual description for intro backdrop")


class CommentReplyModel(BaseModel):
    reply_text: str = Field(description="Engaging community reply text")
    engagement_tactic: str = Field(description="Tactic reasoning")


class ShortsScriptModel(BaseModel):
    voiceover_script: str = Field(description="Ultra-fast Shorts voiceover transcript")
    visual_milestones: List[str] = Field(description="List of timeline visuals")


class CliffhangerModel(BaseModel):
    ending_narration: str = Field(description="Suspenseful recap concluding line")
    suspense_question: str = Field(description="Engagement question text")


class TitleABModel(BaseModel):
    title_a: str = Field(description="Curiosity gap title")
    title_b: str = Field(description="Overpowered protagonist title")
    title_c: str = Field(description="Extreme contrast title")


class CopyrightScrubModel(BaseModel):
    contains_violation: bool = Field(description="True if the script contains policy violations like extreme violence, hate speech, or sexual themes")
    violation_type: str = Field(description="Type of violation detected (e.g. violence, hate_speech, sexual, none)")
    sanitized_text: str = Field(description="Sanitized replacement text. If clean, returns original text.")
    explanation: str = Field(description="Explanation of what was flagged or why it is clean")


class AdPlacement(BaseModel):
    timestamp: str = Field(description="Timestamp formatting MM:SS indicating ad insertion point")
    tension_reason: str = Field(description="Justification of why this point represents a high-tension cliffhanger")


class MidrollPlacementModel(BaseModel):
    placements: List[AdPlacement] = Field(description="List of suggested midroll ad placement timestamps")


class OutroCTAModel(BaseModel):
    outro_script: str = Field(description="Recap channel subscription speech script (strictly max 15 words)")
    cta_focus: str = Field(description="Target call to action focus, e.g., subscribe, comment, next_video")


class ShortsHookModel(BaseModel):
    hook_sentence: str = Field(description="Scroll-stopping TikTok/Shorts vertical hook sentence (max 2 seconds)")
    psychological_trigger: str = Field(description="Psychological trigger used (e.g. curiosity, shock, FOMO)")


class ThumbnailVisualModel(BaseModel):
    background_style: str = Field(description="Canvas background elements and colors description")
    split_screen_ratio: str = Field(description="Layout partition/split-screen ratio (e.g. 50/50, left-heavy)")
    highlight_borders: List[str] = Field(description="Highlights (e.g. red outlines, yellow glow, warning arrows)")
    layout_margins: str = Field(description="Margins to avoid YouTube timestamp overlays")


class ThumbnailFocalAsset(BaseModel):
    panel_index: int = Field(description="Index of the storyboard panel to extract from")
    crop_reason: str = Field(description="Why this panel was chosen (e.g. high emotion, main character face)")
    style_effect: str = Field(description="Visual effect to apply (e.g. glow, shadow, outline)")


class ThumbnailCompositionRecipeModel(BaseModel):
    focal_assets: List[ThumbnailFocalAsset] = Field(description="List of assets to extract from panels")
    background_type: str = Field(description="Type of background (e.g. blurred_panel, color_gradient, speed_lines)")
    background_panel_index: Optional[int] = Field(description="Index of panel to use for background if applicable")
    overlay_text: str = Field(description="Bold clickbait text")
    text_color: str = Field(description="Hex color for text")
    layout_archetype: str = Field(description="Layout style (e.g. split_screen, centered_hero, rule_of_thirds)")


class YouTubeChapterItem(BaseModel):
    timestamp: str = Field(description="Chapter timestamp formatted as MM:SS")
    title: str = Field(description="Engaging title for this video chapter")


class YouTubeChapterModel(BaseModel):
    chapters: List[YouTubeChapterItem] = Field(description="List of chronological video chapters")
