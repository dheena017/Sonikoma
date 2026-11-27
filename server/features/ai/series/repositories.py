"""Repository for AI Generated Series.

Persists and manages AI series projects, multi-session structures, chapters,
interactive panels, character vaults, and speech bubbles.
"""

from __future__ import annotations

import json
import logging
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

import os
from features.ai.series.schemas import (
    AISeriesProject,
    AISeriesPanel,
    ChapterSession,
    SeriesSession,
    CharacterDNA,
    InteractiveSpeechBubble,
)
from ai_engine.providers.pollinations.client import PollinationsClient
try:
    from database.config import DB_PATH as DEFAULT_DB_PATH
except ImportError:
    DEFAULT_DB_PATH = None

logger = logging.getLogger(__name__)


def _ensure_visual_assets(project: AISeriesProject) -> AISeriesProject:
    """Ensures every panel and character has a valid generative artwork image_url."""
    img_model = project.image_model or "flux-anime"
    art_style = project.art_style.value if hasattr(project.art_style, "value") else str(project.art_style or "korean_webtoon_clean")

    # 1. Ensure characters have concept portrait URLs
    for c in project.characters:
        if not c.character_image_url:
            cname = c.character_name or c.name or "Character"
            summary = c.visual_summary or "anime protagonist"
            char_prompt = f"full body anime character concept art, {cname}, {summary}, isolated on solid plain background, clean manhwa webtoon linework, masterpiece"
            c.character_image_url = PollinationsClient.build_url(prompt=char_prompt, model=img_model)
            c.reference_image_url = c.character_image_url

    # 2. Ensure all panels in sessions have artwork URLs
    for sess in project.sessions:
        for chap in sess.chapters:
            for p in chap.panels:
                if not p.image_url:
                    scene = p.scene_description or p.prompt or "A dramatic manhwa comic scene."
                    cam = p.camera_angle or "medium_shot"
                    panel_prompt = f"korean manhwa webtoon vertical comic panel, 2:3 vertical aspect ratio, {scene}, {cam}, dramatic lighting, dynamic composition, masterpiece, {art_style}"
                    p.image_url = PollinationsClient.build_url(prompt=panel_prompt, model=img_model)

    # 3. Ensure all panels in top-level chapters list have artwork URLs
    for chap in project.chapters:
        for p in chap.panels:
            if not p.image_url:
                scene = p.scene_description or p.prompt or "A dramatic manhwa comic scene."
                cam = p.camera_angle or "medium_shot"
                panel_prompt = f"korean manhwa webtoon vertical comic panel, 2:3 vertical aspect ratio, {scene}, {cam}, dramatic lighting, dynamic composition, masterpiece, {art_style}"
                p.image_url = PollinationsClient.build_url(prompt=panel_prompt, model=img_model)

    return project


