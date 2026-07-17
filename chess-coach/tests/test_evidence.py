"""Unit tests for EvidencePacketBuilder (no Stockfish needed)."""

import chess

from app.engine import EngineLine
from app.evidence import EvidencePacketBuilder
from app.game_analysis import AnalysedMove, EvalScore

BUILDER = EvidencePacketBuilder()

REQUIRED_KEYS = {
    "mistake_id", "move_label", "classification", "fen_before", "fen_after",
    "played_move", "best_move", "eval_before", "eval_after", "eval_loss_cp",
    "engine_best_line", "engine_punishment_line", "verified_board_facts",
    "main_reason", "punishment_facts", "candidate_motifs", "confidence",
    "allowed_claims",
}


def _move_from(fen: str, uci: str, **overrides) -> AnalysedMove:
    """Build an AnalysedMove with real, legal FENs derived by python-chess."""
    board = chess.Board(fen)
    move = chess.Move.from_uci(uci)
    assert move in board.legal_moves
    fen_before = board.fen()
    san = board.san(move)
    board.push(move)
    fen_after = board.fen()

    defaults = dict(
        ply=1,
        move_number=1,
        side="white",
        san=san,
        uci=uci,
        fen_before=fen_before,
        fen_after=fen_after,
        best_move_uci="d1d5",
        best_move_san="Qd5",
        is_best_move=False,
        eval_before=EvalScore(cp=30, mate=None),
        eval_after=EvalScore(cp=-30, mate=None),
        eval_loss_cp=60,
        lines_before=[EngineLine(1, "d1d5", "Qd5", 30, None, ["d1d5"], ["Qd5"])],
        played_continuation_uci=[],
        played_continuation_san=[],
        classification="inaccuracy",
    )
    defaults.update(overrides)
    return AnalysedMove(**defaults)


def _hanging_queen(classification="blunder") -> AnalysedMove:
    # White plays Qh5, hanging the queen to ...gxh5.
    return _move_from(
        "4k3/8/6p1/8/8/8/8/3QK3 w - - 0 1",
        "d1h5",
        eval_before=EvalScore(300, None),
        eval_after=EvalScore(-600, None),
        eval_loss_cp=900,
        played_continuation_san=["gxh5"],
        played_continuation_uci=["g6h5"],
        classification=classification,
    )


def _quiet_move(classification="inaccuracy") -> AnalysedMove:
    # 1. a3 from the start position — no tactic, nothing hanging.
    return _move_from(
        chess.STARTING_FEN,
        "a2a3",
        best_move_uci="e2e4",
        best_move_san="e4",
        lines_before=[EngineLine(1, "e2e4", "e4", 30, None, ["e2e4"], ["e4"])],
        played_continuation_san=["e5"],
        played_continuation_uci=["e7e5"],
        classification=classification,
    )


# -- structure --------------------------------------------------------------- #


def test_packet_has_all_required_keys():
    packet = BUILDER.build(_hanging_queen())
    assert REQUIRED_KEYS <= set(packet.keys())
    assert packet["mistake_id"] == "ply-1-d1h5"
    assert packet["played_move"] == {"san": "Qh5", "uci": "d1h5"}
    assert packet["best_move"] == {"san": "Qd5", "uci": "d1d5"}


def test_move_label_white_blunder():
    assert BUILDER.build(_hanging_queen())["move_label"] == "1.Qh5??"


def test_move_label_black_mistake():
    # Only the display fields (side/number/san/classification) matter here.
    move = _move_from(
        chess.STARTING_FEN,
        "e2e4",
        side="black",
        move_number=18,
        san="Qh4",
        classification="mistake",
    )
    assert BUILDER.build(move)["move_label"] == "18...Qh4?"


# -- verified facts ---------------------------------------------------------- #


def test_hanging_queen_facts_and_capture():
    packet = BUILDER.build(_hanging_queen())
    types = [f["type"] for f in packet["verified_board_facts"]]
    assert "played_move_legal" in types
    assert "material_before" in types and "material_after" in types
    assert "hanging_piece" in types
    assert "allows_higher_value_capture" in types

    cap = next(f for f in packet["verified_board_facts"] if f["type"] == "allows_higher_value_capture")
    assert cap["capture_san"] == "gxh5"
    assert cap["target_piece"] == "queen"
    assert cap["target_defended"] is False


