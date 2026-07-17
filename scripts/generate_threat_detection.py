#!/usr/bin/env python3
"""
generate_threat_detection.py
Generates "Threat Detection" drill data for ConvertChess.

USAGE:
    python scripts/generate_threat_detection.py \\
        [--csv lichess_db_puzzle.csv.zst] \\
        [--threats 800] \\
        [--no-threats 300] \\
        [--out-sql  scripts/outputs/threat_detection_drills.sql] \\
        [--out-preview scripts/outputs/threat_detection_preview.txt]

    Set ANTHROPIC_API_KEY in your environment before running.
    Stockfish must be installed: brew install stockfish

SETUP:
    pip install python-chess requests anthropic zstandard
"""

# ── PLAN ──────────────────────────────────────────────────────────────────────
#
# CSV FORMAT — standard Lichess puzzle CSV:
#   col 0  PuzzleId
#   col 1  FEN           position BEFORE moves[0] (opponent has just NOT moved yet;
#                        side to move in FEN == the side that will play moves[0])
#   col 2  Moves         UCI move sequence; moves[0] = opponent's "threat" move
#   col 3  Rating
#   col 4  RatingDeviation
#   col 5  Popularity    (skipped)
#   col 6  NbPlays       (skipped)
#   col 7  Themes
#   col 8  GameUrl       (unused)
#
# STEP 1  Stream/light-filter: rating 600-1600, RatingDeviation < 100,
#         >= 1 tactical theme, >= 4 UCI moves, no promotions in moves[0].
#
# STEP 2  THREAT drills (target: 800)
#         a. Parse FEN with python-chess.
#         b. Verify >= 8 pieces on board.
#         c. Apply moves[0] → get post-move board.
#         d. Find all pieces attacked by the moving side that are worth >= 3 pts.
#         e. For each attacked piece: count attackers vs defenders using
#            board.attackers(). If attackers > defenders → piece is hanging/losing.
#         f. Exactly ONE such hanging piece → record as THREAT drill.
#            (Multiple threatened pieces → skip; too ambiguous.)
#         g. Skip if the threat is a pawn capturing a pawn.
#
# STEP 3  NO-THREAT drills (target: 300)
#         From passing candidates where moves[0] leaves no material threats.
#         Stockfish depth 10: eval swing <= 50 cp after moves[0] (from mover's POV).
#
# STEP 4  Generate option text via Claude haiku.
#         THREAT: correct option + 2 wrong options (real pieces in position).
#         NO-THREAT: correct = "No immediate threat"; wrong = 2 real pieces as threats.
#
# STEP 5  Write SQL and preview outputs.
#
# ──────────────────────────────────────────────────────────────────────────────

import argparse
import csv
import io
import json
import logging
import os
import random
import sys
import time
from collections import Counter
from dataclasses import dataclass, field
from pathlib import Path
from typing import Optional

import chess
import chess.engine
import requests
import anthropic


# ── Constants ─────────────────────────────────────────────────────────────────

MIN_RATING          = 600
MAX_RATING          = 1600
MAX_RATING_DEV      = 100
MIN_PIECES          = 8
MIN_UCI_MOVES       = 4
STOCKFISH_DEPTH     = 10
NO_THREAT_THRESHOLD = 50    # centipawns — max eval swing for "quiet" moves

TACTICAL_THEMES = frozenset({
    "hangingPiece", "pin", "fork", "skewer", "discoveredAttack", "trappedPiece",
    "defensiveMove", "quietMove", "sacrifice", "attraction", "deflection",
    "intermezzo", "overloading", "removeTheDefender",
})

PIECE_VALUE = {
    chess.QUEEN: 9, chess.ROOK: 5, chess.BISHOP: 3,
    chess.KNIGHT: 3, chess.PAWN: 1, chess.KING: 0,
}

PIECE_NAME = {
    chess.QUEEN: "queen",
    chess.ROOK: "rook",
    chess.BISHOP: "bishop",
    chess.KNIGHT: "knight",
    chess.PAWN: "pawn",
    chess.KING: "king",
}

