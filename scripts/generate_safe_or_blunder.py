#!/usr/bin/env python3
"""
generate_safe_or_blunder.py
Generates "Safe or Blunder?" drill data for ConvertChess.

USAGE:
    python scripts/generate_safe_or_blunder.py \\
        [--csv lichess_db_puzzle.csv.zst] \\
        [--blunders 800] \\
        [--safe 400] \\
        [--out-sql  scripts/outputs/safe_or_blunder_drills.sql] \\
        [--out-preview scripts/outputs/drills_preview.txt]

    Set ANTHROPIC_API_KEY in your environment before running.
    Stockfish must be installed: brew install stockfish

SETUP:
    pip install python-chess requests anthropic zstandard
"""

# ── PLAN ──────────────────────────────────────────────────────────────────────
#
# CSV FORMAT — matches the existing pull-safe-or-blunder.mjs interpretation:
#
#   col 0  PuzzleId
#   col 1  FEN           position BEFORE the proposed blunder (side to move = blunderer)
#   col 2  Moves         moves[0] = blunder UCI, moves[1] = refutation UCI
#   col 3  Rating        1–3000 Lichess puzzle rating
#   col 4  RatingDeviation
#   col 5  Popularity    (skipped)
#   col 6  NbPlays       (skipped)
#   col 7  Themes        space-separated Lichess theme tags
#   col 8  GameUrl       (unused — no PGN fetch needed)
#
# STEP 1  Stream the CSV (handles both .csv and .csv.zst, downloads if missing).
#         Collect up to 3× the blunder target, stopping early once we have enough.
#         Light filter (no python-chess):
#           • Rating 600–1600
#           • RatingDeviation < 100
#           • At least one tactical theme (hangingPiece, pin, fork, skewer,
#             discoveredAttack, trappedPiece)
#           • moves[0] and moves[1] present and neither is a promotion (len == 4)
#
# STEP 2  Build BLUNDER drills.
#         Heavy filter (python-chess):
#           • >= 8 pieces on the board
#           • moves[0] is a legal move in the FEN position
#         Then construct:
#           • proposed_move_san  = SAN of moves[0] played on FEN board
#           • refutation_san     = SAN of moves[1] played on the post-blunder board
#           • pattern_tag        = first matching tactical theme in Themes
#
# STEP 3  Build SAFE drills via Stockfish.
#         For each blunder drill (until the safe target is met):
#           a. Evaluate the FEN position at depth STOCKFISH_DEPTH from the
#              mover's perspective  →  before_cp
#           b. Collect all legal moves except the blunder and promotions.
#           c. Analyse all candidates in ONE Stockfish call using multipv +
#              root_moves (avoids N separate engine calls per position).
#           d. For each candidate: delta = after_cp − before_cp (mover's POV).
#              Safe if delta >= −SAFE_EVAL_THRESHOLD centipawns.
#           e. Rank safe candidates by eval delta + naturalness heuristic:
#              piece moves score +20 pts, closer-to-centre destination scores
#              higher.  Pick the top-ranked candidate.
#
# STEP 4  Generate one-sentence explanations via Claude API.
#         • Blunder prompt: explains what concrete piece/threat is missed.
#         • Safe prompt: explains why the move is safe despite looking risky.
#         • Retry once on failure; fall back to a placeholder on second failure.
#         • Light rate-limit (100 ms between calls).
#
# STEP 5  Write outputs.
#         • safe_or_blunder_drills.sql   CREATE TABLE + INSERT statements
#         • drills_preview.txt            10 human-readable examples (5 blunders,
#                                         5 safe) for a sanity check
#         • Print a final summary to stdout.
#
# ERROR HANDLING:
#   • CSV rows that fail any filter are counted by reason and reported at end.
#   • Stockfish errors on a position → skip that safe-drill attempt.
#   • Claude API failure → retry once, then use placeholder explanation.
#   • Positions with forced mates already in them → skipped for safe drills
#     (these are not "quiet" positions to judge safety from).
#
# ──────────────────────────────────────────────────────────────────────────────

