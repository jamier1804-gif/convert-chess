from __future__ import annotations

from collections import Counter
from typing import Any, Optional

import chess

from .board import build_line_states, loose_pieces
from .board import PIECE_NAMES
from .report import Evidence, ReportLine
from .tactics import analyse_material_tactic


def detect_consequences(
    fen_after: str,
    refutation: list[str],
    after_mate: int | None,
    material_tactic: Optional[dict[str, Any]] = None,
) -> list[Evidence]:
    out: list[Evidence] = []
    if after_mate is not None and after_mate < 0:
        out.append(Evidence("forced_mate", f"The move allows forced mate in {abs(after_mate)}.", refutation[:6], refutation[0] if refutation else None, 1.0))
        return out
    states = build_line_states(fen_after, refutation)
    if len(states) < 2:
        return out
    mover_white = chess.Board(fen_after).turn == chess.BLACK
    # Stable-swing analysis: distinguishes a forcing trade from the actual
    # payoff, so a temporary capture is never called "the material gain".
    if material_tactic is None:
        material_tactic = analyse_material_tactic(fen_after, refutation)
    if material_tactic:
        details = [material_tactic["summary"]]
        if material_tactic["temporary_trade_sequence"]:
            details.append(
                f"{material_tactic['forcing_start']} only starts the sequence; "
                f"the payoff is {material_tactic['payoff_move']}."
            )
        out.append(Evidence(
            "material_loss",
            f"The forcing sequence wins the {material_tactic['lost_piece']} on {material_tactic['lost_square']}.",
            details,
            material_tactic["forcing_start"],
            0.95,
        ))
    fork = _detect_checking_fork(fen_after, refutation, mover_white)
    if fork:
        out.append(fork)
    checks = [s["move"] for s in states[1:] if s["check"]]
    if checks:
        out.append(Evidence("forcing_checks", "The reply uses a forcing check sequence.", checks, checks[0], min(0.9, 0.65 + len(checks) * 0.1)))
    after = chess.Board(fen_after)
    hanging = loose_pieces(after, mover_white)
    captured_squares = {s["to_square"] for s in states[1:] if s["capture"]}
    hit = [p for p in hanging if p["square"] in captured_squares]
    if hit:
        p = hit[0]
        out.append(Evidence("hanging_piece", f"The move leaves the {p['piece']} on {p['square']} loose.", ["It is undefended and captured in the engine line."], None, 0.98))
    return out


def _detect_checking_fork(
    fen_after: str,
    refutation: list[str],
    mover_white: bool,
) -> Optional[Evidence]:
    """Detect the common beginner concept: a checking fork wins a major piece."""
    if not refutation:
        return None
    board = chess.Board(fen_after)
    try:
        move = board.parse_san(refutation[0])
    except ValueError:
        return None
    if move not in board.legal_moves or not board.gives_check(move):
        return None
    san = board.san(move)
    board.push(move)
    attacker = board.piece_at(move.to_square)
    if attacker is None:
        return None

    targets = []
    for square in board.attacks(move.to_square):
        piece = board.piece_at(square)
        if piece is None or piece.color != mover_white:
            continue
        if piece.piece_type not in (chess.QUEEN, chess.ROOK):
            continue
        targets.append({
            "piece": PIECE_NAMES[piece.piece_type],
            "square": chess.square_name(square),
            "value": 2 if piece.piece_type == chess.QUEEN else 1,
        })
    if not targets:
        return None
    targets.sort(key=lambda item: (-item["value"], item["square"]))
    king_square = board.king(mover_white)
    if king_square is None:
        return None
    attacker_name = PIECE_NAMES[attacker.piece_type]
    target_bits = [f"{t['piece']} on {t['square']}" for t in targets[:2]]
    target_text = " and ".join(target_bits)
    fork_name = "royal fork" if any(t["piece"] == "queen" for t in targets) else "fork"
    summary = (
        f"{san} is a {fork_name}: the {attacker_name} checks the king on "
        f"{chess.square_name(king_square)} and attacks the {target_text}."
    )
    return Evidence(
        "royal_fork" if fork_name == "royal fork" else "fork",
        summary,
        [summary],
        san,
        0.97 if fork_name == "royal fork" else 0.9,
    )


def detect_multipv_themes(lines: list[ReportLine]) -> list[Evidence]:
    if not lines:
        return []
    first = Counter(line.pv[0] for line in lines if line.pv)
    out = []
    move, count = first.most_common(1)[0]
    if count >= 2:
        out.append(Evidence("repeated_reply", f"{move} is the top reply in {count}/{len(lines)} engine lines.", [f"Line {line.rank}: {' '.join(line.pv[:4])}" for line in lines if line.pv and line.pv[0] == move], move, count / len(lines)))
    pawn_moves = Counter()
    examples: dict[str, list[str]] = {}
    for line in lines:
        for ply, san in enumerate(line.pv[:3], 1):
            core = san.lstrip("...").rstrip("+#")
            if core and core[0] in "abcdefgh" and not core.startswith(("K", "Q", "R", "B", "N")):
                pawn_moves[core] += 1
                examples.setdefault(core, []).append(f"Line {line.rank}, ply {ply}: {san}")
                break
    if pawn_moves:
        pawn, count = pawn_moves.most_common(1)[0]
        if count >= 2:
            out.append(Evidence("pawn_break", f"The pawn move {pawn} recurs in {count}/{len(lines)} top lines.", examples[pawn], pawn, count / len(lines)))
    return out
