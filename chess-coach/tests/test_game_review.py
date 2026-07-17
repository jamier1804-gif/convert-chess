"""Staged full-game review: scan, selection, deep analysis, themes, endpoint."""

import chess
import chess.engine
import pytest
from fastapi.testclient import TestClient

from app.analysis.game_review import (
    GAME_REVIEW_VERSION,
    analyze_critical_moments,
    build_game_review,
    group_themes,
    scan_game_shallow,
    select_critical_moments,
)
from app.coach import CoachService, get_coach_service
from app.engine import EngineService, get_engine_service
from app.explanation.narrator import (
    deterministic_game_summary,
    validate_game_summary,
)
from app.main import app
from app.pgn import parse_pgn
from tests.fakes import FakeEngine, make_fake_service

SHORT_PGN = "1. e4 e5 2. Nf3 Nc6"
ANNOTATED_PGN = '[Result "0-1"]\n\n1. e4 {a comment} e5!? 2. Nf3 $2 Nc6 0-1'
MATE_PGN = "1. f3 e5 2. g4 Qh4#"


class ScriptedEngine(FakeEngine):
    """FakeEngine whose top-line cp score is a function of the FEN analysed."""

    def __init__(self, cp_for_fen):
        super().__init__()
        self.cp_for_fen = cp_for_fen

    def analyse(self, board, limit, multipv=1, **kwargs):
        infos = super().analyse(board, limit, multipv, **kwargs)
        cp = self.cp_for_fen(board.fen())
        for i, info in enumerate(infos):
            info["score"] = chess.engine.PovScore(
                chess.engine.Cp(cp - i * 15), board.turn
            )
        return infos


def make_scripted_service(cp_for_fen) -> EngineService:
    engine = ScriptedEngine(cp_for_fen)
    return EngineService("unused-path", engine_factory=lambda _path: engine)


# --------------------------------------------------------------------------- #
# 11C — shallow scan                                                           #
# --------------------------------------------------------------------------- #


def test_shallow_scan_produces_row_per_move():
    rows = scan_game_shallow(parse_pgn(SHORT_PGN), make_fake_service(), depth=6)
    assert len(rows) == 4
    first = rows[0]
    assert first["ply"] == 1 and first["san"] == "e4" and first["side"] == "white"
    assert first["fen_before"].startswith("rnbqkbnr/pppppppp")
    assert chess.Board(first["fen_after"])  # FEN after is valid
    assert first["eval_loss_cp"] >= 0
    assert first["classification"] in {"book_or_ok", "good", "inaccuracy", "mistake", "blunder"}


def test_shallow_scan_classifies_obvious_blunder():
    board = chess.Board()
    board.push_san("e4")
    board.push_san("e5")
    after_black_move = board.fen()

    # Black to move sees +30; after ...e5 White suddenly sees +330 — a 360 cp
    # swing against the mover, which must classify as a blunder.
    rows = scan_game_shallow(
        parse_pgn("1. e4 e5"),
        make_scripted_service(lambda fen: 330 if fen == after_black_move else 30),
        depth=6,
    )
    assert rows[1]["classification"] == "blunder"
    assert rows[1]["eval_loss_cp"] >= 300


def test_shallow_scan_handles_mate_delivery():
    rows = scan_game_shallow(parse_pgn(MATE_PGN), make_fake_service(), depth=6)
    assert rows[-1]["is_checkmate"] is True
    # Delivering mate is never a loss for the mover.
    assert rows[-1]["eval_loss_cp"] == 0


def test_shallow_scan_softens_already_lost_positions():
    board = chess.Board()
    board.push_san("e4")
    board.push_san("e5")
    after_black_move = board.fen()

    # Black was already down -600; another 100 cp of drift is not a new key
    # mistake and must not flood the review.
    def cp_for_fen(fen: str) -> int:
        if fen == after_black_move:
            return 700  # white to move, +700
        board_side = chess.Board(fen).turn
        return -600 if board_side == chess.BLACK else 30

    rows = scan_game_shallow(parse_pgn("1. e4 e5"), make_scripted_service(cp_for_fen), depth=6)
    assert rows[1]["classification"] == "book_or_ok"


