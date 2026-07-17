"""Endpoint tests for POST /games/mistakes and classification in /games/analyse."""

import pytest
from fastapi.testclient import TestClient

from app.engine import get_engine_service
from app.main import app
from tests.fakes import make_fake_service

MINIATURE_PGN = "1. f3 e5 2. g4 Qh4# 0-1"


def _use_engine(factory):
    app.dependency_overrides[get_engine_service] = factory


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def test_analyse_includes_classification(client):
    _use_engine(lambda: make_fake_service())
    resp = client.post(
        "/games/analyse",
        json={"pgn": MINIATURE_PGN, "depth": 6, "multipv": 1, "side": "both"},
    )
    assert resp.status_code == 200
    moves = resp.json()["analysed_moves"]
    # FakeEngine yields a fixed loss of 60 for non-terminal moves => inaccuracy.
    assert moves[0]["classification"] == "inaccuracy"
    # The mating move ends the game (delivered) => ok, with an empty punishment line.
    assert moves[-1]["classification"] == "ok"
    assert moves[-1]["played_continuation_san"] == []


def test_mistakes_shape_and_fields(client):
    _use_engine(lambda: make_fake_service())
    resp = client.post(
        "/games/mistakes",
        json={"pgn": MINIATURE_PGN, "depth": 6, "multipv": 2, "side": "both", "limit": 5},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert set(body.keys()) == {"game_summary", "mistakes"}

    m = body["mistakes"][0]
    expected_fields = {
        "move_number", "ply", "side", "classification",
        "played_san", "played_uci", "best_san", "best_uci",
        "eval_before", "eval_after", "eval_loss_cp",
        "best_line_san", "best_line_uci",
        "played_line_san", "played_line_uci",
        "fen_before", "fen_after",
    }
    assert expected_fields <= set(m.keys())
    # played_line starts with the played move itself.
    assert m["played_line_san"][0] == m["played_san"]
    assert m["played_line_uci"][0] == m["played_uci"]
    assert m["best_line_san"]  # best line present


def test_mistakes_limit_and_sort_allowed_mate_first(client):
    # mate_first makes every non-terminal move hand the opponent a mate =>
    # allowed_mate, so we can verify the pipeline surfaces and ranks them.
    _use_engine(lambda: make_fake_service(mate_first=3))
    resp = client.post(
        "/games/mistakes",
        json={"pgn": MINIATURE_PGN, "depth": 6, "multipv": 1, "side": "both", "limit": 2},
    )
    assert resp.status_code == 200
    mistakes = resp.json()["mistakes"]
    assert len(mistakes) == 2  # limit respected
    assert mistakes[0]["classification"] == "allowed_mate"
    assert mistakes[0]["eval_after"]["mate"] is not None


def test_mistakes_invalid_pgn_returns_400(client):
    _use_engine(lambda: make_fake_service())
    resp = client.post("/games/mistakes", json={"pgn": "garbage", "limit": 5})
    assert resp.status_code == 400


def test_mistakes_invalid_limit_returns_422(client):
    _use_engine(lambda: make_fake_service())
    resp = client.post(
        "/games/mistakes", json={"pgn": MINIATURE_PGN, "limit": 0}
    )
    assert resp.status_code == 422
