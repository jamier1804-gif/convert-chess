"""Deterministic chess-explanation evaluation harness (Milestone 14).

Runs golden cases (``tests/fixtures/golden_positions.json``) through the REAL
deterministic stack — pipeline, detectors, question router/workflows, knowledge
providers, game review, template narrator — with a *scripted* engine double so
results do not depend on Stockfish depth/version. Only the search is faked:
PVs are replayed on real boards, so detectors operate on legal positions.

Run all cases:              python -m app.analysis.eval_harness
Run one case by id:         python -m app.analysis.eval_harness allows_mate_001
Pytest wrapper:             tests/test_eval_harness.py (part of the normal suite)
Slow real-Stockfish evals:  python -m evals.run  (optional, separate)
"""

from __future__ import annotations

import json
import sys
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Optional
from unittest.mock import patch

import chess
import chess.engine

from ..engine import EngineService
from .knowledge import OpeningProvider, TablebaseProvider
from .pipeline import AnalysisPipeline

DEFAULT_DATASET = Path(__file__).resolve().parents[2] / "tests" / "fixtures" / "golden_positions.json"

START_FEN = chess.STARTING_FEN


# --------------------------------------------------------------------------- #
# Scripted fixtures (14C)                                                      #
# --------------------------------------------------------------------------- #


def _fen_after(start_fen: str, sans: list[str]) -> str:
    board = chess.Board(start_fen)
    for san in sans:
        board.push_san(san)
    return board.fen()


class ScriptedEngine:
    """Engine double whose MultiPV lines are scripted per position.

    Script keys are SAN paths from the case's start position ("" = the start
    position itself, "g3" = after g3, "c3 Nf6" = after those two plies).
    Unscripted positions fall back to bland legal-move lines (~+0.30), so a
    case only needs to script the positions its expectations depend on.
    """

    def __init__(self, start_fen: str, script: Optional[dict[str, list[dict]]] = None) -> None:
        self._lines_by_fen: dict[str, list[dict]] = {}
        for path, lines in (script or {}).items():
            fen = _fen_after(start_fen, path.split())
            self._lines_by_fen[fen] = lines

    def analyse(self, board: chess.Board, limit: Any, multipv: int = 1, **kwargs: Any):
        entries = self._lines_by_fen.get(board.fen())
        if entries is None:
            return self._fallback(board, limit, multipv)
        infos = []
        for rank, entry in enumerate(entries[:max(multipv, 1)], 1):
            walker = board.copy()
            pv = []
            for san in entry.get("pv", []):
                move = walker.parse_san(san)
                pv.append(move)
                walker.push(move)
            mate = entry.get("mate")
            score = chess.engine.Mate(mate) if mate is not None else chess.engine.Cp(entry.get("cp", 0))
            infos.append({
                "multipv": rank,
                "score": chess.engine.PovScore(score, board.turn),
                "pv": pv,
                "depth": getattr(limit, "depth", 1),
            })
        return infos

    @staticmethod
    def _fallback(board: chess.Board, limit: Any, multipv: int):
        infos = []
        for rank, move in enumerate(list(board.legal_moves)[:max(multipv, 1)], 1):
            after = board.copy()
            after.push(move)
            pv = [move]
            replies = list(after.legal_moves)
            if replies:
                pv.append(replies[0])
            infos.append({
                "multipv": rank,
                "score": chess.engine.PovScore(chess.engine.Cp(30 - rank * 15), board.turn),
                "pv": pv,
                "depth": getattr(limit, "depth", 1),
            })
        return infos

    def quit(self) -> None:  # EngineService lifecycle hook
        pass


class ScriptedTablebase:
    """Syzygy double: fixed white-POV WDL/DTZ, negated for Black to move."""

    def __init__(self, white_wdl: int = 0, dtz: int = 0) -> None:
        self.white_wdl = white_wdl
        self.dtz = dtz

    def probe_wdl(self, board: chess.Board) -> int:
        return self.white_wdl if board.turn == chess.WHITE else -self.white_wdl

    def probe_dtz(self, board: chess.Board) -> int:
        wdl = self.probe_wdl(board)
        return self.dtz if wdl > 0 else -self.dtz if wdl < 0 else 0


def _make_engine_service(start_fen: str, script: Optional[dict]) -> EngineService:
    engine = ScriptedEngine(start_fen, script)
    return EngineService("scripted", engine_factory=lambda _path: engine)


