#!/usr/bin/env python3
"""
generate_position_eval.py
Generates Position Evaluation drills from the Lichess puzzle CSV.
Target: 350 white-advantage, 350 black-advantage, 300 equal = 1000 total.
Uses Stockfish depth 15 — no Claude API needed.
"""

from __future__ import annotations

import argparse
import csv
import io
import json
import random
import sys
import textwrap
from collections import Counter
from dataclasses import dataclass, field
from pathlib import Path
from typing import Iterator

import chess
import chess.engine
import zstandard

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

TARGET = {"white": 350, "black": 350, "equal": 300}
STOCKFISH_DEPTH = 15

# Centipawn thresholds
WHITE_ADV_CP = 150    # >= +150  → white
BLACK_ADV_CP = -150   # <= -150  → black
# anything in between → equal

# Ambiguity skip: skip equal candidates where also legal move diff < 5
AMBIGUOUS_CP_LO = -50
AMBIGUOUS_CP_HI = 50

# Piece values for material count
PIECE_VALUES = {
    chess.QUEEN: 9,
    chess.ROOK: 5,
    chess.BISHOP: 3,
    chess.KNIGHT: 3,
    chess.PAWN: 1,
}

WRONG_REASONS_POOL = [
    "Material advantage",
    "Passed pawn advantage",
    "King safety advantage",
    "Pawn structure advantage",
    "Piece activity advantage",
    "Space advantage",
    "Development advantage",
]

# For equal positions the wrong reasons are drawn from the advantage-style options
EQUAL_WRONG_POOL = WRONG_REASONS_POOL[:]  # all 7

OUTPUT_DIR = Path(__file__).parent / "outputs"
SQL_PATH = OUTPUT_DIR / "position_eval_drills.sql"
PREVIEW_PATH = OUTPUT_DIR / "position_eval_preview.txt"


# ---------------------------------------------------------------------------
# Dataclass
# ---------------------------------------------------------------------------

@dataclass
class PositionEvalDrill:
    fen: str
    correct_eval: str        # "white" | "black" | "equal"
    eval_cp: int
    correct_reason: str
    wrong_reason_1: str
    wrong_reason_2: str
    wrong_reason_3: str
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
            reader = csv.DictReader(text)
            yield from reader
    else:
        with open(p, newline="", encoding="utf-8") as fh:
            yield from csv.DictReader(fh)


# ---------------------------------------------------------------------------
# Filters
# ---------------------------------------------------------------------------

def _light_filter(row: dict) -> bool:
    """Fast pre-filter — no chess parsing."""
    try:
        rating = int(row.get("Rating", 0))
        rd = float(row.get("RatingDeviation", 999))
        moves = row.get("Moves", "").strip().split()
    except (ValueError, KeyError):
        return False

    if not (800 <= rating <= 1600):
        return False
    if rd >= 100:
        return False
    if len(moves) < 4:
        return False
    return True


def _heavy_filter(row: dict) -> tuple[chess.Board, int] | None:
    """
    Parse FEN, check piece count, apply Stockfish eval.
    Returns (board, cp) or None to skip.
    """
    fen = row.get("FEN", "").strip()
    if not fen:
        return None
    try:
        board = chess.Board(fen)
    except Exception:
        return None

    # Need at least 10 pieces on board
    if len(board.piece_map()) < 10:
        return None

    return board, 0  # cp filled in by caller


# ---------------------------------------------------------------------------
# Stockfish helpers
# ---------------------------------------------------------------------------

def _open_stockfish() -> chess.engine.SimpleEngine:
    import shutil
    sf = shutil.which("stockfish")
    if sf is None:
        sys.exit("stockfish not found in PATH")
    return chess.engine.SimpleEngine.popen_uci(sf)


def evaluate_position(engine: chess.engine.SimpleEngine, board: chess.Board) -> int | None:
    """
    Return centipawns from white's POV at depth 15.
    Returns None if forced mate is detected.
    """
    info = engine.analyse(board, chess.engine.Limit(depth=STOCKFISH_DEPTH))
    score = info["score"].white()
    if score.is_mate():
        return None
    return score.score()


