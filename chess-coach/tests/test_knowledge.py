"""Milestone 13 — optional knowledge providers (tablebase, opening, principles)."""

import chess
import pytest

from app.analysis.followups import FollowUpWorkflows
from app.analysis.knowledge import build_move_knowledge, engine_agreement
from app.analysis.knowledge.opening import OpeningProvider, opening_principles
from app.analysis.knowledge.tablebase import TablebaseProvider
from app.analysis.pipeline import AnalysisPipeline
from app.analysis.question_router import route_question
from app.analysis.question_service import QuestionService
from app.explanation.narrator import (
    StructuredNarrator,
    deterministic_followup,
    deterministic_game_summary,
    validate_followup_response,
    validate_game_summary,
)
from tests.fakes import make_fake_service

START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
KQ_VS_K = "4k3/8/8/8/8/8/8/4KQ2 w - - 0 1"      # 3 pieces, side to move winning
KP_DRAW = "8/8/8/8/8/4k3/4p3/4K3 b - - 0 1"      # 3 pieces


class FakeSyzygy:
    """Injectable tablebase double: fixed WDL for the given side to move."""

    def __init__(self, white_wdl: int = 2, dtz: int = 8, raise_key_error: bool = False):
        self.white_wdl = white_wdl
        self.dtz = dtz
        self.raise_key_error = raise_key_error

    def probe_wdl(self, board):
        if self.raise_key_error:
            raise KeyError("missing table")
        return self.white_wdl if board.turn == chess.WHITE else -self.white_wdl

    def probe_dtz(self, board):
        if self.raise_key_error:
            raise KeyError("missing table")
        wdl = self.probe_wdl(board)
        return self.dtz if wdl > 0 else -self.dtz if wdl < 0 else 0


def winning_provider() -> TablebaseProvider:
    return TablebaseProvider(path="", tablebase=FakeSyzygy(white_wdl=2))


def drawn_provider() -> TablebaseProvider:
    return TablebaseProvider(path="", tablebase=FakeSyzygy(white_wdl=0))


# --------------------------------------------------------------------------- #
# 13B — TablebaseProvider                                                      #
# --------------------------------------------------------------------------- #


def test_tablebase_not_configured():
    provider = TablebaseProvider(path="")
    assert provider.status() == "not_configured"
    probe = provider.probe(KQ_VS_K)
    assert probe == {"available": False, "reason": "not_configured", "piece_count": 3}


def test_tablebase_too_many_pieces():
    provider = winning_provider()
    probe = provider.probe(START)
    assert probe["available"] is False
    assert probe["reason"] == "too_many_pieces"
    assert probe["piece_count"] == 32


def test_tablebase_missing_files_and_bad_path():
    provider = TablebaseProvider(path="", tablebase=FakeSyzygy(raise_key_error=True))
    assert provider.probe(KQ_VS_K)["reason"] == "missing_files"
    broken = TablebaseProvider(path="/nonexistent/syzygy/dir")
    # A configured-but-unopenable path degrades, never raises.
    assert broken.probe(KQ_VS_K)["available"] is False


def test_tablebase_win_and_draw_results():
    win = winning_provider().probe(KQ_VS_K)
    assert win["available"] is True
    assert win["result"] == "win"
    assert win["confidence"] == 1.0
    assert win["piece_count"] == 3
    assert win["best_moves"] and all(m["result"] == "win" for m in win["best_moves"])
    assert "theoretically winning" in win["summary"]

    draw = drawn_provider().probe(KP_DRAW)
    assert draw["result"] == "draw"
    assert "drawn" in draw["summary"]


def test_tablebase_candidate_move_result():
    provider = winning_provider()
    outcome = provider.move_result(KQ_VS_K, "f1f7")
    assert outcome is not None
    assert outcome["result"] == "win"   # opponent-to-move POV negated back to mover
    assert provider.move_result(KQ_VS_K, "a1a8") is None  # illegal move → None


def test_engine_agreement_bands():
    probe = {"available": True, "result": "draw"}
    assert engine_agreement(probe, 10, None) == "agrees"
    assert engine_agreement(probe, 320, None) == "approximate"
    win = {"available": True, "result": "win"}
    assert engine_agreement(win, 400, None) == "agrees"
    assert engine_agreement(win, -20, None) == "approximate"
    assert engine_agreement({"available": False}, 10, None) is None


