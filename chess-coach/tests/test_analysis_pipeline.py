from app.analysis import AnalysisPipeline
from app.explanation.narrator import deterministic_explanation, validate_response
from tests.fakes import make_fake_service

START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"


def test_pipeline_builds_report_before_narration():
    report = AnalysisPipeline(make_fake_service()).analyse_move(
        START, "e2e4", depth=6, multipv=3
    )
    assert report.played_move == "e4"
    assert report.eval_before.perspective == "white"
    assert report.eval_after.perspective == "white"
    assert len(report.top_lines_after_played_move) == 3
    payload = report.narrator_payload()
    assert "fen_before" not in payload
    assert payload["validated_cause"] == report.to_dict()["validated_cause"]
    assert report.thinking_error is not None
    assert set(report.severity) == {"tactical_clarity", "trainability", "position_relevance"}
    assert payload["thinking_error"] == report.to_dict()["thinking_error"]


def test_low_confidence_fallback_is_honest_and_validator_rejects_inventions():
    report = AnalysisPipeline(make_fake_service()).analyse_move(
        START, "e2e4", depth=6, multipv=1
    )
    assert report.confidence == "low"
    assert "subtle" in deterministic_explanation(report).lower()
    assert not validate_response("This forces mate and wins a queen.", report)
