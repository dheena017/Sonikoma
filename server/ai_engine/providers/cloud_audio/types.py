"""
server/ai_engine/providers/cloud_audio/types.py
─────────────────────────────────────────────────────────────────────────────
Registry of configurable Cloud GPU audio adapters for Layers 2, 4, and 5.
─────────────────────────────────────────────────────────────────────────────
"""

from typing import Dict, Any

CLOUD_AUDIO_ENDPOINTS: Dict[str, Dict[str, Any]] = {
    "step-audio-editx": {
        "env_var": "STEP_AUDIO_EDITX_URL",
        "layer": "acting",
        "label": "Step-Audio-EditX",
        "license": "Open-Weight (Check Model Terms)",
        "commercial_safe": True,
        "supports_wav_edit": True,
        "description": "Re-act existing WAV speech clips with emotions (angry, fearful, sad, whisper) and breaths/sighs.",
    },
    "qwen3-tts": {
        "env_var": "QWEN3_TTS_URL",
        "layer": "acting",
        "label": "Qwen3-TTS",
        "license": "Apache-2.0",
        "commercial_safe": True,
        "supports_wav_edit": False,
        "description": "High-expressiveness multilingual acting & emotion TTS via Cloud GPU.",
    },
    "fish-audio-drama-3": {
        "env_var": "FISH_AUDIO_DRAMA3_URL",
        "layer": "acting",
        "label": "Fish Audio Drama 3",
        "license": "Fish Audio Community License (Verify commercial terms)",
        "commercial_safe": False,
        "supports_wav_edit": False,
        "description": "Up to 16 speakers in one script with inline [sighs] and [laughs] cues.",
    },
    "audiocraft": {
        "env_var": "AUDIOCRAFT_URL",
        "layer": "sfx",
        "label": "Meta AudioCraft",
        "license": "MIT / Non-Commercial Weights Vary",
        "commercial_safe": False,
        "supports_wav_edit": False,
        "description": "Text-to-SFX AI generation running on remote GPU inference server.",
    },
    "ace-step-1.5": {
        "env_var": "ACESTEP_URL",
        "layer": "bgm",
        "label": "ACE-Step 1.5",
        "license": "MIT",
        "commercial_safe": True,
        "supports_wav_edit": False,
        "description": "MIT-licensed open-source commercial instrumental & song generation.",
    },
    "diffrhythm-2": {
        "env_var": "DIFFRHYTHM2_URL",
        "layer": "bgm",
        "label": "DiffRhythm 2",
        "license": "Apache-2.0",
        "commercial_safe": True,
        "supports_wav_edit": False,
        "description": "Apache 2.0 full-length background score and instrumental generator.",
    },
}
