"""End-to-end verification tests for Sonikoma's 6-Layer Low-RAM Text Processing Domain."""

import base64
import io
import os
import subprocess
import sys
from pathlib import Path
from unittest.mock import AsyncMock, patch

import numpy as np
import pysubs2
import pytest
import soundfile as sf
from fastapi.testclient import TestClient
from PIL import Image, ImageDraw, ImageFont

SERVER_ROOT = Path(__file__).resolve().parents[1]
if str(SERVER_ROOT) not in sys.path:
    sys.path.insert(0, str(SERVER_ROOT))

import main  # noqa: E402
from ai_engine.core.orchestrator import AIOrchestrator  # noqa: E402
from ai_engine.core.registry import ModelRegistry  # noqa: E402
from features.audio.utils.text_sanitizer import clean_spoken_text, parse_acting_beats  # noqa: E402
from features.text.translation.glossary_service import _glossary_path, build_glossary_prompt_block  # noqa: E402


@pytest.fixture()
def cleanup_text_artifacts():
    created_files: list[str] = []
    created_glossaries: list[str] = []
    yield created_files, created_glossaries
    for fpath in created_files:
        if fpath and os.path.isfile(fpath):
            try:
                os.remove(fpath)
            except OSError:
                pass
    for gpath in created_glossaries:
        if gpath and os.path.isfile(gpath):
            try:
                os.remove(gpath)
            except OSError:
                pass


def _make_comic_panel_b64() -> str:
    im = Image.new("RGB", (640, 480), (40, 80, 140))
    draw = ImageDraw.Draw(im)
    # Bubble 1: Solid white speech bubble
    draw.rectangle([40, 40, 340, 150], fill=(255, 255, 255), outline=(0, 0, 0), width=4)
    # Bubble 2: Gradient blue artwork box
    draw.rectangle([280, 220, 600, 340], fill=(70, 115, 175))
    try:
        font = ImageFont.truetype(r"C:\Windows\Fonts\arialbd.ttf", 28)
    except Exception:
        font = ImageFont.load_default()
    draw.text((65, 78), "ARISE NOW", fill=(10, 10, 10), font=font)
    draw.text((310, 265), "RUN AWAY", fill=(255, 255, 255), font=font)
    buf = io.BytesIO()
    im.save(buf, format="PNG")
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("utf-8")


def _make_wav(path: Path, dur: float = 1.1) -> str:
    sr = 48000
    t = np.linspace(0.0, dur, int(sr * dur), endpoint=False, dtype=np.float32)
    wave = 0.25 * np.sin(2.0 * np.pi * 220.0 * t)
    sf.write(str(path), wave, sr, format="WAV", subtype="PCM_16")
    return str(path)


def test_text_providers_and_single_model_routing():
    assert ModelRegistry.resolve_model_provider("openai/gpt-oss-120b") == ("groq", "openai/gpt-oss-120b")
    assert ModelRegistry.resolve_model_provider("qwen/qwen3-32b") == ("groq", "qwen/qwen3-32b")
    assert ModelRegistry.resolve_model_provider("meta-llama/llama-3.3-70b-instruct:free") == (
        "openrouter",
        "meta-llama/llama-3.3-70b-instruct:free",
    )
    assert ModelRegistry.resolve_model_provider("mistral-small-latest") == ("mistral", "mistral-small-latest")
    assert ModelRegistry.resolve_model_provider("glm-4.6v-flash") == ("zai", "glm-4.6v-flash")
    assert ModelRegistry.resolve_model_provider("rapidocr-onnxruntime") == ("local_text", "rapidocr-onnxruntime")
    assert ModelRegistry.resolve_model_provider("groq-whisper-large-v3") == ("groq", "groq-whisper-large-v3")
    assert ModelRegistry.resolve_model_provider("faster-whisper-tiny-int8") == (
        "local_text",
        "faster-whisper-tiny-int8",
    )

    routes = AIOrchestrator.get_all_task_models()
    for cap in (
        "ocr_extraction",
        "translate",
        "scriptwriting",
        "bubble_typesetting",
        "subtitle_sync",
        "metadata_packaging",
    ):
        assert cap in routes
        assert isinstance(routes[cap], str) and routes[cap]


