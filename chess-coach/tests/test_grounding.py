"""Grounding gate: cited moves/lines must be real; no engine-speak; mate backed."""

import chess

from app.grounding import check_answer

START = chess.STARTING_FEN
AFTER_E4 = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"


def check(text, anchors=None, known=None, mate_ok=False, cp_white=None):
    return check_answer(
        text,
        anchors=anchors if anchors is not None else [START],
        known_sans=known or set(),
        mate_ok=mate_ok,
        final_eval_cp_white=cp_white,
    )


def test_clean_answer_passes():
    report = check("Push the pawn with e4 and develop quickly.")
    assert report.ok


def test_legal_line_with_move_numbers_passes():
    report = check("After 1. e4 e5 2. Nf3 you hit the pawn immediately.")
    assert report.ok


def test_illegal_line_is_flagged():
    report = check("After e4 e5 Qxf7 you win on the spot.")
    assert not report.ok
    assert any("does not play out legally" in v for v in report.violations)


def test_line_grounds_from_any_anchor():
    # "e5 Nf3" is illegal from the start position but legal after 1. e4.
    report = check("Then e5 Nf3 keeps the initiative.", anchors=[START, AFTER_E4])
    assert report.ok


def test_unknown_single_move_is_flagged():
    report = check("You had Qh5 available.")  # illegal at the start position
    assert not report.ok
    assert any("Qh5" in v for v in report.violations)


def test_known_san_from_tools_is_allowed():
    report = check("You had Qh5 available.", known={"Qh5"})
    assert report.ok


def test_bare_squares_are_not_treated_as_moves():
    report = check("Your knight on f5 dominates, and the d6 hole is chronic.")
    assert report.ok


def test_mate_talk_requires_backing():
    assert not check("This allows mate in two.").ok
    assert check("This allows mate in two.", mate_ok=True).ok


def test_cited_mate_line_backs_mate_talk():
    fen = "rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2"
    report = check("Qh4 is checkmate — game over.", anchors=[fen])
    assert report.ok


def test_engine_speak_is_flagged():
    for text in (
        "The engine gives +2.3 here.",
        "You lost about 150 centipawns.",
        "The evaluation swings heavily.",
    ):
        report = check(text)
        assert not report.ok, text
        assert any("Style" in v for v in report.violations)


def test_research_narration_is_flagged():
    for text in (
        "I have everything I need. The move drops a pawn.",
        "Let me check the alternative first.",
        "I've verified the line works.",
    ):
        report = check(text)
        assert not report.ok, text
        assert any("research narration" in v for v in report.violations)
    assert check("You dropped the knight; it had no defender.").ok


def test_wrong_side_winning_is_flagged():
    report = check("White is winning after this.", cp_white=-300)
    assert not report.ok
    report = check("Black is winning after this.", cp_white=-300)
    assert report.ok


def test_violations_are_actionable_feedback():
    report = check("After e4 e5 Qxf7 it's mate in one.")
    joined = " ".join(report.violations)
    assert "play_line" in joined  # tells the model exactly how to fix it
