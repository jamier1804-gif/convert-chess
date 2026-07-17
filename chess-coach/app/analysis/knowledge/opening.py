"""Opening identification and deterministic opening-principles features.

The dataset is deliberately small and replaceable: a built-in list of common
lines, overridable with ``COACH_OPENING_DATA_PATH`` pointing at a JSON array of
``{"moves": "e4 e5 Nf3 Nf6", "eco": "C42", "name": "Petrov Defense"}`` rows.
No LLM involvement — matching is exact SAN prefix comparison.
"""

from __future__ import annotations

import json
import logging
from typing import Any, Optional

import chess

from ...config import get_settings

logger = logging.getLogger("knowledge")

# Minimum matched plies before we are willing to name an opening at all.
MIN_MATCHED_PLIES = 2

BUILTIN_OPENINGS: list[dict[str, str]] = [
    # Generic fallbacks so short symmetric starts are not mislabeled as a
    # specific system; exact full-line matches win ties over deeper prefixes.
    {"moves": "e4 e5", "eco": "C20", "name": "Open Game"},
    {"moves": "e4 e5 Nf3", "eco": "C40", "name": "King's Knight Opening"},
    {"moves": "e4 e5 Nf3 Nc6", "eco": "C44", "name": "Open Game"},
    {"moves": "d4 d5", "eco": "D00", "name": "Queen's Pawn Game"},
    {"moves": "d4 Nf6", "eco": "A45", "name": "Indian Defense"},
    {"moves": "e4 e5 Nf3 Nc6 Bb5", "eco": "C60", "name": "Ruy Lopez"},
    {"moves": "e4 e5 Nf3 Nc6 Bb5 Nf6", "eco": "C65", "name": "Ruy Lopez, Berlin Defense"},
    {"moves": "e4 e5 Nf3 Nc6 Bc4", "eco": "C50", "name": "Italian Game"},
    {"moves": "e4 e5 Nf3 Nc6 Bc4 Bc5", "eco": "C50", "name": "Italian Game, Giuoco Piano"},
    {"moves": "e4 e5 Nf3 Nc6 d4", "eco": "C44", "name": "Scotch Game"},
    {"moves": "e4 e5 Nf3 Nf6", "eco": "C42", "name": "Petrov Defense"},
    {"moves": "e4 e5 Nf3 d6", "eco": "C41", "name": "Philidor Defense"},
    {"moves": "e4 e5 Nc3", "eco": "C25", "name": "Vienna Game"},
    {"moves": "e4 e5 f4", "eco": "C30", "name": "King's Gambit"},
    {"moves": "e4 e5 Nf3 Nc6 Nc3 Nf6", "eco": "C47", "name": "Four Knights Game"},
    {"moves": "e4 c5", "eco": "B20", "name": "Sicilian Defense"},
    {"moves": "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6", "eco": "B90", "name": "Sicilian Defense, Najdorf Variation"},
    {"moves": "e4 c5 Nf3 Nc6", "eco": "B30", "name": "Sicilian Defense, Old Sicilian"},
    {"moves": "e4 e6", "eco": "C00", "name": "French Defense"},
    {"moves": "e4 e6 d4 d5", "eco": "C01", "name": "French Defense"},
    {"moves": "e4 c6", "eco": "B10", "name": "Caro-Kann Defense"},
    {"moves": "e4 c6 d4 d5", "eco": "B12", "name": "Caro-Kann Defense"},
    {"moves": "e4 d5", "eco": "B01", "name": "Scandinavian Defense"},
    {"moves": "e4 Nf6", "eco": "B02", "name": "Alekhine Defense"},
    {"moves": "e4 d6 d4 Nf6", "eco": "B07", "name": "Pirc Defense"},
    {"moves": "e4 g6", "eco": "B06", "name": "Modern Defense"},
    {"moves": "d4 d5 c4", "eco": "D06", "name": "Queen's Gambit"},
    {"moves": "d4 d5 c4 e6", "eco": "D30", "name": "Queen's Gambit Declined"},
    {"moves": "d4 d5 c4 dxc4", "eco": "D20", "name": "Queen's Gambit Accepted"},
    {"moves": "d4 d5 c4 c6", "eco": "D10", "name": "Slav Defense"},
    {"moves": "d4 Nf6 c4 e6 Nc3 Bb4", "eco": "E20", "name": "Nimzo-Indian Defense"},
    {"moves": "d4 Nf6 c4 g6 Nc3 Bg7", "eco": "E60", "name": "King's Indian Defense"},
    {"moves": "d4 Nf6 c4 g6 Nc3 d5", "eco": "D80", "name": "Grunfeld Defense"},
    {"moves": "d4 Nf6 c4 e6 g3", "eco": "E00", "name": "Catalan Opening"},
    {"moves": "d4 d5 Nf3 Nf6 Bf4", "eco": "D02", "name": "London System"},
    {"moves": "d4 f5", "eco": "A80", "name": "Dutch Defense"},
    {"moves": "c4", "eco": "A10", "name": "English Opening"},
    {"moves": "c4 e5", "eco": "A20", "name": "English Opening, Reversed Sicilian"},
    {"moves": "Nf3 d5 g3", "eco": "A07", "name": "Reti Opening, King's Indian Attack"},
]


