#!/usr/bin/env python3
"""
generate_position_eval_v5.py

Position Evaluation drills, v5.

v4 introduced four independent Silman-style imbalance axes (material, king
safety, pawn structure, piece activity), each graded 'white' | 'black' |
'neutral' straight from the board — killing the "more than one right answer"
ambiguity that plagued v2/v3.

v5 makes two changes:
  1. Material dropped as an axis — it was too easy to read off the board
     (just count the pieces), so it added no real evaluation skill.
     Replaced with SPACE/CENTER: central-file pawn advancement, a genuinely
     harder-to-eyeball imbalance.
  2. Added a ZONE ground truth: for decisive (non-equal) positions, which
     flank — kingside / center / queenside — is where the favored side's
     plan should focus. Derived from the SAME axis computations (king safety
     points at the weaker king's flank, pawn structure points at the file of
     weak/passed pawns, piece activity points at the flank with the bigger
     mobility surplus, space always votes center) via majority vote, so it
     doesn't introduce a new ambiguous ground truth — it's a projection of
     signals already computed. Equal positions and positions where no axis
     fires get zone = null (the client skips the zone question).

Magnitude buckets (centipawn absolute value, from White's POV) are kept only
as descriptive metadata (used for the stability check and difficulty):
  equal    : |cp| < 75
  slight   : 75 <= |cp| < 200
  clear    : 200 <= |cp| < 500
  winning  : |cp| >= 500

Stockfish depth 20.

Run:
  python3 scripts/generate_position_eval_v5.py --csv path/to/lichess_db_puzzle.csv[.zst]

Then in Supabase SQL editor: paste scripts/outputs/position_eval_v5.sql.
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

# The four Silman-style imbalance axes, in the order the UI presents them.
IMBALANCE_AXES = ["king_safety", "pawn_structure", "piece_activity", "space"]

OUTPUT_DIR = Path(__file__).parent / "outputs"
SQL_PATH = OUTPUT_DIR / "position_eval_v5.sql"
PREVIEW_PATH = OUTPUT_DIR / "position_eval_v5_preview.txt"

CENTRAL_FILES = {2, 3, 4, 5}  # c, d, e, f (0-indexed)


def _file_zone(f: int) -> str:
    if f <= 2:
        return "queenside"
    if f <= 4:
        return "center"
    return "kingside"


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
    zone: str | None         # 'kingside' | 'center' | 'queenside' | None
    imbalance_explanations: dict[str, str]  # axis -> template-generated sentence
    zone_explanation: str | None
    eval_explanation: str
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

FILE_LETTERS = "abcdefgh"


def _passed_pawn_files(board: chess.Board, color: chess.Color) -> list[str]:
    own = board.pieces(chess.PAWN, color)
    opp = board.pieces(chess.PAWN, not color)
    files: list[str] = []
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
            files.append(FILE_LETTERS[f])
    return files


def _has_passed_pawn(board: chess.Board, color: chess.Color) -> bool:
    return bool(_passed_pawn_files(board, color))


def _king_shield_detail(board: chess.Board, color: chess.Color) -> tuple[int, list[str]]:
    """Return (shield pawn count, list of files in the shield zone with no
    friendly pawn — i.e. half-open lanes toward the king)."""
    k = board.king(color)
    if k is None:
        return 0, []
    kf, kr = chess.square_file(k), chess.square_rank(k)
    shield_rank = kr + 1 if color == chess.WHITE else kr - 1
    zone_files = range(max(0, kf - 1), min(7, kf + 1) + 1)
    if not (0 <= shield_rank <= 7):
        return 0, [FILE_LETTERS[f] for f in zone_files]
    cnt = 0
    open_files: list[str] = []
    for f in zone_files:
        sq = chess.square(f, shield_rank)
        p = board.piece_at(sq)
        if p and p.piece_type == chess.PAWN and p.color == color:
            cnt += 1
        else:
            open_files.append(FILE_LETTERS[f])
    return cnt, open_files


def _king_shield(board: chess.Board, color: chess.Color) -> int:
    return _king_shield_detail(board, color)[0]


def _weak_pawn_detail(board: chess.Board, color: chess.Color) -> tuple[int, int, list[str], list[str]]:
    """Return (doubled-pawn count, isolated-pawn count, isolated pawn files,
    doubled pawn files) — files are tracked separately (not just counts) so
    the explanation can tell when a doubled pawn and an isolated pawn are
    the same file instead of describing it as two unrelated weaknesses."""
    pawns = board.pieces(chess.PAWN, color)
    files = [chess.square_file(s) for s in pawns]
    fc = Counter(files)
    doubled = 0
    isolated_files: list[str] = []
    doubled_files: list[str] = []
    for f, c in fc.items():
        if c > 1:
            doubled += c - 1
            doubled_files.append(FILE_LETTERS[f])
        if (f - 1) not in fc and (f + 1) not in fc:
            isolated_files.append(FILE_LETTERS[f])
    return doubled, len(isolated_files), sorted(isolated_files), sorted(doubled_files)


def _weak_pawns(board: chess.Board, color: chess.Color) -> int:
    doubled, isolated, _, _ = _weak_pawn_detail(board, color)
    return doubled + isolated


# "Piece activity" means minor/major pieces with scope, not how many pawn
# pushes or king shuffles happen to be legal — a side with a wall of pawns
# free to advance one square each can easily out-count a side with fewer but
# far more dangerous piece moves (e.g. a knight/queen raid deep in enemy
# territory), which is exactly backwards from what a human means by "active
# pieces". Restricting the count to N/B/R/Q moves keeps this axis aligned
# with that intuition.
_ACTIVE_PIECE_TYPES = {chess.KNIGHT, chess.BISHOP, chess.ROOK, chess.QUEEN}


def _active_moves(board: chess.Board, color: chess.Color) -> list[chess.Move]:
    """Legal moves for `color` restricted to knights/bishops/rooks/queens,
    generated as if it were that side's turn regardless of whose turn it
    actually is (board.turn is temporarily flipped, then restored)."""
    orig_turn = board.turn
    board.turn = color
    moves = [m for m in board.legal_moves if board.piece_type_at(m.from_square) in _ACTIVE_PIECE_TYPES]
    board.turn = orig_turn
    return moves


def _mobility(board: chess.Board, color: chess.Color) -> int:
    return len(_active_moves(board, color))


def _axis_side(diff: float, threshold: float) -> str:
    """Shared thresholding: diff is always White-minus-Black."""
    if diff >= threshold:
        return "white"
    if diff <= -threshold:
        return "black"
    return "neutral"


def _space_detail(board: chess.Board, color: chess.Color) -> tuple[int, str | None]:
    """Central-file (c-f) pawn advancement past the home rank — a classic
    space metric, and harder to eyeball than counting material. Also returns
    the file of the furthest-advanced central pawn, for the explanation."""
    home_rank = 1 if color == chess.WHITE else 6
    score = 0
    best_file: str | None = None
    best_adv = 0
    for sq in board.pieces(chess.PAWN, color):
        f = chess.square_file(sq)
        if f not in CENTRAL_FILES:
            continue
        r = chess.square_rank(sq)
        adv = (r - home_rank) if color == chess.WHITE else (home_rank - r)
        adv = max(0, adv)
        score += adv
        if adv > best_adv:
            best_adv = adv
            best_file = FILE_LETTERS[f]
    return score, best_file


def _space_score(board: chess.Board, color: chess.Color) -> int:
    return _space_detail(board, color)[0]


PIECE_VALUES = {chess.PAWN: 1, chess.KNIGHT: 3, chess.BISHOP: 3, chess.ROOK: 5, chess.QUEEN: 9}


def _material_value(board: chess.Board, color: chess.Color) -> int:
    return sum(len(board.pieces(pt, color)) * val for pt, val in PIECE_VALUES.items())


def compute_imbalance_stats(board: chess.Board) -> dict:
    """Raw numbers (and supporting detail) behind each axis — the single
    source of truth for both the white/black/neutral verdict AND the
    plain-English explanation, so the two can never contradict each other."""
    white_shield, white_open_files = _king_shield_detail(board, chess.WHITE)
    black_shield, black_open_files = _king_shield_detail(board, chess.BLACK)
    white_doubled, white_isolated, white_isolated_files, white_doubled_files = _weak_pawn_detail(board, chess.WHITE)
    black_doubled, black_isolated, black_isolated_files, black_doubled_files = _weak_pawn_detail(board, chess.BLACK)
    white_space, white_space_file = _space_detail(board, chess.WHITE)
    black_space, black_space_file = _space_detail(board, chess.BLACK)

    return {
        "white_passed_files": _passed_pawn_files(board, chess.WHITE),
        "black_passed_files": _passed_pawn_files(board, chess.BLACK),
        "white_passed": bool(_passed_pawn_files(board, chess.WHITE)),
        "black_passed": bool(_passed_pawn_files(board, chess.BLACK)),
        "white_weak": white_doubled + white_isolated,
        "black_weak": black_doubled + black_isolated,
        "white_doubled": white_doubled,
        "black_doubled": black_doubled,
        "white_isolated": white_isolated,
        "black_isolated": black_isolated,
        "white_isolated_files": white_isolated_files,
        "black_isolated_files": black_isolated_files,
        "white_doubled_files": white_doubled_files,
        "black_doubled_files": black_doubled_files,
        "white_shield": white_shield,
        "black_shield": black_shield,
        "white_open_files": white_open_files,
        "black_open_files": black_open_files,
        "white_mobility": _mobility(board, chess.WHITE),
        "black_mobility": _mobility(board, chess.BLACK),
        "white_space": white_space,
        "black_space": black_space,
        "white_space_file": white_space_file,
        "black_space_file": black_space_file,
        "white_material": _material_value(board, chess.WHITE),
        "black_material": _material_value(board, chess.BLACK),
    }


#: threshold each axis diff must clear to call a side, and the margin beyond
#: that threshold within which we still tell the player "this was close" —
#: makes the win/neutral cliff feel like a judgment call instead of an
#: arbitrary cutoff.
AXIS_THRESHOLDS = {"king_safety": 2, "pawn_structure": 2, "piece_activity": 5, "space": 3}
AXIS_CLOSE_MARGIN = {"king_safety": 1, "pawn_structure": 1, "piece_activity": 2, "space": 1}


def compute_imbalances(board: chess.Board, stats: dict) -> dict[str, str]:
    """Judge each Silman-style axis independently, straight from the board —
    NOT tied to who's winning overall. This is what kills the ambiguity: every
    axis has one objective ground truth, so there's no "right combination" to
    guess, just four independent calls the player can each get right or wrong.
    """
    # Positive = White's structure is better (fewer weaknesses, has the passer).
    structure_diff = (
        (stats["black_weak"] - stats["white_weak"])
        + 2 * (int(stats["white_passed"]) - int(stats["black_passed"]))
    )
    safety_diff = stats["white_shield"] - stats["black_shield"]
    activity_diff = stats["white_mobility"] - stats["black_mobility"]
    space_diff = stats["white_space"] - stats["black_space"]

    diffs = {
        "king_safety": safety_diff,
        "pawn_structure": structure_diff,
        "piece_activity": activity_diff,
        "space": space_diff,
    }
    # Stash the diffs on stats (not returned separately) so callers already
    # holding `stats` can pass it straight to explain_imbalances without a
    # third plumbing parameter.
    stats["_diffs"] = diffs

    return {axis: _axis_side(diff, AXIS_THRESHOLDS[axis]) for axis, diff in diffs.items()}


# ---------------------------------------------------------------------------
# Explanations — plain-English sentences generated by template from the SAME
# stats/verdicts above. No LLM: every number in the sentence is the number
# that actually decided the answer, so it can't contradict the grading.
# ---------------------------------------------------------------------------

def _plural(n: int, word: str) -> str:
    return f"{n} {word}" if n == 1 else f"{n} {word}s"


def _file_list(files: list[str]) -> str:
    files = sorted(set(files))
    if not files:
        return ""
    if len(files) == 1:
        return f"the {files[0]}-file"
    return "the " + ", ".join(files[:-1]) + f" and {files[-1]}-files"


def _explain_king_safety(stats: dict, result: str) -> str:
    w, b = stats["white_shield"], stats["black_shield"]
    if result == "neutral":
        return (
            f"Both kings have similar pawn cover ({_plural(w, 'shielding pawn')} vs {_plural(b, 'shielding pawn')}) "
            f"— no real safety edge yet."
        )
    leader, lead_n, other_n = ("White", w, b) if result == "white" else ("Black", b, w)
    other = "Black" if result == "white" else "White"
    other_open = stats["black_open_files"] if result == "white" else stats["white_open_files"]
    detail = f"{leader}'s king still has {_plural(lead_n, 'pawn')} shielding it, while {other}'s king has only {other_n}"
    if other_open:
        detail += f", leaving {_file_list(other_open)} open for pieces to invade on"
    return detail + "."


def _weak_pawn_clause(other: str, isolated_files: list[str], doubled_files: list[str]) -> str | None:
    """Merge isolated- and doubled-pawn mentions into one clause, naming a
    file only once even when it's both (e.g. a doubled pawn on an open file
    with no neighbor pawns is simultaneously doubled AND isolated) — avoids
    describing the same weak pawn twice as if they were unrelated issues."""
    if not isolated_files and not doubled_files:
        return None
    both = sorted(set(isolated_files) & set(doubled_files))
    iso_only = sorted(set(isolated_files) - set(both))
    dbl_only = sorted(set(doubled_files) - set(both))

    bits = []
    if both:
        bits.append(f"doubled, isolated pawns on {_file_list(both)}")
    if iso_only:
        bits.append(f"{_plural(len(iso_only), 'isolated pawn')} on {_file_list(iso_only)}")
    if dbl_only:
        bits.append(f"doubled pawns on {_file_list(dbl_only)}")

    return f"{other} has {_join_list(bits)}, a long-term structural target"


def _explain_pawn_structure(stats: dict, result: str) -> str:
    if result == "neutral":
        return (
            f"Pawn weaknesses are about even (White {_plural(stats['white_weak'], 'weak pawn')}, "
            f"Black {_plural(stats['black_weak'], 'weak pawn')}), and neither side has an extra passed pawn."
        )
    leader = "White" if result == "white" else "Black"
    other = "Black" if result == "white" else "White"
    other_isolated_files = stats["black_isolated_files"] if result == "white" else stats["white_isolated_files"]
    other_doubled_files = stats["black_doubled_files"] if result == "white" else stats["white_doubled_files"]
    leader_passed_files = stats["white_passed_files"] if result == "white" else stats["black_passed_files"]
    other_passed = stats["black_passed"] if result == "white" else stats["white_passed"]

    parts = []
    weak_clause = _weak_pawn_clause(other, other_isolated_files, other_doubled_files)
    if weak_clause:
        parts.append(weak_clause)
    if leader_passed_files and not other_passed:
        loc = f" on {_file_list(leader_passed_files)}" if leader_passed_files else ""
        parts.append(f"{leader} has a passed pawn{loc} that {other} has no pawn left to stop")
    if not parts:
        parts.append(f"{leader}'s pawn chain is simply more solid overall")
    return "; ".join(parts) + "."


def _explain_piece_activity(stats: dict, result: str) -> str:
    # Deliberately no legal-move counts here — piece activity should be read
    # off the board (better squares, more scope, freer pieces), not counted
    # like an arithmetic puzzle. The count still decides the verdict
    # (compute_imbalances); this is prose-only, judged by size of the gap.
    w, b = stats["white_mobility"], stats["black_mobility"]
    diff = abs(w - b)
    if result == "neutral":
        return "Both sides' pieces have a similar amount of freedom right now — no real activity edge either way."
    leader = "White" if result == "white" else "Black"
    other = "Black" if result == "white" else "White"
    degree = "dramatically" if diff >= 15 else "significantly" if diff >= 9 else "noticeably"
    return (
        f"{leader}'s pieces are {degree} more active than {other}'s — better squares, more scope, and "
        f"faster access to the rest of the board."
    )


def _explain_space(stats: dict, result: str) -> str:
    w, b = stats["white_space"], stats["black_space"]
    if result == "neutral":
        return f"Central pawn advances are about equal (space score {w} vs {b}) — neither side is cramped."
    leader, lead_n, other_n = ("White", w, b) if result == "white" else ("Black", b, w)
    other = "Black" if result == "white" else "White"
    lead_file = stats["white_space_file"] if result == "white" else stats["black_space_file"]
    detail = f"{leader}'s central pawns have pushed further forward (space score {lead_n} vs {other_n} for {other})"
    if lead_file:
        detail += f", with the {lead_file}-pawn leading the charge"
    return detail + f", cramping {other}'s pieces for room."


def _closeness_note(axis: str, diff: float, result: str) -> str:
    """A short honest aside when the diff sits near the win/neutral cliff —
    so a missed guess reads as "this was a genuinely close call" rather than
    an arbitrary cutoff the player couldn't have known about."""
    threshold = AXIS_THRESHOLDS[axis]
    margin = AXIS_CLOSE_MARGIN[axis]
    if result == "neutral":
        if abs(diff) >= threshold - margin and diff != 0:
            leaning = "White" if diff > 0 else "Black"
            return f" It's close, though — a little more and this would tip toward {leaning}."
        return ""
    if abs(diff) <= threshold + margin:
        return " Even so, the margin here is thin — this was a close call."
    return ""


