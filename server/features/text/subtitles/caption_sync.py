"""
server/features/text/subtitles/caption_sync.py
─────────────────────────────────────────────────────────────────────────────
Layer 5 Subtitle & Word-Level Timestamp Synchronization Engine:
1. Zero-RAM Beat Sync: measures exact WAV sample duration (frames / sample_rate)
   and emits proportional word-level & sentence timings with 0 MB extra RAM.
2. Groq whisper-large-v3 (Cloud Zero-RAM API): extracts word-level timestamps in seconds.
3. faster-whisper (tiny int8 CPU): offline local word-level timestamp extractor.
─────────────────────────────────────────────────────────────────────────────
"""

import asyncio
import logging
from typing import Any, Dict, List, Optional

import soundfile as sf

from ai_engine.providers.groq import GroqClient
from features.text.scriptwriting.script_shaper import parse_script_timeline
from features.text.utils.media_paths import resolve_local_media_file

logger = logging.getLogger("sonikoma.features.text.subtitles.sync")

_FASTER_WHISPER_MODEL: Any = None


def _measure_wav_duration_sync(file_path: str) -> float:
    info = sf.info(file_path)
    sr = max(1, int(info.samplerate or 48000))
    return round(float(info.frames) / float(sr), 3)


def _proportional_words(text: str, start_sec: float, end_sec: float) -> List[Dict[str, Any]]:
    words = [w for w in (text or "").strip().split() if w]
    if not words:
        return []
    total_dur = max(0.15, end_sec - start_sec)
    weights = [max(2, len(w)) for w in words]
    w_sum = sum(weights) or 1
    out: List[Dict[str, Any]] = []
    cur = start_sec
    for idx, (word, wt) in enumerate(zip(words, weights)):
        dur = (wt / float(w_sum)) * total_dur
        nxt = end_sec if idx == len(words) - 1 else min(end_sec, cur + dur)
        out.append({
            "word": word,
            "start": round(cur, 3),
            "end": round(max(cur + 0.05, nxt), 3),
        })
        cur = nxt
    return out


async def build_zero_ram_segments(
    beats: List[Dict[str, Any]],
    script_text: Optional[str] = None,
) -> Dict[str, Any]:
    """Build exact subtitle & karaoke word timings using beat WAV sample lengths (0 MB extra AI)."""
    parsed_beats = list(beats) if beats else []
    if not parsed_beats and script_text:
        parsed_beats = parse_script_timeline(script_text).get("beats", [])

    if not parsed_beats:
        raise ValueError("Provide beats or script_text to build captions.")

    segments: List[Dict[str, Any]] = []
    cursor = 0.0

    for b in parsed_beats:
        txt = str(b.get("text") or "").strip()
        if not txt:
            continue
        pause_before = float(b.get("pause_before_sec") or 0.0)
        cursor += max(0.0, pause_before)

        dur = b.get("duration_sec")
        audio_src = b.get("audio_url")
        if audio_src:
            try:
                wav_path = await resolve_local_media_file(str(audio_src), download_subdir="captions")
                dur = await asyncio.to_thread(_measure_wav_duration_sync, wav_path)
            except Exception as exc:
                logger.debug(f"[CaptionSync] Could not measure WAV length for {audio_src}: {exc}")

        if not dur or float(dur) <= 0:
            dur = max(1.2, len(txt.split()) / 2.6)

        start_t = round(cursor, 3)
        end_t = round(cursor + float(dur), 3)
        words = _proportional_words(txt, start_t, end_t)
        segments.append({
            "index": len(segments) + 1,
            "text": txt,
            "start": start_t,
            "end": end_t,
            "scene_tag": b.get("scene_tag") or "narrator",
            "words": words,
        })
        cursor = end_t

    return {
        "success": True,
        "engine": "zero-ram-beat-sync",
        "total_duration_sec": round(cursor, 3),
        "segments": segments,
    }


