#!/usr/bin/env python3
"""
generate_threat_detection_v2.py
v2 Threat Detection generator — emits multiple tactical motif categories,
not just "hanging piece".

THREAT TYPES detected from the position after moves[0]:
  - hanging         : a user piece is attacked, attackers > defenders (v1 behavior)
  - fork            : moves[0] just-moved piece attacks 2+ user pieces (>= 3 pts)
  - discoveredAttack: a stationary piece now attacks a user piece that wasn't
                      attacked before (battery / discovery via the moved piece)
  - pin             : a user piece is pinned to a more valuable piece behind it
  - trapped         : a user piece worth >= 3 pts has no safe move (all squares
                      it could go to are attacked by lower-or-equal value pieces)
  - mateThreat      : the just-moved side has mate-in-1 next move (i.e., the
                      user must address it or get mated)

USAGE:
    python scripts/generate_threat_detection_v2.py \\
        [--csv lichess_db_puzzle.csv.zst] \\
        [--per-type 120] \\
        [--no-threats 300] \\
        [--out-sql  scripts/outputs/threat_detection_v2.sql] \\
        [--out-preview scripts/outputs/threat_detection_v2_preview.txt]

  --per-type controls how many of EACH threat type we try to collect.
  Defaults to 120 per type × 6 types = 720 threat drills + 300 no-threats.

SETUP:
    pip install python-chess requests zstandard
    brew install stockfish      # only required for no-threat verification
    # No API key needed — answer options are generated from templates, and the
    # click-to-answer UI doesn't use them anyway.
"""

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
from dataclasses import dataclass
from pathlib import Path
from typing import Optional

import chess
import chess.engine
import requests


# ── Constants ─────────────────────────────────────────────────────────────────

MIN_RATING          = 700
MAX_RATING          = 2000
MAX_RATING_DEV      = 100
MIN_PIECES          = 8
MIN_UCI_MOVES       = 4
STOCKFISH_DEPTH     = 10
NO_THREAT_THRESHOLD = 50

# Themes used as filtering hints — we still verify everything from the board.
TACTICAL_THEMES = frozenset({
    "hangingPiece", "fork", "pin", "skewer", "discoveredAttack",
    "trappedPiece", "defensiveMove", "sacrifice", "attraction", "deflection",
    "intermezzo", "overloading", "removeTheDefender", "mateIn1", "mateIn2",
    "advancedPawn", "promotion", "passedPawn",
})

# Threat types the runtime understands. Keep stable — referenced from
# src/routes/profile/+page.svelte and src/routes/threat-detection/+page.svelte.
THREAT_TYPES = (
    "hanging",
    "fork",
    "discoveredAttack",
    "pin",
    "trapped",
    "mateThreat",
    "promotion",
)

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


# ── Data model ────────────────────────────────────────────────────────────────

@dataclass
class ThreatDrill:
    puzzle_id:             str
    fen:                   str
    opponent_move_san:     str
    opponent_move_uci:     str
    has_threat:            bool
    threat_type:           str          # one of THREAT_TYPES or "none"
    correct_threat_piece:  Optional[str]
    correct_threat_square: Optional[str]
    correct_option_text:   str
    wrong_option_1:        str
    wrong_option_2:        str
    no_threat_is_correct:  bool
    difficulty:            int
    source_puzzle_id:      str


# ── CSV streaming (copied from v1) ────────────────────────────────────────────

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
            try: text.detach()
            except Exception: pass
            try: zreader.close()
            except Exception: pass
            fh.close()
        return text, _close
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
                print(f"\r  {done >> 20} MB / {total >> 20} MB", end="", flush=True)
    print()


def _light_filter(cols: list[str]) -> bool:
    if len(cols) < 8: return False
    try:
        rating  = int(cols[3])
        rat_dev = int(cols[4])
    except ValueError:
        return False
    if not (MIN_RATING <= rating <= MAX_RATING): return False
    if rat_dev >= MAX_RATING_DEV: return False
    themes = set(cols[7].strip().split())
    if not (themes & TACTICAL_THEMES): return False
    moves = cols[2].strip().split()
    if len(moves) < MIN_UCI_MOVES: return False
    if len(moves[0]) != 4: return False  # exclude promotions
    return True


