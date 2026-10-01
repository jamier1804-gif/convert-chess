#!/usr/bin/env python3
"""Build and independently verify the T006 v3 rebuild of Opposition and Key
Squares (6 levels, 23 lines).

The starting point was a user-supplied 23-position draft. Per AGENTS.md rule
1 (chess facts come from oracles only, never from an author's own judgement
or an external file's self-reported checks), every FEN and move in that draft
was re-derived and re-verified here against python-chess (legality) and the
live Lichess tablebase endpoint (https://tablebase.lichess.ovh, K+P/K+2P
endings, exact results). Two corruptions found in the draft during that
process are fixed below and noted in the report, not silently repaired
without a trace: OKS-01/02's FEN had a malformed rank string (off-by-one
square count) and is reconstructed from its own move list; OKS-20's final
move UCI was truncated/invalid and is corrected to the only move consistent
with the position; OKS-18 and OKS-21 were "White loses" positions (0-1),
which the app's schema cannot represent (LineResult is 'win'|'draw' only,
always from White's perspective) -- both are recoloured (case-swap every
piece + flip side-to-move; a relabelling, not a new chess claim) so the
winning side is presented as White, then independently re-verified on the
recoloured FEN.

Run with: verify/legality/.venv/bin/python scripts/courses/build-opposition-key-squares-v3.py [--evidence-only]

Fails closed on: an invalid/game-over start position, a wrong root result,
an illegal move, a move that changes the declared result, a falsely-claimed
"only move", or (in the final build) a coach-text word-budget/"Play <SAN>."
violation. Writes to static/courses/opposition-key-squares.json only when
run without --evidence-only.
"""
from __future__ import annotations

import json
import subprocess
import sys
import time
from pathlib import Path
from typing import Any

import chess
import yaml

ROOT = Path(__file__).resolve().parents[2]
COURSE_OUTPUT = ROOT / "static" / "courses" / "opposition-key-squares.json"
CACHE_PATH = ROOT / "scratch" / "opposition-v3" / "tablebase-cache.json"
TABLEBASE_URL = "https://tablebase.lichess.ovh/standard?fen="
_thresholds = yaml.safe_load((ROOT / "config" / "thresholds.yaml").read_text())
REQUEST_DELAY_SECONDS = float(_thresholds["live_tablebase_request_delay_seconds"])

_cache: dict[str, Any] | None = None


def _load_cache() -> dict[str, Any]:
    global _cache
    if _cache is None:
        _cache = json.loads(CACHE_PATH.read_text()) if CACHE_PATH.exists() else {}
    return _cache


def _save_cache() -> None:
    CACHE_PATH.parent.mkdir(parents=True, exist_ok=True)
    CACHE_PATH.write_text(json.dumps(_cache, indent=1))


def tablebase_query(fen: str) -> dict[str, Any]:
    cache = _load_cache()
    if fen in cache:
        return cache[fen]
    url = TABLEBASE_URL + fen.replace(" ", "%20")
    result = subprocess.run(["curl", "-s", "--fail", "--max-time", "15", url], capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"live tablebase query failed (rc={result.returncode}) for fen={fen!r}: {result.stderr}")
    data = json.loads(result.stdout)
    cache[fen] = data
    time.sleep(REQUEST_DELAY_SECONDS)
    _save_cache()
    return data


_FLIP = {"win": "loss", "loss": "win", "draw": "draw", "cursed-win": "blessed-loss", "blessed-loss": "cursed-win"}


def white_category(fen: str) -> str:
    data = tablebase_query(fen)
    category = data["category"]
    board = chess.Board(fen)
    return category if board.turn == chess.WHITE else _FLIP.get(category, category)


def move_category_after(fen: str, uci: str) -> str:
    """White's result category in the position reached by playing `uci` from `fen`."""
    data = tablebase_query(fen)
    for m in data["moves"]:
        if m["uci"] == uci:
            after_category = m["category"]
            board = chess.Board(fen)
            mover_is_white = board.turn == chess.WHITE
            # after_category is from the perspective of whoever is to move
            # in the resulting position (the opponent of whoever just moved):
            # flip it to White's perspective when White was the one who just
            # moved (so the opponent-to-move's category needs inverting);
            # leave it as-is when Black just moved (the category is already
            # White's, since White is the one to move next).
            return _FLIP.get(after_category, after_category) if mover_is_white else after_category
    raise RuntimeError(f"move {uci} not found in tablebase move list for fen={fen!r}")


def all_moves_after(fen: str) -> list[dict[str, Any]]:
    """Every legal move from `fen`, with the RAW tablebase category for the
    position it leads to -- i.e. the result for whoever is to move there
    (the opponent of the mover), NOT converted to White's perspective. This
    matches scripts/courses/mainline.mjs's own convention ("category is the
    result for the side to move after it") and is what facts.mjs's
    resultFilterFor/describeVerdict expect to read from step.alternatives."""
    board = chess.Board(fen)
    data = tablebase_query(fen)
    by_uci = {m["uci"]: m for m in data["moves"]}
    out = []
    for move in board.legal_moves:
        uci = move.uci()
        tb_move = by_uci.get(uci)
        if tb_move is None:
            raise RuntimeError(f"legal move {uci} missing from tablebase response for fen={fen!r}")
        out.append({
            "san": board.san(move),
            "uci": uci,
            "category": tb_move["category"],
            "checkmate": bool(tb_move.get("checkmate")),
        })
    return out


