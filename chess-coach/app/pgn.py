"""PGN parsing and validation.

Pure domain logic (no web framework). All chess handling is delegated to
python-chess — we never parse SAN/moves by hand.

A ``PgnError`` (a ``ValueError`` subclass) is raised for empty input,
unparseable text, illegal/malformed moves, and games with no moves, so callers
can turn it into a clean 4xx response instead of crashing.
"""

from __future__ import annotations

import io
from dataclasses import dataclass
from typing import Optional

import chess
import chess.pgn


class PgnError(ValueError):
    """Raised when a PGN cannot be parsed into a valid game with moves."""


@dataclass
class ParsedPosition:
    ply: int  # 1-based half-move index
    move_number: int  # full-move number (1, 1, 2, 2, ...)
    side_to_move: str  # "white" | "black" — the mover, before the move is made
    fen_before: str
    san: str
    uci: str
    fen_after: str


@dataclass
class ParsedGame:
    event: Optional[str]
    white: Optional[str]
    black: Optional[str]
    result: Optional[str]
    num_moves: int  # number of half-moves (plies) played
    final_fen: str
    moves_san: list[str]
    positions: list[ParsedPosition]


def _clean_header(value: Optional[str]) -> Optional[str]:
    """python-chess uses "?" as the placeholder for missing header values."""
    if value is None:
        return None
    value = value.strip()
    if value in ("", "?"):
        return None
    return value


def parse_pgn(pgn_text: str) -> ParsedGame:
    """Parse a single game from raw PGN text.

    Raises ``PgnError`` on empty/garbage input, illegal or malformed moves, or a
    game that contains no moves.
    """
    if not pgn_text or not pgn_text.strip():
        raise PgnError("PGN text is empty.")

    try:
        game = chess.pgn.read_game(io.StringIO(pgn_text))
    except Exception as exc:  # pragma: no cover - python-chess is very lenient
        raise PgnError(f"Could not read PGN: {exc}") from exc

    if game is None:
        raise PgnError("No game could be parsed from the provided PGN.")

    # python-chess records illegal/ambiguous move problems here instead of
    # raising, so this is the reliable signal that the PGN is malformed.
    if game.errors:
        raise PgnError(f"Invalid PGN: {game.errors[0]}")

    board = game.board()  # honors a FEN/SetUp header if the game has one

    positions: list[ParsedPosition] = []
    moves_san: list[str] = []
    ply = 0
    for move in game.mainline_moves():
        fen_before = board.fen()
        san = board.san(move)  # SAN is computed in the pre-move context
        side = "white" if board.turn == chess.WHITE else "black"
        move_number = board.fullmove_number
        uci = move.uci()

        board.push(move)

        ply += 1
        positions.append(
            ParsedPosition(
                ply=ply,
                move_number=move_number,
                side_to_move=side,
                fen_before=fen_before,
                san=san,
                uci=uci,
                fen_after=board.fen(),
            )
        )
        moves_san.append(san)

    if not positions:
        # Catches garbage text (which python-chess parses as a 0-move game) and
        # header-only records — neither is analysable.
        raise PgnError("No moves found in PGN.")

    return ParsedGame(
        event=_clean_header(game.headers.get("Event")),
        white=_clean_header(game.headers.get("White")),
        black=_clean_header(game.headers.get("Black")),
        result=_clean_header(game.headers.get("Result")),
        num_moves=len(positions),
        final_fen=board.fen(),
        moves_san=moves_san,
        positions=positions,
    )