# --------------------------------------------------------------------------- #
# 11D — critical moment selection                                              #
# --------------------------------------------------------------------------- #


def _move_row(ply: int, loss: int, classification: str) -> dict:
    return {
        "ply": ply, "move_number": (ply + 1) // 2,
        "side": "white" if ply % 2 else "black",
        "san": "a3", "uci": "a2a3", "fen_before": "fen", "fen_after": "fen",
        "eval_loss_cp": loss, "classification": classification, "is_critical": False,
    }


def test_selection_includes_biggest_swing_and_respects_limit():
    moves = [
        _move_row(20, 450, "blunder"),
        _move_row(22, 150, "mistake"),
        _move_row(24, 160, "mistake"),
        _move_row(26, 170, "mistake"),
        _move_row(28, 180, "mistake"),
        _move_row(30, 190, "mistake"),
        _move_row(32, 20, "book_or_ok"),
    ]
    selected = select_critical_moments(moves, limit=5)
    assert len(selected) == 5
    assert selected[0]["eval_loss_cp"] == 450  # biggest swing always first
    assert all(m["selection_reason"] in {"large_eval_loss", "mate_swing"} for m in selected)


def test_selection_ignores_small_early_swings():
    moves = [_move_row(4, 120, "mistake"), _move_row(20, 150, "mistake")]
    selected = select_critical_moments(moves, limit=5)
    assert [m["ply"] for m in selected] == [20]


def test_selection_falls_back_to_instructive_inaccuracies():
    moves = [_move_row(20, 60, "inaccuracy"), _move_row(24, 70, "inaccuracy"), _move_row(26, 65, "inaccuracy")]
    selected = select_critical_moments(moves, limit=5)
    assert 1 <= len(selected) <= 2
    assert all(m["selection_reason"] == "instructive_inaccuracy" for m in selected)


def test_selection_marks_rows_critical():
    moves = [_move_row(20, 450, "blunder"), _move_row(22, 10, "book_or_ok")]
    select_critical_moments(moves, limit=5)
    assert moves[0]["is_critical"] is True
    assert moves[1]["is_critical"] is False


# --------------------------------------------------------------------------- #
# 11E/11F — deep analysis and theme grouping                                   #
# --------------------------------------------------------------------------- #


def test_deep_analysis_attaches_full_analysis_report():
    engine = make_fake_service()
    rows = scan_game_shallow(parse_pgn(SHORT_PGN), engine, depth=6)
    candidates = select_critical_moments(rows, limit=2)
    moments = analyze_critical_moments(candidates, engine, depth=6, multipv=3)
    assert moments
    for moment in moments:
        report = moment["analysis_report"]
        assert report["fen_before"] == moment["fen_before"]
        assert report["validated_cause"]["type"] == moment["selected_cause"]["type"]
        assert moment["id"].startswith("critical_")
        assert moment["explanation"]  # deterministic prose for the coach panel seed
        assert moment["move_label"]
        assert moment["theme_tags"]


def test_theme_grouping_counts_repeated_causes():
    moment = {
        "id": "critical_18w", "eval_loss_cp": 210, "classification": "blunder",
        "selected_cause": {"type": "allows_pawn_break", "confidence": 0.8},
    }
    other = {**moment, "id": "critical_22w", "eval_loss_cp": 120, "classification": "mistake"}
    lone = {
        "id": "critical_30b", "eval_loss_cp": 90, "classification": "inaccuracy",
        "selected_cause": {"type": "hangs_piece", "confidence": 0.9},
    }
    themes = group_themes([moment, other, lone])
    assert themes[0]["type"] == "allows_pawn_break"
    assert themes[0]["count"] == 2
    assert themes[0]["severity"] == "high"
    assert themes[0]["moments"] == ["critical_18w", "critical_22w"]
    assert themes[0]["lesson"]
    assert 0 <= themes[0]["confidence"] <= 1


