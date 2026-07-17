"""Endpoint tests for POST /engine/analyse-position (no Stockfish required).

The engine dependency is overridden with a FakeEngine-backed service.
"""

import chess
import pytest
from fastapi.testclient import TestClient

from app.engine import get_engine_service
from app.main import app
from tests.fakes import make_fake_service

START_FEN = chess.STARTING_FEN


@pytest.fixture
def client():
    app.dependency_overrides[get_engine_service] = lambda: make_fake_service()
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def test_analyse_position_returns_expected_shape(client):
    resp = client.post(
        "/engine/analyse-position",
        json={"fen": START_FEN, "depth": 12, "multipv": 3},
    )
    assert resp.status_code == 200
    body = resp.json()

    assert body["fen"].startswith("rnbqkbnr")
    assert body["depth"] == 12
    assert len(body["lines"]) == 3

    top = body["lines"][0]
    assert top["rank"] == 1
    assert top["move"] == "g1h3"
    assert top["san"] == "Nh3"
    assert top["score_cp"] == 30
    assert top["mate"] is None
    assert isinstance(top["pv_uci"], list) and top["pv_uci"]
    assert isinstance(top["pv_san"], list) and top["pv_san"]


def test_mate_score_serialized(client):
    app.dependency_overrides[get_engine_service] = lambda: make_fake_service(
        mate_first=2
    )
    resp = client.post(
        "/engine/analyse-position",
        json={"fen": START_FEN, "depth": 10, "multipv": 1},
    )
    assert resp.status_code == 200
    top = resp.json()["lines"][0]
    assert top["mate"] == 2
    assert top["score_cp"] is None


def test_invalid_fen_returns_400(client):
    resp = client.post(
        "/engine/analyse-position",
        json={"fen": "totally invalid", "depth": 10, "multipv": 1},
    )
    assert resp.status_code == 400
    assert "Invalid FEN" in resp.json()["detail"]


def test_multipv_out_of_range_rejected_by_validation(client):
    resp = client.post(
        "/engine/analyse-position",
        json={"fen": START_FEN, "depth": 10, "multipv": 99},
    )
    assert resp.status_code == 422  # pydantic validation (le=10)


def test_depth_out_of_range_rejected_by_validation(client):
    resp = client.post(
        "/engine/analyse-position",
        json={"fen": START_FEN, "depth": 0, "multipv": 1},
    )
    assert resp.status_code == 422  # pydantic validation (ge=1)
