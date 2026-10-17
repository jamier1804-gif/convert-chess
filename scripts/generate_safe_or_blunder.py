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

    Explanations are built as deterministic, mechanically-verified sentences
    (python-chess computes the actual capture ledger / fork / pin geometry).
    No LLM is involved at any point in this pipeline.
    Stockfish must be installed: brew install stockfish

SETUP:
    pip install python-chess requests zstandard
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
#           • Rating MIN_RATING–MAX_RATING (default 1200–2200; override via flags)
#           • RatingDeviation < 100
#           • At least one tactical theme (hangingPiece, pin, fork, skewer,
#             discoveredAttack, trappedPiece)
#           • ENDGAME GATE (default on): a material-specific endgame theme
#             (rookEndgame, pawnEndgame, …) and NOT a mateIn1/mateIn2 shot.
#             Disable with --no-endgame.
#           • moves[0] and moves[1] present and neither is a promotion (len == 4)
#
# STEP 2  Build candidate BLUNDER drills.
#         Heavy filter (python-chess):
#           • piece count in [4, 10] with the endgame gate on, else >= 8
#           • moves[0] is a legal move in the FEN position
#         Then construct:
#           • proposed_move_san  = SAN of moves[0] played on FEN board
#           • refutation_san     = SAN of moves[1] played on the post-blunder board
#           • pattern_tag        = first matching tactical theme in Themes
#         These are candidates only — Step 3 discards any that turn out to
#         have no genuine safe alternative.
#
# STEP 3  Verify each candidate blunder has a genuine safe alternative, and
#         build paired SAFE drills, via Stockfish.
#         For each candidate blunder drill (until the blunder target is met):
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
#           f. If NO candidate is safe (including if the position was already
#              forced mate before the blunder — e.g. the blunderer was in
#              check with every legal reply losing anyway), the position has
#              no legitimate "safe or blunder" choice to teach. DROP the
#              blunder drill entirely, not just its safe pairing.
#
# STEP 4  Build one-sentence explanations.
#         • A deterministic template sentence, purely from facts computed
#           with python-chess (full capture ledger across the forced
#           sequence, net material swing, and — for fork/pin puzzles — the
#           concrete forked/pinned pieces found via board geometry, plus a
#           canned per-pattern-tag phrase for the rest). No LLM involved.
#
# STEP 5  Write outputs.
#         • safe_or_blunder_drills.sql   CREATE TABLE + INSERT statements
#         • drills_preview.txt            10 human-readable examples (5 blunders,
#                                         5 safe) for a sanity check
#         • Print a final summary to stdout.
#
# ERROR HANDLING:
#   • CSV rows that fail any filter are counted by reason and reported at end.
#   • Stockfish errors on a position → drop that blunder candidate.
#   • Positions with forced mates already in them (no legal reply saves the
#     blunderer) → the blunder drill is dropped entirely, not just its safe
#     pairing — there is no legitimate "safe" choice to teach there.
#
# ──────────────────────────────────────────────────────────────────────────────

import argparse
import csv
import io
import json
import logging
import os
import sys
from collections import Counter
from dataclasses import dataclass
from pathlib import Path
from typing import Optional

import chess
import chess.engine
import requests


# ── Constants ─────────────────────────────────────────────────────────────────

# Wide band so the in-run difficulty ramp spans easy→hard. Overridable with
# --min-rating / --max-rating. Lichess source ratings go to ~3000.
MIN_RATING          = 1200
MAX_RATING          = 2200
MAX_RATING_DEV      = 100
MIN_PIECES          = 8
STOCKFISH_DEPTH     = 15
SAFE_THRESHOLD_CP   = 40    # centipawns — max eval drop that counts as "safe"

# Player-POV cp bands used to decide whether a "blunder" actually changed the
# result. The win cut matches WIN_CP in src/lib/import/blunderScan.ts. The loss
# cut is deliberately -200, not blunderScan's -90 (which counted e.g. -150 ->
# mated as "no band change") and not -300 (which counted e.g. 0 -> -269 as
# "no band change", dropping genuine blunders such as sob:394 and sob:1161).
# Positions at or below _ALREADY_LOST_CP before the move are rejected outright.
_RESULT_WIN_CP      = 150
_RESULT_LOSS_CP     = -200
_ALREADY_LOST_CP    = -300

