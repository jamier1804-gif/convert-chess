"""Stable material-swing tactics: detector, prevention, and template prose.

Regression shape (user-reported): ...Qe7?? loses the d7 knight to a forcing
trade — Nxf6+ deflects the defending queen, and only then Rxd7 wins material.
The explanation must name the payoff capture (Rxd7), not call the forcing
trade "the material gain", and say why Qe8 was better.
"""

import chess
import pytest

from app.analysis.eval_harness import ScriptedEngine
from app.analysis.pipeline import AnalysisPipeline
from app.analysis.report import AnalysisReport, NormalizedScore, ValidatedCause
from app.analysis.tactics import analyse_best_move_prevention, analyse_material_tactic
from app.engine import EngineService
from app.explanation.narrator import deterministic_explanation, validate_response

# Black to move. Qe7?? walks into Nxf6+ Qxf6 Rxd7; Qe8 keeps d7 protected
# without being deflectable to f6.
FEN_BEFORE = "2rq1rk1/pp1n1ppp/5n2/8/4N3/8/PPP1QPPP/R2R2K1 b - - 0 1"
REFUTATION = ["Nxf6+", "Qxf6", "Rxd7", "Rce8", "Qd3"]


def fen_after_qe7() -> str:
    board = chess.Board(FEN_BEFORE)
    board.push_san("Qe7")
    return board.fen()


# --------------------------------------------------------------------------- #
# Detector: stable swing vs temporary trade                                    #
# --------------------------------------------------------------------------- #


def test_payoff_is_stable_capture_not_forcing_trade():
    tactic = analyse_material_tactic(fen_after_qe7(), REFUTATION)
    assert tactic is not None
    assert tactic["forcing_start"] == "Nxf6+"
    assert tactic["payoff_move"] == "Rxd7"
    assert tactic["lost_piece"] == "knight"
    assert tactic["lost_square"] == "d7"
    assert tactic["temporary_trade_sequence"] == ["Nxf6+", "Qxf6"]
    assert tactic["net_material_gain"] == "a minor piece"
    assert tactic["summary"] == "White first forces ...Qxf6, then wins the knight on d7."


def test_mechanism_labels_for_deflection_trade():
    tactic = analyse_material_tactic(fen_after_qe7(), REFUTATION)
    assert "forcing_trade_then_capture" in tactic["mechanisms"]
    assert "deflection" in tactic["mechanisms"]
    # Nxf6+ also removes the f6 knight, itself a d7 defender, with check.
    assert "removes_defender" in tactic["mechanisms"]
    assert "wins_piece_after_check" in tactic["mechanisms"]


def test_later_pawn_compensation_does_not_move_the_payoff():
    # Real engine PVs run deeper: Black grabs b2 as compensation and White
    # later picks up a7 too. The story must stay "Rxd7 wins the knight" —
    # neither the trade nor the trailing pawn capture is the payoff.
    deep_line = ["Nxf6+", "Qxf6", "Rxd7", "Qxb2", "Qd1", "b6", "Rxa7"]
    tactic = analyse_material_tactic(fen_after_qe7(), deep_line)
    assert tactic["payoff_move"] == "Rxd7"
    assert tactic["lost_piece"] == "knight"
    assert tactic["lost_square"] == "d7"
    assert tactic["temporary_trade_sequence"] == ["Nxf6+", "Qxf6"]


def test_even_trade_is_not_a_material_tactic():
    # Only the trade, no payoff: material nets out, so no tactic is claimed.
    tactic = analyse_material_tactic(fen_after_qe7(), ["Nxf6+", "Qxf6"])
    assert tactic is None


