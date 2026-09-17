#!/usr/bin/env python3
"""
generate_position_eval_v4.py

Position Evaluation drills, v4.

v3's multi-select "pick all applicable reasons" was still ambiguous in
practice: the reason pool was dominated by one catch-all label ("piece
activity"), so most positions only ever had one true answer anyway, and the
multi-select UI didn't earn its complexity.

v4 switches to Silman-style IMBALANCES: four independent axes — material,
king safety, pawn structure, piece activity — each judged separately as
'white' | 'black' | 'neutral'. This kills the ambiguity structurally: every
axis has its own objective ground truth computed straight from the board (not
tied to who's "winning" overall), so there's no "did you pick the exact right
combination" problem. The player sets each axis independently (a 3-way
toggle) and is graded per-axis.

Magnitude buckets (centipawn absolute value, from White's POV) are kept only
as descriptive metadata (used for the stability check and difficulty):
  equal    : |cp| < 75
  slight   : 75 <= |cp| < 200
  clear    : 200 <= |cp| < 500
  winning  : |cp| >= 500

Stockfish depth 20.

Run:
  python3 scripts/generate_position_eval_v4.py --csv path/to/lichess_db_puzzle.csv[.zst]

Then in Supabase SQL editor: paste scripts/outputs/position_eval_v4.sql.
"""

from __future__ import annotations

import argparse
import csv
import io
import random
import sys
from collections import Counter
from dataclasses import dataclass
from pathlib import Path
from typing import Iterator

import chess
import chess.engine
import zstandard

# ---------------------------------------------------------------------------
# Tunables
# ---------------------------------------------------------------------------

TARGET = {"white": 300, "black": 300, "equal": 200}
STOCKFISH_DEPTH = 20

# Magnitude thresholds (absolute cp)
SLIGHT_LO  = 75
CLEAR_LO   = 200
WINNING_LO = 500

# Eval stability check: re-evaluate at depth 12 too; if magnitude bucket differs,
# the position is too noisy to use.
STABILITY_DEPTH = 12

PIECE_VALUES = {
    chess.QUEEN: 9, chess.ROOK: 5, chess.BISHOP: 3, chess.KNIGHT: 3, chess.PAWN: 1,
}

# The four Silman-style imbalance axes, in the order the UI presents them.
IMBALANCE_AXES = ["material", "king_safety", "pawn_structure", "piece_activity"]

OUTPUT_DIR = Path(__file__).parent / "outputs"
SQL_PATH = OUTPUT_DIR / "position_eval_v4.sql"
PREVIEW_PATH = OUTPUT_DIR / "position_eval_v4_preview.txt"


# ---------------------------------------------------------------------------
# Dataclass
# ---------------------------------------------------------------------------

@dataclass
class Drill:
    fen: str
    eval_cp: int
    side: str                # 'white' | 'black' | 'equal' (metadata)
    magnitude: str           # 'equal' | 'slight' | 'clear' | 'winning' (metadata)
    imbalances: dict[str, str]  # axis -> 'white' | 'black' | 'neutral'
    difficulty: int
    source_puzzle_id: str


# ---------------------------------------------------------------------------
# CSV streaming
# ---------------------------------------------------------------------------

def open_csv(path: str) -> Iterator[dict]:
    p = Path(path)
    if p.suffix == ".zst":
        dctx = zstandard.ZstdDecompressor()
        with open(p, "rb") as fh:
            stream = dctx.stream_reader(fh)
            text = io.TextIOWrapper(stream, encoding="utf-8")
            yield from csv.DictReader(text)
    else:
        with open(p, newline="", encoding="utf-8") as fh:
            yield from csv.DictReader(fh)


# ---------------------------------------------------------------------------
# Filters
# ---------------------------------------------------------------------------

def _light_filter(row: dict) -> bool:
    try:
        rating = int(row.get("Rating", 0))
        rd = float(row.get("RatingDeviation", 999))
        moves = row.get("Moves", "").strip().split()
    except (ValueError, KeyError):
        return False
    if not (800 <= rating <= 1800):
        return False
    if rd >= 100:
        return False
    if len(moves) < 4:
        return False
    return True


# ---------------------------------------------------------------------------
# Stockfish
# ---------------------------------------------------------------------------

def _open_stockfish() -> chess.engine.SimpleEngine:
    import shutil
    sf = shutil.which("stockfish")
    if sf is None:
        sys.exit("stockfish not found in PATH")
    return chess.engine.SimpleEngine.popen_uci(sf)


def evaluate(engine: chess.engine.SimpleEngine, board: chess.Board, depth: int) -> int | None:
    """Return cp from White's POV at the given depth, or None on forced mate."""
    info = engine.analyse(board, chess.engine.Limit(depth=depth))
    score = info["score"].white()
    if score.is_mate():
        return None
    return score.score()


# ---------------------------------------------------------------------------
# Categorisation
# ---------------------------------------------------------------------------

