"""
backend/app/providers/librosa/engine.py
─────────────────────────────────────────────────────────────────────────────
Audio feature extraction and acoustic analysis engine using Librosa.
─────────────────────────────────────────────────────────────────────────────
"""

import logging
import asyncio
from typing import Tuple, Optional, Dict, Any, List, cast
import numpy as np

from ai_engine.providers.librosa.types import AudioFeatures, SilenceSegment, EnergySegment

try:
    import librosa
    import soundfile as sf
    LIBROSA_AVAILABLE = True
except ImportError:
    librosa = None
    sf = None
    LIBROSA_AVAILABLE = False

logger = logging.getLogger("sonikoma.providers.librosa.engine")


class LibrosaEngine:
    def __init__(self, sr: int = 22050):
        if not LIBROSA_AVAILABLE:
            raise RuntimeError(
                "librosa and soundfile required. Install with: pip install librosa soundfile"
            )

        self.sr = sr
        self.hop_length = 512
        self.n_fft = 2048

    async def load_audio(self, audio_path: str, duration: Optional[float] = None) -> Tuple[np.ndarray, int]:
        if librosa is None:
            raise RuntimeError("librosa is not available")
        try:
            y, sr = await asyncio.to_thread(
                librosa.load, audio_path,
                sr=self.sr,
                duration=duration,
                mono=True
            )
            logger.info(f"✓ Loaded audio: {len(y)} samples, {sr}Hz, duration={len(y)/sr:.2f}s")
            return y, int(sr)
        except Exception as e:
            logger.error(f"Failed to load audio: {e}")
            raise

    def _compute_energy(self, y: np.ndarray) -> np.ndarray:
        if librosa is None:
            raise RuntimeError("librosa is not available")
        S = librosa.feature.melspectrogram(y=y, sr=self.sr, n_fft=self.n_fft, hop_length=self.hop_length)
        return np.mean(S, axis=0)

    async def extract_all_features(self, audio_path: str) -> AudioFeatures:
        if librosa is None:
            raise RuntimeError("librosa is not available")
        y, sr = await self.load_audio(audio_path)
        energy = self._compute_energy(y)
        mfcc = librosa.feature.mfcc(y=y, sr=sr, hop_length=self.hop_length)
        spectral_centroid = librosa.feature.spectral_centroid(y=y, sr=sr, hop_length=self.hop_length)
        spectral_bandwidth = librosa.feature.spectral_bandwidth(y=y, sr=sr, hop_length=self.hop_length)
        spectral_rolloff = librosa.feature.spectral_rolloff(y=y, sr=sr, hop_length=self.hop_length)
        zero_crossing_rate = librosa.feature.zero_crossing_rate(y=y, hop_length=self.hop_length)
        chroma = librosa.feature.chroma_stft(y=y, sr=sr, hop_length=self.hop_length)
        tempo, beats = librosa.beat.beat_track(y=y, sr=sr, hop_length=self.hop_length)
        beat_times = librosa.frames_to_time(beats, sr=sr, hop_length=self.hop_length)

        return AudioFeatures(
            duration=len(y) / sr,
            sample_rate=sr,
            energy=energy,
            mfcc=mfcc,
            spectral_centroid=spectral_centroid,
            spectral_bandwidth=spectral_bandwidth,
            spectral_rolloff=spectral_rolloff,
            zero_crossing_rate=zero_crossing_rate,
            chroma=chroma,
            tempo=float(cast(Any, tempo) if np.isscalar(tempo) else cast(Any, tempo)[0]),
            beats=beat_times,
        )

    async def detect_silence(self, audio_path: str, threshold_db: float = -40, min_duration: float = 0.5) -> List[SilenceSegment]:
        y, sr = await self.load_audio(audio_path)
        if librosa is None or len(y) == 0:
            return []
        intervals = librosa.effects.split(y, top_db=abs(threshold_db))
        total_dur = len(y) / float(sr)
        silences: List[SilenceSegment] = []
        cursor = 0.0
        for s_idx, e_idx in intervals:
            s_sec = s_idx / float(sr)
            if s_sec - cursor >= min_duration:
                silences.append(SilenceSegment(start_time=round(cursor, 3), end_time=round(s_sec, 3), duration=round(s_sec - cursor, 3)))
            cursor = e_idx / float(sr)
        if total_dur - cursor >= min_duration:
            silences.append(SilenceSegment(start_time=round(cursor, 3), end_time=round(total_dur, 3), duration=round(total_dur - cursor, 3)))
        return silences

    async def segment_by_energy(self, audio_path: str, num_segments: int = 10, energy_threshold: Optional[float] = None) -> List[EnergySegment]:
        y, sr = await self.load_audio(audio_path)
        if len(y) == 0:
            return []
        chunk_count = max(1, int(num_segments))
        step = max(1, len(y) // chunk_count)
        thresh = energy_threshold if energy_threshold is not None else float(np.mean(np.abs(y))) * 1.2
        out: List[EnergySegment] = []
        for idx in range(chunk_count):
            start_i = idx * step
            end_i = len(y) if idx == chunk_count - 1 else min(len(y), (idx + 1) * step)
            seg = y[start_i:end_i]
            if len(seg) == 0:
                continue
            rms = float(np.sqrt(np.mean(seg ** 2)))
            st = start_i / float(sr)
            et = end_i / float(sr)
            out.append(EnergySegment(start_time=round(st, 3), end_time=round(et, 3), duration=round(et - st, 3), avg_energy=round(rms, 6), is_peak=rms >= thresh))
        return out

    async def extract_summary_stats(self, audio_path: str) -> Dict[str, Any]:
        y, sr = await self.load_audio(audio_path)
        dur = round(len(y) / float(sr), 3) if sr else 0.0
        rms = float(np.sqrt(np.mean(y ** 2))) if len(y) else 0.0
        peak = float(np.max(np.abs(y))) if len(y) else 0.0
        return {"duration": dur, "sample_rate": sr, "rms": round(rms, 6), "peak": round(peak, 6)}

    async def save_audio_segment(self, audio_path: str, start_time: float, end_time: float, output_path: str) -> str:
        if sf is None:
            raise RuntimeError("soundfile is not available")
        y, sr = await self.load_audio(audio_path)
        s_idx = max(0, int(start_time * sr))
        e_idx = min(len(y), int(end_time * sr))
        sf.write(output_path, y[s_idx:e_idx], sr, format="WAV", subtype="PCM_16")
        return output_path


_librosa_instance: Optional[LibrosaEngine] = None


def get_librosa_engine(sr: int = 22050) -> LibrosaEngine:
    if not LIBROSA_AVAILABLE:
        raise ImportError(
            "librosa and soundfile required. Install with: pip install librosa soundfile"
        )
    global _librosa_instance
    if _librosa_instance is None:
        _librosa_instance = LibrosaEngine(sr=sr)
    return _librosa_instance
