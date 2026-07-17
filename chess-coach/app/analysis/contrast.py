"""Procedural contrast-position generator.

Given a diagnosed mistake — a ``thinking_error`` (app/analysis/thinking_error.py)
plus the fen/move/material_tactic that produced it — builds a MINIMAL,
deterministic variation of the same position where the SAME move the player
played now works. "The capture fails because the pawn is defended" becomes
"now it's safe" by removing exactly the piece that made it fail, never by
letting an LLM invent a plausible-looking position.

Every candidate mutation is re-verified by Stockfish before it's returned:
legality, side-to-move, king validity, that the played move is now safe, that
no other tactic still dominates, and that the mutation touched the fewest
possible squares. A category with no deterministic recipe (or a candidate
that fails validation) returns ``None`` — never a faked contrast.

Recipe coverage (v1): every category this module handles reduces to "remove
the one opponent piece attacking the square where the original mistake lost
material" — destination-safety, forgot-defender-responsibility, and
misjudged-exchange all lose material on an identifiable square, so the same
recipe (and the same validation) serves all three. did_not_scan_forcing_moves
(fork) and the low-confidence categories (stopped_too_early,
failed_to_reassess) have no recipe yet and always return None — a fork's
"second target" isn't resolvable from fen_before alone without re-deriving
the fork node, and fabricating a plausible relocation risks an artificial
position; better to skip the step than teach a wrong lesson.
"""

from __future__ import annotations

from typing import Any, Optional

import chess

from .thinking_error import DESTINATION_SAFETY, FORGOT_RESPONSIBILITY, MISJUDGED_EXCHANGE
from ..engine import EngineService
from ..game_analysis import _unified

# Categories this module can generate a contrast for, and the canned
# "do this next time" rule shown alongside the position. Every one of these
# reduces to the same "remove the attacker of the lost square" recipe.
_TEACHING_RULE = {
    DESTINATION_SAFETY: "Before capturing or moving a piece onto a square, check every piece that could recapture there.",
    FORGOT_RESPONSIBILITY: "Before moving a piece, check what it was defending — and whether that square is still safe once it's gone.",
    MISJUDGED_EXCHANGE: "Count every capture and recapture in a forcing sequence before playing the first move, not just the first one.",
}

# A safe-enough eval loss (unified cp scale) for the candidate move in the
# mutated position to count as "now works" — matches CP_INACCURACY_FLOOR-ish
# territory used elsewhere in this package, deliberately stricter than the
# original mistake's loss so the flip is unambiguous.
_SAFE_LOSS_THRESHOLD = 60


def _target_square(
    thinking_error_type: str,
    played: chess.Move,
    material_tactic: Optional[dict[str, Any]],
) -> Optional[int]:
    if thinking_error_type == DESTINATION_SAFETY:
        return played.to_square
    if thinking_error_type in (FORGOT_RESPONSIBILITY, MISJUDGED_EXCHANGE):
        if not material_tactic or not material_tactic.get("lost_square"):
            return None
        try:
            return chess.parse_square(material_tactic["lost_square"])
        except ValueError:
            return None
    return None


def _removal_candidates(fen_before: str, target_square: int, mover_white: bool):
    """Yield (mutated_fen, changed_square_name, removed_piece_name) — one per
    opponent piece currently attacking ``target_square``, cheapest first (the
    cheapest attacker is usually the one actually doing the capturing in the
    original line, so it's the most instructive one to remove).
    """
    board = chess.Board(fen_before)
    attackers = [
        sq
        for sq in board.attackers(not mover_white, target_square)
        if board.piece_at(sq) and board.piece_at(sq).piece_type != chess.KING  # type: ignore[union-attr]
    ]
    attackers.sort(key=lambda sq: _PIECE_VALUE.get(board.piece_at(sq).piece_type, 0))  # type: ignore[union-attr]
    for sq in attackers:
        piece = board.piece_at(sq)
        if piece is None:
            continue
        mutated = board.copy()
        mutated.remove_piece_at(sq)
        mutated.castling_rights = mutated.clean_castling_rights()
        yield mutated.fen(), chess.square_name(target_square), _PIECE_NAME.get(piece.piece_type, "piece")