def legal_moves_preserving(fen: str, expected: str) -> list[str]:
    board = chess.Board(fen)
    return [m.uci() for m in board.legal_moves if move_category_after(fen, m.uci()) == expected]


def recolor_fen(fen: str) -> str:
    """Relabel which side is 'White': swap every piece's colour AND mirror
    the board vertically (rank 1 <-> rank 8, etc.), then flip side-to-move.
    A colour swap alone would leave pawns pointing the wrong way (a former
    Black pawn, now White, would still be marching toward rank 1); the
    vertical mirror restores a consistent "forward" direction for the
    newly-relabelled colours. Every square keeps its file, so the produced
    UCI moves for the *original* (un-recoloured) game are what must NOT be
    reused verbatim -- callers must re-derive moves against the recoloured
    FEN's own geometry. Squares mirror as (file, rank) -> (file, 9-rank);
    a move's UCI mirrors the same way on both ends.
    Only valid for positions with no castling rights / en-passant square
    (true for every line in this course)."""
    board_part, turn, castling, ep, half, full = fen.split(" ")
    if castling != "-" or ep != "-":
        raise RuntimeError(f"recolor_fen only supports no castling/en-passant, got {fen}")
    ranks = board_part.split("/")
    mirrored_ranks = list(reversed(ranks))
    swapped = ["".join(c.swapcase() if c.isalpha() else c for c in rank) for rank in mirrored_ranks]
    swapped_turn = "b" if turn == "w" else "w"
    return f"{'/'.join(swapped)} {swapped_turn} {castling} {ep} {half} {full}"


def mirror_uci(uci: str) -> str:
    """Mirror a move's squares the same way recolor_fen mirrors the board:
    (file, rank) -> (file, 9 - rank). Promotion suffix, if any, is kept."""
    def mirror_square(sq: str) -> str:
        file_, rank = sq[0], int(sq[1])
        return f"{file_}{9 - rank}"
    from_sq, to_sq = uci[0:2], uci[2:4]
    suffix = uci[4:]
    return mirror_square(from_sq) + mirror_square(to_sq) + suffix


RESULT_MAP = {"1-0": "win", "0-1": "loss", "1/2-1/2": "draw"}