import argparse
import csv
import io
import json
import logging
import os
import sys
import time
from collections import Counter
from dataclasses import dataclass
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
STOCKFISH_DEPTH     = 15
SAFE_THRESHOLD_CP   = 40    # centipawns — max eval drop that counts as "safe"

TACTICAL_THEMES = frozenset({
    "hangingPiece", "pin", "fork", "skewer", "discoveredAttack", "trappedPiece",
    "defensiveMove", "quietMove", "sacrifice", "attraction", "deflection",
    "intermezzo", "overloading", "removeTheDefender",
})

PUZZLE_CSV_URL = "https://database.lichess.org/lichess_db_puzzle.csv.zst"
CLAUDE_MODEL   = "claude-sonnet-4-20250514"
CLAUDE_TOKENS  = 150

# ── Data model ────────────────────────────────────────────────────────────────

@dataclass
class Drill:
    puzzle_id:            str
    fen:                  str       # position BEFORE the proposed move
    proposed_move_uci:    str
    proposed_move_san:    str
    is_safe:              bool
    refutation_uci:       Optional[str]
    refutation_san:       Optional[str]
    pattern_tag:          str
    explanation:          str
    difficulty:           int       # Lichess puzzle rating
    eval_delta:           Optional[int] = None   # cp change for safe moves (mover's POV)
    continuation_moves:   list = None            # SAN moves[1..] — full punishing line
    continuation_uci:     list = None            # UCI moves[1..] — persisted to DB for animation


# ── CSV streaming ─────────────────────────────────────────────────────────────

def open_csv(path: str):
    """
    Open the Lichess puzzle CSV, decompressing .zst on the fly if needed.
    Downloads the file first if it is missing.
    Returns (text_stream, close_fn).
    """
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
    Fast pre-filter that avoids constructing a chess.Board.
    Checks rating, RatingDeviation, themes, move count, and promotions.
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
    if len(moves) < 2:
        return False

    # UCI promotions are 5 chars (e.g. "e7e8q") — exclude them
    if len(moves[0]) != 4 or len(moves[1]) != 4:
        return False

    return True


def _board_filter(fen: str, proposed_uci: str, skip_reasons: Counter) -> bool:
    """
    Heavier filter using python-chess:
    checks piece count and that moves[0] is a legal move.
    """
    try:
        board = chess.Board(fen)
    except Exception:
        skip_reasons["invalid_fen"] += 1
        return False

    if len(board.piece_map()) < MIN_PIECES:
        skip_reasons["too_few_pieces"] += 1
        return False

    try:
        move = chess.Move.from_uci(proposed_uci)
    except Exception:
        skip_reasons["invalid_uci"] += 1
        return False

    if move not in board.legal_moves:
        skip_reasons["illegal_move"] += 1
        return False

    return True


# ── Blunder drill construction ────────────────────────────────────────────────

def build_blunder(cols: list[str]) -> Optional[Drill]:
    """
    Construct a blunder Drill from a passing CSV row.
    Returns None if python-chess operations fail.
    """
    puzzle_id      = cols[0].strip()
    fen            = cols[1].strip()
    moves          = cols[2].strip().split()
    rating         = int(cols[3])
    themes         = cols[7].strip().split()
    proposed_uci   = moves[0]
    refutation_uci = moves[1]

    try:
        board        = chess.Board(fen)
        prop_move    = chess.Move.from_uci(proposed_uci)
        proposed_san = board.san(prop_move)

        # Apply the blunder to get refutation SAN from the post-blunder board
        board.push(prop_move)
        ref_move = chess.Move.from_uci(refutation_uci)
        if ref_move not in board.legal_moves:
            return None
        refutation_san = board.san(ref_move)

        # Build full continuation (moves[1..]) in SAN and UCI from the post-blunder position
        continuation_sans: list[str] = []
        continuation_ucis: list[str] = []
        for uci in moves[1:]:
            try:
                m = chess.Move.from_uci(uci)
                if m not in board.legal_moves:
                    break
                continuation_sans.append(board.san(m))
                continuation_ucis.append(uci)
                board.push(m)
            except Exception:
                break
    except Exception:
        return None

    pattern_tag = next((t for t in themes if t in TACTICAL_THEMES),
                       themes[0] if themes else "tactical")

    return Drill(
        puzzle_id           = puzzle_id,
        fen                 = fen,
        proposed_move_uci   = proposed_uci,
        proposed_move_san   = proposed_san,
        is_safe             = False,
        refutation_uci      = refutation_uci,
        refutation_san      = refutation_san,
        pattern_tag         = pattern_tag,
        explanation         = "",
        difficulty          = rating,
        continuation_moves  = continuation_sans,
        continuation_uci    = continuation_ucis,
    )