def test_direct_hanging_capture_has_no_trade_sequence():
    # 1.e4 e5 2.Qh5 Nc6 3.Qxe5+?? Nxe5 — the first capture IS the payoff.
    board = chess.Board()
    for san in ["e4", "e5", "Qh5", "Nc6", "Qxe5+"]:
        board.push_san(san)
    tactic = analyse_material_tactic(board.fen(), ["Nxe5"])
    assert tactic is not None
    assert tactic["forcing_start"] == tactic["payoff_move"] == "Nxe5"
    assert tactic["lost_piece"] == "queen"
    assert tactic["temporary_trade_sequence"] == []


def test_first_piece_fall_is_the_story_not_later_bigger_material():
    # User-reported: Qf4?? abandoned the c3 knight (queen was its only
    # defender). The refutation also wins the exchange later (Bxc3 ... Bxe1),
    # but the story must be the knight that was left hanging — not the rook.
    fen_before = "3q2k1/5pbp/2p3p1/p7/1P6/P1NP4/3Q1PPP/3RR1K1 w - - 0 19"
    board = chess.Board(fen_before)
    board.push_san("Qf4")
    tactic = analyse_material_tactic(
        board.fen(), ["Bxc3", "d4", "Bxe1", "Rxe1"],
        fen_before=fen_before, played_uci="d2f4",
    )
    assert tactic["payoff_move"] == "Bxc3"
    assert tactic["lost_piece"] == "knight"
    assert tactic["lost_square"] == "c3"
    assert "abandoned_defense" in tactic["mechanisms"]
    assert tactic["abandoned_by"] == "queen"
    # The story ends at the payoff: net is named from the knight, the later
    # exchange loss is only a flag, and the payload's key line stops at Bxc3.
    assert tactic["net_material_gain"] == "a minor piece"
    assert tactic["more_falls_after"] is True
    assert tactic["payoff_ply"] == 1

    # And the template says the causal thing: the queen walked away.
    script = {
        "": [{"pv": ["d4"], "cp": 20}],
        "Qf4": [{"pv": ["Bxc3", "d4", "Bxe1", "Rxe1"], "cp": -350}],
    }
    engine = EngineService(
        "scripted", engine_factory=lambda _p: ScriptedEngine(fen_before, script)
    )
    try:
        report = AnalysisPipeline(engine).analyse_move(fen_before, "d2f4", depth=6, multipv=3)
    finally:
        engine.close()
    prose = deterministic_explanation(report)
    lower = prose.lower()
    assert "knight on c3" in lower
    assert "bxc3" in lower
    assert "queen was defending it" in lower
    assert "rook" not in lower.split("was better")[0]  # rook is not the headline


def test_quiet_preparation_is_not_a_hanging_piece_story():
    # User-reported: after ...Na5?? the engine line is g6 (quiet) Qc6 Rxf7 —
    # f7 has TWO defenders right now; Rxf7 only works three plies later. The
    # old detector called f7 "hanging". A material tactic must be forcing
    # from the first reply, so this line yields no tactic at all.
    fen_after = "2k2rn1/1ppq1pR1/p7/n2p2P1/3P1Q2/P1N2P2/1PP1N3/2K5 w - - 1 22"
    pv = ["g6", "Qc6", "Rxf7", "Re8", "g7", "Kb8", "Rf8"]
    assert analyse_material_tactic(fen_after, pv) is None


def test_unresolved_capture_on_defended_square_is_skipped():
    # Same position, hypothetical PV where the rook grabs f7 immediately and
    # Black declines both legal recaptures: the engine may know why, we don't —
    # never narrate a defended pawn as hanging.
    fen_after = "2k2rn1/1ppq1pR1/p7/n2p2P1/3P1Q2/P1N2P2/1PP1N3/2K5 w - - 1 22"
    assert analyse_material_tactic(fen_after, ["Rxf7", "Re8", "g6"]) is None


