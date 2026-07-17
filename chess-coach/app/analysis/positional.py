"""Conservative positional facts, contrasts, and hypothesis validation."""

from __future__ import annotations

from collections import Counter
import re
from typing import Any

import chess

from .report import ReportLine, ValidatedCause

CENTRAL_BREAKS = {"c4", "c5", "d4", "d5", "e4", "e5", "f4", "f5"}
MOBILITY_PIECES = {
    chess.KNIGHT: "knights",
    chess.BISHOP: "bishops",
    chess.ROOK: "rooks",
    chess.QUEEN: "queen",
}


def _legal_moves_for(board: chess.Board, color: bool) -> list[chess.Move]:
    probe = board.copy(stack=False)
    probe.turn = color
    # A synthetic turn swap can leave the wrong king in check. In that rare
    # case pseudo-legal mobility is a safer heuristic than returning zero.
    try:
        return list(probe.legal_moves)
    except (AssertionError, ValueError):
        return list(probe.generate_pseudo_legal_moves())


def _passed_pawns(board: chess.Board, color: bool) -> list[dict[str, Any]]:
    enemy = not color
    direction = 1 if color else -1
    out = []
    for square in board.pieces(chess.PAWN, color):
        file = chess.square_file(square)
        rank = chess.square_rank(square)
        blocked = False
        for enemy_square in board.pieces(chess.PAWN, enemy):
            ef, er = chess.square_file(enemy_square), chess.square_rank(enemy_square)
            if abs(ef - file) <= 1 and (er - rank) * direction > 0:
                blocked = True
                break
        if blocked:
            continue
        protected = bool(board.attackers(color, square) & board.pieces(chess.PAWN, color))
        connected = any(
            abs(chess.square_file(other) - file) == 1
            and abs(chess.square_rank(other) - rank) <= 1
            for other in board.pieces(chess.PAWN, color)
            if other != square
        )
        advancement = rank if color else 7 - rank
        out.append({
            "square": chess.square_name(square),
            "protected": protected,
            "connected": connected,
            "advancement": advancement,
        })
    return sorted(out, key=lambda item: item["square"])


def _file_status(board: chess.Board, file: int, color: bool) -> str:
    own = bool(board.pieces(chess.PAWN, color) & chess.BB_FILES[file])
    enemy = bool(board.pieces(chess.PAWN, not color) & chess.BB_FILES[file])
    if not own and not enemy:
        return "open"
    if not own:
        return "semi-open"
    return "closed"


def _checks_available(board: chess.Board, color: bool) -> int:
    probe = board.copy(stack=False)
    probe.turn = color
    try:
        return sum(1 for move in probe.legal_moves if probe.gives_check(move))
    except (AssertionError, ValueError):
        return 0


def snapshot(board: chess.Board) -> dict[str, Any]:
    mobility: dict[str, Any] = {}
    passed: dict[str, Any] = {}
    king_safety: dict[str, Any] = {}
    rook_activity: dict[str, Any] = {}
    for color, side in ((chess.WHITE, "white"), (chess.BLACK, "black")):
        legal = _legal_moves_for(board, color)
        by_piece = {name: 0 for name in MOBILITY_PIECES.values()}
        for move in legal:
            piece = board.piece_at(move.from_square)
            if piece and piece.piece_type in MOBILITY_PIECES:
                by_piece[MOBILITY_PIECES[piece.piece_type]] += 1
        mobility[side] = {"total": len(legal), "pieces": by_piece}
        passed[side] = _passed_pawns(board, color)

        king = board.king(color)
        zone = set()
        if king is not None:
            zone = {king, *chess.SquareSet(chess.BB_KING_ATTACKS[king])}
        attackers = sum(
            1 for square, piece in board.piece_map().items()
            if piece.color != color and any(target in zone for target in board.attacks(square))
        )
        king_file = chess.square_file(king) if king is not None else 4
        nearby_files = [f for f in range(max(0, king_file - 1), min(7, king_file + 1) + 1)]
        open_near_king = [
            chess.FILE_NAMES[f]
            for f in nearby_files
            if _file_status(board, f, color) in {"open", "semi-open"}
        ]
        king_safety[side] = {
            "opponent_checks_available": _checks_available(board, not color),
            "attackers_near_king": attackers,
            "open_or_semi_open_files_near_king": open_near_king,
            "has_castling_rights": board.has_castling_rights(color),
        }

        rooks = []
        for square in board.pieces(chess.ROOK, color):
            status = _file_status(board, chess.square_file(square), color)
            if status != "closed":
                rooks.append({"square": chess.square_name(square), "file": chess.FILE_NAMES[chess.square_file(square)], "status": status})
        rook_activity[side] = {
            "active_rooks": rooks,
            "open_files": [chess.FILE_NAMES[f] for f in range(8) if _file_status(board, f, color) == "open"],
            "semi_open_files": [chess.FILE_NAMES[f] for f in range(8) if _file_status(board, f, color) == "semi-open"],
        }
    return {
        "fen": board.fen(),
        "mobility": mobility,
        "passed_pawns": passed,
        "king_safety": king_safety,
        "rook_activity": rook_activity,
    }


