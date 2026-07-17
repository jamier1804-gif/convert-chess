from __future__ import annotations

import hashlib

import chess

from ..engine import EngineLine, EngineService
from ..game_analysis import analyse_single_move
from .board import build_line_states, loose_pieces
from .knowledge import build_move_knowledge
from .detectors import detect_consequences, detect_multipv_themes
from .tactics import analyse_best_move_prevention, analyse_material_tactic
from .positional import (
    compare_played_to_best,
    extract_positional_features,
    validate_positional_causes,
)
from .report import AnalysisReport, NormalizedScore, ReportLine, ValidatedCause
from .thinking_error import classify_thinking_error, compute_severity


def _score(cp: int | None, mate: int | None, perspective: str) -> NormalizedScore:
    if mate is not None:
        raw = f"#{mate}" if mate > 0 else f"-#{abs(mate)}"
        return NormalizedScore(raw, "mate", None, mate, perspective)  # type: ignore[arg-type]
    value = cp or 0
    return NormalizedScore(f"{value / 100:+.2f}", "cp", value, None, perspective)  # type: ignore[arg-type]


def _captured_piece_name(fen_before: str, played_uci: str) -> str | None:
    """Name of the piece the played move captured, if any."""
    from .board import PIECE_NAMES

    board = chess.Board(fen_before)
    move = chess.Move.from_uci(played_uci)
    captured = board.piece_at(move.to_square)
    if captured is not None:
        return PIECE_NAMES.get(captured.piece_type)
    return "pawn" if board.is_en_passant(move) else None


def _line(line: EngineLine, board_turn: bool) -> ReportLine:
    perspective = "white" if board_turn else "black"
    return ReportLine(line.rank, line.san, _score(line.score_cp, line.mate, perspective), line.pv_san)


