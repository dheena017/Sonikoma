"""
server/ai_engine/providers/gateway_schemas.py
─────────────────────────────────────────────────────────────────────────────
Pydantic request schemas for the Unified AI Gateway.
─────────────────────────────────────────────────────────────────────────────
"""

from typing import List, Optional

from pydantic import BaseModel, Field


class ChatMessage(BaseModel):
    role: str = "user"          # "user" | "assistant" | "system"
    content: str


class ChatRequest(BaseModel):
    """
    Unified LLM chat/text-generation request.
    """

    provider: Optional[str] = Field(
        "gemini",
        description="LLM provider: gemini · openai · anthropic · deepseek · groq",
    )
    model: Optional[str] = Field(
        None,
        description="Model name. Defaults to the provider's primary model.",
    )
    prompt: Optional[str] = Field(
        None,
        description="Single-turn user prompt (shorthand instead of messages[]).",
    )
    messages: Optional[List[ChatMessage]] = Field(
        None,
        description="Conversation history. If omitted, `prompt` is used as a single user message.",
    )
    system: Optional[str] = Field(
        None,
        description="System instruction (supported by Gemini, Anthropic, OpenAI).",
    )
    temperature: Optional[float] = Field(0.7, ge=0.0, le=2.0)
    max_tokens: Optional[int] = Field(2048, ge=1, le=32000)
    api_key: Optional[str] = Field(
        None,
        description="Per-request API key override (takes priority over headers/env).",
    )


class ImageRequest(BaseModel):
    """
    Unified text-to-image generation request.
    """

    provider: Optional[str] = Field(
        "pollinations",
        description="Image provider: pollinations · huggingface · stable_diffusion",
    )
    model: Optional[str] = Field(
        None,
        description="Model name. Defaults to provider's primary model.",
    )
    prompt: str = Field(..., description="Text-to-image prompt.")
    negative_prompt: Optional[str] = Field(None, description="Negative prompt (SD / HF).")
    width: Optional[int] = Field(768, ge=64, le=2048)
    height: Optional[int] = Field(1024, ge=64, le=2048)
    seed: Optional[int] = Field(None)
    quality: Optional[int] = Field(90, ge=50, le=100, description="JPEG quality (HF / SD).")
    api_key: Optional[str] = Field(None, description="Per-request API key override.")


class SynthesizeRequest(BaseModel):
    """
    Unified text-to-speech request (Kokoro-82M int8 primary or Edge-TTS multilingual fallback).
    """

    provider: Optional[str] = Field(
        "kokoro",
        description="TTS provider: kokoro (default, Apache 2.0 int8 local) · edge_tts (multilingual & Tamil)",
    )
    text: str = Field(..., description="Text to synthesize.")
    voice: Optional[str] = Field(
        None,
        description="Voice name/ID. Uses provider default if omitted.",
    )
    speed: float = Field(1.0, ge=0.5, le=2.0, description="Speech speed multiplier.")
    rate: Optional[str] = Field("+0%", description="Speech rate string (Edge TTS only).")
    pitch: Optional[str] = Field("+0Hz", description="Pitch offset (Edge TTS only).")
    api_key: Optional[str] = Field(None, description="Optional key override.")


class EmbedRequest(BaseModel):
    """
    Unified text embedding request.
    """

    provider: Optional[str] = Field(
        "gemini",
        description="Embedding provider: gemini · openai",
    )
    texts: List[str] = Field(..., description="List of texts to embed.")
    model: Optional[str] = Field(
        None,
        description="Embedding model name. Uses provider default if omitted.",
    )
    api_key: Optional[str] = Field(None)
