#!/usr/bin/env python3
"""
generate_play_like_a_legend_pool.py

Builds static/play-like-a-legend-pool.json from PGN Mentor player files.

Pipeline (see project brief + the depth-12 checkpoint that found two real
bugs before this got locked in):
  Phase A (cheap, no engine) per game:
    - decisive result only (no draws)
    - under ~45 full moves
    - material still on the board at the end (not a bare-king finish)
    - the winner's move immediately preceding a material-losing capture by
      the loser (the actual sac moment, not the aftermath — see below)
  Phase B (engine), two stages per Phase-A survivor:
    - stage 1 (cheap, depth ~12): multipv over every legal move at the
      position before the winner's move (same technique as
      backfill_move_evals.py). Reject mate-adjacent evals (meaningless as
      a "surprising move" signal — mate-in-N is Mate Rush's territory) and
      anything under LARGE_GAP_CP. Cheap pre-filter, most candidates die
      here.
    - stage 2 (expensive, depth ~18-20) on stage-1 survivors only: rerun
      the same multipv at real depth and require the gap to clear
      DEEP_GAP_CP — a buffer well above the stage-1 cutoff, not just the
      same threshold re-checked, since a position sitting right at 150 at
      depth 12 can still be sitting at 155 at depth 20 and that's still
      noise. A concrete case (Morphy Nfd6+: 183cp at depth 12, 52cp at
      depth 20) is what this two-stage gate exists to catch.

material_drop is measured two plies deep — the candidate move plus the
engine's OWN predicted best reply — because a piece is only removed from
the board on the opponent's move, not the candidate move itself; pushing
just the candidate move structurally cannot show a drop and an earlier
version of this script did exactly that, silently disabling the
sacrifice signal entirely. It is a ranking signal now, not a gate: prefer
positions where real material was given up (the mode's most exciting
positions), but don't require it, since real sacrifices sometimes only
pay off beyond a 2-ply window and there are also genuinely brilliant
quiet moves worth including.

Run:
  python3 scripts/generate_play_like_a_legend_pool.py \
    --pgn-dir /path/to/extracted/pgns --out static/play-like-a-legend-pool.json
"""

import argparse
import json
import sys
import time
from pathlib import Path

import chess
import chess.engine
import chess.pgn

PIECE_VALUES = {
    chess.PAWN: 1, chess.KNIGHT: 3, chess.BISHOP: 3,
    chess.ROOK: 5, chess.QUEEN: 9, chess.KING: 0,
}

MAX_FULLMOVES = 45
MIN_PLY = 20              # skip the opening (~move 10)
MIN_SAC_DEFICIT = 3       # a single capture must cost the winner a minor piece's worth or more
MIN_PLY_GAP = 10          # two candidates from the same game must be this many plies apart
MAX_CANDIDATES_PER_GAME = 3
END_MATERIAL_MIN = 6      # non-pawn material remaining (both sides) at the final position

SHALLOW_DEPTH = 12
SHALLOW_GAP_CP = 150
DEEP_DEPTH = 18
DEEP_GAP_CP = 200          # buffer above SHALLOW_GAP_CP, not the same threshold re-asked
MATE_CP_CEILING = 3000     # anything past this is mate-adjacent, not a "surprising move" signal
ANALYSE_TIME_CAP_SECS = 20  # per-position safety net; a normal position finishes well under this


def material_by_color(board: chess.Board):
    totals = {chess.WHITE: 0, chess.BLACK: 0}
    for piece in board.piece_map().values():
        totals[piece.color] += PIECE_VALUES[piece.piece_type]
    return totals


def non_pawn_material(board: chess.Board):
    total = 0
    for piece in board.piece_map().values():
        if piece.piece_type not in (chess.PAWN, chess.KING):
            total += PIECE_VALUES[piece.piece_type]
    return total


