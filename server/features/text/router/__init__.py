"""Consolidated 6-Layer Text Processing Studio Router (/api/v1/text/*)."""

from fastapi import APIRouter

from features.text.router.ocr import router as ocr_router
from features.text.router.translation import router as translation_router
from features.text.router.scriptwriting import router as scriptwriting_router
from features.text.router.typesetting import router as typesetting_router
from features.text.router.subtitles import router as subtitles_router
from features.text.router.metadata import router as metadata_router

text_router = APIRouter()
text_router.include_router(ocr_router)
text_router.include_router(translation_router)
text_router.include_router(scriptwriting_router)
text_router.include_router(typesetting_router)
text_router.include_router(subtitles_router)
text_router.include_router(metadata_router)

__all__ = ["text_router"]
