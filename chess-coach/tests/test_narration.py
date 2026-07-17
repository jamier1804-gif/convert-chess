"""Narration economics: templates by default, OpenAI as optional polish only."""

import json
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from app.analysis.pipeline import AnalysisPipeline
from app.coach import CoachService, get_coach_service
from app.engine import get_engine_service
from app.explanation.narrator import (
    StructuredNarrator,
    build_narrator,
    deterministic_followup,
    deterministic_game_summary,
)
from app.explanation.openai_provider import OpenAINarrationProvider
from app.main import app
from tests.fakes import make_fake_service

START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"


class FakeOpenAIClient:
    """Mimics openai.OpenAI().chat.completions.create; records every request."""

    def __init__(self, replies=None, error: Exception | None = None):
        self.requests: list[dict] = []
        self.replies = list(replies or [])
        self.error = error
        self.chat = SimpleNamespace(completions=SimpleNamespace(create=self._create))

    def _create(self, **kwargs):
        self.requests.append(kwargs)
        if self.error is not None:
            raise self.error
        text = self.replies.pop(0) if self.replies else "Polished explanation."
        return SimpleNamespace(
            choices=[SimpleNamespace(message=SimpleNamespace(content=text))],
            usage=SimpleNamespace(prompt_tokens=52, completion_tokens=31),
        )


def make_provider(replies=None, error=None) -> tuple[OpenAINarrationProvider, FakeOpenAIClient]:
    client = FakeOpenAIClient(replies=replies, error=error)
    provider = OpenAINarrationProvider(api_key="test-key", client=client)
    return provider, client


FOLLOWUP_REPORT = {
    "question_type": "why_move_bad",
    "classification": "mistake",
    "played_move": "h3",
    "played_refutation": ["d4", "exd4"],
    "fen_before": "SECRET-FEN-MUST-NOT-LEAVE",
    "validated_cause": {"type": "allows_pawn_break", "summary": "Allows the ...d4 break.", "confidence": 0.9},
    "confidence": 0.9,
}


# --------------------------------------------------------------------------- #
# 1 — template mode makes zero OpenAI calls                                    #
# --------------------------------------------------------------------------- #


def test_template_mode_makes_zero_openai_calls():
    provider, client = make_provider()
    narrator = StructuredNarrator(provider=provider, mode="template", cache={})
    text = narrator.followup(FOLLOWUP_REPORT)
    assert text == deterministic_followup(FOLLOWUP_REPORT)
    assert client.requests == []
    assert provider.calls == 0
    assert narrator.last_narration["source"] == "template"


def test_build_narrator_defaults_to_template_without_key():
    narrator = build_narrator()
    assert narrator.mode == "template"
    assert narrator.provider is None


# --------------------------------------------------------------------------- #
# 2 — polish payload is tiny (no FEN/PGN/full report)                          #
# --------------------------------------------------------------------------- #


def test_polish_sends_only_tiny_rewrite_payload():
    provider, client = make_provider()
    narrator = StructuredNarrator(provider=provider, mode="openai_polish", cache={})
    narrator.followup(FOLLOWUP_REPORT, level="intermediate", max_words=150)
    assert len(client.requests) == 1
    request = client.requests[0]
    assert request["model"] == "gpt-4.1-nano"
    assert request["max_completion_tokens"] == 120
    system, user = request["messages"]
    assert "Add no new" in system["content"]  # facts stay locked; voice may change
    payload = json.loads(user["content"])
    assert set(payload) == {"template_explanation", "style", "max_words", "forbidden_claims"}
    assert payload["max_words"] <= 120
    assert "SECRET-FEN-MUST-NOT-LEAVE" not in user["content"]
    assert "fen" not in user["content"].lower()
    assert narrator.last_narration["source"] == "openai_polished"
    assert narrator.last_narration["model"] == "gpt-4.1-nano"
    assert narrator.last_narration["input_tokens"] == 52


