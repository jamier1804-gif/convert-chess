#!/usr/bin/env python3
"""
backfill_move_evals.py

Shared infrastructure for Scramble and Play Like a Legend: for every
position in scripts/outputs/real_positions.json (see
sample_real_positions.py), evaluate EVERY legal move — not just the best
one — and store the whole move -> eval map. Runtime for both modes is then
a lookup, no engine in the browser.

Technique: python-chess's engine.analyse(multipv=N, root_moves=legal_moves)
restricts + ranks the search to exactly the position's legal moves in ONE
search call (same trick already used by generate_position_eval_v5.py's
find_safe_move) — so this is ~2000 searches total, not ~60k.

Resumable: writes incrementally to the output file and skips FENs already
present on a re-run, since a full pass at depth 14 across ~2000 positions
takes on the order of an hour.

Run:
  python3 scripts/backfill_move_evals.py --depth 14
"""

import argparse
import json
import sys
import time
from pathlib import Path

import chess
import chess.engine

IN_PATH = Path("scripts/outputs/real_positions.json")
OUT_PATH = Path("scripts/outputs/move_evals.json")


def load_existing(path: Path) -> dict:
    if not path.exists():
        return {}
    try:
        return json.loads(path.read_text())
    except Exception:
        return {}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--stockfish", default="/opt/homebrew/bin/stockfish")
    ap.add_argument("--depth", type=int, default=14)
    ap.add_argument("--threads", type=int, default=4)
    ap.add_argument("--limit", type=int, default=0, help="cap positions processed this run (0 = all)")
    ap.add_argument("--out", default=str(OUT_PATH))
    args = ap.parse_args()

    positions = json.loads(IN_PATH.read_text())
    out_path = Path(args.out)
    results = load_existing(out_path)
    print(f"{len(positions)} sampled positions, {len(results)} already done.", file=sys.stderr)

    engine = chess.engine.SimpleEngine.popen_uci(args.stockfish)
    engine.configure({"Threads": args.threads, "Hash": 256})

    processed_this_run = 0
    t_start = time.time()
    try:
        for i, pos in enumerate(positions):
            fen = pos["fen"]
            if fen in results:
                continue
            if args.limit and processed_this_run >= args.limit:
                break

            board = chess.Board(fen)
            legal = list(board.legal_moves)
            if not legal:
                continue

            infos = engine.analyse(
                board, chess.engine.Limit(depth=args.depth),
                multipv=len(legal), root_moves=legal,
            )
            if not isinstance(infos, list):
                infos = [infos]

            side_sign = 1 if board.turn == chess.WHITE else -1
            moves_out = []
            for info in infos:
                pv = info.get("pv")
                if not pv:
                    continue
                uci = pv[0].uci()
                score = info["score"].pov(board.turn)
                cp = score.score(mate_score=100000)
                moves_out.append({"uci": uci, "cp": cp * side_sign if cp is not None else None})

            if not moves_out:
                continue
            moves_out.sort(key=lambda m: (m["cp"] is None, -(m["cp"] or 0) * side_sign))
            results[fen] = {
                "moves": moves_out,
                "bestUci": moves_out[0]["uci"],
                "sideToMove": "w" if board.turn == chess.WHITE else "b",
                "ply": pos.get("ply"),
            }
            processed_this_run += 1

            if processed_this_run % 25 == 0:
                out_path.write_text(json.dumps(results))
                elapsed = time.time() - t_start
                rate = processed_this_run / elapsed
                print(f"  {len(results)}/{len(positions)} done ({processed_this_run} this run, "
                      f"{rate:.2f}/s, ~{(len(positions) - len(results)) / max(rate, 0.01):.0f}s left)",
                      file=sys.stderr)
    finally:
        out_path.write_text(json.dumps(results))
        engine.quit()

    print(f"Done. {len(results)}/{len(positions)} positions have move evals -> {out_path}", file=sys.stderr)


if __name__ == "__main__":
    main()
