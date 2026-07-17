"""Deterministic mistake classification and selection.

Turns per-move engine facts (eval before/after, eval loss) into a discrete
label. No engine or LLM calls here — pure rules over numbers.

``MistakeClassifier`` duck-types ``AnalysedMove`` (it only reads
``eval_before``, ``eval_after`` and ``eval_loss_cp``) so this module has no
runtime dependency on ``game_analysis`` — that keeps the import one-directional.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING

if TYPE_CHECKING:  # pragma: no cover
    from .game_analysis import AnalysedMove

# Classification labels.
OK = "ok"
INACCURACY = "inaccuracy"
MISTAKE = "mistake"
BLUNDER = "blunder"
MISSED_MATE = "missed_mate"
ALLOWED_MATE = "allowed_mate"
TABLEBASE_ERROR = "tablebase_error"  # reserved for later (Syzygy)

# Severity ranking for sorting the most instructive mistakes first.
SEVERITY_RANK = {
    TABLEBASE_ERROR: 7,
    ALLOWED_MATE: 6,
    MISSED_MATE: 5,
    BLUNDER: 4,
    MISTAKE: 3,
    INACCURACY: 2,
    OK: 1,
}


@dataclass
class Thresholds:
    """Centipawn eval-loss thresholds (inclusive lower bounds)."""

    inaccuracy: int = 50
    mistake: int = 100
    blunder: int = 200


class MistakeClassifier:
    def __init__(self, thresholds: Thresholds | None = None) -> None:
        self.t = thresholds or Thresholds()

    def classify(self, move: "AnalysedMove") -> str:
        before = move.eval_before
        after = move.eval_after

        before_already_lost = before.mate is not None and before.mate < 0
        after_mates_mover = after.mate is not None and after.mate < 0

        # 1) The move hands the opponent a forced mate that wasn't already forced.
        if after_mates_mover and not before_already_lost:
            return ALLOWED_MATE

        # 2) The mover had a forced mate and threw it away (didn't keep it and
        #    didn't just deliver it — after.mate == 0 means mate delivered).
        if before.mate is not None and before.mate > 0:
            still_mating = after.mate is not None and after.mate > 0
            delivered = after.mate == 0
            if not still_mating and not delivered:
                return MISSED_MATE

        # 3) Centipawn thresholds.
        loss = move.eval_loss_cp
        if loss >= self.t.blunder:
            return BLUNDER
        if loss >= self.t.mistake:
            return MISTAKE
        if loss >= self.t.inaccuracy:
            return INACCURACY
        return OK


def select_top_mistakes(
    moves: list["AnalysedMove"], limit: int
) -> list["AnalysedMove"]:
    """Return the ``limit`` most severe/instructive non-OK moves.

    Sorted by (severity rank, eval loss) descending, so forced-mate errors come
    first, then blunders, and larger eval swings rank above smaller ones.
    """
    mistakes = [m for m in moves if m.classification != OK]
    mistakes.sort(
        key=lambda m: (SEVERITY_RANK.get(m.classification, 0), m.eval_loss_cp),
        reverse=True,
    )
    return mistakes[:limit]