# --------------------------------------------------------------------------- #
# 13D — OpeningProvider                                                        #
# --------------------------------------------------------------------------- #


def test_opening_known_line_returns_eco_and_name():
    provider = OpeningProvider()
    match = provider.identify(["e4", "e5", "Nf3", "Nf6"])
    assert match["available"] is True
    assert match["eco"] == "C42"
    assert match["name"] == "Petrov Defense"
    assert match["matched_ply"] == 4
    assert match["status"] == "known_opening"
    assert match["last_book_move"] == "Nf6"


def test_opening_move_status_book_vs_deviation():
    provider = OpeningProvider()
    moves = ["e4", "e5", "Nf3", "Nf6", "h4"]
    assert provider.identify(moves, ply=4)["status"] == "book_move"
    assert provider.identify(moves, ply=5)["status"] == "early_deviation"


def test_opening_unknown_line_is_safe():
    provider = OpeningProvider()
    assert provider.identify(["a4", "h5"]) == {"available": False, "reason": "unknown_line"}
    assert provider.identify([]) == {"available": False, "reason": "no_moves"}


def test_opening_without_data_reports_no_data():
    provider = OpeningProvider(entries=[])
    assert provider.status() == "no_data"
    assert provider.identify(["e4", "e5"]) == {"available": False, "reason": "no_opening_data"}


def test_opening_full_line_match_beats_deeper_prefix():
    # 1.e4 e5 2.Nf3 Nc6 exactly matches the generic Open Game entry; it must not
    # be labelled Ruy Lopez/Italian just because those share the same prefix.
    match = OpeningProvider().identify(["e4", "e5", "Nf3", "Nc6"])
    assert match["name"] == "Open Game"


def test_opening_tolerates_annotation_suffixes():
    match = OpeningProvider().identify(["e4", "e5", "Nf3", "Nf6!?"])
    assert match["available"] is True
    assert match["name"] == "Petrov Defense"


# --------------------------------------------------------------------------- #
# 13F — opening principles                                                     #
# --------------------------------------------------------------------------- #


def _fen_after(*sans: str) -> str:
    board = chess.Board()
    for san in sans:
        board.push_san(san)
    return board.fen()


def test_principles_flag_early_queen():
    fen = _fen_after("e4", "e5", "Qh5")
    principles = opening_principles(fen, side="white")
    assert principles is not None
    assert "early queen move" in principles["principle_flags"]
    assert principles["confidence"] <= 0.7  # heuristic — below engine tactics


def test_principles_flag_repeated_piece_move():
    moves = ["Nf3", "d5", "Ng1", "e5"]
    fen = _fen_after(*moves)
    principles = opening_principles(fen, side="white", moves_san=moves)
    assert "moves the same piece twice in the opening" in principles["principle_flags"]


def test_principles_development_and_king_safety():
    fen = _fen_after("a3", "Nf6", "h3", "e6", "a4", "Bc5", "h4", "Nc6")
    principles = opening_principles(fen, side="white")
    assert principles["developed_pieces"] == {"white": 0, "black": 3}
    assert "falls behind in development" in principles["principle_flags"]
    assert "white king still central" in principles["king_safety"]


def test_principles_none_past_opening_phase():
    board = chess.Board(KQ_VS_K)
    assert board.fullmove_number == 1  # ply heuristic says "opening" — force ply
    assert opening_principles(KQ_VS_K, ply=30) is None


# --------------------------------------------------------------------------- #
# 13C — routing                                                                #
# --------------------------------------------------------------------------- #


@pytest.mark.parametrize("question,expected", [
    ("Is this winning?", "tablebase_status"),
    ("Is this a tablebase draw?", "tablebase_status"),
    ("Can I hold this?", "tablebase_status"),
    ("What move wins?", "tablebase_status"),
    ("Why can't I promote?", "tablebase_status"),
    ("Why is this drawn?", "why_tablebase_draw"),
    ("What is the drawing idea?", "why_tablebase_draw"),
    ("How do I win this endgame?", "endgame_plan"),
    ("What opening is this?", "opening_question"),
    ("Was this still book?", "opening_question"),
    ("What is the opening idea?", "opening_question"),
    ("Did I go wrong in the opening?", "opening_question"),
])
def test_router_knowledge_intents(question, expected):
    routed = route_question(fen=START, user_question=question)
    assert routed.question_type == expected