def test_capture_and_check_facts_present_only_when_true():
    # A quiet non-capturing, non-checking move has neither fact.
    packet = BUILDER.build(_quiet_move())
    types = {f["type"] for f in packet["verified_board_facts"]}
    assert "played_is_capture" not in types
    assert "played_gives_check" not in types
    assert "hanging_piece" not in types
    assert "allows_higher_value_capture" not in types


# -- motifs & confidence (conservatism) -------------------------------------- #


def test_hanging_queen_motif_is_high_confidence():
    packet = BUILDER.build(_hanging_queen())
    labels = {m["label"]: m["confidence"] for m in packet["candidate_motifs"]}
    assert labels.get("hanging_piece") == "high"
    assert packet["confidence"] == "high"


def test_quiet_move_motif_is_unknown_low():
    packet = BUILDER.build(_quiet_move())
    assert packet["candidate_motifs"] == [{"label": "unknown", "confidence": "low"}]
    assert packet["confidence"] == "low"


def test_allowed_mate_motif_and_claim():
    move = _hanging_queen(classification="allowed_mate")
    move.eval_after = EvalScore(cp=None, mate=-2)
    packet = BUILDER.build(move)
    labels = {m["label"]: m["confidence"] for m in packet["candidate_motifs"]}
    assert labels.get("allowed_forced_mate") == "high"
    assert any("forced checkmate in 2" in c for c in packet["allowed_claims"])


def test_missed_mate_motif_and_claim():
    move = _hanging_queen(classification="missed_mate")
    move.eval_before = EvalScore(cp=None, mate=3)
    move.eval_after = EvalScore(cp=500, mate=None)
    packet = BUILDER.build(move)
    labels = {m["label"] for m in packet["candidate_motifs"]}
    assert "missed_forced_mate" in labels
    assert any("gives up a forced checkmate" in c for c in packet["allowed_claims"])


# -- allowed_claims are grounded (no fabrication) ---------------------------- #


def test_quiet_move_claims_contain_no_tactic_language():
    packet = BUILDER.build(_quiet_move())
    joined = " ".join(packet["allowed_claims"]).lower()
    assert "capture" not in joined  # nothing hangs, so no capture claim
    assert "checkmate" not in joined
    # It still states the classification and the engine's best move/line.
    assert any("classified as" in c for c in packet["allowed_claims"])
    assert any("best move was e4" in c for c in packet["allowed_claims"])


def test_hanging_queen_claims_include_verified_capture():
    packet = BUILDER.build(_hanging_queen())
    assert any(
        "Black can capture the queen with gxh5" in c for c in packet["allowed_claims"]
    )


# -- best_move_tactical_point: decode a payoff hidden behind a check ---------- #


def test_best_move_point_names_piece_won_behind_a_check():
    from app.evidence import best_move_tactical_point

    # Nxd5+ Bxd5 Qxa5: the check forces a recapture, then Qxa5 wins the
    # undefended a5 bishop — a payoff two ply deep that no immediate-capture
    # scan would surface.
    fen = "r6r/1b1qkp1p/p3pp2/bp1p4/2pP4/P1N1P3/1PPQBPPP/2KR3R w - - 2 15"
    point = best_move_tactical_point(fen, ["Nxd5+", "Bxd5", "Qxa5"])
    assert point is not None
    assert "Qxa5" in point and "bishop on a5" in point
    assert "no defender" in point


def test_best_move_point_stays_silent_when_payoff_is_defended():
    from app.evidence import best_move_tactical_point

    # No clean minor/major-piece payoff in the line (only a pawn is recaptured),
    # so the helper stays silent rather than inventing a reason.
    fen = "r6r/1b1qkp1p/p3pp2/bp1p4/2pP4/P1N1P3/1PPQBPPP/2KR3R w - - 2 15"
    assert best_move_tactical_point(fen, ["e4", "dxe4", "Nxe4"]) is None
    assert best_move_tactical_point(fen, []) is None


# -- locate_fork_node / defender_escape_narration: "why they can't save it" -- #

