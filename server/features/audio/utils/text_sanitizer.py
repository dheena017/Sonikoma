"""
server/features/audio/utils/text_sanitizer.py
─────────────────────────────────────────────────────────────────────────────
Acting-cue parser and TTS text sanitizer.
Extracts dramatic cues ([sighs], [laughs], [reveal], [pause], (whispers))
into paced beats for Layer 2 while keeping spoken text clean for Layer 1 TTS.
─────────────────────────────────────────────────────────────────────────────
"""

import re
from dataclasses import dataclass
from typing import List


@dataclass
class PacingBeat:
    text: str
    emotion: str = "normal"
    pause_before_sec: float = 0.0
    speed_multiplier: float = 1.0


_STAGE_NOTE_RE = re.compile(
    r"\[(?:sighs?|laughs?|gasp|gasps|breath|breaths|music|sfx|panel|narration|narrator)[^\]]*\]"
    r"|\((?:whispers?|whispering|sighs?|laughs?|laughter|gasp|gasps|screams?|cries|panting|shouting|sfx)[^)]*\)",
    re.IGNORECASE,
)

_ACTING_EMOTION_SPECS = {
    "tension": 0.88,
    "suspense": 0.87,
    "flashback": 0.92,
    "sad": 0.89,
    "whisper": 0.90,
    "tender": 0.90,
    "fearful": 0.92,
    "reveal": 0.86,
    "fight": 1.08,
    "action": 1.08,
    "shouting": 1.07,
    "panicked": 1.09,
    "narrator": 1.00,
    "normal": 1.00,
}

_INLINE_TAGS_RE = re.compile(
    r"\[(?:reveal|pause(?::\d+(?:\.\d+)?)?|tension|fight|action|whisper|calm|shouting|angry|scene:[a-z_]+)\]",
    re.IGNORECASE,
)


def clean_spoken_text(raw: str) -> str:
    """Strip markup/stage cues so TTS engines read natural spoken words only."""
    if not raw:
        return ""
    text = str(raw)
    text = _INLINE_TAGS_RE.sub(" ", text)
    text = _STAGE_NOTE_RE.sub(" ", text)
    text = re.sub(r"\*[^*]+\*", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def speed_for_emotion(emotion: str) -> float:
    return _ACTING_EMOTION_SPECS.get((emotion or "normal").lower().strip(), 1.0)


def parse_acting_beats(
    script_text: str,
    default_emotion: str = "normal",
    reveal_pause_sec: float = 0.65,
    tension_speed: float = 0.88,
    fight_speed: float = 1.08,
) -> List[PacingBeat]:
    """
    Split a line or multi-beat script into PacingBeat chunks.
    - Detects `[reveal]` / `[pause]` -> splices deliberate `reveal_pause_sec` (0.5-0.8s).
    - Detects `(whispers)` / `[tension]` / `...` -> slows speed (0.85-0.90x).
    - Detects `[fight]` / `[action]` / `!` bursts -> speeds up (1.05-1.10x).
    """
    if not script_text or not script_text.strip():
        return []

    raw = script_text.strip()
    # Split cleanly around `[reveal]`, `[pause]`, `[pause:0.6]`, `[scene:*]`, and legacy tags
    segments = re.split(
        r"(\[(?:reveal|pause(?::\d+(?:\.\d+)?)?|tension|fight|action|whisper|scene:[a-z_]+)[^\]]*\])",
        raw,
        flags=re.IGNORECASE,
    )

    beats: List[PacingBeat] = []
    pending_emotion = (default_emotion or "normal").lower().strip()
    pending_pause = 0.0

    for seg in segments:
        token = seg.strip()
        if not token:
            continue
        low = token.lower()
        if low.startswith("[") and low.endswith("]"):
            tag = low.strip("[]")
            if tag.startswith("pause"):
                if ":" in tag:
                    try:
                        pending_pause = max(pending_pause, float(tag.split(":", 1)[1]))
                    except Exception:
                        pending_pause = max(pending_pause, reveal_pause_sec)
                else:
                    pending_pause = max(pending_pause, reveal_pause_sec)
            elif tag == "reveal":
                pending_pause = max(pending_pause, reveal_pause_sec)
                pending_emotion = "reveal"
            elif tag.startswith("scene:"):
                scene_name = tag.split(":", 1)[1].strip()
                pending_emotion = scene_name if scene_name in _ACTING_EMOTION_SPECS else "normal"
            elif tag in _ACTING_EMOTION_SPECS:
                pending_emotion = tag
            continue

        # Also check sentence-level ellipses ("...") as dramatic beats
        sub_sentences = [s.strip() for s in re.split(r"(?<=\.\.\.)\s+|(?<=[!?])\s+(?=[A-Z\"])", token) if s.strip()]
        for idx, sub in enumerate(sub_sentences):
            clean = clean_spoken_text(sub)
            if not clean:
                continue

            sub_low = sub.lower()
            emo = pending_emotion
            if "(whisper" in sub_low or "[whisper" in sub_low:
                emo = "whisper"
            elif "[fight" in sub_low or (sub.count("!") >= 2 and emo == "normal"):
                emo = "fight"

            if emo in ("tension", "suspense", "reveal"):
                spd = tension_speed
            elif emo in ("fight", "action", "shouting"):
                spd = fight_speed
            else:
                spd = speed_for_emotion(emo)

            pause_sec = pending_pause
            if idx > 0 and sub_sentences[idx - 1].endswith("..."):
                pause_sec = max(pause_sec, reveal_pause_sec)

            beats.append(
                PacingBeat(
                    text=clean,
                    emotion=emo,
                    pause_before_sec=round(pause_sec, 3),
                    speed_multiplier=round(spd, 3),
                )
            )
            pending_pause = 0.0
            pending_emotion = (default_emotion or "normal").lower().strip()

    if not beats:
        fallback = clean_spoken_text(raw)
        if fallback:
            beats.append(PacingBeat(text=fallback, emotion=default_emotion, speed_multiplier=speed_for_emotion(default_emotion)))
    return beats
