"""
server/features/audio/mastering/denoiser.py
─────────────────────────────────────────────────────────────────────────────
Layer 3 Denoising: Strips hiss, fan noise, and AI synthesis artifacts prior
to EQ/compression using DeepFilterNet3 when installed, or FFmpeg afftdn.
─────────────────────────────────────────────────────────────────────────────
"""

import asyncio
import importlib.util
import logging
import subprocess
from typing import Tuple

logger = logging.getLogger("sonikoma.features.audio.mastering.denoiser")

DEEPFILTER_AVAILABLE = (
    importlib.util.find_spec("df") is not None
    or importlib.util.find_spec("deepfilter_slim") is not None
)


def _denoise_sync(input_wav: str, output_wav: str) -> Tuple[str, str]:
    # 1. Prefer DeepFilterNet3 when installed
    if importlib.util.find_spec("df") is not None:
        try:
            from df.enhance import enhance, init_df, load_audio, save_audio  # type: ignore
            model, df_state, _ = init_df()
            audio, _ = load_audio(input_wav, sr=df_state.sr())
            enhanced = enhance(model, df_state, audio)
            save_audio(output_wav, enhanced, df_state.sr())
            return output_wav, "deepfilternet3"
        except Exception as exc:
            logger.warning(f"[Denoiser] DeepFilterNet3 execution failed, using FFmpeg afftdn fallback: {exc}")

    # 2. Fast CPU spectral denoise fallback via FFmpeg afftdn + highpass guard
    cmd = [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-i", input_wav,
        "-af", "afftdn=nf=-25:tn=1",
        "-acodec", "pcm_s16le",
        output_wav,
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
    if proc.returncode != 0:
        raise RuntimeError(f"FFmpeg afftdn denoising failed: {proc.stderr.strip()}")
    return output_wav, "ffmpeg_afftdn"


async def denoise_wav(input_wav: str, output_wav: str) -> Tuple[str, str]:
    """Run DeepFilterNet3 (or FFmpeg afftdn fallback) cleanly in a worker thread."""
    return await asyncio.to_thread(_denoise_sync, input_wav, output_wav)