def test_layers_1_and_4_rapidocr_and_bubble_typesetting(cleanup_text_artifacts):
    created_files, _ = cleanup_text_artifacts
    panel_b64 = _make_comic_panel_b64()

    with TestClient(main.app) as client:
        st_resp = client.get("/api/v1/text/status")
        assert st_resp.status_code == 200
        layers = st_resp.json()["layers"]
        assert layers["layer_1_ocr"]["rapidocr_ready"] is True
        assert layers["layer_5_subtitles"]["pysubs2_ass_ready"] is True
        assert layers["layer_5_subtitles"]["ffmpeg_burnin_ready"] is True

        # Layer 1: Local RapidOCR extraction on synthetic comic panel
        ocr_resp = client.post(
            "/api/v1/text/ocr/extract",
            json={
                "image_base64": panel_b64,
                "engine": "rapidocr-onnxruntime",
                "reading_direction": "vertical_webtoon",
            },
        )
        assert ocr_resp.status_code == 200
        ocr_data = ocr_resp.json()
        assert ocr_data["success"] is True
        assert ocr_data["engine"] == "rapidocr-onnxruntime"
        assert "ARISE" in ocr_data["combined_text"].upper()
        assert len(ocr_data["blocks"]) >= 1

        # Layer 4: Clean & Typeset with explicit boxes covering both solid white & painted boxes
        ts_resp = client.post(
            "/api/v1/text/typeset",
            json={
                "image_base64": panel_b64,
                "boxes": [
                    {"x": 46, "y": 48, "width": 288, "height": 96, "translated_text": "Stand up and fight the shadow monarch now!"},
                    {"x": 290, "y": 230, "width": 295, "height": 95, "translated_text": "No escape remains!"},
                ],
                "font_name": "comicbd",
                "max_font_size": 32,
                "min_font_size": 10,
            },
        )
        assert ts_resp.status_code == 200
        ts_data = ts_resp.json()
        assert ts_data["success"] is True
        assert ts_data["bubbles_processed"] == 2
        created_files.append(ts_data["file_path"])
        assert os.path.isfile(ts_data["file_path"])
        assert ts_data["boxes"][0]["strategy"] == "solid_fill"
        out_im = Image.open(ts_data["file_path"])
        assert out_im.size == (640, 480)


def test_layer2_persistent_glossary_and_locked_translation(cleanup_text_artifacts):
    _, created_glossaries = cleanup_text_artifacts
    series_id = "pytest_solo_awakening"
    created_glossaries.append(_glossary_path(series_id))

    with TestClient(main.app) as client:
        put_resp = client.put(
            f"/api/v1/text/glossary/{series_id}",
            json={
                "series_id": series_id,
                "character_names": {"성진우": "Sung Jin-Woo"},
                "locations": {"이중던전": "Double Dungeon"},
                "power_ranks": {"S급": "S-Rank"},
                "pronouns": {"나": "I"},
                "custom_terms": {},
            },
        )
        assert put_resp.status_code == 200
        assert put_resp.json()["character_names"]["성진우"] == "Sung Jin-Woo"

        prompt_block = build_glossary_prompt_block(series_id)
        assert "Sung Jin-Woo" in prompt_block
        assert "Double Dungeon" in prompt_block
        assert "S-Rank" in prompt_block

        with patch(
            "features.text.translation.translator_service.run_text_llm",
            new=AsyncMock(
                return_value={
                    "success": True,
                    "provider": "groq",
                    "model": "llama-3.3-70b-versatile",
                    "text": '{"translated_text": "Sung Jin-Woo entered the Double Dungeon as an S-Rank hunter."}',
                    "json": {"translated_text": "Sung Jin-Woo entered the Double Dungeon as an S-Rank hunter."},
                }
            ),
        ):
            tr_resp = client.post(
                "/api/v1/text/translate",
                json={
                    "text": "성진우 entered 이중던전 as S급 hunter.",
                    "target_lang": "English",
                    "series_id": series_id,
                    "model": "llama-3.3-70b-versatile",
                },
            )
            assert tr_resp.status_code == 200
            tr_data = tr_resp.json()
            assert tr_data["glossary_applied"] is True
            assert "Sung Jin-Woo" in tr_data["translated_text"]


def test_layer3_script_shaper_director_tags_and_audio_sync():
    script = "[scene:suspense] Ch. 1 begins inside the Lv. 99 dungeon. [pause:0.6] [scene:action] Strike now before it closes!"

    with TestClient(main.app) as client:
        shape_resp = client.post("/api/v1/text/script/shape", json={"script": script})
        assert shape_resp.status_code == 200
        data = shape_resp.json()
        assert data["success"] is True
        assert "Chapter One" in data["plain_narration"]
        assert "Level ninety-nine" in data["plain_narration"]
        assert len(data["beats"]) == 2
        assert data["beats"][0]["scene_tag"] == "suspense"
        assert data["beats"][1]["scene_tag"] == "action"
        assert data["beats"][1]["pause_before_sec"] == 0.6

    # Verify Audio Engine Layer 2 natively parses Text Layer 3 director tags
    beats = parse_acting_beats(script)
    assert len(beats) == 2
    assert beats[0].emotion == "suspense"
    assert beats[1].emotion == "action"
    assert beats[1].pause_before_sec == 0.6
    assert "[scene:" not in clean_spoken_text(script)
    assert "[pause:" not in clean_spoken_text(script)


