"""
server/features/audio/mastering/loudness.py
─────────────────────────────────────────────────────────────────────────────
Layer 3 Loudness Normalization (-14 LUFS / -1.5 dB True Peak) via FFmpeg.
─────────────────────────────────────────────────────────────────────────────
"""

import asyncio
import json
import os
import re
import subprocess
from typing import Any, Dict


def _parse_loudnorm_json(stderr_text: str) -> Dict[str, Any]:
    matches = re.findall(r"\{[^{}]*\"input_i\"[^{}]*\}", stderr_text, re.DOTALL)
    if not matches:
        return {}
    try:
        return json.loads(matches[-1])
    except Exception:
        return {}


def _measure_sync(audio_path: str, target_lufs: float = -14.0, true_peak_db: float = -1.5) -> Dict[str, Any]:
    cmd = [
        "ffmpeg", "-hide_banner", "-i", audio_path,
        "-af", f"loudnorm=I={target_lufs}:TP={true_peak_db}:LRA=11:print_format=json",
        "-f", "null", "-",
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
    stats = _parse_loudnorm_json(proc.stderr or "")
    return {
        "input_lufs": _safe_float(stats.get("input_i")),
        "input_tp_db": _safe_float(stats.get("input_tp")),
        "input_lra": _safe_float(stats.get("input_lra")),
    }


def _safe_float(val: Any, default: float = -24.0) -> float:
    try:
        f = float(val)
        return round(f, 2) if f == f and abs(f) < 99.0 else default
    except Exception:
        return default


def _normalize_sync(
    input_path: str,
    output_wav: str,
    target_lufs: float = -14.0,
    true_peak_db: float = -1.5,
) -> Dict[str, Any]:
    os.makedirs(os.path.dirname(os.path.abspath(output_wav)), exist_ok=True)
    # Pass 1: EBU R128 loudness stats
    pass1_cmd = [
        "ffmpeg", "-hide_banner", "-i", input_path,
        "-af", f"loudnorm=I={target_lufs}:TP={true_peak_db}:LRA=11:print_format=json",
        "-f", "null", "-",
    ]
    p1 = subprocess.run(pass1_cmd, capture_output=True, text=True, timeout=60)
    stats = _parse_loudnorm_json(p1.stderr or "")

    in_i = stats.get("input_i", "-24.0")
    in_tp = stats.get("input_tp", "-2.0")
    in_lra = stats.get("input_lra", "7.0")
    in_thresh = stats.get("input_thresh", "-34.0")
    offset = stats.get("target_offset", "0.0")

    linear_ok = all(
        str(x).lstrip("-+").replace(".", "", 1).isdigit()
        for x in (in_i, in_tp, in_lra, in_thresh, offset)
    )

    if linear_ok:
        af = (
            f"loudnorm=I={target_lufs}:TP={true_peak_db}:LRA=11:"
            f"measured_I={in_i}:measured_TP={in_tp}:measured_LRA={in_lra}:"
            f"measured_thresh={in_thresh}:offset={offset}:linear=true:print_format=json"
        )
    else:
        af = f"loudnorm=I={target_lufs}:TP={true_peak_db}:LRA=11:print_format=json"

    pass2_cmd = [
        "ffmpeg", "-y", "-hide_banner",
        "-i", input_path,
        "-af", af,
        "-acodec", "pcm_s16le", "-ar", "48000",
        output_wav,
    ]
    p2 = subprocess.run(pass2_cmd, capture_output=True, text=True, timeout=60)
    if p2.returncode != 0:
        raise RuntimeError(f"FFmpeg loudnorm normalization failed: {p2.stderr.strip()}")

    post_stats = _parse_loudnorm_json(p2.stderr or "")
    return {
        "input_lufs": _safe_float(in_i),
        "input_tp_db": _safe_float(in_tp),
        "output_lufs": _safe_float(post_stats.get("output_i"), default=target_lufs),
        "output_tp_db": _safe_float(post_stats.get("output_tp"), default=true_peak_db),
        "target_lufs": round(target_lufs, 2),
        "true_peak_db": round(true_peak_db, 2),
    }


async def measure_loudness(audio_path: str, target_lufs: float = -14.0) -> Dict[str, Any]:
    return await asyncio.to_thread(_measure_sync, audio_path, target_lufs)


async def normalize_lufs(
    input_path: str,
    output_wav: str,
    target_lufs: float = -14.0,
    true_peak_db: float = -1.5,
) -> Dict[str, Any]:
    return await asyncio.to_thread(_normalize_sync, input_path, output_wav, target_lufs, true_peak_db)
