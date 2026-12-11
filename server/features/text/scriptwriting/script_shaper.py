"""
server/features/text/scriptwriting/script_shaper.py
─────────────────────────────────────────────────────────────────────────────
Layer 3 TTS Script Shaper & Audio Director Tag Parser:
- Expands comic/RPG abbreviations for clean TTS delivery:
  Ch. 1 -> Chapter One, Lv. 99 -> Level ninety-nine, Ep. 4 -> Episode four
- Cleans awkward punctuation & symbols while preserving natural periods/em-dashes
- Enforces 10-25 word beats so Kokoro-82M never rushes or stumbles
- Parses [scene:suspense], [scene:narrator], [scene:action], [scene:flashback],
  [scene:whisper], and [pause:0.6] into timed beats with exact cursor timestamps
─────────────────────────────────────────────────────────────────────────────
"""

import re
from typing import Any, Dict, List

_ONES = (
    "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
    "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen",
    "seventeen", "eighteen", "nineteen",
)
_TENS = ("", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety")

_DIRECTOR_TAG_RE = re.compile(
    r"(\[(?:scene:[a-z_]+|pause(?::\d+(?:\.\d+)?)?)\])",
    re.IGNORECASE,
)


def int_to_words(n: int) -> str:
    if n < 0:
        return f"minus {int_to_words(-n)}"
    if n < 20:
        return _ONES[n]
    if n < 100:
        t, o = divmod(n, 10)
        return _TENS[t] if o == 0 else f"{_TENS[t]}-{_ONES[o]}"
    if n < 1000:
        h, rem = divmod(n, 100)
        base = f"{_ONES[h]} hundred"
        return base if rem == 0 else f"{base} {int_to_words(rem)}"
    return str(n)


def shape_tts_text(raw: str) -> str:
    """Expand abbreviations and clean punctuation for natural Kokoro/Edge-TTS cadence."""
    if not raw:
        return ""

    text = str(raw)
    # Protect director tags while normalizing prose around them
    placeholders: List[str] = []

    def _stash_tag(m: re.Match) -> str:
        placeholders.append(m.group(0).lower())
        return f" ZDTAG{len(placeholders) - 1}Z "

    text = _DIRECTOR_TAG_RE.sub(_stash_tag, text)

    # Expand Ch. N / Ep. N / Lv. N / Vol. N / No. N -> spoken words
    def _expand_chapter(m: re.Match) -> str:
        num = int(m.group(1))
        word = int_to_words(num)
        return f"Chapter {word.capitalize()}" if num < 20 else f"Chapter {word}"

    def _expand_level(m: re.Match) -> str:
        num = int(m.group(1))
        return f"Level {int_to_words(num)}"

    def _expand_episode(m: re.Match) -> str:
        num = int(m.group(1))
        return f"Episode {int_to_words(num)}"

    def _expand_vol(m: re.Match) -> str:
        num = int(m.group(1))
        return f"Volume {int_to_words(num)}"

    def _expand_no(m: re.Match) -> str:
        num = int(m.group(1))
        return f"Number {int_to_words(num)}"

    text = re.sub(r"\bCh\.?\s*(\d{1,3})\b", _expand_chapter, text, flags=re.IGNORECASE)
    text = re.sub(r"\bLv\.?\s*(\d{1,3})\b", _expand_level, text, flags=re.IGNORECASE)
    text = re.sub(r"\bEp\.?\s*(\d{1,3})\b", _expand_episode, text, flags=re.IGNORECASE)
    text = re.sub(r"\bVol\.?\s*(\d{1,3})\b", _expand_vol, text, flags=re.IGNORECASE)
    text = re.sub(r"\bNo\.?\s*(\d{1,3})\b", _expand_no, text, flags=re.IGNORECASE)

    # Replace common TTS-awkward glyphs cleanly
    text = text.replace("&", " and ").replace("%", " percent").replace("...", " — ")
    text = re.sub(r"[#~*`_^|<>]", " ", text)
    text = re.sub(r"\s+([,.!?;:])", r"\1", text)
    text = re.sub(r"\s{2,}", " ", text).strip()

    for idx, tag in enumerate(placeholders):
        text = text.replace(f"ZDTAG{idx}Z", tag)

    return re.sub(r"\s{2,}", " ", text).strip()


def split_into_tts_beats(text: str, max_words: int = 22) -> List[str]:
    """Chunk prose cleanly into 10-25 word beats respecting sentences and pauses."""
    clean = (text or "").strip()
    if not clean:
        return []
    sentences = [s.strip() for s in re.split(r"(?<=[.!?—])\s+", clean) if s.strip()]
    beats: List[str] = []

    for sent in sentences:
        words = sent.split()
        if len(words) <= max_words:
            beats.append(sent)
            continue
        # Split long complex sentence along commas/clauses or evenly <= max_words
        parts = [p.strip() for p in re.split(r"(?<=[,;:])\s+", sent) if p.strip()]
        buf = ""
        for p in parts:
            cand = f"{buf} {p}".strip() if buf else p
            if len(cand.split()) <= max_words:
                buf = cand
            else:
                if buf:
                    if buf[-1] not in ".!?—":
                        buf += "."
                    beats.append(buf)
                w_p = p.split()
                while len(w_p) > max_words:
                    chunk = " ".join(w_p[:max_words])
                    if chunk[-1] not in ".!?—":
                        chunk += "."
                    beats.append(chunk)
                    w_p = w_p[max_words:]
                buf = " ".join(w_p)
        if buf:
            if buf[-1] not in ".!?—":
                buf += "."
            beats.append(buf)

    return beats


def parse_script_timeline(
    script: str,
    max_words_per_beat: int = 22,
    words_per_second: float = 2.6,
) -> Dict[str, Any]:
    """
    Shape script and extract ordered director beats + estimated cursor timestamps.
    """
    shaped = shape_tts_text(script)
    tokens = _DIRECTOR_TAG_RE.split(shaped)

    current_scene = "narrator"
    pending_pause = 0.0
    cursor = 0.0
    beats: List[Dict[str, Any]] = []

    for tok in tokens:
        chunk = tok.strip()
        if not chunk:
            continue
        low = chunk.lower()
        if low.startswith("[scene:") and low.endswith("]"):
            current_scene = low[len("[scene:"):-1].strip() or "narrator"
            continue
        if low.startswith("[pause") and low.endswith("]"):
            if ":" in low:
                try:
                    pending_pause = max(pending_pause, float(low.split(":", 1)[1].rstrip("]")))
                except Exception:
                    pending_pause = max(pending_pause, 0.6)
            else:
                pending_pause = max(pending_pause, 0.6)
            continue

        for sub in split_into_tts_beats(chunk, max_words=max_words_per_beat):
            word_count = len(sub.split())
            if pending_pause > 0:
                cursor = round(cursor + pending_pause, 2)
            dur = round(max(1.2, word_count / max(1.2, words_per_second)), 2)
            beats.append({
                "index": len(beats) + 1,
                "scene_tag": current_scene,
                "pause_before_sec": round(pending_pause, 2),
                "text": sub,
                "word_count": word_count,
                "start_sec": round(cursor, 2),
                "end_sec": round(cursor + dur, 2),
                "duration_sec": dur,
            })
            cursor = round(cursor + dur, 2)
            pending_pause = 0.0

    # Rebuild normalized formatted script with tags
    formatted_parts: List[str] = []
    last_scene = None
    for b in beats:
        if b["scene_tag"] != last_scene:
            formatted_parts.append(f"[scene:{b['scene_tag']}]")
            last_scene = b["scene_tag"]
        if b["pause_before_sec"] > 0:
            formatted_parts.append(f"[pause:{b['pause_before_sec']}]")
        formatted_parts.append(b["text"])

    return {
        "success": True,
        "shaped_script": "\n".join(formatted_parts) if formatted_parts else shaped,
        "plain_narration": " ".join(b["text"] for b in beats),
        "beats": beats,
        "total_duration_sec": round(cursor, 2),
        "beat_count": len(beats),
    }
