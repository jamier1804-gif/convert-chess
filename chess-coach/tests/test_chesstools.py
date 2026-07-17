"""ChessToolbox: the agent's tools over a fake engine (no Stockfish needed)."""

import chess

from app.chesstools import ChessToolbox, dispatch_tool, eval_words, white_pov
from tests.fakes import make_fake_service

START = chess.STARTING_FEN
# Scholar's-mate-ish position: White queen on h5 eyeing f7, Black to move.
QH5_FEN = "rnbqkbnr/pppp1ppp/8/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR b KQkq - 1 2"


def toolbox(mate_first=None):
    return ChessToolbox(make_fake_service(mate_first=mate_first), probe_depth=6)


def test_white_pov_flips_black_scores():
    assert white_pov(50, None, chess.WHITE) == (50, None)
    assert white_pov(50, None, chess.BLACK) == (-50, None)
    assert white_pov(None, 3, chess.BLACK) == (None, -3)


def test_eval_words_are_white_pov():
    assert eval_words(400, None) == "White is winning"
    assert eval_words(-400, None) == "Black is winning"
    assert eval_words(0, None) == "roughly equal"
    assert eval_words(None, -2) == "Black has forced mate in 2"


def test_engine_lines_reports_and_records():
    tb = toolbox()
    out = tb.engine_lines(START, multipv=2)
    assert out["side_to_move"] == "White"
    assert len(out["lines"]) == 2
    assert out["lines"][0]["eval"]["cp_white"] == 30  # FakeEngine top line, White POV
    assert START in tb.visited_fens
    assert out["lines"][0]["move"].rstrip("+#") in tb.seen_sans


def test_engine_lines_black_to_move_flips_pov():
    tb = toolbox()
    fen = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"
    out = tb.engine_lines(fen, multipv=1)
    # FakeEngine reports +30 for the side to move (Black) → -30 from White's POV.
    assert out["lines"][0]["eval"]["cp_white"] == -30


def test_evaluate_move_legal_and_illegal():
    tb = toolbox()
    out = tb.evaluate_move(START, "e4")
    assert out["move"] == "e4"
    assert "eval_after" in out and "best_reply" in out
    assert "verdict" in out

    bad = tb.evaluate_move(START, "Qh5")
    assert "error" in bad and "not a legal move" in bad["error"]


def test_evaluate_move_accepts_uci():
    out = toolbox().evaluate_move(START, "g1f3")
    assert out["move"] == "Nf3"


def test_move_parsing_tolerates_numbers_and_annotations():
    tb = toolbox()
    assert tb.evaluate_move(START, "1. e4")["move"] == "e4"
    assert tb.evaluate_move(START, "Nf3!?")["move"] == "Nf3"
    fen_black = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"
    assert tb.evaluate_move(fen_black, "1...e5")["move"] == "e5"


def test_evaluate_move_reports_checkmate():
    tb = toolbox()
    fen = "rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2"
    out = tb.evaluate_move(fen, "Qh4")
    assert out["is_checkmate"] is True
    assert tb.saw_mate_score


def test_play_line_annotates_and_stops_on_illegal():
    tb = toolbox()
    out = tb.play_line(START, ["e4", "e5", "Nf3"])
    assert out["line"] == ["e4", "e5", "Nf3"]
    assert out["final_fen"].split()[1] == "b"
    assert "final_eval" in out
    # every intermediate position becomes an anchor
    assert len(tb.visited_fens) == 4

    bad = tb.play_line(START, ["e4", "e5", "e5"])  # e4-e5 is blocked
    assert bad.get("illegal_move") == "e5"
    assert [p["san"] for p in bad["plies"]] == ["e4", "e5"]


def test_play_line_capture_and_mate_annotations():
    tb = toolbox()
    fen = "rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2"
    out = tb.play_line(fen, ["Qh4#"])
    assert out["plies"][0].get("is_checkmate") is True
    assert out["final_eval"]["words"] == "checkmate"

    cap = tb.play_line(QH5_FEN, ["Nc6", "Qxe5+"])
    assert cap["plies"][1]["is_capture"] is True
    assert cap["plies"][1]["captures"] == "pawn"
    assert cap["plies"][1].get("is_check") is True


def test_threats_null_move_probe():
    tb = toolbox()
    out = tb.threats(QH5_FEN)
    assert out["side_to_move"] == "Black"
    assert "if_side_to_move_passed_opponent_plays" in out
    assert out["if_side_to_move_passed_opponent_plays"]


def test_threats_in_check_skips_probe():
    tb = toolbox()
    fen = "rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3"
    out = tb.threats(fen)
    assert "note" in out
    assert "if_side_to_move_passed_opponent_plays" not in out


def test_board_geometry_lists_contested_pieces_and_checks():
    tb = toolbox()
    out = tb.board_geometry(QH5_FEN)
    assert out["side_to_move"] == "Black"
    # The e5 pawn is attacked by the h5 queen.
    e5 = [p for p in out["contested_or_pinned_pieces"] if p["square"] == "e5"]
    assert e5 and any("queen" in a for a in e5[0]["attacked_by"])
    assert out["material_points"] == {"white": 39, "black": 39}


def test_dispatch_routes_and_never_raises():
    tb = toolbox()
    assert "lines" in dispatch_tool(tb, "engine_lines", {"fen": START})
    assert "error" in dispatch_tool(tb, "nonsense", {})
    assert "error" in dispatch_tool(tb, "engine_lines", {"fen": "not a fen"})
    assert "error" in dispatch_tool(tb, "play_line", {"fen": START, "moves": ["zz"]})
