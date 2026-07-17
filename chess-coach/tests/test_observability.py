"""Milestone 16 — narration/cost observability: pricing, taxonomy, aggregates, log safety."""

import json
import logging

import pytest
from fastapi.testclient import TestClient

from app.coach import CoachService, get_coach_service
from app.engine import get_engine_service
from app.explanation.narrator import StructuredNarrator
from app.explanation.telemetry import (
    classify_llm_error,
    confidence_label,
    estimate_cost_usd,
    log_narration_event,
)
from app.main import app
from tests.fakes import make_fake_service
from tests.test_narration import FOLLOWUP_REPORT, make_provider

START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"


# --------------------------------------------------------------------------- #
# 16B — cost estimation                                                        #
# --------------------------------------------------------------------------- #


def test_known_model_cost_estimate():
    cost = estimate_cost_usd("gpt-4.1-nano", 1000, 500)
    assert cost == pytest.approx(1000 * 0.10 / 1e6 + 500 * 0.40 / 1e6)
    premium = estimate_cost_usd("gpt-4.1", 1000, 500)
    assert premium > cost


def test_unknown_model_and_missing_usage_give_null_cost():
    assert estimate_cost_usd("gpt-9-experimental", 1000, 500) is None
    assert estimate_cost_usd(None, 1000, 500) is None
    assert estimate_cost_usd("gpt-4.1-nano", None, 500) is None
    assert estimate_cost_usd("gpt-4.1-nano", 1000, None) is None


def test_polished_narration_metadata_includes_cost():
    provider, _ = make_provider()
    narrator = StructuredNarrator(provider=provider, mode="openai_polish", cache={})
    narrator.followup(FOLLOWUP_REPORT)
    meta = narrator.last_narration
    assert meta["source"] == "openai_polished"
    assert meta["estimated_cost_usd"] == pytest.approx(52 * 0.10 / 1e6 + 31 * 0.40 / 1e6)


def test_template_narration_metadata_has_null_cost():
    narrator = StructuredNarrator(mode="template", cache={})
    narrator.followup(FOLLOWUP_REPORT)
    assert narrator.last_narration["estimated_cost_usd"] is None


# --------------------------------------------------------------------------- #
# 16F — failure taxonomy                                                       #
# --------------------------------------------------------------------------- #


class FakeRateLimitError(Exception):
    pass


class FakeAPITimeoutError(Exception):
    pass


def test_error_taxonomy_mapping():
    assert classify_llm_error(FakeRateLimitError("429")) == "quota_error"
    assert classify_llm_error(RuntimeError("You exceeded your current quota")) == "quota_error"
    assert classify_llm_error(FakeAPITimeoutError("no response")) == "timeout"
    assert classify_llm_error(RuntimeError("request timed out")) == "timeout"
    assert classify_llm_error(RuntimeError("boom")) == "api_error"


def test_no_api_key_reason_when_mode_wants_openai():
    narrator = StructuredNarrator(provider=None, mode="openai_polish", cache={})
    text = narrator.followup(FOLLOWUP_REPORT)
    assert text  # template served
    assert narrator.last_narration["source"] == "template"
    assert narrator.last_narration["fallback_reason"] == "no_api_key"


def test_template_mode_is_not_a_fallback():
    narrator = StructuredNarrator(mode="template", cache={})
    narrator.followup(FOLLOWUP_REPORT)
    assert narrator.last_narration["fallback_reason"] is None


# --------------------------------------------------------------------------- #
# 16A — structured events                                                      #
# --------------------------------------------------------------------------- #


def test_event_shape_and_confidence_normalization(caplog):
    with caplog.at_level(logging.INFO, logger="narration"):
        event = log_narration_event(
            request_type="followup", mode="openai_polish",
            meta={"source": "openai_polished", "model": "gpt-4.1-nano", "cache_hit": False,
                  "fallback_reason": None, "input_tokens": 52, "output_tokens": 31,
                  "estimated_cost_usd": 0.00004},
            report_type="question_report", confidence=0.9,
            cause_type="allows_pawn_break", duration_ms=31,
        )
    assert event["event"] == "coach_narration"
    assert event["confidence"] == "high"
    assert event["narration_source"] == "openai_polished"
    assert event["estimated_cost_usd"] == 0.00004
    logged = json.loads(caplog.records[-1].message)
    assert logged == event