PUZZLE_CSV_URL = "https://database.lichess.org/lichess_db_puzzle.csv.zst"
CLAUDE_MODEL   = "claude-haiku-4-5-20251001"
CLAUDE_TOKENS  = 200


# ── Data model ────────────────────────────────────────────────────────────────

@dataclass
class ThreatDrill:
    puzzle_id:             str
    fen:                   str          # position BEFORE moves[0]
    opponent_move_san:     str
    opponent_move_uci:     str
    has_threat:            bool
    correct_threat_piece:  Optional[str]   # e.g. "rook"
    correct_threat_square: Optional[str]   # e.g. "e5"
    correct_option_text:   str
    wrong_option_1:        str
    wrong_option_2:        str
    no_threat_is_correct:  bool
    difficulty:            int
    source_puzzle_id:      str


# ── CSV streaming ─────────────────────────────────────────────────────────────

def open_csv(path: str):
    if path.endswith(".zst"):
        try:
            import zstandard as zstd
        except ImportError:
            sys.exit("zstandard not installed — run: pip install zstandard")

        if not os.path.exists(path):
            print(f"[download] {PUZZLE_CSV_URL} → {path}")
            _download(PUZZLE_CSV_URL, path)

        fh      = open(path, "rb")
        dctx    = zstd.ZstdDecompressor()
        zreader = dctx.stream_reader(fh)
        text    = io.TextIOWrapper(zreader, encoding="utf-8")

        def _close():
            try:
                text.detach()
            except Exception:
                pass
            try:
                zreader.close()
            except Exception:
                pass
            fh.close()

        return text, _close
    else:
        fh = open(path, "r", encoding="utf-8", newline="")
        return fh, fh.close


def _download(url: str, dest: str):
    r = requests.get(url, stream=True, timeout=60)
    r.raise_for_status()
    total = int(r.headers.get("content-length", 0))
    done  = 0
    with open(dest, "wb") as f:
        for chunk in r.iter_content(chunk_size=1 << 20):
            f.write(chunk)
            done += len(chunk)
            if total:
                print(f"\r  {done >> 20} MB / {total >> 20} MB ({done/total*100:.0f}%)",
                      end="", flush=True)
    print()


# ── Filtering ─────────────────────────────────────────────────────────────────

def _light_filter(cols: list[str]) -> bool:
    """
    Fast pre-filter without constructing a chess.Board.
    Checks rating, RatingDeviation, themes, move count (>= 4), and promotions.
    """
    if len(cols) < 8:
        return False
    try:
        rating  = int(cols[3])
        rat_dev = int(cols[4])
    except ValueError:
        return False

    if not (MIN_RATING <= rating <= MAX_RATING):
        return False
    if rat_dev >= MAX_RATING_DEV:
        return False

    themes = set(cols[7].strip().split())
    if not (themes & TACTICAL_THEMES):
        return False

    moves = cols[2].strip().split()
    if len(moves) < MIN_UCI_MOVES:
        return False

    # Exclude promotions in moves[0] (5-char UCI like "e7e8q")
    if len(moves[0]) != 4:
        return False

    return True


# ── Threat analysis ───────────────────────────────────────────────────────────

def _count_defenders(board: chess.Board, square: chess.Square, defending_color: chess.Color) -> int:
    """Count how many pieces of defending_color defend the given square."""
    return len(board.attackers(defending_color, square))


