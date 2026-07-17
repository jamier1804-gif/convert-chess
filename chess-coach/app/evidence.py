"""Evidence packets — the ONLY information the LLM is allowed to use.

Every field here is deterministically derived from python-chess board facts and
verified engine output. Nothing is speculative:

* ``verified_board_facts`` are literal, checkable statements about the position.
* ``candidate_motifs`` are conservative — a motif only gets ``high`` confidence
  when board facts directly prove it; otherwise it stays ``medium`` / ``low`` or
  is reported as ``unknown``.
* ``allowed_claims`` is an explicit whitelist of natural-language sentences the
  coaching LLM is permitted to assert. If it isn't in this list, the model must
  not say it.

This module makes no engine calls; it only reads FENs and the pre-computed
``AnalysedMove``, so it is fully testable without Stockfish.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Literal, Optional

import chess

if TYPE_CHECKING:  # pragma: no cover
    from .game_analysis import AnalysedMove

PIECE_VALUE = {
    chess.PAWN: 1,
    chess.KNIGHT: 3,
    chess.BISHOP: 3,
    chess.ROOK: 5,
    chess.QUEEN: 9,
    chess.KING: 0,
}
PIECE_NAME = {
    chess.PAWN: "pawn",
    chess.KNIGHT: "knight",
    chess.BISHOP: "bishop",
    chess.ROOK: "rook",
    chess.QUEEN: "queen",
    chess.KING: "king",
}

_LABEL_SUFFIX = {
    "blunder": "??",
    "allowed_mate": "??",
    "missed_mate": "??",
    "mistake": "?",
    "inaccuracy": "?!",
}

MainReason = Literal[
    "opponent_checking_capture",
    "allowed_mate",
    "missed_mate",
    "hangs_piece",
    "loses_material_after_forcing_line",
    "bad_trade",
    "queen_exposure",
    "king_safety",
    "no_clear_human_reason",
]


def _material(board: chess.Board) -> tuple[int, int]:
    white = black = 0
    for piece in board.piece_map().values():
        value = PIECE_VALUE[piece.piece_type]
        if piece.color == chess.WHITE:
            white += value
        else:
            black += value
    return white, black


def _mover_material_balance(board: chess.Board, mover_is_white: bool) -> int:
    white, black = _material(board)
    return white - black if mover_is_white else black - white


def _punishment_interpretation(
    move: "AnalysedMove", board_before: chess.Board, board_after: chess.Board
) -> tuple[MainReason, dict]:
    """Mechanically interpret the played-move PV without inventing a motif."""
    mover_is_white = move.side == "white"
    opponent = "Black" if mover_is_white else "White"
    board = board_after.copy()
    line: list[dict] = []
    balances = [_mover_material_balance(board, mover_is_white)]
    moved_piece = board.piece_at(chess.Move.from_uci(move.uci).to_square)

    for san in move.played_continuation_san[:6]:
        try:
            reply = board.parse_san(san)
        except ValueError:
            break
        captured = None
        if board.is_capture(reply):
            captured = (
                chess.PAWN
                if board.is_en_passant(reply)
                else (piece.piece_type if (piece := board.piece_at(reply.to_square)) else None)
            )
        detail = {
            "san": san,
            "is_capture": captured is not None,
            "is_check": board.gives_check(reply),
            "captured_piece": PIECE_NAME.get(captured) if captured else None,
            "captures_played_piece": bool(
                captured
                and moved_piece
                and reply.to_square == chess.Move.from_uci(move.uci).to_square
                and board.piece_at(reply.to_square) == moved_piece
            ),
        }
        board.push(reply)
        balances.append(_mover_material_balance(board, mover_is_white))
        line.append(detail)

    first = line[0] if line else None
    best_avoids_first_reply = False
    if move.best_move_uci and move.played_continuation_uci:
        best_board = board_before.copy()
        try:
            best = chess.Move.from_uci(move.best_move_uci)
            best_board.push(best)
            first_uci = chess.Move.from_uci(move.played_continuation_uci[0])
            best_avoids_first_reply = first_uci not in best_board.legal_moves
        except (ValueError, AssertionError):
            best_avoids_first_reply = False

    if move.classification == "allowed_mate":
        reason = "allowed_mate"
    elif move.classification == "missed_mate":
        reason = "missed_mate"
    elif first and first["is_capture"] and first["is_check"]:
        reason = "opponent_checking_capture"
    elif first and first["captures_played_piece"]:
        reason = "bad_trade" if board_before.is_capture(chess.Move.from_uci(move.uci)) else "hangs_piece"
    elif len(balances) > 1 and min(balances[1:]) < balances[0]:
        reason = "loses_material_after_forcing_line"
    else:
        reason = "no_clear_human_reason"

    return reason, {
        "opponent": opponent,
        "first_reply": first,
        "plies": line,
        "mover_material_balance_after_played_move": balances[0],
        "mover_material_balance_along_line": balances[1:],
        "best_move_avoids_first_reply": best_avoids_first_reply,
    }


def _hanging_pieces(board: chess.Board, color: bool) -> list[dict]:
    """Conservative en-prise detection for ``color``'s pieces.

    A piece is reported when it is attacked by the enemy and either undefended
    or attackable by a cheaper piece (a simple static-exchange heuristic).
    """
    out: list[dict] = []
    for square, piece in board.piece_map().items():
        if piece.color != color or piece.piece_type == chess.KING:
            continue
        attackers = board.attackers(not color, square)
        if not attackers:
            continue
        defenders = board.attackers(color, square)
        value = PIECE_VALUE[piece.piece_type]
        cheapest_attacker = min(
            PIECE_VALUE[board.piece_at(a).piece_type] for a in attackers
        )
        if not defenders or cheapest_attacker < value:
            out.append(
                {
                    "square": chess.square_name(square),
                    "piece": PIECE_NAME[piece.piece_type],
                    "value": value,
                    "defended": bool(defenders),
                }
            )
    out.sort(key=lambda h: h["value"], reverse=True)
    return out


def _higher_value_captures(board: chess.Board) -> list[dict]:
    """Legal captures (for the side to move) that win a higher-value piece."""
    out: list[dict] = []
    for move in board.legal_moves:
        if not board.is_capture(move):
            continue
        attacker = board.piece_at(move.from_square)
        if board.is_en_passant(move):
            target_type = chess.PAWN
        else:
            target_type = board.piece_at(move.to_square).piece_type
        a_val = PIECE_VALUE[attacker.piece_type]
        t_val = PIECE_VALUE[target_type]
        if t_val > a_val:
            defended = bool(board.attackers(not board.turn, move.to_square))
            out.append(
                {
                    "capture_uci": move.uci(),
                    "capture_san": board.san(move),
                    "target_piece": PIECE_NAME[target_type],
                    "target_value": t_val,
                    "attacker_piece": PIECE_NAME[attacker.piece_type],
                    "attacker_value": a_val,
                    "target_defended": defended,
                }
            )
    out.sort(key=lambda c: c["target_value"] - c["attacker_value"], reverse=True)
    return out


def _first_undefended_payoff(
    fen: str, pv_san: list[str], max_plies: int
) -> Optional[tuple[int, chess.Board, chess.Move, int]]:
    """Walk ``pv_san`` and find the first ply at which the side that made
    ``pv_san[0]`` captures a non-pawn piece the opponent cannot recapture.

    Returns ``(index, board_before_the_capture, capture_move, captured_type)`` or
    ``None``. Shared by :func:`best_move_tactical_point` (to name the win) and
    :func:`locate_fork_node` (to find the move that set it up).
    """
    try:
        probe = chess.Board(fen)
        probe.parse_san(pv_san[0])
    except (ValueError, IndexError):
        return None
    mover = probe.turn
    board = chess.Board(fen)
    for i, san in enumerate(pv_san[:max_plies]):
        try:
            move = board.parse_san(san)
        except ValueError:
            return None
        target = move.to_square
        captured_type = (
            chess.PAWN
            if board.is_en_passant(move)
            else (p.piece_type if (p := board.piece_at(target)) else None)
        )
        if (
            board.turn == mover
            and i > 0
            and captured_type not in (None, chess.PAWN)
            and not board.attackers(not mover, target)  # opponent can't recapture
        ):
            return i, board, move, captured_type
        board.push(move)
    return None


def best_move_tactical_point(
    fen: str, pv_san: list[str], max_plies: int = 6
) -> Optional[str]:
    """Decode WHY the engine's best move is strong, when the payoff is a concrete
    win of a piece hidden a few ply deep behind a check or capture.

    ``_higher_value_captures`` only sees *immediate* captures, so a sac /
    zwischenzug / deflection whose point only lands after a forced reply — e.g.
    ``Nxd5+ Bxd5 Qxa5`` winning the loose a5 bishop — leaves the coach with just
    "clearly better" and no reason to give. This walks the engine's own main
    line and, if the mover captures an *undefended* enemy piece within a few
    ply, names it in plain words.

    Deliberately conservative: it only reports a capture of a piece the opponent
    cannot recapture (no defender at that moment), so the "wins the X" claim is
    always true. Returns ``None`` when there's no such clean payoff (the edge is
    positional) rather than guessing.
    """
    if not pv_san:
        return None
    found = _first_undefended_payoff(fen, pv_san, max_plies)
    if found is None:
        return None
    i, _board, capture, captured_type = found

    probe = chess.Board(fen)
    best_move = probe.parse_san(pv_san[0])
    best_san = pv_san[0]
    best_check = probe.gives_check(best_move)
    best_capture = probe.is_capture(best_move)

    payoff_san = pv_san[i]
    piece_word = PIECE_NAME.get(captured_type, "piece")
    square = chess.square_name(capture.to_square)
    reply_san = pv_san[i - 1]
    if best_check:
        setup = f"{best_san} is a check, so Black must respond, and after {reply_san}"
    elif best_capture:
        setup = f"{best_san} forces matters, and after {reply_san}"
    else:
        setup = f"{best_san} sets it up, and after {reply_san}"
    return (
        f"The point of {best_san}: {setup}, {payoff_san} wins the "
        f"{piece_word} on {square}, which has no defender."
    )


def locate_fork_node(
    fen: str, pv_san: list[str], max_plies: int = 6
) -> Optional[tuple[str, str, str, str]]:
    """If the best line wins an undefended piece a few ply deep, return the
    position right after the move that *set up* that win — the "fork node", where
    the defender is to move and must cope with the double threat.

    Returns ``(fork_fen, payoff_square, payoff_piece, setup_san)`` or ``None``.
    Pure (no engine): it only tells the caller *where* to point a fresh MultiPV
    search so the defender's escape tries can be read off real engine lines.
    """
    found = _first_undefended_payoff(fen, pv_san, max_plies)
    if found is None:
        return None
    i, _board, capture, captured_type = found
    if i < 2:  # need a setup move (i-2) before the concede reply (i-1)
        return None
    node = chess.Board(fen)
    try:
        for san in pv_san[: i - 1]:  # push through the setup move at index i-2
            node.push_san(san)
    except ValueError:
        return None
    return (
        node.fen(),
        chess.square_name(capture.to_square),
        PIECE_NAME.get(captured_type, "piece"),
        pv_san[i - 2],
    )


def defender_escape_narration(
    fork_fen: str,
    fork_lines: list[list[str]],
    payoff_square: str,
    payoff_piece: str,
    setup_san: str,
) -> Optional[str]:
    """Explain *why the defender can't save the piece*, grounded entirely in the
    engine's own lines at the fork node.

    ``fork_lines`` is the MultiPV (each entry a list of SAN) of ``fork_fen`` — the
    position after the setup move, defender to move. We narrate two of those
    lines: the engine's best defence (which concedes the piece) and the natural
    "hold on to it" try (which adds a defender to the loose square yet still loses
    it). Both the concession and the refutation are read off real engine PVs —
    never asserted from static geometry — so the claim can't lie even when the
    true refutation is a multi-move tactic (e.g. the piece has no safe square
    because fleeing drops something bigger).

    Returns ``None`` when the lines don't show this clean shape, leaving the plain
    "wins the undefended <piece>" statement to stand on its own.
    """
    if len(fork_lines) < 2 or not fork_lines[0]:
        return None
    board = chess.Board(fork_fen)
    defender = board.turn
    mover = not defender
    try:
        sq = chess.parse_square(payoff_square)
    except ValueError:
        return None

    # The other prong of the fork: the most valuable *other* enemy piece the
    # mover already attacks — what the best defence scrambles to save.
    others = [
        (PIECE_VALUE[p.piece_type], PIECE_NAME[p.piece_type])
        for psq, p in board.piece_map().items()
        if p.color == defender
        and psq != sq
        and PIECE_VALUE[p.piece_type] >= 3
        and board.attackers(mover, psq)
    ]
    if not others:
        return None
    other_piece = max(others)[1]

    def piece_falls(line: list[str]) -> Optional[list[str]]:
        """Replay ``line`` from the fork node, *tracking the payoff piece*, and
        return the SANs up to and including the move where the mover captures that
        exact piece with no recapture available — wherever it has been chased to —
        or ``None`` if it survives the line.

        Tracking the piece (rather than the square) is what keeps the claim
        honest: the engine usually wins it a square or two away from home after a
        chase, not on its original square, and a mover piece merely stepping onto
        the vacated square is not a capture."""
        b = chess.Board(fork_fen)
        tracked = sq  # the payoff piece's current square as the line unfolds
        seq: list[str] = []
        for san in line:
            try:
                mv = b.parse_san(san)
            except ValueError:
                return None
            mover_turn = b.turn == mover
            victim = b.piece_at(mv.to_square)
            captures_payoff = (
                mover_turn
                and mv.to_square == tracked
                and b.is_capture(mv)
                and victim is not None
                and victim.color == defender
                and PIECE_NAME.get(victim.piece_type) == payoff_piece
            )
            defender_flees = not mover_turn and mv.from_square == tracked
            b.push(mv)
            seq.append(san)
            if captures_payoff and not b.attackers(defender, tracked):
                return seq
            if defender_flees:
                tracked = mv.to_square
        return None

    # The engine's best defence must itself be a concession (the piece still
    # falls); otherwise the "wins the piece" premise doesn't hold — say nothing.
    if piece_falls(fork_lines[0]) is None:
        return None
    concede_san = fork_lines[0][0]

    # The most instructive "still doesn't save it" try: prefer one that keeps the
    # piece in place (a genuine defensive attempt) over one that just runs it, but
    # either way the loss is read off a real engine line.
    hold_seq: Optional[list[str]] = None
    fallback: Optional[list[str]] = None
    for line in fork_lines[1:]:
        if not line or line[0] == concede_san:
            continue
        seq = piece_falls(line)
        if not seq or len(seq) < 2:
            continue
        try:
            first = chess.Board(fork_fen).parse_san(line[0])
        except ValueError:
            continue
        if first.from_square != sq:  # not moving the piece itself → a real hold
            hold_seq = seq
            break
        fallback = fallback or seq
    hold_seq = hold_seq or fallback
    if hold_seq is None:
        return None

    hold_san = hold_seq[0]
    refutation = " ".join(hold_seq[1:])
    return (
        f"{setup_san} hits the {other_piece} and the {payoff_piece} at once. "
        f"The best defence, {concede_san}, saves the {other_piece} but gives up "
        f"the {payoff_piece} on {payoff_square}. Trying to save it instead doesn't "
        f"work either: after {hold_san} {refutation} the {payoff_piece} is lost anyway."
    )


class EvidencePacketBuilder:
    """Builds a verified evidence packet from an ``AnalysedMove``."""

    def build(self, move: "AnalysedMove") -> dict:
        mover_is_white = move.side == "white"
        opponent = "Black" if mover_is_white else "White"

        board_before = chess.Board(move.fen_before)
        board_after = chess.Board(move.fen_after)
        played = chess.Move.from_uci(move.uci)

        facts = self._board_facts(move, board_before, board_after, played, opponent)
        hanging_after = _hanging_pieces(board_after, mover_is_white)
        winning_caps = _higher_value_captures(board_after)
        motifs = self._motifs(move, hanging_after, winning_caps)
        confidence = self._packet_confidence(motifs, move)
        claims = self._allowed_claims(
            move, board_before, played, opponent, winning_caps
        )
        main_reason, punishment_facts = _punishment_interpretation(
            move, board_before, board_after
        )

        first_reply = punishment_facts.get("first_reply") or {}
        if first_reply.get("is_capture") and first_reply.get("is_check"):
            captured = first_reply.get("captured_piece") or "piece"
            claims.append(
                f"{opponent}'s first reply is {first_reply['san']}, a checking "
                f"capture of the {captured}."
            )

        return {
            "mistake_id": f"ply-{move.ply}-{move.uci}",
            "move_label": self._move_label(move),
            "classification": move.classification,
            "fen_before": move.fen_before,
            "fen_after": move.fen_after,
            "played_move": {"san": move.san, "uci": move.uci},
            "best_move": (
                {"san": move.best_move_san, "uci": move.best_move_uci}
                if move.best_move_uci
                else None
            ),
            "eval_before": {"cp": move.eval_before.cp, "mate": move.eval_before.mate},
            "eval_after": {"cp": move.eval_after.cp, "mate": move.eval_after.mate},
            "eval_loss_cp": move.eval_loss_cp,
            "engine_best_line": (
                move.lines_before[0].pv_san if move.lines_before else []
            ),
            "engine_punishment_line": list(move.played_continuation_san),
            "main_reason": main_reason,
            "punishment_facts": punishment_facts,
            "verified_board_facts": facts,
            "candidate_motifs": motifs,
            "confidence": confidence,
            "allowed_claims": claims,
        }

    # -- pieces of the packet -------------------------------------------- #

    def _move_label(self, move: "AnalysedMove") -> str:
        suffix = _LABEL_SUFFIX.get(move.classification, "")
        dots = "." if move.side == "white" else "..."
        return f"{move.move_number}{dots}{move.san}{suffix}"

    def _board_facts(
        self,
        move: "AnalysedMove",
        board_before: chess.Board,
        board_after: chess.Board,
        played: chess.Move,
        opponent: str,
    ) -> list[dict]:
        facts: list[dict] = []

        facts.append(
            {"type": "played_move_legal", "text": "The played move is legal."}
        )

        wb, bb = _material(board_before)
        wa, ba = _material(board_after)
        facts.append(
            {
                "type": "material_before",
                "white": wb,
                "black": bb,
                "balance": wb - bb,
                "text": f"Before the move, material is White {wb} vs Black {bb} "
                f"(balance {wb - bb:+d}, points).",
            }
        )
        facts.append(
            {
                "type": "material_after",
                "white": wa,
                "black": ba,
                "balance": wa - ba,
                "text": f"After the move, material is White {wa} vs Black {ba} "
                f"(balance {wa - ba:+d}, points).",
            }
        )

        # Capture status of the played move.
        if board_before.is_capture(played):
            if board_before.is_en_passant(played):
                captured = "pawn"
            else:
                captured = PIECE_NAME[board_before.piece_at(played.to_square).piece_type]
            facts.append(
                {
                    "type": "played_is_capture",
                    "captured_piece": captured,
                    "text": f"The move {move.san} captures a {captured}.",
                }
            )

        # Checks.
        if board_before.gives_check(played):
            facts.append(
                {"type": "played_gives_check", "text": f"{move.san} gives check."}
            )
        if board_after.is_check():  # side to move (opponent) is in check
            facts.append(
                {
                    "type": "opponent_in_check_after",
                    "text": f"After the move, {opponent} is in check.",
                }
            )

        # Hanging pieces of the mover after the move.
        mover_is_white = move.side == "white"
        for h in _hanging_pieces(board_after, mover_is_white):
            state = "undefended" if not h["defended"] else "attacked by a cheaper piece"
            facts.append(
                {
                    "type": "hanging_piece",
                    "square": h["square"],
                    "piece": h["piece"],
                    "value": h["value"],
                    "defended": h["defended"],
                    "text": f"After the move, the {move.side} {h['piece']} on "
                    f"{h['square']} is {state}.",
                }
            )

        # Immediate captures of a higher-value piece the move allows.
        for c in _higher_value_captures(board_after):
            defended = " (the piece is defended)" if c["target_defended"] else ""
            facts.append(
                {
                    "type": "allows_higher_value_capture",
                    "capture_uci": c["capture_uci"],
                    "capture_san": c["capture_san"],
                    "target_piece": c["target_piece"],
                    "target_value": c["target_value"],
                    "attacker_piece": c["attacker_piece"],
                    "target_defended": c["target_defended"],
                    "text": f"After the move, {opponent} can play {c['capture_san']}, "
                    f"capturing the {c['target_piece']} with a "
                    f"{c['attacker_piece']}{defended}.",
                }
            )

        return facts

    def _motifs(
        self,
        move: "AnalysedMove",
        hanging_after: list[dict],
        winning_caps: list[dict],
    ) -> list[dict]:
        motifs: list[dict] = []

        if move.classification == "allowed_mate":
            motifs.append({"label": "allowed_forced_mate", "confidence": "high"})
        if move.classification == "missed_mate":
            motifs.append({"label": "missed_forced_mate", "confidence": "high"})

        # A single conservative "material" motif drawn from the hard facts.
        undefended_hang = next(
            (h for h in hanging_after if not h["defended"] and h["value"] >= 3), None
        )
        big_capture = next(
            (c for c in winning_caps if not c["target_defended"] and c["target_value"] >= 5),
            None,
        )
        if undefended_hang or big_capture or hanging_after or winning_caps:
            if undefended_hang or big_capture:
                conf = "high"
            else:
                conf = "medium"
            motifs.append({"label": "hanging_piece", "confidence": conf})

        if not motifs:
            # Never guess a tactic. Say we don't know.
            motifs.append({"label": "unknown", "confidence": "low"})
        return motifs

    def _packet_confidence(self, motifs: list[dict], move: "AnalysedMove") -> str:
        """Overall confidence that the move was bad — the MAX of two signals.

        1. Motif confidence: how cleanly a single-move tactic (a hanging piece,
           a forced mate) explains it.
        2. Classification confidence: the size of the eval swing. A move the
           engine rates a *blunder* is bad beyond doubt even when its punishment
           is a multi-move sequence no single motif can name — so we must not
           report "low" confidence there, or the verifier wrongly rejects an
           accurate, appropriately-confident explanation and we fall back to the
           robotic template.
        """
        order = {"low": 0, "medium": 1, "high": 2}
        level = max((m["confidence"] for m in motifs), key=lambda c: order[c], default="low")

        class_conf = {
            "blunder": "high",
            "allowed_mate": "high",
            "missed_mate": "high",
            "mistake": "medium",
        }.get(move.classification, "low")

        return level if order[level] >= order[class_conf] else class_conf

    def _allowed_claims(
        self,
        move: "AnalysedMove",
        board_before: chess.Board,
        played: chess.Move,
        opponent: str,
        winning_caps: list[dict],
    ) -> list[str]:
        label = self._move_label(move)
        readable = move.classification.replace("_", " ")
        claims: list[str] = [f"{label} is classified as a {readable}."]

        if move.best_move_san and not move.is_best_move:
            claims.append(f"The engine's best move was {move.best_move_san}.")
            best_pv = move.lines_before[0].pv_san if move.lines_before else []
            point = best_move_tactical_point(move.fen_before, list(best_pv))
            if point:
                claims.append(point)
            if move.defender_escape:
                claims.append(move.defender_escape)

        # Eval framing — mate-aware, never a fabricated centipawn count.
        if move.eval_after.mate is not None and move.eval_after.mate < 0:
            claims.append(
                f"The move allows {opponent} a forced checkmate in "
                f"{abs(move.eval_after.mate)}."
            )
        elif (
            move.classification == "missed_mate"
            and move.eval_before.mate is not None
        ):
            claims.append(
                f"The move gives up a forced checkmate (mate in "
                f"{move.eval_before.mate} was available)."
            )
        elif move.eval_before.cp is not None and move.eval_after.cp is not None:
            # Qualitative magnitude only — never a pawn/centipawn figure, which the
            # coach must not surface to the player.
            from .position_facts import _eval_swing_text

            claims.append(
                f"The move gives up {_eval_swing_text(move.eval_loss_cp)} "
                f"compared with the best move."
            )

        if board_before.is_capture(played):
            claims.append(f"{move.san} is a capture.")
        if board_before.gives_check(played):
            claims.append(f"{move.san} gives check.")

        for c in winning_caps:
            claims.append(
                f"After {move.san}, {opponent} can capture the {c['target_piece']} "
                f"with {c['capture_san']}."
            )

        best_line = move.lines_before[0].pv_san if move.lines_before else []
        if best_line:
            claims.append("The engine's best line was: " + " ".join(best_line) + ".")
        if move.played_continuation_san:
            claims.append(
                "The refutation continued: " + " ".join(move.played_continuation_san) + "."
            )

        return claims
