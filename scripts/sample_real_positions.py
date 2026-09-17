#!/usr/bin/env python3
"""
sample_real_positions.py

Samples positions from REAL RATED GAMES (not a tactics puzzle database) for
the shared move-eval pipeline used by Scramble and Play Like a Legend.

Why not the puzzle DB: every position in a puzzle DB was pre-selected for
"there is a tactic here" — that hands the player the hardest part of the
real skill (noticing something is going on) for free. Real-game positions
carry no such selection bias; most of them are just positions, which is
exactly what Scramble needs (most legal moves are fine, a handful lose
material) and what a curated attacking game needs for Play Like a Legend
(the drama has to come from genuinely being there, not from a solved puzzle
wrapped in a different UI).

Source: https://database.lichess.org/standard/ monthly PGN dumps of real
rated games. Uses the smallest available file (2013-01, ~18MB compressed,
~121k games) — old games are still 100% real human play across a real
rating spread, and avoids downloading a multi-GB modern month.

Sampling: 1-2 positions per game, ply 12-70 (skips the pure opening — no
decision has really been made yet — and avoids picking from a game that's
already over), skewed toward the middlegame where "what's hanging" judgement
actually matters. Dedupes by FEN placement (ignoring move counters).

Run:
  python3 scripts/sample_real_positions.py --pgn path/to/lichess_db_standard_rated_2013-01.pgn --count 2000

Output: scripts/outputs/real_positions.json — a flat list of
  { fen, ply, white_elo, black_elo, game_result }
"""

import argparse
import json
import random
import sys
from pathlib import Path

import chess
import chess.pgn

MIN_PLY = 12
MAX_PLY = 70


def sample_from_game(game: chess.pgn.Game, want: int) -> list[dict]:
    board = game.board()
    positions = []
    ply = 0
    for move in game.mainline_moves():
        board.push(move)
        ply += 1
        if MIN_PLY <= ply <= MAX_PLY:
            positions.append({"fen": board.fen(), "ply": ply})
    if not positions:
        return []
    random.shuffle(positions)
    picked = positions[:want]
    headers = game.headers
    for p in picked:
        p["white_elo"] = headers.get("WhiteElo", "")
        p["black_elo"] = headers.get("BlackElo", "")
        p["game_result"] = headers.get("Result", "")
    return picked


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pgn", required=True)
    ap.add_argument("--count", type=int, default=2000)
    ap.add_argument("--per-game", type=int, default=1)
    ap.add_argument("--out", default="scripts/outputs/real_positions.json")
    args = ap.parse_args()

    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)

    seen_placements: set[str] = set()
    results: list[dict] = []
    games_scanned = 0

    with open(args.pgn, encoding="utf-8", errors="replace") as f:
        while len(results) < args.count:
            game = chess.pgn.read_game(f)
            if game is None:
                break
            games_scanned += 1
            if games_scanned % 5000 == 0:
                print(f"  scanned {games_scanned} games, {len(results)} positions kept…", file=sys.stderr)

            for pos in sample_from_game(game, args.per_game):
                placement = pos["fen"].split(" ")[0]
                if placement in seen_placements:
                    continue
                seen_placements.add(placement)
                results.append(pos)
                if len(results) >= args.count:
                    break

    random.shuffle(results)
    out_path.write_text(json.dumps(results))
    print(f"Scanned {games_scanned} games, wrote {len(results)} positions -> {out_path}", file=sys.stderr)


if __name__ == "__main__":
    main()
