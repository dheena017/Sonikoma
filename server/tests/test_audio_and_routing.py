"""End-to-end tests for the 6-Layer Audio Studio & Single-Model AI Routing."""

import io
import os
import sys
from pathlib import Path
from unittest.mock import AsyncMock, patch

import numpy as np
import pytest
import soundfile as sf
from fastapi.testclient import TestClient

SERVER_ROOT = Path(__file__).resolve().parents[1]
if str(SERVER_ROOT) not in sys.path:
    sys.path.insert(0, str(SERVER_ROOT))

import main  # noqa: E402
from ai_engine.core.orchestrator import AIOrchestrator  # noqa: E402
from features.audio.acting.pacing_engine import apply_programmatic_pacing  # noqa: E402
from features.audio.bgm.bgm_library_service import _load_bgm_index, _save_bgm_index  # noqa: E402
from features.audio.mastering.master_service import master_audio_track  # noqa: E402
from features.audio.mixing.ffmpeg_mixer import mix_multitrack_studio  # noqa: E402
from features.audio.sfx.sfx_catalog_service import _load_index, _save_index, generate_procedural_sfx  # noqa: E402
from features.audio.settings.studio_settings_service import get_studio_settings, update_studio_settings  # noqa: E402


def _make_sine_wav(path: Path, freq: float = 220.0, duration_sec: float = 1.6, sr: int = 48000, amp: float = 0.25) -> str:
    t = np.linspace(0.0, duration_sec, int(sr * duration_sec), endpoint=False, dtype=np.float32)
    env = np.sin(np.pi * t / duration_sec)
    wave = (amp * np.sin(2.0 * np.pi * freq * t) * env).astype(np.float32)
    sf.write(str(path), wave, sr, format="WAV", subtype="PCM_16")
    return str(path)


@pytest.fixture()
def temp_audio_cleanup():
    created_files: list[str] = []
    sfx_before = _load_index()
    bgm_before = _load_bgm_index()
    yield created_files
    _save_index(sfx_before)
    _save_bgm_index(bgm_before)
    for fpath in created_files:
        if fpath and os.path.isfile(fpath):
            try:
                os.remove(fpath)
            except OSError:
                pass


def test_single_model_routing_has_no_tiers():
    assert not hasattr(AIOrchestrator, "FALLBACK_POLICY")
    assert not hasattr(AIOrchestrator, "_tier_cooldowns")
    routes = AIOrchestrator.get_all_task_models()
    assert "panel_analysis" in routes
    assert "speech_synthesis" in routes
    assert "audio_mastering" in routes
    for task_key, model_id in routes.items():
        assert isinstance(task_key, str) and task_key
        assert isinstance(model_id, str) and model_id


def test_api_routing_persistence_and_audio_status():
    with TestClient(main.app) as client:
        status_resp = client.get("/api/v1/audio/status")
        assert status_resp.status_code == 200
        status_data = status_resp.json()
        assert status_data["success"] is True
        layers = status_data["layers"]
        assert "layer_1_voiceover" in layers
        assert "layer_2_acting" in layers
        assert "layer_3_mastering" in layers
        assert "layer_4_sfx" in layers
        assert "layer_5_bgm" in layers
        assert "layer_6_mixing" in layers
        assert layers["layer_3_mastering"]["pedalboard_ready"] is True
        assert layers["layer_6_mixing"]["ffmpeg_ready"] is True

        voices_resp = client.get("/api/v1/audio/voices")
        assert voices_resp.status_code == 200
        voices = voices_resp.json()["voices"]
        ids = {v["id"] for v in voices}
        assert "af_heart" in ids
        assert "ta-IN-PallaviNeural" in ids

        initial_routing = client.get("/api/v1/ai/routing")
        assert initial_routing.status_code == 200
        orig_routes = dict(initial_routing.json()["routing"])
        assert "panel_analysis" in orig_routes
        assert "speech_synthesis" in orig_routes

        try:
            put_resp = client.put(
                "/api/v1/ai/routing",
                json={
                    "routing": {
                        "panel_analysis": "gemini-2.5-flash",
                        "speech_synthesis": "kokoro-82m-int8",
                    }
                },
            )
            assert put_resp.status_code == 200
            saved = put_resp.json()
            assert saved["success"] is True
            by_task = saved["routing"]
            assert by_task["panel_analysis"] == "gemini-2.5-flash"
            assert by_task["speech_synthesis"] == "kokoro-82m-int8"
        finally:
            client.put("/api/v1/ai/routing", json={"routing": orig_routes})


@pytest.mark.asyncio
async def test_layer2_programmatic_pacing_and_reveal_pause(tmp_path, temp_audio_cleanup):
    counter = 0

    async def fake_synth_beat(text: str, speed: float) -> str:
        nonlocal counter
        counter += 1
        out = tmp_path / f"beat_{counter}.wav"
        return _make_sine_wav(out, freq=240.0 + counter * 20, duration_sec=0.45)

    out_wav = str(tmp_path / "paced_combined.wav")
    result = await apply_programmatic_pacing(
        script_text="[tension] He stepped into the vault. [reveal] The sword was gone. [fight] Strike now!",
        synth_beat_fn=fake_synth_beat,
        reveal_pause_sec=0.65,
        tension_speed=0.88,
        fight_speed=1.08,
        output_wav=out_wav,
    )
    assert os.path.isfile(out_wav)
    assert len(result["beats"]) == 3
    assert result["beats"][0]["emotion"] == "tension"
    assert abs(result["beats"][0]["speed"] - 0.88) < 0.01
    assert result["beats"][1]["pause_before_sec"] >= 0.6
    assert abs(result["beats"][2]["speed"] - 1.08) < 0.01
    # 3 beats + >= 0.65s reveal silence
    assert result["duration"] >= 1.7


