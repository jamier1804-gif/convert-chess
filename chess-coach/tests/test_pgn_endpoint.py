"""Endpoint tests for POST /games/parse."""

from fastapi.testclient import TestClient

from app.main import app
from tests.test_pgn import (
    GARBAGE,
    ILLEGAL_MOVE_PGN,
    MINIATURE_PGN,
    PGN_WITH_COMMENTS,
    VALID_PGN,
)

client = TestClient(app)


def test_parse_valid_pgn():
    resp = client.post("/games/parse", json={"pgn": VALID_PGN})
    assert resp.status_code == 200
    body = resp.json()
    assert body["event"] == "Test Match"
    assert body["white"] == "Alice"
    assert body["black"] == "Bob"
    assert body["result"] == "1-0"
    assert body["num_moves"] == 6
    assert body["moves_san"] == ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6"]
    assert len(body["positions"]) == 6
    assert body["positions"][0]["uci"] == "e2e4"
    assert body["final_fen"] == body["positions"][-1]["fen_after"]


def test_parse_miniature():
    resp = client.post("/games/parse", json={"pgn": MINIATURE_PGN})
    assert resp.status_code == 200
    assert resp.json()["moves_san"] == ["f3", "e5", "g4", "Qh4#"]


def test_parse_pgn_with_comments():
    resp = client.post("/games/parse", json={"pgn": PGN_WITH_COMMENTS})
    assert resp.status_code == 200
    assert resp.json()["moves_san"] == ["e4", "e5", "Nf3", "Nc6"]


def test_parse_illegal_pgn_returns_400():
    resp = client.post("/games/parse", json={"pgn": ILLEGAL_MOVE_PGN})
    assert resp.status_code == 400
    assert "Invalid PGN" in resp.json()["detail"]


def test_parse_garbage_returns_400():
    resp = client.post("/games/parse", json={"pgn": GARBAGE})
    assert resp.status_code == 400
    assert resp.json()["detail"]


def test_missing_pgn_field_returns_422():
    resp = client.post("/games/parse", json={})
    assert resp.status_code == 422