class AISeriesRepository:
    """Persistent storage for AI Generated Series."""

    def __init__(self, db_path: Optional[str] = None):
        if db_path is None:
            if DEFAULT_DB_PATH and os.path.exists(os.path.dirname(DEFAULT_DB_PATH)):
                self.db_path = DEFAULT_DB_PATH
            else:
                base_dir = Path(__file__).resolve().parent.parent.parent / "data"
                base_dir.mkdir(parents=True, exist_ok=True)
                self.db_path = str(base_dir / "webtoon_local.db")
        else:
            self.db_path = db_path
            Path(self.db_path).parent.mkdir(parents=True, exist_ok=True)

        self._init_db()

    def _get_connection(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path, check_same_thread=False, timeout=30.0)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL;")
        return conn

    def _init_db(self) -> None:
        """Initialize database schema for AI Generated Series."""
        with self._get_connection() as conn:
            cursor = conn.cursor()
            # 1. Projects Table
            cursor.execute(
                """
                CREATE TABLE IF NOT EXISTS intelligence_projects (
                    series_id TEXT PRIMARY KEY,
                    title TEXT NOT NULL,
                    format_type TEXT NOT NULL,
                    art_style TEXT NOT NULL,
                    status TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL,
                    data_json TEXT NOT NULL
                )
                """
            )
            # Index for fast listing
            cursor.execute(
                """
                    CREATE INDEX IF NOT EXISTS idx_intelligence_projects_updated
                ON intelligence_projects(updated_at DESC)
                """
            )
            conn.commit()

    # ---------------------------------------------------------
    # Project CRUD
    # ---------------------------------------------------------

    def create_project(self, project: AISeriesProject) -> AISeriesProject:
        """Insert a newly created AI Series project."""
        project.created_at = datetime.now(timezone.utc)
        project.updated_at = datetime.now(timezone.utc)
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute(
                """
                INSERT INTO intelligence_projects (
                    series_id, title, format_type, art_style, status,
                    created_at, updated_at, data_json
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    project.series_id,
                    project.title,
                    project.format_type.value if hasattr(project.format_type, "value") else str(project.format_type),
                    project.art_style.value if hasattr(project.art_style, "value") else str(project.art_style),
                    project.status.value if hasattr(project.status, "value") else str(project.status),
                    project.created_at.isoformat(),
                    project.updated_at.isoformat(),
                    project.model_dump_json(),
                ),
            )
            conn.commit()
        return project

    def get_project(self, series_id: str) -> Optional[AISeriesProject]:
        """Fetch an AI Series project by ID."""
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute(
                "SELECT data_json FROM intelligence_projects WHERE series_id = ?",
                (series_id,),
            )
            row = cursor.fetchone()
            if row:
                data = json.loads(row["data_json"])
                proj = AISeriesProject(**data)
                return _ensure_visual_assets(proj)
            return None

    def update_project(self, project: AISeriesProject) -> AISeriesProject:
        """Update full project state."""
        project.updated_at = datetime.now(timezone.utc)
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute(
                """
                UPDATE intelligence_projects
                SET title = ?, format_type = ?, art_style = ?, status = ?,
                    updated_at = ?, data_json = ?
                WHERE series_id = ?
                """,
                (
                    project.title,
                    project.format_type.value if hasattr(project.format_type, "value") else str(project.format_type),
                    project.art_style.value if hasattr(project.art_style, "value") else str(project.art_style),
                    project.status.value if hasattr(project.status, "value") else str(project.status),
                    project.updated_at.isoformat(),
                    project.model_dump_json(),
                    project.series_id,
                ),
            )
            conn.commit()
        return project

    def list_projects(
        self,
        format_filter: Optional[str] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> List[AISeriesProject]:
        """List all AI Generated Series with optional format filtering."""
        with self._get_connection() as conn:
            cursor = conn.cursor()
            if format_filter:
                cursor.execute(
                    """
                    SELECT data_json FROM intelligence_projects
                    WHERE format_type = ?
                    ORDER BY updated_at DESC
                    LIMIT ? OFFSET ?
                    """,
                    (format_filter, limit, offset),
                )
            else:
                cursor.execute(
                    """
                    SELECT data_json FROM intelligence_projects
                    ORDER BY updated_at DESC
                    LIMIT ? OFFSET ?
                    """,
                    (limit, offset),
                )
            rows = cursor.fetchall()
            return [_ensure_visual_assets(AISeriesProject(**json.loads(r["data_json"]))) for r in rows]

    def delete_project(self, series_id: str) -> bool:
        """Delete an AI Series project."""
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute(
                "DELETE FROM intelligence_projects WHERE series_id = ?",
                (series_id,),
            )
            conn.commit()
            return cursor.rowcount > 0

    # ---------------------------------------------------------
    # Chapter & Panel Helpers
    # ---------------------------------------------------------

    def get_chapter(
        self, series_id: str, session_number: int, chapter_number: int
    ) -> Optional[ChapterSession]:
        """Direct access to a specific chapter by session number and chapter number."""
        project = self.get_project(series_id)
        if not project:
            return None

        for sess in project.sessions:
            if sess.session_number == session_number:
                for chap in sess.chapters:
                    if chap.chapter_number == chapter_number:
                        return chap
        return None

    def get_chapter_by_id(
        self, series_id: str, chapter_id: str
    ) -> Optional[ChapterSession]:
        """Direct access to a specific chapter by unique chapter_id."""
        project = self.get_project(series_id)
        if not project:
            return None

        for sess in project.sessions:
            for chap in sess.chapters:
                if chap.chapter_id == chapter_id or chap.id == chapter_id:
                    return chap
        return None

    def update_chapter(
        self, series_id: str, updated_chapter: ChapterSession
    ) -> Optional[AISeriesProject]:
        """Update a specific chapter within the series tree."""
        project = self.get_project(series_id)
        if not project:
            return None

        updated = False
        target_id = updated_chapter.chapter_id or updated_chapter.id
        for sess in project.sessions:
            for idx, chap in enumerate(sess.chapters):
                if (chap.chapter_id == target_id or chap.id == target_id) or (
                    chap.session_number == updated_chapter.session_number
                    and chap.chapter_number == updated_chapter.chapter_number
                ):
                    sess.chapters[idx] = updated_chapter
                    updated = True
                    break
            if updated:
                break

        # Also sync top-level chapters array
        for idx, chap in enumerate(project.chapters):
            if (chap.chapter_id == target_id or chap.id == target_id) or (
                chap.chapter_number == updated_chapter.chapter_number
            ):
                project.chapters[idx] = updated_chapter
                updated = True
                break

        if updated:
            return self.update_project(project)
        return project

    save_chapter = update_chapter


    def update_panel_speech_bubble(
        self,
        series_id: str,
        chapter_id: str,
        panel_id: str,
        bubble: InteractiveSpeechBubble,
    ) -> Optional[AISeriesProject]:
        """Directly update or add an interactive speech bubble without image regeneration."""
        project = self.get_project(series_id)
        if not project:
            return None

        for sess in project.sessions:
            for chap in sess.chapters:
                if chap.chapter_id == chapter_id:
                    for panel in chap.panels:
                        if panel.panel_id == panel_id:
                            # Find bubble
                            found = False
                            for i, b in enumerate(panel.speech_bubbles):
                                if b.bubble_id == bubble.bubble_id:
                                    panel.speech_bubbles[i] = bubble
                                    found = True
                                    break
                            if not found:
                                panel.speech_bubbles.append(bubble)
                            return self.update_project(project)
        return None


# Global repository instance
ai_series_repo = AISeriesRepository()
