"""
server/features/audio/sfx/sfx_catalog_service.py
─────────────────────────────────────────────────────────────────────────────
Layer 4 Sound Effects & Foley Service:
- Official Freesound API v2 search (CC0 zero-attribution filter + license metadata)
- Pixabay browser search URL helper + local SFX import (converted to 48kHz WAV)
- Procedural offline CPU SFX generator (impact, whoosh, riser, rain, sword_clash)
─────────────────────────────────────────────────────────────────────────────
"""

import asyncio
import json
import os
import subprocess
import uuid
from typing import Any, Dict, List, Optional
from urllib.parse import quote_plus

import httpx
import numpy as np
import soundfile as sf

from features.audio.utils.media_paths import (
    allocate_audio_file,
    ensure_pcm_wav,
    get_audio_subdir,
    resolve_audio_path,
)
from features.audio.utils.waveform import probe_audio_info

FREESOUND_SEARCH_URL = "https://freesound.org/apiv2/search/text/"


def _index_path() -> str:
    return os.path.join(get_audio_subdir("sfx"), "index.json")


def _load_index() -> List[Dict[str, Any]]:
    path = _index_path()
    if not os.path.isfile(path):
        return []
    try:
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)
            return data if isinstance(data, list) else []
    except Exception:
        return []


def _save_index(items: List[Dict[str, Any]]) -> None:
    path = _index_path()
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(items, f, indent=2)


def list_sfx_library() -> List[Dict[str, Any]]:
    items = _load_index()
    # Filter to existing files cleanly
    return [i for i in items if i.get("file_path") and os.path.isfile(i["file_path"])]


async def register_sfx_file(
    source_path: str,
    name: str,
    source: str = "custom",
    license_name: str = "CC0 / Royalty-Free",
    author: Optional[str] = None,
    tags: Optional[List[str]] = None,
) -> Dict[str, Any]:
    """Convert uploaded or downloaded SFX into 48 kHz WAV and index metadata."""
    wav_path, wav_url = allocate_audio_file("sfx", prefix="sfx", ext="wav")
    await ensure_pcm_wav(source_path, subdir="sfx", sample_rate=48000, channels=2, output_path=wav_path)
    info = await probe_audio_info(wav_path)

    entry = {
        "id": f"sfx_{uuid.uuid4().hex[:10]}",
        "name": name.strip() or os.path.basename(wav_path),
        "source": source,
        "license": license_name,
        "author": author or "",
        "requires_attribution": "cc-by" in license_name.lower() or "attribution" in license_name.lower() and "no attribution" not in license_name.lower(),
        "tags": tags or [],
        "audio_url": wav_url,
        "file_path": wav_path,
        "duration": info["duration"],
        "sample_rate": info["sample_rate"],
    }
    items = _load_index()
    items.insert(0, entry)
    _save_index(items)
    return entry


async def search_sfx_sources(
    query: str,
    cc0_only: bool = True,
    page_size: int = 12,
) -> Dict[str, Any]:
    """Search Freesound API v2 when FREESOUND_API_KEY is set, plus external Pixabay search URL."""
    q = query.strip()
    pixabay_search_url = f"https://pixabay.com/sound-effects/search/{quote_plus(q)}/"
    audo_ai_url = "https://audo.ai/"
    api_key = (os.getenv("FREESOUND_API_KEY") or "").strip()

    freesound_results: List[Dict[str, Any]] = []
    freesound_status = "ready" if api_key else "missing_api_key"

    if api_key:
        params: Dict[str, Any] = {
            "query": q,
            "fields": "id,name,tags,license,duration,username,previews,url",
            "page_size": page_size,
            "token": api_key,
        }
        if cc0_only:
            params["filter"] = 'license:"Creative Commons 0"'
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(FREESOUND_SEARCH_URL, params=params)
            if resp.status_code == 200:
                payload = resp.json()
                for row in payload.get("results", []):
                    previews = row.get("previews") or {}
                    prev_url = previews.get("preview-hq-mp3") or previews.get("preview-lq-mp3")
                    if prev_url:
                        prev_url = f"{prev_url}?token={api_key}" if "?" not in prev_url else f"{prev_url}&token={api_key}"
                    lic = str(row.get("license") or "Creative Commons")
                    is_cc0 = "zero" in lic.lower() or "cc0" in lic.lower()
                    freesound_results.append({
                        "id": f"fs_{row.get('id')}",
                        "name": row.get("name"),
                        "source": "freesound",
                        "license": "CC0 (No Attribution)" if is_cc0 else lic,
                        "requires_attribution": not is_cc0,
                        "author": row.get("username"),
                        "duration": round(float(row.get("duration") or 0.0), 2),
                        "preview_url": prev_url,
                        "page_url": row.get("url"),
                        "tags": (row.get("tags") or [])[:6],
                    })
            else:
                freesound_status = f"http_{resp.status_code}"

    local_matches = [
        item for item in list_sfx_library()
        if q.lower() in item.get("name", "").lower()
        or any(q.lower() in t.lower() for t in item.get("tags", []))
    ]

    return {
        "success": True,
        "query": q,
        "freesound_status": freesound_status,
        "results": freesound_results,
        "local_matches": local_matches,
        "external_links": {
            "pixabay_sfx_url": pixabay_search_url,
            "pixabay_note": "Pixabay provides no public SFX REST API; open this URL to download no-attribution MP3/WAV and upload directly below.",
            "audo_ai_url": audo_ai_url,
        },
    }