# ── Stockfish safe-move finder ────────────────────────────────────────────────

def _naturalness(board: chess.Board, move: chess.Move) -> int:
    """
    Heuristic score for how "natural" a move looks, used to prefer
    thematic safe moves over random quiet pawn shuffles.
      +20  for piece moves (develops material, creates threats)
      −3×d for each step of Manhattan distance from the centre (e4/d5)
    """
    score = 0
    piece = board.piece_at(move.from_square)
    if piece and piece.piece_type != chess.PAWN:
        score += 20

    f = chess.square_file(move.to_square)
    r = chess.square_rank(move.to_square)
    # minimum Manhattan distance to any of the four central squares
    centre_dist = min(
        abs(4 - f) + abs(3 - r),   # e4
        abs(3 - f) + abs(4 - r),   # d5
        abs(4 - f) + abs(4 - r),   # e5
        abs(3 - f) + abs(3 - r),   # d4
    )
    score -= centre_dist * 3
    return score


def find_safe_move(
    engine:       chess.engine.SimpleEngine,
    fen:          str,
    blunder_uci:  str,
    skip_reasons: Counter,
) -> Optional[tuple[str, str, int]]:
    """
    Find the most natural safe alternative to the blunder in this position.
    Returns (safe_uci, safe_san, eval_delta) or None.

    eval_delta is the centipawn change from the mover's perspective after
    playing the safe move — passed through to the Drill so the Claude prompt
    can cite the concrete Stockfish number instead of vaguely saying "equal".

    Strategy:
      1. Evaluate the root position from the mover's POV  →  before_cp
      2. Analyse all legal non-blunder, non-promotion candidates in ONE
         Stockfish call via multipv + root_moves.
      3. A candidate is "safe" if its eval delta >= −SAFE_THRESHOLD_CP
         (i.e., the mover does not lose more than the threshold).
      4. Rank safe candidates by (eval delta + naturalness); return best.
    """
    try:
        board        = chess.Board(fen)
        blunder_move = chess.Move.from_uci(blunder_uci)
        mover        = board.turn
    except Exception:
        skip_reasons["safe_board_error"] += 1
        return None

    candidates = [
        m for m in board.legal_moves
        if m != blunder_move and len(m.uci()) == 4   # exclude blunder + promotions
    ]
    if not candidates:
        skip_reasons["no_candidates"] += 1
        return None

    limit = chess.engine.Limit(depth=STOCKFISH_DEPTH)

    # ── Baseline: eval before any move ────────────────────────────────────────
    try:
        base_info = engine.analyse(board, limit)
    except Exception:
        skip_reasons["stockfish_error"] += 1
        return None

    before_cp = base_info["score"].pov(mover).score(mate_score=10_000)
    if before_cp is None:
        # Position already has a forced mate — not a suitable "quiet" position
        skip_reasons["forced_mate_before"] += 1
        return None

    # ── Evaluate all candidates in one call ───────────────────────────────────
    # multipv + root_moves lets Stockfish analyse every candidate simultaneously.
    # info["score"].pov(mover) gives the evaluation from the original mover's
    # perspective for each line — positive = good for the mover.
    try:
        infos = engine.analyse(
            board,
            limit,
            multipv   = len(candidates),
            root_moves = candidates,
        )
    except Exception:
        skip_reasons["stockfish_error"] += 1
        return None

    # engine.analyse returns a list when multipv > 1, a dict when multipv == 1
    if not isinstance(infos, list):
        infos = [infos]

    safe: list[tuple[chess.Move, int]] = []
    for info in infos:
        pv = info.get("pv", [])
        if not pv:
            continue
        move = pv[0]

        after_cp = info["score"].pov(mover).score(mate_score=10_000)
        if after_cp is None:
            continue   # forced mate after this move — not a "safe" demo move

        delta = after_cp - before_cp
        if delta >= -SAFE_THRESHOLD_CP:
            safe.append((move, delta))

    if not safe:
        skip_reasons["no_safe_candidate"] += 1
        return None

    # Rank: better eval delta + naturalness heuristic
    snap = chess.Board(fen)
    best_move, best_delta = max(safe, key=lambda x: x[1] + _naturalness(snap, x[0]))
    safe_san = chess.Board(fen).san(best_move)
    return (best_move.uci(), safe_san, best_delta)


