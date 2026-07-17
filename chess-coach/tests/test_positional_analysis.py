from app.analysis.positional import (
    compare_played_to_best,
    extract_positional_features,
    validate_positional_causes,
)
from app.analysis.report import NormalizedScore, ReportLine


SCORE = NormalizedScore("+0.20", "cp", 20, None, "black")


def line(rank, *pv):
    return ReportLine(rank, pv[0], SCORE, list(pv))


def empty_features():
    return {
        "played_line": {"pawn_breaks": []},
        "best_line": {"pawn_breaks": []},
        "deltas": [],
    }


def test_repeated_central_break_is_validated_against_best_move():
    played = [
        line(1, "d4", "exd4", "cxd4"),
        line(2, "Bf5", "Nc3", "d4"),
        line(3, "d4", "Ne2", "e5"),
    ]
    best = [line(1, "Nf6", "Nc3"), line(2, "Bf5", "Be3")]
    causes = validate_positional_causes(empty_features(), played, best, "white", "c4", 110)
    cause = next(c for c in causes if c.type == "allows_pawn_break")
    assert cause.validated
    assert "d4" in cause.summary
    assert "3/3" in cause.evidence[0]
    contrast = compare_played_to_best(empty_features(), causes, "c4")
    assert contrast["pattern"] == "bad_move_allows_best_move_prevents"
    assert contrast["best_move_role"] == "prophylactic"


def test_played_line_creates_advanced_passed_pawn_best_line_avoids_it():
    fen = "4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1"
    features = extract_positional_features(
        fen, "Kf2", ["dxe4", "Ke3"], ["exd5", "Kf7"], "white"
    )
    causes = validate_positional_causes(features, [], [], "white", "exd5")
    cause = next(c for c in causes if c.type == "allows_passed_pawn")
    assert "e4" in cause.summary
    assert cause.confidence >= 0.7


def test_mobility_drop_is_explained_as_restriction_not_a_tactic():
    features = empty_features()
    features["played_line"]["pawn_breaks"] = [{"move": "d4"}]
    features["deltas"] = [
        {"type": "mobility_drop", "side": "white", "played": 20, "best": 31, "difference": 11}
    ]
    causes = validate_positional_causes(features, [], [], "white", "c4")
    cause = next(c for c in causes if c.type == "worsens_mobility")
    assert "restricted" in cause.summary
    assert not any(word in cause.summary for word in ("fork", "mate", "wins"))


def test_king_safety_is_heuristic_and_never_claims_mate():
    features = empty_features()
    features["deltas"] = [{
        "type": "king_safety_deterioration",
        "side": "white",
        "played": {"opponent_checks_available": 3, "attackers_near_king": 2},
        "best": {"opponent_checks_available": 0, "attackers_near_king": 1},
    }]
    cause = next(c for c in validate_positional_causes(features, [], [], "white", "Kg1") if c.type == "worsens_king_safety")
    assert cause.confidence < 0.8
    assert "mate" not in (cause.summary + " ".join(cause.evidence)).lower()