def test_router_existing_intents_unchanged():
    assert route_question(fen=START, user_question="Why can't I take the rook?").question_type == "why_not_candidate"
    assert route_question(fen=START, user_question="Was this tactical or positional?").question_type == "tactical_or_positional"
    assert route_question(fen=START, user_question="What is my opponent threatening?").question_type == "opponent_threat"


# --------------------------------------------------------------------------- #
# 13C/13E — workflows                                                          #
# --------------------------------------------------------------------------- #


def test_tablebase_status_exact_when_provider_available():
    flows = FollowUpWorkflows(make_fake_service(), tablebase=winning_provider())
    report = flows.tablebase_status(KQ_VS_K, depth=6, multipv=3)
    assert report["exact"] is True
    assert report["result"] == "win"
    assert report["confidence"] == 1.0
    assert report["knowledge"]["tablebase"]["available"] is True
    assert report["best_moves"]


def test_tablebase_status_falls_back_to_stockfish():
    flows = FollowUpWorkflows(make_fake_service(), tablebase=TablebaseProvider(path=""))
    report = flows.tablebase_status(KQ_VS_K, depth=6, multipv=3)
    assert report["exact"] is False
    assert "verdict" in report
    assert report["knowledge"]["tablebase"]["reason"] == "not_configured"
    assert report["confidence"] < 1.0


def test_endgame_plan_uses_tablebase_when_available():
    flows = FollowUpWorkflows(make_fake_service(), tablebase=drawn_provider())
    exact = flows.endgame_plan(KP_DRAW, depth=6, multipv=3)
    assert exact["exact"] is True and exact["result"] == "draw"
    fallback = FollowUpWorkflows(make_fake_service()).endgame_plan(KP_DRAW, depth=6, multipv=3)
    assert fallback["exact"] is False
    assert fallback["question_type"] == "endgame_plan"
    assert fallback["plans"]


def test_candidate_move_includes_tablebase_outcome():
    flows = FollowUpWorkflows(make_fake_service(), tablebase=winning_provider())
    report = flows.candidate_move(KQ_VS_K, "Qf7", depth=6, multipv=3)
    knowledge = report["knowledge"]
    assert knowledge["tablebase"]["available"] is True
    assert knowledge["tablebase_candidate"]["result"] == "win"


def test_opening_status_workflow():
    flows = FollowUpWorkflows(make_fake_service())
    fen = _fen_after("e4", "e5", "Nf3", "Nf6")
    report = flows.opening_status(fen, ["e4", "e5", "Nf3", "Nf6"])
    assert report["knowledge"]["opening"]["name"] == "Petrov Defense"
    assert report["move_status"] == "book_move"
    unknown = flows.opening_status(_fen_after("a4", "h5"), ["a4", "h5"])
    assert unknown["knowledge"]["opening"]["available"] is False
    assert unknown["move_status"] == "unknown"
    assert unknown["confidence"] < 0.55


def test_question_service_endgame_and_opening_end_to_end():
    engine = make_fake_service()
    service = QuestionService(engine, StructuredNarrator(None), tablebase=winning_provider())
    exact = service.answer(fen=KQ_VS_K, user_question="Is this winning?", depth=6, multipv=3)
    assert exact["question_type"] == "tablebase_status"
    assert "theoretically winning" in exact["answer"]

    fallback_service = QuestionService(engine, StructuredNarrator(None), tablebase=TablebaseProvider(path=""))
    approx = fallback_service.answer(fen=KQ_VS_K, user_question="Is this winning?", depth=6, multipv=3)
    assert "Stockfish-based" in approx["answer"]

    opening = fallback_service.answer(
        fen=_fen_after("e4", "e5", "Nf3", "Nf6"),
        user_question="What opening is this?",
        game_context={"pgnHistory": ["e4", "e5", "Nf3", "Nf6"]},
        depth=6, multipv=3,
    )
    assert opening["question_type"] == "opening_question"
    assert "Petrov Defense" in opening["answer"]


# --------------------------------------------------------------------------- #
# 13G — report integration                                                     #
# --------------------------------------------------------------------------- #