# ── Threat-type detectors ─────────────────────────────────────────────────────
#
# Each detector receives:
#   board_before, board_after, move_obj, moving_color (the threatener)
# Returns: (threat_piece_name, threat_square_name, excluded_piece_names) when
# this type matches, else None.
#
# `excluded_piece_names` is the set of piece names that MUST NOT appear in
# wrong options because they're *also* a correct answer. Always includes the
# primary threat_piece_name; fork adds the secondary forked piece(s) too.

def _victims(board_after: chess.Board, victim_color: chess.Color,
             min_value: int = 3) -> list[tuple[chess.Square, chess.PieceType]]:
    """All non-king pieces of victim_color worth >= min_value."""
    out = []
    for sq, p in board_after.piece_map().items():
        if p.color != victim_color: continue
        if p.piece_type == chess.KING: continue
        if PIECE_VALUE.get(p.piece_type, 0) < min_value: continue
        out.append((sq, p.piece_type))
    return out


def _see(board: chess.Board, target_sq: chess.Square, side: chess.Color) -> int:
    """Static exchange evaluation: the net material `side` wins by capturing on
    target_sq, assuming the cheapest attacker captures and the opponent recaptures
    optimally (and may decline). >0 means the capture genuinely wins material —
    i.e. the piece on target_sq is REALLY threatened, not just touched by an
    attacker that's outgunned by defenders.

    Defense-aware, which the old detectors were not. (Approximation: python-chess
    attackers() isn't pin-filtered, so a pinned attacker/defender may be
    miscounted. Good enough for generation; the runtime check is pin-aware.)
    """
    target = board.piece_at(target_sq)
    if target is None:
        return 0
    attackers = board.attackers(side, target_sq)
    if not attackers:
        return 0
    cheapest = min(attackers, key=lambda s: PIECE_VALUE.get(board.piece_at(s).piece_type, 0))
    cap_value = PIECE_VALUE.get(target.piece_type, 0)
    moving = board.piece_at(cheapest)
    b = board.copy(stack=False)
    b.remove_piece_at(target_sq)
    b.remove_piece_at(cheapest)
    b.set_piece_at(target_sq, moving)
    return max(0, cap_value - _see(b, target_sq, not side))


def _is_winnable(board_after, sq, moving_color) -> bool:
    """The piece on `sq` is genuinely threatened: capturing it wins material."""
    return _see(board_after, sq, moving_color) > 0


def detect_hanging(board_before, board_after, move_obj, moving_color):
    """A victim piece is genuinely losable — capturing it wins material (SEE)."""
    victim_color = not moving_color
    hanging = [
        (sq, pt) for sq, pt in _victims(board_after, victim_color, min_value=3)
        if _is_winnable(board_after, sq, moving_color)
    ]
    if len(hanging) != 1: return None
    sq, pt = hanging[0]
    name = PIECE_NAME[pt]
    return name, chess.square_name(sq), {name}


def detect_fork(board_before, board_after, move_obj, moving_color):
    """The just-moved piece attacks >= 2 victim pieces worth >= 3 pts each."""
    victim_color = not moving_color
    forker_sq = move_obj.to_square
    forker = board_after.piece_at(forker_sq)
    if forker is None: return None

    # Squares the forker attacks. Only count a target if capturing it actually
    # WINS material (SEE) — otherwise it's defended and the "fork" wins nothing
    # (the bug where a queen "forked" two defended pieces). A genuine winning fork
    # needs >= 2 winnable targets: the opponent saves one, the other falls.
    attacks = board_after.attacks(forker_sq)
    targets: list[tuple[chess.Square, chess.PieceType]] = []
    for sq in attacks:
        p = board_after.piece_at(sq)
        if p is None or p.color != victim_color: continue
        if p.piece_type == chess.KING: continue  # check, not fork
        if PIECE_VALUE.get(p.piece_type, 0) < 3: continue
        if not _is_winnable(board_after, sq, moving_color): continue
        targets.append((sq, p.piece_type))

    if len(targets) < 2: return None

    # Prefer the highest-value target as the "primary" — used for option text.
    targets.sort(key=lambda t: -PIECE_VALUE[t[1]])
    sq, pt = targets[0]
    # Exclude EVERY forked piece from wrong options — they're all valid answers.
    excluded = {PIECE_NAME[t[1]] for t in targets}
    return PIECE_NAME[pt], chess.square_name(sq), excluded