# ---------------------------------------------------------------------------
# Source data: (id, fen, result-string, uci moves). FEN/result/moves are the
# CANDIDATE data re-derived from the user's 23-position draft (with the two
# corruptions above fixed); every one is independently re-checked below, not
# trusted. `recolor` marks the two positions relabelled so White is the
# winning side.
# ---------------------------------------------------------------------------
RAW_ENTRIES: list[tuple[str, int, str, str, list[str], bool]] = [
    ("canonical-kp-vs-k-attacker-to-move", 1, "5k2/8/8/8/8/8/5P2/4K3 w - - 0 1", "1-0",
     ["e1e2", "f8f7", "e2f3", "f7f6", "f3f4", "f6e6", "f4g5", "e6f7", "g5f5", "f7e7", "f5g6", "e7f8",
      "f2f4", "f8g8", "f4f5", "g8f8", "g6f6", "f8g8", "f6e7", "g8g7", "f5f6", "g7g6", "f6f7", "g6g5", "f7f8q"], False),
    ("canonical-kp-vs-k-defender-to-move", 1, "5k2/8/8/8/8/8/5P2/4K3 b - - 0 1", "1/2-1/2",
     ["f8f7", "e1e2", "f7f6", "e2f3", "f6f5", "f3g3", "f5g5", "f2f3", "g5f5", "f3f4", "f5f6", "g3g4",
      "f6g6", "f4f5", "g6f6", "g4f4", "f6f7", "f4e5", "f7e7", "f5f6", "e7f7", "e5f5", "f7f8", "f5e6", "f8e8", "f6f7", "e8f8", "e6f6"], False),
    ("make-the-defending-king-yield", 1, "8/4k3/8/4K3/4P3/8/8/8 b - - 0 1", "1-0",
     ["e7f7", "e5d6", "f7f6", "e4e5", "f6f7", "d6d7", "f7f8", "e5e6", "f8g7", "e6e7", "g7f7", "e7e8q"], False),
    ("keep-the-king-in-front-before-pushing", 1, "8/8/4k3/8/4K3/4P3/8/8 b - - 0 1", "1-0",
     ["e6d6", "e4f5", "d6d7", "f5f6", "d7d8", "e3e4", "d8d7", "e4e5", "d7e8", "f6e6", "e8d8", "e6f7"], False),
    ("ideal-setup-sixth-rank-white-to-move", 2, "2k5/8/2K5/2P5/8/8/8/8 w - - 0 1", "1-0",
     ["c6d6", "c8d8", "c5c6", "d8c8", "c6c7", "c8b7", "d6d7"], False),
    ("ideal-setup-sixth-rank-black-to-move", 2, "2k5/8/2K5/2P5/8/8/8/8 b - - 0 1", "1-0", ["c8d8", "c6b7"], False),
    ("pawn-on-sixth-push-to-force-key-square", 2, "3k4/8/2KP4/8/8/8/8/8 w - - 0 1", "1-0", ["d6d7", "d8e7", "c6c7"], False),
    ("reach-key-square-before-promoting", 2, "3k4/8/3KP3/8/8/8/8/8 b - - 0 1", "1-0", ["d8e8", "e6e7", "e8f7", "d6d7"], False),
    ("key-square-first-opposition-second", 2, "8/8/4k3/8/2PK4/8/8/8 w - - 0 1", "1-0", ["d4c5", "e6d7", "c5b6"], False),
    ("dont-take-opposition-when-you-can-penetrate", 2, "4k3/8/3K4/3P4/8/8/8/8 w - - 0 1", "1-0", ["d6c7"], False),
    ("knight-pawn-choose-the-winning-route", 3, "4k3/8/8/6P1/6K1/8/8/8 w - - 0 1", "1-0",
     ["g4h5", "e8f7", "h5h6", "f7f8", "g5g6", "f8g8", "g6g7", "g8f7", "h6h7"], False),
    ("king-on-sixth-finish-knight-pawn-win", 3, "7k/8/6K1/6P1/8/8/8/8 b - - 0 1", "1-0",
     ["h8g8", "g6h6", "g8h8", "g5g6", "h8g8", "g6g7", "g8f7", "h6h7"], False),
    ("central-pawn-sixth-rank-white-to-move", 3, "4k3/8/4K3/4P3/8/8/8/8 w - - 0 1", "1-0",
     ["e6f6", "e8f8", "e5e6", "f8e8", "e6e7", "e8d7", "f6f7", "d7c8", "e7e8q"], False),
    ("central-pawn-sixth-rank-black-to-move", 3, "4k3/8/4K3/4P3/8/8/8/8 b - - 0 1", "1-0",
     ["e8f8", "e6d7", "f8g8", "e5e6", "g8h8", "e6e7", "h8g8", "e7e8q"], False),
    ("drop-straight-back-to-hold-the-draw", 4, "8/8/8/8/3pk3/8/4K3/8 w - - 0 1", "1/2-1/2",
     ["e2d2", "d4d3", "d2d1", "e4e3", "d1e1", "d3d2", "e1d1"], False),
    ("the-only-move-that-holds", 4, "8/8/8/1p6/1k6/8/8/1K6 w - - 0 1", "1/2-1/2",
     ["b1b2", "b4c4", "b2c2", "b5b4", "c2b2", "b4b3", "b2b1", "c4c3", "b1c1", "b3b2", "c1b1", "c3b3"], False),
    ("sixth-rank-alone-is-not-enough", 4, "8/8/8/8/8/3pk3/8/4K3 b - - 0 1", "1/2-1/2", ["d3d2", "e1d1"], False),
    ("key-squares-belong-to-the-attacking-pawn", 4, "8/8/8/3pk3/1K6/8/8/8 w - - 0 1", "0-1",
     ["b4c3", "e5e4", "c3d2", "e4d4", "d2c2", "d4e3"], True),
    ("diagonal-opposition-converts-to-direct", 5, "8/4k1p1/6P1/4KP2/8/8/8/8 b - - 0 1", "1-0",
     ["e7f8", "e5d6", "f8e8", "d6e6", "e8f8", "e6d7", "f8g8", "d7e7", "g8h8", "f5f6", "g7f6", "e7f7"], False),
    ("distant-opposition-punish-the-wrong-route", 5, "4k3/8/8/8/8/8/4P3/3K4 b - - 1 1", "1/2-1/2",
     ["e8d7", "d1d2", "d7d6", "d2e3", "d6e5", "e3d3", "e5d5", "d3e3", "d5e5", "e3d3", "e5d5", "d3e3", "d5e5"], False),
    ("maroczy-marshall-1903", 6, "8/8/8/6p1/7k/8/6K1/8 b - - 0 1", "0-1",
     ["h4g4", "g2h2", "g4f3", "h2h3", "g5g4", "h3h2", "f3f2", "h2h1", "f2g3", "h1g1", "g3h3", "g1h1", "g4g3", "h1g1", "g3g2"], True),
    ("gligoric-fischer-1959", 6, "2k5/8/8/8/1PK5/8/8/8 b - - 0 1", "1/2-1/2",
     ["c8b8", "c4c5", "b8c7", "c5b5", "c7b7", "b5a5", "b7a7"], False),
    ("kamsky-kramnik-2009", 6, "5k2/8/2K1P3/8/8/8/8/8 b - - 0 1", "1/2-1/2",
     ["f8e7", "c6d5", "e7e8", "d5d6", "e8d8", "e6e7", "d8e8", "d6e6"], False),
]

LEVEL_NAMES = {
    1: "1. Direct opposition foundations",
    2: "2. Key-square reference positions",
    3: "3. Converting key-square wins",
    4: "4. Defending with opposition",
    5: "5. Extended opposition",
    6: "6. Practical master positions",
}