def explain_imbalances(stats: dict, imbalances: dict[str, str]) -> dict[str, str]:
    diffs = stats.get("_diffs", {})
    explainers = {
        "king_safety": _explain_king_safety,
        "pawn_structure": _explain_pawn_structure,
        "piece_activity": _explain_piece_activity,
        "space": _explain_space,
    }
    return {
        axis: fn(stats, imbalances[axis]) + _closeness_note(axis, diffs.get(axis, 0), imbalances[axis])
        for axis, fn in explainers.items()
    }


def _zone_axis_reason(axis: str, leader: str, other: str) -> str:
    return {
        "king_safety": f"{other}'s king is stuck there with little cover",
        "pawn_structure": f"that's where {other}'s pawn weaknesses (or {leader}'s passed pawn) sit",
        "piece_activity": f"{leader}'s pieces are noticeably more active in that sector",
        "space": f"{leader}'s central space advantage points there",
    }[axis]


def explain_zone(zone: str | None, side: str, contributing_axes: list[str]) -> str | None:
    if zone is None:
        return None
    leader = "White" if side == "white" else "Black"
    other = "Black" if side == "white" else "White"
    if not contributing_axes:
        return f"{leader}'s advantages line up on the {zone}, so that's where the plan should focus."
    reasons = [_zone_axis_reason(axis, leader, other) for axis in contributing_axes]
    if len(reasons) == 1:
        reason_text = reasons[0]
    elif len(reasons) == 2:
        reason_text = f"{reasons[0]}, and {reasons[1]}"
    else:
        reason_text = "; ".join(reasons[:-1]) + f"; and {reasons[-1]}"
    return f"{leader} should aim for the {zone} because {reason_text}."


