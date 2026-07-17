"""Layer-B classification: WHY the player likely missed the board event that
Layer A (``validated_cause`` / ``material_tactic`` mechanisms) already found.

A fork is WHAT happened. The thinking error is a separate question — did the
player not check the destination square, forget what a piece was defending,
stop calculating one move early? Deterministic and conservative like the rest
of this package: every label is read off a mechanically observed shape
(mechanism sets, capture status, refutation length), never guessed from the
player's psychology. Confidence reflects how directly the evidence proves the
story, matching the low-confidence fallback the product spec asks for when no
concrete mechanism matches ("this looks like a subtle judgment error" rather
than "you were careless").
"""

from __future__ import annotations

from typing import Any, Optional

from .report import ValidatedCause

# -- thinking-error labels --------------------------------------------------
DID_NOT_SCAN_FORCING = "did_not_scan_forcing_moves"
STOPPED_TOO_EARLY = "stopped_too_early"
DESTINATION_SAFETY = "did_not_check_destination_safety"
FORGOT_RESPONSIBILITY = "forgot_piece_responsibility"
MISJUDGED_EXCHANGE = "misjudged_exchange"
FAILED_TO_REASSESS = "failed_to_reassess"

# Labels with a clear, nameable "do this next time" rule — used by
# compute_severity's trainability score.
_HIGH_TRAINABILITY = {
    DESTINATION_SAFETY,
    FORGOT_RESPONSIBILITY,
    MISJUDGED_EXCHANGE,
    DID_NOT_SCAN_FORCING,
    STOPPED_TOO_EARLY,
}


def classify_thinking_error(
    *,
    validated_cause: ValidatedCause,
    material_tactic: Optional[dict[str, Any]],
    played_is_capture: bool,
    classification: str,
    played_refutation: list[str],
    positional_causes: list[ValidatedCause],
    self_capture_onto_lost_square: bool = False,
) -> ValidatedCause:
    """Pick one thinking-error label from mechanically observed evidence.

    Checked in order of how directly the mechanism proves the story — the
    first match wins, mirroring ``AnalysisPipeline._select_cause``'s
    priority-ordered fallthrough.

    ``self_capture_onto_lost_square`` disambiguates a quirk of the
    ``abandoned_defense`` mechanism: a capturing move's own destination
    square trivially satisfies "the piece that moved no longer defends this
    square" (it doesn't defend the square it's standing on). That's a
    destination-safety story (Qxd5?? Nxd5), not a forgot-what-it-was-defending
    story, even though both mechanisms fire — so this flag suppresses the
    abandoned_defense branch for that one case.
    """
    mechanisms: set[str] = set((material_tactic or {}).get("mechanisms", []))

    if "abandoned_defense" in mechanisms and not self_capture_onto_lost_square:
        piece = (material_tactic or {}).get("abandoned_by") or "piece"
        return ValidatedCause(
            FORGOT_RESPONSIBILITY,
            f"The {piece} that moved was defending the square that fell — "
            "its job wasn't checked before moving it.",
            [f"material_tactic.mechanisms includes abandoned_defense (moved piece: {piece})."],
            0.9,
            True,
        )

    unsafe = {"undefended_piece", "loose_piece"} & mechanisms
    if unsafe:
        evidence = ["material_tactic mechanism: " + "/".join(sorted(unsafe))]
        if played_is_capture:
            evidence.insert(0, "the played move was itself a capture")
            return ValidatedCause(
                DESTINATION_SAFETY,
                "The move captured on a square without checking what could recapture there.",
                evidence,
                0.92,
                True,
            )
        return ValidatedCause(
            DESTINATION_SAFETY,
            "The moved piece landed on a square the opponent already attacked.",
            evidence,
            0.8,
            True,
        )

    if "fork" in mechanisms:
        return ValidatedCause(
            DID_NOT_SCAN_FORCING,
            "The opponent's forcing reply — a check that also attacks another "
            "piece — wasn't accounted for.",
            ["material_tactic mechanism: fork"],
            0.85,
            True,
        )

    overload = {"deflection", "overloaded_defender"} & mechanisms
    if overload:
        return ValidatedCause(
            MISJUDGED_EXCHANGE,
            "A defender was doing two jobs at once; removing or distracting "
            "it let the point fall.",
            ["material_tactic mechanism: " + "/".join(sorted(overload))],
            0.75,
            True,
        )

    if "removes_defender" in mechanisms:
        return ValidatedCause(
            FORGOT_RESPONSIBILITY,
            "The forcing sequence removed a defender the position depended on.",
            ["material_tactic mechanism: removes_defender"],
            0.7,
            True,
        )

    if material_tactic and material_tactic.get("temporary_trade_sequence"):
        return ValidatedCause(
            MISJUDGED_EXCHANGE,
            "A trade looked even on the surface but nets material for the "
            "opponent once it plays out.",
            ["material_tactic.temporary_trade_sequence is non-empty and the stable net is negative."],
            0.65,
            True,
        )

    if classification in ("allowed_mate", "missed_mate"):
        short = len(played_refutation) <= 2
        if classification == "allowed_mate" and short:
            return ValidatedCause(
                DID_NOT_SCAN_FORCING,
                "A forced mate arrived within a couple of moves and wasn't seen coming.",
                [f"classification={classification}", f"refutation length={len(played_refutation)}"],
                0.8,
                True,
            )
        return ValidatedCause(
            STOPPED_TOO_EARLY,
            "The forcing line to mate wasn't calculated to the end.",
            [f"classification={classification}", f"refutation length={len(played_refutation)}"],
            0.7,
            True,
        )

    if len(played_refutation) >= 4 and validated_cause.type in ("loses_material", "hangs_piece"):
        return ValidatedCause(
            STOPPED_TOO_EARLY,
            "The punishment only appears a few moves deep in a forced "
            "sequence — calculation likely stopped short of it.",
            [f"refutation length={len(played_refutation)}", f"validated_cause={validated_cause.type}"],
            0.55,
            True,
        )

    if positional_causes:
        return ValidatedCause(
            FAILED_TO_REASSESS,
            "The move continues a plan without responding to what the "
            "opponent's reply lines show.",
            [f"validated positional cause: {positional_causes[0].type}"],
            0.5,
            True,
        )

    return ValidatedCause(
        FAILED_TO_REASSESS,
        "No single mechanical marker explains the miss; this looks like a "
        "subtle judgment error.",
        ["no concrete tactical mechanism matched"],
        0.35,
        False,
    )


