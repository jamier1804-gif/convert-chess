from app.analysis.report import ValidatedCause
from app.analysis.thinking_error import (
    DESTINATION_SAFETY,
    DID_NOT_SCAN_FORCING,
    FAILED_TO_REASSESS,
    FORGOT_RESPONSIBILITY,
    MISJUDGED_EXCHANGE,
    STOPPED_TOO_EARLY,
    classify_thinking_error,
    compute_severity,
)

HANGS_PIECE = ValidatedCause("hangs_piece", "x", [], 0.9, True)


def _classify(**overrides):
    kwargs = dict(
        validated_cause=HANGS_PIECE,
        material_tactic=None,
        played_is_capture=False,
        classification="blunder",
        played_refutation=["Nxd5"],
        positional_causes=[],
    )
    kwargs.update(overrides)
    return classify_thinking_error(**kwargs)


def test_poisoned_pawn_capture_is_destination_safety():
    # Qxd5?? Nxd5 — the classic "won a pawn, missed the recapture" shape.
    result = _classify(
        material_tactic={"mechanisms": ["undefended_piece"]},
        played_is_capture=True,
    )
    assert result.type == DESTINATION_SAFETY
    assert result.confidence >= 0.9
    assert result.validated


def test_unsafe_destination_without_capture_is_lower_confidence():
    result = _classify(
        material_tactic={"mechanisms": ["loose_piece"]},
        played_is_capture=False,
    )
    assert result.type == DESTINATION_SAFETY
    assert result.confidence < 0.92


def test_self_capture_onto_lost_square_prefers_destination_safety_over_abandoned_defense():
    # Qxd5?? Nxd5 — abandoned_defense fires (the queen no longer "defends" the
    # square it just captured onto), but the real story is destination safety,
    # not forgetting a defensive duty elsewhere.
    result = _classify(
        material_tactic={"mechanisms": ["abandoned_defense", "undefended_piece"], "abandoned_by": "queen"},
        played_is_capture=True,
        self_capture_onto_lost_square=True,
    )
    assert result.type == DESTINATION_SAFETY


def test_abandoned_defense_is_forgot_responsibility():
    result = _classify(
        material_tactic={"mechanisms": ["abandoned_defense"], "abandoned_by": "queen"},
    )
    assert result.type == FORGOT_RESPONSIBILITY
    assert "queen" in result.summary
    assert result.confidence >= 0.85


def test_fork_mechanism_is_did_not_scan_forcing():
    result = _classify(material_tactic={"mechanisms": ["fork"]})
    assert result.type == DID_NOT_SCAN_FORCING


def test_overloaded_defender_is_misjudged_exchange():
    result = _classify(material_tactic={"mechanisms": ["deflection", "overloaded_defender"]})
    assert result.type == MISJUDGED_EXCHANGE


def test_temporary_trade_sequence_is_misjudged_exchange():
    result = _classify(
        material_tactic={"mechanisms": [], "temporary_trade_sequence": ["Nxd5", "Bxd5"]},
    )
    assert result.type == MISJUDGED_EXCHANGE


def test_short_allowed_mate_is_did_not_scan_forcing():
    result = _classify(classification="allowed_mate", played_refutation=["Qh4", "Qxh2#"])
    assert result.type == DID_NOT_SCAN_FORCING
    assert result.confidence >= 0.75


def test_long_missed_mate_is_stopped_too_early():
    result = _classify(
        classification="missed_mate",
        played_refutation=["a3", "a4", "a5", "a6"],
    )
    assert result.type == STOPPED_TOO_EARLY


def test_deep_forced_material_loss_is_stopped_too_early():
    result = _classify(
        played_refutation=["Nxd5", "Bxd5", "Rxc7", "Rxc7"],
        validated_cause=ValidatedCause("loses_material", "x", [], 0.7, True),
    )
    assert result.type == STOPPED_TOO_EARLY


def test_positional_cause_falls_back_to_failed_to_reassess():
    result = _classify(
        played_refutation=[],
        validated_cause=ValidatedCause("unclear_engine_preference", "x", [], 0.35, False),
        positional_causes=[ValidatedCause("allows_pawn_break", "x", [], 0.7, True)],
    )
    assert result.type == FAILED_TO_REASSESS
    assert result.confidence == 0.5


def test_no_evidence_falls_back_to_low_confidence_honest_default():
    result = _classify(
        played_refutation=[],
        validated_cause=ValidatedCause("unclear_engine_preference", "x", [], 0.35, False),
    )
    assert result.type == FAILED_TO_REASSESS
    assert result.confidence == 0.35
    assert result.validated is False


def test_severity_rewards_short_forced_punishment_and_trainable_label():
    thinking_error = ValidatedCause(DESTINATION_SAFETY, "x", [], 0.92, True)
    severity = compute_severity(
        thinking_error=thinking_error,
        played_refutation=["Nxd5"],
        eval_before_cp=10,
        eval_before_mate=None,
    )
    assert severity["tactical_clarity"] == 1.0
    assert severity["trainability"] == 0.9
    assert severity["position_relevance"] == 1.0


def test_severity_discounts_already_decided_positions():
    thinking_error = ValidatedCause(FAILED_TO_REASSESS, "x", [], 0.35, False)
    severity = compute_severity(
        thinking_error=thinking_error,
        played_refutation=["a3", "a4", "a5", "a6", "a7", "a8", "h3", "h4"],
        eval_before_cp=900,
        eval_before_mate=None,
    )
    assert severity["position_relevance"] == 0.25
    assert severity["trainability"] == 0.3
    assert severity["tactical_clarity"] < 0.5