def phase_a_screen(game):
    """Returns up to MAX_CANDIDATES_PER_GAME dicts, one per detected sac
    moment, or [] if the game doesn't pass the game-level pre-screen."""
    result = game.headers.get("Result", "*")
    if result == "1-0":
        winner = chess.WHITE
    elif result == "0-1":
        winner = chess.BLACK
    else:
        return []

    moves = list(game.mainline_moves())
    if len(moves) < MIN_PLY + 2:
        return []
    if (len(moves) + 1) // 2 > MAX_FULLMOVES:
        return []

    meta = {
        "white": game.headers.get("White", "?"),
        "black": game.headers.get("Black", "?"),
        "event": game.headers.get("Event", "?"),
        "date": game.headers.get("Date", "?"),
        "result": result,
    }

    loser = not winner
    board = game.board()
    prev_deficit = 0
    last_winner_move = None
    candidates = []
    last_candidate_ply = -1000
    for ply, move in enumerate(moves, start=1):
        mover = board.turn
        board_before = board.copy()
        try:
            board.push(move)
        except Exception:
            return []

        if mover == winner:
            last_winner_move = {"ply": ply, "board_before": board_before, "uci": move.uci()}
            continue

        # mover == loser: this is the only ply where winner's own material
        # can drop (the loser just captured something). Grading the
        # winner's LAST move (recorded above, one ply earlier) is grading
        # the actual sac — grading anything at this ply would be grading
        # the aftermath, one ply too late.
        mat = material_by_color(board)
        deficit = mat[loser] - mat[winner]  # positive = winner materially down
        jump = deficit - prev_deficit
        prev_deficit = deficit
        if jump >= MIN_SAC_DEFICIT and last_winner_move and last_winner_move["ply"] >= MIN_PLY:
            if last_winner_move["ply"] - last_candidate_ply >= MIN_PLY_GAP:
                candidates.append({
                    "ply": last_winner_move["ply"],
                    "jump": jump,
                    "fen_before": last_winner_move["board_before"].fen(),
                    "uci": last_winner_move["uci"],
                    "player_color": "w" if winner == chess.WHITE else "b",
                    **meta,
                })
                last_candidate_ply = last_winner_move["ply"]

    if not candidates:
        return []
    if non_pawn_material(board) < END_MATERIAL_MIN:
        return []

    candidates.sort(key=lambda c: -c["jump"])
    return candidates[:MAX_CANDIDATES_PER_GAME]


def load_games(pgn_path):
    games = []
    with open(pgn_path, encoding="utf-8", errors="replace") as f:
        while True:
            game = chess.pgn.read_game(f)
            if game is None:
                break
            games.append(game)
    return games


def analyse_all_moves(engine, board, depth):
    """multipv over every legal move — same technique as
    backfill_move_evals.py. Returns (scored, pv_by_uci) sorted best-first,
    or (None, None) if there are no legal moves or nothing scored."""
    legal = list(board.legal_moves)
    if not legal:
        return None, None
    # time cap alongside depth: a handful of positions (long forced lines,
    # fortress-like structures) can make a fixed-depth multipv search
    # balloon well past its normal cost — this bounds the worst case
    # without changing the result for any normal position, which just
    # finishes well under the cap anyway.
    infos = engine.analyse(
        board, chess.engine.Limit(depth=depth, time=ANALYSE_TIME_CAP_SECS),
        multipv=len(legal), root_moves=legal,
    )
    if not isinstance(infos, list):
        infos = [infos]

    scored = []
    pv_by_uci = {}
    for info in infos:
        pv = info.get("pv")
        if not pv:
            continue
        uci = pv[0].uci()
        cp = info["score"].pov(board.turn).score(mate_score=100000)
        if cp is None:
            continue
        scored.append((uci, cp))
        pv_by_uci[uci] = pv
    if not scored:
        return None, None
    scored.sort(key=lambda m: -m[1])
    return scored, pv_by_uci


def material_drop_two_ply(board, mover_color, played_pv):
    """How much material the mover gives up under the engine's own
    predicted best reply (2 plies: the candidate move + the reply) — NOT
    just the candidate move alone, since a move can't remove its own
    mover's material; only the opponent's capturing reply can."""
    mat_before = material_by_color(board)[mover_color]
    board_after = board.copy()
    for mv in played_pv[:2]:
        try:
            board_after.push(mv)
        except Exception:
            break
    mat_after = material_by_color(board_after)[mover_color]
    return mat_before - mat_after