def find_hanging_piece(
    board_after: chess.Board,
    moving_color: chess.Color,
) -> Optional[tuple[chess.Square, chess.PieceType]]:
    """
    After moving_color has played a move, find exactly one opponent piece that
    is now under attack and losing material (attackers > defenders).

    Rules:
    - Only consider pieces worth >= 3 pts (bishop, knight, rook, queen)
    - Skip pawn-captures-pawn scenarios
    - If 0 or >= 2 such pieces found → return None (no threat or ambiguous)

    Returns (square, piece_type) or None.
    """
    opponent_color = not moving_color
    hanging = []

    for square, piece in board_after.piece_map().items():
        if piece.color != opponent_color:
            continue
        if PIECE_VALUE.get(piece.piece_type, 0) < 3:
            continue  # ignore pawns and kings

        attackers = board_after.attackers(moving_color, square)
        if not attackers:
            continue

        defenders = board_after.attackers(opponent_color, square)
        num_attackers = len(attackers)
        num_defenders = len(defenders)

        # Piece is hanging if no defenders, or more attackers than defenders
        # (simplified SEE: we only check count, not value ordering)
        if num_attackers > num_defenders:
            hanging.append((square, piece.piece_type))

    if len(hanging) != 1:
        return None  # 0 = no threat, 2+ = ambiguous

    return hanging[0]


def _pawn_captures_pawn(board_before: chess.Board, move_uci: str) -> bool:
    """Returns True if moves[0] is a pawn capturing a pawn — skip these."""
    try:
        move = chess.Move.from_uci(move_uci)
        moving_piece = board_before.piece_at(move.from_square)
        captured_piece = board_before.piece_at(move.to_square)
        if (moving_piece and moving_piece.piece_type == chess.PAWN and
                captured_piece and captured_piece.piece_type == chess.PAWN):
            return True
    except Exception:
        pass
    return False


def _get_real_pieces_in_position(
    board: chess.Board,
    color: chess.Color,
    exclude_square: Optional[chess.Square] = None,
) -> list[tuple[str, str]]:
    """
    Return list of (piece_name, square_name) for all non-pawn, non-king pieces
    of `color` on the board. Optionally exclude a specific square.
    """
    pieces = []
    for sq, piece in board.piece_map().items():
        if piece.color != color:
            continue
        if piece.piece_type in (chess.PAWN, chess.KING):
            continue
        if sq == exclude_square:
            continue
        pieces.append((PIECE_NAME[piece.piece_type], chess.square_name(sq)))
    return pieces


# ── Stockfish no-threat verification ─────────────────────────────────────────

def _verify_no_threat_quiet(
    engine: chess.engine.SimpleEngine,
    board_before: chess.Board,
    move_uci: str,
    skip_reasons: Counter,
) -> bool:
    """
    Use Stockfish depth 10 to verify the position doesn't swing more than
    NO_THREAT_THRESHOLD cp after moves[0].
    Returns True if the move is "quiet" (no big swing).
    """
    mover = board_before.turn
    limit = chess.engine.Limit(depth=STOCKFISH_DEPTH)

    try:
        before_info = engine.analyse(board_before, limit)
        before_cp = before_info["score"].pov(mover).score(mate_score=10_000)
        if before_cp is None:
            skip_reasons["forced_mate_before"] += 1
            return False
    except Exception:
        skip_reasons["stockfish_error"] += 1
        return False

    try:
        move = chess.Move.from_uci(move_uci)
        board_after = board_before.copy()
        board_after.push(move)
        after_info = engine.analyse(board_after, limit)
        # Eval from mover's perspective after opponent plays (flip)
        after_cp = after_info["score"].pov(not mover).score(mate_score=10_000)
        if after_cp is None:
            skip_reasons["forced_mate_after"] += 1
            return False
    except Exception:
        skip_reasons["stockfish_error"] += 1
        return False

    # Convert: after_cp is from opponent's POV; negate to get mover's POV
    swing = abs(before_cp - (-after_cp))
    return swing <= NO_THREAT_THRESHOLD


# ── Claude option generation ───────────────────────────────────────────────────

_THREAT_PROMPT = """\
Write 3 short multiple choice options for a chess drill.
The threatened piece is: {threat_piece}
There are other pieces in the position: {other_pieces}

Write:
1. The CORRECT option (the actual threat — the {threat_piece} is under attack)
2. Two WRONG options (plausible distractors — use pieces from this list: {other_pieces})

Rules:
- Each option max 6 words
- All options must follow exactly this format: 'Your [piece] is under attack'. No variations like 'Winning your X' or 'X is hanging now'. Consistent format only.
- Wrong options must name REAL pieces that exist in the position but aren't actually threatened
- Never use coordinate notation
- Return JSON only, no extra text:
  {{"correct": "...", "wrong1": "...", "wrong2": "..."}}"""