# --------------------------------------------------------------------------- #
# Whole review                                                                 #
# --------------------------------------------------------------------------- #


def test_build_game_review_survives_comments_and_nags():
    review = build_game_review(ANNOTATED_PGN, make_fake_service(), shallow_depth=6, deep_depth=6, multipv=3)
    assert review["result"] == "0-1"
    assert len(review["moves"]) == 4
    assert review["metadata"]["pipeline_version"] == GAME_REVIEW_VERSION
    assert review["metadata"]["partial"] is False
    for moment in review["critical_moments"]:
        assert moment["analysis_report"]


def test_build_game_review_rejects_garbage():
    with pytest.raises(ValueError):
        build_game_review("not a pgn at all", make_fake_service())


# --------------------------------------------------------------------------- #
# 11G — summary narrator anti-hallucination                                    #
# --------------------------------------------------------------------------- #


def _review_with_causes(*causes: str) -> dict:
    return {
        "critical_moments": [
            {"move_number": 18, "side": "white", "move": "h3", "eval_loss_cp": 110,
             "classification": "mistake", "selected_cause": {"type": cause, "summary": "s"}}
            for cause in causes
        ],
        "themes": [],
    }


def test_summary_validator_rejects_uninvited_mate():
    assert not validate_game_summary("You allowed mate in two.", _review_with_causes("allows_pawn_break"))
    assert validate_game_summary("You allowed a mating net.", _review_with_causes("allows_mate"))


def test_summary_validator_rejects_uninvited_queen_loss():
    assert not validate_game_summary("You lost a queen on move 18.", _review_with_causes("allows_pawn_break"))
    assert validate_game_summary("This lost a queen.", _review_with_causes("hangs_piece"))


def test_summary_validator_rejects_absent_themes():
    assert not validate_game_summary("The pawn break was the problem.", _review_with_causes("hangs_piece"))
    assert validate_game_summary("The pawn break was the problem.", _review_with_causes("allows_pawn_break"))


def test_deterministic_summary_mentions_biggest_turning_point():
    review = {
        "critical_moments": [
            {"move_number": 12, "side": "black", "move": "Nf6", "eval_loss_cp": 90,
             "selected_cause": {"type": "worsens_mobility", "summary": "restricts the knight."}},
            {"move_number": 18, "side": "white", "move": "h3", "eval_loss_cp": 300,
             "selected_cause": {"type": "allows_pawn_break", "summary": "allows the ...d4 break."}},
        ],
        "themes": [{"label": "Allowed pawn breaks", "lesson": "Check central breaks first."}],
    }
    summary = deterministic_game_summary(review)
    assert "18.h3" in summary
    assert "Check central breaks first." in summary


def test_deterministic_summary_for_clean_game():
    assert "clean" in deterministic_game_summary({"critical_moments": [], "themes": []}).lower()


# --------------------------------------------------------------------------- #
# 11H — HTTP endpoint                                                          #
# --------------------------------------------------------------------------- #


@pytest.fixture
def client():
    engine = make_fake_service()
    service = CoachService(None, engine, probe_depth=6)
    app.dependency_overrides[get_engine_service] = lambda: engine
    app.dependency_overrides[get_coach_service] = lambda: service
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def _review_request(pgn: str = SHORT_PGN) -> dict:
    return {
        "pgn": pgn,
        "options": {"shallow_depth": 6, "deep_depth": 10, "multipv": 3, "max_critical_moments": 3},
    }


def test_game_review_endpoint_contract(client):
    resp = client.post("/coach/game-review", json=_review_request())
    assert resp.status_code == 200
    body = resp.json()
    assert set(body) == {"game_review_report", "summary", "critical_moments", "themes", "metadata"}
    assert body["summary"]
    report = body["game_review_report"]
    assert report["summary"] == body["summary"]
    assert len(report["moves"]) == 4
    for moment in body["critical_moments"]:
        assert moment["analysis_report"]["validated_cause"]
    assert body["metadata"]["pipeline_version"] == GAME_REVIEW_VERSION


