"""Deterministic Milestone 9 workflows. Reports are always built before prose."""

from __future__ import annotations

from dataclasses import asdict
from typing import Any

import chess

from ..engine import EngineLine, EngineService
from .knowledge import (
    OpeningProvider,
    TablebaseProvider,
    engine_agreement,
    get_opening_provider,
    get_tablebase_provider,
    opening_principles,
)
from .pipeline import AnalysisPipeline, _line
from .question_router import RoutedQuestion


TACTICAL_CAUSES = {
    "allows_mate", "loses_material", "hangs_piece", "walks_into_check_sequence",
    "allows_fork", "allows_pin", "allows_skewer", "misses_mate",
}
POSITIONAL_CAUSES = {
    "allows_pawn_break", "allows_passed_pawn", "worsens_mobility",
    "loses_open_file_or_rook_activity", "allows_opponent_activity",
}


def _parse_move(board: chess.Board, token: str) -> chess.Move:
    token = token.strip()
    try:
        move = chess.Move.from_uci(token)
        if move in board.legal_moves:
            return move
    except ValueError:
        pass
    try:
        move = board.parse_san(token)
    except ValueError as exc:
        raise ValueError(f"{token!r} is not a legal SAN or UCI move in this position") from exc
    if move not in board.legal_moves:
        raise ValueError(f"{token!r} is not legal in this position")
    return move


def _line_dict(line: EngineLine, board_turn: bool) -> dict[str, Any]:
    return asdict(_line(line, board_turn))


def _score_value(score: dict[str, Any]) -> int:
    if score.get("type") == "mate":
        mate = score.get("mate") or 0
        return 100_000 - abs(mate) if mate > 0 else -100_000 + abs(mate)
    return int(score.get("cp") or 0)


def _evidence_from(report: dict[str, Any]) -> list[str]:
    cause = report.get("validated_cause") or report.get("selected_cause") or {}
    return list(cause.get("evidence") or [])


