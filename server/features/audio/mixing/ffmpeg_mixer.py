"""
server/features/audio/mixing/ffmpeg_mixer.py
─────────────────────────────────────────────────────────────────────────────
Layer 6 Multi-Track Mixer, Auto-Ducking & Format Encoder:
- Volume Hierarchy: Voice (-14 LUFS lead), SFX (-6 to -12 dB), BGM (-18 to -24 dB)
- Auto-Ducking: Single-pass FFmpeg sidechaincompress dipping BGM 6-10 dB on speech
- Loudness: Final -14 LUFS normalization
- Exports: .wav (PCM 16-bit), .aac (192 kbps), .mp3 (192 kbps), .opus (128 kbps)
─────────────────────────────────────────────────────────────────────────────
"""

import asyncio
import os
import subprocess
from typing import Any, Dict, List, Optional

from features.audio.bgm.bgm_library_service import build_bgm_credit
from features.audio.mastering.loudness import measure_loudness
from features.audio.utils.media_paths import (
    allocate_audio_file,
    ensure_pcm_wav,
    resolve_audio_path,
)
from features.audio.utils.waveform import extract_waveform_peaks, probe_audio_info

_EXPORT_CODECS: Dict[str, List[str]] = {
    "wav": ["-acodec", "pcm_s16le", "-ar", "48000", "-ac", "2"],
    "aac": ["-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2"],
    "mp3": ["-c:a", "libmp3lame", "-b:a", "192k", "-ar", "48000", "-ac", "2"],
    "opus": ["-c:a", "libopus", "-b:a", "128k", "-ar", "48000", "-ac", "2"],
}


def _sidechain_params_for_ducking_db(ducking_db: float) -> tuple[float, float]:
    """Compute FFmpeg sidechaincompress threshold and ratio for 6-10 dB ducking."""
    d = max(4.0, min(14.0, float(ducking_db)))
    ratio = round(max(3.0, min(12.0, d * 0.85)), 2)
    threshold = 0.02 if d >= 8.0 else 0.03
    return threshold, ratio


def _run_mix_sync(cmd: List[str]) -> None:
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=180)
    if proc.returncode != 0:
        raise RuntimeError(f"FFmpeg multi-track mix failed: {proc.stderr.strip()}")


