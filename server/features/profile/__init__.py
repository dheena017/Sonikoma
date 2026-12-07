"""
backend/features/profile/__init__.py
─────────────────────────────────────────────────────────────────────────────
Profile Feature Module:
Exports canonical router, services, and Pydantic schemas for creator profile,
avatar assets, workspace preferences, and developer API keys.
─────────────────────────────────────────────────────────────────────────────
"""

from .router import (
    router,
    profile_router,
    profile_details_router,
    avatar_router,
    preferences_router,
    api_keys_router,
)
from .services import (
    get_creator_analytics,
    get_user_achievements_and_points,
)
from .schemas import (
    PortfolioLink,
    ProfileUpdate,
    MfaUpdate,
    UserProfileResponse,
    UserPreferences,
    StandardMessageResponse,
    RedeemPointsRequest,
    SaveCardRequest,
    ApiKeyCreate,
    ApiKeyResponse,
)
from . import services

__all__ = [
    # Routers
    "router",
    "profile_router",
    "profile_details_router",
    "avatar_router",
    "preferences_router",
    "api_keys_router",
    # Services
    "get_creator_analytics",
    "get_user_achievements_and_points",
    "services",
    # Schemas
    "PortfolioLink",
    "ProfileUpdate",
    "MfaUpdate",
    "UserProfileResponse",
    "UserPreferences",
    "StandardMessageResponse",
    "RedeemPointsRequest",
    "SaveCardRequest",
    "ApiKeyCreate",
    "ApiKeyResponse",
]
