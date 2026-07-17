from __future__ import annotations

from typing import Any

from ..engine import EngineService
from ..explanation.narrator import StructuredNarrator
from .followups import (
    FollowUpWorkflows,
    classify_cause_nature,
    show_evidence,
    simplify,
)
from .question_router import route_question


class QuestionService:
    def __init__(self, engine: EngineService, narrator: StructuredNarrator, tablebase=None, opening=None) -> None:
        self.workflows = FollowUpWorkflows(engine, tablebase=tablebase, opening=opening)
        self.narrator = narrator

    def answer(
        self,
        *,
        fen: str,
        user_question: str,
        move_played: str | None = None,
        selected_move: str | None = None,
        previous_analysis_report: dict[str, Any] | None = None,
        game_context: dict[str, Any] | None = None,
        level: str = "intermediate",
        max_words: int = 160,
        depth: int = 16,
        multipv: int = 5,
    ) -> dict[str, Any]:
        routed = route_question(
            fen=fen, user_question=user_question, move_played=move_played,
            selected_move=selected_move, previous_analysis_report=previous_analysis_report,
            game_context=game_context,
        )
        previous = previous_analysis_report
        latest_question_report = (
            game_context.get("previous_question_report")
            if isinstance(game_context, dict) and isinstance(game_context.get("previous_question_report"), dict)
            else None
        )
        if routed.requires_previous_report and previous is None:
            if not move_played:
                raise ValueError("this follow-up requires previous_analysis_report or move_played")
            previous = self.workflows.why_move_bad(fen, move_played, depth, multipv)

        kind = routed.question_type
        if kind == "why_move_bad":
            if not move_played:
                raise ValueError("move_played is required for why_move_bad")
            report = self.workflows.why_move_bad(fen, move_played, depth, multipv)
        elif kind == "why_best_move":
            report = self.workflows.why_best_move(fen, routed.candidate_move, depth, multipv)
        elif kind == "why_not_candidate":
            if not routed.candidate_move:
                raise ValueError("selected_move is required for candidate questions")
            report = self.workflows.candidate_move(fen, routed.candidate_move, depth, multipv)
        elif kind == "opponent_threat":
            report = self.workflows.opponent_threat(fen, previous, depth, multipv)
        elif kind == "plan_request":
            report = self.workflows.plan(fen, depth, multipv)
        elif kind in {"tablebase_status", "why_tablebase_draw"}:
            report = self.workflows.tablebase_status(fen, depth, multipv, question_type=kind)
        elif kind == "endgame_plan":
            report = self.workflows.endgame_plan(fen, depth, multipv)
        elif kind == "opening_question":
            moves_san = None
            if isinstance(game_context, dict):
                raw = game_context.get("pgnHistory") or game_context.get("moves_san")
                if isinstance(raw, list):
                    moves_san = raw
            report = self.workflows.opening_status(fen, moves_san, previous)
        elif kind in {"evidence_request", "line_explanation"}:
            report = show_evidence(latest_question_report or previous or {})
            report["question_type"] = kind
        elif kind == "simpler_explanation":
            report = simplify(latest_question_report or previous or {}, routed.style_request or level)
        elif kind == "tactical_or_positional":
            report = classify_cause_nature(latest_question_report or previous or {})
        else:  # pragma: no cover - exhaustive guard
            raise ValueError(f"unsupported question type: {kind}")

        answer = self.narrator.followup(report, routed.style_request or level, max_words)
        analysis_report = report if kind == "why_move_bad" else report.get("analysis_report")
        raw_confidence = report.get("confidence", (report.get("validated_cause") or {}).get("confidence", .35))
        if isinstance(raw_confidence, str):
            # AnalysisReport.confidence is the label "low"/"medium"/"high".
            raw_confidence = {"low": .35, "medium": .65, "high": .9}.get(raw_confidence, .35)
        confidence = float(raw_confidence or .35)
        evidence = (
            report.get("evidence")
            or (report.get("selected_cause") or {}).get("evidence")
            or (report.get("best_move_purpose") or {}).get("evidence")
            or (report.get("main_threat") or {}).get("evidence")
            or []
        )
        return {
            "question_type": kind, "answer": answer, "report": report,
            "analysis_report": analysis_report, "evidence": evidence,
            "confidence": confidence, "route": routed.to_dict(),
            "narration": getattr(self.narrator, "last_narration", None),
        }
