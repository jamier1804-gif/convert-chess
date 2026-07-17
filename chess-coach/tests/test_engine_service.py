"""Unit tests for EngineService using a fake engine (no Stockfish required)."""

import chess
import pytest

from tests.fakes import make_fake_service

START_FEN = chess.STARTING_FEN
# Black to move, so we can verify scores are from the SIDE-TO-MOVE's POV.
BLACK_TO_MOVE_FEN = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1"


def test_returns_requested_number_of_lines_sorted_by_rank():
    service = make_fake_service()
    result = service.analyse_fen(START_FEN, depth=10, multipv=3)

    assert result.depth == 10
    assert len(result.lines) == 3
    assert [line.rank for line in result.lines] == [1, 2, 3]


def test_first_line_has_uci_and_san():
    service = make_fake_service()
    result = service.analyse_fen(START_FEN, depth=8, multipv=1)

    line = result.lines[0]
    # From the starting position the fake picks python-chess's first legal move,
    # which by its move-generation order is g1h3 (Nh3).
    assert line.move == "g1h3"
    assert line.san == "Nh3"
    assert line.pv_uci[0] == "g1h3"
    assert line.pv_san[0] == "Nh3"


def test_pv_has_multiple_plies_in_san_and_uci():
    service = make_fake_service()
    result = service.analyse_fen(START_FEN, depth=8, multipv=1)

    line = result.lines[0]
    assert len(line.pv_uci) == 2
    assert len(line.pv_san) == len(line.pv_uci)


def test_centipawn_score_present_when_no_mate():
    service = make_fake_service()
    result = service.analyse_fen(START_FEN, depth=8, multipv=1)

    line = result.lines[0]
    assert line.score_cp == 30
    assert line.mate is None


def test_mate_score_normalized_to_side_to_move():
    service = make_fake_service(mate_first=3)
    result = service.analyse_fen(START_FEN, depth=8, multipv=1)

    line = result.lines[0]
    assert line.mate == 3
    assert line.score_cp is None


def test_scores_are_from_side_to_move_perspective():
    # The fake attaches the score to board.turn, i.e. the side to move. Black to
    # move here; a +30 cp score means "good for Black", which is what we return.
    service = make_fake_service()
    result = service.analyse_fen(BLACK_TO_MOVE_FEN, depth=8, multipv=1)

    assert result.lines[0].score_cp == 30  # positive = good for the mover (Black)


def test_invalid_fen_raises_value_error():
    service = make_fake_service()
    with pytest.raises(ValueError):
        service.analyse_fen("not-a-valid-fen", depth=8, multipv=1)


def test_close_quits_underlying_engine():
    service = make_fake_service()
    service.analyse_fen(START_FEN, depth=4, multipv=1)  # starts the fake engine
    service.close()
    # Re-analysing after close should transparently re-create the engine.
    result = service.analyse_fen(START_FEN, depth=4, multipv=1)
    assert len(result.lines) == 1