def test_game_review_endpoint_rejects_bad_pgn(client):
    resp = client.post("/coach/game-review", json=_review_request("total garbage"))
    assert resp.status_code == 400


def test_game_review_endpoint_caches_by_pgn_and_options(client):
    first = client.post("/coach/game-review", json=_review_request()).json()
    second = client.post("/coach/game-review", json=_review_request()).json()
    # created_at is minted inside build_game_review, so an identical timestamp
    # proves the second response came from the cache.
    assert first["metadata"]["created_at"] == second["metadata"]["created_at"]
    assert first["metadata"]["cache"]["hit"] is False
    assert second["metadata"]["cache"]["hit"] is True
    assert second["metadata"]["cache"]["created_at"] == first["metadata"]["created_at"]
    assert second["summary"] == first["summary"]
    assert second["critical_moments"] == first["critical_moments"]


# --------------------------------------------------------------------------- #
# Milestone 12 — production hardening                                          #
# --------------------------------------------------------------------------- #

import app.analysis.game_review as game_review_module
import app.routers.coach as coach_router_module
from app.analysis.game_review import (
    MODE_PRESETS,
    ShallowEvaluator,
    resolve_options,
)
from app.explanation.narrator import StructuredNarrator
from app.routers.coach import _valid_cached_review


class CountingFakeEngine(FakeEngine):
    """Records every FEN handed to the engine so reuse can be proven."""

    def __init__(self, mate_first=None):
        super().__init__(mate_first)
        self.analysed_fens: list[str] = []

    def analyse(self, board, limit, multipv=1, **kwargs):
        self.analysed_fens.append(board.fen())
        return super().analyse(board, limit, multipv, **kwargs)


def make_counting_service() -> tuple[EngineService, CountingFakeEngine]:
    engine = CountingFakeEngine()
    return EngineService("unused-path", engine_factory=lambda _path: engine), engine


# -- 12B: sequential shallow-scan reuse ------------------------------------- #


def test_shallow_scan_evaluates_each_position_once():
    service, engine = make_counting_service()
    rows = scan_game_shallow(parse_pgn(SHORT_PGN), service, depth=6)
    # 4 plies span 5 unique sequential positions — not 8 duplicated calls.
    assert len(rows) == 4
    assert len(engine.analysed_fens) == 5
    assert len(set(engine.analysed_fens)) == len(engine.analysed_fens)


def test_shallow_evaluator_counts_calls_and_hits():
    service, _ = make_counting_service()
    evaluator = ShallowEvaluator(service, depth=6)
    scan_game_shallow(parse_pgn(SHORT_PGN), service, depth=6, evaluator=evaluator)
    assert evaluator.engine_calls == 5
    assert evaluator.cache_hits == 3  # each move's fen_before after the first is reused


def test_shallow_scan_white_move_loss_is_mover_relative():
    board = chess.Board()
    board.push_san("e4")
    after_white_move = board.fen()

    # White to move sees +30; after 1.e4 Black suddenly sees +330 — a 360 cp
    # swing against White, symmetric to the existing Black-move test.
    rows = scan_game_shallow(
        parse_pgn("1. e4 e5"),
        make_scripted_service(lambda fen: 330 if fen == after_white_move else 30),
        depth=6,
    )
    assert rows[0]["side"] == "white"
    assert rows[0]["classification"] == "blunder"
    assert rows[0]["eval_loss_cp"] >= 300


# -- 12C: review modes ------------------------------------------------------ #


def test_mode_presets_differ():
    fast, balanced, deep = resolve_options("fast"), resolve_options("balanced"), resolve_options("deep")
    assert fast.max_critical_moments < balanced.max_critical_moments < deep.max_critical_moments
    assert fast.shallow_depth < balanced.shallow_depth < deep.shallow_depth
    assert fast.deep_depth < balanced.deep_depth < deep.deep_depth


def test_explicit_options_override_mode_preset():
    options = resolve_options("fast", deep_depth=22, max_critical_moments=6)
    assert options.mode == "fast"
    assert options.deep_depth == 22
    assert options.max_critical_moments == 6
    assert options.shallow_depth == MODE_PRESETS["fast"]["shallow_depth"]


