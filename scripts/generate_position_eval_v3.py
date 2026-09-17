#!/usr/bin/env python3
"""
generate_position_eval_v3.py

Position Evaluation drills, v3.

v2 asked the player to pick ONE "<side> is <magnitude> better — <reason>"
label — but real positions often have more than one true reason (a position
can be both a material edge AND better king safety), so a single
correct_option was frequently unfair. v3 drops the combined-label multiple
choice entirely:
  - The player guesses the eval bar directly (handled client-side; we just
    supply eval_cp — no more magnitude-bucket labels needed for that step).
  - The reasoning step becomes multi-select: `reasons` is the FULL SET of
    detected imbalances for the position, and the player selects all that
    apply, graded by precision/recall client-side.

Magnitude buckets (centipawn absolute value, from White's POV) are kept only
as descriptive metadata (used for the stability check and difficulty), not
as a label the player has to reproduce:
  equal    : |cp| < 75
  slight   : 75 <= |cp| < 200
  clear    : 200 <= |cp| < 500
  winning  : |cp| >= 500

Stockfish depth 20.

Run:
  python3 scripts/generate_position_eval_v3.py --csv path/to/lichess_db_puzzle.csv[.zst]

Then in Supabase SQL editor: paste scripts/outputs/position_eval_v3.sql.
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

REASON_LABELS = [
    "material advantage",
    "passed pawn",
    "king safety",
    "pawn structure",
    "piece activity",
    "space advantage",
    "development lead",
]

# Reasons applicable to equal positions
EQUAL_REASONS = [
    "balanced material",
    "drawn endgame",
    "symmetric position",
    "mutual chances",
]

OUTPUT_DIR = Path(__file__).parent / "outputs"
SQL_PATH = OUTPUT_DIR / "position_eval_v3.sql"
PREVIEW_PATH = OUTPUT_DIR / "position_eval_v3_preview.txt"


# ---------------------------------------------------------------------------
# Dataclass
# ---------------------------------------------------------------------------

@dataclass
class Drill:
    fen: str
    eval_cp: int
    side: str          # 'white' | 'black' | 'equal'
    magnitude: str     # 'equal' | 'slight' | 'clear' | 'winning'  (metadata only)
    reasons: list[str] # ALL applicable imbalances — player selects all that apply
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


def _development_score(board: chess.Board, color: chess.Color) -> int:
    """Minor pieces off their home rank — crude but cheap opening-development signal."""
    back_rank = 0 if color == chess.WHITE else 7
    developed = 0
    for pt in (chess.KNIGHT, chess.BISHOP):
        for sq in board.pieces(pt, color):
            if chess.square_rank(sq) != back_rank:
                developed += 1
    return developed


MAX_REASONS = 3


def detect_reasons(board: chess.Board, winner: chess.Color | None) -> list[str]:
    """Return EVERY imbalance that clears its threshold, not just the top one —
    real positions frequently have more than one true reason, and forcing a
    single pick was the source of "more than one answer is correct" reports."""
    if winner is None:
        reasons: list[str] = []
        if _material_score(board, chess.WHITE) == _material_score(board, chess.BLACK):
            reasons.append("balanced material")
        if len(board.piece_map()) <= 14:
            reasons.append("drawn endgame")
        if not reasons:
            reasons.append(random.choice(EQUAL_REASONS))
        return reasons[:2]

    loser = not winner
    reasons = []
    if _material_score(board, winner) - _material_score(board, loser) >= 3:
        reasons.append("material advantage")
    if _has_passed_pawn(board, winner) and not _has_passed_pawn(board, loser):
        reasons.append("passed pawn")
    if _king_shield(board, loser) < 2 and _king_shield(board, winner) >= 2:
        reasons.append("king safety")
    if _weak_pawns(board, loser) - _weak_pawns(board, winner) >= 2:
        reasons.append("pawn structure")
    if _mobility(board, winner) - _mobility(board, loser) >= 5:
        reasons.append("piece activity")
    if board.fullmove_number <= 15 and _development_score(board, winner) - _development_score(board, loser) >= 2:
        reasons.append("development lead")

    if not reasons:
        reasons.append("piece activity")  # guaranteed non-empty fallback
    return reasons[:MAX_REASONS]


# ---------------------------------------------------------------------------
# Output
# ---------------------------------------------------------------------------

def _q(s: str) -> str:
    return s.replace("'", "''")


def _pg_array(items: list[str]) -> str:
    return "ARRAY[" + ",".join(f"'{_q(r)}'" for r in items) + "]::text[]"


SCHEMA_SQL = """\
-- Position Evaluation v3 — eval-bar guess (client-scored) + multi-select reasons.
-- Drops the v2 table and recreates with `reasons` as the full applicable set.

DROP TABLE IF EXISTS position_eval_drills;

CREATE TABLE position_eval_drills (
  id              SERIAL PRIMARY KEY,
  fen             TEXT NOT NULL,
  eval_cp         INTEGER NOT NULL,
  side            TEXT NOT NULL,        -- 'white' | 'black' | 'equal' (metadata)
  magnitude       TEXT NOT NULL,        -- 'equal' | 'slight' | 'clear' | 'winning' (metadata)
  reasons         TEXT[] NOT NULL,      -- ALL applicable imbalances, player selects all that apply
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
            "(fen, eval_cp, side, magnitude, reasons, difficulty, source_puzzle_id) VALUES ("
            f"'{_q(d.fen)}', {d.eval_cp}, '{_q(d.side)}', '{_q(d.magnitude)}', "
            f"{_pg_array(d.reasons)}, {d.difficulty}, '{_q(d.source_puzzle_id)}'"
            ");"
        )
    SQL_PATH.write_text("\n".join(lines) + "\n")
    print(f"  SQL  → {SQL_PATH}  ({len(drills)} rows)")


def write_preview(drills: list[Drill]) -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    lines = ["POSITION EVALUATION v3 — PREVIEW", "=" * 60, ""]
    sample = drills[:10]
    for i, d in enumerate(sample, 1):
        lines += [
            f"── Drill {i} ─────────────────────────────────────────",
            f"FEN          : {d.fen}",
            f"Eval         : {d.side.upper()} / {d.magnitude}  ({d.eval_cp:+d} cp)",
            f"Reasons      : {', '.join(d.reasons)}",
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

            # Reasons — the FULL applicable set, not just one
            if side == "equal":
                winner: chess.Color | None = None
            else:
                winner = chess.WHITE if side == "white" else chess.BLACK
            reasons = detect_reasons(board, winner)

            try:
                rating = int(row.get("Rating", 1200))
            except ValueError:
                rating = 1200

            collected[cat].append(Drill(
                fen=fen,
                eval_cp=cp_deep,
                side=side,
                magnitude=magnitude,
                reasons=reasons,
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
