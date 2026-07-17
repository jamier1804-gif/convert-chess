"""Test doubles for the engine, so the suite never needs a real Stockfish.

``FakeEngine`` mimics ``chess.engine.SimpleEngine.analyse``: it returns real
``chess.Move`` objects and real ``PovScore`` values, so the SAN-building and
score-normalization code in ``EngineService`` is exercised for real — only the
process launch and search are faked.
"""

from __future__ import annotations

import chess
import chess.engine

from app.engine import EngineService


class FakeEngine:
    """Returns the first ``multipv`` legal moves with descending scores.

    If ``mate_first`` is set, the top line reports a forced mate instead of a
    centipawn score, so mate handling can be tested.
    """

    def __init__(self, mate_first: int | None = None) -> None:
        self.mate_first = mate_first
        self.quit_called = False

    def analyse(self, board, limit, multipv=1, **kwargs):
        legal = list(board.legal_moves)[:multipv]
        infos = []
        for i, move in enumerate(legal):
            after = board.copy()
            after.push(move)
            pv = [move]
            replies = list(after.legal_moves)
            if replies:
                pv.append(replies[0])  # 2-ply PV to exercise pv_san lists

            if i == 0 and self.mate_first is not None:
                score = chess.engine.PovScore(
                    chess.engine.Mate(self.mate_first), board.turn
                )
            else:
                score = chess.engine.PovScore(
                    chess.engine.Cp(30 - i * 15), board.turn
                )

            infos.append(
                {
                    "multipv": i + 1,
                    "score": score,
                    "pv": pv,
                    "depth": limit.depth,
                }
            )
        return infos

    def quit(self):
        self.quit_called = True


def make_fake_service(mate_first: int | None = None) -> EngineService:
    """An EngineService wired to a FakeEngine (never launches a process)."""
    engine = FakeEngine(mate_first=mate_first)
    return EngineService("unused-path", engine_factory=lambda _path: engine)