def test_unknown_mode_falls_back_to_balanced():
    assert resolve_options("turbo").mode == "balanced"


def test_build_game_review_reports_mode_and_effective_options():
    review = build_game_review(SHORT_PGN, make_fake_service(), mode="fast", deep_depth=12, multipv=3)
    md = review["metadata"]
    assert md["mode"] == "fast"
    assert md["effective_options"]["deep_depth"] == 12
    assert md["effective_options"]["max_critical_moments"] == MODE_PRESETS["fast"]["max_critical_moments"]


# -- 12D: partial reviews ---------------------------------------------------- #


def test_partial_review_when_one_deep_analysis_fails(monkeypatch):
    real_pipeline = game_review_module.AnalysisPipeline

    class FlakyPipeline(real_pipeline):
        calls = 0

        def analyse_move(self, *args, **kwargs):
            FlakyPipeline.calls += 1
            if FlakyPipeline.calls == 1:
                raise RuntimeError("engine crashed mid-analysis")
            return super().analyse_move(*args, **kwargs)

    monkeypatch.setattr(game_review_module, "AnalysisPipeline", FlakyPipeline)
    review = build_game_review(SHORT_PGN, make_fake_service(), shallow_depth=6, deep_depth=6, multipv=3)
    md = review["metadata"]
    assert md["partial"] is True
    assert md["partial_reason"] == "engine_error"
    assert md["deep_analyzed_moments"] < md["requested_moments"]
    assert review["critical_moments"]  # the surviving moment is still delivered
    # The summary can only reference completed moments — the validator proves
    # no numbered move outside critical_moments is claimed.
    assert validate_game_summary(deterministic_game_summary(review), review)


def test_deep_analysis_stops_after_failure_budget(monkeypatch):
    class DeadPipeline:
        def __init__(self, engine):
            pass

        def analyse_move(self, *args, **kwargs):
            raise RuntimeError("engine unavailable")

    monkeypatch.setattr(game_review_module, "AnalysisPipeline", DeadPipeline)
    stats: dict[str, int] = {}
    candidates = [
        {**_move_row(20 + i * 2, 300, "blunder"), "selection_reason": "large_eval_loss"}
        for i in range(6)
    ]
    moments = analyze_critical_moments(candidates, make_fake_service(), depth=6, max_failures=2, stats=stats)
    assert moments == []
    assert stats["failures"] == 3  # 2 tolerated + the one that tripped the budget
    assert stats["deep_calls"] < len(candidates)


# -- 12E: long-game caps ------------------------------------------------------ #


def test_max_analyzed_plies_caps_and_marks_partial():
    review = build_game_review(SHORT_PGN, make_fake_service(), shallow_depth=6, deep_depth=6, multipv=3, max_analyzed_plies=2)
    md = review["metadata"]
    assert md["analysed_plies"] == 2
    assert md["completed_plies"] == 2
    assert md["total_plies"] == 4
    assert md["capped"] is True
    assert md["cap_reason"] == "max_analyzed_plies"
    assert md["partial"] is True
    assert md["partial_reason"] == "max_plies_reached"


# -- 12F: cache hardening ------------------------------------------------------ #


def test_cache_misses_when_mode_changes(client):
    balanced = client.post("/coach/game-review", json={"pgn": SHORT_PGN, "options": {"mode": "balanced", "shallow_depth": 6, "deep_depth": 10, "multipv": 3}}).json()
    fast = client.post("/coach/game-review", json={"pgn": SHORT_PGN, "options": {"mode": "fast", "shallow_depth": 6, "deep_depth": 10, "multipv": 3}}).json()
    assert fast["metadata"]["cache"]["hit"] is False
    assert fast["metadata"]["mode"] == "fast"
    assert balanced["metadata"]["mode"] == "balanced"


