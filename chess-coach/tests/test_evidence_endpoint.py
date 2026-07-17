"""Endpoint tests for POST /games/evidence-packets (mocked engine)."""

import pytest
from fastapi.testclient import TestClient

from app.engine import get_engine_service
from app.main import app
from tests.fakes import make_fake_service

# A short, valid trap game with several inaccuracies/blunders and a final mate.
PGN = "1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3#"


@pytest.fixture
def client():
    app.dependency_overrides[get_engine_service] = lambda: make_fake_service()
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def test_evidence_packets_shape(client):
    resp = client.post(
        "/games/evidence-packets",
        json={"pgn": PGN, "depth": 6, "multipv": 2, "side": "both", "limit": 5},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert set(body.keys()) == {"game_summary", "evidence_packets"}

    packets = body["evidence_packets"]
    assert packets, "expected at least one packet"
    for p in packets:
        # Confidence and motif confidences are constrained by the response model.
        assert p["confidence"] in {"low", "medium", "high"}
        assert p["allowed_claims"]  # never empty — at least the classification
        assert p["verified_board_facts"]
        assert p["played_move"]["san"]
        assert "mistake_id" in p


def test_limit_is_respected(client):
    resp = client.post(
        "/games/evidence-packets",
        json={"pgn": PGN, "depth": 6, "multipv": 1, "side": "both", "limit": 1},
    )
    assert resp.status_code == 200
    assert len(resp.json()["evidence_packets"]) <= 1


def test_invalid_pgn_returns_400(client):
    resp = client.post("/games/evidence-packets", json={"pgn": "nonsense", "limit": 3})
    assert resp.status_code == 400


def test_invalid_limit_returns_422(client):
    resp = client.post(
        "/games/evidence-packets", json={"pgn": PGN, "limit": 999}
    )
    assert resp.status_code == 422