_PLACEHOLDER_CORRECT = "A piece is under attack"
_PLACEHOLDER_WRONG_1 = "Your queen is under attack"
_PLACEHOLDER_WRONG_2 = "Your rook is under attack"


_ALL_PIECE_TYPES = ["queen", "rook", "bishop", "knight"]


def _deduplicate_options(correct: str, w1: str, w2: str) -> tuple[str, str, str]:
    if w1 != w2:
        return correct, w1, w2
    for piece in _ALL_PIECE_TYPES:
        candidate = f"Your {piece} is under attack"
        if candidate != correct and candidate != w1:
            return correct, w1, candidate
    return correct, w1, w2


def _pick_two_wrong_pieces(
    position_pieces: list[tuple[str, str]],
    exclude: str,
) -> tuple[str, str]:
    """
    Return 2 distinct piece type names for wrong options.
    1. Draw from distinct types present in `position_pieces`, skipping `exclude`.
    2. If fewer than 2 found, supplement from _ALL_PIECE_TYPES (also skipping `exclude`).
    The two returned names are always different from each other and from `exclude`.
    """
    shuffled = list(position_pieces)
    random.shuffle(shuffled)
    seen: set[str] = set()
    distinct: list[str] = []
    for name, _ in shuffled:
        if name != exclude and name not in seen:
            seen.add(name)
            distinct.append(name)
        if len(distinct) == 2:
            break

    if len(distinct) < 2:
        supplement = list(_ALL_PIECE_TYPES)
        random.shuffle(supplement)
        for name in supplement:
            if name != exclude and name not in seen:
                seen.add(name)
                distinct.append(name)
            if len(distinct) == 2:
                break

    return distinct[0], distinct[1]


def _fallback_options(threat_piece: str, other_pieces: list[tuple[str, str]]) -> tuple[str, str, str]:
    correct = f"Your {threat_piece} is under attack"
    w1, w2 = _pick_two_wrong_pieces(other_pieces, exclude=threat_piece)
    return correct, f"Your {w1} is under attack", f"Your {w2} is under attack"


def generate_threat_options(
    client: anthropic.Anthropic,
    threat_piece: str,
    other_pieces: list[tuple[str, str]],
) -> tuple[str, str, str]:
    """
    Call Claude haiku to generate correct + 2 wrong options for a THREAT drill.
    Returns (correct_text, wrong1, wrong2).
    """
    if not other_pieces:
        return _fallback_options(threat_piece, [])

    other_str = ", ".join(f"{p}" for p, _ in other_pieces[:6])  # cap context
    prompt = _THREAT_PROMPT.format(
        threat_piece=threat_piece,
        other_pieces=other_str,
    )

    for attempt in range(2):
        try:
            resp = client.messages.create(
                model      = CLAUDE_MODEL,
                max_tokens = CLAUDE_TOKENS,
                messages   = [{"role": "user", "content": prompt}],
            )
            text = resp.content[0].text.strip()
            # Strip markdown code fences if present
            if text.startswith("```"):
                lines = text.split("\n")
                text = "\n".join(
                    l for l in lines
                    if not l.startswith("```")
                ).strip()
            data = json.loads(text)
            return data["correct"], data["wrong1"], data["wrong2"]
        except Exception as e:
            logging.warning("Claude API attempt %d failed: %s", attempt + 1, e)
            if attempt == 0:
                time.sleep(3)

    return _fallback_options(threat_piece, other_pieces)


def _no_threat_wrong_options(
    board_after: chess.Board,
    opponent_color: chess.Color,
) -> tuple[str, str]:
    """
    For a NO-THREAT drill, pick 2 distinct opponent piece types as fake threat
    options. Uses _pick_two_wrong_pieces so duplicates are impossible.
    """
    pieces = _get_real_pieces_in_position(board_after, opponent_color)
    w1, w2 = _pick_two_wrong_pieces(pieces, exclude="")
    return f"Your {w1} is under attack", f"Your {w2} is under attack"