def test_cache_misses_when_version_changes(client, monkeypatch):
    first = client.post("/coach/game-review", json=_review_request()).json()
    monkeypatch.setattr(coach_router_module, "GAME_REVIEW_VERSION", "staged-game-review-TEST")
    second = client.post("/coach/game-review", json=_review_request()).json()
    assert first["metadata"]["cache"]["hit"] is False
    assert second["metadata"]["cache"]["hit"] is False  # fresh build, not the old row


def test_malformed_cache_row_is_ignored(client, isolated_db, monkeypatch):
    monkeypatch.setattr(isolated_db, "get_analysis", lambda key: {"junk": True})
    resp = client.post("/coach/game-review", json=_review_request())
    assert resp.status_code == 200
    body = resp.json()
    assert set(body) == {"game_review_report", "summary", "critical_moments", "themes", "metadata"}
    assert body["metadata"]["cache"]["hit"] is False


def test_valid_cached_review_rejects_stale_shapes():
    assert not _valid_cached_review(None)
    assert not _valid_cached_review("string")
    assert not _valid_cached_review({"summary": "x"})
    assert not _valid_cached_review({"game_review_report": {}, "summary": "", "critical_moments": {}, "themes": [], "metadata": {}})
    assert _valid_cached_review({"game_review_report": {}, "summary": "", "critical_moments": [], "themes": [], "metadata": {}})


# -- 12G: instrumentation ------------------------------------------------------ #


def test_metadata_includes_timing_and_engine_calls():
    review = build_game_review(SHORT_PGN, make_fake_service(), shallow_depth=6, deep_depth=6, multipv=3)
    md = review["metadata"]
    for stage in ("parse", "shallow_scan", "critical_selection", "deep_analysis", "theme_grouping", "total"):
        assert md["timing_ms"][stage] >= 0
    assert md["engine_calls"]["shallow"] == 5
    assert md["engine_calls"]["cache_hits"] == 3
    assert md["engine_calls"]["deep"] == md["requested_moments"]


def test_endpoint_metadata_includes_timing_and_summary_stage(client):
    body = client.post("/coach/game-review", json=_review_request()).json()
    assert body["metadata"]["timing_ms"]["summary"] >= 0
    assert body["metadata"]["engine_calls"]["shallow"] >= 1


# -- 12K: summary guardrails ---------------------------------------------------- #


def _review_with_moment(move_number=18, side="white", move="h3", loss=110, cause="allows_pawn_break") -> dict:
    return {
        "critical_moments": [
            {"move_number": move_number, "side": side, "move": move, "eval_loss_cp": loss,
             "classification": "mistake", "selected_cause": {"type": cause, "summary": "s"}}
        ],
        "themes": [],
    }


def test_summary_validator_rejects_nonexistent_move_claim():
    report = _review_with_moment()
    assert not validate_game_summary("Your 25.Qf3 was the key moment.", report)
    assert not validate_game_summary("It went wrong with 18...d5.", report)
    assert validate_game_summary("The turning point was 18.h3, a pawn break issue.", report)


def test_summary_validator_rejects_unsupported_game_loss_claim():
    modest = _review_with_moment(loss=110)
    decisive = _review_with_moment(loss=350)
    assert not validate_game_summary("18.h3 lost the game.", modest)
    assert validate_game_summary("18.h3 lost the game.", decisive)


class SequenceRunner:
    """Stub ToolLoopRunner: returns queued narrations in order."""

    model = "stub"

    def __init__(self, outputs):
        self.outputs = list(outputs)
        self.calls = 0

    def narrate(self, system, payload):
        self.calls += 1
        return self.outputs.pop(0)


def test_summary_regenerates_once_then_accepts():
    report = _review_with_moment()
    runner = SequenceRunner(["You allowed mate in two.", "The turning point was 18.h3, a pawn break issue."])
    text = StructuredNarrator(runner).game_review(report)
    assert runner.calls == 2
    assert "18.h3" in text


def test_summary_falls_back_after_two_invalid_generations():
    report = _review_with_moment()
    runner = SequenceRunner(["You allowed mate.", "You lost a queen."])
    text = StructuredNarrator(runner).game_review(report)
    assert runner.calls == 2
    assert text == deterministic_game_summary(report)