def detect_discovered(board_before, board_after, move_obj, moving_color):
    """
    A piece other than the one that just moved now attacks a victim piece that
    was NOT under attack before. Classic discovered-attack signature.
    """
    victim_color = not moving_color
    moved_from = move_obj.from_square
    moved_to   = move_obj.to_square

    candidates = []
    for sq, pt in _victims(board_after, victim_color, min_value=3):
        attackers_after  = board_after.attackers(moving_color, sq)
        if not attackers_after: continue
        # Exclude the just-moved piece — discovered means OTHER attacker.
        other_attackers = {a for a in attackers_after if a != moved_to}
        if not other_attackers: continue

        # board.attackers() returns SquareSet, not a Python set — convert before
        # intersecting.
        attackers_before = set(board_before.attackers(moving_color, sq))
        # The victim must NOT have been attacked by any of these "other" pieces
        # from their previous squares. (Other_attackers haven't moved, so they're
        # at the same square.)
        if other_attackers & attackers_before:
            continue
        # …and the discovered attack must actually win material (defense-aware).
        if not _is_winnable(board_after, sq, moving_color):
            continue
        candidates.append((sq, pt))

    if len(candidates) != 1: return None
    sq, pt = candidates[0]
    name = PIECE_NAME[pt]
    return name, chess.square_name(sq), {name}


def detect_pin(board_before, board_after, move_obj, moving_color):
    """
    A victim piece is pinned: removing it would expose a more valuable
    victim piece behind it on the same ray to a moving_color slider.
    Uses board.is_pinned + a value check.
    """
    victim_color = not moving_color
    candidates = []
    for sq, p in board_after.piece_map().items():
        if p.color != victim_color: continue
        if p.piece_type == chess.KING: continue
        if not board_after.is_pinned(victim_color, sq): continue
        # Find the pinning piece — the piece on the ray from sq away from the
        # pinned line that's a moving_color slider.
        # python-chess exposes pin direction via pin_mask but no public helper
        # for the piece behind. We approximate: a pin where the victim is at
        # least worth 3 and there's a higher-value piece on the same ray.
        if PIECE_VALUE.get(p.piece_type, 0) < 3: continue
        candidates.append((sq, p.piece_type))

    if len(candidates) != 1: return None
    sq, pt = candidates[0]
    name = PIECE_NAME[pt]
    return name, chess.square_name(sq), {name}


def detect_trapped(board_before, board_after, move_obj, moving_color):
    """
    A victim piece worth >= 3 is currently attacked AND has no safe move:
    every legal destination is also attacked with insufficient defense.

    Requires the piece to actually be under attack — a piece with no legal
    moves that nobody is attacking is just immobile, not trapped.
    """
    victim_color = not moving_color
    if board_after.turn != victim_color:
        board_check = board_after.copy()
        board_check.turn = victim_color
    else:
        board_check = board_after

    candidates = []
    for sq, pt in _victims(board_after, victim_color, min_value=3):
        # Must currently be attacked with insufficient defense to count as trapped.
        atk_here = board_after.attackers(moving_color, sq)
        if not atk_here:
            continue
        dfn_here = board_after.attackers(victim_color, sq)
        cheapest_atk_here = min(
            PIECE_VALUE.get(board_after.piece_at(a).piece_type, 0) for a in atk_here
        )
        # If defenders outnumber attackers AND the cheapest attacker is at least
        # as valuable as the victim, the piece is defended — not under real threat.
        if len(dfn_here) >= len(atk_here) and cheapest_atk_here >= PIECE_VALUE.get(pt, 0):
            continue

        piece_moves = [m for m in board_check.legal_moves if m.from_square == sq]
        if not piece_moves:
            # Can't move at all (pinned, etc.) — leave to pin detector.
            continue

        safe_moves = 0
        for m in piece_moves:
            tmp = board_check.copy()
            tmp.push(m)
            atk = tmp.attackers(moving_color, m.to_square)
            dfn = tmp.attackers(victim_color, m.to_square)
            if not atk:
                safe_moves += 1
                continue
            if len(dfn) >= len(atk):
                cheapest_atk = min(PIECE_VALUE.get(tmp.piece_at(a).piece_type, 0) for a in atk)
                if cheapest_atk >= PIECE_VALUE.get(pt, 0):
                    safe_moves += 1
        if safe_moves == 0:
            candidates.append((sq, pt))

    if len(candidates) != 1: return None
    sq, pt = candidates[0]
    name = PIECE_NAME[pt]
    return name, chess.square_name(sq), {name}


