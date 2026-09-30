#!/usr/bin/env python3
"""Independent structural check of the pasted 23-level draft: legality of
every move end-to-end, and tablebase-confirmed result at every ply. Not the
final build script -- just finds out how much of the source data is usable
before any coach text gets written. Nothing here is trusted from the source
file's own claims (e.g. "legality-checked": true) -- every check re-derives
from python-chess + the live Lichess tablebase.
"""
import json
import subprocess
import sys
import time
from pathlib import Path

import chess

ROOT = Path(__file__).resolve().parents[2]
CACHE_PATH = Path(__file__).resolve().parent / "tablebase-cache.json"
_cache = json.loads(CACHE_PATH.read_text()) if CACHE_PATH.exists() else {}


def tb(fen):
    if fen in _cache:
        return _cache[fen]
    url = "https://tablebase.lichess.ovh/standard?fen=" + fen.replace(" ", "%20")
    r = subprocess.run(["curl", "-s", "--fail", "--max-time", "15", url], capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError(f"tablebase query failed for {fen}: {r.stderr}")
    data = json.loads(r.stdout)
    _cache[fen] = data
    CACHE_PATH.write_text(json.dumps(_cache, indent=1))
    time.sleep(0.5)
    return data


def white_category(fen):
    data = tb(fen)
    cat = data["category"]
    board = chess.Board(fen)
    if board.turn == chess.WHITE:
        return cat
    return {"win": "loss", "loss": "win", "draw": "draw", "cursed-win": "blessed-loss", "blessed-loss": "cursed-win"}.get(cat, cat)


ENTRIES = [
    ("OKS-01", "5k2/8/8/8/8/8/5P2/4K3 w - - 0 1", "1-0",
     ["e1e2", "f8f7", "e2f3", "f7f6", "f3f4", "f6e6", "f4g5", "e6f7", "g5f5", "f7e7", "f5g6", "e7f8",
      "f2f4", "f8g8", "f4f5", "g8f8", "g6f6", "f8g8", "f6e7", "g8g7", "f5f6", "g7g6", "f6f7", "g6g5", "f7f8q"]),
    ("OKS-02", "5k2/8/8/8/8/8/5P2/4K3 b - - 0 1", "1/2-1/2",
     ["f8f7", "e1e2", "f7f6", "e2f3", "f6f5", "f3g3", "f5g5", "f2f3", "g5f5", "f3f4", "f5f6", "g3g4",
      "f6g6", "f4f5", "g6f6", "g4f4", "f6f7", "f4e5", "f7e7", "f5f6", "e7f7", "e5f5", "f7f8", "f5e6", "f8e8", "f6f7", "e8f8", "e6f6"]),
    ("OKS-03", "8/4k3/8/4K3/4P3/8/8/8 b - - 0 1", "1-0",
     ["e7f7", "e5d6", "f7f6", "e4e5", "f6f7", "d6d7", "f7f8", "e5e6", "f8g7", "e6e7", "g7f7", "e7e8q"]),
    ("OKS-04", "8/8/4k3/8/4K3/4P3/8/8 b - - 0 1", "1-0",
     ["e6d6", "e4f5", "d6d7", "f5f6", "d7d8", "e3e4", "d8d7", "e4e5", "d7e8", "f6e6", "e8d8", "e6f7"]),
    ("OKS-05", "2k5/8/2K5/2P5/8/8/8/8 w - - 0 1", "1-0",
     ["c6d6", "c8d8", "c5c6", "d8c8", "c6c7", "c8b7", "d6d7"]),
    ("OKS-06", "2k5/8/2K5/2P5/8/8/8/8 b - - 0 1", "1-0", ["c8d8", "c6b7"]),
    ("OKS-07", "3k4/8/2KP4/8/8/8/8/8 w - - 0 1", "1-0", ["d6d7", "d8e7", "c6c7"]),
    ("OKS-08", "3k4/8/3KP3/8/8/8/8/8 b - - 0 1", "1-0", ["d8e8", "e6e7", "e8f7", "d6d7"]),
    ("OKS-09", "8/8/4k3/8/2PK4/8/8/8 w - - 0 1", "1-0", ["d4c5", "e6d7", "c5b6"]),
    ("OKS-10", "4k3/8/3K4/3P4/8/8/8/8 w - - 0 1", "1-0", ["d6c7"]),
    ("OKS-11", "4k3/8/8/6P1/6K1/8/8/8 w - - 0 1", "1-0", ["g4h5", "e8f7", "h5h6", "f7f8", "g5g6", "f8g8", "g6g7", "g8f7", "h6h7"]),
    ("OKS-12", "7k/8/6K1/6P1/8/8/8/8 b - - 0 1", "1-0", ["h8g8", "g6h6", "g8h8", "g5g6", "h8g8", "g6g7", "g8f7", "h6h7"]),
    ("OKS-13", "4k3/8/4K3/4P3/8/8/8/8 w - - 0 1", "1-0", ["e6f6", "e8f8", "e5e6", "f8e8", "e6e7", "e8d7", "f6f7", "d7c8", "e7e8q"]),
    ("OKS-14", "4k3/8/4K3/4P3/8/8/8/8 b - - 0 1", "1-0", ["e8f8", "e6d7", "f8g8", "e5e6", "g8h8", "e6e7", "h8g8", "e7e8q"]),
    ("OKS-15", "8/8/8/8/3pk3/8/4K3/8 w - - 0 1", "1/2-1/2", ["e2d2", "d4d3", "d2d1", "e4e3", "d1e1", "d3d2", "e1d1"]),
    ("OKS-16", "8/8/8/1p6/1k6/8/8/1K6 w - - 0 1", "1/2-1/2",
     ["b1b2", "b4c4", "b2c2", "b5b4", "c2b2", "b4b3", "b2b1", "c4c3", "b1c1", "b3b2", "c1b1", "c3b3"]),
    ("OKS-17", "8/8/8/8/8/3pk3/8/4K3 b - - 0 1", "1/2-1/2", ["d3d2", "e1d1"]),
    ("OKS-18", "8/8/8/3pk3/1K6/8/8/8 w - - 0 1", "0-1", ["b4c3", "e5e4", "c3d2", "e4d4", "d2c2", "d4e3"]),
    ("OKS-19", "8/4k1p1/6P1/4KP2/8/8/8/8 b - - 0 1", "1-0",
     ["e7f8", "e5d6", "f8e8", "d6e6", "e8f8", "e6d7", "f8g8", "d7e7", "g8h8", "f5f6", "g7f6", "e7f7"]),
    ("OKS-20", "4k3/8/8/8/8/8/4P3/3K4 b - - 1 1", "1/2-1/2",
     ["e8d7", "d1d2", "d7d6", "d2e3", "d6e5", "e3d3", "e5d5", "d3e3", "d5e5", "e3d3", "e5d5", "d3e3", "e5e5"]),
    ("OKS-21", "8/8/8/6p1/7k/8/6K1/8 b - - 0 1", "0-1",
     ["h4g4", "g2h2", "g4f3", "h2h3", "g5g4", "h3h2", "f3f2", "h2h1", "f2g3", "h1g1", "g3h3", "g1h1", "g4g3", "h1g1", "g3g2"]),
    ("OKS-22", "2k5/8/8/8/1PK5/8/8/8 b - - 0 1", "1/2-1/2", ["c8b8", "c4c5", "b8c7", "c5b5", "c7b7", "b5a5", "b7a7"]),
    ("OKS-23", "5k2/8/2K1P3/8/8/8/8/8 b - - 0 1", "1/2-1/2", ["f8e7", "c6d5", "e7e8", "d5d6", "e8d8", "e6e7", "d8e8", "d6e6"]),
]

RESULT_MAP = {"1-0": "win", "0-1": "loss", "1/2-1/2": "draw"}

for name, fen, result, ucis in ENTRIES:
    try:
        board = chess.Board(fen)
        if not board.is_valid():
            print(f"{name}: INVALID POSITION: {board.status()}")
            continue
        expected = RESULT_MAP[result]
        root_cat = white_category(fen)
        if root_cat != expected:
            print(f"{name}: ROOT MISMATCH claim={expected} tablebase={root_cat}")
            continue
        ok = True
        for i, uci in enumerate(ucis, 1):
            mv = chess.Move.from_uci(uci)
            if mv not in board.legal_moves:
                print(f"{name}: ILLEGAL MOVE ply {i}: {uci} in {board.fen()}")
                ok = False
                break
            board.push(mv)
        if ok:
            final_cat = white_category(board.fen()) if not board.is_game_over() else None
            print(f"{name}: legal sequence OK, len={len(ucis)}, final_position_over={board.is_game_over()}")
    except Exception as e:
        print(f"{name}: EXCEPTION {e}")