def test_gpt5_polish_sends_minimal_reasoning_effort():
    client = FakeOpenAIClient()
    provider = OpenAINarrationProvider(
        api_key="test-key", client=client, polish_model="gpt-5-nano"
    )
    narrator = StructuredNarrator(provider=provider, mode="openai_polish", cache={})
    narrator.followup(FOLLOWUP_REPORT, level="intermediate", max_words=150)
    request = client.requests[0]
    assert request["model"] == "gpt-5-nano"
    assert request["reasoning_effort"] == "minimal"
    assert "max_tokens" not in request
    # Premium (structured-evidence) calls think a little; polish stays minimal.
    _, premium_client = None, FakeOpenAIClient()
    premium_provider = OpenAINarrationProvider(
        api_key="test-key", client=premium_client, premium_model="gpt-5-nano"
    )
    premium_provider.premium("sys", "{}")
    assert premium_client.requests[0]["reasoning_effort"] == "low"
    # Non-GPT-5 models must not receive the reasoning param.
    provider41, client41 = make_provider()
    narrator41 = StructuredNarrator(provider=provider41, mode="openai_polish", cache={})
    narrator41.followup(FOLLOWUP_REPORT, level="intermediate", max_words=150)
    assert "reasoning_effort" not in client41.requests[0]


def test_premium_mode_uses_premium_model_and_structured_payload():
    provider, client = make_provider(replies=["The main issue is the ...d4 break."])
    narrator = StructuredNarrator(provider=provider, mode="openai_premium", cache={})
    narrator.followup(FOLLOWUP_REPORT)
    assert client.requests[0]["model"] == "gpt-4.1"
    assert "report" in json.loads(client.requests[0]["messages"][1]["content"])


def test_hybrid_polishes_followups_and_uses_premium_for_summaries():
    provider, client = make_provider(replies=["Fine.", "The game was clean overall."])
    narrator = StructuredNarrator(provider=provider, mode="hybrid", cache={})
    narrator.followup(FOLLOWUP_REPORT)
    narrator.game_review({"critical_moments": [], "themes": []})
    assert client.requests[0]["model"] == "gpt-4.1-nano"
    assert client.requests[1]["model"] == "gpt-4.1"


# --------------------------------------------------------------------------- #
# 3/4 — API errors and validation failures fall back to the template           #
# --------------------------------------------------------------------------- #


def test_api_error_falls_back_to_template():
    provider, _ = make_provider(error=RuntimeError("connection dropped"))
    narrator = StructuredNarrator(provider=provider, mode="openai_polish", cache={})
    text = narrator.followup(FOLLOWUP_REPORT)
    assert text == deterministic_followup(FOLLOWUP_REPORT)
    assert narrator.last_narration["source"] == "openai_fallback"
    assert narrator.last_narration["fallback_reason"] == "api_error"


def test_quota_error_maps_to_quota_reason():
    provider, _ = make_provider(error=RuntimeError("quota exceeded"))
    narrator = StructuredNarrator(provider=provider, mode="openai_polish", cache={})
    text = narrator.followup(FOLLOWUP_REPORT)
    assert text == deterministic_followup(FOLLOWUP_REPORT)
    assert narrator.last_narration["fallback_reason"] == "quota_error"


def test_validation_failure_falls_back_to_template():
    provider, _ = make_provider(replies=["This wins a queen and forces mate."])
    narrator = StructuredNarrator(provider=provider, mode="openai_polish", cache={})
    text = narrator.followup(FOLLOWUP_REPORT)
    assert text == deterministic_followup(FOLLOWUP_REPORT)
    assert narrator.last_narration["source"] == "openai_fallback"
    assert narrator.last_narration["fallback_reason"] == "validation_failed"


# --------------------------------------------------------------------------- #
# 5 — cache prevents duplicate OpenAI calls                                    #
# --------------------------------------------------------------------------- #