# ── Drill builders ────────────────────────────────────────────────────────────

def build_threat_drill(
    cols: list[str],
    client: anthropic.Anthropic,
    skip_reasons: Counter,
) -> Optional[ThreatDrill]:
    """
    Attempt to build a THREAT drill from a CSV row.
    Returns None if any filter fails.
    """
    puzzle_id    = cols[0].strip()
    fen          = cols[1].strip()
    moves        = cols[2].strip().split()
    rating       = int(cols[3])
    opp_move_uci = moves[0]

    # Board-level validation
    try:
        board_before = chess.Board(fen)
    except Exception:
        skip_reasons["invalid_fen"] += 1
        return None

    if len(board_before.piece_map()) < MIN_PIECES:
        skip_reasons["too_few_pieces"] += 1
        return None

    try:
        move_obj = chess.Move.from_uci(opp_move_uci)
    except Exception:
        skip_reasons["invalid_uci"] += 1
        return None

    if move_obj not in board_before.legal_moves:
        skip_reasons["illegal_move"] += 1
        return None

    # Skip pawn-captures-pawn
    if _pawn_captures_pawn(board_before, opp_move_uci):
        skip_reasons["pawn_captures_pawn"] += 1
        return None

    # Get SAN before pushing
    try:
        opp_move_san = board_before.san(move_obj)
    except Exception:
        skip_reasons["san_error"] += 1
        return None

    moving_color = board_before.turn

    # Apply opponent's move
    board_after = board_before.copy()
    board_after.push(move_obj)

    # Find hanging piece
    result = find_hanging_piece(board_after, moving_color)
    if result is None:
        skip_reasons["no_clear_threat"] += 1
        return None

    threat_sq, threat_piece_type = result
    threat_piece_name = PIECE_NAME[threat_piece_type]
    threat_square_name = chess.square_name(threat_sq)

    # Opponent's pieces (to pick wrong options from)
    opponent_color = not moving_color
    other_pieces = _get_real_pieces_in_position(
        board_after, opponent_color, exclude_square=threat_sq
    )

    # Generate options via Claude
    correct_text, wrong1, wrong2 = generate_threat_options(
        client, threat_piece_name, other_pieces
    )
    correct_text, wrong1, wrong2 = _deduplicate_options(
        correct_text, wrong1, wrong2
    )
    time.sleep(0.1)

    return ThreatDrill(
        puzzle_id             = puzzle_id,
        fen                   = fen,
        opponent_move_san     = opp_move_san,
        opponent_move_uci     = opp_move_uci,
        has_threat            = True,
        correct_threat_piece  = threat_piece_name,
        correct_threat_square = threat_square_name,
        correct_option_text   = correct_text,
        wrong_option_1        = wrong1,
        wrong_option_2        = wrong2,
        no_threat_is_correct  = False,
        difficulty            = rating,
        source_puzzle_id      = puzzle_id,
    )