def _walk(fen: str, pv: list[str]) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    board = chess.Board(fen)
    snapshots = [snapshot(board)]
    breaks: list[dict[str, Any]] = []
    previous_open = set(snapshots[0]["rook_activity"]["white"]["open_files"])
    for ply, token in enumerate(pv, 1):
        try:
            move = chess.Move.from_uci(token) if re.fullmatch(r"[a-h][1-8][a-h][1-8][qrbn]?", token) else board.parse_san(token)
        except ValueError:
            break
        if move not in board.legal_moves:
            break
        san = board.san(move)
        piece = board.piece_at(move.from_square)
        destination = chess.square_name(move.to_square)
        mover = "white" if board.turn else "black"
        is_break = bool(piece and piece.piece_type == chess.PAWN and destination in CENTRAL_BREAKS)
        before = snapshots[-1]
        board.push(move)
        current = snapshot(board)
        snapshots.append(current)
        if is_break:
            current_open = set(current["rook_activity"]["white"]["open_files"])
            new_passers = _new_passers(before, current, mover)
            breaks.append({
                "move": san,
                "square": destination,
                "side": mover,
                "ply": ply,
                "opens_files": sorted(current_open - previous_open),
                "creates_passed_pawns": new_passers,
                "opponent_mobility_change": current["mobility"][_other(mover)]["total"] - before["mobility"][_other(mover)]["total"],
            })
        previous_open = set(current["rook_activity"]["white"]["open_files"])
    return snapshots, breaks


def _other(side: str) -> str:
    return "black" if side == "white" else "white"


def _new_passers(before: dict[str, Any], after: dict[str, Any], side: str) -> list[dict[str, Any]]:
    old = {p["square"] for p in before["passed_pawns"][side]}
    return [p for p in after["passed_pawns"][side] if p["square"] not in old]


def extract_positional_features(
    fen_before: str,
    played_move: str,
    played_pv: list[str],
    best_pv: list[str],
    mover: str,
) -> dict[str, Any]:
    played_snapshots, played_breaks = _walk(fen_before, [played_move, *played_pv])
    best_snapshots, best_breaks = _walk(fen_before, best_pv)
    played_final = played_snapshots[-1]
    best_final = best_snapshots[-1]
    opponent = _other(mover)
    base = played_snapshots[0]
    deltas: list[dict[str, Any]] = []

    played_mobility = played_final["mobility"][mover]["total"]
    best_mobility = best_final["mobility"][mover]["total"]
    if best_mobility - played_mobility >= 5:
        deltas.append({"type": "mobility_drop", "side": mover, "played": played_mobility, "best": best_mobility, "difference": best_mobility - played_mobility})

    new_played_passers = _new_passers(base, played_final, opponent)
    best_passer_squares = {p["square"] for p in best_final["passed_pawns"][opponent]}
    exclusive_passers = [p for p in new_played_passers if p["square"] not in best_passer_squares]
    if exclusive_passers:
        deltas.append({"type": "opponent_passed_pawn", "side": opponent, "pawns": exclusive_passers})

    pk = played_final["king_safety"][mover]
    bk = best_final["king_safety"][mover]
    if pk["opponent_checks_available"] > bk["opponent_checks_available"] or pk["attackers_near_king"] > bk["attackers_near_king"] or len(pk["open_or_semi_open_files_near_king"]) > len(bk["open_or_semi_open_files_near_king"]) or (not pk["has_castling_rights"] and bk["has_castling_rights"]):
        deltas.append({"type": "king_safety_deterioration", "side": mover, "played": pk, "best": bk})

    played_rooks = len(played_final["rook_activity"][opponent]["active_rooks"])
    best_rooks = len(best_final["rook_activity"][opponent]["active_rooks"])
    if played_rooks > best_rooks:
        deltas.append({"type": "opponent_rook_activity", "side": opponent, "played": played_rooks, "best": best_rooks})

    return {
        "played_line": {"snapshots": played_snapshots, "pawn_breaks": played_breaks, "checks_in_line": sum(1 for san in [played_move, *played_pv] if san.endswith(("+", "#"))), "final": played_final},
        "best_line": {"snapshots": best_snapshots, "pawn_breaks": best_breaks, "checks_in_line": sum(1 for san in best_pv if san.endswith(("+", "#"))), "final": best_final},
        "deltas": deltas,
    }


def _break_frequency(lines: list[ReportLine], side: str) -> Counter[str]:
    counts: Counter[str] = Counter()
    for line in lines:
        found = set()
        for index, san in enumerate(line.pv[:5]):
            if index % 2:
                continue
            core = san.rstrip("+#")
            if core.startswith(("K", "Q", "R", "B", "N", "O")):
                continue
            match = re.search(r"([c-f][4-5])(?:=[QRBN])?$", core)
            if match and match.group(1) in CENTRAL_BREAKS:
                found.add(match.group(1))
        counts.update(found)
    return counts


