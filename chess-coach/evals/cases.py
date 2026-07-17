"""Sample games with known mistakes and their expected properties.

Each ``EvalCase`` pins down ONE known mistake in a game and the properties the
pipeline must satisfy for it. See ``evals/README.md`` for how to add cases.

The classifications / best moves below were confirmed against Stockfish; where a
best move can shift with search depth it is left as ``None`` (skipped).
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Optional


@dataclass(frozen=True)
class EvalCase:
    name: str
    description: str
    pgn: str
    # The move under test:
    move_number: int
    move_side: str  # "white" | "black"
    played_san: str  # SAN as played (check/mate suffixes optional)
    # Expectations:
    min_classification: str = "mistake"  # severity floor (mistake or worse)
    expected_classification: Optional[str] = None  # exact label, if known
    expected_best_move: Optional[str] = None  # SAN, if deterministic
    # Analysis params:
    side: str = "white"
    depth: int = 14
    multipv: int = 3


CASES: list[EvalCase] = [
    EvalCase(
        name="hanging_queen",
        description="White grabs a defended pawn and hangs the queen (3. Qxe5+? Nxe5).",
        pgn="1. e4 e5 2. Qh5 Nc6 3. Qxe5 Nxe5",
        move_number=3,
        move_side="white",
        played_san="Qxe5",
        min_classification="blunder",
        side="white",
    ),
    EvalCase(
        name="missed_mate_in_one",
        description="White has Qxf7# but plays 4. Qf3, missing mate in one.",
        pgn="1. e4 e5 2. Bc4 Bc5 3. Qh5 Nf6 4. Qf3",
        move_number=4,
        move_side="white",
        played_san="Qf3",
        expected_classification="missed_mate",
        expected_best_move="Qxf7#",
        side="white",
    ),
    EvalCase(
        name="allowed_mate_in_one",
        description="Fool's mate: 2. g4?? allows 2... Qh4#.",
        pgn="1. f3 e5 2. g4 Qh4#",
        move_number=2,
        move_side="white",
        played_san="g4",
        expected_classification="allowed_mate",
        side="white",
    ),
    EvalCase(
        name="bad_sacrifice",
        description="Unsound bishop sac 3. Bxf7+? Kxf7 for a single pawn.",
        pgn="1. e4 e5 2. Bc4 Nc6 3. Bxf7+ Kxf7",
        move_number=3,
        move_side="white",
        played_san="Bxf7+",
        min_classification="mistake",
        side="white",
    ),
    EvalCase(
        name="endgame_blunder",
        description="Rook endgame: 1. Kf1?? drops the rook instead of 1. Rxa2 "
        "(tablebases not yet used; detected purely by eval).",
        pgn='[SetUp "1"]\n[FEN "6k1/8/8/8/8/8/r7/R5K1 w - - 0 1"]\n\n1. Kf1 *',
        move_number=1,
        move_side="white",
        played_san="Kf1",
        min_classification="blunder",
        expected_best_move="Rxa2",
        side="white",
        depth=16,
    ),
]
