"""Stable material-swing analysis for material-loss tactics.

The old material_loss detector called the FIRST capture in the refutation "the
material payoff". That is wrong whenever the first capture is only a forcing
trade: in ``Qe7 Nxf6+ Qxf6 Rxd7`` the real payoff is Rxd7 — Nxf6+ merely
deflects the defender. This module replays the refutation on a real board,
tracks the material balance after every ply, and separates the forcing start
from the stable material win. Everything here is deterministic board math; no
engine calls and no LLM.

Vocabulary ("mover" = the player who played the move being explained; the
refutation starts with the opponent's reply):

* forcing_start   — the opponent's first capture/check in the sequence.
* payoff_move     — the opponent capture where the material swing becomes
                    stable (never recovered within the line).
* temporary_trade_sequence — moves between forcing start and payoff whose
                    material effect nets out (a forcing trade), else [].
"""

from __future__ import annotations

from typing import Any, Optional

import chess

from .board import PIECE_NAMES, PIECE_VALUES

# Conservative mechanism labels. Only emitted when the board state proves them;
# "forcing_trade_then_capture" is the safe default for trade-then-win shapes.
MECHANISM_LABELS = {
    "loose_piece",
    "undefended_piece",
    "deflection",
    "overloaded_defender",
    "fork",
    "forced_arrival_then_capture",
    "forcing_trade_then_capture",
    "removes_defender",
    "wins_piece_after_check",
    "abandoned_defense",
}

# Odd nets fall back to plain "material" — counting in points is engine
# jargon the coach must never speak.
_GAIN_NAMES = {1: "a pawn", 2: "the exchange", 3: "a minor piece", 5: "a rook", 9: "a queen"}

_VALUE_BY_NAME = {name: PIECE_VALUES[piece_type] for piece_type, name in PIECE_NAMES.items()}


def _material_balance(board: chess.Board, white: bool) -> int:
    total = 0
    for piece_type, value in PIECE_VALUES.items():
        total += value * (len(board.pieces(piece_type, white)) - len(board.pieces(piece_type, not white)))
    return total


def _net_gain_name(points: int) -> str:
    return _GAIN_NAMES.get(points, "material")


def _attack_line(frm: int, to: int) -> str:
    """Human name for the line a slider attacks along ('' for knight jumps)."""
    if chess.square_file(frm) == chess.square_file(to):
        return f" down the {chr(ord('a') + chess.square_file(frm))}-file"
    if chess.square_rank(frm) == chess.square_rank(to):
        return f" along the {chess.square_rank(frm) + 1}th rank".replace("1th", "1st").replace("2th", "2nd").replace("3th", "3rd")
    df = abs(chess.square_file(frm) - chess.square_file(to))
    dr = abs(chess.square_rank(frm) - chess.square_rank(to))
    if df == dr and df > 1:
        return " along the diagonal"
    return ""


def _attackers_of(board: chess.Board, square: int, color: bool) -> list[dict[str, str]]:
    """Named attackers of ``square`` (most valuable first, max 2)."""
    out = []
    for sq in board.attackers(color, square):
        piece = board.piece_at(sq)
        if piece is None:
            continue
        out.append({
            "piece": PIECE_NAMES.get(piece.piece_type, "piece"),
            "square": chess.square_name(sq),
            "line": _attack_line(sq, square).strip(),
            "_v": PIECE_VALUES.get(piece.piece_type, 0),
        })
    out.sort(key=lambda a: -a["_v"])
    for a in out:
        a.pop("_v")
    return out[:2]


def _has_legal_recapture(board: chess.Board, square: int) -> bool:
    """Can the side to move legally capture on ``square`` right now?"""
    return any(
        move.to_square == square and board.is_capture(move)
        for move in board.legal_moves
    )