METADATA: dict[str, dict[str, str]] = {
    "canonical-kp-vs-k-attacker-to-move": {
        "name": "Level 1 — The Full Conversion",
        "techniqueSummary": "Walk the king to a key square, then escort the pawn home.",
        "distinctnessNote": "The reference case: attacker to move, defender too far away to interfere at all.",
    },
    "canonical-kp-vs-k-defender-to-move": {
        "name": "Level 1 — One Tempo Changes Everything",
        "techniqueSummary": "The identical position with the defender to move instead — now a draw.",
        "distinctnessNote": "Same board as the first line; only side-to-move changes, proving the result depends on the tempo, not the geometry alone.",
    },
    "make-the-defending-king-yield": {
        "name": "Level 1 — Force the King Aside",
        "techniqueSummary": "Advance the king and pawn together so the defending king is pushed off the file.",
        "distinctnessNote": "The defending king starts adjacent to the pawn's file, so the technique is forcing it to give way, not just outrunning it.",
    },
    "keep-the-king-in-front-before-pushing": {
        "name": "Level 1 — Don't Push Before You're Ready",
        "techniqueSummary": "Bring the king ahead of the pawn before advancing it, or the defender blockades.",
        "distinctnessNote": "Tests move-order discipline directly: the pawn could push immediately but that throws progress away.",
    },
    "ideal-setup-sixth-rank-white-to-move": {
        "name": "Level 2 — The Ideal Setup",
        "techniqueSummary": "King in front of its own pawn on the pawn's key square wins outright.",
        "distinctnessNote": "The cleanest possible key-square reference: king already occupies one, attacker to move.",
    },
    "ideal-setup-sixth-rank-black-to-move": {
        "name": "Level 2 — Wins Either Way",
        "techniqueSummary": "The same ideal setup wins regardless of who is to move.",
        "distinctnessNote": "Same position as the previous line, defender to move — shows this particular setup does not depend on the tempo.",
    },
    "pawn-on-sixth-push-to-force-key-square": {
        "name": "Level 2 — Push to Force the Key Square",
        "techniqueSummary": "With the pawn already on the sixth rank, push it — the resulting position's key square is what matters now.",
        "distinctnessNote": "The pawn is already past the point where king-first matters; pushing is correct here, unlike Level 1.",
    },
    "reach-key-square-before-promoting": {
        "name": "Level 2 — Reach the Key Square First",
        "techniqueSummary": "Push the advanced pawn, then bring the king to the square that guarantees promotion.",
        "distinctnessNote": "A neighbouring file's version of the previous line, with the defender to move first.",
    },
    "key-square-first-opposition-second": {
        "name": "Level 2 — Check for a Key Square Before Opposition",
        "techniqueSummary": "A free key square is available directly; reaching for opposition instead only draws.",
        "distinctnessNote": "Demonstrates that opposition is a means, not the goal — the direct route beats it when both are available.",
    },
    "dont-take-opposition-when-you-can-penetrate": {
        "name": "Level 2 — Don't Take Opposition When You Can Penetrate",
        "techniqueSummary": "A one-move checkpoint: penetrating straight to a key square beats taking opposition.",
        "distinctnessNote": "The shortest possible test of the previous line's idea.",
    },
    "knight-pawn-choose-the-winning-route": {
        "name": "Level 3 — Knight Pawn: Choose the Route",
        "techniqueSummary": "Pick the king route that reaches a key square, not the route that looks most direct.",
        "distinctnessNote": "First non-rook, non-central pawn (a knight pawn) — the same key-square idea on a different file.",
    },
    "king-on-sixth-finish-knight-pawn-win": {
        "name": "Level 3 — Finish the Knight-Pawn Win",
        "techniqueSummary": "From the sixth rank in front of a knight pawn, finish the conversion.",
        "distinctnessNote": "Picks up the previous line's technique once the king has already arrived, defender to move.",
    },
    "central-pawn-sixth-rank-white-to-move": {
        "name": "Level 3 — Central Pawn, White to Move",
        "techniqueSummary": "Escort a central pawn home once the king has reached the key square in front of it.",
        "distinctnessNote": "The central-pawn counterpart to the knight-pawn conversions just shown.",
    },
    "central-pawn-sixth-rank-black-to-move": {
        "name": "Level 3 — Central Pawn, Black to Move",
        "techniqueSummary": "The same central-pawn conversion with the defender moving first.",
        "distinctnessNote": "Confirms the central-pawn win does not depend on who has the move, closing out the conversion section.",
    },
    "drop-straight-back-to-hold-the-draw": {
        "name": "Level 4 — Drop Straight Back",
        "techniqueSummary": "Retreat straight back, not sideways, to keep the defending king in front of the pawn.",
        "distinctnessNote": "The first pure defensive drill: every move here is forced by the need to stay in front.",
    },
    "the-only-move-that-holds": {
        "name": "Level 4 — The Only Move That Holds",
        "techniqueSummary": "A precise sequence of forced-defence retreats, ending in the stalemate resource that saves the draw.",
        "distinctnessNote": "Raises the stakes: every single move shown is the unique move that avoids losing.",
    },
    "sixth-rank-alone-is-not-enough": {
        "name": "Level 4 — Sixth Rank Alone Isn't Enough",
        "techniqueSummary": "The attacker's king reaching an advanced rank does not win if the defender still has the right tempo.",
        "distinctnessNote": "A short checkpoint against over-generalising the sixth-rank rule from Level 2.",
    },
    "key-squares-belong-to-the-attacking-pawn": {
        "name": "Level 4 — Key Squares Belong to the Attacker",
        "techniqueSummary": "Recognise the defender's key squares from the losing side's point of view.",
        "distinctnessNote": "Reframes the whole course from the losing side: the position is hopeless for the side without the pawn.",
    },
    "diagonal-opposition-converts-to-direct": {
        "name": "Level 5 — Diagonal Opposition",
        "techniqueSummary": "Treat a one-square diagonal gap the same way as direct opposition, then convert it.",
        "distinctnessNote": "Extends the opposition idea to kings that are not on the same file or rank.",
    },
    "distant-opposition-punish-the-wrong-route": {
        "name": "Level 5 — Distant Opposition",
        "techniqueSummary": "Count the squares between the kings from a distance and keep the parity as they close in.",
        "distinctnessNote": "Extends opposition to long-range king approaches, before the kings are anywhere near the pawn.",
    },
    "maroczy-marshall-1903": {
        "name": "Level 6 — Maróczy–Marshall, 1903",
        "techniqueSummary": "Get in front of the pawn with the opposition, from a real tournament game.",
        "distinctnessNote": "First practical, real-game test using only the direct-opposition idea from Levels 1–3.",
    },
    "gligoric-fischer-1959": {
        "name": "Level 6 — Gligorić–Fischer, 1959",
        "techniqueSummary": "Find the single drawing king move and hold opposition against a real-game attacker.",
        "distinctnessNote": "A real-game defensive test with no margin for error, mirroring Level 4's precision.",
    },
    "kamsky-kramnik-2009": {
        "name": "Level 6 — A Modern Stalemate Save",
        "techniqueSummary": "Defend into the stalemate resource that saves the draw, the way it has been saved in real grandmaster games.",
        "distinctnessNote": "Closes the course with a practical example combining defence and the stalemate idea from Level 4.",
    },
}

