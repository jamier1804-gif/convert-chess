"""Endpoint tests for POST /games/analyse (mocked engine)."""

import pytest
from fastapi.testclient import TestClient

from app.engine import get_engine_service
from app.main import app
from tests.fakes import make_fake_service

MINIATURE_PGN = "1. f3 e5 2. g4 Qh4# 0-1"


@pytest.fixture
def client():
    app.dependency_overrides[get_engine_service] = lambda: make_fake_service()
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def test_analyse_response_shape(client):
    resp = client.post(
        "/games/analyse",
        json={"pgn": MINIATURE_PGN, "depth": 6, "multipv": 2, "side": "both"},
    )
    assert resp.status_code == 200
    body = resp.json()

    assert set(body.keys()) == {"game_summary", "analysed_moves"}
    assert body["game_summary"]["analysed_move_count"] == 4
    assert len(body["analysed_moves"]) == 4

    first = body["analysed_moves"][0]
    assert first["san"] == "f3"
    assert first["eval_before"]["cp"] == 30
    assert first["eval_after"]["cp"] == -30
    assert first["eval_loss_cp"] == 60
    assert first["best_move_uci"] == "g1h3"
    assert len(first["lines_before"]) == 2

    mate_move = body["analysed_moves"][-1]
    assert mate_move["eval_after"]["mate"] == 0
    assert mate_move["eval_loss_cp"] == 0


def test_side_filter_endpoint(client):
    resp = client.post(
        "/games/analyse",
        json={"pgn": MINIATURE_PGN, "depth": 6, "multipv": 1, "side": "white"},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["game_summary"]["side"] == "white"
    assert [m["san"] for m in body["analysed_moves"]] == ["f3", "g4"]


def test_invalid_pgn_returns_400(client):
    resp = client.post(
        "/games/analyse",
        json={"pgn": "not a real game", "depth": 6, "multipv": 1, "side": "both"},
    )
    assert resp.status_code == 400


def test_invalid_side_returns_422(client):
    resp = client.post(
        "/games/analyse",
        json={"pgn": MINIATURE_PGN, "side": "sideways"},
    )
    assert resp.status_code == 422
