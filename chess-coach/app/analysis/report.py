from __future__ import annotations

from dataclasses import asdict, dataclass, field
from typing import Any, Literal, Optional


Confidence = Literal["low", "medium", "high"]


@dataclass(frozen=True)
class NormalizedScore:
    raw: str
    type: Literal["cp", "mate"]
    cp: Optional[int]
    mate: Optional[int]
    perspective: Literal["white", "black"]


@dataclass(frozen=True)
class ReportLine:
    rank: int
    move: str
    score: NormalizedScore
    pv: list[str]


@dataclass(frozen=True)
class Evidence:
    kind: str
    summary: str
    details: list[str] = field(default_factory=list)
    first_key_move: Optional[str] = None
    confidence: float = 0.0


@dataclass(frozen=True)
class ValidatedCause:
    type: str
    summary: str
    evidence: list[str]
    confidence: float
    validated: bool


@dataclass
class AnalysisReport:
    id: str
    fen_before: str
    fen_after: str
    played_move: str
    played_uci: str
    side: Literal["white", "black"]
    question: str
    question_type: str
    depth: int
    multipv: int
    eval_before: NormalizedScore
    eval_after: NormalizedScore
    eval_loss_cp: int
    classification: str
    best_move: Optional[str]
    best_line: list[str]
    played_refutation: list[str]
    top_lines_after_played_move: list[ReportLine]
    consequences: list[Evidence]
    themes: list[Evidence]
    feature_deltas: dict[str, Any]
    positional_features: dict[str, Any]
    contrast: dict[str, Any]
    validated_positional_causes: list[ValidatedCause]
    candidate_causes: list[ValidatedCause]
    validated_cause: ValidatedCause
    confidence: Confidence
    # Optional structured knowledge evidence (tablebase / opening / principles).
    # Providers enrich reports; they never replace the deterministic pipeline.
    knowledge: dict[str, Any] = field(default_factory=dict)
    # Stable material-swing analysis (app/analysis/tactics.py): separates the
    # forcing start of a tactic from the actual payoff capture, and how the
    # best move sidesteps it. None when no stable material loss was proven.
    material_tactic: Optional[dict[str, Any]] = None
    best_move_prevention: Optional[dict[str, Any]] = None
    # Who played the analysed move: "user" (the student) or "opponent".
    # Drives every second-person sentence — "you played g5" vs "your
    # opponent's g5". The engine facts are identical either way.
    mover: str = "user"
    # Layer B (why the mistake happened, not what happened) — see
    # app/analysis/thinking_error.py. None only for legacy callers that
    # construct an AnalysisReport without running that classifier.
    thinking_error: Optional[ValidatedCause] = None
    # tactical_clarity / trainability / position_relevance, each 0-1. The
    # caller's own WDL-swing term (result_probability_swing) is multiplied in
    # separately since this package has no eval timeline of its own.
    severity: dict[str, float] = field(default_factory=dict)

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)

    def eval_story(self) -> Optional[str]:
        """The stakes, in words, from pure eval arithmetic (mover POV).

        Subjectless so templates/prompts can attach their own perspective.
        None when nothing meaningful changed or a mate detector owns the story.
        """
        def band(score: NormalizedScore) -> int:
            if score.mate is not None:
                return 2 if score.mate > 0 else -2
            cp = score.cp or 0
            if cp >= 250:
                return 2
            if cp >= 90:
                return 1
            if cp > -90:
                return 0
            if cp > -250:
                return -1
            return -2

        if self.eval_before.mate is not None or self.eval_after.mate is not None:
            return None  # mate stories belong to the mate detectors
        b, a = band(self.eval_before), band(self.eval_after)
        if b == 2 and a == 2:
            return "the position is still winning afterwards, just less convincingly"
        if b == 2 and a in (0, 1):
            return "most of a winning advantage was thrown away"
        if b == 2 and a < 0:
            return "a winning position became a losing one"
        if b == 1 and a == 0:
            return "the advantage slipped away to a level game"
        if b == 1 and a < 0:
            return "the advantage flipped to the other side"
        if b == 0 and a < 0:
            return "a level game became a losing one"
        if b == -1 and a == -2:
            return "a difficult position became a lost one"
        if b == -2 and a == -2:
            return "a bad position got even worse"
        return None

    def narrator_payload(self, rating: int = 1200, max_words: int = 150) -> dict[str, Any]:
        """The deliberately small, structured contract exposed to the LLM."""
        return {
            "user_question": self.question,
            "position_context": {"side": self.side, "mover": self.mover},
            "engine_summary": {
                "eval_before": self.eval_before.raw,
                "eval_after": self.eval_after.raw,
                "eval_loss_cp": self.eval_loss_cp,
                "classification": self.classification,
                "best_move": self.best_move,
                "played_move": self.played_move,
            },
            "validated_cause": asdict(self.validated_cause),
            "thinking_error": asdict(self.thinking_error) if self.thinking_error else None,
            "positional_features": self.positional_features,
            "contrast": self.contrast,
            "validated_positional_causes": [
                asdict(cause) for cause in self.validated_positional_causes
            ],
            "selected_explanation_pattern": self.contrast.get(
                "pattern", "unclear_engine_preference"
            ),
            "material_tactic": self.material_tactic,
            "best_move_prevention": self.best_move_prevention,
            "stakes": self.eval_story(),
            # For material tactics the line stops AT the payoff: plies beyond
            # it are the engine's best-play concessions, and narrating them
            # reads as the student volunteering material.
            "key_line": [
                self.played_move,
                *self.played_refutation[: (self.material_tactic or {}).get("payoff_ply") or 5],
            ],
            "best_line": self.best_line[:6],
            "confidence": self.confidence,
            "knowledge": {k: v for k, v in self.knowledge.items() if v is not None},
            "style": {"player_rating": rating, "max_words": max_words},
        }