def detect_mate_threat(board_before, board_after, move_obj, moving_color):
    """
    After moves[0], the moving side threatens mate-in-1 next move. I.e., if the
    victim were to "pass" (illegal but simulated), moving_color could mate.

    Implementation: temporarily flip the side-to-move in board_after to make
    it moving_color's turn again, then check whether ANY legal move gives mate.
    """
    sim = board_after.copy()
    sim.turn = moving_color
    # If it's already check by some glitch, bail.
    if sim.is_check():
        return None
    for m in sim.legal_moves:
        sim2 = sim.copy()
        sim2.push(m)
        if sim2.is_checkmate():
            # Anchor option text on the victim king's square.
            victim_color = not moving_color
            king_sq = sim.king(victim_color)
            if king_sq is None: return None
            # mateThreat uses non-piece distractors so excluded set is empty.
            return "king", chess.square_name(king_sq), set()
    return None


def detect_promotion(board_before, board_after, move_obj, moving_color):
    """The side that just moved pushed a pawn to the 7th rank (one step from
    promoting), the square ahead is clear, and the user can't simply win the pawn.
    Focal point = the enemy pawn about to queen. Only fires when nothing more
    tactical applies (it's last in DETECTORS)."""
    to_sq = move_obj.to_square
    p = board_after.piece_at(to_sq)
    if p is None or p.piece_type != chess.PAWN or p.color != moving_color:
        return None
    seventh = 6 if moving_color == chess.WHITE else 1  # 0-based rank index
    if chess.square_rank(to_sq) != seventh:
        return None
    # The promotion square straight ahead must be empty for a clean push.
    ahead = to_sq + 8 if moving_color == chess.WHITE else to_sq - 8
    if not (0 <= ahead < 64) or board_after.piece_at(ahead) is not None:
        return None
    # If the user can just win the pawn (SEE > 0), it isn't a real threat.
    victim_color = not moving_color
    if _see(board_after, to_sq, victim_color) > 0:
        return None
    name = PIECE_NAME[chess.PAWN]
    return name, chess.square_name(to_sq), {name}


DETECTORS = (
    ("hanging",          detect_hanging),
    ("fork",             detect_fork),
    ("discoveredAttack", detect_discovered),
    ("pin",              detect_pin),
    ("trapped",          detect_trapped),
    ("mateThreat",       detect_mate_threat),
    ("promotion",        detect_promotion),
)


# ── Option text (template-based; kept for the DB schema, unused by the click UI) ──

_ALL_PIECES = ["queen", "rook", "bishop", "knight"]


def _pick_two_wrong_pieces(position_pieces, exclude):
    """
    Pick two distinct piece type names (from position, fallback to default list).
    `exclude` is a set of piece names that must NOT appear in the wrong options
    (typically the correct piece + any other piece that's *also* a valid answer,
    e.g. the secondary forked piece).
    """
    if isinstance(exclude, str):
        exclude = {exclude} if exclude else set()
    shuffled = list(position_pieces)
    random.shuffle(shuffled)
    seen, distinct = set(), []
    for name, _ in shuffled:
        if name not in exclude and name not in seen:
            seen.add(name)
            distinct.append(name)
        if len(distinct) == 2: break
    if len(distinct) < 2:
        for name in random.sample(_ALL_PIECES, len(_ALL_PIECES)):
            if name not in exclude and name not in seen:
                seen.add(name)
                distinct.append(name)
            if len(distinct) == 2: break
    return distinct[0] if distinct else "queen", distinct[1] if len(distinct) > 1 else "rook"


def _get_position_pieces(board, color, exclude_sq=None):
    pieces = []
    for sq, p in board.piece_map().items():
        if p.color != color: continue
        if p.piece_type in (chess.PAWN, chess.KING): continue
        if sq == exclude_sq: continue
        pieces.append((PIECE_NAME[p.piece_type], chess.square_name(sq)))
    return pieces


# Hand-crafted templates keep option text on-message for each threat type.
# Correct option is type-specific; wrong options stay in the SAME phrasing
# family so the user can't pattern-match by template.