def build_no_threat_drill(
    cols: list[str],
    engine: chess.engine.SimpleEngine,
    skip_reasons: Counter,
) -> Optional[ThreatDrill]:
    """
    Attempt to build a NO-THREAT drill from a CSV row.
    Stockfish verifies the move is quiet (<= 50 cp swing).
    Returns None if any filter fails.
    """
    puzzle_id    = cols[0].strip()
    fen          = cols[1].strip()
    moves        = cols[2].strip().split()
    rating       = int(cols[3])
    opp_move_uci = moves[0]

    try:
        board_before = chess.Board(fen)
    except Exception:
        skip_reasons["invalid_fen"] += 1
        return None

    if len(board_before.piece_map()) < MIN_PIECES:
        skip_reasons["too_few_pieces"] += 1
        return None

    try:
        move_obj = chess.Move.from_uci(opp_move_uci)
    except Exception:
        skip_reasons["invalid_uci"] += 1
        return None

    if move_obj not in board_before.legal_moves:
        skip_reasons["illegal_move"] += 1
        return None

    # Skip pawn-captures-pawn
    if _pawn_captures_pawn(board_before, opp_move_uci):
        skip_reasons["pawn_captures_pawn"] += 1
        return None

    # Must have NO material threat after the move
    moving_color = board_before.turn
    board_after = board_before.copy()
    board_after.push(move_obj)
    if find_hanging_piece(board_after, moving_color) is not None:
        skip_reasons["has_threat_not_no_threat"] += 1
        return None

    # Stockfish quiet verification
    if not _verify_no_threat_quiet(engine, board_before, opp_move_uci, skip_reasons):
        skip_reasons["not_quiet_by_stockfish"] += 1
        return None

    try:
        opp_move_san = board_before.san(move_obj)
    except Exception:
        skip_reasons["san_error"] += 1
        return None

    opponent_color = not moving_color
    w1, w2 = _no_threat_wrong_options(board_after, opponent_color)

    return ThreatDrill(
        puzzle_id             = puzzle_id,
        fen                   = fen,
        opponent_move_san     = opp_move_san,
        opponent_move_uci     = opp_move_uci,
        has_threat            = False,
        correct_threat_piece  = None,
        correct_threat_square = None,
        correct_option_text   = "No immediate threat",
        wrong_option_1        = w1,
        wrong_option_2        = w2,
        no_threat_is_correct  = True,
        difficulty            = rating,
        source_puzzle_id      = puzzle_id,
    )


# ── SQL output ────────────────────────────────────────────────────────────────

_CREATE_TABLE = """\
CREATE TABLE IF NOT EXISTS threat_detection_drills (
  id                    SERIAL PRIMARY KEY,
  fen                   TEXT NOT NULL,
  opponent_move_san     TEXT NOT NULL,
  opponent_move_uci     TEXT NOT NULL,
  has_threat            BOOLEAN NOT NULL,
  correct_threat_piece  TEXT,
  correct_threat_square TEXT,
  correct_option_text   TEXT NOT NULL,
  wrong_option_1        TEXT NOT NULL,
  wrong_option_2        TEXT NOT NULL,
  no_threat_is_correct  BOOLEAN NOT NULL DEFAULT FALSE,
  difficulty            INTEGER NOT NULL,
  source_puzzle_id      TEXT,
  created_at            TIMESTAMP DEFAULT NOW()
);
"""


def _q(s: Optional[str]) -> str:
    if s is None:
        return "NULL"
    return "'" + s.replace("'", "''") + "'"


def write_sql(drills: list[ThreatDrill], path: str) -> None:
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w") as f:
        f.write(f"-- Threat Detection Drills  ({len(drills)} total)\n\n")
        f.write(_CREATE_TABLE)
        f.write("\n")
        for d in drills:
            f.write(
                "INSERT INTO threat_detection_drills\n"
                "  (fen, opponent_move_san, opponent_move_uci, has_threat,\n"
                "   correct_threat_piece, correct_threat_square, correct_option_text,\n"
                "   wrong_option_1, wrong_option_2, no_threat_is_correct,\n"
                "   difficulty, source_puzzle_id)\n"
                "VALUES (\n"
                f"  {_q(d.fen)},\n"
                f"  {_q(d.opponent_move_san)},\n"
                f"  {_q(d.opponent_move_uci)},\n"
                f"  {'TRUE' if d.has_threat else 'FALSE'},\n"
                f"  {_q(d.correct_threat_piece)},\n"
                f"  {_q(d.correct_threat_square)},\n"
                f"  {_q(d.correct_option_text)},\n"
                f"  {_q(d.wrong_option_1)},\n"
                f"  {_q(d.wrong_option_2)},\n"
                f"  {'TRUE' if d.no_threat_is_correct else 'FALSE'},\n"
                f"  {d.difficulty},\n"
                f"  {_q(d.source_puzzle_id)}\n"
                ");\n"
            )