# ── Safe-move context helpers ─────────────────────────────────────────────────

def _move_type(fen: str, uci: str) -> str:
    """Return "capture", "check", or "quiet move" for the proposed safe move."""
    try:
        board = chess.Board(fen)
        move  = chess.Move.from_uci(uci)
        if board.is_capture(move):
            return "capture"
        if board.gives_check(move):
            return "check"
        return "quiet move"
    except Exception:
        return "move"


_PIECE_VALUE = {
    chess.QUEEN: 9, chess.ROOK: 5, chess.BISHOP: 3,
    chess.KNIGHT: 3, chess.PAWN: 1, chess.KING: 0,
}

def _opponent_top3_san(fen: str, safe_uci: str) -> list[str]:
    """
    Return the 3 most threatening opponent responses after the safe move, as SAN.
    Ordered by: captures (highest-value first) → checks → quiet (centralised first).
    Uses only python-chess — no engine call needed.
    """
    try:
        board = chess.Board(fen)
        board.push(chess.Move.from_uci(safe_uci))

        def priority(m: chess.Move):
            captured = board.piece_at(m.to_square)
            if captured:
                return (0, -_PIECE_VALUE.get(captured.piece_type, 0))
            if board.gives_check(m):
                return (1, 0)
            f = chess.square_file(m.to_square)
            r = chess.square_rank(m.to_square)
            dist = abs(3.5 - f) + abs(3.5 - r)
            return (2, dist)

        top = sorted(board.legal_moves, key=priority)[:3]
        return [board.san(m) for m in top]
    except Exception:
        return []


# ── Fact extraction for prompts ───────────────────────────────────────────────

_PIECE_NAME = {
    chess.PAWN: "pawn", chess.KNIGHT: "knight", chess.BISHOP: "bishop",
    chess.ROOK: "rook", chess.QUEEN: "queen", chess.KING: "king",
}


def _extract_blunder_facts(fen: str, proposed_uci: str, continuation_sans: list[str]) -> dict:
    """
    Extract plain-English facts about a blunder using python-chess.
    These facts are 100% accurate — Claude never needs to read the FEN.
    """
    try:
        board = chess.Board(fen)
        prop_move = chess.Move.from_uci(proposed_uci)

        mover_piece_obj = board.piece_at(prop_move.from_square)
        mover_piece = _PIECE_NAME.get(mover_piece_obj.piece_type, "piece") if mover_piece_obj else "piece"
        moved_to = chess.square_name(prop_move.to_square)

        # Did the player's move itself capture something?
        captured_on_move_obj = board.piece_at(prop_move.to_square)
        player_captured = _PIECE_NAME.get(captured_on_move_obj.piece_type, "piece") if captured_on_move_obj else None

        board.push(prop_move)

        # Parse the refutation move to describe what it does concretely
        refutation_action = continuation_sans[0] if continuation_sans else "?"
        if continuation_sans:
            ref_san = continuation_sans[0]
            try:
                ref_move = board.parse_san(ref_san)
                ref_piece_obj = board.piece_at(ref_move.from_square)
                ref_piece = _PIECE_NAME.get(ref_piece_obj.piece_type, "piece") if ref_piece_obj else "piece"
                ref_to = chess.square_name(ref_move.to_square)
                target_obj = board.piece_at(ref_move.to_square)
                if target_obj:
                    taken = _PIECE_NAME.get(target_obj.piece_type, "piece")
                    refutation_action = f"{ref_san} (the {ref_piece} captures your {taken} on {ref_to})"
                else:
                    refutation_action = f"{ref_san} (the {ref_piece} moves to {ref_to})"
            except Exception:
                pass

        return {
            "mover_piece": mover_piece,
            "moved_to": moved_to,
            "player_captured": player_captured,
            "refutation_action": refutation_action,
        }
    except Exception:
        return {
            "mover_piece": "piece",
            "moved_to": "?",
            "player_captured": None,
            "refutation_action": continuation_sans[0] if continuation_sans else "?",
        }