@pytest.mark.asyncio
async def test_layer3_pedalboard_mastering_and_presets(tmp_path, temp_audio_cleanup):
    raw_wav = _make_sine_wav(tmp_path / "voice_raw.wav", freq=260.0, duration_sec=1.8, amp=0.18)

    for preset in ("studio_host", "phone_call", "flashback", "inner_monologue", "raw_flat"):
        res = await master_audio_track(
            audio_source=raw_wav,
            preset=preset,
            denoise=(preset == "studio_host"),
            target_lufs=-14.0,
            normalize_loudness_flag=(preset == "studio_host"),
        )
        created = res.get("file_path")
        if created:
            temp_audio_cleanup.append(created)
        assert res["success"] is True
        assert res["preset"] == preset
        assert os.path.isfile(created)
        assert res["duration"] > 1.0
        if preset == "studio_host":
            out_lufs = float(res["loudness"]["output_lufs"])
            assert -18.0 <= out_lufs <= -10.0


@pytest.mark.asyncio
async def test_layers4_to_6_sfx_bgm_sidechain_mix_and_exports(tmp_path, temp_audio_cleanup):
    # Layer 4: Procedural CPU SFX
    sfx_entry = await generate_procedural_sfx(prompt="Heavy sword blade clash", preset="sword_clash", duration_sec=1.2)
    temp_audio_cleanup.append(sfx_entry["file_path"])
    assert os.path.isfile(sfx_entry["file_path"])
    assert "CC0" in sfx_entry["license"]

    # Layer 5: Upload BGM tagged with ElevenMusic to verify automatic commercial credit
    bgm_raw = _make_sine_wav(tmp_path / "bgm_loop.wav", freq=110.0, duration_sec=2.5, amp=0.3)
    buf = io.BytesIO(Path(bgm_raw).read_bytes())

    with TestClient(main.app) as client:
        upload_resp = client.post(
            "/api/v1/audio/bgm/upload",
            files={"file": ("epic_theme.wav", buf, "audio/wav")},
            data={"title": "Crimson Eclipse", "source": "elevenmusic", "mood": "epic"},
        )
        assert upload_resp.status_code == 200
        bgm_entry = upload_resp.json()["item"]
        temp_audio_cleanup.append(bgm_entry["file_path"])
        assert bgm_entry["credit_text"] == "Music: Made with ElevenMusic"

        # Layer 1-3 mocked voice synth API -> check waveform sync & credits
        voice_wav = _make_sine_wav(tmp_path / "lead_voice.wav", freq=220.0, duration_sec=2.2, amp=0.35)

        for fmt in ("aac", "wav", "mp3", "opus"):
            mix_res = await mix_multitrack_studio(
                voice_source=voice_wav,
                sfx_cues=[
                    {
                        "audio_url": sfx_entry["audio_url"],
                        "offset_ms": 250,
                        "gain_db": -9.0,
                        "name": sfx_entry["name"],
                        "license": sfx_entry["license"],
                    }
                ],
                bgm_source=bgm_entry["audio_url"],
                bgm_level_db=-20.0,
                ducking_enabled=True,
                ducking_db=8.0,
                normalize_lufs_flag=True,
                target_lufs=-14.0,
                export_format=fmt,
                bgm_source_tag="elevenmusic",
                bgm_title="Crimson Eclipse",
            )
            temp_audio_cleanup.append(mix_res["file_path"])
            assert mix_res["success"] is True
            assert mix_res["format"] == fmt
            assert os.path.isfile(mix_res["file_path"])
            assert os.path.getsize(mix_res["file_path"]) > 512
            assert "Music: Made with ElevenMusic" in mix_res["attribution_text"]

        # Layer 6 waveform timing (non-Whisper)
        sync_resp = client.post(
            "/api/v1/audio/sync/waveform-timing",
            json={
                "panel_id": "p1",
                "audio_url": voice_wav,
                "dialogue_lines": ["First dramatic line.", "Second final reveal!"],
            },
        )
        assert sync_resp.status_code == 200
        sync_data = sync_resp.json()
        assert sync_data["success"] is True
        assert sync_data["method"] == "rms_waveform_proportional"
        assert len(sync_data["dialogue_map"]) == 2
        assert len(sync_data["audio_peaks"]) > 0

        # Settings round-trip check
        before_settings = get_studio_settings()
        try:
            put_set = client.put(
                "/api/v1/audio/settings",
                json={**before_settings.model_dump(), "mastering_preset": "studio_host", "ducking_db": 9.0},
            )
            assert put_set.status_code == 200
            assert put_set.json()["settings"]["ducking_db"] == 9.0
        finally:
            update_studio_settings(before_settings)

        # Mock synthesize endpoint to test API contract cleanly without network
        fake_wav = _make_sine_wav(tmp_path / "synth_mock.wav", freq=280.0, duration_sec=1.4)
        with patch(
            "features.audio.router.voice.synthesize_speech_track",
            new=AsyncMock(
                return_value={
                    "success": True,
                    "engine": "kokoro",
                    "voice": "af_heart",
                    "format": "wav",
                    "audio_url": fake_wav,
                    "url": fake_wav,
                    "file_path": fake_wav,
                    "duration": 1.4,
                    "peaks": [10, 45, 80, 30],
                    "beats": [],
                    "mastered": True,
                    "loudness": {"output_lufs": -14.0},
                }
            ),
        ):
            synth_resp = client.post(
                "/api/v1/audio/voice/synthesize",
                json={"text": "Arise now.", "voice": "af_heart", "auto_master": True},
            )
            assert synth_resp.status_code == 200
            assert synth_resp.json()["engine"] == "kokoro"