COACH_TEXT: dict[str, dict[int, str]] = {
    "canonical-kp-vs-k-attacker-to-move": {
        1: "Welcome to Pawn Endgames! To safely promote a pawn, your King must lead the way. For a pawn this far back, its \"Key Squares\" are exactly two rows in front of it (highlighted in gold). The golden rule is simple: if your King reaches one of these squares, your pawn is guaranteed to promote, no matter what Black does. Since Black's King is far away, let's start the march.",
        3: "Black rushes their King down the board, but they are too far away to stop your plan. Keep marching your King straight toward those gold Key Squares. Remember: in these endgames, never push the pawn before your King is safely in position!",
        5: "Black steps directly in front of your pawn to try and block your path. It's too late! You can now step right onto the middle Key Square. Once your King secures this spot, it becomes a powerful bodyguard that will escort your pawn all the way to the end of the board.",
    },
    "canonical-kp-vs-k-defender-to-move": {
        2: "Same board as the last position, but Black moves first — that single tempo turns the win into a draw. Ke2 still heads for the same key squares (e4, f4, g4), but this time Black reaches them just in time.",
        4: "Black keeps exact pace, sliding to f6. Kf3 tries again, but with Black shadowing every step the draw holds no matter which key square you aim for.",
    },
    "make-the-defending-king-yield": {
        2: "Black steps aside to f7 rather than block the file. Kd6 advances toward the queening square while keeping the king close to the pawn.",
        4: "Black shifts to f6, trying to get back in the way. e5+ pushes with check — your king already covers every square around the pawn, so the advance is completely safe.",
        6: "Black rushes back to f7, still hoping to reach the queening square first. Kd7 escorts the pawn home from in front, the same king-in-front pattern as the full conversion.",
    },
    "keep-the-king-in-front-before-pushing": {
        2: "Black slides to d6, guarding one side of the board. Kf5 heads for the open side instead of pushing the pawn early, which would only let Black blockade it.",
        4: "Black tries d7, still shadowing the king. Kf6 keeps closing toward the queening square without touching the pawn yet.",
        6: "Black retreats to d8, out of useful tries. e4 finally advances the pawn now that your king is safely ahead of it.",
    },
    "ideal-setup-sixth-rank-white-to-move": {
        1: "This pawn's key squares are b6, c6 and d6 — your king already stands on one of them. Kd6 heads toward the queening square while keeping full control.",
        3: "Black shuffles to d8, guarding the file. c6 advances the pawn now that your king already controls the squares ahead of it.",
        5: "Black tries c8, the last resort. c7 is the only move that keeps the win here — every king move lets Black's king slip back in front of the pawn.",
    },
    "ideal-setup-sixth-rank-black-to-move": {
        2: "Whoever moves first in this exact setup, White wins — the king already stands on the pawn's ideal square. Kb7 clears the path to promotion.",
    },
    "pawn-on-sixth-push-to-force-key-square": {
        1: "With the pawn already on the sixth rank, pushing right now is the only move that wins — every king move lets Black's king reach the queening square first.",
        3: "Black rushes to e7 to block. Kc7 is again the only winning move, escorting the pawn the rest of the way.",
    },
    "reach-key-square-before-promoting": {
        2: "Black retreats to e8, guarding the queening square. e7 is the only move that keeps the win, advancing while your king is still close enough to support it.",
        4: "Black tries f7, still hoping to catch up. Kd7 is again the only winning move, clearing the way for the pawn to promote.",
    },
    "key-square-first-opposition-second": {
        1: "Don't reach for opposition out of habit — check for a free key square first. Kc5 is the only move that wins; grabbing the opposition with Ke4 only draws.",
        3: "Black tries d7, still hoping to guard the key squares. Kb6 reaches one anyway — Black couldn't cover everything at once.",
    },
    "dont-take-opposition-when-you-can-penetrate": {
        1: "Same idea in one move: check for a free key square before reaching for opposition. Kc7 heads straight for the queening square.",
    },
    "knight-pawn-choose-the-winning-route": {
        1: "This pawn's key squares are f6, g6 and h6. Kh5 is the only move that wins — heading toward the far side keeps the win, while the direct-looking central approach only draws.",
        3: "Black retreats to f7 to guard the near side. Kh6 is again the only winning move, reaching a key square on the side Black just abandoned.",
        5: "Black tries f8, out of squares to cover. g6 advances the pawn now that your king already controls the key squares around it.",
    },
    "king-on-sixth-finish-knight-pawn-win": {
        2: "Whoever moves first, the king in front of this knight pawn on the sixth rank wins. Kh6 heads toward the queening square.",
        4: "Black tries h8, guarding the corner. g6 advances the pawn with the king's support already in place.",
        6: "Black shuffles back to g8. g7 is the only move that keeps the win, since your king already covers the queening square.",
    },
    "central-pawn-sixth-rank-white-to-move": {
        1: "This pawn's key squares are d6, e6 and f6 — your king already stands on one. Kf6 heads for the queening square while keeping the pawn covered.",
        3: "Black retreats to f8, out of useful tries. e6 advances the pawn now that your king already controls the key squares ahead of it.",
        5: "Black tries e8, guarding the file. e7 is the only move that keeps the win here — every king move lets Black's king slip back in front.",
    },
    "central-pawn-sixth-rank-black-to-move": {
        2: "Whoever moves first in this setup wins. Kd7 heads toward the queening square while keeping the pawn covered.",
        4: "Black tries g8, guarding the kingside instead. e6 advances the pawn now that your king already controls the key squares.",
        6: "Black tries h8, out of squares to cover. e7 pushes the pawn one step from promoting, with the king's support already in place.",
    },
    "drop-straight-back-to-hold-the-draw": {
        1: "Now you're defending: the kings already face off, one square apart, with Black's pawn one step behind. Kd2 is the only move that draws — stepping wide loses the draw immediately.",
        3: "Black pushes to d3, gaining a square. Kd1 retreats straight back again — still the only drawing move.",
        5: "Black's king comes to e3, trying to squeeze past. Ke1 is again the only move that holds; anything else lets Black's king through.",
        7: "Black checks with d2+. Kd1 is forced and holds the draw — the defending king never has to leave the queening square's shadow.",
    },
    "the-only-move-that-holds": {
        1: "Black's king and pawn are advancing together on the queenside. Kb2 is the only move that draws — it stays close enough to the queening corner to hold everything back.",
        3: "Black's king comes to c4, trying to escort the pawn forward. Kc2 is again the only drawing move.",
        5: "Black pushes to b4, gaining ground. Kb2 returns to the only square that still holds the draw.",
        7: "Black's pawn reaches b3. Kb1 is the only move that survives — the king has to reach the corner just in time.",
    },
    "sixth-rank-alone-is-not-enough": {
        2: "Black checks with d2+, reaching the sixth rank relative to White's own side — but the tempo still favours the defence. Kd1 is forced and holds the draw regardless.",
    },
    "key-squares-belong-to-the-attacking-pawn": {
        2: "Black's king has just reached c6, one of the pawn's own key squares from the winning side's perspective. Ke5 is the only move that keeps making progress — every other try lets the position slip.",
        4: "Black's king tries d7, still hunting for a way back. Kd5 is again the only move that keeps the win in hand.",
        6: "Black's king retreats to c7, out of ideas. Ke6 finishes clearing the path for the pawn to promote.",
    },
    "diagonal-opposition-converts-to-direct": {
        2: "The kings stand on a diagonal, one square apart — the same 'who must move' idea as direct opposition, just on a slant. Kd6 steps off the diagonal toward a key square, and Black must give way.",
        4: "Black tries e8, still contesting the centre. Ke6 keeps the pressure on, staying one diagonal step from Black's king.",
        6: "Black shuffles to f8. Kd7 converts the diagonal edge into more direct pressure on the queening side.",
        8: "Black tries g8, running out of useful squares. Ke7 closes in further, with the kingside pawns ready to decide the game.",
    },
    "distant-opposition-punish-the-wrong-route": {
        2: "White's own last move (1.Kd1) let the distant opposition slip. Kd2 counts the squares to Black's king and keeps the parity that would matter if White pressed on.",
        4: "Black comes to d6, matching files. Ke3 keeps mirroring — the gap and parity stay the same as the kings close in.",
        6: "Black steps to e5, still shadowing. Kd3 continues the same mirroring idea; this exact setup is a known draw once the kings meet like this.",
    },
    "maroczy-marshall-1903": {
        1: "From this real tournament game, Kg5 is the only move that wins — it gets the king in front of the pawn with the opposition, the exact idea from the opening levels of this course.",
        3: "Black retreats to h7. Kf6 keeps closing in, still holding the opposition.",
        5: "Black tries h6. g5+ advances the pawn with check now that the king supports it fully.",
        7: "Black's king shuffles back to h7. Kf7 is the only move that keeps the win, since the opposition is still what matters here.",
    },
    "gligoric-fischer-1959": {
        2: "From this real game, Kb8 is the key move: whichever side White approaches from, Black meets it with the direct opposition. Kc5 is White's most natural try.",
        4: "Black meets it with Kc7, taking the opposition exactly as planned. Kb5 tries the other side instead.",
        6: "Black meets that with Kb7, the same idea mirrored. Ka5 is White's last try on this side of the board.",
    },
    "kamsky-kramnik-2009": {
        2: "Black holds the draw here with careful king moves. Kd5 tries to make progress on the queenside.",
        4: "Black's king comes to e8, still guarding the queening square. Kd6 presses further, but the position is a known, tablebase-confirmed draw.",
        6: "Black's king retreats to d8, running out of squares. e7+ pushes the pawn to the seventh rank with check.",
        8: "Black is forced back to e8. Ke6 walks into the position's stalemate resource rather than making progress.",
    },
}