def compute_severity(
    *,
    thinking_error: ValidatedCause,
    played_refutation: list[str],
    eval_before_cp: Optional[int],
    eval_before_mate: Optional[int],
) -> dict[str, float]:
    """Three 0-1 components of the product spec's severity formula.

    ``result_probability_swing`` (WDL swing) is intentionally NOT computed
    here — it lives in the TS lite-scan layer, which already has the win%
    timeline this endpoint doesn't see. Callers multiply these components by
    their own WDL-swing term.
    """
    n = len(played_refutation)
    if n == 0:
        tactical_clarity = 0.4
    elif n <= 2:
        tactical_clarity = 1.0
    elif n <= 4:
        tactical_clarity = 0.75
    elif n <= 6:
        tactical_clarity = 0.55
    else:
        tactical_clarity = 0.35

    if thinking_error.type in _HIGH_TRAINABILITY and thinking_error.confidence >= 0.65:
        trainability = 0.9
    elif thinking_error.confidence >= 0.5:
        trainability = 0.6
    else:
        trainability = 0.3

    if eval_before_mate is not None:
        # The position was already heading to a forced result either way, but
        # a missed/allowed mate is still one of the most concrete lessons
        # available — only a mild discount versus a genuinely equal position.
        position_relevance = 0.5
    elif eval_before_cp is not None and abs(eval_before_cp) >= 600:
        position_relevance = 0.25
    elif eval_before_cp is not None and abs(eval_before_cp) >= 300:
        position_relevance = 0.6
    else:
        position_relevance = 1.0

    return {
        "tactical_clarity": tactical_clarity,
        "trainability": trainability,
        "position_relevance": position_relevance,
    }
