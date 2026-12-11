"""
server/features/text/utils/media_paths.py
─────────────────────────────────────────────────────────────────────────────
Storage path helpers for the 6-Layer Text Processing Domain under
DATA_DIR/media/text/{ocr,typeset,captions,fonts} and DATA_DIR/glossaries/.
─────────────────────────────────────────────────────────────────────────────
"""

import base64
import os
import re
import uuid
from typing import Optional
from urllib.parse import unquote, urlparse

import httpx

from database.config import DATA_DIR, MEDIA_DIR

MEDIA_TEXT_DIR = os.path.join(MEDIA_DIR, "text")
GLOSSARIES_DIR = os.path.join(DATA_DIR, "glossaries")
TEXT_SUBDIRS = ("ocr", "typeset", "captions", "fonts", "video_subbed")


def ensure_text_dirs() -> None:
    os.makedirs(MEDIA_TEXT_DIR, exist_ok=True)
    os.makedirs(GLOSSARIES_DIR, exist_ok=True)
    for sub in TEXT_SUBDIRS:
        os.makedirs(os.path.join(MEDIA_TEXT_DIR, sub), exist_ok=True)


def get_text_subdir(kind: str) -> str:
    ensure_text_dirs()
    clean = kind if kind in TEXT_SUBDIRS else "captions"
    path = os.path.join(MEDIA_TEXT_DIR, clean)
    os.makedirs(path, exist_ok=True)
    return path


def allocate_text_file(kind: str, prefix: str = "text", ext: str = "txt") -> tuple[str, str]:
    clean_ext = ext.lstrip(".") or "txt"
    filename = f"{prefix}_{uuid.uuid4().hex[:12]}.{clean_ext}"
    folder = get_text_subdir(kind)
    return os.path.join(folder, filename), f"/media/text/{kind}/{filename}"


def text_path_to_media_url(file_path: str) -> str:
    abs_target = os.path.abspath(file_path)
    abs_media = os.path.abspath(MEDIA_DIR)
    if abs_target.startswith(abs_media):
        rel = os.path.relpath(abs_target, abs_media).replace("\\", "/")
        return f"/media/{rel}"
    return f"/media/text/{os.path.basename(file_path)}"


async def load_image_bytes(
    image_url: Optional[str] = None,
    image_base64: Optional[str] = None,
) -> bytes:
    """Resolve panel image from base64, /api/v1/images/cached/*, /media/*, disk path, or HTTP URL."""
    if image_base64 and image_base64.strip():
        raw = image_base64.strip()
        if raw.startswith("data:") and "," in raw:
            raw = raw.split(",", 1)[1]
        return base64.b64decode(raw)

    if not image_url or not image_url.strip():
        raise ValueError("Either image_url or image_base64 is required.")

    src = image_url.strip()
    if src.startswith("data:") and "," in src:
        return base64.b64decode(src.split(",", 1)[1])

    # Cached image route (/api/v1/images/cached/<id>)
    if "/images/cached/" in src:
        try:
            from features.workspace.services.image_ops_service import get_cached_asset
            cid = src.split("/images/cached/", 1)[1].split("?")[0]
            entry = get_cached_asset(cid)
            if entry and entry.get("data"):
                return entry["data"]
        except Exception:
            pass

    parsed = urlparse(src)
    url_path = unquote(parsed.path) if parsed.scheme in ("http", "https") else unquote(src)

    if url_path.startswith("/media/"):
        rel = url_path[len("/media/"):].lstrip("/")
        cand = os.path.abspath(os.path.join(MEDIA_DIR, rel))
        if cand.startswith(os.path.abspath(MEDIA_DIR)) and os.path.isfile(cand):
            with open(cand, "rb") as f:
                return f.read()

    if os.path.isfile(src):
        with open(src, "rb") as f:
            return f.read()

    if src.startswith(("http://", "https://")):
        async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
            resp = await client.get(src)
            resp.raise_for_status()
            return resp.content

    raise FileNotFoundError(f"Could not resolve image source '{src}'.")


async def resolve_local_media_file(source: str, download_subdir: str = "captions") -> str:
    """Resolve a /media/ URL, /videos/ URL, disk path, or HTTP URL to a local filesystem path."""
    if not source or not source.strip():
        raise ValueError("Media source URL or path cannot be empty.")

    raw = source.strip()
    parsed = urlparse(raw)
    url_path = unquote(parsed.path) if parsed.scheme in ("http", "https") else unquote(raw)

    if url_path.startswith("/media/"):
        rel = url_path[len("/media/"):].lstrip("/")
        cand = os.path.abspath(os.path.join(MEDIA_DIR, rel))
        if cand.startswith(os.path.abspath(MEDIA_DIR)) and os.path.isfile(cand):
            return cand

    if url_path.startswith("/videos/"):
        rel = url_path[len("/videos/"):].lstrip("/")
        cand = os.path.abspath(os.path.join(MEDIA_DIR, "videos", rel))
        if cand.startswith(os.path.abspath(MEDIA_DIR)) and os.path.isfile(cand):
            return cand

    if os.path.isfile(raw):
        return os.path.abspath(raw)

    data_cand = os.path.abspath(os.path.join(DATA_DIR, raw.lstrip("/")))
    if os.path.isfile(data_cand):
        return data_cand

    if raw.startswith(("http://", "https://")):
        ext = os.path.splitext(parsed.path)[1].lstrip(".") or "bin"
        dest, _ = allocate_text_file(download_subdir, prefix="remote", ext=ext)
        async with httpx.AsyncClient(timeout=60.0, follow_redirects=True) as client:
            resp = await client.get(raw)
            resp.raise_for_status()
            with open(dest, "wb") as f:
                f.write(resp.content)
        return dest

    raise FileNotFoundError(f"Could not locate media file for '{source}'.")
