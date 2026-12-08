"""
backend/features/workspace/router/__init__.py
─────────────────────────────────────────────────────────────────────────────
Workspace Router Package:
Exports aggregated and sub-domain routers:
- router / workspace_router
- shell_router
- storyboard_router
- viewer_router
- imported_assets_router
─────────────────────────────────────────────────────────────────────────────
"""

from .router import (
    router,
    workspace_router,
    shell_router,
    storyboard_router,
    viewer_router,
    imported_assets_router,
)
from .images import images_router, panels_detect_router

__all__ = [
    "router",
    "workspace_router",
    "shell_router",
    "storyboard_router",
    "viewer_router",
    "imported_assets_router",
    "images_router",
    "panels_detect_router",
]