# ---------------------------------------------------------------------------
# Eval explanation — why the position is graded the way it is, built from
# material plus whichever imbalance axes agree with the winning side. Same
# self-consistency guarantee: every claim here is backed by a number already
# computed for the axis/material grading, not a separate judgment call.
# ---------------------------------------------------------------------------

AXIS_LABELS = {
    "king_safety": "king safety",
    "pawn_structure": "pawn structure",
    "piece_activity": "piece activity",
    "space": "space",
}


def _material_desc(stats: dict, leader_is_white: bool) -> str | None:
    wm, bm = stats["white_material"], stats["black_material"]
    diff = (wm - bm) if leader_is_white else (bm - wm)
    if diff <= 0:
        return None
    if diff == 1:
        return "an extra pawn"
    if diff == 2:
        return "two extra pawns"
    if diff == 3:
        return "an extra minor piece"
    if diff == 4:
        return "about a minor piece and a pawn extra"
    if diff == 5:
        return "an extra rook"
    if diff in (6, 7, 8):
        return "about a rook's worth of extra material"
    if diff == 9:
        return "an extra queen"
    return "an overwhelming material advantage"


def _join_list(items: list[str]) -> str:
    if len(items) == 1:
        return items[0]
    return ", ".join(items[:-1]) + f" and {items[-1]}"


