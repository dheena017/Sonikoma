"""
server/features/audio/voiceover/batch_synthesizer.py
─────────────────────────────────────────────────────────────────────────────
Layer 1 Batch Panel Synthesizer: Generates WAV speech tracks for all comic /
storyboard panels concurrently for Storyboard Editor, Agent, and Series Studio.
─────────────────────────────────────────────────────────────────────────────
"""

import asyncio
from typing import Any, Dict, List, Optional

from features.audio.voiceover.synthesizer import synthesize_speech_track


async def synthesize_batch_panels(
    panels: List[Dict[str, Any]],
    voice: Optional[str] = None,
    engine: Optional[str] = "auto",
    speed: float = 1.0,
    pacing_mode: str = "auto",
    auto_master: bool = True,
    mastering_preset: str = "studio_host",
    generate_dialogue: bool = True,
    generate_narrative: bool = True,
) -> List[Dict[str, Any]]:
    """Synthesize dialogue and/or narrative WAV tracks across panels cleanly."""
    sem = asyncio.Semaphore(3)
    results: List[Dict[str, Any]] = []

    async def _process_panel(p: Dict[str, Any]) -> Dict[str, Any]:
        pid = p.get("id")
        p_voice = p.get("voice") or voice
        p_speed = float(p.get("speed") or speed or 1.0)
        p_emotion = str(p.get("emotion") or "normal")
        dial_text = str(p.get("speech_text") or p.get("dialogue") or "").strip()
        narr_text = str(p.get("narrative") or "").strip()

        out: Dict[str, Any] = {
            "id": pid,
            "audio_url": None,
            "narrative_audio_url": None,
            "duration": 0.0,
            "narrative_duration": 0.0,
            "engine": None,
            "voice": p_voice,
        }

        async with sem:
            if generate_dialogue and dial_text:
                try:
                    d_res = await synthesize_speech_track(
                        text=dial_text,
                        voice=p_voice,
                        engine=engine,
                        speed=p_speed,
                        emotion=p_emotion,
                        pacing_mode=pacing_mode,
                        auto_master=auto_master,
                        mastering_preset=mastering_preset,
                    )
                    out["audio_url"] = d_res["audio_url"]
                    out["duration"] = d_res["duration"]
                    out["engine"] = d_res["engine"]
                    out["voice"] = d_res["voice"]
                except Exception as exc:
                    out["dialogue_error"] = str(exc)

            if generate_narrative and narr_text:
                try:
                    n_res = await synthesize_speech_track(
                        text=narr_text,
                        voice=p_voice,
                        engine=engine,
                        speed=p_speed,
                        emotion=p_emotion,
                        pacing_mode=pacing_mode,
                        auto_master=auto_master,
                        mastering_preset=mastering_preset,
                    )
                    out["narrative_audio_url"] = n_res["audio_url"]
                    out["narrative_duration"] = n_res["duration"]
                    out["engine"] = out["engine"] or n_res["engine"]
                    if not out["audio_url"]:
                        out["duration"] = n_res["duration"]
                except Exception as exc:
                    out["narrative_error"] = str(exc)

        return out

    tasks = [_process_panel(p) for p in panels]
    results = await asyncio.gather(*tasks)
    return list(results)