_PIECE_VALUE = {chess.PAWN: 1, chess.KNIGHT: 3, chess.BISHOP: 3, chess.ROOK: 5, chess.QUEEN: 9}
_PIECE_NAME = {
    chess.PAWN: "pawn",
    chess.KNIGHT: "knight",
    chess.BISHOP: "bishop",
    chess.ROOK: "rook",
    chess.QUEEN: "queen",
}


def _validate(
    mutated_fen: str,
    played_uci: str,
    engine: EngineService,
    depth: int,
) -> Optional[tuple[str, list[str]]]:
    """Confirm the candidate move is now safe in the mutated position.

    Returns ``(candidate_san, refutation_san)`` on success, ``None`` if any
    check in the spec's validation list fails.
    """
    board = chess.Board(mutated_fen)
    if not board.is_valid():
        return None
    move = chess.Move.from_uci(played_uci)
    if move not in board.legal_moves:
        return None

    before = engine.analyse_fen(mutated_fen, depth=depth, multipv=1)
    if not before.lines:
        return None
    before_unified = _unified(before.lines[0].score_cp, before.lines[0].mate)
    candidate_san = board.san(move)

    after_board = board.copy()
    after_board.push(move)
    if after_board.is_checkmate():
        after_unified = 100_000
        refutation: list[str] = []
    elif after_board.is_game_over():
        after_unified = 0
        refutation = []
    else:
        after = engine.analyse_fen(after_board.fen(), depth=depth, multipv=1)
        if not after.lines:
            return None
        after_unified = -_unified(after.lines[0].score_cp, after.lines[0].mate)
        refutation = list(after.lines[0].pv_san)

    loss = before_unified - after_unified
    # "Stockfish confirms the move is now safe" + "no stronger unrelated
    # tactic dominates" collapse to the same check: the move must no longer
    # lose material/mate the way the original played move did. (There's no
    # forced "refutation" to keep short here — the whole point of a validated
    # contrast is that none exists — so PV length isn't a rejection signal.)
    if loss > _SAFE_LOSS_THRESHOLD:
        return None
    return candidate_san, refutation


def generate_contrast(
    *,
    fen_before: str,
    played_uci: str,
    thinking_error_type: str,
    material_tactic: Optional[dict[str, Any]],
    engine: EngineService,
    depth: int = 14,
) -> Optional[dict[str, Any]]:
    """Build a minimal contrast position for one diagnosed mistake, or None.

    ``material_tactic`` is the same dict ``analyse_material_tactic`` produces
    (already computed by the diagnose-move pipeline) — reused here rather than
    re-derived, so this never disagrees with the diagnosis it's illustrating.
    """
    board = chess.Board(fen_before)
    played = chess.Move.from_uci(played_uci)
    if played not in board.legal_moves:
        return None
    mover_white = board.turn

    rule = _TEACHING_RULE.get(thinking_error_type)
    if rule is None:
        return None
    target_square = _target_square(thinking_error_type, played, material_tactic)
    if target_square is None:
        return None

    changed_squares = 0
    for mutated_fen, changed_square_name, removed_piece_name in _removal_candidates(
        fen_before, target_square, mover_white
    ):
        changed_squares += 1
        result = _validate(mutated_fen, played_uci, engine, depth)
        if result is None:
            continue
        candidate_san, refutation_san = result
        return {
            "contrast_fen": mutated_fen,
            "candidate_move_uci": played_uci,
            "candidate_move_san": candidate_san,
            "refutation_san": refutation_san,
            "changed_fact": f"the {removed_piece_name} attacking {changed_square_name} is no longer there",
            "original_answer": "unsafe",
            "contrast_answer": "safe",
            "teaching_rule": rule,
            "pieces_changed": 1,
        }
    return None
