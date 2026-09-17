#!/usr/bin/env python3
"""
enrich_play_like_a_legend_pool.py

Adds real, engine-grounded explanation data (`topLines`) to every entry in
the already-built static/play-like-a-legend-pool.json — without touching
the expensive part (the 256 already-verified positions) or re-running the
5-hour selection pipeline in generate_play_like_a_legend_pool.py.

Second rewrite of this script. The first version (a) auto-played a real
historical continuation for the player to watch, and (b) attached a
one-line templated "summary" per candidate move ("keeps a clear, lasting
advantage"). Both were rejected after an actual playtest: a script the
player can't deviate from isn't interaction, and a sentence that restates
the eval in words isn't an explanation — see feedback_sustained_interaction_
rule in project memory. The fix moves "keep playing" to a LIVE engine in
the browser (src/lib/legend/liveDefense.ts) so the opponent can react to
literally anything the player does, and moves explanation generation to
one shared client-side function (describeLine in playLikeALegend.ts) that
works identically on this offline-computed PV and any live-engine PV — so
there's exactly one place that turns "a PV + a cp" into words, not two
that can drift out of sync.

What this script actually does now: for each entry's own opening position
(no continuation walk, no PGN lookup needed), multipv over every legal
move (same technique as the original build), and for the top few
candidates, store the actual principal variation (a UCI move list) — not
a pre-baked description. The description is computed later, client-side,
from the real line.

Run:
  python3 scripts/enrich_play_like_a_legend_pool.py \
    --pool static/play-like-a-legend-pool.json
"""

import argparse
import json
import sys
import time
from pathlib import Path

import chess
import chess.engine

ENRICH_DEPTH = 14            # shallower than the build's depth-18 gate: nothing is rejected here
ANALYSE_TIME_CAP_SECS = 15
TOP_LINES = 3                # how many candidate moves per position get a stored PV
PV_PLIES = 6                 # how many plies of each candidate's PV get stored


def analyse_position(engine, fen: str, depth: int):
    """multipv over every legal move — same technique as the original
    build. Returns (moves_white_pov, top_lines) or (None, None)."""
    board = chess.Board(fen)
    mover_color = board.turn
    legal = list(board.legal_moves)
    if not legal:
        return None, None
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
        cp = info["score"].pov(mover_color).score(mate_score=100000)
        if cp is None:
            continue
        scored.append((uci, cp))
        pv_by_uci[uci] = pv
    if not scored:
        return None, None
    scored.sort(key=lambda m: -m[1])

    side_sign = 1 if mover_color == chess.WHITE else -1
    moves_white_pov = [{"uci": u, "cp": cp * side_sign} for u, cp in scored]

    top_lines = []
    for uci, cp in scored[:TOP_LINES]:
        try:
            san = board.san(chess.Move.from_uci(uci))
        except Exception:
            san = uci
        pv = [mv.uci() for mv in pv_by_uci.get(uci, [])[:PV_PLIES]]
        top_lines.append({"uci": uci, "san": san, "cp": cp * side_sign, "pv": pv})

    return moves_white_pov, top_lines


def enrich_entry(engine, entry):
    _, top_lines = analyse_position(engine, entry["fen"], ENRICH_DEPTH)
    if top_lines is None:
        return None
    entry["topLines"] = top_lines
    entry.pop("continuation", None)  # historical replay is gone — defense is live now
    return entry


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pool", default="static/play-like-a-legend-pool.json")
    ap.add_argument("--stockfish", default="/opt/homebrew/bin/stockfish")
    ap.add_argument("--out", default=None, help="defaults to overwriting --pool")
    args = ap.parse_args()

    pool = json.loads(Path(args.pool).read_text())

    engine = chess.engine.SimpleEngine.popen_uci(args.stockfish)
    engine.configure({"Threads": 4, "Hash": 256})

    enriched = []
    dropped = 0
    t0 = time.time()
    try:
        for i, entry in enumerate(pool):
            result = enrich_entry(engine, entry)
            if result is None:
                dropped += 1
                continue
            enriched.append(result)
            if (i + 1) % 20 == 0:
                elapsed = time.time() - t0
                print(f"  {i + 1}/{len(pool)} processed, {len(enriched)} enriched, {dropped} dropped, "
                      f"{elapsed:.0f}s elapsed", file=sys.stderr)
    finally:
        engine.quit()

    print(f"Done: {len(enriched)} enriched, {dropped} dropped (no legal moves scored)", file=sys.stderr)

    out_path = Path(args.out) if args.out else Path(args.pool)
    out_path.write_text(json.dumps(enriched))
    print(f"Wrote {len(enriched)} enriched entries -> {out_path}", file=sys.stderr)


if __name__ == "__main__":
    main()
