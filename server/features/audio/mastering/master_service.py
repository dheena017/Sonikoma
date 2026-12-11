"""
server/features/audio/mastering/master_service.py
─────────────────────────────────────────────────────────────────────────────
Unified Layer 3 Studio Mastering pipeline:
Input Audio -> PCM WAV -> Denoise (DeepFilterNet3 / afftdn)
            -> Pedalboard (EQ, Compression, Scene FX, Limiter)
            -> FFmpeg Loudness Normalization (-14 LUFS).
─────────────────────────────────────────────────────────────────────────────
"""

import os
from typing import Any, Dict

from features.audio.mastering.denoiser import denoise_wav
from features.audio.mastering.loudness import measure_loudness, normalize_lufs
from features.audio.mastering.pedalboard_chain import MASTERING_PRESETS, process_pedalboard
from features.audio.utils.media_paths import (
    allocate_audio_file,
    ensure_pcm_wav,
    path_to_media_url,
    resolve_audio_path,
)
from features.audio.utils.waveform import extract_waveform_peaks


async def master_audio_track(
    audio_source: str,
    preset: str = "studio_host",
    denoise: bool = True,
    highpass_hz: float = 90.0,
    low_shelf_db: float = 2.5,
    presence_db: float = 3.0,
    limiter_ceiling_db: float = -1.5,
    target_lufs: float = -14.0,
    normalize_loudness_flag: bool = True,
) -> Dict[str, Any]:
    """Run full Layer 3 Cleanup & Mastering pipeline outputting broadcast WAV."""
    local_src = await resolve_audio_path(audio_source, download_subdir="voice")
    working_wav = await ensure_pcm_wav(local_src, subdir="mastered", sample_rate=48000, channels=1)
    temp_files = [working_wav] if working_wav != local_src else []

    denoise_engine = "bypassed"
    if denoise:
        denoised_wav, _ = allocate_audio_file("mastered", prefix="denoise", ext="wav")
        _, denoise_engine = await denoise_wav(working_wav, denoised_wav)
        working_wav = denoised_wav
        temp_files.append(denoised_wav)

    pb_wav, _ = allocate_audio_file("mastered", prefix="pb", ext="wav")
    _, chain_engine = await process_pedalboard(
        working_wav,
        pb_wav,
        preset=preset,
        highpass_hz=highpass_hz,
        low_shelf_db=low_shelf_db,
        presence_db=presence_db,
        limiter_ceiling_db=limiter_ceiling_db,
    )
    temp_files.append(pb_wav)

    final_wav, final_url = allocate_audio_file("mastered", prefix=f"master_{preset}", ext="wav")
    if normalize_loudness_flag:
        loudness_stats = await normalize_lufs(
            pb_wav,
            final_wav,
            target_lufs=target_lufs,
            true_peak_db=limiter_ceiling_db,
        )
    else:
        os.replace(pb_wav, final_wav)
        if pb_wav in temp_files:
            temp_files.remove(pb_wav)
        loudness_stats = await measure_loudness(final_wav, target_lufs=target_lufs)
        loudness_stats.setdefault("output_lufs", loudness_stats.get("input_lufs", -14.0))
        loudness_stats.setdefault("target_lufs", target_lufs)

    for tf in temp_files:
        if tf != final_wav and os.path.exists(tf):
            try:
                os.remove(tf)
            except OSError:
                pass

    wave = await extract_waveform_peaks(final_wav)
    return {
        "success": True,
        "audio_url": final_url,
        "file_path": final_wav,
        "format": "wav",
        "preset": preset,
        "denoise_engine": denoise_engine,
        "mastering_engine": chain_engine,
        "loudness": loudness_stats,
        "duration": wave["duration"],
        "peaks": wave["peaks"],
        "url": path_to_media_url(final_wav),
    }


def list_mastering_presets() -> list[dict[str, Any]]:
    return MASTERING_PRESETS