def _build_options_for_type(
    threat_type: str,
    threat_piece: str,
    position_pieces: list[tuple[str, str]],
    excluded: set[str] | None = None,
) -> tuple[str, str, str]:
    """
    All three options share the SAME phrasing template so the player can't
    pattern-match the threat type from the wording — they have to read the
    board and identify which piece is the victim.

    `excluded` is the set of piece names that mustn't appear in wrong options
    (always includes threat_piece; for forks, also includes the secondary forked
    piece(s) so they don't slip in as a "wrong" answer that's actually correct).
    """
    exclude_set = set(excluded or set()) | {threat_piece}
    w1, w2 = _pick_two_wrong_pieces(position_pieces, exclude=exclude_set)

    # Each threat type has a single template; correct + both wrongs use it
    # with different piece substitutions.
    if threat_type == "hanging":
        tmpl = "Your {p} is under attack"
    elif threat_type == "fork":
        tmpl = "Your {p} is part of a fork"
    elif threat_type == "discoveredAttack":
        tmpl = "Discovered attack on your {p}"
    elif threat_type == "pin":
        tmpl = "Your {p} is pinned"
    elif threat_type == "trapped":
        tmpl = "Your {p} is trapped"
    elif threat_type == "mateThreat":
        # Mate threats don't name a captured piece — use threat-class distractors
        # that all sound plausible. The player has to verify it's actually mate,
        # not just check or perpetual.
        return (
            "Checkmate threat next move",
            "Discovered check threat",
            "Perpetual check threat",
        )
    elif threat_type == "promotion":
        # Promotion threats are about an enemy pawn, not one of the user's pieces.
        return (
            "A pawn is about to promote",
            "Your rook is under attack",
            "Your bishop is under attack",
        )
    else:
        tmpl = "Your {p} is under attack"

    return (
        tmpl.format(p=threat_piece),
        tmpl.format(p=w1),
        tmpl.format(p=w2),
    )


# ── No-threat (Stockfish-verified quiet positions) ────────────────────────────

def _pawn_captures_pawn(board_before, move_uci):
    try:
        move = chess.Move.from_uci(move_uci)
        a = board_before.piece_at(move.from_square)
        b = board_before.piece_at(move.to_square)
        return (a and a.piece_type == chess.PAWN and
                b and b.piece_type == chess.PAWN)
    except Exception:
        return False


def _any_threat_present(board_before, board_after, move_obj, moving_color) -> bool:
    """True if ANY detector finds a threat — used to exclude positions from
    no-threat candidates."""
    for _, fn in DETECTORS:
        if fn(board_before, board_after, move_obj, moving_color) is not None:
            return True
    return False


def _verify_quiet(engine, board_before, move_uci, skip_reasons) -> bool:
    """Stockfish eval-swing check (copied from v1)."""
    mover = board_before.turn
    limit = chess.engine.Limit(depth=STOCKFISH_DEPTH)
    try:
        bi = engine.analyse(board_before, limit)
        bcp = bi["score"].pov(mover).score(mate_score=10_000)
        if bcp is None:
            skip_reasons["forced_mate_before"] += 1; return False
    except Exception:
        skip_reasons["stockfish_error"] += 1; return False
    try:
        mv = chess.Move.from_uci(move_uci)
        ba = board_before.copy(); ba.push(mv)
        ai = engine.analyse(ba, limit)
        acp = ai["score"].pov(not mover).score(mate_score=10_000)
        if acp is None:
            skip_reasons["forced_mate_after"] += 1; return False
    except Exception:
        skip_reasons["stockfish_error"] += 1; return False
    swing = abs(bcp - (-acp))
    return swing <= NO_THREAT_THRESHOLD


# ── Drill builders ────────────────────────────────────────────────────────────