#: Same-direction delta above which we call it tactical even without a sign
#: flip — a gap this big is implausible as "compounding positional factors"
#: alone. Kept well above what material + a couple of agreeing axes can
#: plausibly account for, so it doesn't fire on cases the clauses below
#: already explain (e.g. extra pawns + better structure + more active pieces
#: legitimately adding up to several pawns of eval).
TACTICAL_DELTA_SAME_DIRECTION = 5.0


def explain_eval(side: str, magnitude: str, eval_cp: int, stats: dict, imbalances: dict[str, str]) -> str:
    if side == "equal":
        return "Material and the four imbalances are all roughly balanced here — this is a genuinely level position."

    leader = "White" if side == "white" else "Black"

    # Tactical check #1 — direction flip: material favors one side but the
    # engine favors the other. Unambiguous sign of a concrete tactic; no
    # amount of "compounding positional factors" explains material lying
    # about who's better.
    material_diff_white = stats["white_material"] - stats["black_material"]  # + = White ahead
    eval_white = eval_cp / 100  # already White-oriented, matches material_diff_white's sign convention
    material_leader = "White" if material_diff_white > 0 else "Black" if material_diff_white < 0 else None
    if material_leader and material_leader != leader:
        return (
            f"{material_leader} is actually up material here, but {leader} has a winning tactical attack "
            f"that overrides it — not a structural edge, just a concrete sequence Stockfish sees playing out."
        )

    # Tactical check #2 — same direction, but the eval is far past what
    # material alone accounts for. Only fires above a large gap, so it
    # doesn't preempt the material+axis explanation below when that already
    # covers the difference.
    delta = abs(material_diff_white - eval_white)
    if delta >= TACTICAL_DELTA_SAME_DIRECTION:
        return (
            f"{leader}'s advantage here is mostly tactical — a concrete attack Stockfish sees, not something "
            f"the positional factors below fully capture."
        )

    material = _material_desc(stats, side == "white")
    agreeing = [AXIS_LABELS[axis] for axis in IMBALANCE_AXES if imbalances[axis] == side]

    clauses = []
    if material:
        clauses.append(f"has {material}")
    if agreeing:
        clauses.append(f"holds the edge in {_join_list(agreeing)}")

    if clauses:
        return f"{leader} {' and '.join(clauses)}."

    if magnitude in ("clear", "winning"):
        return (
            f"{leader} holds a real, sizable advantage here that isn't fully explained by material or the "
            f"four imbalances below — likely a subtler factor than these simple heuristics can capture."
        )
    return f"{leader} is ahead by a small, hard-to-pin-down margin — nothing here is decisive on its own."


