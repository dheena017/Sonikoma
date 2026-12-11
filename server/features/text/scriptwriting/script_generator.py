"""
server/features/text/scriptwriting/script_generator.py
─────────────────────────────────────────────────────────────────────────────
Layer 3 High-Retention Multimodal Recap Scriptwriter:
- Leads with a 2-3 sentence Opening Hook (core conflict first)
- Describes visual panel actions + dialogue rather than dry bubble reading
- Embeds [scene:suspense], [scene:narrator], [scene:action], [scene:flashback],
  [scene:whisper], and [pause:0.6] director tags directly for Audio Engine
- Shapes output cleanly for Kokoro-82M (10-25 words/beat + expanded abbrevs)
─────────────────────────────────────────────────────────────────────────────
"""

from typing import Any, Dict, List, Optional

from features.text.scriptwriting.script_shaper import parse_script_timeline
from features.text.translation.glossary_service import build_glossary_prompt_block
from features.text.utils.llm_helper import run_text_llm


def _build_offline_script(
    title: str,
    genre: str,
    panels: List[Dict[str, Any]],
    include_director_tags: bool,
) -> str:
    lines: List[str] = []
    lead_hook = (
        f"[scene:suspense] Every hunter in {title} thought the gate was sealed — "
        f"until tonight.\n[pause:0.6]\n[scene:narrator] "
        if include_director_tags
        else f"Every hunter in {title} thought the gate was sealed — until tonight. "
    )
    lines.append(lead_hook.strip())

    for idx, p in enumerate(panels):
        vis = str(p.get("visual_description") or "").strip()
        dial = str(p.get("speech_text") or "").strip()
        narr = str(p.get("narrative") or "").strip()
        emo = str(p.get("emotion") or "normal").lower().strip()

        scene = "narrator"
        if emo in ("whisper", "tender"):
            scene = "whisper"
        elif emo in ("shouting", "panicked", "fight", "action"):
            scene = "action"
        elif idx == len(panels) - 1:
            scene = "suspense"

        body = narr or vis or dial or f"The tension across frame {idx + 1} pushes the {genre} clash closer to breaking point."
        if dial and dial not in body and len(dial.split()) <= 14:
            body = f"{body.rstrip('.')} — '{dial}'."

        prefix = f"[scene:{scene}] " if include_director_tags else ""
        if include_director_tags and idx == max(1, len(panels) - 1):
            lines.append("[pause:0.6]")
        lines.append(f"{prefix}{body}".strip())

    return "\n".join(lines)


async def generate_recap_script(
    title: str,
    genre: str,
    panels: List[Dict[str, Any]],
    series_id: Optional[str] = None,
    style: str = "hook_recap",
    target_words_per_beat: int = 16,
    include_director_tags: bool = True,
    shape_for_tts: bool = True,
    use_ai: bool = True,
    model: Optional[str] = None,
) -> Dict[str, Any]:
    """Generate a high-retention narrated manhwa recap script with audio director tags."""
    used_provider = "local-shaper"
    used_model = "deterministic-script-shaper"
    raw_script = ""

    if use_ai and panels:
        glossary_block = build_glossary_prompt_block(series_id)
        panel_summaries = []
        for idx, p in enumerate(panels):
            dial = str(p.get("speech_text") or "").strip()
            vis = str(p.get("visual_description") or "").strip()
            narr = str(p.get("narrative") or "").strip()
            panel_summaries.append(
                f"Panel {idx + 1} | Emotion={p.get('emotion', 'normal')} | Visual={vis or 'N/A'} | Dialogue={dial or 'None'} | Draft={narr or 'None'}"
            )

        tag_rules = (
            "Embed audio director tags on their own or before beats:\n"
            "[scene:suspense], [scene:narrator], [scene:action], [scene:flashback], [scene:whisper], and [pause:0.6] before plot twists.\n"
            if include_director_tags
            else "Do not include bracketed tags.\n"
        )

        prompt = (
            f"{glossary_block}"
            f"You are an elite Manhwa/Comic YouTube Recap Scriptwriter.\n"
            f"Series Title: {title} | Genre: {genre} | Style: {style}\n\n"
            "Write a cohesive spoken narration script built specifically for Kokoro-82M neural TTS:\n"
            "1. Start with a 2-3 sentence Opening Hook highlighting the core conflict or twist first.\n"
            "2. Narrate visual panel actions vividly rather than reading bubbles verbatim.\n"
            f"3. Keep every beat to 10-{target_words_per_beat + 6} words in clean, direct sentences.\n"
            "4. Expand abbreviations (Ch. 1 -> Chapter One, Lv. 99 -> Level ninety-nine).\n"
            f"5. {tag_rules}\n"
            "PANELS:\n" + "\n".join(panel_summaries) + "\n\n"
            "Output plain script text ONLY (no markdown fences or preamble)."
        )

        res = await run_text_llm("scriptwriting", prompt, requested_model=model)
        if res["success"] and res["text"].strip():
            raw_script = res["text"].strip()
            used_provider = res["provider"]
            used_model = res["model"]

    if not raw_script:
        raw_script = _build_offline_script(title, genre, panels, include_director_tags)

    if shape_for_tts:
        shaped_bundle = parse_script_timeline(raw_script, max_words_per_beat=min(25, target_words_per_beat + 6))
        return {
            **shaped_bundle,
            "provider": used_provider,
            "model": used_model,
            "title": title,
            "genre": genre,
        }

    return {
        "success": True,
        "provider": used_provider,
        "model": used_model,
        "title": title,
        "genre": genre,
        "shaped_script": raw_script,
        "plain_narration": raw_script,
        "beats": [],
        "total_duration_sec": 0.0,
        "beat_count": 0,
    }
