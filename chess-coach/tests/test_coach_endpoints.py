"""HTTP contract for /coach/explain-move, /coach/chat and legacy /coach/explain."""

import pytest
from fastapi.testclient import TestClient

from app.coach import CoachService, get_coach_service
from app.engine import get_engine_service
from app.evidence import EvidencePacketBuilder
from app.game_analysis import analyse_single_move
from app.main import app
from tests.fakes import make_fake_service

START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"


class CountingService(CoachService):
    """Deterministic-fallback service that counts coaching invocations."""

    def __init__(self, engine):
        super().__init__(None, engine, probe_depth=6)
        self.explain_calls = 0
        self.chat_calls = 0

    def explain_move(self, move, player_rating=1200, tone="serious"):
        self.explain_calls += 1
        return super().explain_move(move, player_rating, tone)

    def chat(self, **kwargs):
        self.chat_calls += 1
        return super().chat(**kwargs)


@pytest.fixture
def client():
    engine = make_fake_service()
    service = CountingService(engine)
    app.dependency_overrides[get_engine_service] = lambda: engine
    app.dependency_overrides[get_coach_service] = lambda: service
    with TestClient(app) as c:
        c.coach_service = service  # type: ignore[attr-defined]
        yield c
    app.dependency_overrides.clear()


def test_explain_move_contract(client):
    resp = client.post(
        "/coach/explain-move",
        json={"fen_before": START, "played_uci": "e2e4", "depth": 6},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert set(body) >= {"explanation", "move_label", "classification", "is_mistake"}
    assert body["explanation"]
    assert body["move_label"].startswith("1.")


def test_explain_move_rejects_bad_input(client):
    assert (
        client.post(
            "/coach/explain-move", json={"fen_before": "junk", "played_uci": "e2e4"}
        ).status_code
        == 400
    )
    assert (
        client.post(
            "/coach/explain-move", json={"fen_before": START, "played_uci": "e2e5"}
        ).status_code
        == 400
    )


def test_diagnose_move_returns_facts_without_narration(client):
    resp = client.post(
        "/coach/diagnose-move",
        json={"fen_before": START, "played_uci": "e2e4", "depth": 6},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert set(body) == {"analysis_report"}
    report = body["analysis_report"]
    assert report["played_move"] == "e4"
    assert "thinking_error" in report
    assert set(report["severity"]) == {"tactical_clarity", "trainability", "position_relevance"}
    # No LLM narration was invoked for this endpoint.
    assert client.coach_service.explain_calls == 0


def test_contrast_position_contract_with_fake_engine(client):
    # FakeEngine's synthetic scores never produce a real material_tactic, so
    # this exercises the "no recipe / nothing to contrast" branch — the real
    # flip-a-poisoned-pawn behaviour is covered by tests/test_contrast.py's
    # real-engine integration test.
    resp = client.post(
        "/coach/contrast-position",
        json={"fen_before": START, "played_uci": "e2e4", "depth": 6},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert set(body) == {"contrast", "thinking_error"}


def test_contrast_position_rejects_bad_input(client):
    assert (
        client.post(
            "/coach/contrast-position", json={"fen_before": "junk", "played_uci": "e2e4"}
        ).status_code
        == 400
    )


def test_diagnose_move_rejects_bad_input(client):
    assert (
        client.post(
            "/coach/diagnose-move", json={"fen_before": "junk", "played_uci": "e2e4"}
        ).status_code
        == 400
    )


def test_explain_move_is_not_cached_while_explanations_are_iterating(client):
    body = {"fen_before": START, "played_uci": "e2e4", "depth": 6}
    r1 = client.post("/coach/explain-move", json=body)
    r2 = client.post("/coach/explain-move", json=body)
    assert r1.json() == r2.json()
    assert client.coach_service.explain_calls == 2


def test_explain_move_tone_still_reaches_narrator_without_cache(client):
    body = {"fen_before": START, "played_uci": "e2e4", "depth": 6}
    client.post("/coach/explain-move", json=body)
    client.post("/coach/explain-move", json={**body, "tone": "roast"})
    assert client.coach_service.explain_calls == 2


def test_chat_contract_without_cache(client):
    body = {"fen": START, "question": "What is the best plan here?", "depth": 6}
    r1 = client.post("/coach/chat", json=body)
    assert r1.status_code == 200
    assert r1.json()["answer"]
    r2 = client.post("/coach/chat", json=body)
    assert r2.json() == r1.json()
    assert client.coach_service.chat_calls == 2


def test_chat_with_played_move_and_context(client):
    body = {
        "fen": START,
        "played_move": "e2e4",
        "question": "Why was that bad?",
        "context_positions": [
            {"fen": "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"}
        ],
        "conversation_history": [{"role": "user", "content": "hi"}],
        "depth": 6,
    }
    resp = client.post("/coach/chat", json=body)
    assert resp.status_code == 200
    assert resp.json()["answer"]


def test_chat_illegal_played_move_still_answers_about_position(client):
    resp = client.post(
        "/coach/chat",
        json={"fen": START, "played_move": "e7e5", "question": "thoughts?", "depth": 6},
    )
    assert resp.status_code == 200
    assert resp.json()["answer"]


def test_chat_rejects_bad_fen(client):
    resp = client.post("/coach/chat", json={"fen": "junk", "question": "hi"})
    assert resp.status_code == 400


def test_legacy_explain_accepts_evidence_packet(client):
    move = analyse_single_move(START, "e2e4", make_fake_service(), depth=6, multipv=2)
    packet = EvidencePacketBuilder().build(move)
    resp = client.post(
        "/coach/explain", json={"evidence_packet": packet, "player_rating": 1200}
    )
    assert resp.status_code == 200
    assert resp.json()["explanation"]


def test_legacy_explain_rejects_incomplete_packet(client):
    resp = client.post("/coach/explain", json={"evidence_packet": {"move_label": "x"}})
    assert resp.status_code == 400


def test_question_endpoint_routes_candidate_workflow(client):
    resp = client.post("/coach/question", json={
        "fen": START,
        "selected_move": "e4",
        "user_question": "Why not e4?",
        "depth": 6,
        "multipv": 5,
    })
    assert resp.status_code == 200
    body = resp.json()
    assert body["question_type"] == "why_not_candidate"
    assert body["report"]["candidate_move"] == "e4"
    assert body["answer"]


def test_question_endpoint_requires_selected_candidate(client):
    resp = client.post("/coach/question", json={
        "fen": START,
        "user_question": "Why can't I take?",
        "depth": 6,
    })
    assert resp.status_code == 400