def _replay(fen_after: str, refutation: list[str], max_plies: int) -> list[dict[str, Any]]:
    """Per-ply records for the refutation line; stops at the first illegal SAN."""
    board = chess.Board(fen_after)
    mover_white = board.turn == chess.BLACK  # mover just moved to reach fen_after
    records: list[dict[str, Any]] = []
    for ply, san in enumerate(refutation[:max_plies], 1):
        try:
            move = board.parse_san(san)
        except ValueError:
            break
        board_before = board.copy(stack=False)
        captured = board.piece_at(move.to_square)
        captured_name = (
            PIECE_NAMES.get(captured.piece_type) if captured
            else ("pawn" if board.is_en_passant(move) else None)
        )
        record = {
            "ply": ply,
            "san": board.san(move),
            "opponent_move": ply % 2 == 1,  # refutation starts with the opponent
            "capture": board.is_capture(move),
            "captured_piece": captured_name,
            "check": board.gives_check(move),
            "from_square": move.from_square,
            "to_square": move.to_square,
            "board_before": board_before,
        }
        board.push(move)
        record["delta"] = _material_balance(board, mover_white)
        record["board_after"] = board.copy(stack=False)
        records.append(record)
    if records:
        base = _material_balance(chess.Board(fen_after), mover_white)
        for record in records:
            record["delta"] -= base
    return records