class AnalysisPipeline:
    def __init__(self, engine: EngineService) -> None:
        self.engine = engine

    def analyse_move(self, fen_before: str, played_uci: str, *, depth: int = 16, multipv: int = 5, question: str | None = None, mover: str = "user") -> AnalysisReport:
        move = analyse_single_move(fen_before, played_uci, self.engine, depth=depth, multipv=multipv)
        after = self.engine.analyse_fen(move.fen_after, depth=depth, multipv=multipv)
        board_after = chess.Board(move.fen_after)
        top_after = [_line(line, board_after.turn) for line in after.lines]
        best_reply_lines: list[ReportLine] = []
        if move.best_move_uci:
            best_board = chess.Board(fen_before)
            best = chess.Move.from_uci(move.best_move_uci)
            if best in best_board.legal_moves:
                best_board.push(best)
                best_after = self.engine.analyse_fen(
                    best_board.fen(), depth=depth, multipv=multipv
                )
                best_reply_lines = [
                    _line(line, best_board.turn) for line in best_after.lines
                ]
        material_tactic = analyse_material_tactic(
            move.fen_after,
            move.played_continuation_san,
            played_capture=_captured_piece_name(fen_before, played_uci),
            fen_before=fen_before,
            played_uci=played_uci,
        )
        consequences = detect_consequences(move.fen_after, move.played_continuation_san, move.eval_after.mate, material_tactic)
        best_move_prevention = None
        if material_tactic and move.best_move_san:
            best_move_prevention = analyse_best_move_prevention(
                fen_before, move.san, move.best_move_san, material_tactic
            )
        themes = detect_multipv_themes(top_after)
        side = move.side
        report_id = "analysis_" + hashlib.sha256(f"{fen_before}|{played_uci}|{depth}|{multipv}".encode()).hexdigest()[:12]
        played_states = build_line_states(move.fen_after, move.played_continuation_san[:5])
        best_states = build_line_states(fen_before, move.lines_before[0].pv_san[:6] if move.lines_before else [])
        feature_deltas = {
            "played_line": {
                "mobility_before": played_states[0]["legal_moves"] if played_states else 0,
                "mobility_final": played_states[-1]["legal_moves"] if played_states else 0,
                "loose_pieces_after_move": loose_pieces(board_after, not board_after.turn),
            },
            "best_line": {"mobility_final": best_states[-1]["legal_moves"] if best_states else 0},
        }
        positional_features = extract_positional_features(
            fen_before,
            move.san,
            move.played_continuation_san,
            move.lines_before[0].pv_san if move.lines_before else [],
            side,
        )
        positional_causes = validate_positional_causes(
            positional_features,
            top_after,
            best_reply_lines,
            side,
            move.best_move_san,
            move.eval_loss_cp,
        )
        contrast = compare_played_to_best(
            positional_features, positional_causes, move.best_move_san
        )
        cause = self._select_cause(consequences, themes, positional_causes)
        confidence = "high" if cause.confidence >= .8 else "medium" if cause.confidence >= .55 else "low"
        before_score = _score(move.eval_before.cp, move.eval_before.mate, side)
        after_score = _score(move.eval_after.cp, move.eval_after.mate, side)
        played_move_obj = chess.Move.from_uci(played_uci)
        self_capture_onto_lost_square = bool(
            material_tactic
            and material_tactic.get("payoff_ply") == 1
            and material_tactic.get("lost_square") == chess.square_name(played_move_obj.to_square)
        )
        thinking_error = classify_thinking_error(
            validated_cause=cause,
            material_tactic=material_tactic,
            played_is_capture=chess.Board(fen_before).is_capture(played_move_obj),
            classification=move.classification,
            played_refutation=move.played_continuation_san,
            positional_causes=positional_causes,
            self_capture_onto_lost_square=self_capture_onto_lost_square,
        )
        severity = compute_severity(
            thinking_error=thinking_error,
            played_refutation=move.played_continuation_san,
            eval_before_cp=move.eval_before.cp,
            eval_before_mate=move.eval_before.mate,
        )
        return AnalysisReport(
            id=report_id, fen_before=fen_before, fen_after=move.fen_after,
            played_move=move.san, played_uci=played_uci, side=side, question=question or f"Why was {move.san} bad?",
            question_type="why_move_bad", depth=depth, multipv=multipv,
            eval_before=before_score, eval_after=after_score, eval_loss_cp=move.eval_loss_cp,
            classification=move.classification, best_move=move.best_move_san,
            best_line=move.lines_before[0].pv_san if move.lines_before else [],
            played_refutation=move.played_continuation_san, top_lines_after_played_move=top_after,
            consequences=consequences, themes=themes, feature_deltas=feature_deltas,
            positional_features=positional_features, contrast=contrast,
            validated_positional_causes=positional_causes,
            candidate_causes=[cause], validated_cause=cause, confidence=confidence,
            knowledge=build_move_knowledge(fen_before, side),
            material_tactic=material_tactic,
            best_move_prevention=best_move_prevention,
            mover=mover if mover in ("user", "opponent") else "user",
            thinking_error=thinking_error,
            severity=severity,
        )

    @staticmethod
    def _select_cause(consequences, themes, positional_causes) -> ValidatedCause:
        mapping = {"forced_mate": "allows_mate", "royal_fork": "allows_fork", "fork": "allows_fork", "material_loss": "loses_material", "hanging_piece": "hangs_piece", "pawn_break": "allows_pawn_break", "repeated_reply": "allows_opponent_activity", "forcing_checks": "walks_into_check_sequence"}
        consequence_priority = {
            "forced_mate": 1,
            "royal_fork": 2,
            "fork": 3,
            "material_loss": 4,
            "forcing_checks": 5,
            "hanging_piece": 6,
        }
        concrete = sorted(
            [item for item in consequences if item.kind in consequence_priority],
            key=lambda item: (consequence_priority[item.kind], -item.confidence),
        )
        if concrete:
            item = concrete[0]
            return ValidatedCause(mapping[item.kind], item.summary, item.details, item.confidence, item.confidence >= .55)

        positional_priority = {
            "allows_pawn_break": 6,
            "allows_passed_pawn": 7,
            "worsens_king_safety": 8,
            "worsens_mobility": 9,
            "loses_open_file_or_rook_activity": 10,
        }
        if positional_causes:
            return min(
                positional_causes,
                key=lambda cause: (positional_priority.get(cause.type, 99), -cause.confidence),
            )
        # Wording matters: this string is quoted verbatim by follow-up prose, so
        # it must not contain the bare word "mate" (validators reject it) and it
        # must hedge ("subtle") to pass the low-confidence uncertainty gate.
        return ValidatedCause("unclear_engine_preference", "This appears to be a subtle positional engine preference rather than a concrete tactic.", ["No forcing sequence, material loss, repeated theme, or positional feature validated strongly; the preference looks subtle."], .35, False)
