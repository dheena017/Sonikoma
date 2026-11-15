"""
backend/tests/test_12_ai_series.py
─────────────────────────────────────────────────────────────────────────────
Comprehensive E2E Pipeline Tests for AI Generated Series:
- Stage 1: POST /api/v1/series/generate-series
- Stage 2: POST /api/v1/series/generate-character-image
- Stage 3: POST /api/v1/series/generate-panel-image
- Stage 3B: POST /api/v1/series/generate-chapter-images
- Stage 4: GET /api/v1/series/{series_id}/chapter/{chapter_number}/panels
- Master 1-Click: POST /api/v1/series/generate-chapter
─────────────────────────────────────────────────────────────────────────────
"""

import pytest


def test_ai_series_list(client):
    """GET /api/v1/ai-series/ - returns list of AI Generated Series."""
    response = client.get("/api/v1/ai-series/")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


def test_ai_series_not_found(client):
    """GET /api/v1/ai-series/{series_id} - returns 404 for non-existent series."""
    response = client.get("/api/v1/ai-series/nonexistent-series-id-999")
    assert response.status_code == 404


def test_stage_1_generate_series(client):
    """Stage 1: POST /api/v1/series/generate-series creates full multi-chapter blueprint."""
    payload = {
        "title": "Empress of the Silver Spire",
        "story_concept": "Betrayed by the imperial court on her wedding eve, a poisoner grand duchess regresses ten years into the past with her memory intact to seize the throne.",
        "genre": "Otome Isekai / Romance",
        "format_type": "manhwa",
        "art_style": "korean_webtoon_clean",
        "total_chapters": 5,
        "panels_per_chapter": 8,
    }
    response = client.post("/api/v1/series/generate-series", json=payload)
    assert response.status_code == 200
    data = response.json()

    assert "series_id" in data
    assert data["title"] == "Empress of the Silver Spire"
    assert data["format_type"] == "manhwa"

    # Verify Character DNA Vault
    chars = data.get("characters") or data.get("cast", [])
    assert len(chars) >= 2
    for c in chars:
        assert "character_id" in c or "id" in c
        assert "character_name" in c or "name" in c
        assert "visual_appearance" in c
        app = c["visual_appearance"]
        assert "hair" in app or "eyes" in app or "clothing" in app

    # Verify Deep World Building
    wb = data.get("world_building") or data.get("world_bible", {})
    assert "empire_setting" in wb or "core_conflict" in wb

    # Verify Chapter 1 is NOT empty and has full panels
    chapters = data.get("chapters", [])
    assert len(chapters) == 5
    ch1 = chapters[0]
    assert ch1["chapter_number"] == 1
    assert ch1["status"] in ["ready", "completed", "draft"]
    assert len(ch1["panels"]) >= 4

    p1 = ch1["panels"][0]
    assert "scene_description" in p1 or "prompt" in p1
    assert "camera_angle" in p1
    assert "dialogue_text" in p1 or "speech_text" in p1


def test_stage_2_generate_character_image(client):
    """Stage 2: POST /api/v1/series/generate-character-image creates background-free concept art."""
    # Create test series first
    create_res = client.post("/api/v1/series/generate-series", json={
        "title": "Character Art Test Series",
        "story_concept": "A hunter awakens shadow abilities.",
        "genre": "Action / Hunter",
        "total_chapters": 3,
    })
    assert create_res.status_code == 200
    series_data = create_res.json()
    series_id = series_data["series_id"]
    char_id = series_data["characters"][0]["character_id"]

    # Generate background-free character concept art
    img_res = client.post("/api/v1/series/generate-character-image", json={
        "series_id": series_id,
        "character_id": char_id,
        "image_model": "flux-anime",
    })
    assert img_res.status_code == 200
    img_data = img_res.json()
    assert img_data["character_id"] == char_id
    assert "character_image_url" in img_data
    assert "/media/series_images/" in img_data["character_image_url"]


def test_stage_3_and_4_panel_workflow(client):
    """Stages 3 & 4: Render panel artwork & hydrate Studio Canvas."""
    # Create test series
    create_res = client.post("/api/v1/series/generate-series", json={
        "title": "Panel Workflow Series",
        "story_concept": "Rebellion in the spire.",
        "genre": "Fantasy",
        "total_chapters": 2,
    })
    assert create_res.status_code == 200
    series_id = create_res.json()["series_id"]

    # Stage 3: Render single panel image
    panel_res = client.post("/api/v1/series/generate-panel-image", json={
        "series_id": series_id,
        "chapter_number": 1,
        "panel_number": 1,
        "image_model": "flux-anime",
    })
    assert panel_res.status_code == 200
    assert "/media/series_images/" in panel_res.json()["image_url"]

    # Stage 4: Hydrate Studio Canvas
    get_res = client.get(f"/api/v1/series/{series_id}/chapter/1/panels")
    assert get_res.status_code == 200
    canvas_data = get_res.json()
    assert canvas_data["series_id"] == series_id
    assert canvas_data["chapter_number"] == 1
    assert len(canvas_data["panels"]) > 0


def test_master_one_click_generate_chapter(client):
    """Master 1-Click: POST /api/v1/series/generate-chapter writes script & renders artwork."""
    create_res = client.post("/api/v1/series/generate-series", json={
        "title": "Master One Click Series",
        "story_concept": "The rise of the shadow empress.",
        "genre": "Fantasy",
        "total_chapters": 3,
    })
    assert create_res.status_code == 200
    series_id = create_res.json()["series_id"]

    # Generate Chapter 2 in one click
    ch2_res = client.post("/api/v1/series/generate-chapter", json={
        "series_id": series_id,
        "chapter_number": 2,
        "panel_count": 6,
        "image_model": "flux-anime",
    })
    assert ch2_res.status_code == 200
    ch2_data = ch2_res.json()
    assert ch2_data["success"] is True
    assert ch2_data["chapter_number"] == 2
    assert len(ch2_data["panels"]) == 6
    assert ch2_data["status"] == "ready"