def test_analysis_report_includes_knowledge():
    report = AnalysisPipeline(make_fake_service()).analyse_move(START, "e2e4", depth=6, multipv=3)
    knowledge = report.knowledge
    assert knowledge["tablebase"] is None  # 32 pieces — not a tablebase position
    assert knowledge["opening_principles"]["phase"] == "opening"
    payload = report.narrator_payload()
    assert "tablebase" not in payload["knowledge"]  # None values stripped for the LLM
    assert payload["knowledge"]["opening_principles"]["phase"] == "opening"


def test_analysis_report_probes_tablebase_in_endgames():
    report = AnalysisPipeline(make_fake_service()).analyse_move(KQ_VS_K, "f1f7", depth=6, multipv=3)
    tablebase = report.knowledge["tablebase"]
    assert tablebase is not None
    assert tablebase["reason"] == "not_configured"  # global provider unset in tests


def test_game_review_includes_opening_and_provider_status():
    from app.analysis.game_review import build_game_review

    review = build_game_review("1. e4 e5 2. Nf3 Nf6", make_fake_service(), shallow_depth=6, deep_depth=6, multipv=3)
    assert review["knowledge"]["opening"]["name"] == "Petrov Defense"
    assert review["metadata"]["knowledge_providers"] == {"tablebase": "not_configured", "opening": "available"}
    assert review["metadata"]["timing_ms"]["knowledge"] >= 0


# --------------------------------------------------------------------------- #
# 13H — narrator guardrails                                                    #
# --------------------------------------------------------------------------- #


def _exact_draw_report() -> dict:
    return {
        "question_type": "tablebase_status", "exact": True, "result": "draw",
        "best_moves": [{"san": "Kf3"}, {"san": "Kg3"}], "confidence": 1.0,
        "knowledge": {"tablebase": {"available": True, "result": "draw", "confidence": 1.0}},
    }


def test_narrator_cannot_claim_tablebase_result_without_evidence():
    bare = {"question_type": "why_move_bad", "confidence": .9, "classification": "mistake",
            "validated_cause": {"type": "loses_material", "confidence": .9}}
    assert not validate_followup_response("The tablebase says draw here.", bare)
    assert not validate_followup_response("This is theoretically drawn.", bare)
    assert validate_followup_response("This is theoretically drawn with best play.", _exact_draw_report())


def test_narrator_cannot_claim_book_or_opening_name_without_evidence():
    bare = {"question_type": "opening_question", "move_status": "unknown", "confidence": .9,
            "knowledge": {"opening": {"available": False, "reason": "unknown_line"}}}
    assert not validate_followup_response("That is a well-known book move.", bare)
    assert not validate_followup_response("This is the Sicilian Defense.", bare)
    petrov = {"question_type": "opening_question", "move_status": "book_move", "confidence": .9,
              "knowledge": {"opening": {"available": True, "name": "Petrov Defense", "status": "book_move"}}}
    assert validate_followup_response("This is the Petrov Defense and the move is still book.", petrov)
    assert not validate_followup_response("This is the Sicilian Defense.", petrov)


def test_deterministic_followup_tablebase_and_opening_texts():
    exact = deterministic_followup(_exact_draw_report())
    assert "theoretically drawn" in exact
    assert "Kf3" in exact
    approx = deterministic_followup({"question_type": "tablebase_status", "exact": False, "verdict": "roughly balanced"})
    assert "Stockfish-based" in approx and "tablebase" in approx.lower()
    unknown_opening = deterministic_followup({
        "question_type": "opening_question",
        "knowledge": {"opening": {"available": False}, "opening_principles": {"principle_flags": ["early queen move"]}},
    })
    assert "reliable opening name" in unknown_opening
    assert "early queen move" in unknown_opening


def test_game_summary_knowledge_guardrails():
    plain = {"critical_moments": [], "themes": []}
    assert not validate_game_summary("The game began as a Sicilian Defense.", plain)
    assert not validate_game_summary("The final position is a tablebase draw.", plain)
    enriched = {
        "critical_moments": [], "themes": [],
        "knowledge": {"opening": {"available": True, "name": "Sicilian Defense"},
                      "endgame": {"available": True, "result": "draw"}},
    }
    assert validate_game_summary("The game began as a Sicilian Defense. The final position is a tablebase draw.", enriched)
    summary = deterministic_game_summary(enriched)
    assert "Sicilian Defense" in summary
    assert "tablebase draw" in summary
    assert validate_game_summary(summary, enriched)