def test_cache_prevents_duplicate_openai_calls():
    provider, client = make_provider()
    cache: dict = {}
    first = StructuredNarrator(provider=provider, mode="openai_polish", cache=cache)
    second = StructuredNarrator(provider=provider, mode="openai_polish", cache=cache)
    text_a = first.followup(FOLLOWUP_REPORT)
    text_b = second.followup(FOLLOWUP_REPORT)
    assert text_a == text_b
    assert provider.calls == 1
    assert len(client.requests) == 1
    assert first.last_narration["cache_hit"] is False
    assert second.last_narration["cache_hit"] is True


# --------------------------------------------------------------------------- #
# 6 — low-confidence templates stay low-confidence                             #
# --------------------------------------------------------------------------- #


def test_low_confidence_uncertainty_survives_polish():
    report = AnalysisPipeline(make_fake_service()).analyse_move(START, "e2e4", depth=6, multipv=1)
    assert report.confidence == "low"
    # A rewrite that drops the uncertainty is rejected → deterministic template
    # (which says "subtle") is returned instead.
    provider, _ = make_provider(replies=["e4 was definitely a big mistake."])
    narrator = StructuredNarrator(provider=provider, mode="openai_polish", cache={})
    text = narrator.explain(report)
    assert narrator.last_narration["fallback_reason"] == "validation_failed"
    assert "subtle" in text.lower()
    # A rewrite that keeps the uncertainty passes.
    provider2, _ = make_provider(replies=["This looks like a subtle engine preference rather than a tactic."])
    narrator2 = StructuredNarrator(provider=provider2, mode="openai_polish", cache={})
    polished = narrator2.explain(report)
    assert narrator2.last_narration["source"] == "openai_polished"
    assert "subtle" in polished.lower()


# --------------------------------------------------------------------------- #
# 7 — full-game review respects the LLM budget                                 #
# --------------------------------------------------------------------------- #


def test_game_review_budget_zero_means_no_calls():
    provider, client = make_provider()
    narrator = StructuredNarrator(provider=provider, mode="openai_polish", llm_budget=0, cache={})
    text = narrator.game_review({"critical_moments": [], "themes": []})
    assert text == deterministic_game_summary({"critical_moments": [], "themes": []})
    assert client.requests == []
    assert narrator.last_narration["fallback_reason"] == "budget_exceeded"
    assert narrator.can_call_llm() is False


def test_game_review_budget_caps_moment_polish():
    provider, client = make_provider(replies=["Clean game.", "Card one.", "Card two."])
    narrator = StructuredNarrator(provider=provider, mode="openai_polish", llm_budget=2, cache={})
    narrator.game_review({"critical_moments": [], "themes": []})     # call 1
    assert narrator.can_call_llm() is True
    narrator.polish_text("h3 is a mistake.", lambda text: True)      # call 2
    assert narrator.can_call_llm() is False                          # budget spent
    result = narrator.polish_text("Second card.", lambda text: True)
    assert result == "Second card."                                  # template, no call
    assert provider.calls == 2


@pytest.fixture
def client():
    engine = make_fake_service()
    service = CoachService(None, engine, probe_depth=6)
    app.dependency_overrides[get_engine_service] = lambda: engine
    app.dependency_overrides[get_coach_service] = lambda: service
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def test_game_review_endpoint_defaults_to_template_narration(client):
    body = client.post(
        "/coach/game-review",
        json={"pgn": "1. e4 e5 2. Nf3 Nc6", "options": {"shallow_depth": 6, "deep_depth": 10, "multipv": 3}},
    ).json()
    narration = body["metadata"]["narration"]
    assert narration["source"] == "template"
    assert narration["llm_budget"] == 0
    assert narration["llm_calls_used"] == 0


def test_explain_move_endpoint_reports_template_narration(client):
    body = client.post(
        "/coach/explain-move",
        json={"fen_before": START, "played_uci": "e2e4", "depth": 6},
    ).json()
    assert body["narration"]["source"] == "template"


def test_question_endpoint_reports_template_narration(client):
    body = client.post(
        "/coach/question",
        json={"fen": START, "move_played": "e2e4", "user_question": "Why was this bad?", "depth": 6, "multipv": 3},
    ).json()
    assert body["narration"]["source"] == "template"