def evaluate_candidate(engine, cand, shallow_depth, deep_depth):
    """Two-stage verification. Returns an accepted pool-entry dict, or
    None if the candidate is rejected at either stage."""
    board = chess.Board(cand["fen_before"])
    mover_color = board.turn
    played_uci = cand["uci"]

    scored, pv_by_uci = analyse_all_moves(engine, board, shallow_depth)
    if not scored:
        return None
    played_cp = next((cp for u, cp in scored if u == played_uci), None)
    if played_cp is None:
        return None
    best_uci, best_cp = scored[0]
    second_cp = scored[1][1] if len(scored) > 1 else -100000
    # check ALL three of best/played/second against the mate ceiling — a
    # huge gap where the second-best move is itself mate-adjacent (every
    # other legal move loses outright) is "only one move survives", not
    # "one move stands out among winning options". Only checking best/
    # played and not second let exactly this degenerate case through.
    if abs(best_cp) >= MATE_CP_CEILING or abs(played_cp) >= MATE_CP_CEILING or abs(second_cp) >= MATE_CP_CEILING:
        return None
    if best_uci != played_uci:
        return None
    if best_cp - second_cp < SHALLOW_GAP_CP:
        return None

    # stage 2: re-verify at real depth, with a buffer above the stage-1
    # cutoff so positions sitting right at the boundary don't ride
    # shallow-search noise through.
    scored, pv_by_uci = analyse_all_moves(engine, board, deep_depth)
    if not scored:
        return None
    played_cp = next((cp for u, cp in scored if u == played_uci), None)
    if played_cp is None:
        return None
    best_uci, best_cp = scored[0]
    second_cp = scored[1][1] if len(scored) > 1 else -100000
    if abs(best_cp) >= MATE_CP_CEILING or abs(played_cp) >= MATE_CP_CEILING or abs(second_cp) >= MATE_CP_CEILING:
        return None
    if best_uci != played_uci:
        return None
    gap = best_cp - second_cp
    if gap < DEEP_GAP_CP:
        return None

    material_drop = material_drop_two_ply(board, mover_color, pv_by_uci.get(played_uci, []))

    # Everything above compares moves within a single position, so mover
    # POV throughout is fine there — but STORAGE has to match the shared
    # convention every other reader in this codebase already assumes
    # (backfill_move_evals.py, and Scramble's Supabase move_evals rows):
    # cp values in White's perspective, converted once here, not left for
    # the client to get right at comparison time. Getting this backwards
    # is exactly the class of bug flagged in the project brief (Convert
    # It's double sign-flip turning winning evals into phantom blunders).
    side_sign = 1 if mover_color == chess.WHITE else -1

    return {
        "fen": cand["fen_before"],
        "playedUci": played_uci,
        "playedCp": played_cp * side_sign,          # White POV
        "gap": gap,                                  # mover-POV magnitude, always >=0 — not a White-POV eval
        "materialDrop": material_drop,                # always >=0, mover's own material given up
        "sideToMove": cand["player_color"],
        "ply": cand["ply"],
        "player": cand.get("_player"),
        "white": cand["white"],
        "black": cand["black"],
        "event": cand["event"],
        "date": cand["date"],
        "result": cand["result"],
        "moves": [{"uci": u, "cp": cp * side_sign} for u, cp in scored],  # White POV
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pgn-dir", required=True)
    ap.add_argument("--players", nargs="+", default=None,
                    help="filenames (without .pgn) to include; default = all in --pgn-dir")
    ap.add_argument("--stockfish", default="/opt/homebrew/bin/stockfish")
    ap.add_argument("--shallow-depth", type=int, default=SHALLOW_DEPTH)
    ap.add_argument("--deep-depth", type=int, default=DEEP_DEPTH)
    ap.add_argument("--max-candidates-per-player", type=int, default=0,
                    help="cap Phase B calls per player (0 = no cap, process every raw candidate)")
    ap.add_argument("--out", default="static/play-like-a-legend-pool.json")
    ap.add_argument("--report-out", default="scripts/outputs/play_like_a_legend_build_report.json")
    args = ap.parse_args()

    pgn_dir = Path(args.pgn_dir)
    players = args.players or sorted(p.stem for p in pgn_dir.glob("*.pgn"))

    engine = chess.engine.SimpleEngine.popen_uci(args.stockfish)
    engine.configure({"Threads": 4, "Hash": 256})

    pool = []
    report = {}
    try:
        for player in players:
            path = pgn_dir / f"{player}.pgn"
            if not path.exists():
                print(f"skip {player}: no file at {path}", file=sys.stderr)
                continue
            t0 = time.time()
            games = load_games(path)
            n_games = len(games)

            phase_a_candidates = []
            for game in games:
                phase_a_candidates.extend(phase_a_screen(game))
            for c in phase_a_candidates:
                c["_player"] = player

            to_check = phase_a_candidates
            if args.max_candidates_per_player:
                to_check = to_check[: args.max_candidates_per_player]

            accepted = []
            for i, cand in enumerate(to_check):
                r = evaluate_candidate(engine, cand, args.shallow_depth, args.deep_depth)
                if r:
                    accepted.append(r)
                if (i + 1) % 100 == 0:
                    print(f"  {player}: {i + 1}/{len(to_check)} checked, {len(accepted)} accepted so far",
                          file=sys.stderr)

            entry = {
                "games_total": n_games,
                "phase_a_candidates": len(phase_a_candidates),
                "checked": len(to_check),
                "accepted": len(accepted),
                "accept_pct_of_checked": round(100 * len(accepted) / len(to_check), 1) if to_check else 0,
                "accept_pct_of_games": round(100 * len(accepted) / n_games, 2) if n_games else 0,
                "elapsed_secs": round(time.time() - t0, 1),
            }
            report[player] = entry
            print(f"{player}: {json.dumps(entry)}", file=sys.stderr)

            # rank within player by material given up — the exciting ones
            # float to the top; not a gate, just an ordering.
            accepted.sort(key=lambda e: -e["materialDrop"])
            pool.extend(accepted)
    finally:
        engine.quit()

    for i, entry in enumerate(pool):
        entry["id"] = f"legend-{i}"

    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(pool))
    print(f"\nWrote {len(pool)} pool entries -> {out_path}", file=sys.stderr)

    report_path = Path(args.report_out)
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(json.dumps(report, indent=2))
    print(f"Wrote build report -> {report_path}", file=sys.stderr)


if __name__ == "__main__":
    main()