def test_layers_5_and_6_captions_ass_ffmpeg_burnin_and_metadata(tmp_path, cleanup_text_artifacts):
    created_files, _ = cleanup_text_artifacts
    beat_wav = _make_wav(tmp_path / "beat1.wav", dur=1.2)
    sample_mp4 = str(tmp_path / "tiny_sample.mp4")

    # Build tiny 1.5s MP4 using FFmpeg
    subprocess.run(
        [
            "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
            "-f", "lavfi", "-i", "color=c=black:s=640x360:d=1.5",
            "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo",
            "-t", "1.5",
            "-c:v", "libx264", "-preset", "ultrafast", "-c:a", "aac",
            sample_mp4,
        ],
        check=True,
        timeout=30,
    )

    with TestClient(main.app) as client:
        # 1. Zero-RAM WAV beat sync -> .ass + .srt
        sub_resp = client.post(
            "/api/v1/text/subtitles/generate",
            json={
                "sync_mode": "zero-ram-beat-sync",
                "beats": [
                    {"text": "Every hunter froze before the crimson gate.", "audio_url": beat_wav, "scene_tag": "suspense"},
                ],
                "format": "both",
                "karaoke_highlight": True,
                "aspect_ratio": "16:9",
            },
        )
        assert sub_resp.status_code == 200
        sub_data = sub_resp.json()
        assert sub_data["success"] is True
        assert sub_data["ass_url"] and sub_data["srt_url"]
        created_files.extend([sub_data["ass_path"], sub_data["srt_path"]])
        assert os.path.isfile(sub_data["ass_path"])
        assert os.path.isfile(sub_data["srt_path"])
        assert "\\kf" in sub_data["ass_preview"]

        # Verify pysubs2 parses generated ASS cleanly
        parsed_ass = pysubs2.load(sub_data["ass_path"])
        assert len(parsed_ass.events) == 1

        # 2. FFmpeg hardsub burn-in (.ass -> .mp4)
        burn_resp = client.post(
            "/api/v1/text/subtitles/burn",
            json={"video_url": sample_mp4, "subtitle_url": sub_data["ass_url"]},
        )
        assert burn_resp.status_code == 200
        burn_data = burn_resp.json()
        created_files.append(burn_data["file_path"])
        assert os.path.isfile(burn_data["file_path"])
        assert os.path.getsize(burn_data["file_path"]) > 1000

        # 3. Groq whisper-large-v3 contract (mocked network)
        with patch(
            "features.text.subtitles.caption_sync.GroqClient.transcribe_audio",
            new=AsyncMock(
                return_value={
                    "language": "en",
                    "words": [
                        {"word": "Arise", "start": 0.0, "end": 0.5},
                        {"word": "now!", "start": 0.5, "end": 1.0},
                    ],
                }
            ),
        ):
            groq_sub = client.post(
                "/api/v1/text/subtitles/generate",
                json={
                    "sync_mode": "groq-whisper-large-v3",
                    "audio_url": beat_wav,
                    "format": "ass",
                    "karaoke_highlight": True,
                },
            )
            assert groq_sub.status_code == 200
            gs = groq_sub.json()
            created_files.append(gs["ass_path"])
            assert gs["engine"] == "groq-whisper-large-v3"
            assert "\\kf" in gs["ass_preview"]

        # 4. Layer 6 Packaging & Metadata (<=60c titles, 2-4 word thumb text, cursor chapters + credits)
        pkg_resp = client.post(
            "/api/v1/text/metadata/package",
            json={
                "title": "Solo Awakening",
                "genre": "Action Fantasy",
                "script_text": "[scene:suspense] Every hunter froze before the gate.\n[pause:0.6]\n[scene:action] Then the shadow blade ignited.",
                "credits": ["Music: Made with ElevenMusic"],
                "use_ai": False,
            },
        )
        assert pkg_resp.status_code == 200
        pkg = pkg_resp.json()
        assert len(pkg["titles"]) >= 3
        for t in pkg["titles"]:
            assert len(t) <= 60
        thumb_words = pkg["thumbnail_text"].split()
        assert 2 <= len(thumb_words) <= 4
        assert len(pkg["chapters"]) >= 1
        assert pkg["chapters"][0]["timestamp"] == "00:00"
        assert "Music: Made with ElevenMusic" in pkg["description"]
