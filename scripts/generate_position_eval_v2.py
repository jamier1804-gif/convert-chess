#!/usr/bin/env python3
"""
generate_position_eval_v2.py

Position Evaluation drills, v2.

Each drill is a single-step pick: the player chooses one of four combined
"<side> is <magnitude> better — <reason>" labels (or "Equal — <reason>").

Magnitude buckets (centipawn absolute value, from White's POV):
  equal    : |cp| < 75
  slight   : 75 <= |cp| < 200
  clear    : 200 <= |cp| < 500
  winning  : |cp| >= 500

Three wrong options are generated per drill spanning *different sides
and/or magnitudes* — so the player can't pattern-match the answer from
option wording alone.

Stockfish depth 20 (was 15 in v1) — bad labels in v1 are why the user
saw "right answer marked wrong".

Run:
  python3 scripts/generate_position_eval_v2.py --csv path/to/lichess_db_puzzle.csv[.zst]

Then in Supabase SQL editor: paste scripts/outputs/position_eval_v2.sql.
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
SQL_PATH = OUTPUT_DIR / "position_eval_v2.sql"
PREVIEW_PATH = OUTPUT_DIR / "position_eval_v2_preview.txt"


# ---------------------------------------------------------------------------
# Dataclass
# ---------------------------------------------------------------------------

@dataclass
class Drill:
    fen: str
    eval_cp: int
    side: str          # 'white' | 'black' | 'equal'
    magnitude: str     # 'equal' | 'slight' | 'clear' | 'winning'
    reason: str
    correct_option: str
    wrong_option_1: str
    wrong_option_2: str
    wrong_option_3: str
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


def detect_reason(board: chess.Board, winner: chess.Color | None) -> str:
    """Pick the dominant imbalance label."""
    if winner is None:
        # Equal — pick an equal-flavoured reason
        return random.choice(EQUAL_REASONS)
    loser = not winner
    if _material_score(board, winner) - _material_score(board, loser) >= 3:
        return "material advantage"
    if _has_passed_pawn(board, winner) and not _has_passed_pawn(board, loser):
        return "passed pawn"
    if _king_shield(board, loser) < 2 and _king_shield(board, winner) >= 2:
        return "king safety"
    if _weak_pawns(board, loser) - _weak_pawns(board, winner) >= 2:
        return "pawn structure"
    if _mobility(board, winner) - _mobility(board, loser) >= 5:
        return "piece activity"
    # Fallback: development for opening-ish, otherwise piece activity
    if board.fullmove_number <= 15:
        return "development lead"
    return "piece activity"


# ---------------------------------------------------------------------------
# Option text
# ---------------------------------------------------------------------------

def label(side: str, magnitude: str, reason: str) -> str:
    """Combined option text the player picks."""
    if magnitude == "equal" or side == "equal":
        return f"Equal — {reason}"
    name = "White" if side == "white" else "Black"
    if magnitude == "winning":
        return f"{name} is winning — {reason}"
    if magnitude == "clear":
        return f"{name} is clearly better — {reason}"
    # slight
    return f"{name} is slightly better — {reason}"


def build_wrong_options(side: str, magnitude: str, reason: str) -> list[str]:
    """
    Generate three plausible wrong options spanning different sides /
    magnitudes / reasons. Goal: the wrong options shouldn't all be the same
    side+magnitude as the correct one (else the player can guess the bucket
    from option wording).
    """
    wrongs: list[str] = []
    used: set[str] = set()
    correct = label(side, magnitude, reason)
    used.add(correct)

    def add(s: str, m: str, r: str) -> None:
        opt = label(s, m, r)
        if opt not in used:
            wrongs.append(opt)
            used.add(opt)

    sides_all = ["white", "black", "equal"]
    mags_all = ["slight", "clear", "winning"]
    reasons_normal = REASON_LABELS[:]
    reasons_equal = EQUAL_REASONS[:]

    # Strategy: try to add one "opposite side", one "different magnitude same side",
    # and one "equal" option (if not already equal).
    if side == "equal":
        # Three non-equal options with various sides+magnitudes
        candidates: list[tuple[str, str, str]] = []
        for s in ("white", "black"):
            for m in mags_all:
                r = random.choice(reasons_normal)
                candidates.append((s, m, r))
        random.shuffle(candidates)
        for s, m, r in candidates:
            if len(wrongs) >= 3:
                break
            add(s, m, r)
    else:
        opposite = "black" if side == "white" else "white"
        other_mags = [m for m in mags_all if m != magnitude]
        other_reasons = [r for r in reasons_normal if r != reason]

        # 1. Opposite side, similar magnitude
        add(opposite, magnitude, random.choice(other_reasons))
        # 2. Same side, different magnitude, different reason
        if len(wrongs) < 3:
            add(side, random.choice(other_mags), random.choice(other_reasons))
        # 3. Equal
        if len(wrongs) < 3:
            add("equal", "equal", random.choice(reasons_equal))
        # Backfill if any collided
        while len(wrongs) < 3:
            s = random.choice(sides_all)
            if s == "equal":
                m, r = "equal", random.choice(reasons_equal)
            else:
                m = random.choice(mags_all)
                r = random.choice(reasons_normal)
            add(s, m, r)

    random.shuffle(wrongs)
    return wrongs[:3]


# ---------------------------------------------------------------------------
# Output
# ---------------------------------------------------------------------------

def _q(s: str) -> str:
    return s.replace("'", "''")


SCHEMA_SQL = """\
-- Position Evaluation v2 — single-step combined eval+reason picks.
-- Drops the v1 table and recreates with the new columns.