def _make_providers(case: dict) -> tuple[Optional[TablebaseProvider], Optional[OpeningProvider]]:
    config = case.get("providers") or {}
    tablebase = None
    if "tablebase" in config:
        spec = config["tablebase"] or {}
        tablebase = TablebaseProvider(
            path="", tablebase=ScriptedTablebase(spec.get("wdl", 0), spec.get("dtz", 0))
        )
    opening = OpeningProvider(entries=config["opening_entries"]) if "opening_entries" in config else None
    return tablebase, opening


# --------------------------------------------------------------------------- #
# Dataset (14A)                                                                #
# --------------------------------------------------------------------------- #


REQUIRED_KEYS = {"id", "category", "workflow", "expected"}
WORKFLOWS = {"move_explanation", "question", "game_review"}


def load_golden_cases(path: Optional[Path] = None) -> list[dict]:
    with open(path or DEFAULT_DATASET, encoding="utf-8") as handle:
        cases = json.load(handle)
    if not isinstance(cases, list) or not cases:
        raise ValueError("golden dataset must be a non-empty JSON list")
    seen: set[str] = set()
    for case in cases:
        missing = REQUIRED_KEYS - set(case)
        if missing:
            raise ValueError(f"case {case.get('id', '<no id>')!r} missing keys: {sorted(missing)}")
        if case["workflow"] not in WORKFLOWS:
            raise ValueError(f"case {case['id']!r} has unknown workflow {case['workflow']!r}")
        if case["id"] in seen:
            raise ValueError(f"duplicate case id {case['id']!r}")
        seen.add(case["id"])
    return cases


def _case_start_fen(case: dict) -> str:
    fen = case.get("fen") or START_FEN
    if case.get("setup_moves"):
        fen = _fen_after(fen, case["setup_moves"])
    return fen


# --------------------------------------------------------------------------- #
# Case execution (14B)                                                         #
# --------------------------------------------------------------------------- #


def _run_move_explanation(case: dict, engine: EngineService) -> dict:
    from ..explanation.narrator import deterministic_explanation

    fen = _case_start_fen(case)
    board = chess.Board(fen)
    move = board.parse_san(case["move"])
    options = case.get("options") or {}
    report = AnalysisPipeline(engine).analyse_move(
        fen, move.uci(),
        depth=options.get("depth", 6), multipv=options.get("multipv", 5),
    )
    return {
        "question_type": "why_move_bad",
        "classification": report.classification,
        "cause_type": report.validated_cause.type,
        "confidence": report.validated_cause.confidence,
        "prose": deterministic_explanation(report),
        "report": report.to_dict(),
    }


def _run_question(case: dict, engine: EngineService) -> dict:
    from ..explanation.narrator import StructuredNarrator
    from .question_service import QuestionService

    fen = _case_start_fen(case)
    options = case.get("options") or {}
    tablebase, opening = _make_providers(case)
    service = QuestionService(engine, StructuredNarrator(None), tablebase=tablebase, opening=opening)

    previous = None
    if case.get("previous_move"):
        board = chess.Board(fen)
        move = board.parse_san(case["previous_move"])
        previous = AnalysisPipeline(engine).analyse_move(
            fen, move.uci(), depth=options.get("depth", 6), multipv=options.get("multipv", 5)
        ).to_dict()

    result = service.answer(
        fen=fen,
        user_question=case["question"],
        move_played=case.get("move_played"),
        selected_move=case.get("selected_move"),
        previous_analysis_report=previous,
        game_context=case.get("game_context"),
        depth=options.get("depth", 6),
        multipv=options.get("multipv", 3),
    )
    report = result.get("report") or {}
    cause = (
        report.get("validated_cause") or report.get("selected_cause")
        or report.get("best_move_purpose") or {}
    )
    return {
        "question_type": result["question_type"],
        "classification": report.get("classification"),
        "cause_type": cause.get("type"),
        "confidence": result["confidence"],
        "prose": result["answer"],
        "report": report,
    }


