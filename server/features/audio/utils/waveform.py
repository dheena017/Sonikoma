"""
server/features/audio/utils/waveform.py
─────────────────────────────────────────────────────────────────────────────
Acoustic probing, RMS waveform peak extraction (64-bar visualizers), and
pause/beat onset detection using SoundFile, NumPy, and FFmpeg/FFprobe.
─────────────────────────────────────────────────────────────────────────────
"""

import asyncio
import json
import subprocess
from typing import Any, Dict, List

import numpy as np
import soundfile as sf


def _probe_sync(audio_path: str) -> Dict[str, Any]:
    try:
        info = sf.info(audio_path)
        return {
            "duration": round(float(info.duration), 3),
            "sample_rate": int(info.samplerate),
            "channels": int(info.channels),
            "format": str(info.format),
        }
    except Exception:
        cmd = [
            "ffprobe", "-v", "error", "-show_entries",
            "format=duration:stream=sample_rate,channels,codec_name",
            "-of", "json", audio_path,
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=15)
        if proc.returncode != 0:
            return {"duration": 0.0, "sample_rate": 48000, "channels": 1, "format": "unknown"}
        data = json.loads(proc.stdout or "{}")
        fmt = data.get("format", {})
        streams = data.get("streams", [{}])
        st = next((s for s in streams if s.get("sample_rate")), streams[0] if streams else {})
        return {
            "duration": round(float(fmt.get("duration") or 0.0), 3),
            "sample_rate": int(st.get("sample_rate") or 48000),
            "channels": int(st.get("channels") or 1),
            "format": str(st.get("codec_name") or "unknown"),
        }


def _load_mono_pcm_sync(audio_path: str, target_sr: int = 16000) -> tuple[np.ndarray, int]:
    try:
        data, sr = sf.read(audio_path, dtype="float32", always_2d=True)
        mono = np.mean(data, axis=1)
        return mono, int(sr)
    except Exception:
        cmd = [
            "ffmpeg", "-v", "error", "-i", audio_path,
            "-f", "f32le", "-acodec", "pcm_f32le", "-ac", "1", "-ar", str(target_sr), "pipe:1",
        ]
        proc = subprocess.run(cmd, capture_output=True, timeout=30)
        if proc.returncode != 0 or not proc.stdout:
            return np.zeros(0, dtype=np.float32), target_sr
        return np.frombuffer(proc.stdout, dtype=np.float32), target_sr


def _peaks_sync(audio_path: str, num_bars: int = 64) -> Dict[str, Any]:
    mono, sr = _load_mono_pcm_sync(audio_path)
    duration = round(len(mono) / float(sr), 3) if sr and len(mono) else 0.0
    bars = max(8, int(num_bars))
    if len(mono) == 0:
        return {"duration": 0.0, "sample_rate": sr, "peaks": [0.05] * bars}

    step = max(1, len(mono) // bars)
    peaks: List[float] = []
    for i in range(bars):
        start = i * step
        end = len(mono) if i == bars - 1 else min(len(mono), (i + 1) * step)
        chunk = mono[start:end]
        rms = float(np.sqrt(np.mean(chunk ** 2))) if len(chunk) else 0.0
        peaks.append(rms)

    max_rms = max(peaks) if peaks else 1.0
    norm_factor = max(max_rms, 1e-5)
    normalized = [round(min(1.0, max(0.03, p / norm_factor)), 3) for p in peaks]
    return {"duration": duration, "sample_rate": sr, "peaks": normalized}


async def probe_audio_info(audio_path: str) -> Dict[str, Any]:
    return await asyncio.to_thread(_probe_sync, audio_path)


async def extract_waveform_peaks(audio_path: str, num_bars: int = 64) -> Dict[str, Any]:
    return await asyncio.to_thread(_peaks_sync, audio_path, num_bars)