def build_threat_drill(cols, skip_reasons) -> Optional[ThreatDrill]:
    puzzle_id = cols[0].strip()
    fen       = cols[1].strip()
    moves     = cols[2].strip().split()
    try:
        rating = int(cols[3])
    except ValueError:
        skip_reasons["bad_rating"] += 1; return None
    opp_uci = moves[0]

    try:
        board_before = chess.Board(fen)
    except Exception:
        skip_reasons["invalid_fen"] += 1; return None

    if len(board_before.piece_map()) < MIN_PIECES:
        skip_reasons["too_few_pieces"] += 1; return None

    try:
        move_obj = chess.Move.from_uci(opp_uci)
    except Exception:
        skip_reasons["invalid_uci"] += 1; return None

    if move_obj not in board_before.legal_moves:
        skip_reasons["illegal_move"] += 1; return None

    if _pawn_captures_pawn(board_before, opp_uci):
        skip_reasons["pawn_captures_pawn"] += 1; return None

    try:
        opp_san = board_before.san(move_obj)
    except Exception:
        skip_reasons["san_error"] += 1; return None

    moving_color = board_before.turn
    board_after  = board_before.copy()
    board_after.push(move_obj)

    # Run all detectors. First match wins, in priority order. We prefer the
    # more specific (and harder) detectors over plain "hanging" so a position
    # that's both a hanging piece AND a fork gets classified as fork.
    # Each detector returns (piece_name, square_name, excluded_set).
    detected: Optional[tuple[str, str, str, set[str]]] = None
    for type_name, fn in DETECTORS:
        if type_name == "hanging":
            continue  # try hanging last as a fallback
        result = fn(board_before, board_after, move_obj, moving_color)
        if result is not None:
            detected = (type_name, result[0], result[1], result[2])
            break

    if detected is None:
        # Fallback to hanging
        result = detect_hanging(board_before, board_after, move_obj, moving_color)
        if result is not None:
            detected = ("hanging", result[0], result[1], result[2])

    if detected is None:
        skip_reasons["no_clear_threat"] += 1; return None

    threat_type, threat_piece, threat_square, excluded = detected
    victim_color = not moving_color
    other_pieces = _get_position_pieces(board_after, victim_color)
    correct, w1, w2 = _build_options_for_type(threat_type, threat_piece, other_pieces, excluded)

    return ThreatDrill(
        puzzle_id            = puzzle_id,
        fen                  = fen,
        opponent_move_san    = opp_san,
        opponent_move_uci    = opp_uci,
        has_threat           = True,
        threat_type          = threat_type,
        correct_threat_piece = threat_piece,
        correct_threat_square= threat_square,
        correct_option_text  = correct,
        wrong_option_1       = w1,
        wrong_option_2       = w2,
        no_threat_is_correct = False,
        difficulty           = rating,
        source_puzzle_id     = puzzle_id,
    )


def build_no_threat_drill(cols, engine, skip_reasons) -> Optional[ThreatDrill]:
    puzzle_id = cols[0].strip()
    fen       = cols[1].strip()
    moves     = cols[2].strip().split()
    try:
        rating = int(cols[3])
    except ValueError:
        skip_reasons["bad_rating"] += 1; return None
    opp_uci = moves[0]

    try:
        board_before = chess.Board(fen)
    except Exception:
        skip_reasons["invalid_fen"] += 1; return None
    if len(board_before.piece_map()) < MIN_PIECES:
        skip_reasons["too_few_pieces"] += 1; return None
    try:
        move_obj = chess.Move.from_uci(opp_uci)
    except Exception:
        skip_reasons["invalid_uci"] += 1; return None
    if move_obj not in board_before.legal_moves:
        skip_reasons["illegal_move"] += 1; return None
    if _pawn_captures_pawn(board_before, opp_uci):
        skip_reasons["pawn_captures_pawn"] += 1; return None

    moving_color = board_before.turn
    board_after  = board_before.copy(); board_after.push(move_obj)

    if _any_threat_present(board_before, board_after, move_obj, moving_color):
        skip_reasons["has_threat_not_no_threat"] += 1; return None
    if not _verify_quiet(engine, board_before, opp_uci, skip_reasons):
        skip_reasons["not_quiet_by_stockfish"] += 1; return None

    try:
        opp_san = board_before.san(move_obj)
    except Exception:
        skip_reasons["san_error"] += 1; return None

    victim_color = not moving_color
    pieces = _get_position_pieces(board_after, victim_color)
    w1, w2 = _pick_two_wrong_pieces(pieces, exclude="")

    return ThreatDrill(
        puzzle_id            = puzzle_id,
        fen                  = fen,
        opponent_move_san    = opp_san,
        opponent_move_uci    = opp_uci,
        has_threat           = False,
        threat_type          = "none",
        correct_threat_piece = None,
        correct_threat_square= None,
        correct_option_text  = "No immediate threat",
        wrong_option_1       = f"Your {w1} is under attack",
        wrong_option_2       = f"Your {w2} is under attack",
        no_threat_is_correct = True,
        difficulty           = rating,
        source_puzzle_id     = puzzle_id,
    )