def analyse_material_tactic(
    fen_after: str,
    refutation: list[str],
    max_plies: int = 8,
    played_capture: Optional[str] = None,
    fen_before: Optional[str] = None,
    played_uci: Optional[str] = None,
) -> Optional[dict[str, Any]]:
    """Structured description of a stable material win in the refutation.

    ``played_capture`` names the piece the analysed move itself captured (the
    caller knows fen_before; this module only sees the aftermath) so templates
    can frame "grab a piece, lose a bigger one" as the bad trade it is.

    Returns None when the line contains no stable material loss for the mover
    (including when the only swing is a temporary capture that gets recaptured,
    or when the line ends mid-exchange with a recapture still available).
    """
    records = _replay(fen_after, refutation, max_plies)
    if not records:
        return None

    deltas = [r["delta"] for r in records]
    stable_end = len(records)
    # Guard: a line ending on an opponent capture with a legal recapture
    # available is mid-exchange; judge stability at the previous ply instead.
    last = records[-1]
    if last["opponent_move"] and last["capture"] and _has_legal_recapture(
        last["board_after"], last["to_square"]
    ):
        stable_end -= 1
    if stable_end < 1:
        return None
    stable_net = deltas[stable_end - 1]
    if stable_net >= 0:
        return None

    # Payoff candidates: opponent captures whose material is never fully
    # restored within the line. A later small recovery (grabbing a pawn as
    # compensation) must not disqualify the real payoff, so we compare against
    # the balance just before the capture, not against the final net.
    candidates = []
    for idx in range(stable_end):
        record = records[idx]
        if not (record["opponent_move"] and record["capture"] and record["captured_piece"]):
            continue
        before = deltas[idx - 1] if idx > 0 else 0
        if max(deltas[idx:stable_end]) >= before:
            continue
        # A capture on a square the mover can still legally recapture on is
        # only narratable when the line RESOLVES it (the recapture actually
        # follows — the trade/deflection shapes). If the engine declines the
        # recapture for reasons of its own (zwischenzug, deeper tactics), we
        # cannot honestly call the piece "hanging" — skip it.
        if _has_legal_recapture(record["board_after"], record["to_square"]):
            nxt = records[idx + 1] if idx + 1 < len(records) else None
            resolves = (
                nxt is not None
                and not nxt["opponent_move"]
                and nxt["capture"]
                and nxt["to_square"] == record["to_square"]
            )
            if not resolves:
                continue
        candidates.append(record)
    if not candidates:
        return None
    # The earliest capture of a real piece is the story ("Bxc3 wins the
    # knight"); later extra material (an exchange, more pawns) is consequence,
    # not cause. Only when nothing piece-sized falls do we headline the most
    # valuable scrap.
    piece_falls = [c for c in candidates if _VALUE_BY_NAME.get(c["captured_piece"], 0) >= 3]
    payoff = piece_falls[0] if piece_falls else max(
        candidates, key=lambda r: (_VALUE_BY_NAME.get(r["captured_piece"], 0), -r["ply"])
    )

    forcing_start = next(
        (
            r for r in records[: payoff["ply"]]
            if r["opponent_move"] and (r["capture"] or r["check"])
        ),
        payoff,
    )
    # The story must be forcing from the very first reply. Quiet preparation
    # moves before the first capture/check (g6, then Rxf7 three plies later)
    # mean the material falls to slow pressure, not to a tactic — narrating it
    # as "the piece is hanging, just take it" would be plain wrong.
    if forcing_start["ply"] != 1:
        return None

    # A "forcing trade": the moves between the forcing start and the payoff
    # netted out (material recovered before the payoff landed).
    trade: list[str] = []
    if forcing_start["ply"] < payoff["ply"] and deltas[payoff["ply"] - 2] > stable_net:
        trade = [r["san"] for r in records[forcing_start["ply"] - 1 : payoff["ply"] - 1]]

    board_after = chess.Board(fen_after)
    mover_white = board_after.turn == chess.BLACK
    lost_square = payoff["to_square"]
    lost_square_name = chess.square_name(lost_square)
    lost_piece = payoff["captured_piece"]
    winner = "White" if not mover_white else "Black"
    payoff_value = _VALUE_BY_NAME.get(lost_piece, 0)

    # The narrated piece usually must be standing on the payoff square RIGHT
    # NOW. In fork/recapture shapes (…Rc8, Nc7+ Rxc7, Qxc7) the lost piece
    # only arrives on the square mid-line. That is still a real tactic, but it
    # must be narrated as "the line forces your rook onto c7, then Qxc7 wins
    # it" — never as "your rook on c7 is loose" in the starting position.
    #
    # ``arrival`` is the mover's last move onto the payoff square before the
    # opponent captures it. If no such move exists, the payoff square mismatch
    # is not safely narratable.
    piece_now = board_after.piece_at(lost_square)
    piece_on_square_at_start = (
        piece_now is not None
        and piece_now.color == mover_white
        and PIECE_NAMES.get(piece_now.piece_type) == lost_piece
    )
    arrival = None
    if not piece_on_square_at_start:
        for record in reversed(records[: payoff["ply"] - 1]):
            if record["opponent_move"] or record["to_square"] != lost_square:
                continue
            arrived = record["board_after"].piece_at(lost_square)
            if (
                arrived is not None
                and arrived.color == mover_white
                and PIECE_NAMES.get(arrived.piece_type) == lost_piece
            ):
                arrival = record
                break
    if not piece_on_square_at_start and arrival is None:
        return None

    geometry_board = board_after if piece_on_square_at_start else payoff["board_before"]

    mechanisms = _mechanisms(
        geometry_board, mover_white, records, forcing_start, payoff, trade
    )
    if arrival is not None:
        mechanisms.add("forced_arrival_then_capture")
        # Do not label a mid-line arrival as "loose" or "undefended"; those
        # words read as current-position claims to users looking at ply zero.
        mechanisms.discard("loose_piece")
        mechanisms.discard("undefended_piece")
    attacked_by = _attackers_of(geometry_board, lost_square, not mover_white)
    defender_count = len(geometry_board.attackers(mover_white, lost_square))

    # Did the analysed move itself walk away from defending the lost piece?
    # (Queen guarded the c3 knight; Qf4 abandoned it.) This is only a
    # current-position claim; skip it when the target piece is created later.
    abandoned_by: Optional[str] = None
    if piece_on_square_at_start and fen_before and played_uci:
        try:
            board_prev = chess.Board(fen_before)
            move = chess.Move.from_uci(played_uci)
            piece = board_prev.piece_at(move.from_square)
            if (
                piece is not None
                and move.from_square in board_prev.attackers(mover_white, lost_square)
                and lost_square not in board_after.attacks(move.to_square)
            ):
                mechanisms.add("abandoned_defense")
                abandoned_by = PIECE_NAMES.get(piece.piece_type)
        except ValueError:
            pass

    if trade:
        recapture = records[forcing_start["ply"]]  # the mover's reply in the trade
        dots = "..." if mover_white is False else ""
        if arrival is not None:
            summary = (
                f"{winner} forces {arrival['san']}, then wins the "
                f"{lost_piece} on {lost_square_name}."
            )
        else:
            summary = (
                f"{winner} first forces {dots}{recapture['san']}, "
                f"then wins the {lost_piece} on {lost_square_name}."
            )
    elif arrival is not None:
        summary = (
            f"{winner} forces {arrival['san']}, then wins the "
            f"{lost_piece} on {lost_square_name}."
        )
    else:
        summary = f"{winner} wins the {lost_piece} on {lost_square_name} with {payoff['san']}."

    return {
        "forcing_start": forcing_start["san"],
        "payoff_move": payoff["san"],
        "lost_piece": lost_piece,
        "lost_square": lost_square_name,
        "lost_piece_on_square_at_start": piece_on_square_at_start,
        "arrival_move": arrival["san"] if arrival else None,
        "arrival_ply": arrival["ply"] if arrival else None,
        "arrival_from": chess.square_name(arrival["from_square"]) if arrival else None,
        "arrival_to": chess.square_name(arrival["to_square"]) if arrival else None,
        "temporary_trade_sequence": trade,
        # Named from the payoff capture — the story ends there. Whatever the
        # engine's best-play line concedes afterwards is damage control the
        # student never chose; more_falls_after records that it exists.
        "net_material_gain": _net_gain_name(payoff_value if payoff_value > 0 else -stable_net),
        "more_falls_after": stable_net < -payoff_value,
        "payoff_ply": payoff["ply"],
        "played_capture": played_capture,
        "abandoned_by": abandoned_by,
        "attacked_by": attacked_by,
        "attacker_count": len(attacked_by),
        "defender_count": defender_count,
        "mechanisms": sorted(mechanisms),
        "summary": summary,
    }

