"""Unit tests for full-game analysis using a mocked engine."""

import chess

from app.game_analysis import analyse_game
from app.pgn import parse_pgn
from tests.fakes import make_fake_service

# Fool's mate: 1. f3 e5 2. g4 Qh4#  (white to move on plies 1 & 3)
MINIATURE_PGN = "1. f3 e5 2. g4 Qh4# 0-1"


def _analyse(pgn=MINIATURE_PGN, depth=6, multipv=2, side="both"):
    parsed = parse_pgn(pgn)
    return analyse_game(parsed, make_fake_service(), depth=depth, multipv=multipv, side=side)


def test_analyses_every_move_for_both_sides():
    result = _analyse(side="both")
    assert result.game_summary.analysed_move_count == 4
    assert len(result.analysed_moves) == 4
    assert [m.ply for m in result.analysed_moves] == [1, 2, 3, 4]


def test_summary_carries_game_metadata_and_params():
    result = _analyse(depth=6, multipv=2, side="both")
    s = result.game_summary
    assert s.num_moves == 4
    assert s.depth == 6
    assert s.multipv == 2
    assert s.side == "both"
    assert s.result == "0-1"
    assert s.final_fen == parse_pgn(MINIATURE_PGN).final_fen


def test_deterministic_eval_loss_for_non_terminal_move():
    # FakeEngine: best eval = +30 (mover POV) at fen_before; opponent best at
    # fen_after = +30 (their POV) -> mover POV = -30. Loss = 30 - (-30) = 60.
    result = _analyse()
    first = result.analysed_moves[0]  # 1. f3 (not terminal)
    assert first.eval_before.cp == 30
    assert first.eval_after.cp == -30
    assert first.eval_loss_cp == 60


def test_best_move_flagging_against_fake_engine():
    # FakeEngine's top choice from the start position is g1h3 (Nh3); the game
    # played f2f3, so is_best_move is False and the best move is reported.
    result = _analyse()
    first = result.analysed_moves[0]
    assert first.best_move_uci == "g1h3"
    assert first.best_move_san == "Nh3"
    assert first.is_best_move is False
    assert first.uci == "f2f3"


def test_multipv_lines_are_attached_as_evidence():
    result = _analyse(multipv=2)
    first = result.analysed_moves[0]
    assert len(first.lines_before) == 2
    assert [ln.rank for ln in first.lines_before] == [1, 2]


def test_checkmating_move_is_terminal_and_has_zero_loss():
    result = _analyse()
    mate_move = result.analysed_moves[-1]  # Qh4#
    assert mate_move.san == "Qh4#"
    # fen_after is checkmate -> engine not consulted; mover POV = decisive.
    assert chess.Board(mate_move.fen_after).is_checkmate()
    assert mate_move.eval_after.mate == 0
    assert mate_move.eval_after.cp is None
    assert mate_move.eval_loss_cp == 0  # clamped (delivering mate isn't a loss)


def test_side_filter_white_only():
    result = _analyse(side="white")
    assert result.game_summary.side == "white"
    assert result.game_summary.analysed_move_count == 2
    assert {m.side for m in result.analysed_moves} == {"white"}
    assert [m.san for m in result.analysed_moves] == ["f3", "g4"]


def test_side_filter_black_only():
    result = _analyse(side="black")
    assert {m.side for m in result.analysed_moves} == {"black"}
    assert [m.san for m in result.analysed_moves] == ["e5", "Qh4#"]
