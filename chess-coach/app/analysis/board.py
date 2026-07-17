from __future__ import annotations

from typing import Any
import re

import chess

PIECE_VALUES = {chess.PAWN: 1, chess.KNIGHT: 3, chess.BISHOP: 3, chess.ROOK: 5, chess.QUEEN: 9, chess.KING: 0}
PIECE_NAMES = {chess.PAWN: "pawn", chess.KNIGHT: "knight", chess.BISHOP: "bishop", chess.ROOK: "rook", chess.QUEEN: "queen", chess.KING: "king"}


def material(board: chess.Board) -> dict[str, Any]:
    counts = {"white": {}, "black": {}}
    totals = {"white": 0, "black": 0}
    for color, side in ((chess.WHITE, "white"), (chess.BLACK, "black")):
        for kind, name in PIECE_NAMES.items():
            count = len(board.pieces(kind, color))
            counts[side][name] = count
            totals[side] += count * PIECE_VALUES[kind]
    return {"counts": counts, "totals": totals, "balance_white": totals["white"] - totals["black"]}


def loose_pieces(board: chess.Board, color: bool) -> list[dict[str, Any]]:
    result = []
    for square, piece in board.piece_map().items():
        if piece.color != color or piece.piece_type == chess.KING:
            continue
        attackers = list(board.attackers(not color, square))
        defenders = list(board.attackers(color, square))
        if attackers and not defenders:
            result.append({"piece": PIECE_NAMES[piece.piece_type], "square": chess.square_name(square)})
    return result


def build_line_states(fen: str, pv: list[str]) -> list[dict[str, Any]]:
    board = chess.Board(fen)
    states = [_snapshot(board, 0, None, False, False, None, None)]
    for ply, token in enumerate(pv, 1):
        try:
            move = chess.Move.from_uci(token) if re.fullmatch(r"[a-h][1-8][a-h][1-8][qrbn]?", token) else board.parse_san(token)
        except ValueError:
            break
        if move not in board.legal_moves:
            break
        san = board.san(move)
        capture = board.is_capture(move)
        captured = board.piece_at(move.to_square)
        captured_name = PIECE_NAMES.get(captured.piece_type) if captured else ("pawn" if board.is_en_passant(move) else None)
        check = board.gives_check(move)
        to_square = chess.square_name(move.to_square)
        board.push(move)
        states.append(_snapshot(board, ply, san, capture, check, captured_name, to_square))
    return states


def _snapshot(board: chess.Board, ply: int, move: str | None, capture: bool, check: bool, captured: str | None, to_square: str | None) -> dict[str, Any]:
    return {
        "ply": ply,
        "fen": board.fen(),
        "move": move,
        "side_to_move": "white" if board.turn else "black",
        "capture": capture,
        "captured_piece": captured,
        "to_square": to_square,
        "check": check,
        "in_check": board.is_check(),
        "material": material(board),
        "legal_moves": board.legal_moves.count(),
    }