async def mix_multitrack_studio(
    voice_source: str,
    sfx_cues: Optional[List[Dict[str, Any]]] = None,
    bgm_source: Optional[str] = None,
    bgm_level_db: float = -20.0,
    ducking_enabled: bool = True,
    ducking_db: float = 8.0,
    normalize_lufs_flag: bool = True,
    target_lufs: float = -14.0,
    export_format: str = "aac",
    bgm_source_tag: Optional[str] = None,
    bgm_title: Optional[str] = None,
) -> Dict[str, Any]:
    """Layer Voiceover + timed SFX + sidechain-ducked BGM via FFmpeg and export."""
    temp_files: List[str] = []
    cues = sfx_cues or []
    fmt = export_format.lower().strip()
    if fmt not in _EXPORT_CODECS:
        fmt = "aac"

    try:
        raw_voice = await resolve_audio_path(voice_source, download_subdir="voice")
        voice_wav = await ensure_pcm_wav(raw_voice, subdir="mixes", sample_rate=48000, channels=2)
        temp_files.append(voice_wav)
        voice_info = await probe_audio_info(voice_wav)
        base_dur = max(1.0, float(voice_info["duration"] or 3.0))

        # Resolve SFX cue WAVs cleanly
        resolved_sfx: List[tuple[str, int, float]] = []
        credits: List[str] = []
        for cue in cues:
            c_url = cue.get("audio_url") or cue.get("url")
            if not c_url:
                continue
            src_sfx = await resolve_audio_path(c_url, download_subdir="sfx")
            sfx_wav = await ensure_pcm_wav(src_sfx, subdir="mixes", sample_rate=48000, channels=2)
            temp_files.append(sfx_wav)
            offset_ms = max(0, int(cue.get("offset_ms") or 0))
            gain_db = max(-24.0, min(0.0, float(cue.get("gain_db") if cue.get("gain_db") is not None else -9.0)))
            resolved_sfx.append((sfx_wav, offset_ms, gain_db))

            lic = str(cue.get("license") or "")
            if "cc-by" in lic.lower() and "no attribution" not in lic.lower():
                author = cue.get("author") or "Freesound Creator"
                name = cue.get("name") or "Sound Effect"
                credits.append(f"SFX: '{name}' by {author} ({lic})")

        # Resolve optional BGM
        bgm_wav: Optional[str] = None
        if bgm_source and bgm_source.strip():
            raw_bgm = await resolve_audio_path(bgm_source, download_subdir="bgm")
            bgm_wav = await ensure_pcm_wav(raw_bgm, subdir="mixes", sample_rate=48000, channels=2)
            temp_files.append(bgm_wav)
            bgm_credit = build_bgm_credit(bgm_source_tag or bgm_source, title=bgm_title)
            if bgm_credit:
                credits.append(bgm_credit)

        # Build FFmpeg inputs & filtergraph
        inputs: List[str] = ["ffmpeg", "-y", "-hide_banner", "-i", voice_wav]
        fc_parts: List[str] = []

        if bgm_wav:
            # Voice triggers sidechain cleanly while remaining untouched for final sum
            if ducking_enabled:
                fc_parts.append("[0:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,asplit=2[voice_main][voice_sc]")
            else:
                fc_parts.append("[0:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo[voice_main]")
        else:
            fc_parts.append("[0:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo[voice_main]")

        bus_labels = ["[voice_main]"]
        next_idx = 1

        # Add SFX cues with exact millisecond delay + dB gain
        for s_idx, (s_path, delay_ms, g_db) in enumerate(resolved_sfx):
            inputs.extend(["-i", s_path])
            lbl = f"[sfx_{s_idx}]"
            fc_parts.append(
                f"[{next_idx}:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,"
                f"adelay={delay_ms}|{delay_ms},volume={g_db:.2f}dB{lbl}"
            )
            bus_labels.append(lbl)
            next_idx += 1

        # Add looped & ducked BGM bed (-18 to -24 dB below lead voice)
        if bgm_wav:
            bgm_idx = next_idx
            inputs.extend(["-stream_loop", "-1", "-t", f"{base_dur:.3f}", "-i", bgm_wav])
            fade_start = max(0.0, base_dur - 0.8)
            fc_parts.append(
                f"[{bgm_idx}:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,"
                f"volume={bgm_level_db:.2f}dB,afade=t=out:st={fade_start:.3f}:d=0.8[bgm_bed]"
            )
            if ducking_enabled:
                thresh, ratio = _sidechain_params_for_ducking_db(ducking_db)
                fc_parts.append(
                    f"[bgm_bed][voice_sc]sidechaincompress=threshold={thresh}:ratio={ratio}:attack=40:release=320:makeup=1[bgm_ducked]"
                )
                bus_labels.append("[bgm_ducked]")
            else:
                bus_labels.append("[bgm_bed]")

        if len(bus_labels) == 1:
            fc_parts.append("[voice_main]anull[mixed_raw]")
        else:
            fc_parts.append(
                f"{''.join(bus_labels)}amix=inputs={len(bus_labels)}:duration=first:normalize=0:dropout_transition=2[mixed_raw]"
            )

        if normalize_lufs_flag:
            fc_parts.append(f"[mixed_raw]loudnorm=I={target_lufs:.1f}:TP=-1.5:LRA=11[out_final]")
        else:
            fc_parts.append("[mixed_raw]alimiter=limit=0.8414[out_final]")

        out_path, out_url = allocate_audio_file("mixes", prefix="studio_mix", ext=fmt)
        cmd = [
            *inputs,
            "-filter_complex", ";".join(fc_parts),
            "-map", "[out_final]",
            "-t", f"{base_dur:.3f}",
            *_EXPORT_CODECS[fmt],
            out_path,
        ]

        await asyncio.to_thread(_run_mix_sync, cmd)

        wave = await extract_waveform_peaks(out_path)
        loudness = await measure_loudness(out_path, target_lufs=target_lufs)
        dedup_credits = list(dict.fromkeys(credits))

        return {
            "success": True,
            "audio_url": out_url,
            "url": out_url,
            "file_path": out_path,
            "format": fmt,
            "duration": wave["duration"],
            "peaks": wave["peaks"],
            "loudness": loudness,
            "ducking_enabled": bool(ducking_enabled and bgm_wav is not None),
            "ducking_db": ducking_db if bgm_wav else 0.0,
            "attributions": dedup_credits,
            "attribution_text": "\n".join(dedup_credits),
        }
    finally:
        for tf in temp_files:
            if os.path.exists(tf):
                try:
                    os.remove(tf)
                except OSError:
                    pass