async def import_sfx_from_url(
    name: str,
    url: str,
    source: str = "freesound",
    license_name: str = "CC0",
    author: Optional[str] = None,
    tags: Optional[List[str]] = None,
) -> Dict[str, Any]:
    local_raw = await resolve_audio_path(url, download_subdir="previews")
    try:
        return await register_sfx_file(local_raw, name=name, source=source, license_name=license_name, author=author, tags=tags)
    finally:
        if os.path.exists(local_raw):
            try:
                os.remove(local_raw)
            except OSError:
                pass


def _infer_sfx_preset(prompt: str, preset: Optional[str]) -> str:
    if preset:
        return preset
    p = prompt.lower()
    if any(k in p for k in ("sword", "slash", "blade", "metal", "clang")):
        return "sword_clash"
    if any(k in p for k in ("whoosh", "swipe", "dash", "wind", "page")):
        return "whoosh"
    if any(k in p for k in ("riser", "tension", "build", "swell")):
        return "riser"
    if any(k in p for k in ("rain", "ambience", "storm", "static")):
        return "rain"
    return "impact"


def _synth_procedural_sfx_sync(preset: str, duration_sec: float, out_wav: str) -> str:
    sr = 48000
    dur = max(0.3, min(15.0, duration_sec))
    t = np.linspace(0.0, dur, int(sr * dur), endpoint=False, dtype=np.float32)
    rng = np.random.default_rng(seed=42)

    if preset == "impact":
        # Sub-bass punch dropping 140Hz -> 36Hz + short burst noise
        freq = 36.0 + 110.0 * np.exp(-t * 14.0)
        phase = 2.0 * np.pi * np.cumsum(freq) / sr
        sub = np.sin(phase) * np.exp(-t * 4.5)
        transient = rng.normal(0.0, 0.35, len(t)).astype(np.float32) * np.exp(-t * 18.0)
        sig = 0.75 * sub + transient
    elif preset == "whoosh":
        noise = rng.normal(0.0, 0.5, len(t)).astype(np.float32)
        env = np.sin(np.pi * (t / dur)) ** 2
        tone = np.sin(2.0 * np.pi * (220.0 + 600.0 * (t / dur)) * t) * 0.15
        sig = (noise * env * 0.7) + (tone * env)
    elif preset == "riser":
        env = (t / dur) ** 2.2
        f = 80.0 * (2.0 ** (4.0 * (t / dur)))
        sig = np.sin(2.0 * np.pi * np.cumsum(f) / sr) * env * 0.65
    elif preset == "sword_clash":
        freqs = (1180.0, 1745.0, 2610.0, 3920.0)
        ring = sum(np.sin(2.0 * np.pi * f * t) for f in freqs) * 0.18 * np.exp(-t * 3.8)
        hit = rng.normal(0.0, 0.5, len(t)).astype(np.float32) * np.exp(-t * 28.0)
        sig = ring + hit
    else:
        # rain ambience
        sig = rng.normal(0.0, 0.18, len(t)).astype(np.float32)

    peak = float(np.max(np.abs(sig))) if len(sig) else 1.0
    if peak > 0:
        sig = (sig / max(peak, 1e-4)) * 0.85
    stereo = np.stack([sig, sig], axis=1)
    sf.write(out_wav, stereo, sr, format="WAV", subtype="PCM_16")
    return out_wav


async def generate_procedural_sfx(
    prompt: str,
    preset: Optional[str] = None,
    duration_sec: float = 2.0,
) -> Dict[str, Any]:
    kind = _infer_sfx_preset(prompt, preset)
    raw_wav, _ = allocate_audio_file("sfx", prefix=f"proc_{kind}", ext="wav")
    await asyncio.to_thread(_synth_procedural_sfx_sync, kind, duration_sec, raw_wav)
    try:
        return await register_sfx_file(
            raw_wav,
            name=f"{prompt[:40]} ({kind})",
            source="local_procedural",
            license_name="CC0 (Procedural CPU)",
            tags=[kind, "sfx", "local"],
        )
    finally:
        if os.path.exists(raw_wav):
            try:
                os.remove(raw_wav)
            except OSError:
                pass