def categorise(cp: int) -> tuple[str, str]:
    """Return (side, magnitude) for a given cp from white's POV."""
    abs_cp = abs(cp)
    if abs_cp < SLIGHT_LO:
        return "equal", "equal"
    if cp > 0:
        side = "white"
    else:
        side = "black"
    if abs_cp >= WINNING_LO:
        magnitude = "winning"
    elif abs_cp >= CLEAR_LO:
        magnitude = "clear"
    else:
        magnitude = "slight"
    return side, magnitude


# ---------------------------------------------------------------------------
# Reason detection
# ---------------------------------------------------------------------------

def _material_score(board: chess.Board, color: chess.Color) -> int:
    return sum(
        len(board.pieces(pt, color)) * v for pt, v in PIECE_VALUES.items()
    )


def _has_passed_pawn(board: chess.Board, color: chess.Color) -> bool:
    own = board.pieces(chess.PAWN, color)
    opp = board.pieces(chess.PAWN, not color)
    for sq in own:
        f, r = chess.square_file(sq), chess.square_rank(sq)
        blocked = False
        for osq in opp:
            of, orank = chess.square_file(osq), chess.square_rank(osq)
            if abs(of - f) <= 1:
                if color == chess.WHITE and orank > r:
                    blocked = True; break
                if color == chess.BLACK and orank < r:
                    blocked = True; break
        if not blocked:
            return True
    return False


def _king_shield(board: chess.Board, color: chess.Color) -> int:
    k = board.king(color)
    if k is None:
        return 0
    kf, kr = chess.square_file(k), chess.square_rank(k)
    shield_rank = kr + 1 if color == chess.WHITE else kr - 1
    if not (0 <= shield_rank <= 7):
        return 0
    cnt = 0
    for f in range(max(0, kf - 1), min(7, kf + 1) + 1):
        sq = chess.square(f, shield_rank)
        p = board.piece_at(sq)
        if p and p.piece_type == chess.PAWN and p.color == color:
            cnt += 1
    return cnt


def _weak_pawns(board: chess.Board, color: chess.Color) -> int:
    pawns = board.pieces(chess.PAWN, color)
    files = [chess.square_file(s) for s in pawns]
    fc = Counter(files)
    weak = 0
    for f, c in fc.items():
        if c > 1:
            weak += c - 1
        if (f - 1) not in fc and (f + 1) not in fc:
            weak += 1
    return weak


def _mobility(board: chess.Board, color: chess.Color) -> int:
    if board.turn == color:
        return board.legal_moves.count()
    board.turn = color
    n = board.legal_moves.count()
    board.turn = not color
    return n


def _axis_side(diff: float, threshold: float) -> str:
    """Shared thresholding: diff is always White-minus-Black."""
    if diff >= threshold:
        return "white"
    if diff <= -threshold:
        return "black"
    return "neutral"


def compute_imbalances(board: chess.Board) -> dict[str, str]:
    """Judge each Silman-style axis independently, straight from the board —
    NOT tied to who's winning overall. This is what kills the ambiguity: every
    axis has one objective ground truth, so there's no "right combination" to
    guess, just four independent calls the player can each get right or wrong.
    """
    material_diff = _material_score(board, chess.WHITE) - _material_score(board, chess.BLACK)

    white_passed = _has_passed_pawn(board, chess.WHITE)
    black_passed = _has_passed_pawn(board, chess.BLACK)
    white_weak = _weak_pawns(board, chess.WHITE)
    black_weak = _weak_pawns(board, chess.BLACK)
    # Positive = White's structure is better (fewer weaknesses, has the passer).
    structure_diff = (black_weak - white_weak) + 2 * (int(white_passed) - int(black_passed))

    white_shield = _king_shield(board, chess.WHITE)
    black_shield = _king_shield(board, chess.BLACK)
    safety_diff = white_shield - black_shield

    white_mobility = _mobility(board, chess.WHITE)
    black_mobility = _mobility(board, chess.BLACK)
    activity_diff = white_mobility - black_mobility

    return {
        "material": _axis_side(material_diff, 3),
        "king_safety": _axis_side(safety_diff, 2),
        "pawn_structure": _axis_side(structure_diff, 2),
        "piece_activity": _axis_side(activity_diff, 5),
    }


# ---------------------------------------------------------------------------
# Output
# ---------------------------------------------------------------------------

def _q(s: str) -> str:
    return s.replace("'", "''")


def _pg_jsonb(imbalances: dict[str, str]) -> str:
    import json
    return f"'{_q(json.dumps(imbalances))}'::jsonb"


SCHEMA_SQL = """\
-- Position Evaluation v4 — eval-bar guess (client-scored) + Silman-style imbalance axes.
-- Drops the v3 table and recreates with `imbalances` as a per-axis white/black/neutral map.

DROP TABLE IF EXISTS position_eval_drills;

CREATE TABLE position_eval_drills (
  id              SERIAL PRIMARY KEY,
  fen             TEXT NOT NULL,
  eval_cp         INTEGER NOT NULL,
  side            TEXT NOT NULL,        -- 'white' | 'black' | 'equal' (metadata)
  magnitude       TEXT NOT NULL,        -- 'equal' | 'slight' | 'clear' | 'winning' (metadata)
  imbalances      JSONB NOT NULL,       -- {material, king_safety, pawn_structure, piece_activity} -> white|black|neutral
  difficulty      INTEGER NOT NULL,
  source_puzzle_id TEXT,
  created_at      TIMESTAMP DEFAULT NOW()
);
"""


