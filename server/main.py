"""
backend/app/main.py
─────────────────────────────────────────────────────────────────────────────
Sonikoma Webtoon-to-Video Compiler — FastAPI Computational Engine & API Server
─────────────────────────────────────────────────────────────────────────────
"""

import os
import sys
import warnings

# Prevent python from generating .pyc and __pycache__ churn during runtime
os.environ["PYTHONDONTWRITEBYTECODE"] = "1"
sys.dont_write_bytecode = True

# Suppress known external library deprecation & EOL future warnings (inherited by subprocesses)
warnings.filterwarnings("ignore", message=".*pkg_resources is deprecated.*")
warnings.filterwarnings("ignore", category=UserWarning, module="imageio_ffmpeg")
warnings.filterwarnings("ignore", category=DeprecationWarning)
warnings.filterwarnings("ignore", category=FutureWarning)
warnings.filterwarnings("ignore", category=FutureWarning, module=r"google\.api_core.*")
os.environ.setdefault("PYTHONWARNINGS", "ignore::FutureWarning,ignore::DeprecationWarning")

# Ensure backend directory is on sys.path for top-level package resolution
BACKEND_DIR = os.path.abspath(os.path.dirname(__file__))
APP_DIR = os.path.abspath(os.path.join(BACKEND_DIR, "app"))
PROJECT_ROOT = os.path.abspath(os.path.join(BACKEND_DIR, ".."))

for p in [BACKEND_DIR, APP_DIR, PROJECT_ROOT]:
    if p not in sys.path:
        sys.path.insert(0, p)

from app.core.config import API_VERSION, BACKEND_PORT, IS_PRODUCTION
from app.core.logging import ColoredFormatter, PlainFileFormatter, setup_logging
from app.core.logging.filters import DeduplicationFilter, EndpointFilter

# ─────────────────────────────────────────────────────────────────────────────
# CLI ENTRYPOINT (Supervisor Process)
# Fast path: launch uvicorn immediately without loading routers/ML libraries
# in the supervisor process. The worker process will load main:app once.
# ─────────────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn

    log_level_name = os.getenv("LOG_LEVEL", "info" if IS_PRODUCTION else "debug").lower()

    from app.core.config import DATA_DIR
    log_dir = os.path.join(DATA_DIR, "logs")
    os.makedirs(log_dir, exist_ok=True)
    log_file_path = os.path.join(log_dir, "sonikoma.log")

    custom_log_config = {
        "version": 1,
        "disable_existing_loggers": False,
        "filters": {
            "endpoint_filter": {
                "()": EndpointFilter,
            },
            "dedup_filter": {
                "()": DeduplicationFilter,
            },
        },
        "formatters": {
            "default": {
                "()": ColoredFormatter,
                "use_colors": True,
            },
            "access": {
                "()": ColoredFormatter,
                "use_colors": True,
            },
            "file": {
                "()": PlainFileFormatter,
                "fmt": "%(asctime)s [%(levelname)-7s] [%(name)s] %(message)s",
                "datefmt": "%Y-%m-%d %H:%M:%S",
            },
        },
        "handlers": {
            "default": {
                "class": "logging.StreamHandler",
                "formatter": "default",
                "stream": "ext://sys.stdout",
                "filters": ["endpoint_filter", "dedup_filter"],
            },
            "file": {
                "class": "logging.handlers.RotatingFileHandler",
                "formatter": "file",
                "filename": log_file_path,
                "maxBytes": 10 * 1024 * 1024,
                "backupCount": 5,
                "encoding": "utf-8",
                "filters": ["endpoint_filter", "dedup_filter"],
            },
        },
        "root": {
            "handlers": ["default", "file"],
            "level": log_level_name.upper(),
        },
        "loggers": {
            "sonikoma": {
                "handlers": ["default", "file"],
                "level": log_level_name.upper(),
                "propagate": False,
            },
            "uvicorn": {
                "handlers": ["default", "file"],
                "level": log_level_name.upper(),
                "propagate": False,
            },
            "uvicorn.error": {
                "handlers": ["default", "file"],
                "level": log_level_name.upper(),
                "propagate": False,
            },
            "uvicorn.access": {
                "handlers": ["default", "file"],
                "level": "WARNING",
                "propagate": False,
            },
            "PIL": {
                "handlers": ["default"],
                "level": "WARNING",
                "propagate": False,
            },
            "pydub": {
                "handlers": ["default"],
                "level": "WARNING",
                "propagate": False,
            },
            "pydub.logging_utils": {
                "handlers": ["default"],
                "level": "WARNING",
                "propagate": False,
            },
            "httpcore": {
                "handlers": ["default"],
                "level": "WARNING",
                "propagate": False,
            },
            "httpx": {
                "handlers": ["default"],
                "level": "WARNING",
                "propagate": False,
            },
            "urllib3": {
                "handlers": ["default"],
                "level": "WARNING",
                "propagate": False,
            },
            "google": {
                "handlers": ["default"],
                "level": "WARNING",
                "propagate": False,
            },
            "google.genai": {
                "handlers": ["default"],
                "level": "WARNING",
                "propagate": False,
            },
            "h11": {
                "handlers": ["default"],
                "level": "WARNING",
                "propagate": False,
            },
            "watchfiles": {
                "handlers": ["default"],
                "level": "WARNING",
                "propagate": False,
            },
            "watchfiles.main": {
                "handlers": ["default"],
                "level": "WARNING",
                "propagate": False,
            },
            "asyncio": {
                "handlers": ["default"],
                "level": "WARNING",
                "propagate": False,
            },
        },
    }

    code_dirs = [
        os.path.join(BACKEND_DIR, d)
        for d in ["app", "ai_engine", "features", "common"]
        if os.path.isdir(os.path.join(BACKEND_DIR, d))
    ]

    run_args = {
        "app": "main:app",
        "host": os.getenv("HOST", "0.0.0.0"),
        "port": BACKEND_PORT,
        "log_level": log_level_name,
        "log_config": custom_log_config,
        "use_colors": True,
        "reload": not IS_PRODUCTION,
        "reload_dirs": code_dirs if code_dirs else [BACKEND_DIR],
        "reload_includes": ["*.py"],
        "reload_excludes": ["*.pyc", "*__pycache__*", "*dist*", "*dist-desktop*", "*data*", "*.log*", "*.db*", "*node_modules*", "*.venv*"],
    }
    if IS_PRODUCTION:
        run_args["workers"] = 1

    uvicorn.run(**run_args)
    sys.exit(0)


# ─────────────────────────────────────────────────────────────────────────────
# APPLICATION INSTANTIATION (Worker Process / Imported as main:app)
# ─────────────────────────────────────────────────────────────────────────────
from fastapi import FastAPI
from app.core.exceptions import global_exception_handler
from app.core.responses import PrettyJSONResponse
from app.core.middleware import setup_middleware
from app.router import register_routers
from app.lifespan import lifespan

# Create FastAPI app instance with default Pretty-Printed JSON output
app = FastAPI(
    title="Sonikoma API Engine",
    version=API_VERSION,
    default_response_class=PrettyJSONResponse,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/api/v1/openapi.json",
    lifespan=lifespan,
)

# Initialize global logging early
setup_logging()

# Setup middlewares
setup_middleware(app)

# Register exception handlers
app.add_exception_handler(Exception, global_exception_handler)

# Register API routes, static media mounts & SPA fallback
register_routers(app)