# ── Preview output ────────────────────────────────────────────────────────────

def write_preview(
    threats: list[ThreatDrill],
    no_threats: list[ThreatDrill],
    path: str,
) -> None:
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    sample = threats[:7] + no_threats[:3]

    with open(path, "w") as f:
        f.write("THREAT DETECTION — DRILL PREVIEW  (7 threat + 3 no-threat)\n")
        f.write("=" * 65 + "\n\n")
        for i, d in enumerate(sample, 1):
            label = "THREAT" if d.has_threat else "NO THREAT"
            f.write(f"Drill {i:02d}  [{label}]\n")
            f.write(f"  Source:    {d.source_puzzle_id}\n")
            f.write(f"  FEN:       {d.fen}\n")
            f.write(f"  Opp Move:  {d.opponent_move_san} ({d.opponent_move_uci})\n")
            if d.has_threat:
                f.write(f"  Threatened:{d.correct_threat_piece} on {d.correct_threat_square}\n")
            f.write(f"  Correct:   {d.correct_option_text}\n")
            f.write(f"  Wrong 1:   {d.wrong_option_1}\n")
            f.write(f"  Wrong 2:   {d.wrong_option_2}\n")
            f.write(f"  Difficulty:{d.difficulty}\n")
            f.write("-" * 65 + "\n\n")


# ── Summary ───────────────────────────────────────────────────────────────────

