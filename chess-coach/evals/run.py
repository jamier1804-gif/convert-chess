"""Run the analysis pipeline over the sample games and report pass/fail.

    python -m evals.run                 # run all cases
    python -m evals.run hanging_queen   # run one (or more) cases by name

Requires Stockfish (set STOCKFISH_PATH or have it on PATH). Exit code equals the
number of failed cases (0 = all passed), so it can gate CI.
"""

from __future__ import annotations

import os
import shutil
import sys
from dataclasses import dataclass

from app.coach import _briefing_sans, fallback_explanation
from app.engine import EngineService
from app.game_analysis import AnalysedMove, analyse_game
from app.grounding import check_answer
from app.mistakes import SEVERITY_RANK, select_top_mistakes
from app.pgn import parse_pgn

from evals.cases import CASES, EvalCase

STOCKFISH_PATH = os.environ.get("STOCKFISH_PATH", "stockfish")


def _norm(san: str | None) -> str:
    return (san or "").rstrip("+#!?")


@dataclass
class Check:
    name: str
    passed: bool
    detail: str = ""


def _find_move(moves: list[AnalysedMove], case: EvalCase) -> AnalysedMove | None:
    for m in moves:
        if (
            m.move_number == case.move_number
            and m.side == case.move_side
            and _norm(m.san) == _norm(case.played_san)
        ):
            return m
    return None


def run_case(case: EvalCase, engine: EngineService) -> list[Check]:
    checks: list[Check] = []
    analysis = analyse_game(
        parse_pgn(case.pgn), engine, depth=case.depth, multipv=case.multipv, side=case.side
    )
    move = _find_move(analysis.analysed_moves, case)

    if move is None:
        return [Check("mistake_detected", False, "target move not found in analysis")]

    # 1) The move is flagged as a mistake at all.
    detected = move.classification != "ok"
    checks.append(Check("mistake_detected", detected, f"classification={move.classification}"))

    # 2) Classification meets the severity floor (and exact label if specified).
    floor = SEVERITY_RANK[case.min_classification]
    sev_ok = SEVERITY_RANK.get(move.classification, 0) >= floor
    if case.expected_classification:
        sev_ok = sev_ok and move.classification == case.expected_classification
        detail = f"got {move.classification}, expected {case.expected_classification}"
    else:
        detail = f"got {move.classification}, need >= {case.min_classification}"
    checks.append(Check("classification_ok", sev_ok, detail))

    # 3) Best move matches expectation, when known.
    if case.expected_best_move is not None:
        best_ok = _norm(move.best_move_san) == _norm(case.expected_best_move)
        checks.append(
            Check("best_move_matches", best_ok, f"got {move.best_move_san}, expected {case.expected_best_move}")
        )

    # 4) Explanation-quality checks: the deterministic fallback explanation must
    #    itself clear the grounding gate (legal cited lines, no unbacked mate).
    explanation = fallback_explanation(move)
    mate_ok = (
        move.eval_before.mate is not None
        or move.eval_after.mate is not None
        or any(line.mate is not None for line in move.lines_before)
    )
    report = check_answer(
        explanation,
        anchors=[move.fen_before, move.fen_after],
        known_sans=_briefing_sans(move),
        mate_ok=mate_ok,
    )
    checks.append(
        Check("fallback_grounded", report.ok, "; ".join(report.violations) or "clean")
    )

    mentions_reply = bool(move.played_continuation_san) and (
        _norm(move.played_continuation_san[0]) in explanation
    )
    checks.append(
        Check(
            "includes_refutation",
            mentions_reply or not move.played_continuation_san,
            f"explanation={explanation!r}",
        )
    )

    return checks


def main(argv: list[str] | None = None) -> int:
    argv = argv if argv is not None else sys.argv[1:]

    if shutil.which(STOCKFISH_PATH) is None:
        print(f"SKIPPED: Stockfish not found (looked for {STOCKFISH_PATH!r}).")
        print("Set STOCKFISH_PATH or install Stockfish to run the evals.")
        return 0

    selected = [c for c in CASES if not argv or c.name in argv]
    if not selected:
        print(f"No matching cases for {argv}. Available: {[c.name for c in CASES]}")
        return 1

    engine = EngineService(STOCKFISH_PATH)
    failed = 0
    try:
        for case in selected:
            checks = run_case(case, engine)
            case_passed = all(c.passed for c in checks)
            failed += 0 if case_passed else 1
            status = "PASS" if case_passed else "FAIL"
            print(f"\n[{status}] {case.name} — {case.description}")
            for c in checks:
                mark = "  ok  " if c.passed else " FAIL "
                print(f"    [{mark}] {c.name}: {c.detail}")
    finally:
        engine.close()

    total = len(selected)
    print(f"\n{'=' * 60}")
    print(f"Summary: {total - failed}/{total} cases passed, {failed} failed.")
    return failed


if __name__ == "__main__":
    raise SystemExit(main())