class FollowUpWorkflows:
    def __init__(
        self,
        engine: EngineService,
        tablebase: TablebaseProvider | None = None,
        opening: OpeningProvider | None = None,
    ) -> None:
        self.engine = engine
        self.pipeline = AnalysisPipeline(engine)
        self.tablebase = tablebase or get_tablebase_provider()
        self.opening = opening or get_opening_provider()

    def why_move_bad(self, fen: str, move_played: str, depth: int, multipv: int) -> dict[str, Any]:
        board = chess.Board(fen)
        move = _parse_move(board, move_played)
        report = self.pipeline.analyse_move(fen, move.uci(), depth=depth, multipv=multipv)
        return report.to_dict()

    def why_best_move(self, fen: str, target: str | None, depth: int, multipv: int) -> dict[str, Any]:
        board = chess.Board(fen)
        analysis = self.engine.analyse_fen(fen, depth=depth, multipv=max(5, multipv))
        if not analysis.lines:
            raise ValueError("the position has no engine continuation")
        actual = analysis.lines[0]
        chosen = actual
        target_status = "engine_best"
        if target:
            target_move = _parse_move(board, target)
            chosen = next((line for line in analysis.lines if line.move == target_move.uci()), actual)
            if chosen.move != target_move.uci():
                candidate = self.pipeline.analyse_move(fen, target_move.uci(), depth=depth, multipv=multipv)
                return {
                    "question_type": "why_best_move",
                    "target_status": "not_in_top_candidates",
                    "requested_move": board.san(target_move),
                    "best_move": actual.san,
                    "best_move_purpose": candidate.to_dict()["validated_cause"],
                    "engine_lines": [_line_dict(line, board.turn) for line in analysis.lines],
                    "comparison_to_alternatives": [],
                    "confidence": .9,
                }
            target_status = "top_candidate" if chosen.rank > 1 else "engine_best"

        best_report = self.pipeline.analyse_move(fen, chosen.move, depth=depth, multipv=multipv)
        report_dict = best_report.to_dict()
        purpose = self._best_move_purpose(board, chosen, report_dict)
        best_value = _score_value(asdict(_line(actual, board.turn))["score"])
        alternatives = []
        for line in analysis.lines[1:5]:
            value = _score_value(asdict(_line(line, board.turn))["score"])
            alternatives.append({"move": line.san, "score": asdict(_line(line, board.turn))["score"], "gap_from_best_cp": max(0, best_value - value), "pv": line.pv_san[:6]})
        return {
            "question_type": "why_best_move", "target_status": target_status,
            "best_move": chosen.san, "engine_lines": [_line_dict(line, board.turn) for line in analysis.lines],
            "comparison_to_alternatives": alternatives, "best_move_purpose": purpose,
            "analysis_report": report_dict, "confidence": purpose["confidence"],
        }

    def _best_move_purpose(self, board: chess.Board, line: EngineLine, report: dict[str, Any]) -> dict[str, Any]:
        move = chess.Move.from_uci(line.move)
        piece = board.piece_at(move.from_square)
        destination = chess.square_name(move.to_square)
        if piece and piece.piece_type == chess.PAWN and destination in {"c4", "c5", "d4", "d5", "e4", "e5", "f4", "f5"}:
            return {"type": "challenge_center", "summary": f"{line.san} immediately challenges or occupies the center.", "evidence": [f"It is Stockfish's first choice in the top line: {' '.join(line.pv_san[:5])}."], "confidence": .7, "validated": True}
        return {"type": "improves_position", "summary": f"{line.san} preserves the engine's preferred position without a single concrete tactical point.", "evidence": [f"Main line: {' '.join(line.pv_san[:6])}."], "confidence": .45, "validated": False}

    def candidate_move(self, fen: str, candidate: str, depth: int, multipv: int) -> dict[str, Any]:
        board = chess.Board(fen)
        try:
            move = _parse_move(board, candidate)
        except ValueError as exc:
            return {
                "question_type": "why_not_candidate", "candidate_move": candidate,
                "candidate_uci": None, "best_move": None, "candidate_eval": None,
                "best_eval": None, "eval_loss_cp": 0, "classification": "illegal",
                "has_tactical_refutation": False, "refutation": [],
                "selected_cause": {"type": "illegal_move", "summary": str(exc), "evidence": [], "confidence": 1.0, "validated": True},
                "analysis_report": None, "confidence": 1.0,
            }
        report = self.pipeline.analyse_move(fen, move.uci(), depth=depth, multipv=max(5, multipv))
        data = report.to_dict()
        loss = report.eval_loss_cp
        playable = loss < 50 and report.classification == "ok"
        # Keep candidate quality separate from the explanation cause.
        quality = "playable" if playable else report.classification
        if report.best_move == report.played_move:
            quality = "good"
        # In a tablebase position, the candidate's exact outcome beats any
        # approximate engine wording ("why_candidate_endgame_move" enrichment).
        knowledge = dict(data.get("knowledge") or {})
        probe = self.tablebase.probe(fen)
        if probe.get("available"):
            knowledge["tablebase"] = probe
            outcome = self.tablebase.move_result(fen, move.uci())
            if outcome:
                knowledge["tablebase_candidate"] = outcome
        return {
            "question_type": "why_not_candidate", "candidate_move": report.played_move,
            "candidate_uci": move.uci(), "best_move": report.best_move,
            "candidate_eval": asdict(report.eval_after), "best_eval": asdict(report.eval_before),
            "eval_loss_cp": loss, "classification": quality,
            "has_tactical_refutation": report.validated_cause.type in TACTICAL_CAUSES,
            "refutation": report.played_refutation[:6], "selected_cause": asdict(report.validated_cause),
            "knowledge": knowledge,
            "analysis_report": data, "confidence": report.validated_cause.confidence,
        }

    def opponent_threat(self, fen: str, previous: dict[str, Any] | None, depth: int, multipv: int) -> dict[str, Any]:
        if previous and previous.get("top_lines_after_played_move"):
            lines = previous["top_lines_after_played_move"]
            cause = previous.get("validated_cause", {})
            move = lines[0]["move"] if lines else None
            evidence = list(cause.get("evidence") or [])
            if not evidence and lines:
                evidence = [f"Top continuation: {' '.join(lines[0].get('pv', [])[:6])}." ]
            main = {"move": move, "type": cause.get("type", "strongest_reply"), "summary": cause.get("summary", f"The main idea starts with {move}."), "evidence": evidence, "confidence": cause.get("confidence", .55)}
            return {"question_type": "opponent_threat", "main_threat": main, "other_threats": [], "reused_previous_report": True, "confidence": main["confidence"]}

        board = chess.Board(fen)
        # A null move is the deterministic version of "what if I do nothing?":
        # it hands the turn to the opponent without asking an LLM to imagine a threat.
        threat_board = board.copy(stack=False)
        if not threat_board.is_check():
            threat_board.push(chess.Move.null())
        analysis = self.engine.analyse_fen(threat_board.fen(), depth=depth, multipv=max(5, multipv))
        if not analysis.lines:
            raise ValueError("the position has no legal threat")
        threats = [self._threat_from_line(threat_board, line) for line in analysis.lines]
        forcing = [threat for threat in threats if threat["type"] in {"check", "capture", "promotion"}]
        main = (forcing or threats)[0]
        return {"question_type": "opponent_threat", "main_threat": main, "other_threats": [t for t in threats if t is not main][:2], "reused_previous_report": False, "confidence": main["confidence"]}

    def _threat_from_line(self, board: chess.Board, line: EngineLine) -> dict[str, Any]:
        move = chess.Move.from_uci(line.move)
        kind = "check" if board.gives_check(move) else "capture" if board.is_capture(move) else "promotion" if move.promotion else "central_pawn_break" if chess.square_name(move.to_square) in {"c4", "c5", "d4", "d5", "e4", "e5", "f4", "f5"} and board.piece_at(move.from_square).piece_type == chess.PAWN else "engine_plan"
        return {"move": line.san, "type": kind, "summary": f"The strongest idea starts with {line.san}.", "evidence": [f"Engine line: {' '.join(line.pv_san[:6])}."], "confidence": .9 if kind in {"check", "capture", "promotion"} else .62}

    def plan(self, fen: str, depth: int, multipv: int) -> dict[str, Any]:
        board = chess.Board(fen)
        analysis = self.engine.analyse_fen(fen, depth=depth, multipv=max(5, multipv))
        plans: dict[str, dict[str, Any]] = {}
        for line in analysis.lines:
            move = chess.Move.from_uci(line.move)
            piece = board.piece_at(move.from_square)
            destination = chess.square_name(move.to_square)
            if piece and piece.piece_type == chess.PAWN and destination in {"c4", "c5", "d4", "d5", "e4", "e5", "f4", "f5"}:
                theme, summary = "challenge_center", "Challenge or strengthen the center before the opponent settles it."
            elif piece and piece.piece_type in {chess.KNIGHT, chess.BISHOP} and chess.square_rank(move.from_square) in {0, 7}:
                theme, summary = "develop_piece", "Develop a minor piece and improve coordination."
            elif piece and piece.piece_type == chess.ROOK:
                theme, summary = "activate_rook", "Improve rook activity and file control."
            elif board.gives_check(move):
                theme, summary = "attack_king", "Use a forcing move against the king."
            elif board.is_capture(move):
                theme, summary = "resolve_tension", "Resolve the immediate tension under favorable conditions."
            else:
                theme, summary = "improve_piece", "Improve piece placement while keeping the position sound."
            plan = plans.setdefault(theme, {"theme": theme, "summary": summary, "candidate_moves": [], "evidence": []})
            plan["candidate_moves"].append(line.san)
            plan["evidence"].append(f"{line.san}: {' '.join(line.pv_san[:5])}")
        selected = list(plans.values())[:3]
        confidence = .78 if any(len(plan["candidate_moves"]) >= 2 for plan in selected) else .58
        return {"question_type": "plan_request", "plans": selected, "engine_candidates": [line.san for line in analysis.lines], "confidence": confidence}

    # -- knowledge-backed workflows --------------------------------------- #

    @staticmethod
    def _engine_verdict(line: EngineLine) -> str:
        """Approximate mover-POV verdict when no tablebase truth exists."""
        if line.mate is not None:
            return "winning by force" if line.mate > 0 else "losing by force"
        cp = line.score_cp or 0
        if cp >= 150:
            return "clearly better, likely winning"
        if cp >= 50:
            return "somewhat better"
        if cp > -50:
            return "roughly balanced"
        if cp > -150:
            return "somewhat worse"
        return "clearly worse, likely losing"

    def tablebase_status(self, fen: str, depth: int, multipv: int, question_type: str = "tablebase_status") -> dict[str, Any]:
        """Exact tablebase answer when possible; labelled Stockfish estimate otherwise."""
        board = chess.Board(fen)
        probe = self.tablebase.probe(fen)
        if probe.get("available"):
            analysis = self.engine.analyse_fen(fen, depth=depth, multipv=1)
            top = analysis.lines[0] if analysis.lines else None
            agreement = engine_agreement(probe, top.score_cp if top else None, top.mate if top else None)
            return {
                "question_type": question_type, "exact": True,
                "result": probe["result"], "dtz": probe["dtz"],
                "side_to_move": probe["side_to_move"],
                "best_moves": probe["best_moves"][:4],
                "engine_agreement": agreement,
                "knowledge": {"tablebase": probe},
                "confidence": 1.0,
            }
        analysis = self.engine.analyse_fen(fen, depth=depth, multipv=max(3, multipv))
        if not analysis.lines:
            raise ValueError("the position has no legal continuation")
        top = analysis.lines[0]
        return {
            "question_type": question_type, "exact": False,
            "verdict": self._engine_verdict(top),
            "engine_eval": asdict(_line(top, board.turn))["score"],
            "engine_lines": [_line_dict(line, board.turn) for line in analysis.lines[:3]],
            "knowledge": {"tablebase": probe},
            "confidence": .6,
        }

    def endgame_plan(self, fen: str, depth: int, multipv: int) -> dict[str, Any]:
        probe = self.tablebase.probe(fen)
        if probe.get("available"):
            return {
                "question_type": "endgame_plan", "exact": True,
                "result": probe["result"], "best_moves": probe["best_moves"][:4],
                "knowledge": {"tablebase": probe}, "confidence": 1.0,
            }
        report = self.plan(fen, depth, multipv)
        report["question_type"] = "endgame_plan"
        report["exact"] = False
        report["knowledge"] = {"tablebase": probe}
        return report

    def opening_status(
        self,
        fen: str,
        moves_san: list[str] | None,
        previous: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        """Opening name/book status from the provider, principles as fallback."""
        moves = [m for m in (moves_san or []) if isinstance(m, str)]
        match = self.opening.identify(moves, ply=len(moves) or None)
        board = chess.Board(fen)
        side = "white" if board.turn == chess.WHITE else "black"
        principles = opening_principles(fen, side=side, moves_san=moves or None)
        report: dict[str, Any] = {
            "question_type": "opening_question",
            "move_status": match.get("status") if match.get("available") else "unknown",
            "knowledge": {"opening": match, "opening_principles": principles},
            "confidence": .9 if match.get("available") else float((principles or {}).get("confidence", .4)),
        }
        if previous:
            cause = previous.get("validated_cause") or previous.get("selected_cause") or {}
            report["engine_context"] = {
                "classification": previous.get("classification"),
                "eval_loss_cp": previous.get("eval_loss_cp"),
                "cause_summary": cause.get("summary"),
            }
        return report


def show_evidence(previous: dict[str, Any]) -> dict[str, Any]:
    if previous.get("plans"):
        candidates = list(previous.get("engine_candidates") or [])[:5]
        plan = previous["plans"][0]
        return {"question_type": "evidence_request", "key_line": [], "turning_point": f"Engine-backed candidate moves: {', '.join(candidates)}. {plan.get('summary', '')}", "eval_change": None, "confidence": previous.get("confidence", .5)}
    if previous.get("best_move_purpose"):
        purpose = previous["best_move_purpose"]
        line = ((previous.get("analysis_report") or {}).get("best_line") or [])[:6]
        return {"question_type": "evidence_request", "key_line": line, "turning_point": purpose.get("summary"), "eval_change": None, "confidence": previous.get("confidence", purpose.get("confidence", .5))}
    line = [previous.get("played_move"), *(previous.get("played_refutation") or [])[:5]]
    if previous.get("candidate_move"):
        line = [previous.get("candidate_move"), *(previous.get("refutation") or [])[:5]]
    line = [move for move in line if move]
    cause = previous.get("validated_cause") or previous.get("selected_cause") or {}
    turning = cause.get("evidence", [cause.get("summary", "The first engine reply is the key moment.")])[0]
    return {"question_type": "evidence_request", "key_line": line, "turning_point": turning, "eval_change": {"before": previous.get("eval_before") or previous.get("best_eval"), "after": previous.get("eval_after") or previous.get("candidate_eval")}, "confidence": previous.get("confidence", cause.get("confidence", .4))}


def classify_cause_nature(previous: dict[str, Any]) -> dict[str, Any]:
    cause = previous.get("validated_cause") or previous.get("selected_cause") or {}
    kind = cause.get("type", "unclear_engine_preference")
    checks = any(item.get("kind") == "forcing_checks" for item in previous.get("consequences", []))
    if kind in TACTICAL_CAUSES:
        nature = "tactical"
    elif kind == "worsens_king_safety" and checks:
        nature = "mixed"
    elif kind in POSITIONAL_CAUSES or kind == "worsens_king_safety":
        nature = "positional"
    elif "endgame" in kind:
        nature = "endgame"
    else:
        nature = "unclear"
    return {"question_type": "tactical_or_positional", "nature": nature, "selected_cause": cause, "confidence": cause.get("confidence", .35)}


def simplify(previous: dict[str, Any], level: str = "beginner") -> dict[str, Any]:
    if previous.get("plans"):
        plan = previous["plans"][0]
        return {"question_type": "simpler_explanation", "level": level, "main_reason": plan.get("summary"), "better_move": (plan.get("candidate_moves") or [None])[0], "short_line": [], "evidence": list(plan.get("evidence") or [])[:1], "confidence": previous.get("confidence", .5)}
    if previous.get("selected_cause"):
        cause = previous["selected_cause"]
        return {"question_type": "simpler_explanation", "level": level, "main_reason": cause.get("summary"), "better_move": previous.get("best_move"), "short_line": [previous.get("candidate_move"), *(previous.get("refutation") or [])[:3]], "evidence": list(cause.get("evidence") or [])[:1], "confidence": previous.get("confidence", cause.get("confidence", .35))}
    cause = previous.get("validated_cause") or {}
    line = [previous.get("played_move"), *(previous.get("played_refutation") or [])[:3]]
    return {"question_type": "simpler_explanation", "level": level, "main_reason": cause.get("summary", "The engine preference is subtle."), "better_move": previous.get("best_move"), "short_line": [move for move in line if move], "evidence": list(cause.get("evidence") or [])[:1], "confidence": cause.get("confidence", .35)}