def print_summary(
    threats: list[ThreatDrill],
    no_threats: list[ThreatDrill],
    skip_reasons: Counter,
) -> None:
    all_drills = threats + no_threats
    print("\n" + "=" * 65)
    print("PIPELINE COMPLETE")
    print("=" * 65)
    print(f"  Threat drills    : {len(threats)}")
    print(f"  No-threat drills : {len(no_threats)}")
    print(f"  Total            : {len(all_drills)}")

    print("\nDifficulty distribution:")
    for lo, hi in [(600, 800), (800, 1000), (1000, 1200), (1200, 1400), (1400, 1601)]:
        label = f"{lo}–{hi - 1 if hi != 1601 else 1600}"
        n     = sum(1 for d in all_drills if lo <= d.difficulty < hi)
        bar   = "█" * (n // 10)
        print(f"  {label:10s}: {n:4d}  {bar}")

    print("\nThreatened piece breakdown (threat drills):")
    piece_counts = Counter(d.correct_threat_piece for d in threats if d.correct_threat_piece)
    for piece, n in piece_counts.most_common():
        print(f"  {piece:<10s}: {n}")

    if skip_reasons:
        print("\nSkipped / errors:")
        for reason, n in skip_reasons.most_common():
            print(f"  {reason:<35s}: {n}")


# ── Stockfish helper ──────────────────────────────────────────────────────────

def _open_stockfish() -> chess.engine.SimpleEngine:
    for path in (
        "stockfish",
        "/opt/homebrew/bin/stockfish",
        "/usr/local/bin/stockfish",
        "/usr/bin/stockfish",
    ):
        try:
            return chess.engine.SimpleEngine.popen_uci(path)
        except (FileNotFoundError, chess.engine.EngineError):
            continue
    sys.exit(
        "Stockfish binary not found.\n"
        "  macOS : brew install stockfish\n"
        "  Linux : sudo apt install stockfish"
    )


# ── Main ──────────────────────────────────────────────────────────────────────

def main() -> None:
    parser = argparse.ArgumentParser(description="Generate Threat Detection chess drills")
    parser.add_argument("--csv",         default="lichess_db_puzzle.csv.zst",
                        help="Path to the puzzle CSV (.csv or .csv.zst)")
    parser.add_argument("--threats",     type=int, default=800,
                        help="Target number of threat drills (default: 800)")
    parser.add_argument("--no-threats",  type=int, default=300,
                        help="Target number of no-threat drills (default: 300)")
    parser.add_argument("--out-sql",     default="scripts/outputs/threat_detection_drills.sql")
    parser.add_argument("--out-preview", default="scripts/outputs/threat_detection_preview.txt")
    args = parser.parse_args()

    logging.basicConfig(level=logging.WARNING, format="%(levelname)s: %(message)s")

    api_key = os.environ.get("ANTHROPIC_API_KEY")
    if not api_key:
        sys.exit("ANTHROPIC_API_KEY is not set. Export it before running this script.")

    client = anthropic.Anthropic(api_key=api_key)
    skip_reasons: Counter = Counter()

    # ── Step 1: Stream and light-filter the puzzle CSV ────────────────────────
    total_target     = args.threats + args.no_threats
    max_candidates   = total_target * 5   # collect 5× to allow for heavy-filter attrition
    print(f"[1/5] Streaming puzzle CSV: {args.csv}")
    print(f"      Collecting up to {max_candidates:,} candidates (5× target) …")

    candidates: list[list[str]] = []
    scanned = 0

    text_stream, close_fn = open_csv(args.csv)
    try:
        reader = csv.reader(text_stream)
        next(reader, None)
        for cols in reader:
            scanned += 1
            if len(candidates) >= max_candidates:
                break
            if _light_filter(cols):
                candidates.append(cols)
            if scanned % 100_000 == 0:
                print(f"  scanned {scanned:,} rows  |  candidates so far: {len(candidates):,}")
    finally:
        close_fn()

    print(f"  Done. Scanned {scanned:,} rows, {len(candidates):,} passed light filter.")

    # ── Step 2: Build THREAT drills ───────────────────────────────────────────
    print(f"\n[2/5] Building threat drills  (target: {args.threats})")
    print("      Applying board validation + hanging-piece detection …")

    threat_drills: list[ThreatDrill] = []
    threat_candidates_used: set[int] = set()

    for idx, cols in enumerate(candidates):
        if len(threat_drills) >= args.threats:
            break

        drill = build_threat_drill(cols, client, skip_reasons)
        if drill is None:
            continue

        threat_drills.append(drill)
        threat_candidates_used.add(idx)
        if len(threat_drills) % 100 == 0:
            print(f"  {len(threat_drills)}/{args.threats} threat drills")

    print(f"  Built {len(threat_drills)} threat drills.")

    # ── Step 3: Build NO-THREAT drills via Stockfish ──────────────────────────
    print(f"\n[3/5] Building no-threat drills via Stockfish depth {STOCKFISH_DEPTH}"
          f"  (target: {args.no_threats})")
    print("      Verifying eval swing <= 50 cp after opponent move …")

    engine = _open_stockfish()
    no_threat_drills: list[ThreatDrill] = []

    try:
        for idx, cols in enumerate(candidates):
            if len(no_threat_drills) >= args.no_threats:
                break
            if idx in threat_candidates_used:
                continue  # don't reuse same position

            drill = build_no_threat_drill(cols, engine, skip_reasons)
            if drill is None:
                continue

            no_threat_drills.append(drill)
            if len(no_threat_drills) % 50 == 0:
                print(f"  {len(no_threat_drills)}/{args.no_threats} no-threat drills")
    finally:
        engine.quit()

    print(f"  Built {len(no_threat_drills)} no-threat drills.")

    # ── Step 4: (Options already generated inline for threat drills) ──────────
    # No-threat options are purely deterministic (no Claude needed), so Step 4
    # is already folded into Steps 2–3. Just report totals here.
    all_drills = threat_drills + no_threat_drills
    print(f"\n[4/5] Option text complete — {len(all_drills)} drills total.")
    print("      (Threat options generated via Claude haiku during Step 2)")
    print("      (No-threat options generated deterministically)")

    # ── Step 5: Write outputs ─────────────────────────────────────────────────
    print(f"\n[5/5] Writing outputs …")
    write_sql(all_drills, args.out_sql)
    write_preview(threat_drills, no_threat_drills, args.out_preview)

    print(f"  SQL     → {args.out_sql}")
    print(f"  Preview → {args.out_preview}")

    print_summary(threat_drills, no_threat_drills, skip_reasons)


if __name__ == "__main__":
    main()