def test_piece_arriving_on_square_mid_line_is_narrated_as_timeline():
    # User-reported: ...Qxe6?? and the line runs Qxc7+ Ka8 Qh2 Rc8 Nc7+ Rxc7
    # Qxc7 — the "lost rook on c7" only ARRIVES on c7 five plies deep
    # (recapturing a fork). c7 holds a pawn right now, so the explanation must
    # be a timeline story, never "your rook on c7 is loose."
    fen_after = "1k2r3/p1p5/8/1N6/8/2Q5/8/6K1 w - - 0 1"
    pv = ["Qxc7+", "Ka8", "Qh2", "Rc8", "Nc7+", "Rxc7", "Qxc7"]
    tactic = analyse_material_tactic(fen_after, pv)
    assert tactic is not None
    assert tactic["forcing_start"] == "Qxc7+"
    assert tactic["payoff_move"] == "Qxc7"
    assert tactic["lost_piece"] == "rook"
    assert tactic["lost_square"] == "c7"
    assert tactic["lost_piece_on_square_at_start"] is False
    assert tactic["arrival_move"] == "Rxc7"
    assert tactic["arrival_from"] == "c8"
    assert tactic["arrival_to"] == "c7"
    assert "forced_arrival_then_capture" in tactic["mechanisms"]
    assert "loose_piece" not in tactic["mechanisms"]
    assert "undefended_piece" not in tactic["mechanisms"]

    cause = ValidatedCause(
        "loses_material",
        "The forcing sequence wins the rook on c7.",
        [tactic["summary"]],
        0.95,
        True,
    )
    report = AnalysisReport(
        id="midline-arrival",
        fen_before="",
        fen_after=fen_after,
        played_move="Qxe6",
        played_uci="",
        side="black",
        question="Why was Qxe6 bad?",
        question_type="why_move_bad",
        depth=0,
        multipv=0,
        eval_before=NormalizedScore("+0.00", "cp", 0, None, "black"),
        eval_after=NormalizedScore("-3.00", "cp", -300, None, "black"),
        eval_loss_cp=300,
        classification="blunder",
        best_move="a6",
        best_line=[],
        played_refutation=pv,
        top_lines_after_played_move=[],
        consequences=[],
        themes=[],
        feature_deltas={},
        positional_features={},
        contrast={},
        validated_positional_causes=[],
        candidate_causes=[cause],
        validated_cause=cause,
        confidence="high",
        material_tactic=tactic,
        best_move_prevention={
            "type": "avoids_forcing_sequence",
            "best_move": "a6",
            "target_piece": "rook",
            "target_square": "c7",
            "summary": "a6 avoids the forcing sequence.",
        },
    )
    prose = deterministic_explanation(report)
    lower = prose.lower()
    assert "rook gets dragged onto c7" in lower
    assert "it is not on c7 at the start" in lower
    assert "rxc7 puts it there" in lower
    assert "qxc7" in lower and "recapture" in lower
    assert "rook on c7 loose" not in lower
    assert "leaves your rook on c7" not in lower


def test_line_ending_mid_exchange_is_not_overclaimed():
    # 1.e4 e5 2.d4 with refutation just "exd4": White has Qxd4 available, so
    # the line ends mid-exchange and no stable loss may be claimed.
    board = chess.Board()
    for san in ["e4", "e5", "d4"]:
        board.push_san(san)
    assert analyse_material_tactic(board.fen(), ["exd4"]) is None


# --------------------------------------------------------------------------- #
# Best-move prevention                                                         #
# --------------------------------------------------------------------------- #


def test_prevention_detects_protected_defender():
    tactic = analyse_material_tactic(fen_after_qe7(), REFUTATION)
    prevention = analyse_best_move_prevention(FEN_BEFORE, "Qe7", "Qe8", tactic)
    assert prevention == {
        "type": "defends_lost_piece",
        "best_move": "Qe8",
        "target_piece": "knight",
        "target_square": "d7",
        "summary": "Qe8 keeps the knight on d7 protected.",
    }


