"""SQLite persistence for the chess-coach MVP.

Two caches, so repeated requests don't re-run Stockfish or the LLM:

* ``analysis_cache`` — full ``GameAnalysis`` JSON keyed by (pgn, depth, multipv,
  side). Engine analysis is the expensive step; this makes it pay-once.
* ``explanations`` — a coach explanation keyed by (packet, rating, tone,
  provider), with a flag for whether the safe fallback was used.

Deliberately dependency-free (stdlib ``sqlite3``) and thread-safe via a single
connection guarded by a lock, which is plenty for the MVP's request volume.
"""

from __future__ import annotations

import json
import sqlite3
import threading
import time
from functools import lru_cache
from typing import Optional

from .config import get_settings

_SCHEMA = """
CREATE TABLE IF NOT EXISTS analysis_cache (
    key        TEXT PRIMARY KEY,
    payload    TEXT NOT NULL,
    created_at REAL NOT NULL
);
CREATE TABLE IF NOT EXISTS explanations (
    key           TEXT PRIMARY KEY,
    payload       TEXT NOT NULL,
    provider      TEXT,
    fallback_used INTEGER NOT NULL DEFAULT 0,
    created_at    REAL NOT NULL
);
"""


class Database:
    def __init__(self, path: str) -> None:
        self.path = path
        self._lock = threading.Lock()
        self._conn = sqlite3.connect(path, check_same_thread=False)
        self._conn.row_factory = sqlite3.Row
        with self._lock:
            self._conn.executescript(_SCHEMA)
            self._conn.commit()

    # -- analysis cache -------------------------------------------------- #

    def get_analysis(self, key: str) -> Optional[dict]:
        return self._get("analysis_cache", key)

    def put_analysis(self, key: str, payload: dict) -> None:
        with self._lock:
            self._conn.execute(
                "INSERT OR REPLACE INTO analysis_cache (key, payload, created_at) "
                "VALUES (?, ?, ?)",
                (key, json.dumps(payload), time.time()),
            )
            self._conn.commit()

    # -- explanation cache ----------------------------------------------- #

    def get_explanation(self, key: str) -> Optional[dict]:
        return self._get("explanations", key)

    def put_explanation(
        self, key: str, payload: dict, provider: str, fallback_used: bool
    ) -> None:
        with self._lock:
            self._conn.execute(
                "INSERT OR REPLACE INTO explanations "
                "(key, payload, provider, fallback_used, created_at) "
                "VALUES (?, ?, ?, ?, ?)",
                (key, json.dumps(payload), provider, int(fallback_used), time.time()),
            )
            self._conn.commit()

    # -- internals ------------------------------------------------------- #

    def _get(self, table: str, key: str) -> Optional[dict]:
        with self._lock:
            row = self._conn.execute(
                f"SELECT payload FROM {table} WHERE key = ?", (key,)
            ).fetchone()
        return json.loads(row["payload"]) if row else None

    def close(self) -> None:
        with self._lock:
            self._conn.close()


@lru_cache
def get_database() -> Database:
    """Process-wide singleton. FastAPI dependency; overridden in tests."""
    return Database(get_settings().database_path)
