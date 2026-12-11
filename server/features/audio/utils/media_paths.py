"""
server/features/audio/utils/media_paths.py
─────────────────────────────────────────────────────────────────────────────
Path resolution, URL construction, and WAV PCM normalization helpers under
MEDIA_AUDIO_DIR/{voice,mastered,sfx,bgm,mixes,previews}.
─────────────────────────────────────────────────────────────────────────────
"""

import asyncio
import base64
import os
import subprocess
import uuid
from typing import Optional
from urllib.parse import unquote, urlparse

import httpx

from database.config import DATA_DIR, MEDIA_AUDIO_DIR, MEDIA_DIR

AUDIO_SUBDIRS = ("voice", "mastered", "sfx", "bgm", "mixes", "previews")


def ensure_audio_dirs() -> None:
    os.makedirs(MEDIA_AUDIO_DIR, exist_ok=True)
    for sub in AUDIO_SUBDIRS:
        os.makedirs(os.path.join(MEDIA_AUDIO_DIR, sub), exist_ok=True)


def get_audio_subdir(kind: str) -> str:
    clean = kind if kind in AUDIO_SUBDIRS else "voice"
    path = os.path.join(MEDIA_AUDIO_DIR, clean)
    os.makedirs(path, exist_ok=True)
    return path


def allocate_audio_file(kind: str, prefix: str = "audio", ext: str = "wav") -> tuple[str, str]:
    """Allocate a unique filename on disk and its canonical public /media/audio URL."""
    clean_ext = ext.lstrip(".") or "wav"
    filename = f"{prefix}_{uuid.uuid4().hex[:12]}.{clean_ext}"
    folder = get_audio_subdir(kind)
    return os.path.join(folder, filename), f"/media/audio/{kind}/{filename}"


def path_to_media_url(file_path: str) -> str:
    """Map any file path under DATA_DIR/media to its /media/... public URL."""
    abs_target = os.path.abspath(file_path)
    abs_media = os.path.abspath(MEDIA_DIR)
    if abs_target.startswith(abs_media):
        rel = os.path.relpath(abs_target, abs_media).replace("\\", "/")
        return f"/media/{rel}"
    return f"/media/audio/{os.path.basename(file_path)}"


async def resolve_audio_path(source: str, download_subdir: str = "voice") -> str:
    """Resolve a /media/ URL, filesystem path, data URI, or HTTP URL to a local file."""
    if not source or not source.strip():
        raise ValueError("Audio source URL/path cannot be empty.")

    raw = source.strip()

    if raw.startswith("data:audio"):
        header, _, payload = raw.partition(",")
        ext = "wav" if "wav" in header else "mp3"
        dest, _ = allocate_audio_file(download_subdir, prefix="decoded", ext=ext)
        with open(dest, "wb") as f:
            f.write(base64.b64decode(payload))
        return dest

    parsed = urlparse(raw)
    url_path = unquote(parsed.path) if parsed.scheme in ("http", "https") else unquote(raw)

    if url_path.startswith("/media/"):
        rel = url_path[len("/media/"):].lstrip("/")
        candidate = os.path.abspath(os.path.join(MEDIA_DIR, rel))
        if not candidate.startswith(os.path.abspath(MEDIA_DIR)):
            raise ValueError("Unsafe path traversal outside MEDIA_DIR.")
        if os.path.isfile(candidate):
            return candidate

    if os.path.isfile(raw):
        return os.path.abspath(raw)

    if raw.startswith(("http://", "https://")):
        ext = os.path.splitext(parsed.path)[1].lstrip(".") or "wav"
        dest, _ = allocate_audio_file(download_subdir, prefix="remote", ext=ext)
        async with httpx.AsyncClient(timeout=60.0, follow_redirects=True) as client:
            resp = await client.get(raw)
            resp.raise_for_status()
            with open(dest, "wb") as f:
                f.write(resp.content)
        return dest

    data_candidate = os.path.abspath(os.path.join(DATA_DIR, raw.lstrip("/")))
    if os.path.isfile(data_candidate):
        return data_candidate

    raise FileNotFoundError(f"Could not locate audio file for source '{source}'.")


def _convert_sync(
    input_path: str,
    output_path: str,
    sample_rate: int = 48000,
    channels: int = 1,
) -> str:
    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    cmd = [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-i", input_path,
        "-acodec", "pcm_s16le",
        "-ar", str(sample_rate),
        "-ac", str(channels),
        output_path,
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
    if proc.returncode != 0:
        raise RuntimeError(f"FFmpeg WAV conversion failed: {proc.stderr.strip()}")
    return output_path


async def ensure_pcm_wav(
    input_path: str,
    subdir: str = "voice",
    sample_rate: int = 48000,
    channels: int = 1,
    output_path: Optional[str] = None,
) -> str:
    """Convert any audio container into standardized uncompressed PCM WAV."""
    dest = output_path or allocate_audio_file(subdir, prefix="pcm", ext="wav")[0]
    return await asyncio.to_thread(_convert_sync, input_path, dest, sample_rate, channels)
