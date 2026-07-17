"""Grounded facts for an arbitrary position — the ONLY input the chat coach
may use to answer a question.

Where ``evidence.py`` builds a packet for a *classified mistake* (a played move
vs the engine's best), this module builds facts for *any* position the user is
looking at: the side to move, material, what the engine recommends, and what is
hanging. The chat LLM answers strictly within these facts, so it can never
invent a line or a tactic the engine didn't actually find.

Facts are derived from python-chess board truth + a pre-computed
``PositionAnalysis`` from the engine, so this module itself makes no engine
calls and is fully unit-testable.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Optional

import chess

from .evidence import (
    PIECE_NAME,
    PIECE_VALUE,
    _hanging_pieces,
    _higher_value_captures,
    _material,
    best_move_tactical_point,
)

if TYPE_CHECKING:  # pragma: no cover
    from .engine import EngineLine, PositionAnalysis


def _eval_text(score_cp: Optional[int], mate: Optional[int]) -> str:
    """Human-readable eval as WORDS, from the side-to-move's perspective.

    Deliberately number-free: the coach must never surface centipawns or
    plus/minus scores to the player, so even the internal facts sheet the LLM
    reads describes the evaluation qualitatively ("clearly better") rather than
    as "+3.36". Mates stay concrete because a mate-in-N is a plan, not jargon.
    """
    if mate is not None:
        if mate > 0:
            return f"the side to move has a forced checkmate in {mate}"
        if mate < 0:
            return f"the side to move is getting checkmated in {abs(mate)}"
        return "checkmate is on the board"
    if score_cp is None:
        return "unclear"
    magnitude = abs(score_cp)
    if magnitude < 30:
        return "the position is roughly equal"
    who = "the side to move" if score_cp > 0 else "the opponent"
    if magnitude < 90:
        return f"{who} is slightly better"
    if magnitude < 250:
        return f"{who} is clearly better"
    if magnitude < 600:
        return f"{who} is winning"
    return f"{who} is completely winning"


def _eval_swing_text(loss_cp: Optional[int]) -> str:
    """Qualitative size of the eval swing a move gave up, number-free.

    Mirrors ``_eval_text``'s no-numbers rule: the coach never surfaces
    "2.4 pawns" or centipawns, so the magnitude of a mistake is described in
    words ("a small slip", "a lot") rather than a figure.
    """
    if loss_cp is None:
        return "an unclear amount"
    magnitude = abs(loss_cp)
    if magnitude < 50:
        return "a small amount"
    if magnitude < 120:
        return "a meaningful amount"
    if magnitude < 300:
        return "a lot"
    if magnitude < 600:
        return "a decisive amount"
    return "almost everything"


def _line_dict(line: "EngineLine") -> dict:
    return {
        "san": line.san,
        "uci": line.move,
        "eval": {"cp": line.score_cp, "mate": line.mate},
        "eval_text": _eval_text(line.score_cp, line.mate),
        "pv_san": list(line.pv_san),
    }


def build_position_facts(
    fen: str,
    analysis: "PositionAnalysis",
    played_uci: Optional[str] = None,
) -> dict:
    """Assemble verified facts about ``fen``.

    ``analysis`` is the engine's MultiPV read of this exact position.
    ``played_uci`` (optional) is a move the user is asking about; when it is a
    legal move it is echoed back with its SAN so the coach can name it, but no
    claim is made about its quality here (the chat prompt forbids inventing one).
    """
    board = chess.Board(fen)
    white_mat, black_mat = _material(board)
    side = "white" if board.turn == chess.WHITE else "black"

    lines = [_line_dict(l) for l in analysis.lines]
    best = lines[0] if lines else None
    best_point = (
        best_move_tactical_point(fen, best["pv_san"]) if best else None
    )

    played: Optional[dict] = None
    if played_uci:
        try:
            mv = chess.Move.from_uci(played_uci)
            if mv in board.legal_moves:
                played = {
                    "san": board.san(mv),
                    "uci": played_uci,
                    "is_best": bool(best and best["uci"] == played_uci),
                }
        except (ValueError, AssertionError):
            played = None

    return {
        "fen": fen,
        "side_to_move": side,
        "in_check": board.is_check(),
        "is_checkmate": board.is_checkmate(),
        "is_stalemate": board.is_stalemate(),
        "material": {
            "white": white_mat,
            "black": black_mat,
            "diff": white_mat - black_mat,
        },
        "engine_best": best,
        "best_move_point": best_point,
        "engine_lines": lines,
        "hanging_white": _hanging_pieces(board, chess.WHITE),
        "hanging_black": _hanging_pieces(board, chess.BLACK),
        "winning_captures": _higher_value_captures(board),
        "played_move": played,
    }


_CLASS_READABLE = {
    "inaccuracy": "an inaccuracy",
    "mistake": "a mistake",
    "blunder": "a blunder",
    "missed_mate": "a missed forced mate",
    "allowed_mate": "a move that let the opponent force mate",
    "ok": "a reasonable move",
    "good": "a good move",
    "best": "the best move",
}


def build_played_move_analysis(move) -> dict:
    """Turn an ``AnalysedMove`` into a compact, chat-renderable facts block.

    This is what upgrades a "why was this bad?" answer from position generalities
    to the concrete verdict: the engine's classification of the move, how many
    pawns it cost, the move that was better, and the line that refutes it.
    """
    return {
        "san": move.san,
        "classification": move.classification,
        "is_best": move.is_best_move,
        "eval_loss_cp": move.eval_loss_cp,
        "better_move_san": move.best_move_san,
        "refutation_san": list(move.played_continuation_san),
    }


def render_facts_text(facts: dict) -> str:
    """Render facts as a compact bullet list for the chat prompt."""
    side = facts["side_to_move"]
    lines: list[str] = []
    lines.append(f"Side to move: {side}")
    if facts["is_checkmate"]:
        lines.append("The side to move is checkmated (game over).")
    elif facts["is_stalemate"]:
        lines.append("The position is stalemate (draw).")
    elif facts["in_check"]:
        lines.append("The side to move is in check.")

    mat = facts["material"]
    if mat["diff"] == 0:
        lines.append(f"Material is level ({mat['white']} vs {mat['black']}).")
    else:
        leader = "White" if mat["diff"] > 0 else "Black"
        lines.append(
            f"Material: White {mat['white']}, Black {mat['black']} "
            f"({leader} up {abs(mat['diff'])})."
        )

    best = facts["engine_best"]
    if best:
        lines.append(
            f"Engine best move: {best['san']} ({best['uci']}) — "
            f"after it, {best['eval_text']}."
        )
        if facts.get("best_move_point"):
            lines.append(facts["best_move_point"])
        if best["pv_san"]:
            lines.append("Engine main line: " + " ".join(best["pv_san"]))

    for other in facts["engine_lines"][1:]:
        lines.append(
            f"Alternative engine move: {other['san']} — after it, {other['eval_text']}."
        )

    for label, key in (("White", "hanging_white"), ("Black", "hanging_black")):
        for h in facts[key]:
            state = "undefended" if not h["defended"] else "attacked (can be won cheaply)"
            lines.append(
                f"{label}'s {h['piece']} on {h['square']} is {state}."
            )

    for cap in facts["winning_captures"][:4]:
        defended = " (but the target is defended)" if cap["target_defended"] else ""
        lines.append(
            f"{side.capitalize()} can play {cap['capture_san']} winning a "
            f"{cap['target_piece']}{defended}."
        )

    pma = facts.get("played_move_analysis")
    if pma:
        # The move under review, with the engine's actual verdict on it.
        if pma["is_best"] or pma["classification"] == "best":
            lines.append(
                f"The move played, {pma['san']}, IS the engine's top choice — a good move."
            )
        else:
            readable = _CLASS_READABLE.get(pma["classification"], pma["classification"])
            lines.append(f"The move played was {pma['san']}, which the engine rates as {readable}.")
            loss = pma["eval_loss_cp"]
            if loss >= 300:
                lines.append(
                    f"{pma['san']} gave back a large, likely decisive advantage "
                    f"compared with the best move."
                )
            elif loss >= 100:
                lines.append(
                    f"{pma['san']} gave back a clear advantage compared with the best move."
                )
            elif loss >= 30:
                lines.append(
                    f"{pma['san']} gave back a small edge compared with the best move."
                )
            if pma.get("better_move_san"):
                lines.append(f"The engine's better move was {pma['better_move_san']}.")
            if pma.get("refutation_san"):
                lines.append(
                    f"After {pma['san']}, the opponent's strongest reply is: "
                    + " ".join(pma["refutation_san"][:6])
                    + "."
                )
    else:
        # No move-quality analysis available — just name the move if one was asked about.
        played = facts["played_move"]
        if played:
            note = " (this IS the engine's top choice)" if played["is_best"] else ""
            lines.append(f"The move being asked about is {played['san']}{note}.")

    return "\n".join(f"- {l}" for l in lines)
