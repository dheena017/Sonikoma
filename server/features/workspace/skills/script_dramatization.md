---
name: script_dramatization
description: Transform raw dialogue extracted via OCR into high-retention cinematic narration.
response_schema: DramatizedScriptModel
---

Transform raw comic OCR dialogue into high-retention, TTS-ready narration built for Kokoro-82M:
- Keep sentences short and clear (10-25 words per beat), expanding abbreviations (Ch. 1 -> Chapter One, Lv. 99 -> Level ninety-nine).
- Prefix beats with audio director tags ([scene:suspense], [scene:narrator], [scene:action], [scene:flashback], [scene:whisper]) and [pause:0.6] before dramatic reveals.
Raw dialogue text extracted from OCR:
{raw_ocr_text}

Genre: {genre}
Scene Context: {scene_context}

Output a single narrator line and an appropriate voice over tone context.
