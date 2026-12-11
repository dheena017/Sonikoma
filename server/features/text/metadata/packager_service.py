"""
server/features/text/metadata/packager_service.py
─────────────────────────────────────────────────────────────────────────────
Layer 6 Metadata & YouTube Packaging Generator:
Produces:
- 3-5 Clickable Titles (strictly <= 60 characters for mobile display)
- Complementary 2-4 Word Thumbnail Text (no repetition of title)
- Accurate MM:SS YouTube Chapter Timestamps from script beat cursors
- Description (with music/SFX credits appended) + Tags
─────────────────────────────────────────────────────────────────────────────
"""

from typing import Any, Dict, List, Optional

from features.text.scriptwriting.script_shaper import parse_script_timeline
from features.text.utils.llm_helper import run_text_llm


def _format_mmss(sec: float) -> str:
    total = max(0, int(round(sec)))
    mins, secs = divmod(total, 60)
    hrs, mins = divmod(mins, 60)
    if hrs > 0:
        return f"{hrs:02d}:{mins:02d}:{secs:02d}"
    return f"{mins:02d}:{secs:02d}"


def _clamp_title(text: str, max_len: int = 60) -> str:
    clean = " ".join((text or "").split()).strip()
    if len(clean) <= max_len:
        return clean
    cut = clean[: max_len - 1].rsplit(" ", 1)[0].strip()
    return cut if cut else clean[:max_len].strip()


def _clamp_thumbnail_text(text: str) -> str:
    words = [w for w in (text or "").replace("\n", " ").split() if w]
    if len(words) < 2:
        return "NO MERCY"
    return " ".join(words[:4]).upper()


def _build_chapters_from_cursors(
    title: str,
    beat_cursors: List[Dict[str, Any]],
    script_text: str,
) -> List[Dict[str, str]]:
    cursors = list(beat_cursors) if beat_cursors else []
    if not cursors and script_text.strip():
        cursors = parse_script_timeline(script_text).get("beats", [])

    if not cursors:
        return [
            {"timestamp": "00:00", "label": f"{title[:28]} — Opening Hook"},
            {"timestamp": "00:25", "label": "Rising Confrontation"},
            {"timestamp": "01:05", "label": "Climax & Reveal"},
        ]

    scene_names = {
        "suspense": "The Hidden Threat",
        "narrator": "Story Opening Hook",
        "action": "All-Out Clash",
        "flashback": "Forgotten Past",
        "whisper": "Quiet Revelation",
    }

    chapters: List[Dict[str, str]] = []
    last_scene = None
    last_time = -999.0
    for idx, b in enumerate(cursors):
        scene = str(b.get("scene_tag") or "narrator").lower()
        t_sec = float(b.get("start_sec") or 0.0)
        if idx == 0 or (scene != last_scene and (t_sec - last_time) >= 6.0):
            label = "Opening Hook" if idx == 0 else scene_names.get(scene, scene.title())
            chapters.append({
                "timestamp": _format_mmss(t_sec),
                "label": label,
            })
            last_scene = scene
            last_time = t_sec
        if len(chapters) >= 8:
            break
    return chapters


async def generate_packaging_metadata(
    title: str,
    genre: str = "Action Fantasy",
    script_text: str = "",
    beat_cursors: Optional[List[Dict[str, Any]]] = None,
    credits: Optional[List[str]] = None,
    is_short: bool = False,
    use_ai: bool = True,
    model: Optional[str] = None,
) -> Dict[str, Any]:
    clean_title = title.strip() or "Manhwa Recap"
    chapters = _build_chapters_from_cursors(clean_title, beat_cursors or [], script_text or "")
    chapter_block = "\n".join(f"{c['timestamp']} {c['label']}" for c in chapters)

    # Strong offline baselines adhering strictly to length & word rules
    titles_out: List[str] = [
        _clamp_title(f"He Awakened a Forbidden {genre.split()[0]} Skill | {clean_title}"),
        _clamp_title(f"They Betrayed Him Until {clean_title} Returned"),
        _clamp_title(f"Zero to Monarch: {clean_title} Changed Everything"),
        _clamp_title(f"Nobody Expected What {clean_title} Did Next"),
    ]
    thumb_text = "IT AWAKENED"
    summary_text = (
        f"Full story recap of {clean_title} ({genre}). "
        "Weakest outcast forced into a corner triggers a hidden awakening."
    )
    tags_out: List[str] = [
        clean_title.lower(),
        f"{genre.lower()} manhwa",
        "manhwa recap",
        "webtoon recap",
        "anime recap",
        "op mc",
    ]
    used_provider = "local-packager"
    used_model = "deterministic-packager"

    if use_ai:
        excerpt = (script_text or clean_title)[:1500]
        prompt = (
            f"Generate clickable YouTube packaging metadata for a {genre} comic/manhwa recap video.\n"
            f"Series: {clean_title} | Format: {'Shorts' if is_short else 'Standard 16:9'}\n"
            f"Script Excerpt:\n{excerpt}\n\n"
            "Requirements:\n"
            "1. 'titles': 4 clickable high-CTR titles, EACH STRICTLY under 60 characters.\n"
            "2. 'thumbnail_text': 2 to 4 punchy words complementing the title (NEVER repeating the title).\n"
            "3. 'summary': 2-3 sentence engaging description.\n"
            "4. 'tags': 10 relevant search tags.\n"
            "Return STRICT JSON ONLY:\n"
            '{"titles": ["..."], "thumbnail_text": "...", "summary": "...", "tags": ["..."]}'
        )
        res = await run_text_llm("metadata_packaging", prompt, requested_model=model)
        if res["success"] and isinstance(res.get("json"), dict):
            parsed = res["json"]
            ai_titles = [
                _clamp_title(str(t))
                for t in (parsed.get("titles") or [])
                if str(t).strip()
            ]
            if ai_titles:
                titles_out = ai_titles[:5]
            if parsed.get("thumbnail_text"):
                thumb_text = _clamp_thumbnail_text(str(parsed["thumbnail_text"]))
            if parsed.get("summary"):
                summary_text = str(parsed["summary"]).strip()
            if isinstance(parsed.get("tags"), list) and parsed["tags"]:
                tags_out = [str(x).strip() for x in parsed["tags"] if str(x).strip()][:15]
            used_provider = res["provider"]
            used_model = res["model"]

    if is_short and titles_out:
        titles_out = [
            t if "#shorts" in t.lower() else _clamp_title(f"{t} #Shorts", max_len=60)
            for t in titles_out
        ]

    credit_lines = [c.strip() for c in (credits or []) if str(c).strip()]
    desc_parts = [summary_text, "", "CHAPTERS:", chapter_block]
    if credit_lines:
        desc_parts.extend(["", "CREDITS:", "\n".join(credit_lines)])
    hashtags = "#manhwa #webtoon #recap" + (" #Shorts" if is_short else "")
    desc_parts.extend(["", hashtags])

    return {
        "success": True,
        "provider": used_provider,
        "model": used_model,
        "titles": titles_out,
        "primary_title": titles_out[0],
        "thumbnail_text": thumb_text,
        "chapters": chapters,
        "description": "\n".join(desc_parts).strip(),
        "tags": tags_out,
    }
