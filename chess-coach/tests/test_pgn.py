"""Unit tests for the PGN parser (no Stockfish involved)."""

import chess
import pytest

from app.pgn import PgnError, parse_pgn

VALID_PGN = """[Event "Test Match"]
[Site "?"]
[White "Alice"]
[Black "Bob"]
[Result "1-0"]

1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 1-0
"""

# Fool's mate — the shortest possible checkmate (4 plies).
MINIATURE_PGN = "1. f3 e5 2. g4 Qh4# 0-1"

PGN_WITH_COMMENTS = """[Event "Annotated"]
[White "C"]
[Black "D"]
[Result "*"]

1. e4 {best by test} e5 2. Nf3 (2. Bc4 is also fine) Nc6 {develops} *
"""

ILLEGAL_MOVE_PGN = "1. e4 e5 2. Nf9 Nc6"  # Nf9 is not a legal/real move
GARBAGE = "this is definitely not a pgn"


def test_valid_pgn_metadata_and_counts():
    game = parse_pgn(VALID_PGN)
    assert game.event == "Test Match"
    assert game.white == "Alice"
    assert game.black == "Bob"
    assert game.result == "1-0"
    assert game.num_moves == 6
    assert game.moves_san == ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6"]
    assert len(game.positions) == 6


def test_valid_pgn_position_details():
    game = parse_pgn(VALID_PGN)
    first = game.positions[0]
    assert first.ply == 1
    assert first.move_number == 1
    assert first.side_to_move == "white"
    assert first.fen_before == chess.STARTING_FEN
    assert first.san == "e4"
    assert first.uci == "e2e4"
    # fen_after of one ply is fen_before of the next.
    assert first.fen_after == game.positions[1].fen_before

    second = game.positions[1]
    assert second.side_to_move == "black"
    assert second.move_number == 1  # still move 1, Black's half


def test_final_fen_matches_last_position():
    game = parse_pgn(VALID_PGN)
    assert game.final_fen == game.positions[-1].fen_after


def test_miniature_game_foolsmate():
    game = parse_pgn(MINIATURE_PGN)
    assert game.num_moves == 4
    assert game.moves_san == ["f3", "e5", "g4", "Qh4#"]
    assert game.result == "0-1"
    # The final position is checkmate.
    board = chess.Board(game.final_fen)
    assert board.is_checkmate()


def test_pgn_with_comments_and_variations_ignores_annotations():
    game = parse_pgn(PGN_WITH_COMMENTS)
    # Comments {..} and variations (..) must not pollute the mainline.
    assert game.moves_san == ["e4", "e5", "Nf3", "Nc6"]
    assert game.num_moves == 4
    assert game.event == "Annotated"


def test_illegal_move_raises_pgn_error():
    with pytest.raises(PgnError):
        parse_pgn(ILLEGAL_MOVE_PGN)


def test_garbage_raises_pgn_error():
    with pytest.raises(PgnError):
        parse_pgn(GARBAGE)


def test_empty_raises_pgn_error():
    with pytest.raises(PgnError):
        parse_pgn("   ")


def test_missing_headers_normalized_to_none():
    game = parse_pgn("1. e4 e5 *")
    assert game.event is None
    assert game.white is None
    assert game.black is None
