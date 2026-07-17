"""Narration observability: cost estimation, error taxonomy, event logging.

Events carry only whitelisted, structured fields — never PGNs, FENs, user
prompts, or secrets. Position identifiers may only appear in logs when debug
logging is explicitly enabled elsewhere; this module never includes them.
"""

from __future__ import annotations

import json
import logging
from typing import Any, Optional

logger = logging.getLogger("narration")

# Per-token USD pricing. Single source of truth — update here when models or
# prices change. Unknown models estimate as None (never a guess, never a crash).
MODEL_PRICING_PER_TOKEN: dict[str, dict[str, float]] = {
    "gpt-4.1-nano": {"input": 0.10 / 1_000_000, "output": 0.40 / 1_000_000},
    "gpt-4.1": {"input": 2.00 / 1_000_000, "output": 8.00 / 1_000_000},
    "gpt-5-nano": {"input": 0.05 / 1_000_000, "output": 0.40 / 1_000_000},
}

# Normalized fallback taxonomy (16F). Everything the narrator reports must be
# one of these; raw exception strings stay in server logs only.
FALLBACK_REASONS = {
    "no_api_key", "llm_disabled", "budget_exceeded", "api_error",
    "quota_error", "timeout", "validation_failed", "cache_hit",
    "runner_error", "unknown",
}


def estimate_cost_usd(
    model: Optional[str],
    input_tokens: Optional[int],
    output_tokens: Optional[int],
) -> Optional[float]:
    """input*price + output*price, or None when model/usage is unknown."""
    pricing = MODEL_PRICING_PER_TOKEN.get(model or "")
    if pricing is None or input_tokens is None or output_tokens is None:
        return None
    try:
        return round(input_tokens * pricing["input"] + output_tokens * pricing["output"], 8)
    except (TypeError, ValueError):
        return None


def classify_llm_error(exc: Exception) -> str:
    """Map provider exceptions to the sanitized taxonomy (16F)."""
    name = type(exc).__name__.lower()
    message = str(exc).lower()
    if "ratelimit" in name or "quota" in name or "rate limit" in message or "quota" in message:
        return "quota_error"
    if "timeout" in name or "timed out" in message:
        return "timeout"
    if "api" in name or "connection" in name or "openai" in name:
        return "api_error"
    return "api_error"


def confidence_label(value: Any) -> Optional[str]:
    """Normalize float or label confidence to high/medium/low for events."""
    if isinstance(value, str):
        return value if value in {"high", "medium", "low"} else None
    if isinstance(value, (int, float)):
        return "high" if value >= 0.8 else "medium" if value >= 0.55 else "low"
    return None


def log_narration_event(
    *,
    request_type: str,
    mode: str,
    meta: Optional[dict],
    report_type: Optional[str] = None,
    confidence: Any = None,
    cause_type: Optional[str] = None,
    duration_ms: Optional[int] = None,
) -> dict:
    """Emit one structured coach_narration event. Whitelisted fields only."""
    meta = meta if isinstance(meta, dict) else {}
    event = {
        "event": "coach_narration",
        "request_type": request_type,
        "narration_source": meta.get("source"),
        "model": meta.get("model"),
        "cache_hit": bool(meta.get("cache_hit")),
        "fallback_reason": meta.get("fallback_reason"),
        "input_tokens": meta.get("input_tokens"),
        "output_tokens": meta.get("output_tokens"),
        "estimated_cost_usd": meta.get("estimated_cost_usd"),
        "mode": mode,
        "report_type": report_type,
        "confidence": confidence_label(confidence),
        "cause_type": cause_type if isinstance(cause_type, str) else None,
        "duration_ms": duration_ms,
    }
    logger.info("%s", json.dumps(event, sort_keys=True))
    return event