# ---------------------------------------------------------------------------
# Reason detection — priority chain
# ---------------------------------------------------------------------------

def _material_score(board: chess.Board, color: chess.Color) -> int:
    total = 0
    for piece_type, value in PIECE_VALUES.items():
        total += len(board.pieces(piece_type, color)) * value
    return total


def _detect_reason(board: chess.Board, winning_color: chess.Color) -> str:
    """Return reason label (without 'X advantage' suffix — we add context in text)."""
    losing_color = not winning_color

    # 1. Material advantage (diff >= 3 pts)
    win_mat = _material_score(board, winning_color)
    los_mat = _material_score(board, losing_color)
    if win_mat - los_mat >= 3:
        return "Material advantage"

    # 2. Passed pawn
    if _has_passed_pawn(board, winning_color):
        return "Passed pawn advantage"

    # 3. King safety (losing side has < 2 pawn shields)
    if _king_pawn_shields(board, losing_color) < 2:
        return "King safety advantage"

    # 4. Pawn structure (losing side has 2+ more doubled/isolated pawns)
    win_weak = _weak_pawn_count(board, winning_color)
    los_weak = _weak_pawn_count(board, losing_color)
    if los_weak - win_weak >= 2:
        return "Pawn structure advantage"

    # 5. Piece activity (winning side has 5+ more legal moves)
    win_moves = _mobility(board, winning_color)
    los_moves = _mobility(board, losing_color)
    if win_moves - los_moves >= 5:
        return "Piece activity advantage"

    return "Positional advantage"


def _has_passed_pawn(board: chess.Board, color: chess.Color) -> bool:
    """True if color has at least one passed pawn."""
    pawns = board.pieces(chess.PAWN, color)
    opp_pawns = board.pieces(chess.PAWN, not color)
    for sq in pawns:
        file = chess.square_file(sq)
        rank = chess.square_rank(sq)
        blocked = False
        for opp_sq in opp_pawns:
            opp_file = chess.square_file(opp_sq)
            opp_rank = chess.square_rank(opp_sq)
            if abs(opp_file - file) <= 1:
                if color == chess.WHITE and opp_rank > rank:
                    blocked = True
                    break
                if color == chess.BLACK and opp_rank < rank:
                    blocked = True
                    break
        if not blocked:
            return True
    return False


def _king_pawn_shields(board: chess.Board, color: chess.Color) -> int:
    """Count pawns immediately in front of (shielding) the king."""
    king_sq = board.king(color)
    if king_sq is None:
        return 0
    king_file = chess.square_file(king_sq)
    king_rank = chess.square_rank(king_sq)
    shield_rank = king_rank + 1 if color == chess.WHITE else king_rank - 1
    if not (0 <= shield_rank <= 7):
        return 0
    count = 0
    for f in range(max(0, king_file - 1), min(7, king_file + 1) + 1):
        sq = chess.square(f, shield_rank)
        piece = board.piece_at(sq)
        if piece and piece.piece_type == chess.PAWN and piece.color == color:
            count += 1
    return count


def _weak_pawn_count(board: chess.Board, color: chess.Color) -> int:
    """Count doubled + isolated pawns for color."""
    pawns = board.pieces(chess.PAWN, color)
    files: list[int] = [chess.square_file(sq) for sq in pawns]
    weak = 0
    file_counts = Counter(files)
    for f, cnt in file_counts.items():
        if cnt > 1:
            weak += cnt - 1  # doubled
        # isolated
        if (f - 1) not in file_counts and (f + 1) not in file_counts:
            weak += 1
    return weak


def _mobility(board: chess.Board, color: chess.Color) -> int:
    """Number of legal moves for color (regardless of whose turn it is)."""
    if board.turn == color:
        return board.legal_moves.count()
    # Temporarily flip turn
    board.turn = color
    count = board.legal_moves.count()
    board.turn = not color
    return count


# ---------------------------------------------------------------------------
# Wrong reason selection
# ---------------------------------------------------------------------------

