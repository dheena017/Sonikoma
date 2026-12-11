"""
server/features/audio/__init__.py
─────────────────────────────────────────────────────────────────────────────
Public interface for Sonikoma's 6-Layer Commercial-Safe Audio Production Studio.
─────────────────────────────────────────────────────────────────────────────
"""

from features.audio.router import audio_router, router
from features.audio import schemas
from features.audio.voiceover import (
    get_unified_voices,
    preview_studio_voice,
    resolve_voice_and_engine,
    synthesize_batch_panels,
    synthesize_speech_track,
)
from features.audio.acting import (
    apply_programmatic_pacing,
    edit_cloud_acting,
)
from features.audio.mastering import (
    DEEPFILTER_AVAILABLE,
    MASTERING_PRESETS,
    PEDALBOARD_AVAILABLE,
    list_mastering_presets,
    master_audio_track,
)
from features.audio.sfx import (
    generate_cloud_sfx,
    generate_procedural_sfx,
    import_sfx_from_url,
    list_sfx_library,
    register_sfx_file,
    search_sfx_sources,
)
from features.audio.bgm import (
    build_bgm_credit,
    generate_cloud_bgm,
    list_bgm_library,
    register_bgm_file,
)
from features.audio.mixing import (
    align_dialogue_waveform_timing,
    mix_multitrack_studio,
)
from features.audio.settings import (
    collect_attribution_summary,
    get_studio_settings,
    update_studio_settings,
)

__all__ = [
    "audio_router",
    "router",
    "schemas",
    "get_unified_voices",
    "resolve_voice_and_engine",
    "synthesize_speech_track",
    "synthesize_batch_panels",
    "preview_studio_voice",
    "apply_programmatic_pacing",
    "edit_cloud_acting",
    "DEEPFILTER_AVAILABLE",
    "PEDALBOARD_AVAILABLE",
    "MASTERING_PRESETS",
    "master_audio_track",
    "list_mastering_presets",
    "list_sfx_library",
    "register_sfx_file",
    "search_sfx_sources",
    "import_sfx_from_url",
    "generate_procedural_sfx",
    "generate_cloud_sfx",
    "list_bgm_library",
    "register_bgm_file",
    "build_bgm_credit",
    "generate_cloud_bgm",
    "mix_multitrack_studio",
    "align_dialogue_waveform_timing",
    "get_studio_settings",
    "update_studio_settings",
    "collect_attribution_summary",
]