# Real position: 20.Qc7?? was played; best was Qb4+ Ke8 Rd6, which wins the
# undefended c6 bishop. The fork node is the position after Rd6.
_FORK_FEN_BEFORE = "r6r/4kp1p/p1b1q3/Qp2p3/2p1P3/P4P2/1PP1B1PP/2KR3R w - - 1 20"
_FORK_BEST_PV = ["Qb4+", "Ke8", "Rd6", "Qe7", "Rxc6"]
# MultiPV of the fork node (after Rd6), as Stockfish reports it. Line 0 concedes
# the bishop; Qd7 tries to hold it and still loses it on c6 to Qc5 ... Qxc6+.
_FORK_LINES = [
    ["Qe7", "Rxc6", "Qxb4", "axb4", "Ke7", "Rc7+"],
    ["Qc8", "Qc5", "Bd5", "Qxd5", "Rg8", "Rd1"],
    ["Bd5", "Rxe6+", "Bxe6", "Rd1", "Rg8", "g3"],
    ["Bd7", "Rxe6+", "Bxe6", "Rd1", "Rg8", "g3"],
    ["Qd7", "Qc5", "Qe7", "Qxc6+", "Kf8", "Qxa8+"],
]


def test_locate_fork_node_points_after_the_setup_move():
    from app.evidence import locate_fork_node

    fork = locate_fork_node(_FORK_FEN_BEFORE, _FORK_BEST_PV)
    assert fork is not None
    fork_fen, square, piece, setup_san = fork
    assert setup_san == "Rd6"
    assert square == "c6"
    assert piece == "bishop"
    # Defender (Black) is to move at the fork node, having just faced Rd6.
    node = chess.Board(fork_fen)
    assert node.turn == chess.BLACK
    assert node.piece_at(chess.C6) == chess.Piece(chess.BISHOP, chess.BLACK)


def test_defender_escape_names_the_hold_try_and_its_refutation():
    from app.evidence import defender_escape_narration, locate_fork_node

    _, square, piece, setup_san = locate_fork_node(_FORK_FEN_BEFORE, _FORK_BEST_PV)
    fork_fen = locate_fork_node(_FORK_FEN_BEFORE, _FORK_BEST_PV)[0]
    text = defender_escape_narration(fork_fen, _FORK_LINES, square, piece, setup_san)
    assert text is not None
    # Names the double attack, the concession, and a refuted "hold it" try.
    assert "Rd6" in text
    assert "queen" in text and "bishop" in text
    assert "Qe7" in text  # best defence that concedes the bishop
    # Prefers the genuine "save both" try (Qc8) and shows the bishop chased down
    # (Bd5 Qxd5) rather than lost on its home square.
    assert "Qc8" in text
    assert "Qxd5" in text
    assert "lost anyway" in text


def test_defender_escape_silent_without_a_losing_hold_try():
    from app.evidence import defender_escape_narration, locate_fork_node

    _, square, piece, setup_san = locate_fork_node(_FORK_FEN_BEFORE, _FORK_BEST_PV)
    fork_fen = locate_fork_node(_FORK_FEN_BEFORE, _FORK_BEST_PV)[0]
    # Only the concession line — no alternative that both defends c6 and still
    # loses the piece — so the narrator stays silent.
    assert defender_escape_narration(fork_fen, [_FORK_LINES[0]], square, piece, setup_san) is None


def test_defender_escape_rejects_non_capture_onto_the_square():
    from app.evidence import defender_escape_narration, locate_fork_node

    _, square, piece, setup_san = locate_fork_node(_FORK_FEN_BEFORE, _FORK_BEST_PV)
    fork_fen = locate_fork_node(_FORK_FEN_BEFORE, _FORK_BEST_PV)[0]
    # Qc8 adds a defender to c6, but in this line the bishop *flees* (Bd7) and the
    # rook then merely steps onto the now-empty c6 (a non-capture). Claiming the
    # bishop "still falls" here would be a lie, so the narrator must stay silent.
    fabricated_hold = ["Qc8", "Qc5", "Bd7", "Rxc6"]
    lines = [_FORK_LINES[0], fabricated_hold]
    assert defender_escape_narration(fork_fen, lines, square, piece, setup_san) is None
