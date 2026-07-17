import pytest

from app.analysis.question_router import route_question


START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"


@pytest.mark.parametrize(("question", "expected"), [
    ("Why was this bad?", "why_move_bad"),
    ("Why is c4 best?", "why_best_move"),
    ("Why can't I take?", "why_not_candidate"),
    ("What was Black threatening?", "opponent_threat"),
    ("What's the plan?", "plan_request"),
    ("Explain simpler", "simpler_explanation"),
    ("Show the line", "evidence_request"),
    ("Was this tactical or positional?", "tactical_or_positional"),
])
def test_routes_supported_questions(question, expected):
    route = route_question(
        fen=START, user_question=question, move_played="e2e4",
        selected_move="e2e4" if expected == "why_not_candidate" else None,
        previous_analysis_report={} if expected in {"simpler_explanation", "evidence_request", "tactical_or_positional"} else None,
    )
    assert route.question_type == expected


def test_uncertain_question_reuses_previous_report_without_engine():
    route = route_question(fen=START, user_question="huh?", previous_analysis_report={"id": "old"})
    assert route.question_type == "line_explanation"
    assert not route.requires_engine
    assert route.requires_previous_report


def test_extracts_explicit_san_candidate_from_question():
    route = route_question(fen=START, user_question="Why not Bxf7+?")
    assert route.question_type == "why_not_candidate"
    assert route.candidate_move == "Bxf7+"