# ---------------------------------------------------------------------------
# Zone (which flank the favored side should focus on)
# ---------------------------------------------------------------------------

def _king_safety_zone(board: chess.Board, winner: chess.Color) -> str | None:
    """Attack where the loser's king actually sits."""
    loser_king = board.king(not winner)
    if loser_king is None:
        return None
    return _file_zone(chess.square_file(loser_king))


def _pawn_structure_zone(board: chess.Board, winner: chess.Color) -> str | None:
    """Average file of the winner's passed pawns + the loser's weak pawns."""
    loser = not winner
    files: list[int] = []

    own = board.pieces(chess.PAWN, winner)
    opp = board.pieces(chess.PAWN, loser)
    for sq in own:
        f, r = chess.square_file(sq), chess.square_rank(sq)
        blocked = False
        for osq in opp:
            of, orank = chess.square_file(osq), chess.square_rank(osq)
            if abs(of - f) <= 1:
                if winner == chess.WHITE and orank > r:
                    blocked = True; break
                if winner == chess.BLACK and orank < r:
                    blocked = True; break
        if not blocked:
            files.append(f)

    loser_files = [chess.square_file(s) for s in opp]
    fc = Counter(loser_files)
    for f, c in fc.items():
        if c > 1 or ((f - 1) not in fc and (f + 1) not in fc):
            files.append(f)

    if not files:
        return None
    return _file_zone(round(sum(files) / len(files)))


