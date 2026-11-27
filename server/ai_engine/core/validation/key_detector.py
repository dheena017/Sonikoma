"""
server/ai_engine/core/validation/key_detector.py
─────────────────────────────────────────────────────────────────────────────
API key format detection for AI providers.
─────────────────────────────────────────────────────────────────────────────
"""


def detect_key_provider(key: str) -> str:
    """Detect key format and return the guessed provider name."""
    key_clean = key.strip()
    if key_clean.startswith("hf_"):
        return "huggingface"
    if key_clean.startswith("f_") and len(key_clean) >= 30:
        return "huggingface_corrected"
    if key_clean.startswith("sk-ant-"):
        return "anthropic"
    if key_clean.startswith("sk-"):
        return "openai"
    if key_clean.startswith("AIzaSy") or key_clean.startswith("AQ."):
        return "gemini"
    return "gemini"