COACH_PROMPTS = {
    "canonical-kp-vs-k-attacker-to-move": {
        1: "Move your King forward.",
        3: "Step your King diagonally forward toward the gold squares.",
        5: "Move your King straight ahead onto the gold square.",
    },
}

COMPLETION_TEXT = {
    "canonical-kp-vs-k-attacker-to-move": "Notice how the Kings are now directly facing each other with exactly one empty square between them? This setup is called The Opposition. It operates on a \"whoever moves first loses\" rule. Since it is Black's turn to move, White has the opposition. Black will be forced to step aside, allowing your King to advance further and roll out the red carpet for your pawn.",
}


# Full lines from the source draft ran to checkmate/repetition (up to 28
# plies) -- teachable, but it would need ~110 individually fact-checked
# coach-text strings, far beyond every other line in this course (max 3
# plies) or in any other shipped course. Truncated to a verified PREFIX of
# the same oracle-checked sequence, stopping once the technique is secured
# (often exactly at a key square or the position the source's own
# "why_here" note describes) rather than played out to mate/repetition.
MAX_PLIES: dict[str, int] = {
    "canonical-kp-vs-k-attacker-to-move": 5,
    "canonical-kp-vs-k-defender-to-move": 5,
    "make-the-defending-king-yield": 6,
    "keep-the-king-in-front-before-pushing": 6,
    "ideal-setup-sixth-rank-white-to-move": 5,
    "knight-pawn-choose-the-winning-route": 5,
    "king-on-sixth-finish-knight-pawn-win": 6,
    "central-pawn-sixth-rank-white-to-move": 5,
    "central-pawn-sixth-rank-black-to-move": 6,
    "the-only-move-that-holds": 8,
    "diagonal-opposition-converts-to-direct": 8,
    "distant-opposition-punish-the-wrong-route": 7,
    "maroczy-marshall-1903": 7,
}


