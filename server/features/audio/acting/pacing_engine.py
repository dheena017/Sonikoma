"""
server/features/audio/acting/pacing_engine.py
─────────────────────────────────────────────────────────────────────────────
Layer 2 Programmatic Pacing Engine (Local CPU):
- Breaks scripts into dramatic beats
- Applies speed scaling (0.85x-0.90x tension/whisper, 1.05x-1.10x fight/action)
- Splices deliberate 0.5s-0.8s PCM silence before reveals and ellipses
─────────────────────────────────────────────────────────────────────────────
"""

import asyncio
import os
import subprocess
from typing import Any, Callable, Coroutine, Dict, List, Tuple

import numpy as np
import soundfile as sf

from features.audio.utils.media_paths import allocate_audio_file, ensure_pcm_wav
from features.audio.utils.text_sanitizer import PacingBeat, parse_acting_beats


def _atempo_wav_sync(input_wav: str, output_wav: str, speed: float) -> str:
    s = max(0.75, min(1.35, float(speed)))
    if abs(s - 1.0) < 0.02:
        os.replace(input_wav, output_wav)
        return output_wav
    cmd = [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-i", input_wav,
        "-af", f"atempo={s:.3f}",
        "-acodec", "pcm_s16le", "-ar", "48000", "-ac", "1",
        output_wav,
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=30)
    if proc.returncode != 0:
        raise RuntimeError(f"FFmpeg atempo failed: {proc.stderr.strip()}")
    return output_wav


def _concat_wav_beats_sync(
    beat_items: List[Tuple[str, float]],
    output_wav: str,
    target_sr: int = 48000,
) -> float:
    chunks: List[np.ndarray] = []
    for wav_path, pause_before_sec in beat_items:
        if pause_before_sec > 0.01:
            chunks.append(np.zeros(int(pause_before_sec * target_sr), dtype=np.float32))
        data, sr = sf.read(wav_path, dtype="float32", always_2d=True)
        mono = np.mean(data, axis=1)
        if int(sr) != target_sr and len(mono) > 0:
            # Simple linear resample only if sample rates differ (FFmpeg normalized to 48k already)
            x_old = np.linspace(0.0, 1.0, len(mono), endpoint=False)
            new_len = max(1, int(len(mono) * target_sr / float(sr)))
            x_new = np.linspace(0.0, 1.0, new_len, endpoint=False)
            mono = np.interp(x_new, x_old, mono).astype(np.float32)
        chunks.append(mono)

    combined = np.concatenate(chunks) if chunks else np.zeros(int(0.5 * target_sr), dtype=np.float32)
    os.makedirs(os.path.dirname(os.path.abspath(output_wav)), exist_ok=True)
    sf.write(output_wav, combined, target_sr, format="WAV", subtype="PCM_16")
    return round(len(combined) / float(target_sr), 3)


async def apply_programmatic_pacing(
    script_text: str,
    synth_beat_fn: Callable[[str, float], Coroutine[Any, Any, str]],
    default_emotion: str = "normal",
    reveal_pause_sec: float = 0.65,
    tension_speed: float = 0.88,
    fight_speed: float = 1.08,
    output_wav: str | None = None,
) -> Dict[str, Any]:
    """Synthesize each dramatic beat cleanly, scale tempo per emotion, and splice pauses."""
    beats: List[PacingBeat] = parse_acting_beats(
        script_text,
        default_emotion=default_emotion,
        reveal_pause_sec=reveal_pause_sec,
        tension_speed=tension_speed,
        fight_speed=fight_speed,
    )
    if not beats:
        raise ValueError("No speakable dialogue beats found in script.")

    temp_files: List[str] = []
    beat_wavs: List[Tuple[str, float]] = []

    try:
        for beat in beats:
            raw_path = await synth_beat_fn(beat.text, beat.speed_multiplier)
            temp_files.append(raw_path)
            pcm_wav = await ensure_pcm_wav(raw_path, subdir="voice", sample_rate=48000, channels=1)
            temp_files.append(pcm_wav)

            paced_wav, _ = allocate_audio_file("voice", prefix="beat", ext="wav")
            await asyncio.to_thread(_atempo_wav_sync, pcm_wav, paced_wav, beat.speed_multiplier)
            temp_files.append(paced_wav)
            beat_wavs.append((paced_wav, beat.pause_before_sec))

        final_wav, final_url = (
            (output_wav, f"/media/audio/voice/{os.path.basename(output_wav)}")
            if output_wav
            else allocate_audio_file("voice", prefix="paced", ext="wav")
        )
        duration = await asyncio.to_thread(_concat_wav_beats_sync, beat_wavs, final_wav, 48000)

        return {
            "success": True,
            "audio_url": final_url,
            "file_path": final_wav,
            "duration": duration,
            "beats": [
                {
                    "text": b.text,
                    "emotion": b.emotion,
                    "speed": b.speed_multiplier,
                    "pause_before_sec": b.pause_before_sec,
                }
                for b in beats
            ],
        }
    finally:
        for f in temp_files:
            if os.path.exists(f):
                try:
                    os.remove(f)
                except OSError:
                    pass
