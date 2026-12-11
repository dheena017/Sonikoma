"""
server/features/text/typesetting/font_manager.py
─────────────────────────────────────────────────────────────────────────────
Layer 4 Comic Font Discovery & Auto-Downloader (OFL Google Fonts / System Fonts):
Resolves Bangers, Comic Neue, Windows Comic Sans Bold (comicbd.ttf), Impact,
and Arial Bold reliably for Pillow speech-bubble typesetting.
─────────────────────────────────────────────────────────────────────────────
"""

import logging
import os
from typing import Any, Dict, List, Optional

import httpx
from PIL import ImageFont

from features.text.utils.media_paths import get_text_subdir

logger = logging.getLogger("sonikoma.features.text.typesetting.fonts")

GOOGLE_FONT_URLS: Dict[str, str] = {
    "bangers": "https://raw.githubusercontent.com/google/fonts/main/ofl/bangers/Bangers-Regular.ttf",
    "comic_neue": "https://raw.githubusercontent.com/google/fonts/main/ofl/comicneue/ComicNeue-Bold.ttf",
}

_LOCAL_FONT_FALLBACKS: Dict[str, List[str]] = {
    "bangers": ["bangers.ttf", r"C:\Windows\Fonts\impact.ttf", r"C:\Windows\Fonts\comicbd.ttf", r"C:\Windows\Fonts\arialbd.ttf"],
    "comic_neue": ["comic_neue.ttf", r"C:\Windows\Fonts\comicbd.ttf", r"C:\Windows\Fonts\arialbd.ttf"],
    "comicbd": [r"C:\Windows\Fonts\comicbd.ttf", r"C:\Windows\Fonts\comic.ttf", r"C:\Windows\Fonts\arialbd.ttf"],
    "impact": [r"C:\Windows\Fonts\impact.ttf", r"C:\Windows\Fonts\arialbd.ttf"],
    "arialbd": [r"C:\Windows\Fonts\arialbd.ttf", r"C:\Windows\Fonts\segoeuib.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"],
}


def resolve_font_path(font_name: str = "comicbd", allow_download: bool = False) -> Optional[str]:
    key = (font_name or "comicbd").lower().strip().replace("-", "_").replace(" ", "_")
    fonts_dir = get_text_subdir("fonts")

    local_cached = os.path.join(fonts_dir, f"{key}.ttf")
    if os.path.isfile(local_cached):
        return local_cached

    if allow_download and key in GOOGLE_FONT_URLS:
        try:
            with httpx.Client(timeout=15.0, follow_redirects=True) as client:
                resp = client.get(GOOGLE_FONT_URLS[key])
                if resp.status_code == 200 and len(resp.content) > 4096:
                    with open(local_cached, "wb") as f:
                        f.write(resp.content)
                    return local_cached
        except Exception as exc:
            logger.debug(f"[FontManager] Optional Google Font download skipped ({key}): {exc}")

    candidates = _LOCAL_FONT_FALLBACKS.get(key, []) + [
        os.path.join(fonts_dir, f) for f in os.listdir(fonts_dir) if f.lower().endswith((".ttf", ".otf"))
    ] + [
        r"C:\Windows\Fonts\comicbd.ttf",
        r"C:\Windows\Fonts\arialbd.ttf",
        r"C:\Windows\Fonts\segoeui.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    ]
    for path in candidates:
        full = path if os.path.isabs(path) else os.path.join(fonts_dir, path)
        if os.path.isfile(full):
            return full
    return None


def load_comic_font(font_name: str, size_px: int) -> Any:
    path = resolve_font_path(font_name)
    if path:
        try:
            return ImageFont.truetype(path, max(8, int(size_px)))
        except Exception:
            pass
    try:
        return ImageFont.load_default(size=max(8, int(size_px)))
    except TypeError:
        return ImageFont.load_default()
