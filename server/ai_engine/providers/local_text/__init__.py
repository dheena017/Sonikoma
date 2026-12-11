"""Local low-RAM CPU engines for Text Layer 1 OCR, Layer 4 Typesetting, and Layer 5 Subtitles."""

import importlib.util

RAPIDOCR_AVAILABLE = importlib.util.find_spec("rapidocr_onnxruntime") is not None
TESSERACT_AVAILABLE = importlib.util.find_spec("pytesseract") is not None
PYSUBS2_AVAILABLE = importlib.util.find_spec("pysubs2") is not None
FASTER_WHISPER_AVAILABLE = importlib.util.find_spec("faster_whisper") is not None

__all__ = [
    "RAPIDOCR_AVAILABLE",
    "TESSERACT_AVAILABLE",
    "PYSUBS2_AVAILABLE",
    "FASTER_WHISPER_AVAILABLE",
]