def _normalize_entries(raw: Any) -> list[dict[str, Any]]:
    entries: list[dict[str, Any]] = []
    if not isinstance(raw, list):
        return entries
    for row in raw:
        if not isinstance(row, dict) or not isinstance(row.get("moves"), str):
            continue
        moves = row["moves"].split()
        if not moves:
            continue
        entries.append({
            "moves": moves,
            "eco": str(row.get("eco") or ""),
            "name": str(row.get("name") or "").strip(),
        })
    return entries


def _load_entries(path: str) -> list[dict[str, Any]]:
    if not path:
        return _normalize_entries(BUILTIN_OPENINGS)
    try:
        with open(path, encoding="utf-8") as handle:
            entries = _normalize_entries(json.load(handle))
        if entries:
            return entries
        logger.warning("opening data at %r is empty/malformed; using built-in set", path)
    except Exception:
        logger.warning("could not read opening data at %r; using built-in set", path)
    return _normalize_entries(BUILTIN_OPENINGS)


class OpeningProvider:
    """Names the opening by longest SAN-prefix match against the dataset."""

    def __init__(self, entries: Optional[list[dict[str, str]]] = None, path: Optional[str] = None) -> None:
        if entries is not None:
            self.entries = _normalize_entries(entries)
        else:
            self.entries = _load_entries(get_settings().opening_data_path if path is None else path)

    def status(self) -> str:
        return "available" if self.entries else "no_data"

    def identify(self, moves_san: list[str], ply: Optional[int] = None) -> dict[str, Any]:
        """Match ``moves_san`` (from the initial position) against known lines.

        ``ply`` (1-based) asks specifically about that move: book_move if it is
        inside the matched line, early_deviation if it is the first move after.
        """
        if not self.entries:
            return {"available": False, "reason": "no_opening_data"}
        moves = [str(move).rstrip("+#!?") for move in moves_san if isinstance(move, str)]
        if not moves:
            return {"available": False, "reason": "no_moves"}

        best: Optional[dict[str, Any]] = None
        best_key = (0, False)
        for entry in self.entries:
            book = entry["moves"]
            matched = 0
            for game_move, book_move in zip(moves, book):
                if game_move != book_move.rstrip("+#"):
                    break
                matched += 1
            # Deeper match wins; a fully-followed book line breaks ties over a
            # partially-followed longer line of the same depth.
            key = (matched, matched == len(book))
            if matched >= MIN_MATCHED_PLIES and key > best_key:
                best, best_key = entry, key

        if best is None:
            return {"available": False, "reason": "unknown_line"}
        matched_ply = best_key[0]
        if ply is None:
            status = "known_opening"
        elif ply <= matched_ply:
            status = "book_move"
        elif ply == matched_ply + 1:
            status = "early_deviation"
        else:
            status = "known_opening"
        return {
            "available": True,
            "eco": best["eco"],
            "name": best["name"],
            "matched_ply": matched_ply,
            "status": status,
            "last_book_move": moves[matched_ply - 1],
            "summary": f"The game followed the {best['name']} through move {(matched_ply + 1) // 2}.",
        }