TACTICAL_THEMES = frozenset({
    "hangingPiece", "pin", "fork", "skewer", "discoveredAttack", "trappedPiece",
    "defensiveMove", "quietMove", "sacrifice", "attraction", "deflection",
    "intermezzo", "overloading", "removeTheDefender",
})

# ── Endgame gate (ConvertChess) ──────────────────────────────────────────────
# When ENDGAME_ONLY is set (the default — see --no-endgame to disable), a
# candidate must also carry a MATERIAL-SPECIFIC Lichess endgame tag and sit
# under a piece-count ceiling. The bare `endgame` tag is intentionally absent:
# on Lichess it only means "few pieces" and lets middlegame shots through.
ENDGAME_THEMES = frozenset({
    "pawnEndgame", "rookEndgame", "bishopEndgame",
    "knightEndgame", "queenEndgame", "queenRookEndgame",
})
# Short mating-net shots — dropped even in endgame mode (Mate Rush covers mates,
# and "mate in 1/2" is a calculation shot, not a safe-or-blunder judgement call).
EXCLUDE_THEMES = frozenset({"mateIn1", "mateIn2", "oneMove"})
MAX_PIECES_ENDGAME = 10   # both kings included
MIN_PIECES_ENDGAME = 4    # 2 kings + 2 units — pawn endings can be this sparse
ENDGAME_ONLY = True       # overridden in main() from --endgame / --no-endgame

PUZZLE_CSV_URL = "https://database.lichess.org/lichess_db_puzzle.csv.zst"

# ── Endgame category ────────────────────────────────────────────────────────
# Mirror of src/lib/endgame/categories.ts — five coarse buckets, tag-first with
# a piece-composition fallback. Priority queen > rook > minor > pawn matches how
# Lichess assigns the mutually-exclusive *Endgame tags.
def _category_from_themes(themes) -> Optional[str]:
    t = set(themes)
    if "queenEndgame" in t or "queenRookEndgame" in t:
        return "queen"
    if "rookEndgame" in t:
        return "rook"
    if "bishopEndgame" in t or "knightEndgame" in t:
        return "minor"
    if "pawnEndgame" in t:
        return "pawn"
    return None

def _category_from_fen(fen: str) -> str:
    board = fen.split(" ", 1)[0]
    has_q = any(c in board for c in "Qq")
    has_r = any(c in board for c in "Rr")
    has_minor = any(c in board for c in "BbNn")
    has_pawn = any(c in board for c in "Pp")
    if has_q:
        return "queen"
    if has_r:
        return "rook"
    if has_minor:
        return "minor"
    if has_pawn:
        return "pawn"
    return "other"

def classify_endgame(fen: str, themes) -> str:
    return _category_from_themes(themes) or _category_from_fen(fen)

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
    endgame_category:     str = "other"   # pawn|rook|minor|queen|other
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
    if ENDGAME_ONLY:
        if not (themes & ENDGAME_THEMES):
            return False
        if themes & EXCLUDE_THEMES:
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

    n_pieces = len(board.piece_map())
    min_pieces = MIN_PIECES_ENDGAME if ENDGAME_ONLY else MIN_PIECES
    if n_pieces < min_pieces:
        skip_reasons["too_few_pieces"] += 1
        return False
    if ENDGAME_ONLY and n_pieces > MAX_PIECES_ENDGAME:
        skip_reasons["too_many_pieces_for_endgame"] += 1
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
        endgame_category    = classify_endgame(fen, themes),
        continuation_moves  = continuation_sans,
        continuation_uci    = continuation_ucis,
    )


# ── Blunder validity filter (CC-014/022/033) ──────────────────────────────────
# A candidate "blunder" only teaches something if a defensive resource genuinely
# existed: the position wasn't already lost, the proposed move isn't actually
# the engine's best move, and the move actually changes the result band
# (a "faster mate" is not a blunder).

_SYZYGY_TABLEBASE = None
_SYZYGY_PATH_CHECKED = False


def _get_syzygy_tablebase():
    """Lazily open the Syzygy tablebase directory from the SYZYGY_PATH env var, if set."""
    global _SYZYGY_TABLEBASE, _SYZYGY_PATH_CHECKED
    if _SYZYGY_PATH_CHECKED:
        return _SYZYGY_TABLEBASE
    _SYZYGY_PATH_CHECKED = True
    path = os.environ.get("SYZYGY_PATH")
    if not path:
        print(
            "WARNING: SYZYGY_PATH is not set — the tablebase 'already lost' check "
            "is skipped; only the engine cp cut-off is applied.",
            file=sys.stderr,
        )
        return None
    try:
        import chess.syzygy
        _SYZYGY_TABLEBASE = chess.syzygy.open_tablebase(path)
    except Exception:
        _SYZYGY_TABLEBASE = None
    return _SYZYGY_TABLEBASE