def _extract_safe_facts(fen: str, proposed_uci: str, proposed_san: str, eval_delta: int) -> dict:
    """
    Extract plain-English facts about a safe move using python-chess.
    """
    try:
        board = chess.Board(fen)
        move = chess.Move.from_uci(proposed_uci)

        mover_piece_obj = board.piece_at(move.from_square)
        mover_piece = _PIECE_NAME.get(mover_piece_obj.piece_type, "piece") if mover_piece_obj else "piece"
        dest_sq = chess.square_name(move.to_square)

        captured_obj = board.piece_at(move.to_square)
        captures_desc = f"captures the {_PIECE_NAME.get(captured_obj.piece_type, 'piece')} on {dest_sq}" if captured_obj else None

        gives_check = board.gives_check(move)

        board.push(move)
        # Count attackers and defenders of the landing square to describe safety
        attackers = len(board.attackers(board.turn, move.to_square))
        defenders = len(board.attackers(not board.turn, move.to_square))

        return {
            "mover_piece": mover_piece,
            "dest_sq": dest_sq,
            "captures_desc": captures_desc,
            "gives_check": gives_check,
            "attackers": attackers,
            "defenders": defenders,
            "eval_delta": eval_delta,
        }
    except Exception:
        return {
            "mover_piece": "piece",
            "dest_sq": "?",
            "captures_desc": None,
            "gives_check": False,
            "attackers": 0,
            "defenders": 0,
            "eval_delta": eval_delta,
        }


# ── Claude explanations ───────────────────────────────────────────────────────

_BLUNDER_PROMPT = """\
You are a chess coach explaining a mistake to a player rated around 1000 ELO.

These are VERIFIED FACTS about the position (do not add any analysis of your own):
- The player moved their {mover_piece} to {moved_to}{player_capture_note}
- The opponent's best response: {refutation_action}
- Full punishing sequence: {full_continuation_san}
- Tactical theme: {pattern_tag}

Write exactly one sentence (max 25 words) explaining WHY the player's move was a blunder.
Use ONLY the facts listed above. Do NOT invent piece locations, squares, or captures not listed here.
Do not start with "This move" or "The move". Write directly to the player.
"""

_SAFE_PROMPT = """\
You are a chess coach explaining a move to a player rated around 1000 ELO.

These are VERIFIED FACTS about the position (do not add any analysis of your own):
- The player moved their {mover_piece} to {dest_sq}{capture_note}{check_note}
- Stockfish confirms the position only changes by {eval_delta} centipawns — essentially equal
- The {mover_piece} on {dest_sq} is attacked by {attackers} opponent piece(s) and defended by {defenders} of your piece(s)
- The opponent's most threatening responses: {opponent_top3}

Write exactly one sentence (max 25 words) explaining WHY the move is safe.
Use ONLY the facts listed above. Do NOT invent piece locations or squares not listed here.
Do NOT describe king escape squares or specific defensive moves. Do not start with "This move" or "The move".
"""