def write_sql(drills: list[Drill]) -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    lines = [SCHEMA_SQL, ""]
    for d in drills:
        lines.append(
            "INSERT INTO position_eval_drills "
            "(fen, eval_cp, side, magnitude, imbalances, difficulty, source_puzzle_id) VALUES ("
            f"'{_q(d.fen)}', {d.eval_cp}, '{_q(d.side)}', '{_q(d.magnitude)}', "
            f"{_pg_jsonb(d.imbalances)}, {d.difficulty}, '{_q(d.source_puzzle_id)}'"
            ");"
        )
    SQL_PATH.write_text("\n".join(lines) + "\n")
    print(f"  SQL  → {SQL_PATH}  ({len(drills)} rows)")


def write_preview(drills: list[Drill]) -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    lines = ["POSITION EVALUATION v4 — PREVIEW", "=" * 60, ""]
    sample = drills[:10]
    for i, d in enumerate(sample, 1):
        imb = ", ".join(f"{k}={v}" for k, v in d.imbalances.items())
        lines += [
            f"── Drill {i} ─────────────────────────────────────────",
            f"FEN          : {d.fen}",
            f"Eval         : {d.side.upper()} / {d.magnitude}  ({d.eval_cp:+d} cp)",
            f"Imbalances   : {imb}",
            f"Difficulty   : {d.difficulty}",
            f"Source       : {d.source_puzzle_id}",
            "",
        ]
    PREVIEW_PATH.write_text("\n".join(lines))
    print(f"  Preview → {PREVIEW_PATH}")


def print_summary(drills: list[Drill], skipped: Counter) -> None:
    by_side = Counter(d.side for d in drills)
    by_mag  = Counter(d.magnitude for d in drills)
    print("\n=== SUMMARY ===")
    print(f"  Total drills : {len(drills)}")
    print(f"  By side      : {dict(by_side)}")
    print(f"  By magnitude : {dict(by_mag)}")
    print("\n  Skipped:")
    for k, v in skipped.most_common():
        print(f"    {k:<28} {v}")


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--csv", required=True, help="Path to lichess_db_puzzle.csv[.zst]")
    args = parser.parse_args()

    random.seed(42)

    collected: dict[str, list[Drill]] = {"white": [], "black": [], "equal": []}
    skipped: Counter = Counter()

    def done() -> bool:
        return all(len(collected[k]) >= TARGET[k] for k in TARGET)

    engine = _open_stockfish()
    processed = 0
    print(f"Streaming {args.csv} (depth {STOCKFISH_DEPTH}) …")

    try:
        for row in open_csv(args.csv):
            if done():
                break
            if not _light_filter(row):
                skipped["light_filter"] += 1
                continue

            fen = row.get("FEN", "").strip()
            if not fen:
                skipped["no_fen"] += 1
                continue
            try:
                board = chess.Board(fen)
            except Exception:
                skipped["bad_fen"] += 1
                continue

            if len(board.piece_map()) < 10:
                skipped["too_few_pieces"] += 1
                continue

            # Deep eval
            cp_deep = evaluate(engine, board, STOCKFISH_DEPTH)
            if cp_deep is None:
                skipped["forced_mate"] += 1
                continue

            side, magnitude = categorise(cp_deep)
            cat = side  # category key for bucket targets

            if len(collected[cat]) >= TARGET[cat]:
                skipped[f"category_full_{cat}"] += 1
                continue

            # Stability check — discard if shallow eval lands in a different bucket
            cp_shallow = evaluate(engine, board, STABILITY_DEPTH)
            if cp_shallow is None:
                skipped["unstable_mate"] += 1
                continue
            shallow_side, shallow_mag = categorise(cp_shallow)
            if shallow_side != side or shallow_mag != magnitude:
                skipped["unstable_bucket"] += 1
                continue

            imbalances = compute_imbalances(board)

            try:
                rating = int(row.get("Rating", 1200))
            except ValueError:
                rating = 1200

            collected[cat].append(Drill(
                fen=fen,
                eval_cp=cp_deep,
                side=side,
                magnitude=magnitude,
                imbalances=imbalances,
                difficulty=rating,
                source_puzzle_id=row.get("PuzzleId", ""),
            ))
            processed += 1
            if processed % 25 == 0:
                counts = {k: len(v) for k, v in collected.items()}
                print(f"  processed={processed}  {counts}", flush=True)

    finally:
        engine.quit()

    all_drills = collected["white"] + collected["black"] + collected["equal"]
    random.shuffle(all_drills)

    write_sql(all_drills)
    write_preview(all_drills)
    print_summary(all_drills, skipped)


if __name__ == "__main__":
    main()