def _probe_tablebase_root(board: chess.Board) -> Optional[str]:
    """
    Syzygy WDL root classification ('win'|'draw'|'loss') from the mover's POV,
    for positions with <=5 pieces. Cursed wins and blessed losses count as
    'draw' (the 50-move rule means they are not realistically convertible).
    Returns None if SYZYGY_PATH isn't set, the tables are unavailable, or the
    position has too many pieces.
    """
    if len(board.piece_map()) > 5:
        return None
    tablebase = _get_syzygy_tablebase()
    if tablebase is None:
        return None
    try:
        wdl = tablebase.probe_wdl(board)
    except Exception:
        return None
    if wdl >= 2:
        return "win"
    if wdl <= -2:
        return "loss"
    return "draw"


def _result_band(cp: int) -> str:
    """Player-POV cp → band (win cut as blunderScan.ts; loss cut -200, see _RESULT_LOSS_CP)."""
    if cp >= _RESULT_WIN_CP:
        return "winning"
    if cp <= _RESULT_LOSS_CP:
        return "losing"
    return "holdable"


def blunder_rejection_reason(
    before_cp: int,
    best_uci: str,
    proposed_uci: str,
    after_blunder_cp: int,
    tb_root: Optional[str] = None,
) -> Optional[str]:
    """
    Decide whether a candidate "blunder" move is actually safe to teach as one.

    All cps are from the MOVER's point of view, with mate scores already
    mapped via mate_score=10_000. tb_root is the Syzygy WDL root
    classification ('win'|'draw'|'loss') for <=5-piece positions, or None if
    not probed. Returns a skip-reason string, or None if the candidate is a
    genuine blunder.
    """
    if tb_root == "loss" or before_cp <= _ALREADY_LOST_CP:
        return "already_lost_before"
    if proposed_uci == best_uci:
        return "blunder_is_engine_best"
    if _result_band(before_cp) == _result_band(after_blunder_cp):
        return "no_result_band_change"
    return None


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

    base_pov = base_info["score"].pov(mover)

    # Absolute check: is the mover already facing forced mate no matter what
    # they play? A relative eval-delta comparison alone can't catch this —
    # if every legal reply is losing, the "least bad" one still has a delta
    # near zero relative to the (already catastrophic) baseline and would
    # slip through the safe-candidate ranking below.
    if base_pov.is_mate() and base_pov.mate() < 0:
        skip_reasons["forced_mate_before"] += 1
        return None

    before_cp = base_pov.score(mate_score=10_000)
    if before_cp is None:
        # Position already has a forced mate — not a suitable "quiet" position
        skip_reasons["forced_mate_before"] += 1
        return None

    # ── Blunder validity: was there really a defensive resource? ─────────────
    # base_info's pv[0] is the engine's best move in this position; evaluate
    # the proposed blunder itself (root_moves=[blunder_move], same limit) to
    # see whether it actually changes the result band.
    best_move = base_info.get("pv", [None])[0]
    best_uci = best_move.uci() if best_move else None
    try:
        blunder_info = engine.analyse(board, limit, root_moves=[blunder_move])
    except Exception:
        skip_reasons["stockfish_error"] += 1
        return None
    after_blunder_cp = blunder_info["score"].pov(mover).score(mate_score=10_000)
    if after_blunder_cp is None:
        skip_reasons["stockfish_error"] += 1
        return None

    tb_root = _probe_tablebase_root(board)
    rejection = blunder_rejection_reason(before_cp, best_uci, blunder_uci, after_blunder_cp, tb_root)
    if rejection is not None:
        skip_reasons[rejection] += 1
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


# ── Fact extraction for prompts ───────────────────────────────────────────────

_PIECE_NAME = {
    chess.PAWN: "pawn", chess.KNIGHT: "knight", chess.BISHOP: "bishop",
    chess.ROOK: "rook", chess.QUEEN: "queen", chess.KING: "king",
}