def _wrong_reasons(correct_reason: str, is_equal: bool) -> tuple[str, str, str]:
    if is_equal:
        pool = EQUAL_WRONG_POOL[:]
    else:
        pool = [r for r in WRONG_REASONS_POOL if r != correct_reason]
    chosen = random.sample(pool, 3)
    return chosen[0], chosen[1], chosen[2]


# ---------------------------------------------------------------------------
# Difficulty mapping
# ---------------------------------------------------------------------------

def _difficulty(rating: int) -> int:
    if rating <= 1000:
        return 1
    if rating <= 1200:
        return 2
    if rating <= 1400:
        return 3
    return 4


# ---------------------------------------------------------------------------
# Output writers
# ---------------------------------------------------------------------------

def _q(s: str) -> str:
    return s.replace("'", "''")


SCHEMA_SQL = """\
CREATE TABLE IF NOT EXISTS position_eval_drills (
  id                    SERIAL PRIMARY KEY,
  fen                   TEXT NOT NULL,
  correct_eval          TEXT NOT NULL,
  eval_cp               INTEGER NOT NULL,
  correct_reason        TEXT NOT NULL,
  wrong_reason_1        TEXT NOT NULL,
  wrong_reason_2        TEXT NOT NULL,
  wrong_reason_3        TEXT NOT NULL,
  difficulty            INTEGER NOT NULL,
  source_puzzle_id      TEXT,
  created_at            TIMESTAMP DEFAULT NOW()
);
"""


def write_sql(drills: list[PositionEvalDrill]) -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    lines = [SCHEMA_SQL, ""]
    for d in drills:
        lines.append(
            f"INSERT INTO position_eval_drills "
            f"(fen, correct_eval, eval_cp, correct_reason, wrong_reason_1, wrong_reason_2, wrong_reason_3, difficulty, source_puzzle_id) VALUES ("
            f"'{_q(d.fen)}', "
            f"'{_q(d.correct_eval)}', "
            f"{d.eval_cp}, "
            f"'{_q(d.correct_reason)}', "
            f"'{_q(d.wrong_reason_1)}', "
            f"'{_q(d.wrong_reason_2)}', "
            f"'{_q(d.wrong_reason_3)}', "
            f"{d.difficulty}, "
            f"'{_q(d.source_puzzle_id)}'"
            f");"
        )
    SQL_PATH.write_text("\n".join(lines) + "\n")
    print(f"  SQL  → {SQL_PATH}  ({len(drills)} rows)")


def write_preview(drills: list[PositionEvalDrill]) -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    white_d = [d for d in drills if d.correct_eval == "white"][:4]
    black_d = [d for d in drills if d.correct_eval == "black"][:4]
    equal_d = [d for d in drills if d.correct_eval == "equal"][:2]
    sample = white_d + black_d + equal_d

    lines: list[str] = ["POSITION EVALUATION DRILL PREVIEW", "=" * 60, ""]
    for i, d in enumerate(sample, 1):
        lines += [
            f"── Drill {i} ──────────────────────────────────────────────",
            f"FEN          : {d.fen}",
            f"Evaluation   : {d.correct_eval.upper()}  ({d.eval_cp:+d} cp)",
            f"Reason       : {d.correct_reason}",
            f"Wrong 1      : {d.wrong_reason_1}",
            f"Wrong 2      : {d.wrong_reason_2}",
            f"Wrong 3      : {d.wrong_reason_3}",
            f"Difficulty   : {d.difficulty}",
            f"Puzzle ID    : {d.source_puzzle_id}",
            "",
        ]

    PREVIEW_PATH.write_text("\n".join(lines))
    print(f"  Preview → {PREVIEW_PATH}  ({len(sample)} examples)")


def print_summary(drills: list[PositionEvalDrill], skip_reasons: Counter) -> None:
    dist = Counter(d.correct_eval for d in drills)
    reason_dist = Counter(d.correct_reason for d in drills)
    print("\n=== SUMMARY ===")
    print(f"  Total drills : {len(drills)}")
    print(f"  White        : {dist['white']}")
    print(f"  Black        : {dist['black']}")
    print(f"  Equal        : {dist['equal']}")
    print("\n  Reason distribution:")
    for reason, cnt in reason_dist.most_common():
        print(f"    {reason:<35} {cnt}")
    print("\n  Skip reasons:")
    for reason, cnt in skip_reasons.most_common():
        print(f"    {reason:<35} {cnt}")


