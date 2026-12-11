"""
backend/core/dependencies/auth.py
─────────────────────────────────────────────────────────────────────────────
Authentication dependencies for FastAPI endpoints (current user, admin user).
─────────────────────────────────────────────────────────────────────────────
"""

import os
import re
from typing import Optional
from fastapi import Request, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/token", auto_error=False)
_auth_service = None


def get_auth_service():
    global _auth_service
    if _auth_service is None:
        from features.auth.service import AuthService
        _auth_service = AuthService()
    return _auth_service


async def get_current_user(request: Request, token: Optional[str] = Depends(oauth2_scheme)):
    # If called manually in middleware, token will be the Depends object.
    # We must extract the actual token string.
    if not token or not isinstance(token, str):
        auth_header = request.headers.get("Authorization")
        if auth_header:
            scheme, _, param = auth_header.partition(" ")
            if scheme.lower() == "bearer":
                token = param
            else:
                token = auth_header
        else:
            token = request.cookies.get("access_token") or request.query_params.get("token")

    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if not token or not isinstance(token, str):
        raise credentials_exception

    user = get_auth_service().authenticate_token(token)
    if user is None:
        raise credentials_exception
    return user


async def get_optional_current_user(request: Request, token: Optional[str] = Depends(oauth2_scheme)) -> Optional[dict]:
    """Extract user if valid token is present, otherwise return None without throwing 401."""
    try:
        if not token or not isinstance(token, str):
            auth_header = request.headers.get("Authorization")
            if auth_header:
                scheme, _, param = auth_header.partition(" ")
                if scheme.lower() == "bearer":
                    token = param.strip()
                else:
                    token = auth_header.strip()
            else:
                token = request.cookies.get("access_token") or request.query_params.get("token")

        if not token or not isinstance(token, str) or token.strip() in ("", "null", "undefined"):
            return None

        return get_auth_service().authenticate_token(token)
    except Exception:
        return None


async def get_admin_user(current_user: dict = Depends(get_current_user)):
    if current_user.get("creator_role") != "admin":
        raise HTTPException(status_code=403, detail="Administrative privileges required.")
    return current_user


def clean_api_key(key: Optional[str]) -> Optional[str]:
    """Sanitize an API key string, returning None for empty/invalid values."""
    if not key:
        return None
    val = key.strip()
    val = re.sub(r'^[\s\'"()\[\]{}]+|[\s\'"()\[\]{}]+$', '', val)
    if val in ("", "null", "undefined", "None"):
        return None
    return val


def get_all_user_keys():
    """Return configured AI provider API keys strictly from server .env variables."""
    return {
        "gemini": clean_api_key(os.getenv("GEMINI_API_KEY")),
        "openai": clean_api_key(os.getenv("OPENAI_API_KEY")),
        "anthropic": clean_api_key(os.getenv("ANTHROPIC_API_KEY")),
        "groq": clean_api_key(os.getenv("GROQ_API_KEY")),
        "mistral": clean_api_key(os.getenv("MISTRAL_API_KEY")),
        "openrouter": clean_api_key(os.getenv("OPENROUTER_API_KEY")),
        "zai": clean_api_key(os.getenv("ZAI_API_KEY")),
        "huggingface": clean_api_key(os.getenv("HUGGINGFACE_API_KEY")),
        "freesound": clean_api_key(os.getenv("FREESOUND_API_KEY")),
        "cloud_audio": clean_api_key(os.getenv("CLOUD_AUDIO_API_KEY")),
        "deepl": clean_api_key(os.getenv("DEEPL_API_KEY")),
        "deepseek": clean_api_key(os.getenv("DEEPSEEK_API_KEY")),
        "groq": clean_api_key(os.getenv("GROQ_API_KEY")),
        "replicate": clean_api_key(os.getenv("REPLICATE_API_TOKEN")),
    }