def _build_ledger(fen: str, proposed_uci: str, continuation_uci: list[str]) -> list[dict]:
    """
    Replay the blunder plus the full forced continuation move-by-move and
    record exactly what each move does (piece, destination, capture, check,
    mate). This ledger is the single source of truth for the blunder
    explanation — nothing downstream is allowed to infer "what happened"
    from a bare SAN string.

    ledger[0] is always the blunder itself (by_blunderer=True). From
    ledger[1] on, sides strictly alternate starting with the opponent's
    refutation (by_blunderer=False).
    """
    board = chess.Board(fen)
    ledger: list[dict] = []

    def _record(move: chess.Move, by_blunderer: bool) -> bool:
        if move not in board.legal_moves:
            return False
        piece_obj = board.piece_at(move.from_square)
        piece = _PIECE_NAME.get(piece_obj.piece_type, "piece") if piece_obj else "piece"
        captured_obj = board.piece_at(move.to_square)
        captured = _PIECE_NAME.get(captured_obj.piece_type) if captured_obj else None
        captured_value = _PIECE_VALUE.get(captured_obj.piece_type, 0) if captured_obj else 0
        san = board.san(move)
        is_check = board.gives_check(move)
        board.push(move)
        ledger.append({
            "san": san, "piece": piece, "to": chess.square_name(move.to_square),
            "captured": captured, "captured_value": captured_value,
            "is_check": is_check, "is_mate": board.is_checkmate(),
            "by_blunderer": by_blunderer,
        })
        return True

    try:
        if not _record(chess.Move.from_uci(proposed_uci), by_blunderer=True):
            return ledger
        for i, uci in enumerate(continuation_uci):
            if not _record(chess.Move.from_uci(uci), by_blunderer=(i % 2 == 1)):
                break
    except Exception:
        pass
    return ledger


def _material_swing(ledger: list[dict]) -> int:
    """Net material (in points) the blunderer loses across the ledger; >0 = bad for them."""
    lost = sum(e["captured_value"] for e in ledger if not e["by_blunderer"] and e["captured"])
    won = sum(e["captured_value"] for e in ledger if e["by_blunderer"] and e["captured"])
    return lost - won


def _headline_loss(ledger: list[dict]) -> Optional[dict]:
    """The single most valuable piece the blunderer loses across the whole sequence, if any."""
    losses = [e for e in ledger if not e["by_blunderer"] and e["captured"]]
    return max(losses, key=lambda e: e["captured_value"]) if losses else None


def _find_fork_targets(fen: str, proposed_uci: str, continuation_uci: list[str]):
    """
    After the refutation move, does the piece that just moved attack 2+ of
    the blunderer's non-pawn pieces at once? Returns the two highest-value
    targets as (piece_type, square), or None if this isn't a real fork.
    """
    if not continuation_uci:
        return None
    try:
        board = chess.Board(fen)
        board.push(chess.Move.from_uci(proposed_uci))
        blunderer_color = not board.turn
        ref_move = chess.Move.from_uci(continuation_uci[0])
        if ref_move not in board.legal_moves:
            return None
        board.push(ref_move)
        targets = [
            (p.piece_type, sq)
            for sq in board.attacks(ref_move.to_square)
            if (p := board.piece_at(sq)) and p.color == blunderer_color and p.piece_type != chess.PAWN
        ]
        if len(targets) < 2:
            return None
        targets.sort(key=lambda t: -_PIECE_VALUE.get(t[0], 0))
        return targets[:2]
    except Exception:
        return None


def _find_pin(fen: str, proposed_uci: str, continuation_uci: list[str]):
    """
    After the refutation move, is one of the blunderer's own pieces absolutely
    pinned to their king? Returns (pinned_piece_type, pinned_square) or None.
    """
    if not continuation_uci:
        return None
    try:
        board = chess.Board(fen)
        board.push(chess.Move.from_uci(proposed_uci))
        blunderer_color = not board.turn
        ref_move = chess.Move.from_uci(continuation_uci[0])
        if ref_move not in board.legal_moves:
            return None
        board.push(ref_move)
        for sq, piece in board.piece_map().items():
            if piece.color == blunderer_color and piece.piece_type != chess.KING and board.is_pinned(blunderer_color, sq):
                return (piece.piece_type, sq)
        return None
    except Exception:
        return None