def _piece_activity_zone(board: chess.Board, winner: chess.Color) -> str | None:
    """Flank where the winner's mobility surplus over the loser is largest."""
    loser = not winner

    def mobility_by_zone(color: chess.Color) -> dict[str, int]:
        buckets = {"queenside": 0, "center": 0, "kingside": 0}
        for m in _active_moves(board, color):
            buckets[_file_zone(chess.square_file(m.to_square))] += 1
        return buckets

    wb, lb = mobility_by_zone(winner), mobility_by_zone(loser)
    diffs = {z: wb[z] - lb[z] for z in wb}
    best_zone = max(diffs, key=diffs.get)
    return best_zone if diffs[best_zone] > 0 else None


def compute_zone(board: chess.Board, side: str, imbalances: dict[str, str]) -> tuple[str | None, list[str]]:
    """Majority-vote the flank the favored side should focus on, derived from
    the SAME axis computations above — not a new ambiguous ground truth, just
    a projection of signals we already trust. Also returns which axes'
    votes actually agreed with the winning zone, so the explanation can name
    them instead of just asserting the conclusion."""
    if side == "equal":
        return None, []
    winner = chess.WHITE if side == "white" else chess.BLACK

    votes: list[tuple[str, str]] = []  # (axis, zone)
    if imbalances["king_safety"] == side:
        zone = _king_safety_zone(board, winner)
        if zone:
            votes.append(("king_safety", zone))
    if imbalances["pawn_structure"] == side:
        zone = _pawn_structure_zone(board, winner)
        if zone:
            votes.append(("pawn_structure", zone))
    if imbalances["piece_activity"] == side:
        zone = _piece_activity_zone(board, winner)
        if zone:
            votes.append(("piece_activity", zone))
    if imbalances["space"] == side:
        votes.append(("space", "center"))  # space is defined via central files

    if not votes:
        return None, []
    counts = Counter(z for _, z in votes)
    top = counts.most_common()
    best_count = top[0][1]
    tied = [z for z, c in top if c == best_count]
    winning_zone = "center" if "center" in tied else tied[0]
    contributing = [axis for axis, z in votes if z == winning_zone]
    return winning_zone, contributing


