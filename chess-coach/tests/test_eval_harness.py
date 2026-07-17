"""Milestone 14 — golden explanation-quality evals, all scripted and fast.

Every golden case runs the REAL deterministic stack (pipeline, detectors,
router, workflows, knowledge providers, game review, template narrator) with a
scripted engine, so failures mean explanation logic regressed — not Stockfish.
Slow real-Stockfish evals stay in ``python -m evals.run`` (optional).
"""

import json
from pathlib import Path

import pytest

from app.analysis.eval_harness import (
    ScriptedEngine,
    evaluate_expectations,
    load_golden_cases,
    run_case,
    summarize,
)
from app.analysis.question_router import route_question
from app.explanation.narrator import (
    validate_followup_response,
    validate_game_summary,
)

FIXTURES = Path(__file__).parent / "fixtures"
START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"

GOLDEN_CASES = load_golden_cases()


# --------------------------------------------------------------------------- #
# Dataset + runner plumbing                                                    #
# --------------------------------------------------------------------------- #


def test_golden_dataset_loads_and_is_well_formed():
    assert len(GOLDEN_CASES) >= 25
    categories = {case["category"] for case in GOLDEN_CASES}
    assert {"tactical", "positional", "endgame", "opening", "followup", "game_review"} <= categories


def test_dataset_loader_rejects_malformed_cases(tmp_path):
    bad = tmp_path / "bad.json"
    bad.write_text(json.dumps([{"id": "x", "category": "tactical"}]))
    with pytest.raises(ValueError, match="missing keys"):
        load_golden_cases(bad)
    dupes = tmp_path / "dupes.json"
    case = {"id": "x", "category": "t", "workflow": "question", "expected": {}}
    dupes.write_text(json.dumps([case, case]))
    with pytest.raises(ValueError, match="duplicate"):
        load_golden_cases(dupes)


@pytest.mark.parametrize("case", GOLDEN_CASES, ids=lambda case: case["id"])
def test_golden_case(case):
    result = run_case(case)
    assert result.passed, summarize([result])


def test_failure_produces_useful_diff():
    actual = {"question_type": "why_move_bad", "classification": "blunder",
              "cause_type": "loses_material", "confidence": 0.95, "prose": "It loses a queen."}
    case = {"id": "diff_demo", "expected": {"cause_type": "allows_pawn_break", "must_mention": ["d4"]}}
    result = evaluate_expectations(case, actual)
    assert not result.passed
    assert result.score < 1.0
    assert result.checks == {"cause_type": False, "must_mention": False}
    assert any("expected 'allows_pawn_break', got 'loses_material'" in f for f in result.failures)
    assert any("'d4' missing" in f for f in result.failures)
    payload = result.to_dict()
    assert payload["case_id"] == "diff_demo" and payload["passed"] is False


def test_scripted_engine_replays_legal_pvs_and_falls_back():
    import chess
    import chess.engine

    engine = ScriptedEngine(START, {"": [{"pv": ["e4", "e5", "Nf3"], "cp": 25}]})
    infos = engine.analyse(chess.Board(START), chess.engine.Limit(depth=6), multipv=1)
    assert [move.uci() for move in infos[0]["pv"]] == ["e2e4", "e7e5", "g1f3"]
    assert infos[0]["score"].relative.score() == 25
    board = chess.Board(START)
    board.push_san("d4")  # unscripted position → bland fallback lines
    fallback = engine.analyse(board, chess.engine.Limit(depth=6), multipv=3)
    assert len(fallback) == 3


# --------------------------------------------------------------------------- #
# 14E — router benchmark                                                       #
# --------------------------------------------------------------------------- #


with open(FIXTURES / "router_benchmark.json", encoding="utf-8") as handle:
    ROUTER_BENCHMARK = json.load(handle)


@pytest.mark.parametrize("bench", ROUTER_BENCHMARK, ids=lambda bench: bench["question"])
def test_router_benchmark(bench):
    routed = route_question(
        fen=bench.get("fen", START),
        user_question=bench["question"],
        selected_move=bench.get("selected_move"),
        previous_analysis_report={"stub": True} if bench.get("previous_report") else None,
    )
    if "expected_type" in bench:
        assert routed.question_type == bench["expected_type"], (
            f"{bench['question']!r}: expected {bench['expected_type']}, got {routed.question_type}"
        )
    else:
        assert routed.question_type in bench["expected_type_any_of"], (
            f"{bench['question']!r}: expected one of {bench['expected_type_any_of']}, got {routed.question_type}"
        )


# --------------------------------------------------------------------------- #
# 14D — narrator validation benchmark                                          #
# --------------------------------------------------------------------------- #


with open(FIXTURES / "narrator_validation.json", encoding="utf-8") as handle:
    NARRATOR_CASES = json.load(handle)


@pytest.mark.parametrize("bench", NARRATOR_CASES, ids=lambda bench: bench["id"])
def test_narrator_validation_benchmark(bench):
    validator = validate_game_summary if bench["validator"] == "summary" else validate_followup_response
    assert validator(bench["text"], bench["report"]) is bench["expect_valid"], (
        f"{bench['id']}: expected valid={bench['expect_valid']} for {bench['text']!r}"
    )