def test_prevention_detects_moving_the_vulnerable_piece():
    tactic = analyse_material_tactic(fen_after_qe7(), REFUTATION)
    prevention = analyse_best_move_prevention(FEN_BEFORE, "Qe7", "Nb6", tactic)
    assert prevention["type"] == "moves_vulnerable_piece"
    assert "off d7" in prevention["summary"]


def test_prevention_generic_fallback():
    tactic = analyse_material_tactic(fen_after_qe7(), REFUTATION)
    # a6 neither defends d7, moves the knight, nor stops Nxf6+.
    prevention = analyse_best_move_prevention(FEN_BEFORE, "Qe7", "a6", tactic)
    assert prevention["type"] == "avoids_forcing_sequence"
    assert prevention["summary"] == "a6 avoids the forcing sequence."


# --------------------------------------------------------------------------- #
# Full pipeline + template prose (the user-reported regression)                #
# --------------------------------------------------------------------------- #


@pytest.fixture
def qe7_report():
    script = {
        "": [{"pv": ["Qe8", "Qd3"], "cp": 20}],
        "Qe7": [{"pv": REFUTATION, "cp": 330}],
    }
    engine = EngineService(
        "scripted", engine_factory=lambda _p: ScriptedEngine(FEN_BEFORE, script)
    )
    board = chess.Board(FEN_BEFORE)
    uci = board.parse_san("Qe7").uci()
    try:
        return AnalysisPipeline(engine).analyse_move(FEN_BEFORE, uci, depth=6, multipv=3)
    finally:
        engine.close()


def test_pipeline_attaches_structured_tactic(qe7_report):
    report = qe7_report
    assert report.classification == "blunder"
    assert report.validated_cause.type == "loses_material"
    assert report.material_tactic["payoff_move"] == "Rxd7"
    assert report.best_move_prevention["type"] == "defends_lost_piece"
    # The structured fields reach the slim LLM payload.
    payload = report.narrator_payload()
    assert payload["material_tactic"]["payoff_move"] == "Rxd7"
    assert payload["best_move_prevention"]["best_move"] == "Qe8"
    # The old first-capture wording is gone from the evidence.
    cause_text = report.validated_cause.summary + " ".join(report.validated_cause.evidence)
    assert "first material payoff" not in cause_text
    assert "first material gain" not in cause_text


def test_template_explains_cause_and_prevention(qe7_report):
    prose = deterministic_explanation(qe7_report)
    lower = prose.lower()
    assert "nxf6" in lower
    assert "rxd7" in lower
    assert "knight" in lower and "d7" in lower
    assert "bishop" not in lower
    assert "qe8" in lower and "protected" in lower
    # The forcing trade must not be presented as the material gain itself.
    assert "first material gain" not in lower
    assert "first material payoff" not in lower
    assert "nxf6+ qxf6," in lower  # trade named as the forcing sequence
    assert "because" in lower  # causal, not a bare line dump
    assert validate_response(prose, qe7_report)


def test_opponent_move_gets_opponent_perspective():
    # Same blunder, but played by the OPPONENT: the coach must not say "you
    # played Qe7" — it's their mistake and the student's chance to punish it.
    script = {
        "": [{"pv": ["Qe8", "Qd3"], "cp": 20}],
        "Qe7": [{"pv": REFUTATION, "cp": 330}],
    }
    engine = EngineService(
        "scripted", engine_factory=lambda _p: ScriptedEngine(FEN_BEFORE, script)
    )
    uci = chess.Board(FEN_BEFORE).parse_san("Qe7").uci()
    try:
        report = AnalysisPipeline(engine).analyse_move(
            FEN_BEFORE, uci, depth=6, multipv=3, mover="opponent"
        )
    finally:
        engine.close()
    assert report.mover == "opponent"
    assert report.narrator_payload()["position_context"]["mover"] == "opponent"
    prose = deterministic_explanation(report)
    assert prose.startswith("Your opponent's Qe7 is a blunder")
    assert "you can play Rxd7 and win the knight" in prose
    assert "their knight on d7" in prose
    assert "you played" not in prose.lower()
    assert "your knight" not in prose.lower()


