"""Stockfish engine adapter.

``EngineService`` is a thin, reusable wrapper around python-chess's UCI driver.
It is deliberately free of any FastAPI/web concerns so it can be unit-tested and
reused by later game-analysis code.

Score convention
----------------
All scores are reported **from the perspective of the side to move** in the
analysed position (this is python-chess's ``PovScore.relative``):

* ``score_cp`` > 0  → the player to move is better, in centipawns.
* ``score_cp`` < 0  → the player to move is worse.
* ``mate``          → mate distance from the mover's POV; +N = mover mates in N,
                      -N = mover gets mated in N. ``score_cp`` is ``None`` when a
                      forced mate is found (and vice versa).
"""

from __future__ import annotations

import threading
from dataclasses import dataclass
from functools import lru_cache
from typing import Any, Callable, Optional

import chess
import chess.engine

from .config import get_settings

# A factory that, given a binary path, returns something with an ``analyse`` and
# ``quit`` method compatible with ``chess.engine.SimpleEngine``. Injectable so
# tests can supply a fake and never launch a real Stockfish process.
EngineFactory = Callable[[str], Any]


def _default_factory(path: str) -> chess.engine.SimpleEngine:
    return chess.engine.SimpleEngine.popen_uci(path)


@dataclass
class EngineLine:
    """One principal variation returned by the engine."""

    rank: int  # 1 = engine's top choice (MultiPV index)
    move: str  # UCI of the first move of the line, e.g. "e2e4"
    san: str  # SAN of the first move, e.g. "e4"
    score_cp: Optional[int]  # centipawns from side-to-move POV, or None if mate
    mate: Optional[int]  # mate distance from side-to-move POV, or None
    pv_uci: list[str]
    pv_san: list[str]


@dataclass
class PositionAnalysis:
    fen: str
    depth: int
    lines: list[EngineLine]


class EngineService:
    """Manages a single long-lived engine process and analyses positions.

    The underlying engine process is started lazily on first use and reused
    across calls. ``analyse_fen`` is serialised with a lock because
    ``SimpleEngine`` is not safe for concurrent use.
    """

    def __init__(
        self,
        stockfish_path: str,
        engine_factory: Optional[EngineFactory] = None,
        cache_size: int = 0,
    ) -> None:
        self._path = stockfish_path
        self._factory = engine_factory or _default_factory
        self._engine: Optional[Any] = None
        self._lock = threading.Lock()
        # Small FIFO analysis cache keyed by (fen, depth, multipv). The coach
        # agent re-analyses the same handful of positions many times per request
        # (briefing, probes, grounding repairs), so this is a big latency win.
        self._cache_size = cache_size
        self._cache: dict[tuple[str, int, int], PositionAnalysis] = {}

    # -- lifecycle -------------------------------------------------------

    def _ensure_engine(self) -> Any:
        if self._engine is None:
            self._engine = self._factory(self._path)
        return self._engine

    def close(self) -> None:
        with self._lock:
            if self._engine is not None:
                try:
                    self._engine.quit()
                except Exception:
                    pass
                self._engine = None

    # -- analysis --------------------------------------------------------

    def analyse_fen(
        self,
        fen: str,
        depth: int = 14,
        multipv: int = 1,
    ) -> PositionAnalysis:
        """Analyse a single position given by ``fen``.

        Raises ``ValueError`` if the FEN is invalid.
        """
        # chess.Board validates the FEN and raises ValueError on bad input.
        board = chess.Board(fen)

        cache_key = (board.fen(), depth, multipv)
        if self._cache_size:
            with self._lock:
                hit = self._cache.get(cache_key)
            if hit is not None:
                return hit

        with self._lock:
            engine = self._ensure_engine()
            infos = engine.analyse(
                board,
                chess.engine.Limit(depth=depth),
                multipv=multipv,
            )

        # With multipv set, python-chess returns a list of InfoDicts. Guard the
        # single-dict case defensively in case a fake/engine returns one.
        if isinstance(infos, dict):
            infos = [infos]

        lines: list[EngineLine] = []
        for info in infos:
            pv = list(info.get("pv", []))
            if not pv:
                continue

            # PovScore.relative is normalized to the side to move (see module docstring).
            relative = info["score"].relative
            score_cp = relative.score()  # None when mate
            mate = relative.mate()  # None when not mate

            pv_uci: list[str] = []
            pv_san: list[str] = []
            walker = board.copy()
            for move in pv:
                pv_san.append(walker.san(move))
                pv_uci.append(move.uci())
                walker.push(move)

            lines.append(
                EngineLine(
                    rank=info.get("multipv", 1),
                    move=pv_uci[0],
                    san=pv_san[0],
                    score_cp=score_cp,
                    mate=mate,
                    pv_uci=pv_uci,
                    pv_san=pv_san,
                )
            )

        lines.sort(key=lambda line: line.rank)
        analysis = PositionAnalysis(fen=board.fen(), depth=depth, lines=lines)
        if self._cache_size:
            with self._lock:
                if len(self._cache) >= self._cache_size:
                    self._cache.pop(next(iter(self._cache)))
                self._cache[cache_key] = analysis
        return analysis


@lru_cache
def get_engine_service() -> EngineService:
    """Process-wide singleton backed by the configured Stockfish path.

    Used as a FastAPI dependency; overridden in tests.
    """
    settings = get_settings()
    return EngineService(settings.stockfish_path, cache_size=settings.engine_cache_size)