_PLACEHOLDER = "Check if your piece is safe before moving."


def generate_explanation(client: anthropic.Anthropic, drill: Drill) -> str:
    """
    Call the Claude API for a one-sentence drill explanation.
    Facts are pre-extracted with python-chess so Claude never needs to parse the FEN.
    Retries once on failure; returns a placeholder on second failure.
    """
    if drill.is_safe:
        top3 = _opponent_top3_san(drill.fen, drill.proposed_move_uci)
        facts = _extract_safe_facts(drill.fen, drill.proposed_move_uci, drill.proposed_move_san, drill.eval_delta or 0)
        capture_note = f", capturing the {facts['captures_desc']}" if facts["captures_desc"] else ""
        check_note = ", giving check" if facts["gives_check"] else ""
        prompt = _SAFE_PROMPT.format(
            mover_piece   = facts["mover_piece"],
            dest_sq       = facts["dest_sq"],
            capture_note  = capture_note,
            check_note    = check_note,
            eval_delta    = facts["eval_delta"],
            attackers     = facts["attackers"],
            defenders     = facts["defenders"],
            opponent_top3 = ", ".join(top3) if top3 else "no notable threats",
        )
    else:
        continuation = drill.continuation_moves or []
        full_continuation_san = ", ".join(continuation) if continuation else (drill.refutation_san or "?")
        facts = _extract_blunder_facts(drill.fen, drill.proposed_move_uci, continuation)
        player_capture_note = f", capturing a {facts['player_captured']}" if facts["player_captured"] else ""
        prompt = _BLUNDER_PROMPT.format(
            mover_piece          = facts["mover_piece"],
            moved_to             = facts["moved_to"],
            player_capture_note  = player_capture_note,
            refutation_action    = facts["refutation_action"],
            full_continuation_san = full_continuation_san,
            pattern_tag          = drill.pattern_tag,
        )

    for attempt in range(2):
        try:
            resp = client.messages.create(
                model    = CLAUDE_MODEL,
                max_tokens = CLAUDE_TOKENS,
                messages = [{"role": "user", "content": prompt}],
            )
            return resp.content[0].text.strip()
        except Exception as e:
            logging.warning("Claude API attempt %d failed: %s", attempt + 1, e)
            if attempt == 0:
                time.sleep(3)

    return _PLACEHOLDER


# ── SQL output ────────────────────────────────────────────────────────────────

_CREATE_TABLE = """\
CREATE TABLE IF NOT EXISTS safe_or_blunder_drills (
  id                      SERIAL PRIMARY KEY,
  fen                     TEXT    NOT NULL,
  proposed_move_uci       TEXT    NOT NULL,
  proposed_move_san       TEXT    NOT NULL,
  is_safe                 BOOLEAN NOT NULL,
  refutation_move_uci     TEXT,
  refutation_move_san     TEXT,
  pattern_tag             TEXT    NOT NULL,
  explanation             TEXT    NOT NULL,
  difficulty              INTEGER NOT NULL,
  source_puzzle_id        TEXT,
  continuation_moves_uci  TEXT,
  created_at              TIMESTAMP DEFAULT NOW()
);
"""


def _q(s: Optional[str]) -> str:
    """Wrap a Python string as a SQL string literal, or NULL."""
    if s is None:
        return "NULL"
    return "'" + s.replace("'", "''") + "'"