def test_confidence_label_handles_floats_labels_and_junk():
    assert confidence_label("low") == "low"
    assert confidence_label(0.9) == "high"
    assert confidence_label(0.6) == "medium"
    assert confidence_label(0.2) == "low"
    assert confidence_label("weird") is None
    assert confidence_label(None) is None


def test_event_is_safe_with_missing_meta():
    event = log_narration_event(request_type="followup", mode="template", meta=None)
    assert event["narration_source"] is None
    assert event["cache_hit"] is False
    assert event["estimated_cost_usd"] is None


def test_narrator_emits_events_without_pgn_fen_or_prompt(caplog):
    provider, _ = make_provider()
    narrator = StructuredNarrator(provider=provider, mode="openai_polish", cache={})
    with caplog.at_level(logging.INFO, logger="narration"):
        narrator.followup(FOLLOWUP_REPORT)
    events = [r.message for r in caplog.records if "coach_narration" in r.message]
    assert events, "expected a coach_narration event"
    for message in events:
        assert "SECRET-FEN-MUST-NOT-LEAVE" not in message
        assert "pgn" not in message.lower()
        parsed = json.loads(message)
        assert parsed["cause_type"] == "allows_pawn_break"
        assert parsed["duration_ms"] >= 0


# --------------------------------------------------------------------------- #
# 16C — per-review aggregation                                                 #
# --------------------------------------------------------------------------- #


@pytest.fixture
def client():
    engine = make_fake_service()
    service = CoachService(None, engine, probe_depth=6)
    app.dependency_overrides[get_engine_service] = lambda: engine
    app.dependency_overrides[get_coach_service] = lambda: service
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def test_template_review_reports_zero_llm_calls_and_cost(client):
    body = client.post(
        "/coach/game-review",
        json={"pgn": "1. e4 e5 2. Nf3 Nc6", "options": {"shallow_depth": 6, "deep_depth": 10, "multipv": 3}},
    ).json()
    usage = body["metadata"]["narration_usage"]
    assert usage["mode"] == "template"
    assert usage["llm_calls"] == 0
    assert usage["estimated_cost_usd"] == 0.0
    assert usage["input_tokens"] == 0 and usage["output_tokens"] == 0
    assert usage["sources"].get("template", 0) >= 1
    assert "openai_polished" not in usage["sources"]


def test_polished_review_aggregates_calls_tokens_and_cost():
    provider, _ = make_provider(replies=["Clean game.", "Card one polished.", "Card two polished."])
    narrator = StructuredNarrator(provider=provider, mode="openai_polish", llm_budget=5, cache={})
    narrator.game_review({"critical_moments": [], "themes": []})
    narrator.polish_text("h3 was a mistake.", lambda text: True)
    narrator.polish_text("Nf3 was fine.", lambda text: True)
    usage = narrator.usage_summary()
    assert usage["llm_calls"] == 3
    assert usage["sources"] == {"openai_polished": 3}
    assert usage["input_tokens"] == 3 * 52
    assert usage["output_tokens"] == 3 * 31
    assert usage["estimated_cost_usd"] == pytest.approx(3 * (52 * 0.10 / 1e6 + 31 * 0.40 / 1e6))
    assert usage["fallbacks"] == 0


def test_budget_exhausted_review_records_fallback_counts():
    provider, client_fake = make_provider(replies=["Clean game."])
    narrator = StructuredNarrator(provider=provider, mode="openai_polish", llm_budget=1, cache={})
    narrator.game_review({"critical_moments": [], "themes": []})   # uses the only call
    narrator.polish_text("Card one.", lambda text: True)           # budget exceeded → template
    narrator.polish_text("Card two.", lambda text: True)           # budget exceeded → template
    usage = narrator.usage_summary()
    assert usage["llm_calls"] == 1
    assert len(client_fake.requests) == 1                          # OpenAI never called again
    assert usage["sources"] == {"openai_polished": 1, "template": 2}
    assert usage["fallbacks"] == 2
    assert narrator.last_narration["fallback_reason"] == "budget_exceeded"


def test_cache_hits_counted_without_double_billing():
    provider, _ = make_provider()
    cache: dict = {}
    narrator = StructuredNarrator(provider=provider, mode="openai_polish", cache=cache)
    narrator.followup(FOLLOWUP_REPORT)
    narrator.followup(FOLLOWUP_REPORT)   # cache hit
    usage = narrator.usage_summary()
    assert usage["llm_calls"] == 1
    assert usage["cache_hits"] == 1
    assert usage["input_tokens"] == 52   # counted once, not twice
    assert usage["sources"]["openai_polished"] == 2