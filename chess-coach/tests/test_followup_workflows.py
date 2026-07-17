import chess
import chess.engine

from app.analysis.followups import FollowUpWorkflows, classify_cause_nature, show_evidence, simplify
from app.engine import EngineService
from app.explanation.narrator import validate_followup_response
from tests.fakes import FakeEngine, make_fake_service


START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"


class PlayableEngine(FakeEngine):
    """White gets +0.30 before; Black is -0.20 after any White candidate."""

    def analyse(self, board, limit, multipv=1, **kwargs):
        infos = super().analyse(board, limit, multipv, **kwargs)
        cp = 30 if board.turn == chess.WHITE else -20
        for info in infos:
            info["score"] = chess.engine.PovScore(chess.engine.Cp(cp), board.turn)
        return infos


def playable_service():
    fake = PlayableEngine()
    return EngineService("unused", engine_factory=lambda _: fake)


def test_candidate_bad_move_returns_its_own_refutation():
    result = FollowUpWorkflows(make_fake_service()).candidate_move(START, "e4", 6, 5)
    assert result["question_type"] == "why_not_candidate"
    assert result["candidate_move"] == "e4"
    assert result["classification"] == "inaccuracy"
    assert result["refutation"]
    assert result["analysis_report"]["played_move"] == "e4"


def test_candidate_close_to_best_is_called_playable_not_bad():
    result = FollowUpWorkflows(playable_service()).candidate_move(START, "e4", 6, 5)
    assert result["eval_loss_cp"] < 50
    assert result["classification"] == "playable"
    assert not result["has_tactical_refutation"]


def test_illegal_candidate_is_reported_without_engine_diagnosis():
    result = FollowUpWorkflows(make_fake_service()).candidate_move(START, "e5", 6, 5)
    assert result["classification"] == "illegal"
    assert result["selected_cause"]["type"] == "illegal_move"
    assert not result["refutation"]


def test_threat_reuses_previous_multipv_evidence():
    previous = {
        "top_lines_after_played_move": [{"move": "d4", "pv": ["d4", "exd4", "cxd4"]}],
        "validated_cause": {"type": "allows_pawn_break", "summary": "Black gets the d4 break.", "evidence": ["d4 appears in 4/5 lines."], "confidence": .86},
    }
    result = FollowUpWorkflows(make_fake_service()).opponent_threat(START, previous, 6, 5)
    assert result["main_threat"]["move"] == "d4"
    assert result["reused_previous_report"]


def test_plan_moves_are_all_engine_candidates():
    result = FollowUpWorkflows(make_fake_service()).plan(START, 6, 5)
    candidates = set(result["engine_candidates"])
    assert result["plans"]
    assert all(set(plan["candidate_moves"]) <= candidates for plan in result["plans"])


def test_report_only_followups_do_not_add_chess_facts():
    previous = {
        "played_move": "h3", "played_refutation": ["d4", "exd4", "cxd4"],
        "best_move": "c4", "eval_before": {"raw": "+0.30"}, "eval_after": {"raw": "-0.80"},
        "validated_cause": {"type": "allows_pawn_break", "summary": "h3 allows d4.", "evidence": ["d4 repeats."], "confidence": .86},
        "consequences": [],
    }
    simple = simplify(previous)
    evidence = show_evidence(previous)
    nature = classify_cause_nature(previous)
    assert simple["main_reason"] == previous["validated_cause"]["summary"]
    assert evidence["key_line"] == ["h3", "d4", "exd4", "cxd4"]
    assert nature["nature"] == "positional"


def test_followup_validator_rejects_unsupported_candidate_and_mate_claims():
    playable = {"question_type": "why_not_candidate", "classification": "playable", "confidence": .8, "selected_cause": {"type": "unclear_engine_preference"}}
    assert not validate_followup_response("That move is a blunder.", playable)
    assert not validate_followup_response("It allows forced mate.", playable)