# ---------------------------------------------------------------------------
# Output
# ---------------------------------------------------------------------------

def _q(s: str) -> str:
    return s.replace("'", "''")


def _pg_jsonb(d: dict) -> str:
    import json
    return f"'{_q(json.dumps(d))}'::jsonb"


SCHEMA_SQL = """\
-- Position Evaluation v5 — eval-bar guess (client-scored) + Silman-style imbalance axes
-- (king safety, pawn structure, piece activity, space — material dropped, too easy to
-- eyeball) + a zone ground truth (kingside/center/queenside) for decisive positions.
-- Drops the v4 table. `imbalance_explanations` and `zone_explanation` are template-generated
-- straight from the same stats that decide the verdict (see explain_imbalances/explain_zone
-- in this script) — deterministic, no LLM involved.

DROP TABLE IF EXISTS position_eval_drills;

CREATE TABLE position_eval_drills (
  id              SERIAL PRIMARY KEY,
  fen             TEXT NOT NULL,
  eval_cp         INTEGER NOT NULL,
  side            TEXT NOT NULL,        -- 'white' | 'black' | 'equal' (metadata)
  magnitude       TEXT NOT NULL,        -- 'equal' | 'slight' | 'clear' | 'winning' (metadata)
  imbalances      JSONB NOT NULL,       -- {king_safety, pawn_structure, piece_activity, space} -> white|black|neutral
  zone            TEXT,                 -- 'kingside' | 'center' | 'queenside' | NULL (equal / no signal)
  imbalance_explanations JSONB,         -- {axis: one-sentence explanation}, template-generated
  zone_explanation TEXT,                -- one-sentence explanation, template-generated
  eval_explanation TEXT NOT NULL DEFAULT '',  -- why the eval favors this side, template-generated
  difficulty      INTEGER NOT NULL,
  source_puzzle_id TEXT,
  created_at      TIMESTAMP DEFAULT NOW()
);
"""


