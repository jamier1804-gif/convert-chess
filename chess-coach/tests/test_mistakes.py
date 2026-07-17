"""Unit tests for MistakeClassifier — one per classification type."""

from app.game_analysis import AnalysedMove, EvalScore
from app.mistakes import (
    ALLOWED_MATE,
    BLUNDER,
    INACCURACY,
    MISSED_MATE,
    MISTAKE,
    OK,
    MistakeClassifier,
    select_top_mistakes,
)


def make_move(
    *,
    before: EvalScore,
    after: EvalScore,
    loss: int,
    ply: int = 1,
    san: str = "Xx",
) -> AnalysedMove:
    """Minimal AnalysedMove for exercising classification logic."""
    return AnalysedMove(
        ply=ply,
        move_number=(ply + 1) // 2,
        side="white",
        san=san,
        uci="a1a1",
        fen_before="fen_before",
        fen_after="fen_after",
        best_move_uci="b1b1",
        best_move_san="Bb",
        is_best_move=False,
        eval_before=before,
        eval_after=after,
        eval_loss_cp=loss,
        lines_before=[],
    )


C = MistakeClassifier()


def cp(v):
    return EvalScore(cp=v, mate=None)


def mate(v):
    return EvalScore(cp=None, mate=v)


# -- basic threshold buckets ------------------------------------------------- #


def test_ok_below_inaccuracy_threshold():
    assert C.classify(make_move(before=cp(20), after=cp(-10), loss=30)) == OK


def test_inaccuracy_at_threshold():
    assert C.classify(make_move(before=cp(30), after=cp(-20), loss=50)) == INACCURACY


def test_mistake_at_threshold():
    assert C.classify(make_move(before=cp(60), after=cp(-40), loss=100)) == MISTAKE


def test_blunder_at_threshold():
    assert C.classify(make_move(before=cp(120), after=cp(-80), loss=200)) == BLUNDER


def test_thresholds_are_boundaries():
    assert C.classify(make_move(before=cp(0), after=cp(0), loss=49)) == OK
    assert C.classify(make_move(before=cp(0), after=cp(0), loss=99)) == INACCURACY
    assert C.classify(make_move(before=cp(0), after=cp(0), loss=199)) == MISTAKE


# -- mate-related labels ----------------------------------------------------- #


def test_missed_mate_when_forced_mate_thrown_away():
    # Had mate in 3, played move leaves only a normal (non-mate) advantage.
    move = make_move(before=mate(3), after=cp(500), loss=99500)
    assert C.classify(move) == MISSED_MATE


def test_allowed_mate_when_move_hands_opponent_a_mate():
    # Was fine (+50), the move lets the opponent mate in 2.
    move = make_move(before=cp(50), after=mate(-2), loss=100048)
    assert C.classify(move) == ALLOWED_MATE


def test_delivering_mate_is_not_missed_mate():
    # Had mate in 1 and played it (after is checkmate => mate 0). Not a mistake.
    move = make_move(before=mate(1), after=mate(0), loss=0)
    assert C.classify(move) == OK


def test_still_mating_is_not_missed_mate():
    # Had mate in 2, still mating (mate in 5) after — slower but not thrown away.
    move = make_move(before=mate(2), after=mate(5), loss=3)
    assert C.classify(move) == OK


def test_already_lost_is_not_allowed_mate():
    # Was already getting mated before the move — the move didn't "allow" it.
    move = make_move(before=mate(-3), after=mate(-1), loss=2)
    assert C.classify(move) == OK


def test_allowed_mate_takes_precedence_over_missed_mate():
    # Threw away own mate AND is now getting mated: allowed_mate wins.
    move = make_move(before=mate(3), after=mate(-2), loss=199995)
    assert C.classify(move) == ALLOWED_MATE


def test_custom_thresholds():
    from app.mistakes import Thresholds

    strict = MistakeClassifier(Thresholds(inaccuracy=25, mistake=60, blunder=150))
    assert strict.classify(make_move(before=cp(0), after=cp(0), loss=30)) == INACCURACY
    assert strict.classify(make_move(before=cp(0), after=cp(0), loss=60)) == MISTAKE


# -- selection / ranking ----------------------------------------------------- #


def test_select_top_mistakes_filters_ok_and_ranks_by_severity():
    moves = [
        _labelled(make_move(before=cp(0), after=cp(0), loss=0, ply=1), OK),
        _labelled(make_move(before=cp(0), after=cp(0), loss=60, ply=2), INACCURACY),
        _labelled(make_move(before=cp(0), after=cp(0), loss=250, ply=3), BLUNDER),
        _labelled(make_move(before=cp(50), after=mate(-2), loss=100048, ply=4), ALLOWED_MATE),
        _labelled(make_move(before=mate(3), after=cp(500), loss=99500, ply=5), MISSED_MATE),
    ]
    top = select_top_mistakes(moves, limit=3)
    assert [m.classification for m in top] == [ALLOWED_MATE, MISSED_MATE, BLUNDER]
    # OK move is excluded even though we asked for 3.
    assert all(m.classification != OK for m in top)


def test_select_top_mistakes_respects_limit():
    moves = [
        _labelled(make_move(before=cp(0), after=cp(0), loss=300, ply=i), BLUNDER)
        for i in range(1, 6)
    ]
    assert len(select_top_mistakes(moves, limit=2)) == 2


def _labelled(move: AnalysedMove, label: str) -> AnalysedMove:
    move.classification = label
    return move
