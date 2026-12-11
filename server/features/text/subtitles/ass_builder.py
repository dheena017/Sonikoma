"""
server/features/text/subtitles/ass_builder.py
─────────────────────────────────────────────────────────────────────────────
Layer 5 Styled Caption Builder powered by pysubs2:
- Builds both clean .srt files and animated .ass (Advanced SubStation Alpha) files
- Supports custom fonts, bold outlines, drop shadows, box backgrounds, 16:9 / 9:16
  resolution scaling, and active-word karaoke highlighting (\\kf tags)
─────────────────────────────────────────────────────────────────────────────
"""

from typing import Any, Dict, List

import pysubs2

from features.text.utils.media_paths import allocate_text_file


def _hex_to_pysubs2_color(hex_str: str, alpha: int = 0) -> pysubs2.Color:
    clean = (hex_str or "#FFFFFF").strip().lstrip("#")
    if len(clean) != 6:
        return pysubs2.Color(255, 255, 255, alpha)
    r = int(clean[0:2], 16)
    g = int(clean[2:4], 16)
    b = int(clean[4:6], 16)
    return pysubs2.Color(r, g, b, alpha)


def _format_karaoke_text(seg: Dict[str, Any], karaoke_highlight: bool) -> str:
    words = seg.get("words") or []
    if not karaoke_highlight or not words:
        return str(seg.get("text") or "").strip()

    parts: List[str] = []
    for w in words:
        word_txt = str(w.get("word") or "").strip()
        if not word_txt:
            continue
        start_s = float(w.get("start") or 0.0)
        end_s = float(w.get("end") or start_s + 0.15)
        cs = max(8, int(round((end_s - start_s) * 100.0)))
        parts.append(f"{{\\kf{cs}}}{word_txt}")
    return " ".join(parts) if parts else str(seg.get("text") or "").strip()


def build_subtitle_files(
    segments: List[Dict[str, Any]],
    fmt: str = "both",
    font_name: str = "Arial",
    font_size: int = 54,
    primary_color: str = "#FFFFFF",
    highlight_color: str = "#FFD400",
    outline_color: str = "#000000",
    box_background: bool = False,
    karaoke_highlight: bool = True,
    aspect_ratio: str = "16:9",
) -> Dict[str, Any]:
    """Generate .srt and/or animated .ass caption files with pysubs2."""
    if not segments:
        raise ValueError("Cannot build subtitles from an empty segment list.")

    if aspect_ratio == "9:16":
        res_x, res_y, margin_v = 1080, 1920, 220
    elif aspect_ratio == "1:1":
        res_x, res_y, margin_v = 1080, 1080, 90
    else:
        res_x, res_y, margin_v = 1920, 1080, 72

    subs = pysubs2.SSAFile()
    subs.info["PlayResX"] = str(res_x)
    subs.info["PlayResY"] = str(res_y)
    subs.info["ScaledBorderAndShadow"] = "yes"

    # In ASS karaoke: PrimaryColour = highlighted/swept color during \kf,
    # SecondaryColour = pre-spoken color waiting to highlight!
    style = pysubs2.SSAStyle(
        fontname=font_name or "Arial",
        fontsize=float(font_size),
        bold=True,
        primarycolor=_hex_to_pysubs2_color(highlight_color if karaoke_highlight else primary_color, 0),
        secondarycolor=_hex_to_pysubs2_color(primary_color, 0),
        outlinecolor=_hex_to_pysubs2_color(outline_color, 0),
        backcolor=pysubs2.Color(12, 12, 16, 90 if box_background else 160),
        borderstyle=3 if box_background else 1,
        outline=3.5,
        shadow=2.0,
        alignment=pysubs2.Alignment.BOTTOM_CENTER,
        marginl=48,
        marginr=48,
        marginv=margin_v,
    )
    subs.styles["SonikomaCaption"] = style

    # Build plain SRT version alongside animated ASS karaoke
    srt_subs = pysubs2.SSAFile()

    for seg in segments:
        start_ms = max(0, int(round(float(seg.get("start") or 0.0) * 1000)))
        end_ms = max(start_ms + 150, int(round(float(seg.get("end") or 0.5) * 1000)))
        plain_txt = str(seg.get("text") or "").strip()
        if not plain_txt:
            continue

        ass_txt = _format_karaoke_text(seg, karaoke_highlight=karaoke_highlight)
        subs.events.append(
            pysubs2.SSAEvent(start=start_ms, end=end_ms, text=ass_txt, style="SonikomaCaption")
        )
        srt_subs.events.append(
            pysubs2.SSAEvent(start=start_ms, end=end_ms, text=plain_txt)
        )

    out: Dict[str, Any] = {
        "success": True,
        "segment_count": len(srt_subs.events),
        "karaoke_enabled": bool(karaoke_highlight),
        "ass_url": None,
        "ass_path": None,
        "srt_url": None,
        "srt_path": None,
        "ass_preview": subs.to_string("ass"),
        "srt_preview": srt_subs.to_string("srt"),
    }

    req_fmt = (fmt or "both").lower().strip()
    if req_fmt in ("ass", "both"):
        ass_path, ass_url = allocate_text_file("captions", prefix="captions", ext="ass")
        subs.save(ass_path, format_="ass", encoding="utf-8")
        out["ass_path"] = ass_path
        out["ass_url"] = ass_url

    if req_fmt in ("srt", "both"):
        srt_path, srt_url = allocate_text_file("captions", prefix="captions", ext="srt")
        srt_subs.save(srt_path, format_="srt", encoding="utf-8")
        out["srt_path"] = srt_path
        out["srt_url"] = srt_url

    return out