def write_sql(drills: list[Drill], path: str) -> None:
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w") as f:
        f.write(f"-- Safe or Blunder? Drills  ({len(drills)} total)\n\n")
        f.write(_CREATE_TABLE)
        f.write("\n")
        for d in drills:
            cont_uci_json = json.dumps(d.continuation_uci) if d.continuation_uci else None
            f.write(
                "INSERT INTO safe_or_blunder_drills\n"
                "  (fen, proposed_move_uci, proposed_move_san, is_safe,\n"
                "   refutation_move_uci, refutation_move_san, pattern_tag,\n"
                "   explanation, difficulty, source_puzzle_id, continuation_moves_uci)\n"
                "VALUES (\n"
                f"  {_q(d.fen)},\n"
                f"  {_q(d.proposed_move_uci)},\n"
                f"  {_q(d.proposed_move_san)},\n"
                f"  {'TRUE' if d.is_safe else 'FALSE'},\n"
                f"  {_q(d.refutation_uci)},\n"
                f"  {_q(d.refutation_san)},\n"
                f"  {_q(d.pattern_tag)},\n"
                f"  {_q(d.explanation)},\n"
                f"  {d.difficulty},\n"
                f"  {_q(d.puzzle_id)},\n"
                f"  {_q(cont_uci_json)}\n"
                ");\n"
            )


# ── Preview output ────────────────────────────────────────────────────────────

def write_preview(blunders: list[Drill], safes: list[Drill], path: str) -> None:
    """Write 10 human-readable examples (5 blunders + 5 safe) for sanity-checking."""
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    sample = blunders[:5] + safes[:5]

    with open(path, "w") as f:
        f.write("SAFE OR BLUNDER? — DRILL PREVIEW  (5 blunders + 5 safe)\n")
        f.write("=" * 65 + "\n\n")
        for i, d in enumerate(sample, 1):
            label = "SAFE" if d.is_safe else "BLUNDER"
            f.write(f"Drill {i:02d}  [{label}]\n")
            f.write(f"  Source:    {d.puzzle_id}\n")
            f.write(f"  FEN:       {d.fen}\n")
            f.write(f"  Proposed:  {d.proposed_move_san} ({d.proposed_move_uci})\n")
            if not d.is_safe and d.refutation_san:
                f.write(f"  Punished:  {d.refutation_san} ({d.refutation_uci})\n")
            f.write(f"  Pattern:   {d.pattern_tag}\n")
            f.write(f"  Difficulty:{d.difficulty}\n")
            f.write(f"  Explain:   {d.explanation}\n")
            f.write("-" * 65 + "\n\n")


# ── Summary ───────────────────────────────────────────────────────────────────

