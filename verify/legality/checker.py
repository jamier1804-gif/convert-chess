"""The one real implementation of "is this FEN a legal chess position?",
emitting reasons in the exact spellings from docs/REJECTION_CODES.md (the
tech lead's file — AGENTS.md rule 1: legality comes from python-chess, never
from this project's own reasoning, except where docs/REJECTION_CODES.md
itself defines a project rule python-chess has no flag for).

This is T003b's rewrite of the T003 checker: the original returned raw
python-chess Status flag names (e.g. "TOO_MANY_WHITE_PAWNS"); this one
translates those to the project's canonical codes (e.g. "TOO_MANY_PAWNS")
and adds the three project rules python-chess can't check at all
(KINGS_ADJACENT, IMPOSSIBLE_DOUBLE_CHECK, PROMOTION_BUDGET_EXCEEDED).
"""

from __future__ import annotations

from dataclasses import dataclass, field

import chess

from codes import LEGALITY_CODES
from rules import impossible_double_check, kings_adjacent, promotion_budget_exceeded

# python-chess Status flag name -> canonical docs/REJECTION_CODES.md code(s).
# Several flags collapse onto one code (TOO_MANY_WHITE_PAWNS and
# TOO_MANY_BLACK_PAWNS both become TOO_MANY_PAWNS; NO_WHITE_KING and
# NO_BLACK_KING both become MISSING_KING) because the doc defines one
# colour-agnostic code for each, not a colour-specific pair.
_STATUS_FLAG_TO_CODE: dict[str, str] = {
    "NO_WHITE_KING": "MISSING_KING",
    "NO_BLACK_KING": "MISSING_KING",
    "TOO_MANY_KINGS": "TOO_MANY_KINGS",
    "TOO_MANY_WHITE_PAWNS": "TOO_MANY_PAWNS",
    "TOO_MANY_BLACK_PAWNS": "TOO_MANY_PAWNS",
    "PAWNS_ON_BACKRANK": "PAWNS_ON_BACKRANK",
    "BAD_CASTLING_RIGHTS": "BAD_CASTLING_RIGHTS",
    "INVALID_EP_SQUARE": "INVALID_EP_SQUARE",
    "OPPOSITE_CHECK": "OPPOSITE_SIDE_IN_CHECK",
    "TOO_MANY_CHECKERS": "TOO_MANY_CHECKERS",
    "IMPOSSIBLE_CHECK": "IMPOSSIBLE_CHECK",
    # Deliberately NOT mapped — no doc code exists for these, and in
    # practice none of T001's 8,584-position census or T002/T004's fixture
    # corpus ever triggers them. If python-chess ever returns one of these
    # (or any other flag not in this table), check_fen() fails closed: it's
    # surfaced via `unmapped_flags`, and `valid` is False regardless of
    # whether `reasons` is also non-empty (AGENTS.md rule 2 — fail closed,
    # never silently pass an unrecognized flag).
    # TOO_MANY_WHITE_PIECES, TOO_MANY_BLACK_PIECES, EMPTY, RACE_CHECK,
    # RACE_OVER, RACE_MATERIAL: intentionally absent.
}

_ALL_STATUS_FLAG_NAMES = [
    "NO_WHITE_KING", "NO_BLACK_KING", "TOO_MANY_KINGS",
    "TOO_MANY_WHITE_PAWNS", "TOO_MANY_BLACK_PAWNS", "PAWNS_ON_BACKRANK",
    "TOO_MANY_WHITE_PIECES", "TOO_MANY_BLACK_PIECES", "BAD_CASTLING_RIGHTS",
    "INVALID_EP_SQUARE", "OPPOSITE_CHECK", "EMPTY", "RACE_CHECK",
    "RACE_OVER", "RACE_MATERIAL", "TOO_MANY_CHECKERS", "IMPOSSIBLE_CHECK",
]

for _name in _ALL_STATUS_FLAG_NAMES:
    if not hasattr(chess, f"STATUS_{_name}"):
        raise ImportError(
            f"chess.STATUS_{_name} not found — python-chess's Status flags changed; "
            "verify/legality/checker.py's _ALL_STATUS_FLAG_NAMES needs updating."
        )

for _code in _STATUS_FLAG_TO_CODE.values():
    if _code not in LEGALITY_CODES:
        raise ImportError(
            f"_STATUS_FLAG_TO_CODE maps to {_code!r}, which is not in docs/REJECTION_CODES.md's "
            "Legality table — the doc changed and this file needs updating."
        )


@dataclass
class CheckResult:
    fen: str
    valid: bool
    # Canonical docs/REJECTION_CODES.md codes only — every entry is
    # guaranteed to be in LEGALITY_CODES (enforced below, not just hoped for).
    reasons: list[str] = field(default_factory=list)
    # Raw python-chess Status flag names that fired but have no entry in
    # _STATUS_FLAG_TO_CODE. Should be empty for every real FEN this project
    # has ever seen; present so a future oracle surprise is loud, not silent.
    unmapped_flags: list[str] = field(default_factory=list)
    parse_error: str | None = None

    @property
    def reasons_display(self) -> str:
        if self.parse_error is not None:
            return f"UNPARSEABLE: {self.parse_error}"
        parts = list(self.reasons) + [f"UNMAPPED:{f}" for f in self.unmapped_flags]
        return "|".join(parts) if parts else "VALID"


def check_fen(fen: str) -> CheckResult:
    """Check one FEN, returning canonical docs/REJECTION_CODES.md codes.

    Never raises for a malformed FEN (AGENTS.md rule 2: fail closed — a FEN
    that can't even be parsed comes back as an explicit result, not an
    exception the caller has to remember to catch).
    """
    try:
        board = chess.Board(fen)
    except ValueError as exc:
        return CheckResult(fen=fen, valid=False, parse_error=str(exc))

    status = board.status()
    reasons: set[str] = set()
    unmapped: list[str] = []

    if status != chess.STATUS_VALID:
        for flag_name in _ALL_STATUS_FLAG_NAMES:
            if not (status & getattr(chess, f"STATUS_{flag_name}")):
                continue
            code = _STATUS_FLAG_TO_CODE.get(flag_name)
            if code is None:
                unmapped.append(flag_name)
            else:
                reasons.add(code)

    # Project rules — independent of Board.status(), and NOT gated on it
    # being VALID first: a position can simultaneously be e.g. VALID per
    # python-chess and still PROMOTION_BUDGET_EXCEEDED.
    if kings_adjacent(board):
        reasons.add("KINGS_ADJACENT")
        reasons.add("OPPOSITE_SIDE_IN_CHECK")  # doc: "report it alongside"
    if impossible_double_check(board):
        reasons.add("IMPOSSIBLE_DOUBLE_CHECK")
    if promotion_budget_exceeded(board):
        reasons.add("PROMOTION_BUDGET_EXCEEDED")

    for r in reasons:
        assert r in LEGALITY_CODES, f"emitted code {r!r} not in docs/REJECTION_CODES.md's Legality table"

    valid = not reasons and not unmapped
    return CheckResult(fen=fen, valid=valid, reasons=sorted(reasons), unmapped_flags=unmapped)
