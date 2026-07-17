"""Integration test that uses REAL Stockfish.

Skipped automatically when Stockfish isn't available, so CI without the engine
still passes. Set STOCKFISH_PATH to point at a specific binary; otherwise
"stockfish" is looked up on PATH.
"""

import os
import shutil

import chess
import pytest

from app.engine import EngineService
from app.game_analysis import analyse_game
from app.pgn import parse_pgn

STOCKFISH_PATH = os.environ.get("STOCKFISH_PATH", "stockfish")
_HAVE_STOCKFISH = shutil.which(STOCKFISH_PATH) is not None

pytestmark = pytest.mark.skipif(
    not _HAVE_STOCKFISH,
    reason=f"Stockfish not found (looked for {STOCKFISH_PATH!r})",
)

# Fool's mate — white blunders into a forced mate.
MINIATURE_PGN = "1. f3 e5 2. g4 Qh4# 0-1"


@pytest.fixture(scope="module")
def engine():
    svc = EngineService(STOCKFISH_PATH)
    yield svc
    svc.close()


def test_real_engine_analyses_miniature(engine):
    parsed = parse_pgn(MINIATURE_PGN)
    result = analyse_game(parsed, engine, depth=8, multipv=1, side="both")

    assert result.game_summary.analysed_move_count == 4
    assert len(result.analysed_moves) == 4

    # Every non-terminal move has a real eval and a concrete best move.
    for move in result.analysed_moves[:-1]:
        assert move.best_move_uci
        has_eval = move.eval_before.cp is not None or move.eval_before.mate is not None
        assert has_eval
        assert move.eval_loss_cp >= 0

    # The mating move is handled as terminal (no engine call needed).
    mate_move = result.analysed_moves[-1]
    assert chess.Board(mate_move.fen_after).is_checkmate()
    assert mate_move.eval_after.mate == 0

    # White walked into a forced mate, so at least one white move loses a lot.
    white_losses = [m.eval_loss_cp for m in result.analysed_moves if m.side == "white"]
    assert max(white_losses) > 0