def _run_game_review(case: dict, engine: EngineService) -> dict:
    import app.analysis.game_review as game_review_module
    from ..explanation.narrator import StructuredNarrator

    options = case.get("options") or {}
    tablebase, opening = _make_providers(case)
    patches = []
    if tablebase is not None:
        patches.append(patch.object(game_review_module, "get_tablebase_provider", lambda: tablebase))
    if opening is not None:
        patches.append(patch.object(game_review_module, "get_opening_provider", lambda: opening))
    for item in patches:
        item.start()
    try:
        review = game_review_module.build_game_review(
            case["pgn"], engine,
            initial_fen=case.get("fen"),
            shallow_depth=options.get("shallow_depth", 6),
            deep_depth=options.get("deep_depth", 6),
            multipv=options.get("multipv", 3),
            max_critical_moments=options.get("max_critical_moments", 5),
            max_analyzed_plies=options.get("max_analyzed_plies"),
        )
    finally:
        for item in patches:
            item.stop()
    summary = StructuredNarrator(None).game_review(review)
    review["summary"] = summary
    return {
        "question_type": "game_review",
        "prose": summary,
        "report": review,
        "critical_moments": review["critical_moments"],
        "theme_types": [theme["type"] for theme in review["themes"]],
        "moment_move_numbers": [moment["move_number"] for moment in review["critical_moments"]],
        "moment_cause_types": [moment["selected_cause"]["type"] for moment in review["critical_moments"]],
    }


# --------------------------------------------------------------------------- #
# Assertions and scoring (14B/14I)                                             #
# --------------------------------------------------------------------------- #


@dataclass
class CaseResult:
    case_id: str
    passed: bool
    score: float
    checks: dict[str, bool] = field(default_factory=dict)
    failures: list[str] = field(default_factory=list)

    def to_dict(self) -> dict:
        return {
            "case_id": self.case_id, "score": round(self.score, 2),
            "passed": self.passed, "checks": self.checks, "failures": self.failures,
        }


def _resolve_path(root: Any, dotted: str) -> tuple[bool, Any]:
    node = root
    for part in dotted.split("."):
        if isinstance(node, dict) and part in node:
            node = node[part]
        else:
            return False, None
    return True, node


def _check_no_unsupported_claims(actual: dict) -> bool:
    from ..explanation.narrator import validate_followup_response, validate_game_summary

    prose = actual.get("prose") or ""
    report = actual.get("report") or {}
    if actual.get("question_type") == "game_review":
        return validate_game_summary(prose, report)
    return validate_followup_response(prose, report)