def validate_positional_causes(
    features: dict[str, Any],
    played_lines: list[ReportLine],
    best_reply_lines: list[ReportLine],
    mover: str,
    best_move: str | None,
    eval_loss_cp: int = 0,
) -> list[ValidatedCause]:
    opponent = _other(mover)
    causes: list[ValidatedCause] = []
    played_freq = _break_frequency(played_lines, opponent)
    best_freq = _break_frequency(best_reply_lines, opponent)
    for move, count in played_freq.most_common():
        if count < 2:
            continue
        best_count = best_freq[move]
        if best_count >= count:
            continue
        if eval_loss_cp < 30:
            continue
        confidence = min(.92, .62 + .08 * count + .04 * (count - best_count))
        evidence = [f"{move} appears in {count}/{len(played_lines)} top lines after the played move."]
        if best_move:
            evidence.append(f"After {best_move}, {move} appears in only {best_count}/{len(best_reply_lines)} comparable lines.")
        evidence.append(f"The played move gives up {eval_loss_cp} centipawns, supporting that this recurring break matters.")
        mobility = next((d for d in features["deltas"] if d["type"] == "mobility_drop"), None)
        if mobility:
            evidence.append(f"{mover.capitalize()} mobility is {mobility['played']} moves in the played line versus {mobility['best']} in the best line.")
        causes.append(ValidatedCause("allows_pawn_break", f"The played move allows {opponent.capitalize()}'s {move} central break.", evidence, confidence, True))

    passer = next((d for d in features["deltas"] if d["type"] == "opponent_passed_pawn"), None)
    if passer:
        important = [p for p in passer["pawns"] if p["protected"] or p["connected"] or p["advancement"] >= 4]
        if important:
            pawn = important[0]
            causes.append(ValidatedCause("allows_passed_pawn", f"The played line gives {opponent.capitalize()} a meaningful passed pawn on {pawn['square']}.", [f"The pawn is {'protected' if pawn['protected'] else 'advanced'} and does not appear in the best line."], .82 if pawn["protected"] else .72, True))

    mobility = next((d for d in features["deltas"] if d["type"] == "mobility_drop"), None)
    if mobility and (features["played_line"]["pawn_breaks"] or mobility["difference"] >= 8):
        causes.append(ValidatedCause("worsens_mobility", "The played line leaves the mover's pieces significantly more restricted.", [f"Legal mobility falls to {mobility['played']} versus {mobility['best']} in the best line."], min(.86, .55 + mobility["difference"] / 40), True))

    king = next((d for d in features["deltas"] if d["type"] == "king_safety_deterioration"), None)
    if king:
        evidence = [f"Opponent checks available: {king['played']['opponent_checks_available']} versus {king['best']['opponent_checks_available']} in the best line.", f"Attackers near the king: {king['played']['attackers_near_king']} versus {king['best']['attackers_near_king']}." ]
        causes.append(ValidatedCause("worsens_king_safety", "The played line gives the opponent more access to the king.", evidence, .68, True))

    rook = next((d for d in features["deltas"] if d["type"] == "opponent_rook_activity"), None)
    if rook:
        causes.append(ValidatedCause("loses_open_file_or_rook_activity", "The played line gives the opponent more rook activity on open or semi-open files.", [f"Active opposing rooks: {rook['played']} versus {rook['best']} in the best line."], .64, True))
    return causes


def compare_played_to_best(features: dict[str, Any], causes: list[ValidatedCause], best_move: str | None) -> dict[str, Any]:
    priority = {"allows_pawn_break": 1, "allows_passed_pawn": 2, "worsens_king_safety": 3, "worsens_mobility": 4, "loses_open_file_or_rook_activity": 5}
    cause = min(causes, key=lambda item: priority.get(item.type, 99), default=None)
    if cause is None:
        return {"pattern": "unclear_engine_preference", "bad_move_allows": None, "best_move_prevents": None, "played_line_result": "No concrete positional difference validated.", "best_line_result": "The engine retains a subtle preference.", "best_move_role": "unclear", "confidence": .35, "evidence": []}
    pattern = {
        "allows_pawn_break": "bad_move_allows_best_move_prevents",
        "allows_passed_pawn": "bad_move_allows_best_move_prevents",
        "worsens_king_safety": "bad_move_allows_king_attack",
        "worsens_mobility": "bad_move_passive_best_move_active",
        "loses_open_file_or_rook_activity": "bad_move_passive_best_move_active",
    }[cause.type]
    role = "prophylactic" if cause.type in {"allows_pawn_break", "allows_passed_pawn"} else "defensive" if cause.type == "worsens_king_safety" else "active"
    return {
        "pattern": pattern,
        "bad_move_allows": cause.summary,
        "best_move_prevents": f"{best_move} avoids or reduces this effect" if best_move else None,
        "played_line_result": cause.summary,
        "best_line_result": f"The best line keeps the position healthier with {best_move}." if best_move else "The best line avoids the feature.",
        "best_move_role": role,
        "confidence": cause.confidence,
        "evidence": cause.evidence,
    }
