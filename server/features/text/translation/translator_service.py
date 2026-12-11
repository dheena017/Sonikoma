"""
server/features/text/translation/translator_service.py
─────────────────────────────────────────────────────────────────────────────
Layer 2 Translation & Localization Service:
Translates dialogue and chapters using Gemini Flash, Groq LPU, Mistral, or
OpenRouter (:free), injecting the Persistent Series Glossary at the top of
every prompt to guarantee naming consistency across chapters.
─────────────────────────────────────────────────────────────────────────────
"""

from typing import Any, Dict, List, Optional

from features.text.translation.glossary_service import (
    build_glossary_prompt_block,
    load_glossary,
)
from features.text.utils.llm_helper import run_text_llm


def _apply_glossary_post_lock(text: str, series_id: Optional[str]) -> str:
    """Enforce exact target replacements if raw source glossary keys still appear verbatim."""
    if not text or not series_id:
        return text
    g = load_glossary(series_id)
    out = text
    for section in ("character_names", "locations", "power_ranks", "custom_terms"):
        mapping = g.get(section) or {}
        if isinstance(mapping, dict):
            # Replace longer source keys first
            for src, dst in sorted(mapping.items(), key=lambda kv: -len(kv[0])):
                if src in out and dst:
                    out = out.replace(src, dst)
    return out


async def translate_with_glossary(
    text: Optional[str] = None,
    lines: Optional[List[Dict[str, Any]]] = None,
    target_lang: str = "English",
    source_lang: str = "auto",
    tone: str = "natural",
    series_id: Optional[str] = None,
    story_context: Optional[str] = None,
    model: Optional[str] = None,
) -> Dict[str, Any]:
    glossary_header = build_glossary_prompt_block(series_id, target_lang)

    if lines and len(lines) > 0:
        numbered = [
            f"{idx + 1}. {str(item.get('text') or item.get('speech_text') or '').strip()}"
            for idx, item in enumerate(lines)
        ]
        prompt = (
            f"{glossary_header}"
            f"Translate these {len(numbered)} sequential comic lines into natural {target_lang} "
            f"(source: {source_lang}, tone: {tone}).\n"
            f"{f'Story Context: {story_context}' if story_context else ''}\n"
            "Keep comic pacing concise and natural for speech bubbles and voiceover.\n"
            "Return STRICT JSON ONLY:\n"
            '{"translations": [{"index": 1, "translated_text": "..."}]}\n\n'
            "LINES:\n" + "\n".join(numbered)
        )
        res = await run_text_llm("translate", prompt, requested_model=model)
        if not res["success"]:
            raise RuntimeError(res.get("error") or "Translation model request failed.")

        parsed = res.get("json") if isinstance(res.get("json"), dict) else {}
        translated_arr = parsed.get("translations") if isinstance(parsed.get("translations"), list) else []
        by_idx = {
            int(t.get("index")): str(t.get("translated_text") or "").strip()
            for t in translated_arr
            if isinstance(t, dict) and t.get("index") is not None
        }

        out_lines: List[Dict[str, Any]] = []
        for idx, orig in enumerate(lines):
            src_txt = str(orig.get("text") or orig.get("speech_text") or "").strip()
            loc = by_idx.get(idx + 1) or src_txt
            out_lines.append({
                "id": orig.get("id", idx + 1),
                "original_text": src_txt,
                "translated_text": _apply_glossary_post_lock(loc, series_id),
                "target_lang": target_lang,
            })

        return {
            "success": True,
            "provider": res["provider"],
            "model": res["model"],
            "glossary_applied": bool(glossary_header),
            "target_lang": target_lang,
            "lines": out_lines,
        }

    single = (text or "").strip()
    if not single:
        raise ValueError("Provide text or lines to translate.")

    prompt = (
        f"{glossary_header}"
        f"Translate the comic dialogue below into natural {target_lang} (source: {source_lang}, tone: {tone}).\n"
        f"{f'Context: {story_context}' if story_context else ''}\n"
        "Return STRICT JSON ONLY: {\"translated_text\": \"...\", \"notes\": \"...\"}\n\n"
        f"TEXT:\n{single}"
    )
    res = await run_text_llm("translate", prompt, requested_model=model)
    if not res["success"]:
        raise RuntimeError(res.get("error") or "Translation failed.")

    parsed = res.get("json") if isinstance(res.get("json"), dict) else {}
    translated = str(parsed.get("translated_text") or res["text"] or "").strip().strip('"\'')
    translated = _apply_glossary_post_lock(translated, series_id)

    return {
        "success": True,
        "provider": res["provider"],
        "model": res["model"],
        "glossary_applied": bool(glossary_header),
        "target_lang": target_lang,
        "original_text": single,
        "translated_text": translated,
    }