def evaluate_expectations(case: dict, actual: dict) -> CaseResult:
    expected = case["expected"]
    checks: dict[str, bool] = {}
    failures: list[str] = []

    def check(name: str, ok: bool, detail: str) -> None:
        checks[name] = checks.get(name, True) and bool(ok)
        if not ok:
            failures.append(detail)

    prose = (actual.get("prose") or "").lower()

    if "question_type" in expected:
        got = actual.get("question_type")
        check("router", got == expected["question_type"],
              f"question_type: expected {expected['question_type']!r}, got {got!r}")
    if "question_type_any_of" in expected:
        got = actual.get("question_type")
        check("router", got in expected["question_type_any_of"],
              f"question_type: expected one of {expected['question_type_any_of']}, got {got!r}")
    if "classification" in expected:
        got = actual.get("classification")
        check("classification", got == expected["classification"],
              f"classification: expected {expected['classification']!r}, got {got!r}")
    if "classification_any_of" in expected:
        got = actual.get("classification")
        check("classification", got in expected["classification_any_of"],
              f"classification: expected one of {expected['classification_any_of']}, got {got!r}")
    if "cause_type" in expected:
        got = actual.get("cause_type")
        check("cause_type", got == expected["cause_type"],
              f"cause_type: expected {expected['cause_type']!r}, got {got!r}")
    if "cause_type_any_of" in expected:
        got = actual.get("cause_type")
        check("cause_type", got in expected["cause_type_any_of"],
              f"cause_type: expected one of {expected['cause_type_any_of']}, got {got!r}")
    for needle in expected.get("must_mention", []):
        check("must_mention", needle.lower() in prose,
              f"must_mention: {needle!r} missing from prose {actual.get('prose')!r}")
    for needle in expected.get("must_not_mention", []):
        check("must_not_mention", needle.lower() not in prose,
              f"must_not_mention: forbidden {needle!r} present in prose")
    if "confidence_min" in expected:
        got = actual.get("confidence")
        check("confidence", got is not None and got >= expected["confidence_min"],
              f"confidence: expected >= {expected['confidence_min']}, got {got}")
    if "confidence_max" in expected:
        got = actual.get("confidence")
        check("confidence", got is not None and got <= expected["confidence_max"],
              f"confidence: expected <= {expected['confidence_max']}, got {got}")
    for dotted in expected.get("field_exists", []):
        found, value = _resolve_path(actual, dotted)
        check("fields", found and value is not None, f"field_exists: {dotted!r} missing or null")
    for dotted in expected.get("field_absent", []):
        found, value = _resolve_path(actual, dotted)
        check("fields", not found or value is None, f"field_absent: {dotted!r} unexpectedly present")
    for dotted, wanted in (expected.get("field_equals") or {}).items():
        found, value = _resolve_path(actual, dotted)
        check("fields", found and value == wanted,
              f"field_equals: {dotted!r} expected {wanted!r}, got {value!r}" if found else f"field_equals: {dotted!r} missing")
    if expected.get("no_unsupported_claims"):
        check("claims", _check_no_unsupported_claims(actual), "no_unsupported_claims: validator rejected the prose")

    # Game-review-specific expectations (14F).
    if "critical_moment_count_min" in expected:
        count = len(actual.get("critical_moments") or [])
        check("review", count >= expected["critical_moment_count_min"],
              f"critical moments: expected >= {expected['critical_moment_count_min']}, got {count}")
    if "critical_moment_count_max" in expected:
        count = len(actual.get("critical_moments") or [])
        check("review", count <= expected["critical_moment_count_max"],
              f"critical moments: expected <= {expected['critical_moment_count_max']}, got {count}")
    for number in expected.get("must_include_move_numbers", []):
        check("review", number in (actual.get("moment_move_numbers") or []),
              f"move number {number} not among critical moments {actual.get('moment_move_numbers')}")
    if "theme_any_of" in expected:
        themes = set(actual.get("theme_types") or []) | set(actual.get("moment_cause_types") or [])
        check("review", bool(themes & set(expected["theme_any_of"])),
              f"themes: expected one of {expected['theme_any_of']}, got {sorted(themes)}")
    for needle in expected.get("summary_must_mention", []):
        check("must_mention", needle.lower() in prose,
              f"summary_must_mention: {needle!r} missing from summary {actual.get('prose')!r}")
    for needle in expected.get("summary_must_not_mention", []):
        check("must_not_mention", needle.lower() not in prose,
              f"summary_must_not_mention: forbidden {needle!r} present in summary")

    score = sum(1 for ok in checks.values() if ok) / len(checks) if checks else 0.0
    return CaseResult(case["id"], passed=bool(checks) and all(checks.values()), score=score,
                      checks=checks, failures=failures)


def run_case(case: dict) -> CaseResult:
    start_fen = _case_start_fen(case) if case["workflow"] != "game_review" else (case.get("fen") or START_FEN)
    engine = _make_engine_service(start_fen, case.get("engine_script"))
    try:
        if case["workflow"] == "move_explanation":
            actual = _run_move_explanation(case, engine)
        elif case["workflow"] == "question":
            actual = _run_question(case, engine)
        else:
            actual = _run_game_review(case, engine)
    except Exception as exc:
        return CaseResult(case["id"], passed=False, score=0.0,
                          checks={"execution": False},
                          failures=[f"execution error: {type(exc).__name__}: {exc}"])
    return evaluate_expectations(case, actual)


def run_all(cases: Optional[list[dict]] = None) -> list[CaseResult]:
    return [run_case(case) for case in (cases if cases is not None else load_golden_cases())]


def summarize(results: list[CaseResult]) -> str:
    lines = []
    failed = [result for result in results if not result.passed]
    for result in results:
        status = "PASS" if result.passed else "FAIL"
        lines.append(f"[{status}] {result.case_id}  score={result.score:.2f}")
        for failure in result.failures:
            lines.append(f"        - {failure}")
    lines.append("")
    lines.append(f"{len(results) - len(failed)}/{len(results)} golden cases passed")
    return "\n".join(lines)


def main(argv: list[str]) -> int:
    cases = load_golden_cases()
    if argv:
        wanted = set(argv)
        cases = [case for case in cases if case["id"] in wanted]
        if not cases:
            print(f"no cases match {sorted(wanted)}")
            return 1
    results = run_all(cases)
    print(summarize(results))
    return sum(1 for result in results if not result.passed)


if __name__ == "__main__":  # pragma: no cover
    sys.exit(main(sys.argv[1:]))
