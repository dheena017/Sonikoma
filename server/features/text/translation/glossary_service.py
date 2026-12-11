"""
server/features/text/translation/glossary_service.py
─────────────────────────────────────────────────────────────────────────────
Layer 2 Persistent Series Glossary Manager:
Saves per-series JSON files (character_names, locations, power_ranks, pronouns,
custom_terms) under DATA_DIR/glossaries/ and syncs flat pairs with SQLite so
names & martial-arts/system terms never drift mid-chapter.
─────────────────────────────────────────────────────────────────────────────
"""

import json
import os
import re
from typing import Dict, List

from features.ai.translation.names_dictionary import get_names, save_names
from features.text.utils.media_paths import GLOSSARIES_DIR, ensure_text_dirs

_EMPTY_GLOSSARY = {
    "character_names": {},
    "locations": {},
    "power_ranks": {},
    "pronouns": {},
    "custom_terms": {},
}


def _safe_series_key(series_id: str) -> str:
    clean = re.sub(r"[^a-zA-Z0-9_-]+", "_", (series_id or "default").strip()).strip("_")
    return clean or "default"


def _glossary_path(series_id: str) -> str:
    ensure_text_dirs()
    return os.path.join(GLOSSARIES_DIR, f"{_safe_series_key(series_id)}.json")


def _clean_map(d: Dict[str, str] | None) -> Dict[str, str]:
    out: Dict[str, str] = {}
    for k, v in (d or {}).items():
        ks, vs = str(k or "").strip(), str(v or "").strip()
        if ks and vs:
            out[ks] = vs
    return out


def load_glossary(series_id: str) -> Dict[str, object]:
    path = _glossary_path(series_id)
    data = {k: dict(v) for k, v in _EMPTY_GLOSSARY.items()}
    if os.path.isfile(path):
        try:
            with open(path, "r", encoding="utf-8") as f:
                raw = json.load(f)
                if isinstance(raw, dict):
                    for key in _EMPTY_GLOSSARY:
                        if isinstance(raw.get(key), dict):
                            data[key] = _clean_map(raw[key])
        except Exception:
            pass
    return {"series_id": series_id, "file_path": path, **data}


def save_glossary(
    series_id: str,
    character_names: Dict[str, str] | None = None,
    locations: Dict[str, str] | None = None,
    power_ranks: Dict[str, str] | None = None,
    pronouns: Dict[str, str] | None = None,
    custom_terms: Dict[str, str] | None = None,
    target_lang: str = "english",
) -> Dict[str, object]:
    path = _glossary_path(series_id)
    payload = {
        "series_id": series_id,
        "character_names": _clean_map(character_names),
        "locations": _clean_map(locations),
        "power_ranks": _clean_map(power_ranks),
        "pronouns": _clean_map(pronouns),
        "custom_terms": _clean_map(custom_terms),
    }
    with open(path, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2, ensure_ascii=False)

    merged_flat: Dict[str, str] = {}
    for key in _EMPTY_GLOSSARY:
        merged_flat.update(payload[key])
    if merged_flat:
        try:
            save_names(series_id, target_lang, merged_flat)
        except Exception:
            pass

    return {**payload, "file_path": path}


def list_glossaries() -> List[Dict[str, object]]:
    ensure_text_dirs()
    out: List[Dict[str, object]] = []
    if not os.path.isdir(GLOSSARIES_DIR):
        return out
    for fname in sorted(os.listdir(GLOSSARIES_DIR)):
        if fname.endswith(".json"):
            sid = fname[:-5]
            g = load_glossary(sid)
            total_terms = sum(len(g[k]) for k in _EMPTY_GLOSSARY if isinstance(g.get(k), dict))
            out.append({"series_id": sid, "term_count": total_terms, **g})
    return out


def build_glossary_prompt_block(series_id: str | None, target_lang: str = "english") -> str:
    if not series_id:
        return ""
    g = load_glossary(series_id)
    lines: List[str] = []
    for section, label in (
        ("character_names", "Character Names"),
        ("locations", "Locations & Guilds"),
        ("power_ranks", "Power Ranks & Skills"),
        ("pronouns", "Pronouns & Honorifics"),
        ("custom_terms", "Custom Series Terms"),
    ):
        section_map = g.get(section) or {}
        if isinstance(section_map, dict) and section_map:
            pairs = ", ".join(f'"{k}" -> "{v}"' for k, v in section_map.items())
            lines.append(f"- {label}: {pairs}")

    # Include any SQLite-only entries
    try:
        sqlite_map = get_names(series_id, target_lang) or {}
        existing_keys = set()
        for section in _EMPTY_GLOSSARY:
            existing_keys.update((g.get(section) or {}).keys())
        extra = {k: v for k, v in sqlite_map.items() if k not in existing_keys}
        if extra:
            lines.append("- Dictionary Terms: " + ", ".join(f'"{k}" -> "{v}"' for k, v in extra.items()))
    except Exception:
        pass

    if not lines:
        return ""
    return (
        "STRICT SERIES GLOSSARY (NEVER deviate from these exact names, ranks, or pronouns):\n"
        + "\n".join(lines)
        + "\n"
    )
