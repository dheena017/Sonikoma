"""
server/features/audio/mixing/timing_sync_service.py
─────────────────────────────────────────────────────────────────────────────
Non-Whisper RMS Energy Waveform Peak & Proportional Dialogue Timing Sync.
Replaces legacy Whisper dialogue synchronization without ASR runtime overhead.
─────────────────────────────────────────────────────────────────────────────
"""

from typing import Any, Dict, List

from features.audio.utils.media_paths import resolve_audio_path
from features.audio.utils.text_sanitizer import clean_spoken_text
from features.audio.utils.waveform import extract_waveform_peaks


async def align_dialogue_waveform_timing(
    audio_source: str,
    dialogue_lines: List[str],
) -> Dict[str, Any]:
    """Extract 64-bar RMS peaks and distribute dialogue timestamps proportionally."""
    local_path = await resolve_audio_path(audio_source, download_subdir="voice")
    wave = await extract_waveform_peaks(local_path, num_bars=64)
    duration = max(0.5, float(wave["duration"] or 3.0))

    cleaned = [clean_spoken_text(line) for line in dialogue_lines if clean_spoken_text(line)]
    weights = [max(1, len(line.split())) for line in cleaned]
    total_weight = sum(weights) or 1

    timeline: List[Dict[str, Any]] = []
    cursor = 0.0
    for idx, (text, w) in enumerate(zip(cleaned, weights)):
        seg_dur = round((w / float(total_weight)) * duration, 3)
        end_t = round(duration if idx == len(cleaned) - 1 else min(duration, cursor + seg_dur), 3)
        timeline.append({
            "index": idx,
            "text": text,
            "start_sec": round(cursor, 3),
            "end_sec": end_t,
            "duration_sec": round(max(0.1, end_t - cursor), 3),
        })
        cursor = end_t

    dialogue_map = [
        {
            "index": seg["index"],
            "text": seg["text"],
            "start": seg["start_sec"],
            "end": seg["end_sec"],
            "start_sec": seg["start_sec"],
            "end_sec": seg["end_sec"],
            "duration_sec": seg["duration_sec"],
        }
        for seg in timeline
    ]
    peaks = wave["peaks"]
    peaks_fps = max(1, round(len(peaks) / max(duration, 0.1))) if peaks else 10

    return {
        "success": True,
        "method": "rms_waveform_proportional",
        "duration": duration,
        "peaks": peaks,
        "audio_peaks": peaks,
        "peaks_fps": peaks_fps,
        "segments": timeline,
        "dialogue_map": dialogue_map,
    }
