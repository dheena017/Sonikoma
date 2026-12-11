"""
server/features/audio/mastering/pedalboard_chain.py
─────────────────────────────────────────────────────────────────────────────
Layer 3 Spotify Pedalboard Studio Chain:
- High-Pass Filter (80-100 Hz rumble removal)
- Low-Shelf Boost (~160-180 Hz radio warmth)
- Presence Boost (~3-4 kHz clarity over SFX/BGM)
- Dynamic Compressor + Hard Limiter (-1.5 dB ceiling)
- Scene Presets (studio_host, flashback, inner_monologue, phone_call, raw_flat)
─────────────────────────────────────────────────────────────────────────────
"""

import asyncio
import logging
import os
import subprocess
from typing import Any, Dict, List

import numpy as np
import soundfile as sf

logger = logging.getLogger("sonikoma.features.audio.mastering.pedalboard_chain")

try:
    from pedalboard import (
        Compressor,
        HighpassFilter,
        Limiter,
        LowShelfFilter,
        LowpassFilter,
        PeakFilter,
        Pedalboard,
        Reverb,
    )
    PEDALBOARD_AVAILABLE = True
except ImportError:
    PEDALBOARD_AVAILABLE = False

MASTERING_PRESETS: List[Dict[str, Any]] = [
    {
        "id": "studio_host",
        "name": "Studio Host Broadcast",
        "description": "Clean radio warmth (170 Hz), vocal presence (3.5 kHz), 3:1 compression, and -1.5 dB limiter.",
        "highpass_hz": 90.0,
        "low_shelf_db": 2.5,
        "presence_db": 3.0,
        "limiter_ceiling_db": -1.5,
    },
    {
        "id": "flashback",
        "name": "Flashback Memory",
        "description": "Band-limited nostalgia EQ + subtle room reverb for memory sequences.",
        "highpass_hz": 220.0,
        "low_shelf_db": -1.5,
        "presence_db": 1.0,
        "limiter_ceiling_db": -1.5,
    },
    {
        "id": "inner_monologue",
        "name": "Inner Monologue",
        "description": "Warm intimate chest tone with spacious chamber tail for internal thoughts.",
        "highpass_hz": 95.0,
        "low_shelf_db": 3.5,
        "presence_db": -0.5,
        "limiter_ceiling_db": -1.5,
    },
    {
        "id": "phone_call",
        "name": "Phone Call / Radio",
        "description": "Telephone 300-3400 Hz band-pass filter and tight dynamic leveling.",
        "highpass_hz": 300.0,
        "low_shelf_db": -3.0,
        "presence_db": 4.0,
        "limiter_ceiling_db": -1.5,
    },
    {
        "id": "raw_flat",
        "name": "Flat Limiter Only",
        "description": "Preserves natural tone with only sub-rumble guard and -1.5 dB safety limiter.",
        "highpass_hz": 75.0,
        "low_shelf_db": 0.0,
        "presence_db": 0.0,
        "limiter_ceiling_db": -1.5,
    },
]


def _build_pedalboard_plugins(
    preset: str,
    highpass_hz: float,
    low_shelf_db: float,
    presence_db: float,
    limiter_ceiling_db: float,
):
    p = (preset or "studio_host").lower().strip()
    plugins: List[Any] = []

    if p == "phone_call":
        plugins.extend([
            HighpassFilter(cutoff_frequency_hz=max(260.0, highpass_hz)),
            LowpassFilter(cutoff_frequency_hz=3400.0),
            PeakFilter(cutoff_frequency_hz=1800.0, gain_db=4.5, q=0.9),
            Compressor(threshold_db=-24.0, ratio=5.0, attack_ms=4.0, release_ms=90.0),
            Limiter(threshold_db=limiter_ceiling_db, release_ms=60.0),
        ])
    elif p == "flashback":
        plugins.extend([
            HighpassFilter(cutoff_frequency_hz=max(180.0, highpass_hz)),
            LowpassFilter(cutoff_frequency_hz=5200.0),
            LowShelfFilter(cutoff_frequency_hz=170.0, gain_db=low_shelf_db, q=0.7),
            Compressor(threshold_db=-20.0, ratio=3.0, attack_ms=10.0, release_ms=140.0),
            Reverb(room_size=0.45, damping=0.65, wet_level=0.26, dry_level=0.78, width=0.8),
            Limiter(threshold_db=limiter_ceiling_db, release_ms=80.0),
        ])
    elif p == "inner_monologue":
        plugins.extend([
            HighpassFilter(cutoff_frequency_hz=highpass_hz),
            LowShelfFilter(cutoff_frequency_hz=170.0, gain_db=max(2.0, low_shelf_db), q=0.7),
            LowpassFilter(cutoff_frequency_hz=7200.0),
            Compressor(threshold_db=-20.0, ratio=3.0, attack_ms=8.0, release_ms=130.0),
            Reverb(room_size=0.62, damping=0.55, wet_level=0.34, dry_level=0.74, width=0.9),
            Limiter(threshold_db=limiter_ceiling_db, release_ms=80.0),
        ])
    elif p == "raw_flat":
        plugins.extend([
            HighpassFilter(cutoff_frequency_hz=highpass_hz),
            Limiter(threshold_db=limiter_ceiling_db, release_ms=80.0),
        ])
    else:
        # studio_host
        plugins.extend([
            HighpassFilter(cutoff_frequency_hz=highpass_hz),
            LowShelfFilter(cutoff_frequency_hz=170.0, gain_db=low_shelf_db, q=0.7),
            PeakFilter(cutoff_frequency_hz=3500.0, gain_db=presence_db, q=1.0),
            Compressor(threshold_db=-18.0, ratio=3.2, attack_ms=6.0, release_ms=110.0),
            Limiter(threshold_db=limiter_ceiling_db, release_ms=70.0),
        ])

    return Pedalboard(plugins)


