"""
server/features/audio/voiceover/synthesizer.py
─────────────────────────────────────────────────────────────────────────────
Layer 1 Voiceover Synthesizer:
Routes English/supported narration to Kokoro-82M (int8 CPU) or Tamil/fallback
to Edge-TTS, emits 48 kHz PCM WAV intermediates, and optionally invokes
Layer 2 programmatic pacing and Layer 3 studio mastering.
─────────────────────────────────────────────────────────────────────────────
"""

import os
from typing import Any, Dict, Optional

from ai_engine.providers.edge_tts import EDGE_TTS_AVAILABLE, EdgeTTSClient
from ai_engine.providers.kokoro import KokoroClient
from features.audio.acting.pacing_engine import apply_programmatic_pacing
from features.audio.mastering.master_service import master_audio_track
from features.audio.utils.media_paths import (
    allocate_audio_file,
    ensure_pcm_wav,
    path_to_media_url,
)
from features.audio.utils.text_sanitizer import clean_spoken_text
from features.audio.utils.waveform import extract_waveform_peaks
from features.audio.voiceover.voice_catalog import resolve_voice_and_engine


async def _synthesize_raw_segment(
    clean_text: str,
    resolved_engine: str,
    resolved_voice: str,
    speed: float = 1.0,
) -> str:
    """Synthesize a single clean text utterance into a disk audio file."""
    if resolved_engine == "kokoro":
        raw_wav, _ = allocate_audio_file("voice", prefix="kokoro", ext="wav")
        await KokoroClient.synthesize(
            text=clean_text,
            voice=resolved_voice,
            speed=speed,
            output_path=raw_wav,
        )
        return raw_wav

    if not EDGE_TTS_AVAILABLE:
        raise RuntimeError("Neither Kokoro-82M int8 models nor edge-tts is available.")

    rate_pct = f"{round((max(0.5, min(2.0, speed)) - 1.0) * 100):+d}%"
    tmp_mp3, _ = allocate_audio_file("previews", prefix="edge", ext="mp3")
    await EdgeTTSClient.synthesize(
        text=clean_text,
        voice=resolved_voice,
        output_path=tmp_mp3,
        rate=rate_pct,
    )
    pcm_wav = await ensure_pcm_wav(tmp_mp3, subdir="voice", sample_rate=48000, channels=1)
    try:
        os.remove(tmp_mp3)
    except OSError:
        pass
    return pcm_wav


async def synthesize_speech_track(
    text: str,
    voice: Optional[str] = None,
    engine: Optional[str] = "auto",
    language: Optional[str] = None,
    speed: float = 1.0,
    emotion: str = "normal",
    pacing_mode: str = "auto",
    reveal_pause_sec: float = 0.65,
    auto_master: bool = False,
    mastering_preset: str = "studio_host",
    denoise: bool = False,
    output_path: Optional[str] = None,
) -> Dict[str, Any]:
    """Synthesize WAV speech via Layer 1 + optional Layer 2 pacing + Layer 3 mastering."""
    if not text or not text.strip():
        raise ValueError("Dialogue or narration text cannot be empty.")

    resolved_engine, resolved_voice = resolve_voice_and_engine(
        voice=voice,
        engine=engine,
        language=language,
    )

    beats: list[dict[str, Any]] = []
    if pacing_mode == "auto" and ("[" in text or "..." in text or (emotion and emotion != "normal")):
        paced = await apply_programmatic_pacing(
            script_text=text,
            synth_beat_fn=lambda beat_txt, beat_spd: _synthesize_raw_segment(
                beat_txt, resolved_engine, resolved_voice, beat_spd * speed
            ),
            default_emotion=emotion,
            reveal_pause_sec=reveal_pause_sec,
            output_wav=output_path,
        )
        wav_path = paced["file_path"]
        audio_url = path_to_media_url(wav_path)
        beats = paced["beats"]
    else:
        clean = clean_spoken_text(text)
        if not clean:
            raise ValueError("Text contains no speakable words after cleaning markup.")
        wav_path = await _synthesize_raw_segment(clean, resolved_engine, resolved_voice, speed)
        if output_path and output_path != wav_path:
            os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
            os.replace(wav_path, output_path)
            wav_path = output_path
        else:
            # Ensure standardized 48kHz WAV intermediate
            std_wav = await ensure_pcm_wav(wav_path, subdir="voice", sample_rate=48000, channels=1)
            if std_wav != wav_path and os.path.exists(wav_path):
                try:
                    os.remove(wav_path)
                except OSError:
                    pass
            wav_path = std_wav
        audio_url = path_to_media_url(wav_path)

    mastered_info: Optional[Dict[str, Any]] = None
    if auto_master:
        mastered_info = await master_audio_track(
            audio_source=wav_path,
            preset=mastering_preset,
            denoise=denoise,
            normalize_loudness_flag=True,
        )
        wav_path = mastered_info["file_path"]
        audio_url = mastered_info["audio_url"]

    wave = await extract_waveform_peaks(wav_path)
    return {
        "success": True,
        "engine": resolved_engine,
        "voice": resolved_voice,
        "format": "wav",
        "audio_url": audio_url,
        "url": audio_url,
        "file_path": wav_path,
        "duration": wave["duration"],
        "peaks": wave["peaks"],
        "beats": beats,
        "mastered": bool(auto_master),
        "loudness": mastered_info.get("loudness") if mastered_info else None,
    }


async def preview_studio_voice(
    voice: str = "af_heart",
    engine: Optional[str] = "auto",
    text: Optional[str] = None,
) -> Dict[str, Any]:
    sample = text or "Welcome to Sonikoma's commercial-safe 6-layer audio production studio."
    res = await synthesize_speech_track(
        text=sample,
        voice=voice,
        engine=engine,
        pacing_mode="none",
        auto_master=False,
    )
    return {
        "success": True,
        "engine": res["engine"],
        "voice": res["voice"],
        "preview_url": res["audio_url"],
        "duration": res["duration"],
        "peaks": res["peaks"],
    }