def print_summary(blunders: list[Drill], safes: list[Drill], skip_reasons: Counter) -> None:
    all_drills = blunders + safes
    print("\n" + "=" * 65)
    print("PIPELINE COMPLETE")
    print("=" * 65)
    print(f"  Blunder drills : {len(blunders)}")
    print(f"  Safe drills    : {len(safes)}")
    print(f"  Total          : {len(all_drills)}")

    print("\nDifficulty distribution:")
    for lo, hi in [(600, 800), (800, 1000), (1000, 1200), (1200, 1400), (1400, 1601)]:
        label = f"{lo}–{hi - 1 if hi != 1601 else 1600}"
        n     = sum(1 for d in all_drills if lo <= d.difficulty < hi)
        bar   = "█" * (n // 10)
        print(f"  {label:10s}: {n:4d}  {bar}")

    print("\nPattern tag breakdown:")
    for tag, n in Counter(d.pattern_tag for d in all_drills).most_common():
        print(f"  {tag:<22s}: {n}")

    if skip_reasons:
        print("\nSkipped / errors:")
        for reason, n in skip_reasons.most_common():
            print(f"  {reason:<30s}: {n}")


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
    parser = argparse.ArgumentParser(description="Generate Safe-or-Blunder chess drills")
    parser.add_argument("--csv",         default="lichess_db_puzzle.csv.zst",
                        help="Path to the puzzle CSV file (.csv or .csv.zst)")
    parser.add_argument("--blunders",    type=int, default=800,
                        help="Target number of blunder drills (default: 800)")
    parser.add_argument("--safe",        type=int, default=400,
                        help="Target number of safe drills (default: 400)")
    parser.add_argument("--out-sql",     default="scripts/outputs/safe_or_blunder_drills.sql")
    parser.add_argument("--out-preview", default="scripts/outputs/drills_preview.txt")
    args = parser.parse_args()

    logging.basicConfig(level=logging.WARNING, format="%(levelname)s: %(message)s")

    api_key = os.environ.get("ANTHROPIC_API_KEY")
    if not api_key:
        sys.exit("ANTHROPIC_API_KEY is not set. Export it before running this script.")

    skip_reasons: Counter = Counter()

    # ── Step 1: Stream and light-filter the puzzle CSV ────────────────────────
    print(f"[1/5] Streaming puzzle CSV: {args.csv}")
    print(      "      Collecting up to 3× the blunder target as candidates …")

    max_candidates = args.blunders * 3
    candidates: list[list[str]] = []
    scanned = 0

    text_stream, close_fn = open_csv(args.csv)
    try:
        reader = csv.reader(text_stream)
        next(reader, None)              # skip header row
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

    # ── Step 2: Build blunder drills ──────────────────────────────────────────
    print(f"\n[2/5] Building blunder drills  (target: {args.blunders})")

    blunder_drills: list[Drill] = []
    for cols in candidates:
        if len(blunder_drills) >= args.blunders:
            break
        fen          = cols[1].strip()
        proposed_uci = cols[2].strip().split()[0]

        if not _board_filter(fen, proposed_uci, skip_reasons):
            continue

        drill = build_blunder(cols)
        if drill is None:
            skip_reasons["drill_build_error"] += 1
            continue

        blunder_drills.append(drill)
        if len(blunder_drills) % 100 == 0:
            print(f"  {len(blunder_drills)}/{args.blunders}")

    print(f"  Built {len(blunder_drills)} blunder drills.")

    # ── Step 3: Build safe drills via Stockfish ───────────────────────────────
    print(f"\n[3/5] Generating safe drills via Stockfish depth {STOCKFISH_DEPTH}"
          f"  (target: {args.safe})")
    print("      Each position analyses all legal candidates in one engine call.")

    safe_drills: list[Drill] = []
    engine = _open_stockfish()

    try:
        for bd in blunder_drills:
            if len(safe_drills) >= args.safe:
                break

            result = find_safe_move(engine, bd.fen, bd.proposed_move_uci, skip_reasons)
            if result is None:
                continue

            safe_uci, safe_san, eval_delta = result
            safe_drills.append(Drill(
                puzzle_id         = bd.puzzle_id + "_safe",
                fen               = bd.fen,
                proposed_move_uci = safe_uci,
                proposed_move_san = safe_san,
                is_safe           = True,
                refutation_uci    = None,
                refutation_san    = None,
                pattern_tag       = bd.pattern_tag,
                explanation       = "",
                difficulty        = bd.difficulty,
                eval_delta        = eval_delta,
            ))
            if len(safe_drills) % 50 == 0:
                print(f"  {len(safe_drills)}/{args.safe}")
    finally:
        engine.quit()

    print(f"  Generated {len(safe_drills)} safe drills.")

    # ── Step 4: Generate explanations via Claude API ──────────────────────────
    all_drills = blunder_drills + safe_drills
    print(f"\n[4/5] Generating {len(all_drills)} explanations via {CLAUDE_MODEL} …")
    client = anthropic.Anthropic(api_key=api_key)

    placeholder_count = 0
    for i, drill in enumerate(all_drills):
        drill.explanation = generate_explanation(client, drill)
        if drill.explanation == _PLACEHOLDER:
            placeholder_count += 1
        if (i + 1) % 100 == 0:
            print(f"  {i + 1}/{len(all_drills)} explanations done")
        time.sleep(0.1)     # 10 req/s — well within Claude API limits

    if placeholder_count:
        print(f"  Note: {placeholder_count} drills received the placeholder explanation.")

    # ── Step 5: Write outputs ─────────────────────────────────────────────────
    print(f"\n[5/5] Writing outputs …")
    write_sql(all_drills, args.out_sql)
    write_preview(blunder_drills, safe_drills, args.out_preview)

    print(f"  SQL     → {args.out_sql}")
    print(f"  Preview → {args.out_preview}")

    print_summary(blunder_drills, safe_drills, skip_reasons)


if __name__ == "__main__":
    main()