def _process_ffmpeg_fallback(
    input_wav: str,
    output_wav: str,
    preset: str,
    highpass_hz: float,
    low_shelf_db: float,
    presence_db: float,
    limiter_ceiling_db: float,
) -> str:
    p = (preset or "studio_host").lower().strip()
    filters = [f"highpass=f={int(highpass_hz)}"]
    if p == "phone_call":
        filters.extend(["highpass=f=300", "lowpass=f=3400", "acompressor=threshold=-24dB:ratio=5"])
    elif p in ("flashback", "inner_monologue"):
        filters.extend(["lowpass=f=5500", f"lowshelf=f=170:g={low_shelf_db}", "aecho=0.8:0.88:45:0.25"])
    elif p != "raw_flat":
        filters.extend([
            f"lowshelf=f=170:g={low_shelf_db}",
            f"equalizer=f=3500:width_type=q:width=1.0:g={presence_db}",
            "acompressor=threshold=-18dB:ratio=3.2",
        ])
    limit_linear = round(10 ** (limiter_ceiling_db / 20.0), 4)
    filters.append(f"alimiter=limit={limit_linear}")

    cmd = [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-i", input_wav,
        "-af", ",".join(filters),
        "-acodec", "pcm_s16le", "-ar", "48000",
        output_wav,
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
    if proc.returncode != 0:
        raise RuntimeError(f"FFmpeg mastering fallback failed: {proc.stderr.strip()}")
    return output_wav


def _apply_chain_sync(
    input_wav: str,
    output_wav: str,
    preset: str = "studio_host",
    highpass_hz: float = 90.0,
    low_shelf_db: float = 2.5,
    presence_db: float = 3.0,
    limiter_ceiling_db: float = -1.5,
) -> tuple[str, str]:
    os.makedirs(os.path.dirname(os.path.abspath(output_wav)), exist_ok=True)
    if not PEDALBOARD_AVAILABLE:
        _process_ffmpeg_fallback(input_wav, output_wav, preset, highpass_hz, low_shelf_db, presence_db, limiter_ceiling_db)
        return output_wav, "ffmpeg_eq_fallback"

    audio, sr = sf.read(input_wav, dtype="float32", always_2d=True)
    # soundfile returns (samples, channels); pedalboard expects (channels, samples)
    board = _build_pedalboard_plugins(preset, highpass_hz, low_shelf_db, presence_db, limiter_ceiling_db)
    effected = board(audio.T, sample_rate=float(sr))
    sf.write(output_wav, np.clip(effected.T, -1.0, 1.0), int(sr), format="WAV", subtype="PCM_16")
    return output_wav, "pedalboard"


async def process_pedalboard(
    input_wav: str,
    output_wav: str,
    preset: str = "studio_host",
    highpass_hz: float = 90.0,
    low_shelf_db: float = 2.5,
    presence_db: float = 3.0,
    limiter_ceiling_db: float = -1.5,
) -> tuple[str, str]:
    """Process WAV through Spotify Pedalboard EQ, compression, limiter, and scene FX."""
    return await asyncio.to_thread(
        _apply_chain_sync,
        input_wav,
        output_wav,
        preset,
        highpass_hz,
        low_shelf_db,
        presence_db,
        limiter_ceiling_db,
    )