def _extract_safe_facts(fen: str, proposed_uci: str) -> dict:
    """
    Extract plain-English facts about a safe move using python-chess.

    Deliberately does NOT count attackers/defenders of the landing square:
    chess.Board.attackers() is pure geometry — it includes a king "attacking"
    a square it could never legally capture on (e.g. because recapturing
    would walk into check), which previously produced false "any trade
    favors you" claims. Safety here is already Stockfish-verified at
    generation time (see find_safe_move); the explanation just states the
    verdict, not an unverifiable mechanism.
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

        return {
            "mover_piece": mover_piece,
            "dest_sq": dest_sq,
            "captures_desc": captures_desc,
            "gives_check": gives_check,
        }
    except Exception:
        return {
            "mover_piece": "piece",
            "dest_sq": "?",
            "captures_desc": None,
            "gives_check": False,
        }


# ── Explanations: pure deterministic templates, no LLM ─────────────────────
#
# Every explanation is built entirely from python-chess facts (capture
# ledger, fork/pin geometry) — no LLM is ever involved, so there's nothing to
# hallucinate or need to fact-check. Canned per-pattern phrasing mirrors the
# wording already shown in the app's result card (src/routes/safe-or-blunder/
# +page.svelte's patternMessage map) for consistency.

_PATTERN_PHRASE = {
    "fork": "You missed a fork.",
    "hangingPiece": "That piece was hanging.",
    "pin": "You missed a pin.",
    "skewer": "You missed a skewer.",
    "discoveredAttack": "You missed a discovered attack.",
    "trappedPiece": "That piece was trapped.",
    "deflection": "You missed a deflection.",
    "attraction": "You missed an attraction sacrifice.",
    "sacrifice": "You missed a winning sacrifice.",
    "intermezzo": "You missed an in-between move.",
    "overloading": "The defender was overloaded.",
    "removeTheDefender": "You missed removing the defender.",
    # Only reached for drills that already passed blunder_rejection_reason
    # (Step 3), so there always was a genuine defensive resource here.
    "defensiveMove": "There was a defensive resource.",
    "quietMove": "You missed a quiet move.",
}


def _outcome_label(cp: Optional[int]) -> str:
    """Bucket a centipawn score (mover's POV) into a plain-English verdict."""
    if cp is None or cp >= 150:
        return "winning"
    if cp <= -300:
        return "lost"
    if cp <= -50:
        return "worse"
    return "level"


def _outcome_swing(
    engine: "chess.engine.SimpleEngine",
    fen: str,
    proposed_uci: str,
    continuation_uci: list[str],
) -> Optional[tuple[str, str]]:
    """
    Fallback for blunders with no single-capture "headline" loss to point to
    (common in king/pawn endgames: the loss is positional — opposition,
    zugzwang, a passed pawn getting through — not a piece falling for free).

    Evaluates the position before the blunder and after the FULL forced
    sequence, both from the original mover's POV, and buckets each into
    winning/level/worse/lost. Returns (before_label, after_label), or None
    if the buckets are the same (nothing to say) or analysis fails.
    """
    limit = chess.engine.Limit(depth=STOCKFISH_DEPTH)
    try:
        board = chess.Board(fen)
        mover = board.turn
        before = engine.analyse(board, limit)
        before_cp = before["score"].pov(mover).score(mate_score=10_000)

        for uci in [proposed_uci] + continuation_uci:
            move = chess.Move.from_uci(uci)
            if move not in board.legal_moves:
                return None
            board.push(move)

        after = engine.analyse(board, limit)
        after_cp = after["score"].pov(mover).score(mate_score=10_000)
    except Exception:
        return None

    before_label, after_label = _outcome_label(before_cp), _outcome_label(after_cp)
    if before_label == after_label:
        return None
    return (before_label, after_label)


def _build_blunder_template(
    drill: "Drill",
    ledger: list[dict],
    engine: "chess.engine.SimpleEngine | None" = None,
) -> str:
    """Deterministic, mechanically-verified one-sentence blunder explanation."""
    if len(ledger) < 2:
        return "That move loses material — check the board before committing to it."

    ref = ledger[1]
    ref_desc = ref["san"]
    phrase = _PATTERN_PHRASE.get(drill.pattern_tag, "That move was a blunder.")

    # Checkmate takes priority over every other framing — if the refutation
    # (or the end of the forced sequence) is mate, that's the headline fact,
    # not "you lose N points of material" or "you can only save one".
    if ledger[-1]["is_mate"]:
        if len(ledger) == 2:
            return f"{phrase} {ref_desc} is checkmate."
        return f"{phrase} After {ref_desc}, there's no way to stop forced mate."

    headline = _headline_loss(ledger)

    if drill.pattern_tag == "fork":
        targets = _find_fork_targets(drill.fen, drill.proposed_move_uci, drill.continuation_uci or [])
        if targets:
            (t1, sq1), (t2, sq2) = targets
            return (
                f"{ref_desc} forks your {_PIECE_NAME[t1]} on {chess.square_name(sq1)} "
                f"and your {_PIECE_NAME[t2]} on {chess.square_name(sq2)} — you can only save one."
            )

    if drill.pattern_tag == "pin":
        pin = _find_pin(drill.fen, drill.proposed_move_uci, drill.continuation_uci or [])
        if pin:
            pinned_type, pinned_sq = pin
            return (
                f"{ref_desc} pins your {_PIECE_NAME[pinned_type]} on {chess.square_name(pinned_sq)} "
                f"to your king — it can't move without walking into check."
            )

    if headline:
        return (
            f"{phrase} After {ref_desc}, your {headline['captured']} on {headline['to']} "
            f"falls for nothing — about {headline['captured_value']} points of material."
        )

    if engine is not None:
        swing = _outcome_swing(engine, drill.fen, drill.proposed_move_uci, drill.continuation_uci or [])
        if swing:
            before_label, after_label = swing
            return f"{phrase} {ref_desc} turns a {before_label} position into a {after_label} one."

    return f"{phrase} {ref_desc} refutes the move — replay the sequence to see how."


def _build_safe_template(facts: dict) -> str:
    """Deterministic, mechanically-verified one-sentence safe-move explanation."""
    piece, dest = facts["mover_piece"], facts["dest_sq"]

    if facts["captures_desc"]:
        return f"Your {piece} on {dest} {facts['captures_desc']} — this is simply a safe move."
    if facts["gives_check"]:
        return f"Your {piece} on {dest} gives check and isn't in danger — this is a safe move."
    return f"Your {piece} on {dest} isn't in danger — this is a safe move."


def generate_explanation(drill: Drill, engine: "chess.engine.SimpleEngine | None" = None) -> str:
    """Build the deterministic, fact-verified template sentence for a drill."""
    if drill.is_safe:
        facts = _extract_safe_facts(drill.fen, drill.proposed_move_uci)
        return _build_safe_template(facts)
    ledger = _build_ledger(drill.fen, drill.proposed_move_uci, drill.continuation_uci or [])
    return _build_blunder_template(drill, ledger, engine)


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
  endgame_category        TEXT    NOT NULL DEFAULT 'other',
  created_at              TIMESTAMP DEFAULT NOW()
);
-- If the table predates the endgame pivot, add the column in place:
ALTER TABLE safe_or_blunder_drills
  ADD COLUMN IF NOT EXISTS endgame_category TEXT NOT NULL DEFAULT 'other';