def build_entry(entry_id: str, level: int, fen: str, result: str, ucis: list[str], recolor: bool) -> dict[str, Any]:
    if entry_id in MAX_PLIES:
        ucis = ucis[: MAX_PLIES[entry_id]]
    if recolor:
        fen = recolor_fen(fen)
        ucis = [mirror_uci(u) for u in ucis]
        result = {"1-0": "0-1", "0-1": "1-0", "1/2-1/2": "1/2-1/2"}[result]
    board = chess.Board(fen)
    if not board.is_valid():
        raise RuntimeError(f"invalid start position in {entry_id}: {fen} ({board.status()})")
    if board.is_game_over():
        raise RuntimeError(f"start position already game over in {entry_id}")
    expected = RESULT_MAP[result]
    if expected == "loss":
        raise RuntimeError(f"{entry_id}: expectedResult 'loss' unsupported by schema, must recolor")
    root_cat = white_category(fen)
    if root_cat != expected:
        raise RuntimeError(f"wrong root result for {entry_id}: claimed {expected}, tablebase says {root_cat} (fen={fen})")

    steps: list[dict[str, Any]] = []
    per_ply_evidence: list[dict[str, Any]] = []
    for ply_index, uci in enumerate(ucis, start=1):
        move = chess.Move.from_uci(uci)
        if move not in board.legal_moves:
            raise RuntimeError(f"illegal move in {entry_id} ply {ply_index}: {uci} from {board.fen()}")
        fen_before = board.fen()
        if white_category(fen_before) != expected:
            raise RuntimeError(f"result drift before {entry_id} ply {ply_index}: {fen_before}")
        san = board.san(move)
        mover = "white" if board.turn == chess.WHITE else "black"
        after_category = move_category_after(fen_before, uci)
        if after_category != expected:
            raise RuntimeError(
                f"move {uci} ({san}) breaks declared result in {entry_id} ply {ply_index}: got {after_category}, expected {expected}"
            )
        is_unique = False
        if mover == "white":
            preserving = legal_moves_preserving(fen_before, expected)
            is_unique = preserving == [uci]
        board.push(move)
        step: dict[str, Any] = {
            "ply": ply_index, "mover": mover, "moveSan": san, "moveUci": uci,
            "fenBefore": fen_before, "fenAfter": board.fen(),
        }
        if mover == "white":
            step["alternatives"] = [a for a in all_moves_after(fen_before) if a["uci"] != uci]
            prose = COACH_TEXT.get(entry_id, {}).get(ply_index)
            if prose is None:
                raise RuntimeError(f"missing coach text for {entry_id} ply {ply_index}")
            claims_only_move = "only move" in prose.lower()
            if claims_only_move and not is_unique:
                raise RuntimeError(
                    f"{entry_id} ply {ply_index} coach text claims 'only move' for {san}, "
                    f"but the tablebase also allows {legal_moves_preserving(fen_before, expected)}"
                )
            coach_prompt = COACH_PROMPTS.get(entry_id, {}).get(ply_index)
            coach_text = prose.strip() if coach_prompt else f"{prose.strip()} Play {san}."
            limit = 70 if ply_index == 1 else 55
            if word_count(coach_text) > limit:
                raise RuntimeError(f"coach text exceeds {limit} words in {entry_id} ply {ply_index} ({word_count(coach_text)} words)")
            step["coachText"] = coach_text
            if coach_prompt:
                step["coachPrompt"] = coach_prompt
        steps.append(step)
        per_ply_evidence.append({
            "ply": ply_index, "mover": mover, "san": san, "onlyMovePreservingResult": is_unique,
            "alternativeCount": len(step.get("alternatives", [])),
        })

    return {
        "id": entry_id, "level": level, "startFen": fen, "sideToMove": "white" if chess.Board(fen).turn == chess.WHITE else "black",
        "expectedResult": expected, "steps": steps, "evidence": per_ply_evidence,
    }