def write_sql(drills: list[Drill]) -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    lines = [SCHEMA_SQL, ""]
    for d in drills:
        zone_sql = f"'{_q(d.zone)}'" if d.zone else "NULL"
        zone_expl_sql = f"'{_q(d.zone_explanation)}'" if d.zone_explanation else "NULL"
        lines.append(
            "INSERT INTO position_eval_drills "
            "(fen, eval_cp, side, magnitude, imbalances, zone, imbalance_explanations, zone_explanation, "
            "eval_explanation, difficulty, source_puzzle_id) VALUES ("
            f"'{_q(d.fen)}', {d.eval_cp}, '{_q(d.side)}', '{_q(d.magnitude)}', "
            f"{_pg_jsonb(d.imbalances)}, {zone_sql}, {_pg_jsonb(d.imbalance_explanations)}, {zone_expl_sql}, "
            f"'{_q(d.eval_explanation)}', {d.difficulty}, '{_q(d.source_puzzle_id)}'"
            ");"
        )
    SQL_PATH.write_text("\n".join(lines) + "\n")
    print(f"  SQL  → {SQL_PATH}  ({len(drills)} rows)")


def write_preview(drills: list[Drill]) -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    lines = ["POSITION EVALUATION v5 — PREVIEW", "=" * 60, ""]
    sample = drills[:10]
    for i, d in enumerate(sample, 1):
        imb = ", ".join(f"{k}={v}" for k, v in d.imbalances.items())
        lines += [
            f"── Drill {i} ─────────────────────────────────────────",
            f"FEN          : {d.fen}",
            f"Eval         : {d.side.upper()} / {d.magnitude}  ({d.eval_cp:+d} cp)",
            f"Imbalances   : {imb}",
            f"Zone         : {d.zone}",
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

            stats = compute_imbalance_stats(board)
            imbalances = compute_imbalances(board, stats)
            zone, zone_contributing_axes = compute_zone(board, side, imbalances)
            imbalance_explanations = explain_imbalances(stats, imbalances)
            zone_explanation = explain_zone(zone, side, zone_contributing_axes)
            eval_explanation = explain_eval(side, magnitude, cp_deep, stats, imbalances)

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
                zone=zone,
                imbalance_explanations=imbalance_explanations,
                zone_explanation=zone_explanation,
                eval_explanation=eval_explanation,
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
