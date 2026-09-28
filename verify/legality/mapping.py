"""Maps T002's fixture-level `expected_rejection` labels to the
`Board.status()` flag name(s) (see checker.py) that must appear for this
checker to agree the fixture is correctly rejected.

T002 wrote fixtures independently of any verifier (its independence rule
required that), so its `expected_rejection` values are human labels, not
python-chess flag names — e.g. a fixture says `OPPOSITE_SIDE_IN_CHECK`, the
oracle says `OPPOSITE_CHECK`. This table is the one place that translation
happens; Phase 2's real pipeline should import it rather than re-deriving it.

Each entry is either:
  - a frozenset of flag names, meaning "at least one of these flags must be
    present" (a fixture passes if the checker's flags intersect this set), or
  - None, meaning T002 already established (see reports/T002-known-bad.md)
    that no python-chess Status flag corresponds to this claim — a known
    coverage gap, not something to work around here. AGENTS.md rule 1: if no
    oracle covers a case, the answer is UNKNOWN, never a hand-rolled guess.
"""

from __future__ import annotations

EXPECTED_REJECTION_TO_FLAGS: dict[str, frozenset[str] | None] = {
    "OPPOSITE_SIDE_IN_CHECK": frozenset({"OPPOSITE_CHECK"}),
    # Adjacent kings: python-chess has no dedicated flag for this (T002's
    # finding) — it happens to also trip OPPOSITE_CHECK, since each king
    # attacks the other's square. Still a real, correct rejection; just not
    # independently distinguishable from an ordinary opposite-check case.
    "KINGS_ADJACENT": frozenset({"OPPOSITE_CHECK"}),
    "MISSING_KING": frozenset({"NO_WHITE_KING", "NO_BLACK_KING"}),
    "TOO_MANY_KINGS": frozenset({"TOO_MANY_KINGS"}),
    "TOO_MANY_WHITE_PAWNS": frozenset({"TOO_MANY_WHITE_PAWNS"}),
    "TOO_MANY_BLACK_PAWNS": frozenset({"TOO_MANY_BLACK_PAWNS"}),
    "PAWN_ON_BACK_RANK": frozenset({"PAWNS_ON_BACKRANK"}),
    "BAD_CASTLING_RIGHTS": frozenset({"BAD_CASTLING_RIGHTS"}),
    "INVALID_EN_PASSANT_SQUARE": frozenset({"INVALID_EP_SQUARE"}),
    "TOO_MANY_CHECKERS": frozenset({"TOO_MANY_CHECKERS"}),
    # Coverage gaps, per reports/T002-known-bad.md: Board.status() returns
    # VALID for both of these. Recorded here (mapped to None) rather than
    # omitted, so a fixture using either label is recognized as a known,
    # documented gap instead of an unmapped-label error.
    "IMPOSSIBLE_DOUBLE_CHECK": None,
    "IMPOSSIBLE_PROMOTED_MATERIAL": None,
}


class UnmappedExpectedRejection(Exception):
    """Raised for an expected_rejection label this table doesn't know about.

    Fails closed (AGENTS.md rule 2): an unrecognized label must stop the run,
    not be silently treated as either a pass or a gap.
    """


def required_flags(expected_rejection: str | None) -> frozenset[str] | None:
    """Return the flag set a fixture with this `expected_rejection` needs.

    `None` in means a known-good fixture (no rejection expected) — returns
    `frozenset()`, satisfied only by a VALID (flagless) check result.
    `None` out means a documented coverage gap: no python-chess flag can
    satisfy this fixture, by design (see module docstring).
    """
    if expected_rejection is None:
        return frozenset()
    if expected_rejection not in EXPECTED_REJECTION_TO_FLAGS:
        raise UnmappedExpectedRejection(
            f"no mapping for expected_rejection={expected_rejection!r} — "
            "add it to EXPECTED_REJECTION_TO_FLAGS (verify/legality/mapping.py)."
        )
    return EXPECTED_REJECTION_TO_FLAGS[expected_rejection]