def word_count(text: str) -> int:
    return len(text.strip().split())


def main() -> int:
    evidence_only = "--evidence-only" in sys.argv
    built: list[dict[str, Any]] = []
    seen: set[str] = set()
    for entry_id, level, fen, result, ucis, recolor in RAW_ENTRIES:
        if entry_id in seen:
            raise RuntimeError(f"duplicate id {entry_id}")
        seen.add(entry_id)
        built.append(build_entry(entry_id, level, fen, result, ucis, recolor))

    if evidence_only:
        for b in built:
            print(f"=== {b['id']} (level {b['level']}, {b['sideToMove']} to move, expects {b['expectedResult']}) ===")
            for e in b["evidence"]:
                flag = " ONLY-MOVE" if e["onlyMovePreservingResult"] else ""
                print(f"  ply{e['ply']} {e['mover']:5s} {e['san']:6s} alts={e['alternativeCount']}{flag}")
        return 0

    evidence_path = ROOT / "scratch" / "opposition-v3" / "structural-evidence.json"
    evidence_path.write_text(json.dumps(built, indent=1))

    level_counts: dict[int, int] = {}
    for b in built:
        level_counts[b["level"]] = level_counts.get(b["level"], 0) + 1
    if sorted(level_counts.keys()) != list(range(1, 7)):
        raise RuntimeError(f"expected levels 1..6, got {sorted(level_counts.keys())}")

    lines_out = []
    for entry_id, level, fen, result, ucis, recolor in RAW_ENTRIES:
        built_entry = next(b for b in built if b["id"] == entry_id)
        meta = METADATA[entry_id]
        mainline = [
            {k: v for k, v in step.items() if k not in ("checkpointId",)}
            for step in built_entry["steps"]
        ]
        line_out = {
            "id": entry_id,
            "name": meta["name"],
            "techniqueSummary": meta["techniqueSummary"],
            "distinctnessNote": meta["distinctnessNote"],
            "startFen": built_entry["startFen"],
            "sideToMove": built_entry["sideToMove"],
            "expectedResult": built_entry["expectedResult"],
            "mainLine": mainline,
            "planCheckpoints": [],
            "variants": [],
        }
        if entry_id in COMPLETION_TEXT:
            line_out["completionText"] = COMPLETION_TEXT[entry_id]
        lines_out.append(line_out)

    course = {
        "id": "opposition-key-squares",
        "trackId": "pawn-endgame-foundations",
        "title": "Opposition and Key Squares",
        "description": "The foundation of every pawn ending: reaching the right square with the right side to move.",
        "lines": lines_out,
    }

    COURSE_OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    COURSE_OUTPUT.write_text(json.dumps(course, indent=2, ensure_ascii=False) + "\n")
    print(f"Wrote {len(lines_out)} lines across {len(level_counts)} levels to {COURSE_OUTPUT}.")
    print(f"Structural evidence also written to {evidence_path}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