# --------------------------------------------------------------------------- #
# Opening principles — deterministic, heuristic, low confidence                #
# --------------------------------------------------------------------------- #

OPENING_PHASE_MAX_PLY = 12

_MINOR_HOME = {
    chess.WHITE: {chess.B1, chess.G1, chess.C1, chess.F1},
    chess.BLACK: {chess.B8, chess.G8, chess.C8, chess.F8},
}
_QUEEN_HOME = {chess.WHITE: chess.D1, chess.BLACK: chess.D8}
_KING_HOME = {chess.WHITE: chess.E1, chess.BLACK: chess.E8}


def _developed_count(board: chess.Board, color: chess.Color) -> int:
    count = 0
    for square in _MINOR_HOME[color]:
        piece = board.piece_at(square)
        if piece is None or piece.color != color or piece.piece_type not in {chess.KNIGHT, chess.BISHOP}:
            count += 1
    return count


def _repeated_piece_move(moves_san: list[str], color: chess.Color) -> bool:
    """Did ``color`` move an already-moved non-pawn piece again in the opening?"""
    board = chess.Board()
    moved_to: set[int] = set()
    for san in moves_san[:OPENING_PHASE_MAX_PLY]:
        try:
            move = board.parse_san(san)
        except ValueError:
            return False
        piece = board.piece_at(move.from_square)
        if board.turn == color and piece and piece.piece_type not in {chess.PAWN, chess.KING}:
            if move.from_square in moved_to:
                return True
            moved_to.add(move.to_square)
        board.push(move)
    return False


def opening_principles(
    fen: str,
    side: Optional[str] = None,
    moves_san: Optional[list[str]] = None,
    ply: Optional[int] = None,
) -> Optional[dict[str, Any]]:
    """Simple board-derived opening features for ``side`` (default: side to move).

    Heuristic by design — confidence stays below engine tactics and tablebase
    truth, and every feature is directly computable from the position/history.
    """
    try:
        board = chess.Board(fen)
    except ValueError:
        return None
    if ply is None:
        ply = (board.fullmove_number - 1) * 2 + (1 if board.turn == chess.BLACK else 0) + 1
    if ply > OPENING_PHASE_MAX_PLY:
        return None
    color = chess.WHITE if (side or ("white" if board.turn == chess.WHITE else "black")) == "white" else chess.BLACK
    opponent = not color
    developed = {
        "white": _developed_count(board, chess.WHITE),
        "black": _developed_count(board, chess.BLACK),
    }
    flags: list[str] = []
    own_dev = developed["white" if color == chess.WHITE else "black"]
    opp_dev = developed["white" if opponent == chess.WHITE else "black"]
    if opp_dev - own_dev >= 2:
        flags.append("falls behind in development")
    queen = board.pieces(chess.QUEEN, color)
    if queen and _QUEEN_HOME[color] not in queen and ply <= 10 and own_dev < 3:
        flags.append("early queen move")
    king_square = board.king(color)
    king_central = king_square == _KING_HOME[color]
    if king_central and ply >= 9:
        flags.append("king still uncastled")
    f_pawn_home = chess.F2 if color == chess.WHITE else chess.F7
    f_pawn = board.piece_at(f_pawn_home)
    if king_central and (f_pawn is None or f_pawn.piece_type != chess.PAWN or f_pawn.color != color):
        flags.append("weakened king cover before castling")
    if moves_san and _repeated_piece_move(moves_san, color):
        flags.append("moves the same piece twice in the opening")
    side_name = "white" if color == chess.WHITE else "black"
    king_safety = (
        f"{side_name} king still central"
        if king_central
        else f"{side_name} king has left the centre"
    )
    return {
        "phase": "opening",
        "side": side_name,
        "developed_pieces": developed,
        "king_safety": king_safety,
        "principle_flags": flags,
        "confidence": round(min(0.7, 0.44 + 0.06 * len(flags)), 2),
    }