"""


def _q(s: Optional[str]) -> str:
    """Wrap a Python string as a SQL string literal, or NULL."""
    if s is None:
        return "NULL"
    return "'" + s.replace("'", "''") + "'"


_INSERT_COLUMNS = (
    "(fen, proposed_move_uci, proposed_move_san, is_safe, refutation_move_uci, "
    "refutation_move_san, pattern_tag, explanation, difficulty, source_puzzle_id, "
    "continuation_moves_uci, endgame_category)"
)

# Multi-row INSERT batching. The Supabase dashboard SQL editor rejects very
# large queries, so besides the monolithic file we also emit editor-sized
# `<stem>.partNN.sql` chunks that must be run IN ORDER (part 01 carries the
# CREATE/ALTER/TRUNCATE preamble).
_ROWS_PER_INSERT   = 100
_INSERTS_PER_PART  = 6      # ~600 rows / ~160 KB per part file


def _row_tuple(d: Drill) -> str:
    cont_uci_json = json.dumps(d.continuation_uci) if d.continuation_uci else None
    return (
        f"({_q(d.fen)}, {_q(d.proposed_move_uci)}, {_q(d.proposed_move_san)}, "
        f"{'TRUE' if d.is_safe else 'FALSE'}, {_q(d.refutation_uci)}, {_q(d.refutation_san)}, "
        f"{_q(d.pattern_tag)}, {_q(d.explanation)}, {d.difficulty}, {_q(d.puzzle_id)}, "
        f"{_q(cont_uci_json)}, {_q(d.endgame_category)})"
    )


def _insert_statements(drills: list[Drill]) -> list[str]:
    stmts = []
    for i in range(0, len(drills), _ROWS_PER_INSERT):
        rows = ",\n  ".join(_row_tuple(d) for d in drills[i:i + _ROWS_PER_INSERT])
        stmts.append(f"INSERT INTO safe_or_blunder_drills\n  {_INSERT_COLUMNS}\nVALUES\n  {rows};")
    return stmts


def write_sql(drills: list[Drill], path: str) -> None:
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    # Full replace: this file IS the pool. Old rows (pre-endgame-pivot
    # middlegame content) must not linger alongside the new set.
    preamble = (
        f"-- Safe or Blunder? Drills  ({len(drills)} total)\n\n"
        f"{_CREATE_TABLE}\n"
        "TRUNCATE safe_or_blunder_drills RESTART IDENTITY;\n"
    )
    statements = _insert_statements(drills)

    # Monolith (compact multi-row form — still handy for diffing / psql).
    with open(path, "w") as f:
        f.write(preamble + "\n" + "\n\n".join(statements) + "\n")

    # Editor-sized parts: <stem>.partNN.sql, run in order.
    stem = str(Path(path).with_suffix(""))
    for old in Path(path).parent.glob(f"{Path(stem).name}.part*.sql"):
        old.unlink()
    n_parts = (len(statements) + _INSERTS_PER_PART - 1) // _INSERTS_PER_PART
    for p in range(n_parts):
        chunk = statements[p * _INSERTS_PER_PART:(p + 1) * _INSERTS_PER_PART]
        head = (
            f"-- {Path(stem).name} — part {p+1}/{n_parts} (preamble + rows)\n\n{preamble}\n"
            if p == 0 else
            f"-- {Path(stem).name} — part {p+1}/{n_parts} — RUN PARTS IN ORDER\n\n"
        )
        with open(f"{stem}.part{p+1:02d}.sql", "w") as f:
            f.write(head + "\n" + "\n\n".join(chunk) + "\n")
    print(f"  Split    → {n_parts} × {Path(stem).name}.partNN.sql "
          f"(run in order; part 01 has the TRUNCATE)")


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
            f.write(f"  Category:  {d.endgame_category}\n")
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
    step  = 200
    edges = list(range(MIN_RATING, MAX_RATING + 1, step)) + [MAX_RATING + 1]
    for lo, hi in zip(edges, edges[1:]):
        label = f"{lo}–{min(hi - 1, MAX_RATING)}"
        n     = sum(1 for d in all_drills if lo <= d.difficulty < hi)
        bar   = "█" * (n // 10)
        print(f"  {label:10s}: {n:4d}  {bar}")

    print("\nPattern tag breakdown:")
    for tag, n in Counter(d.pattern_tag for d in all_drills).most_common():
        print(f"  {tag:<22s}: {n}")

    print("\nEndgame category breakdown:")
    for cat, n in Counter(d.endgame_category for d in all_drills).most_common():
        print(f"  {cat:<22s}: {n}")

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
    global MIN_RATING, MAX_RATING, ENDGAME_ONLY
    parser = argparse.ArgumentParser(description="Generate Safe-or-Blunder chess drills")
    parser.add_argument("--csv",         default="lichess_db_puzzle.csv.zst",
                        help="Path to the puzzle CSV file (.csv or .csv.zst)")
    parser.add_argument("--blunders",    type=int, default=1500,
                        help="Target number of blunder drills (default: 1500)")
    parser.add_argument("--safe",        type=int, default=800,
                        help="Target number of safe drills (default: 800)")
    parser.add_argument("--min-rating",  type=int, default=MIN_RATING,
                        help=f"Lowest Lichess puzzle rating to include (default: {MIN_RATING})")
    parser.add_argument("--max-rating",  type=int, default=MAX_RATING,
                        help=f"Highest Lichess puzzle rating to include (default: {MAX_RATING}; source goes to ~3000)")
    parser.add_argument("--out-sql",     default="scripts/outputs/safe_or_blunder_drills.sql")
    parser.add_argument("--out-preview", default="scripts/outputs/drills_preview.txt")
    parser.add_argument("--endgame", dest="endgame", action="store_true", default=True,
                        help="Restrict to material-specific endgame puzzles (default: on)")
    parser.add_argument("--no-endgame", dest="endgame", action="store_false",
                        help="Disable the endgame gate — allow any tactical puzzle")
    args = parser.parse_args()

    # Override the rating window from CLI (defaults keep the original 600–1600).
    MIN_RATING = args.min_rating
    MAX_RATING = args.max_rating
    ENDGAME_ONLY = args.endgame
    if MIN_RATING > MAX_RATING:
        parser.error("--min-rating must be <= --max-rating")
    print(f"      Endgame gate: {'ON — material-specific endgame tags only' if ENDGAME_ONLY else 'OFF'}")

    logging.basicConfig(level=logging.WARNING, format="%(levelname)s: %(message)s")

    skip_reasons: Counter = Counter()

    # ── Step 1: Stream and light-filter the puzzle CSV ────────────────────────
    print(f"[1/5] Streaming puzzle CSV: {args.csv}")
    print(      "      Collecting up to 6× the blunder target as candidates "
                "(extra headroom since Step 3 now drops any position with no "
                "genuine safe alternative) …")

    max_candidates = args.blunders * 6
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

    # ── Step 2: Build candidate blunder drills ────────────────────────────────
    # Unbounded (up to all light-filtered candidates) — Step 3 will discard
    # any of these that have no genuine safe alternative, so we need more
    # raw candidates than the final blunder target.
    print(f"\n[2/5] Building candidate blunder drills from {len(candidates):,} candidates")

    candidate_blunders: list[Drill] = []
    for cols in candidates:
        fen          = cols[1].strip()
        proposed_uci = cols[2].strip().split()[0]

        if not _board_filter(fen, proposed_uci, skip_reasons):
            continue

        drill = build_blunder(cols)
        if drill is None:
            skip_reasons["drill_build_error"] += 1
            continue

        candidate_blunders.append(drill)
        if len(candidate_blunders) % 200 == 0:
            print(f"  {len(candidate_blunders)} candidates built")

    print(f"  Built {len(candidate_blunders)} candidate blunder drills.")

    # ── Step 3: Verify a genuine safe alternative exists + build safe pairs ──
    print(f"\n[3/5] Verifying blunders via Stockfish depth {STOCKFISH_DEPTH}"
          f"  (blunder target: {args.blunders}, safe target: {args.safe})")
    print("      Dropping any candidate where every legal reply loses anyway"
          " (e.g. already-forced mate) — there's no real safe choice to teach there.")

    blunder_drills: list[Drill] = []
    safe_drills: list[Drill] = []
    engine = _open_stockfish()

    try:
        for bd in candidate_blunders:
            if len(blunder_drills) >= args.blunders:
                break

            result = find_safe_move(engine, bd.fen, bd.proposed_move_uci, skip_reasons)
            if result is None:
                skip_reasons["no_genuine_safe_alternative"] += 1
                continue

            blunder_drills.append(bd)

            if len(safe_drills) < args.safe:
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
                    endgame_category  = bd.endgame_category,
                    eval_delta        = eval_delta,
                ))

            if len(blunder_drills) % 100 == 0:
                print(f"  {len(blunder_drills)}/{args.blunders} verified blunders"
                      f"  |  {len(safe_drills)}/{args.safe} safe pairs")
    finally:
        engine.quit()

    print(f"  Verified {len(blunder_drills)} blunder drills"
          f" (dropped {skip_reasons.get('no_genuine_safe_alternative', 0)}"
          f" with no genuine safe alternative).")
    print(f"  Generated {len(safe_drills)} safe drills.")

    # ── Step 4: Build explanations (deterministic templates, no LLM) ──────────
    # Reopened here (Step 3's instance was closed above): the outcome-swing
    # fallback for blunders with no single-capture "headline" loss needs a
    # couple of fresh evals per drill.
    all_drills = blunder_drills + safe_drills
    print(f"\n[4/5] Building {len(all_drills)} explanations (deterministic templates) …")

    explain_engine = _open_stockfish()
    try:
        for i, drill in enumerate(all_drills):
            drill.explanation = generate_explanation(drill, explain_engine)
            if (i + 1) % 100 == 0:
                print(f"  {i + 1}/{len(all_drills)} explanations done")
    finally:
        explain_engine.quit()

    # ── Step 5: Write outputs ─────────────────────────────────────────────────
    print(f"\n[5/5] Writing outputs …")
    write_sql(all_drills, args.out_sql)
    write_preview(blunder_drills, safe_drills, args.out_preview)

    print(f"  SQL     → {args.out_sql}")
    print(f"  Preview → {args.out_preview}")

    print_summary(blunder_drills, safe_drills, skip_reasons)


if __name__ == "__main__":
    main()