DROP TABLE IF EXISTS position_eval_drills;

CREATE TABLE position_eval_drills (
  id              SERIAL PRIMARY KEY,
  fen             TEXT NOT NULL,
  eval_cp         INTEGER NOT NULL,
  side            TEXT NOT NULL,        -- 'white' | 'black' | 'equal'
  magnitude       TEXT NOT NULL,        -- 'equal' | 'slight' | 'clear' | 'winning'
  reason          TEXT NOT NULL,
  correct_option  TEXT NOT NULL,
  wrong_option_1  TEXT NOT NULL,
  wrong_option_2  TEXT NOT NULL,
  wrong_option_3  TEXT NOT NULL,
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
            "(fen, eval_cp, side, magnitude, reason, correct_option, "
            "wrong_option_1, wrong_option_2, wrong_option_3, difficulty, "
            "source_puzzle_id) VALUES ("
            f"'{_q(d.fen)}', {d.eval_cp}, '{_q(d.side)}', '{_q(d.magnitude)}', "
            f"'{_q(d.reason)}', '{_q(d.correct_option)}', "
            f"'{_q(d.wrong_option_1)}', '{_q(d.wrong_option_2)}', '{_q(d.wrong_option_3)}', "
            f"{d.difficulty}, '{_q(d.source_puzzle_id)}'"
            ");"
        )
    SQL_PATH.write_text("\n".join(lines) + "\n")
    print(f"  SQL  → {SQL_PATH}  ({len(drills)} rows)")


def write_preview(drills: list[Drill]) -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    lines = ["POSITION EVALUATION v2 — PREVIEW", "=" * 60, ""]
    sample = drills[:10]
    for i, d in enumerate(sample, 1):
        lines += [
            f"── Drill {i} ─────────────────────────────────────────",
            f"FEN          : {d.fen}",
            f"Eval         : {d.side.upper()} / {d.magnitude}  ({d.eval_cp:+d} cp)",
            f"Reason       : {d.reason}",
            f"CORRECT      : {d.correct_option}",
            f"Wrong 1      : {d.wrong_option_1}",
            f"Wrong 2      : {d.wrong_option_2}",
            f"Wrong 3      : {d.wrong_option_3}",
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

            # Reason
            if side == "equal":
                reason = detect_reason(board, None)
                winner: chess.Color | None = None
            else:
                winner = chess.WHITE if side == "white" else chess.BLACK
                reason = detect_reason(board, winner)

            correct = label(side, magnitude, reason)
            wrongs = build_wrong_options(side, magnitude, reason)
            if len(wrongs) != 3:
                skipped["wrong_option_gen_failed"] += 1
                continue

            try:
                rating = int(row.get("Rating", 1200))
            except ValueError:
                rating = 1200

            collected[cat].append(Drill(
                fen=fen,
                eval_cp=cp_deep,
                side=side,
                magnitude=magnitude,
                reason=reason,
                correct_option=correct,
                wrong_option_1=wrongs[0],
                wrong_option_2=wrongs[1],
                wrong_option_3=wrongs[2],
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
