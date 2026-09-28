"""The three project rules docs/REJECTION_CODES.md defines that python-chess's
Board.status() has no flag for at all: KINGS_ADJACENT, IMPOSSIBLE_DOUBLE_CHECK,
PROMOTION_BUDGET_EXCEEDED. Each function below implements exactly the rule
text from that file — no additional judgement beyond what's written there.
"""

from __future__ import annotations

import chess

LINE_PIECE_TYPES = {chess.BISHOP, chess.ROOK, chess.QUEEN}


def kings_adjacent(board: chess.Board) -> bool:
    """docs/REJECTION_CODES.md: 'The kings are on adjacent squares.'"""
    wk, bk = board.king(chess.WHITE), board.king(chess.BLACK)
    if wk is None or bk is None:
        return False
    return chess.square_distance(wk, bk) == 1


def impossible_double_check(board: chess.Board) -> bool:
    """docs/REJECTION_CODES.md: 'A double check in which neither checker is a
    bishop, rook or queen.'"""
    checkers = board.checkers()  # attackers of the side-to-move's king
    if len(checkers) != 2:
        return False
    return all(board.piece_type_at(sq) not in LINE_PIECE_TYPES for sq in checkers)


def _bishop_color_counts(board: chess.Board, color: bool) -> tuple[int, int]:
    """Returns (light_squared_bishops, dark_squared_bishops) for one side."""
    light = dark = 0
    for square in board.pieces(chess.BISHOP, color):
        # (file + rank) even == dark square, matching a1 (file 0, rank 0,
        # even) being a dark square under the standard board convention.
        if (chess.square_file(square) + chess.square_rank(square)) % 2 == 0:
            dark += 1
        else:
            light += 1
    return light, dark


def promotion_budget_exceeded(board: chess.Board) -> bool:
    """docs/REJECTION_CODES.md: 'Per side, count the pieces beyond the
    starting set: queens beyond 1, rooks beyond 2, knights beyond 2,
    light-squared bishops beyond 1 and dark-squared bishops beyond 1. That
    total must be no greater than 8 minus that side's pawns.'"""
    for color in (chess.WHITE, chess.BLACK):
        extra = (
            max(0, len(board.pieces(chess.QUEEN, color)) - 1)
            + max(0, len(board.pieces(chess.ROOK, color)) - 2)
            + max(0, len(board.pieces(chess.KNIGHT, color)) - 2)
        )
        light, dark = _bishop_color_counts(board, color)
        extra += max(0, light - 1) + max(0, dark - 1)
        pawns = len(board.pieces(chess.PAWN, color))
        if extra > 8 - pawns:
            return True
    return False
