"""Intent routing only. This module contains no chess diagnosis."""

from __future__ import annotations

import re
from dataclasses import asdict, dataclass
from typing import Any, Literal


QuestionType = Literal[
    "why_move_bad", "why_best_move", "why_not_candidate", "opponent_threat",
    "plan_request", "line_explanation", "simpler_explanation",
    "evidence_request", "tactical_or_positional",
    "tablebase_status", "why_tablebase_draw", "endgame_plan", "opening_question",
]


@dataclass(frozen=True)
class RoutedQuestion:
    question_type: QuestionType
    confidence: float
    requires_engine: bool
    requires_previous_report: bool
    target_move: str | None
    candidate_move: str | None
    style_request: str | None

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def route_question(
    *,
    fen: str,
    user_question: str,
    move_played: str | None = None,
    selected_move: str | None = None,
    previous_analysis_report: dict[str, Any] | None = None,
    game_context: dict[str, Any] | None = None,
) -> RoutedQuestion:
    del fen, game_context
    q = user_question.lower().strip()
    move_match = re.search(
        r"(?<![A-Za-z0-9])(?:O-O-O|O-O|[KQRBN][a-h1-8]?x?[a-h][1-8](?:=[QRBN])?[+#]?|[a-h](?:x[a-h])?[1-8](?:=[QRBN])?[+#]?)(?![A-Za-z0-9])",
        user_question,
    )
    inferred_move = move_match.group(0) if move_match else None
    previous = previous_analysis_report is not None

    def routed(kind: QuestionType, confidence: float, engine: bool, prior: bool = False, *, candidate: str | None = None, style: str | None = None) -> RoutedQuestion:
        return RoutedQuestion(kind, confidence, engine, prior, move_played, candidate, style)

    if re.search(r"\b(simpler|more simply|eli5|i don'?t get|like i'?m \d+|beginner)\b", q):
        level = "beginner" if re.search(r"beginner|1000|eli5", q) else "intermediate"
        return routed("simpler_explanation", .97, not previous, True, style=level)
    # Endgame/tablebase intents come before the generic candidate/why patterns
    # so "why can't I promote?" is not swallowed by why_not_candidate.
    if re.search(r"why.*\bdraw(?:n)?\b|\bdrawing idea\b|\bwhy is (?:this|it) (?:a )?draw", q):
        return routed("why_tablebase_draw", .95, True)
    if re.search(
        r"\btablebase\b|\bis (?:this|it) (?:winning|won|lost|losing|(?:a )?draw(?:n)?)\b"
        r"|\bcan (?:i|we|black|white) hold\b|\bwhat move wins\b|\bwhy can'?t i promote\b"
        r"|\bis (?:this|it) (?:theoretically|technically) ",
        q,
    ):
        return routed("tablebase_status", .95, True)
    if re.search(r"\bendgame plan\b|\bhow (?:do|can) i (?:win|hold|draw|convert) (?:this|the) (?:endgame|ending|position)\b|\bconvert (?:this|the) (?:endgame|advantage)\b", q):
        return routed("endgame_plan", .93, True)
    if re.search(
        r"\bwhat opening\b|\bwhich opening\b|\bname of (?:this|the) opening\b"
        r"|\b(?:was|is) (?:this|that|it) (?:still )?(?:book|theory)\b|\bbook move\b|\bstill book\b"
        r"|\bopening (?:idea|principle|theory|line)\b"
        r"|\b(?:mess(?:ed)? up|go(?:ne)? wrong|went wrong|did i .*wrong).{0,20}\bopening\b"
        r"|\bin the opening\b",
        q,
    ):
        return routed("opening_question", .93, True)
    if re.search(r"\b(show|give) (?:me )?(?:the )?line\b|\bprove it\b|\brefutation\b|\bshow candidate moves\b|\bwhat does it prevent\b|\bis it playable\b|\bwhat should i play instead\b", q):
        return routed("evidence_request", .96, not previous, True)
    if re.search(r"\b(tactical|positional|long[- ]term|just a tactic)\b", q):
        return routed("tactical_or_positional", .96, not previous, True)
    if re.search(r"\b(opponent|black|white) (?:was |is )?threat|\bwhat (?:did|does).*threat|\bneeded? to stop\b|\bdo nothing\b", q):
        return routed("opponent_threat", .92, True)
    if re.search(r"\b(plan|trying to do|improve my position|how should i improve)\b", q):
        return routed("plan_request", .93, True)
    if re.search(r"\b(explain|show).*(?:pv|sequence)|\bkey moment\b|\bwhy does (?:this|that) (?:line|sequence) work", q):
        return routed("line_explanation", .88, not previous, previous)
    if re.search(r"\bwhy (?:is|does).*(?:best|stockfish like)|\bidea behind (?:the )?best\b", q):
        return routed("why_best_move", .94, True, candidate=selected_move or inferred_move)
    if selected_move or re.search(r"\bwhy (?:can'?t|not)\b|\bwhat if i\b|\bcan i (?:play|take|castle)\b", q):
        return routed("why_not_candidate", .91, True, candidate=selected_move or inferred_move)
    if re.search(r"\b(bad|mistake|blunder|eval drop|evaluation drop|inaccuracy)\b", q):
        return routed("why_move_bad", .94, True)

    # Safe fallback: clarify existing evidence, otherwise explain the last move.
    return routed("line_explanation" if previous else "why_move_bad", .42, not previous, previous)