# ── SQL output ────────────────────────────────────────────────────────────────

_CREATE_TABLE = """\
CREATE TABLE IF NOT EXISTS threat_detection_drills (
  id                    SERIAL PRIMARY KEY,
  fen                   TEXT NOT NULL,
  opponent_move_san     TEXT NOT NULL,
  opponent_move_uci     TEXT NOT NULL,
  has_threat            BOOLEAN NOT NULL,
  threat_type           TEXT,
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


def _q(s):
    if s is None: return "NULL"
    return "'" + s.replace("'", "''") + "'"


def write_sql(drills, path):
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w") as f:
        f.write(f"-- Threat Detection v2 — {len(drills)} drills\n\n")
        f.write(_CREATE_TABLE)
        f.write("\n")
        # Replace the old drills with this fresh batch (idempotent re-runs).
        f.write("TRUNCATE TABLE threat_detection_drills RESTART IDENTITY;\n\n")
        for d in drills:
            f.write(
                "INSERT INTO threat_detection_drills\n"
                "  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,\n"
                "   correct_threat_piece, correct_threat_square, correct_option_text,\n"
                "   wrong_option_1, wrong_option_2, no_threat_is_correct,\n"
                "   difficulty, source_puzzle_id)\n"
                "VALUES (\n"
                f"  {_q(d.fen)},\n"
                f"  {_q(d.opponent_move_san)},\n"
                f"  {_q(d.opponent_move_uci)},\n"
                f"  {'TRUE' if d.has_threat else 'FALSE'},\n"
                f"  {_q(d.threat_type)},\n"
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


def write_preview(threats, no_threats, path):
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    by_type: dict[str, list[ThreatDrill]] = {}
    for d in threats:
        by_type.setdefault(d.threat_type, []).append(d)
    with open(path, "w") as f:
        f.write("THREAT DETECTION v2 — PREVIEW (2 per type + 3 no-threat)\n")
        f.write("=" * 72 + "\n\n")
        for t in THREAT_TYPES:
            samples = by_type.get(t, [])[:2]
            for d in samples:
                f.write(f"[{t.upper()}]  src={d.source_puzzle_id}  rating={d.difficulty}\n")
                f.write(f"  FEN: {d.fen}\n")
                f.write(f"  Move: {d.opponent_move_san} ({d.opponent_move_uci})\n")
                if d.correct_threat_piece:
                    f.write(f"  Anchor: {d.correct_threat_piece} on {d.correct_threat_square}\n")
                f.write(f"  ✓ {d.correct_option_text}\n")
                f.write(f"  ✗ {d.wrong_option_1}\n")
                f.write(f"  ✗ {d.wrong_option_2}\n")
                f.write("-" * 72 + "\n")
        f.write("\n[NO THREAT samples]\n")
        for d in no_threats[:3]:
            f.write(f"  FEN: {d.fen}\n")
            f.write(f"  Move: {d.opponent_move_san}\n")
            f.write(f"  ✓ {d.correct_option_text}\n")
            f.write(f"  ✗ {d.wrong_option_1}\n")
            f.write(f"  ✗ {d.wrong_option_2}\n")
            f.write("-" * 72 + "\n")


def print_summary(threats, no_threats, skip_reasons):
    by_type = Counter(d.threat_type for d in threats)
    print("\n" + "=" * 72)
    print("v2 PIPELINE COMPLETE")
    print("=" * 72)
    print(f"  Threat drills    : {len(threats)}")
    print(f"  No-threat drills : {len(no_threats)}")
    print("\nThreats by type:")
    for t in THREAT_TYPES:
        n = by_type.get(t, 0)
        bar = "█" * (n // 10)
        print(f"  {t:<18s}: {n:4d}  {bar}")
    if skip_reasons:
        print("\nSkip reasons:")
        for r, n in skip_reasons.most_common(15):
            print(f"  {r:<32s}: {n}")


def _open_stockfish():
    for path in ("stockfish", "/opt/homebrew/bin/stockfish",
                 "/usr/local/bin/stockfish", "/usr/bin/stockfish"):
        try: return chess.engine.SimpleEngine.popen_uci(path)
        except (FileNotFoundError, chess.engine.EngineError):
            continue
    sys.exit("Stockfish not found. brew install stockfish")


# ── Main ──────────────────────────────────────────────────────────────────────

def main():
    parser = argparse.ArgumentParser(description="Threat Detection v2 generator")
    parser.add_argument("--csv", default="lichess_db_puzzle.csv.zst")
    parser.add_argument("--per-type", type=int, default=120,
                        help="Target drills per threat type (default 120 × 6 types)")
    parser.add_argument("--no-threats", type=int, default=300)
    parser.add_argument("--out-sql", default="scripts/outputs/threat_detection_v2.sql")
    parser.add_argument("--out-preview", default="scripts/outputs/threat_detection_v2_preview.txt")
    parser.add_argument("--no-stockfish", action="store_true",
                        help="Skip no-threat generation (no Stockfish required)")
    args = parser.parse_args()

    logging.basicConfig(level=logging.WARNING, format="%(levelname)s: %(message)s")
    skip_reasons: Counter = Counter()

    per_type_target = args.per_type
    threat_target   = per_type_target * len(THREAT_TYPES)
    total_target    = threat_target + args.no_threats
    max_candidates  = total_target * 6

    print(f"[1/4] Streaming {args.csv} (up to {max_candidates:,} candidates) …")
    candidates: list[list[str]] = []
    scanned = 0
    text, close_fn = open_csv(args.csv)
    try:
        reader = csv.reader(text)
        next(reader, None)
        for cols in reader:
            scanned += 1
            if len(candidates) >= max_candidates: break
            if _light_filter(cols): candidates.append(cols)
            if scanned % 200_000 == 0:
                print(f"  scanned {scanned:,}, candidates {len(candidates):,}")
    finally:
        close_fn()
    print(f"  Done. Scanned {scanned:,}, {len(candidates):,} candidates.")

    # ── Step 2: Build threat drills, bucketed by type ─────────────────────────
    print(f"\n[2/4] Building threat drills ({per_type_target}/type × {len(THREAT_TYPES)} types)")
    buckets: dict[str, list[ThreatDrill]] = {t: [] for t in THREAT_TYPES}
    used: set[int] = set()

    for idx, cols in enumerate(candidates):
        if all(len(buckets[t]) >= per_type_target for t in THREAT_TYPES):
            break
        d = build_threat_drill(cols, skip_reasons)
        if d is None: continue
        if len(buckets[d.threat_type]) >= per_type_target:
            continue  # this bucket full
        buckets[d.threat_type].append(d)
        used.add(idx)
        total = sum(len(v) for v in buckets.values())
        if total % 100 == 0:
            sizes = ", ".join(f"{t}:{len(buckets[t])}" for t in THREAT_TYPES)
            print(f"  {total} so far — {sizes}")

    threats = [d for t in THREAT_TYPES for d in buckets[t]]
    print(f"  Built {len(threats)} threat drills total.")

    # ── Step 3: Build no-threat drills (optional Stockfish) ───────────────────
    no_threats: list[ThreatDrill] = []
    if not args.no_stockfish and args.no_threats > 0:
        print(f"\n[3/4] Building no-threat drills (Stockfish depth {STOCKFISH_DEPTH})")
        engine = _open_stockfish()
        try:
            for idx, cols in enumerate(candidates):
                if len(no_threats) >= args.no_threats: break
                if idx in used: continue
                d = build_no_threat_drill(cols, engine, skip_reasons)
                if d is None: continue
                no_threats.append(d)
                if len(no_threats) % 50 == 0:
                    print(f"  {len(no_threats)}/{args.no_threats}")
        finally:
            engine.quit()
        print(f"  Built {len(no_threats)} no-threat drills.")
    else:
        print("\n[3/4] Skipping no-threat generation (use without --no-stockfish to enable).")

    # ── Step 4: Write outputs ─────────────────────────────────────────────────
    all_drills = threats + no_threats
    print(f"\n[4/4] Writing {len(all_drills)} total drills …")
    write_sql(all_drills, args.out_sql)
    write_preview(threats, no_threats, args.out_preview)
    print(f"  SQL     → {args.out_sql}")
    print(f"  Preview → {args.out_preview}")
    print_summary(threats, no_threats, skip_reasons)


if __name__ == "__main__":
    main()