def test_template_generic_fallback_for_direct_capture():
    board = chess.Board()
    for san in ["e4", "e5", "Qh5", "Nc6"]:
        board.push_san(san)
    fen = board.fen()
    script = {
        "": [{"pv": ["Nf3"], "cp": 30}],
        "Qxe5+": [{"pv": ["Nxe5"], "cp": 400}],
    }
    engine = EngineService("scripted", engine_factory=lambda _p: ScriptedEngine(fen, script))
    uci = chess.Board(fen).parse_san("Qxe5+").uci()
    try:
        report = AnalysisPipeline(engine).analyse_move(fen, uci, depth=6, multipv=3)
    finally:
        engine.close()
    prose = deterministic_explanation(report).lower()
    # Qxe5+ grabbed a pawn but hangs the queen: framed as a bad trade, in
    # pieces, never as "N points of material".
    assert "you win a pawn" in prose
    assert "takes your queen with nxe5" in prose
    assert "points of material" not in prose
    assert "first material payoff" not in prose


def test_check_sequence_template_is_not_detector_speak():
    cause = ValidatedCause(
        "walks_into_check_sequence",
        "The reply uses a forcing check sequence.",
        ["Nc7+"],
        0.85,
        True,
    )
    report = AnalysisReport(
        id="check-sequence",
        fen_before="",
        fen_after="",
        played_move="h5",
        played_uci="",
        side="black",
        question="Why was h5 bad?",
        question_type="why_move_bad",
        depth=0,
        multipv=0,
        eval_before=NormalizedScore("+0.80", "cp", 80, None, "black"),
        eval_after=NormalizedScore("-3.20", "cp", -320, None, "black"),
        eval_loss_cp=400,
        classification="blunder",
        best_move="Kb8",
        best_line=[],
        played_refutation=["Nc7+", "Kb8", "Nxe8"],
        top_lines_after_played_move=[],
        consequences=[],
        themes=[],
        feature_deltas={},
        positional_features={},
        contrast={},
        validated_positional_causes=[],
        candidate_causes=[cause],
        validated_cause=cause,
        confidence="high",
    )
    prose = deterministic_explanation(report)
    lower = prose.lower()
    assert "nc7+" in lower
    assert "your king answer first" in lower
    assert "kb8 was better" in lower
    assert "reply uses" not in lower
    assert "stockfish" not in lower
    assert validate_response(prose, report)


def test_h5_royal_fork_is_named_directly():
    # User-reported game: after ...h5?? White's Nc7+ checks the king on a8
    # and attacks the queen on e6 (plus the rook on e8). The explanation must
    # say "fork", not generic "dangerous check sequence".
    fen_before = "k3rr2/pp6/1n2q2p/1NQp2p1/4p3/PP5P/2P2PP1/3RR1K1 b - - 2 25"
    script = {
        "": [{"pv": ["Kb8"], "cp": 80}],
        "h5": [{"pv": ["Nc7+", "Kb8", "Nxe8"], "cp": 420}],
    }
    engine = EngineService(
        "scripted", engine_factory=lambda _p: ScriptedEngine(fen_before, script)
    )
    uci = chess.Board(fen_before).parse_san("h5").uci()
    try:
        report = AnalysisPipeline(engine).analyse_move(fen_before, uci, depth=6, multipv=3)
    finally:
        engine.close()

    assert report.validated_cause.type == "allows_fork"
    assert "royal fork" in report.validated_cause.summary
    assert "queen on e6" in report.validated_cause.summary
    prose = deterministic_explanation(report)
    lower = prose.lower()
    assert "allows a fork" in lower
    assert "nc7+" in lower
    assert "queen on e6" in lower
    assert "check sequence" not in lower
    assert "dangerous" not in lower
