"""The one real implementation of "is this FEN a legal chess position?".

Wraps python-chess's `Board.status()` (the oracle — AGENTS.md rule 1: legality
comes from python-chess, never from this project's own reasoning). This
replaces the flag-naming logic that was written once in T001's
scratch/legality_census.py and again in T002's scratch/check_legality_status.py
— both were throwaway per their tasks' own rules, so this is the first time it
becomes the real, reusable thing.
"""

from dataclasses import dataclass, field

import chess

# Every Status flag python-chess 1.11.2 defines, in the order chess/__init__.py
# declares them. Kept as an explicit list (rather than discovering STATUS_*
# names via getattr/vars at import time) so an unexpected python-chess upgrade
# that adds or renames a flag is a visible diff here, not a silent behavior
# change.
_STATUS_FLAG_NAMES = [
    "NO_WHITE_KING",
    "NO_BLACK_KING",
    "TOO_MANY_KINGS",
    "TOO_MANY_WHITE_PAWNS",
    "TOO_MANY_BLACK_PAWNS",
    "PAWNS_ON_BACKRANK",
    "TOO_MANY_WHITE_PIECES",
    "TOO_MANY_BLACK_PIECES",
    "BAD_CASTLING_RIGHTS",
    "INVALID_EP_SQUARE",
    "OPPOSITE_CHECK",
    "EMPTY",
    "RACE_CHECK",
    "RACE_OVER",
    "RACE_MATERIAL",
    "TOO_MANY_CHECKERS",
    "IMPOSSIBLE_CHECK",
]

# Fail closed (AGENTS.md rule 2): if a future python-chess version drops or
# renames one of the flags above, that's a bug in this module to fix, not a
# silently-ignored AttributeError. Checked once at import time.
for _name in _STATUS_FLAG_NAMES:
    if not hasattr(chess, f"STATUS_{_name}"):
        raise ImportError(
            f"chess.STATUS_{_name} not found — python-chess's Status flags "
            "changed; verify/legality/checker.py's _STATUS_FLAG_NAMES needs updating."
        )


@dataclass
class CheckResult:
    fen: str
    # True only for a structurally parseable FEN that Board.status() reports
    # as chess.STATUS_VALID. False for every flagged position AND for a FEN
    # chess.Board() can't even parse — "valid" never means "unknown".
    valid: bool
    flags: list[str] = field(default_factory=list)
    raw_status: int | None = None
    # Set only when the FEN didn't parse at all (missing fields, bad piece
    # data, etc. — python-chess's own constructor-level validation). Distinct
    # from `flags`, which are Board.status()'s semantic-legality findings on
    # an already-parsed board.
    parse_error: str | None = None

    @property
    def flags_display(self) -> str:
        if self.parse_error is not None:
            return f"UNPARSEABLE: {self.parse_error}"
        if not self.flags:
            return "VALID"
        return "|".join(self.flags)


def check_fen(fen: str) -> CheckResult:
    """Check one FEN against python-chess's Board.status() oracle.

    Never raises for a malformed FEN — AGENTS.md rule 2 ("fail closed... never
    drop a level silently") means a FEN that can't even be parsed must still
    come back as an explicit, visible result, not an exception the caller has
    to remember to catch.
    """
    try:
        board = chess.Board(fen)
    except ValueError as exc:
        return CheckResult(fen=fen, valid=False, parse_error=str(exc))

    status = board.status()
    if status == chess.STATUS_VALID:
        return CheckResult(fen=fen, valid=True, flags=[], raw_status=int(status))

    flags = [name for name in _STATUS_FLAG_NAMES if status & getattr(chess, f"STATUS_{name}")]
    return CheckResult(fen=fen, valid=False, flags=flags, raw_status=int(status))