def _group_words_into_segments(words: List[Dict[str, Any]], max_words: int = 7) -> List[Dict[str, Any]]:
    if not words:
        return []
    segments: List[Dict[str, Any]] = []
    buf: List[Dict[str, Any]] = []

    for w in words:
        token = str(w.get("word") or w.get("text") or "").strip()
        if not token:
            continue
        item = {
            "word": token,
            "start": round(float(w.get("start") or 0.0), 3),
            "end": round(float(w.get("end") or w.get("start") or 0.1), 3),
        }
        buf.append(item)
        ends_sentence = token.endswith((".", "!", "?", "—"))
        gap_large = False
        if len(buf) >= 2 and (buf[-1]["start"] - buf[-2]["end"]) >= 0.45:
            # Split cleanly right before a pause if previous chunk is long enough
            last_w = buf.pop()
            if buf:
                segments.append({
                    "index": len(segments) + 1,
                    "text": " ".join(x["word"] for x in buf),
                    "start": buf[0]["start"],
                    "end": buf[-1]["end"],
                    "words": list(buf),
                })
            buf = [last_w]

        if len(buf) >= max_words or (ends_sentence and len(buf) >= 2):
            segments.append({
                "index": len(segments) + 1,
                "text": " ".join(x["word"] for x in buf),
                "start": buf[0]["start"],
                "end": buf[-1]["end"],
                "words": list(buf),
            })
            buf = []

    if buf:
        segments.append({
            "index": len(segments) + 1,
            "text": " ".join(x["word"] for x in buf),
            "start": buf[0]["start"],
            "end": buf[-1]["end"],
            "words": list(buf),
        })
    return segments


def _run_faster_whisper_sync(audio_path: str, language: Optional[str] = None) -> Dict[str, Any]:
    global _FASTER_WHISPER_MODEL
    from faster_whisper import WhisperModel

    if _FASTER_WHISPER_MODEL is None:
        _FASTER_WHISPER_MODEL = WhisperModel("tiny", device="cpu", compute_type="int8")

    segs_iter, info = _FASTER_WHISPER_MODEL.transcribe(
        audio_path,
        language=(language[:2].lower() if language else None),
        word_timestamps=True,
        vad_filter=True,
    )
    all_words: List[Dict[str, Any]] = []
    for seg in segs_iter:
        if getattr(seg, "words", None):
            for w in seg.words:
                all_words.append({
                    "word": (w.word or "").strip(),
                    "start": float(w.start),
                    "end": float(w.end),
                })
        elif getattr(seg, "text", "").strip():
            all_words.extend(_proportional_words(seg.text, float(seg.start), float(seg.end)))

    grouped = _group_words_into_segments(all_words)
    dur = float(getattr(info, "duration", 0.0) or (grouped[-1]["end"] if grouped else 0.0))
    return {
        "success": True,
        "engine": "faster-whisper-tiny-int8",
        "language": getattr(info, "language", language or "en"),
        "total_duration_sec": round(dur, 3),
        "segments": grouped,
    }


async def extract_word_timestamps(
    audio_url: str,
    sync_mode: str = "groq-whisper-large-v3",
    language: Optional[str] = None,
) -> Dict[str, Any]:
    local_audio = await resolve_local_media_file(audio_url, download_subdir="captions")

    if sync_mode == "groq-whisper-large-v3":
        groq_data = await GroqClient.transcribe_audio(
            audio_path=local_audio,
            model="whisper-large-v3",
            language=language,
        )
        if groq_data:
            raw_words = groq_data.get("words") or []
            if not raw_words and isinstance(groq_data.get("segments"), list):
                for seg in groq_data["segments"]:
                    if isinstance(seg.get("words"), list):
                        raw_words.extend(seg["words"])
                    elif seg.get("text"):
                        raw_words.extend(
                            _proportional_words(
                                seg["text"],
                                float(seg.get("start") or 0.0),
                                float(seg.get("end") or 0.5),
                            )
                        )
            grouped = _group_words_into_segments(raw_words)
            if grouped:
                return {
                    "success": True,
                    "engine": "groq-whisper-large-v3",
                    "language": groq_data.get("language") or language or "en",
                    "total_duration_sec": round(float(grouped[-1]["end"]), 3),
                    "segments": grouped,
                }
        if not GroqClient.get_api_key():
            raise RuntimeError("GROQ_API_KEY is required for Cloud Groq whisper-large-v3 sync.")
        raise RuntimeError("Groq whisper-large-v3 returned no timestamped words.")

    return await asyncio.to_thread(_run_faster_whisper_sync, local_audio, language)
