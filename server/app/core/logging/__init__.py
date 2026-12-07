"""
backend/core/logging/__init__.py
─────────────────────────────────────────────────────────────────────────────
Core logging module exports.
─────────────────────────────────────────────────────────────────────────────
"""

from .filters import (
    EndpointFilter,
    SensitiveDataRedactorFilter,
    DeduplicationFilter,
    ContextEnrichmentFilter,
    CompositeFilter,
    get_global_endpoint_filter,
    get_global_redactor_filter,
    create_standard_filter_pipeline,
    get_filter_stats,
    set_current_request_id,
    get_current_request_id,
    get_current_user_id,
    get_current_trace_id,
)
from .formatters import ColoredFormatter, PlainFileFormatter
from .handlers import UIStreamLogHandler, log_buffer, listeners
from .logger import (
    setup_logging,
    logger,
    get_logger,
    get_logs,
    TRACE,
    NOTICE,
    SUCCESS,
)

__all__ = [
    # Filters & Pipelines
    "EndpointFilter",
    "SensitiveDataRedactorFilter",
    "DeduplicationFilter",
    "ContextEnrichmentFilter",
    "CompositeFilter",
    "get_global_endpoint_filter",
    "get_global_redactor_filter",
    "create_standard_filter_pipeline",
    "get_filter_stats",
    "set_current_request_id",
    "get_current_request_id",
    "get_current_user_id",
    "get_current_trace_id",
    # Formatters
    "ColoredFormatter",
    "PlainFileFormatter",
    # Handlers & Buffers
    "UIStreamLogHandler",
    "log_buffer",
    "listeners",
    # Loggers & Helpers
    "setup_logging",
    "logger",
    "get_logger",
    "get_logs",
    "TRACE",
    "NOTICE",
    "SUCCESS",
]