def _mechanisms(
    board_after: chess.Board,
    mover_white: bool,
    records: list[dict],
    forcing_start: dict,
    payoff: dict,
    trade: list[str],
) -> set[str]:
    mechanisms: set[str] = set()
    lost_square = payoff["to_square"]
    if trade:
        mechanisms.add("forcing_trade_then_capture")
    if forcing_start["check"]:
        mechanisms.add("wins_piece_after_check")

    defenders = board_after.attackers(mover_white, lost_square)
    attackers = board_after.attackers(not mover_white, lost_square)
    piece_on_square = board_after.piece_at(lost_square)
    piece_is_movers = (
        piece_on_square is not None
        and piece_on_square.color == mover_white
        and PIECE_NAMES.get(piece_on_square.piece_type) == payoff["captured_piece"]
    )
    if piece_is_movers:
        if not defenders:
            mechanisms.add("undefended_piece")
        elif len(attackers) > len(defenders):
            mechanisms.add("loose_piece")

    # Deflection: the mover's recapture inside the trade was made by a piece
    # that had been defending the eventually-lost square.
    if trade and forcing_start["ply"] < len(records):
        recapture = records[forcing_start["ply"]]
        if not recapture["opponent_move"] and recapture["from_square"] in defenders:
            mechanisms.add("deflection")
            if len(defenders) == 1 or defenders == {recapture["from_square"]}:
                mechanisms.add("overloaded_defender")
    # Removing a defender: the forcing capture took a piece that guarded the
    # eventually-lost square.
    if forcing_start["capture"] and forcing_start["to_square"] in defenders:
        mechanisms.add("removes_defender")
    # Fork: the same opponent piece delivers the forcing check and then makes
    # the payoff capture, having attacked the lost square when it checked.
    if (
        forcing_start["check"]
        and forcing_start is not payoff
        and payoff["from_square"] == forcing_start["to_square"]
        and lost_square in forcing_start["board_after"].attacks(forcing_start["to_square"])
    ):
        mechanisms.add("fork")
    return mechanisms & MECHANISM_LABELS


