"""
server/ai_engine/providers/kokoro/types.py
─────────────────────────────────────────────────────────────────────────────
Constants, release asset metadata, and curated Apache-2.0 voice roster
for local Kokoro-82M int8 ONNX speech synthesis.
─────────────────────────────────────────────────────────────────────────────
"""

from typing import Dict, List

KOKORO_MODEL_FILENAME = "kokoro-v1.0.int8.onnx"
KOKORO_VOICES_FILENAME = "voices-v1.0.bin"

KOKORO_MODEL_URL = (
    "https://github.com/thewh1teagle/kokoro-onnx/releases/download/"
    "model-files-v1.0/kokoro-v1.0.int8.onnx"
)
KOKORO_VOICES_URL = (
    "https://github.com/thewh1teagle/kokoro-onnx/releases/download/"
    "model-files-v1.0/voices-v1.0.bin"
)

DEFAULT_KOKORO_VOICE = "af_heart"

DEFAULT_KOKORO_VOICES: Dict[str, str] = {
    "narrator": "am_adam",
    "protagonist_male": "am_michael",
    "protagonist_female": "af_heart",
    "antagonist_male": "bm_george",
    "antagonist_female": "af_bella",
    "mentor": "bm_lewis",
    "companion": "af_sarah",
    "uk_heroine": "bf_emma",
    "anime_female": "jf_alpha",
}

KOKORO_VOICES: List[Dict[str, str]] = [
    {"id": "af_heart", "name": "Heart (Expressive US Heroine)", "gender": "female", "lang": "English (US)", "lang_code": "en-us", "license": "Apache-2.0"},
    {"id": "af_bella", "name": "Bella (Warm Narrative Female)", "gender": "female", "lang": "English (US)", "lang_code": "en-us", "license": "Apache-2.0"},
    {"id": "af_sarah", "name": "Sarah (Crisp Recap Female)", "gender": "female", "lang": "English (US)", "lang_code": "en-us", "license": "Apache-2.0"},
    {"id": "af_nicole", "name": "Nicole (Soft Whisper / Intimate)", "gender": "female", "lang": "English (US)", "lang_code": "en-us", "license": "Apache-2.0"},
    {"id": "af_sky", "name": "Sky (Bright Youthful Female)", "gender": "female", "lang": "English (US)", "lang_code": "en-us", "license": "Apache-2.0"},
    {"id": "am_adam", "name": "Adam (Deep Manhwa Recap Narrator)", "gender": "male", "lang": "English (US)", "lang_code": "en-us", "license": "Apache-2.0"},
    {"id": "am_michael", "name": "Michael (Balanced Lead Male)", "gender": "male", "lang": "English (US)", "lang_code": "en-us", "license": "Apache-2.0"},
    {"id": "am_fenrir", "name": "Fenrir (Bold Action Hero)", "gender": "male", "lang": "English (US)", "lang_code": "en-us", "license": "Apache-2.0"},
    {"id": "bf_emma", "name": "Emma (Refined UK Aristocrat)", "gender": "female", "lang": "English (UK)", "lang_code": "en-gb", "license": "Apache-2.0"},
    {"id": "bm_george", "name": "George (Commanding UK Villain)", "gender": "male", "lang": "English (UK)", "lang_code": "en-gb", "license": "Apache-2.0"},
    {"id": "bm_lewis", "name": "Lewis (Calm UK Mentor)", "gender": "male", "lang": "English (UK)", "lang_code": "en-gb", "license": "Apache-2.0"},
    {"id": "jf_alpha", "name": "Alpha (Japanese Voice Female)", "gender": "female", "lang": "Japanese", "lang_code": "ja", "license": "Apache-2.0"},
    {"id": "ef_dora", "name": "Dora (Spanish Female)", "gender": "female", "lang": "Spanish", "lang_code": "es", "license": "Apache-2.0"},
    {"id": "ff_siwis", "name": "Siwis (French Female)", "gender": "female", "lang": "French", "lang_code": "fr-fr", "license": "Apache-2.0"},
]

KOKORO_VOICE_MAP: Dict[str, Dict[str, str]] = {v["id"]: v for v in KOKORO_VOICES}
