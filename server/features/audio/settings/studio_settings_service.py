"""
server/features/audio/settings/studio_settings_service.py
─────────────────────────────────────────────────────────────────────────────
6-Layer Audio Studio Settings persistence & attribution summary helpers.
─────────────────────────────────────────────────────────────────────────────
"""

import json
import os
from typing import Any, Dict, List

from database.config import DATA_DIR
from features.audio.bgm.bgm_library_service import list_bgm_library
from features.audio.schemas import StudioSettingsModel
from features.audio.sfx.sfx_catalog_service import list_sfx_library

_SETTINGS_FILE = os.path.join(DATA_DIR, "audio_studio_settings.json")


def get_studio_settings() -> StudioSettingsModel:
    if os.path.isfile(_SETTINGS_FILE):
        try:
            with open(_SETTINGS_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                return StudioSettingsModel(**data)
        except Exception:
            pass
    return StudioSettingsModel()


def update_studio_settings(payload: StudioSettingsModel) -> StudioSettingsModel:
    os.makedirs(os.path.dirname(_SETTINGS_FILE), exist_ok=True)
    with open(_SETTINGS_FILE, "w", encoding="utf-8") as f:
        f.write(payload.model_dump_json(indent=2))
    return payload


def collect_attribution_summary() -> Dict[str, Any]:
    credits: List[str] = []
    for bgm in list_bgm_library():
        c = (bgm.get("credit_text") or "").strip()
        if c:
            credits.append(c)
    for sfx in list_sfx_library():
        if sfx.get("requires_attribution"):
            author = sfx.get("author") or "Freesound Creator"
            lic = sfx.get("license") or "CC-BY"
            credits.append(f"SFX: '{sfx.get('name')}' by {author} ({lic})")

    dedup = list(dict.fromkeys(credits))
    return {
        "success": True,
        "credits": dedup,
        "description_block": "\n".join(dedup),
    }