def analyse_best_move_prevention(
    fen_before: str,
    played_san: str,
    best_san: Optional[str],
    tactic: dict[str, Any],
) -> Optional[dict[str, Any]]:
    """How the best move sidesteps the material tactic, when provable.

    Priority: moving the vulnerable piece > adding/keeping a real defender >
    making the forcing start illegal > generic "avoids the sequence". Types
    the board can't prove fall through to the generic answer rather than
    guessing.
    """
    if not best_san or not tactic:
        return None
    board = chess.Board(fen_before)
    mover = board.turn
    try:
        played = board.parse_san(played_san)
        best = board.parse_san(best_san)
    except ValueError:
        return None
    lost_square = chess.parse_square(tactic["lost_square"])
    target = {"target_piece": tactic["lost_piece"], "target_square": tactic["lost_square"]}

    def result(kind: str, summary: str) -> dict[str, Any]:
        return {"type": kind, "best_move": best_san, **target, "summary": summary}

    if tactic.get("lost_piece_on_square_at_start") is False:
        after_best = board.copy()
        after_best.push(best)
        try:
            after_best.parse_san(tactic["forcing_start"])
        except ValueError:
            return result(
                "prevents_forcing_start",
                f"{best_san} stops {tactic['forcing_start']} from working.",
            )
        return result(
            "avoids_forcing_sequence",
            f"{best_san} avoids the forcing sequence.",
        )

    if best.from_square == lost_square:
        return result(
            "moves_vulnerable_piece",
            f"{best_san} moves the {tactic['lost_piece']} off {tactic['lost_square']} before it can be won.",
        )

    after_best = board.copy()
    after_best.push(best)
    after_played = board.copy()
    after_played.push(played)

    piece_still_there = (
        after_best.piece_at(lost_square) is not None
        and after_best.piece_at(lost_square).color == mover
    )
    if piece_still_there:
        defenders_best = after_best.attackers(mover, lost_square)
        defenders_played = after_played.attackers(mover, lost_square)
        direct = best.to_square in defenders_best
        if len(defenders_best) > len(defenders_played) and direct:
            return result(
                "defends_lost_piece",
                f"{best_san} keeps the {tactic['lost_piece']} on {tactic['lost_square']} protected.",
            )
        # Deflection-proof defence: the best move defends the square from a
        # post that the forcing trade cannot drag away (it does not reach the
        # trade's recapture square, so it stays guarding the piece).
        if direct and "deflection" in tactic.get("mechanisms", []):
            trade_square = _trade_recapture_square(after_played, tactic)
            if trade_square is None or trade_square not in after_best.attacks(best.to_square):
                return result(
                    "defends_lost_piece",
                    f"{best_san} keeps the {tactic['lost_piece']} on {tactic['lost_square']} protected.",
                )

    try:
        after_best.parse_san(tactic["forcing_start"])
    except ValueError:
        return result(
            "prevents_forcing_start",
            f"{best_san} stops {tactic['forcing_start']} from working.",
        )

    return result(
        "avoids_forcing_sequence",
        f"{best_san} avoids the forcing sequence.",
    )


def _trade_recapture_square(after_played: chess.Board, tactic: dict[str, Any]) -> Optional[int]:
    """The square the deflected defender is dragged to (the forcing start's target)."""
    try:
        move = after_played.parse_san(tactic["forcing_start"])
    except ValueError:
        return None
    return move.to_square
