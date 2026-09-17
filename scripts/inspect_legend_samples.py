#!/usr/bin/env python3
"""Ad-hoc inspector: pulls named samples from the v2 survey, re-verifies
them at higher depth with a CORRECT material_drop measurement (extends two
plies deep — the candidate move plus the engine's own predicted best
reply — since a piece only leaves the board on the opponent's move, not
the candidate move itself), and prints human-readable output (game
headers, SAN, eval gap, material_drop) for a manual quality check."""

import json
import sys
from pathlib import Path

import chess
import chess.engine
import chess.pgn

PGN_DIR = Path("/private/tmp/claude-501/-Users-999jammy-convert-chess/69488502-4c51-411f-8b91-b22bcdc9336e/scratchpad/legend_pgns/extracted")
SURVEY = json.loads(Path("scripts/outputs/play_like_a_legend_survey_v2.json").read_text())

PIECE_VALUES = {
    chess.PAWN: 1, chess.KNIGHT: 3, chess.BISHOP: 3,
    chess.ROOK: 5, chess.QUEEN: 9, chess.KING: 0,
}


def material_of(board, color):
    return sum(PIECE_VALUES[p.piece_type] for p in board.piece_map().values() if p.color == color)


WANT = sys.argv[1:] or ["Morphy", "Morphy", "Morphy", "Tal", "Shirov", "Fischer", "Kasparov", "PolgarJ", "Carlsen", "Anand", "Nakamura"]
DEPTH = 20

engine = chess.engine.SimpleEngine.popen_uci("/opt/homebrew/bin/stockfish")
engine.configure({"Threads": 4, "Hash": 256})


def find_game_for_fen(player, fen_before):
    path = PGN_DIR / f"{player}.pgn"
    with open(path, encoding="utf-8", errors="replace") as f:
        while True:
            game = chess.pgn.read_game(f)
            if game is None:
                return None
            board = game.board()
            for move in game.mainline_moves():
                if board.fen() == fen_before:
                    return game
                try:
                    board.push(move)
                except Exception:
                    break
    return None


count_by_player = {}
for player in WANT:
    idx = count_by_player.get(player, 0)
    count_by_player[player] = idx + 1
    samples = SURVEY.get(player, {}).get("sample_positions", [])
    if idx >= len(samples):
        print(f"-- {player}[{idx}]: no more samples --")
        continue
    s = samples[idx]
    fen_before = s["fen_before"]
    board = chess.Board(fen_before)
    mover_color = board.turn
    played_move = chess.Move.from_uci(s["played_uci"])
    san = board.san(played_move)

    legal = list(board.legal_moves)
    infos = engine.analyse(board, chess.engine.Limit(depth=DEPTH), multipv=len(legal), root_moves=legal)
    if not isinstance(infos, list):
        infos = [infos]
    scored = []
    pv_by_uci = {}
    for info in infos:
        pv = info.get("pv")
        if not pv:
            continue
        uci = pv[0].uci()
        cp = info["score"].pov(mover_color).score(mate_score=100000)
        if cp is None:
            continue
        scored.append((uci, cp))
        pv_by_uci[uci] = pv
    scored.sort(key=lambda m: -m[1])

    played_entry = next((c for u, c in scored if u == s["played_uci"]), None)
    best_uci, best_cp = scored[0]
    second_cp = scored[1][1] if len(scored) > 1 else -100000
    gap_d20 = best_cp - second_cp

    # correct material_drop: candidate move + engine's own predicted best
    # reply, not just the candidate move alone (a move can't remove its
    # own mover's material — only the opponent's next capture can).
    played_pv = pv_by_uci.get(s["played_uci"], [played_move])
    mat_before = material_of(board, mover_color)
    board_after = board.copy()
    for mv in played_pv[:2]:
        try:
            board_after.push(mv)
        except Exception:
            break
    mat_after = material_of(board_after, mover_color)
    material_drop_fixed = mat_before - mat_after

    game = find_game_for_fen(player, fen_before)

    print(f"=== {player} sample #{idx} ===")
    if game:
        h = game.headers
        print(f"  {h.get('White','?')} vs {h.get('Black','?')}, {h.get('Event','?')} {h.get('Date','?')}, Result {h.get('Result','?')}")
    print(f"  move {board.fullmove_number}{'.' if mover_color==chess.WHITE else '...'}  FEN: {fen_before}")
    print(f"  played: {san} ({s['played_uci']})")
    print(f"  depth12(orig): played_cp={s['played_cp']}  best={s['best_uci']}  best_cp={s['best_cp']}  gap={s['gap']}")
    print(f"  depth{DEPTH}:      played_cp={played_entry}  best={best_uci}  best_cp={best_cp}  gap={gap_d20}")
    print(f"  material_drop (2-ply, engine's predicted reply, FIXED calc) = {material_drop_fixed}")
    print(f"  original (buggy) material_drop stored = {s['material_drop']}")
    print(f"  is_played_best={s['played_uci']==best_uci}  is_large_gap(d{DEPTH})={gap_d20>=150}")
    print()

engine.quit()
