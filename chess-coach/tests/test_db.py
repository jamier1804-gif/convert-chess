"""Unit tests for the SQLite persistence layer."""

from app.db import Database


def _db(tmp_path) -> Database:
    return Database(str(tmp_path / "unit.db"))


def test_analysis_roundtrip(tmp_path):
    db = _db(tmp_path)
    assert db.get_analysis("k") is None
    db.put_analysis("k", {"a": 1, "moves": [1, 2, 3]})
    assert db.get_analysis("k") == {"a": 1, "moves": [1, 2, 3]}
    db.close()


def test_analysis_replace(tmp_path):
    db = _db(tmp_path)
    db.put_analysis("k", {"v": 1})
    db.put_analysis("k", {"v": 2})
    assert db.get_analysis("k") == {"v": 2}
    db.close()


def test_explanation_roundtrip(tmp_path):
    db = _db(tmp_path)
    assert db.get_explanation("k") is None
    db.put_explanation("k", {"summary": "x"}, provider="fake", fallback_used=True)
    assert db.get_explanation("k") == {"summary": "x"}
    db.close()


def test_schema_is_idempotent(tmp_path):
    path = str(tmp_path / "again.db")
    Database(path).close()
    db2 = Database(path)  # re-opening runs CREATE TABLE IF NOT EXISTS again
    db2.put_analysis("k", {"ok": True})
    assert db2.get_analysis("k") == {"ok": True}
    db2.close()
