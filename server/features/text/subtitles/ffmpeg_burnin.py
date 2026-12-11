"""
server/features/text/subtitles/ffmpeg_burnin.py
─────────────────────────────────────────────────────────────────────────────
Layer 5 FFmpeg Hardsub Burn-In Engine:
Burns styled .ass or .srt captions into .mp4 via -vf "ass=..." / "subtitles=..."
with safe Windows path escaping for libass filtergraphs.
─────────────────────────────────────────────────────────────────────────────
"""

import asyncio
import os
import subprocess
from typing import Dict

from features.text.utils.media_paths import allocate_text_file, resolve_local_media_file


def _escape_ffmpeg_filter_path(path: str) -> str:
    norm = os.path.abspath(path).replace("\\", "/")
    norm = norm.replace(":", "\\:")
    norm = norm.replace("'", "\\'")
    return f"'{norm}'"


def _burn_sync(video_path: str, sub_path: str, out_mp4: str) -> None:
    escaped = _escape_ffmpeg_filter_path(sub_path)
    filt = f"ass={escaped}" if sub_path.lower().endswith(".ass") else f"subtitles={escaped}"
    cmd = [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-i", video_path,
        "-vf", filt,
        "-c:v", "libx264", "-preset", "fast", "-crf", "21",
        "-c:a", "copy",
        out_mp4,
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
    if proc.returncode != 0:
        raise RuntimeError(f"FFmpeg caption burn-in failed: {proc.stderr.strip()}")


async def burn_captions_into_video(video_url: str, subtitle_url: str) -> Dict[str, object]:
    video_path = await resolve_local_media_file(video_url, download_subdir="video_subbed")
    sub_path = await resolve_local_media_file(subtitle_url, download_subdir="captions")
    out_path, out_url = allocate_text_file("video_subbed", prefix="subbed", ext="mp4")

    await asyncio.to_thread(_burn_sync, video_path, sub_path, out_path)
    return {
        "success": True,
        "video_url": out_url,
        "url": out_url,
        "file_path": out_path,
        "subtitle_format": "ass" if sub_path.lower().endswith(".ass") else "srt",
    }