# ---------------------------------------------------------------------------
# Main pipeline
# ---------------------------------------------------------------------------

def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--csv", required=True, help="Path to lichess_db_puzzle.csv[.zst]")
    args = parser.parse_args()

    random.seed(42)

    collected: dict[str, list[PositionEvalDrill]] = {"white": [], "black": [], "equal": []}
    skip_reasons: Counter = Counter()

    def done() -> bool:
        return all(len(collected[k]) >= TARGET[k] for k in TARGET)

    engine = _open_stockfish()
    processed = 0

    print(f"Streaming {args.csv} …")

    try:
        for row in open_csv(args.csv):
            if done():
                break

            # ── Step 1: Light filter ──────────────────────────────────────
            if not _light_filter(row):
                skip_reasons["light_filter"] += 1
                continue

            category_needed = [k for k in TARGET if len(collected[k]) < TARGET[k]]
            if not category_needed:
                break

            # ── Parse FEN ────────────────────────────────────────────────
            fen = row.get("FEN", "").strip()
            if not fen:
                skip_reasons["no_fen"] += 1
                continue
            try:
                board = chess.Board(fen)
            except Exception:
                skip_reasons["bad_fen"] += 1
                continue

            if len(board.piece_map()) < 10:
                skip_reasons["too_few_pieces"] += 1
                continue

            # ── Step 2: Stockfish eval ────────────────────────────────────
            cp = evaluate_position(engine, board)
            if cp is None:
                skip_reasons["forced_mate"] += 1
                continue

            # Categorise
            if cp >= WHITE_ADV_CP:
                category = "white"
                winning_color = chess.WHITE
            elif cp <= BLACK_ADV_CP:
                category = "black"
                winning_color = chess.BLACK
            else:
                category = "equal"
                winning_color = None  # type: ignore[assignment]

            if category not in category_needed:
                skip_reasons[f"category_full_{category}"] += 1
                continue

            # Ambiguity filter for equal positions
            if category == "equal":
                if AMBIGUOUS_CP_LO <= cp <= AMBIGUOUS_CP_HI:
                    win_mob = _mobility(board, chess.WHITE)
                    bla_mob = _mobility(board, chess.BLACK)
                    if abs(win_mob - bla_mob) < 5:
                        skip_reasons["ambiguous_equal"] += 1
                        continue

            # ── Step 3: Detect reason ────────────────────────────────────
            if category == "equal":
                correct_reason = "Position is balanced"
            else:
                correct_reason = _detect_reason(board, winning_color)

            # ── Step 4: Wrong reasons ────────────────────────────────────
            is_equal = category == "equal"
            wr1, wr2, wr3 = _wrong_reasons(correct_reason, is_equal)

            # ── Build drill ──────────────────────────────────────────────
            try:
                rating = int(row.get("Rating", 1200))
            except ValueError:
                rating = 1200

            drill = PositionEvalDrill(
                fen=fen,
                correct_eval=category,
                eval_cp=cp,
                correct_reason=correct_reason,
                wrong_reason_1=wr1,
                wrong_reason_2=wr2,
                wrong_reason_3=wr3,
                difficulty=rating,
                source_puzzle_id=row.get("PuzzleId", ""),
            )
            collected[category].append(drill)
            processed += 1

            if processed % 50 == 0:
                counts = {k: len(v) for k, v in collected.items()}
                print(f"  processed={processed}  white={counts['white']}  black={counts['black']}  equal={counts['equal']}", flush=True)

    finally:
        engine.quit()

    # ── Step 5: Write outputs ────────────────────────────────────────────
    all_drills: list[PositionEvalDrill] = (
        collected["white"] + collected["black"] + collected["equal"]
    )
    random.shuffle(all_drills)

    write_sql(all_drills)
    write_preview(all_drills)
    print_summary(all_drills, skip_reasons)


if __name__ == "__main__":
    main()
