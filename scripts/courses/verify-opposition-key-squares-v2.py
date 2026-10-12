#!/usr/bin/env python3
"""Build and verify the T006 rebuild of Opposition and Key Squares (v2, 10 levels).

Unlike the earlier `propose-opposition-key-squares-v2.py` (which used local Syzygy
tables), this script is required by the task brief to query the LIVE Lichess
tablebase HTTP endpoint (https://tablebase.lichess.ovh/standard?fen=<FEN>) for
every position and every "only move" claim, per AGENTS.md's oracle rule
(endgame outcomes come from the tablebase, not from the author's own chess
judgement). Results are cached locally (scratch/opposition-v2/tablebase-cache.json)
so re-runs do not re-hit the API, and a fixed delay is added between live
requests to stay polite to the shared service.

Fails closed: any illegal position, missing/errored tablebase response, result
drift, wrongly-claimed "only move", or coach-text contract violation raises and
aborts the whole build -- nothing partial is written.

Output goes to proposals/opposition-key-squares-v2.proposal.json. This script
NEVER writes to content/courses/ -- publishing is a separate, owner-approved step.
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
PROPOSAL_OUTPUT = ROOT / "proposals" / "opposition-key-squares-v2.proposal.json"
CACHE_PATH = ROOT / "scratch" / "opposition-v2" / "tablebase-cache.json"
TABLEBASE_URL = "https://tablebase.lichess.ovh/standard?fen="
# Politeness delay between *uncached* live HTTP requests to the shared Lichess
# tablebase service. Not a chess-content threshold, but per AGENTS.md's
# "no hidden thresholds" rule it still lives in config/thresholds.yaml rather
# than being buried here.
_thresholds = yaml.safe_load((ROOT / "config" / "thresholds.yaml").read_text())
REQUEST_DELAY_SECONDS = float(_thresholds["live_tablebase_request_delay_seconds"])

_cache: dict[str, Any] | None = None


def _load_cache() -> dict[str, Any]:
    global _cache
    if _cache is None:
        if CACHE_PATH.exists():
            _cache = json.loads(CACHE_PATH.read_text())
        else:
            _cache = {}
    return _cache


def _save_cache() -> None:
    CACHE_PATH.parent.mkdir(parents=True, exist_ok=True)
    CACHE_PATH.write_text(json.dumps(_cache, indent=1))


def tablebase_query(fen: str) -> dict[str, Any]:
    """Query the live Lichess tablebase endpoint, cached to a local JSON file.

    Fails closed: a non-zero curl exit or non-JSON body raises, it is never
    treated as "no result" / skipped.
    """
    cache = _load_cache()
    if fen in cache:
        return cache[fen]
    url = TABLEBASE_URL + fen.replace(" ", "%20")
    result = subprocess.run(
        ["curl", "-s", "--fail", "--max-time", "15", url],
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        raise RuntimeError(
            f"live tablebase query failed (curl rc={result.returncode}) for fen={fen!r}: {result.stderr}"
        )
    data = json.loads(result.stdout)
    cache[fen] = data
    time.sleep(REQUEST_DELAY_SECONDS)
    _save_cache()
    return data


def white_category(fen: str) -> str:
    """win / draw / loss from White's perspective for the position at `fen`."""
    data = tablebase_query(fen)
    category = data["category"]
    board = chess.Board(fen)
    if board.turn == chess.WHITE:
        return category
    return {"win": "loss", "loss": "win", "draw": "draw", "cursed-win": "draw", "blessed-loss": "draw"}.get(
        category, category
    )


def move_category_after(fen: str, uci: str) -> str:
    """White's result category in the position reached by playing `uci` from `fen`."""
    data = tablebase_query(fen)
    for m in data["moves"]:
        if m["uci"] == uci:
            after_category = m["category"]
            # `after_category` is reported from the perspective of whoever is to
            # move in the *resulting* position (i.e. the opponent of whoever just
            # moved). Convert to White's perspective for the resulting position.
            board = chess.Board(fen)
            mover_is_white = board.turn == chess.WHITE
            opponent_to_move_is_white = not mover_is_white
            if opponent_to_move_is_white:
                return {"win": "win", "loss": "loss", "draw": "draw", "cursed-win": "draw", "blessed-loss": "draw"}.get(
                    after_category, after_category
                )
            return {"win": "loss", "loss": "win", "draw": "draw", "cursed-win": "draw", "blessed-loss": "draw"}.get(
                after_category, after_category
            )
    raise RuntimeError(f"move {uci} not found in tablebase move list for fen={fen!r}")


def legal_moves_preserving(fen: str, expected: str) -> list[str]:
    board = chess.Board(fen)
    preserving = []
    for move in board.legal_moves:
        if move_category_after(fen, move.uci()) == expected:
            preserving.append(move.uci())
    return preserving


# ---------------------------------------------------------------------------
# Course content
# ---------------------------------------------------------------------------
# Each lesson: id, name, techniqueSummary, distinctnessNote, startFen,
# expectedResult (White's result for the whole line), plies (ordered list of
# UCI moves for both colours), coachText (dict: ply-index (1-based) -> prose,
# WITHOUT the trailing "Play <SAN>." -- the script appends that after computing
# the real SAN so it always matches exactly), unique (set of ply indices where
# the played White move is claimed to be the only move preserving the result --
# verified against every legal alternative), altChecks (extra oracle assertions
# for alternative-move cautions mentioned in the prose but not part of the
# played line).

LESSON_LEVEL: dict[str, int] = {}

LESSONS: list[dict[str, Any]] = [
    # ---------------- LEVEL 1 ----------------
    {
        "id": "walk-to-the-key-square-direct",
        "level": 1,
        "name": "Level 1 — Walk to the Key Square",
        "techniqueSummary": "Recognise the pawn's key squares and walk the king onto one of them.",
        "distinctnessNote": "The defending king is far away; the attacker just needs to recognise and reach a key square, no opposition required.",
        "startFen": "4k3/8/8/3K4/4P3/8/8/8 w - - 0 1",
        "expectedResult": "win",
        "plies": ["d5d6"],
        "unique": set(),
        "coachText": {
            1: (
                "Welcome to Opposition and Key Squares. Key squares tell you WHERE your king must go; "
                "opposition tells you HOW to get there. This pawn's key squares are d6, e6 and f6 — reach "
                "one and it queens no matter what Black does. Black is too far away to stop you. Always "
                "start by asking: can my king reach a key square?"
            ),
        },
        "altChecks": [],
    },
    {
        "id": "walk-to-the-key-square-dont-push-early",
        "level": 1,
        "name": "Level 1 — Don't Push Too Soon",
        "techniqueSummary": "Walk toward a key square instead of pushing the pawn, which lets the defender blockade.",
        "distinctnessNote": "A pawn push looks natural here but throws the win away; only the king walk keeps it.",
        "startFen": "8/8/4k3/8/3K4/4P3/8/8 w - - 0 1",
        "expectedResult": "win",
        "plies": ["d4e4", "e6d6", "e4f5"],
        "unique": {1},
        "coachText": {
            1: (
                "This pawn's key squares are d5, e5 and f5. Pushing e4 right now lets Black meet it with "
                "Ke5 and hold a draw — the pawn's own advance can block your own king's path. Ke4 is the "
                "only move that keeps the win: it heads toward the key squares first."
            ),
            3: (
                "Black's king slides to d6 to guard the left side, so the right side is now open. Kf5 reaches "
                "a key square, and from there the pawn queens with your king's support no matter what Black tries."
            ),
        },
        "altChecks": [
            {"fen": "8/8/4k3/8/3K4/4P3/8/8 w - - 0 1", "uci": "e3e4", "expected": "draw"},
        ],
    },
    # ---------------- LEVEL 2 ----------------
    {
        "id": "king-leads-pawn-follows-in-front",
        "level": 2,
        "name": "Level 2 — Already in Front",
        "techniqueSummary": "A king already standing directly in front of its own pawn wins regardless of who is to move.",
        "distinctnessNote": "Demonstrates the classic 'king in front on the 6th rank' pattern that anchors the rest of the level.",
        "startFen": "4k3/8/3K4/3P4/8/8/8/8 w - - 0 1",
        "expectedResult": "win",
        "plies": ["d6c7", "e8e7", "c7c6"],
        "unique": set(),
        "coachText": {
            1: (
                "Once your king stands directly in front of its own pawn on the 6th rank, the position wins "
                "no matter whose move it is — that square is worth more than a tempo. Kc7 steps toward the "
                "queening square while keeping that control."
            ),
            3: (
                "Black's king tries to get back in front of the pawn from e7. Kc6 keeps clearing the path; "
                "the pawn can now walk home with the king escorting it the rest of the way."
            ),
        },
        "altChecks": [],
    },
    {
        "id": "king-leads-pawn-follows-dont-push-early",
        "level": 2,
        "name": "Level 2 — Bring the King First",
        "techniqueSummary": "Send the king to a key square before pushing; pushing first throws the win away.",
        "distinctnessNote": "The tempting immediate pawn push draws; only walking the king to the key square wins.",
        "startFen": "4k3/8/8/1K1P4/8/8/8/8 w - - 0 1",
        "expectedResult": "win",
        "plies": ["b5c6", "e8d8", "c6d6"],
        "unique": {1, 3},
        "coachText": {
            1: (
                "This pawn's key squares are c6, d6, e6 (one rank ahead) and c7, d7, e7 (two ranks ahead). "
                "Pushing d6 right now only draws — the pawn gets no support. Kc6 is the only move that wins: "
                "the king leads, the pawn follows."
            ),
            3: (
                "Black's king rushes back to d8 to block the file. Kd6 is again the only winning move — it "
                "takes the key square directly in front of the pawn, the same pattern from the first Level 2 line."
            ),
        },
        "altChecks": [
            {"fen": "4k3/8/8/1K1P4/8/8/8/8 w - - 0 1", "uci": "d5d6", "expected": "draw"},
        ],
    },
    # ---------------- LEVEL 3 ----------------
    {
        "id": "take-direct-opposition-and-route",
        "level": 3,
        "name": "Level 3 — Take Direct Opposition",
        "techniqueSummary": "Take direct opposition to force the defender aside, then walk the freed route to a key square.",
        "distinctnessNote": "A textbook direct-opposition decision (only move) followed by the forced march to a key square.",
        "startFen": "8/8/3k4/8/8/2P1K3/8/8 w - - 0 1",
        "expectedResult": "win",
        "plies": ["e3d4", "d6c6", "d4c4", "c6d6", "c4b5"],
        "unique": {1},
        "coachText": {
            1: (
                "This pawn's key squares (b5, c5, d5) are still two moves away, and Black's king sits right in "
                "the way. Kd4 takes direct opposition — one square between the kings, Black to move — and "
                "every other legal move lets Black take it instead. Play for the opposition first when the "
                "direct route is blocked."
            ),
            3: (
                "Black steps sideways to c6 rather than retreat, still trying to guard the key squares. Kc4 "
                "keeps pressing forward on the same side, closing off Black's options one at a time."
            ),
            5: (
                "Black tries d6 to cover the centre again, but the queenside is now undefended. Kb5 reaches a "
                "key square — from here the pawn queens with king support, whatever Black plays."
            ),
        },
        "altChecks": [],
    },
    {
        "id": "take-direct-opposition-immediate-key-square",
        "level": 3,
        "name": "Level 3 — Opposition That Lands on the Square",
        "techniqueSummary": "A single move that both takes direct opposition and lands on a key square at once.",
        "distinctnessNote": "Short reinforcement: opposition and key-square arrival coincide in one move here.",
        "startFen": "3k4/8/8/8/2K5/3P4/8/8 w - - 0 1",
        "expectedResult": "win",
        "plies": ["c4d5"],
        "unique": set(),
        "coachText": {
            1: (
                "This pawn's key squares are c5, d5 and e5. Kd5 does two things at once: it lands on a key "
                "square, and it takes direct opposition against Black's king on d7 — one square between them, "
                "Black to move. Black is lost from here no matter what."
            ),
        },
        "altChecks": [],
    },
    # ---------------- LEVEL 4 ----------------
    {
        "id": "key-squares-first-the-opposition-trap",
        "level": 4,
        "name": "Level 4 — Don't Reach for Opposition Out of Habit",
        "techniqueSummary": "A direct route to the far-side key square wins outright; the tempting central/opposition-style move only draws.",
        "distinctnessNote": "Demonstrates that taking the 'obvious' opposition-style move can waste a win that a direct key-square walk keeps.",
        "startFen": "8/8/4k3/2P5/1K6/8/8/8 w - - 0 1",
        "expectedResult": "win",
        "plies": ["b4b5", "e6d7", "b5b6"],
        "unique": {3},
        "coachText": {
            1: (
                "Always ask the Level 1 question first: can my king reach a key square directly? This pawn's "
                "key squares are b6, c6 and d6. Kc4, the move that looks like it's heading for the action and "
                "opposition, only draws. Kb5 wins — it beelines for the open key square on the far side."
            ),
            3: (
                "Black's king rushes back to d7 to defend, but it's too late for the queenside. Kb6 is now "
                "the only move that keeps the win — it lands on the key square before Black can cover it."
            ),
        },
        "altChecks": [
            {"fen": "8/8/4k3/2P5/1K6/8/8/8 w - - 0 1", "uci": "b4c4", "expected": "draw"},
        ],
    },
    {
        "id": "key-squares-first-opposition-required",
        "level": 4,
        "name": "Level 4 — When Opposition Really Is Needed",
        "techniqueSummary": "No side route exists here, so the direct-opposition move is the only way to keep the win.",
        "distinctnessNote": "The counterpart trap: here there is no shortcut, so the Level 3 technique is genuinely required.",
        "startFen": "8/8/5k2/8/8/4KP2/8/8 w - - 0 1",
        "expectedResult": "win",
        "plies": ["e3f4", "f6g6", "f4e5"],
        "unique": {1},
        "coachText": {
            1: (
                "Check the Level 1 question first: is there a free walk to a key square (e5, f5, g5)? Black's "
                "king blocks every direct route, so this time opposition is genuinely required. Kf4 is the "
                "only move that keeps the win, taking direct opposition on the f-file."
            ),
            3: (
                "Black slides to g6, still trying to hold a key square. Ke5 lands on one anyway — the king "
                "had the opposition, so Black couldn't cover everything at once."
            ),
        },
        "altChecks": [],
    },
    # ---------------- LEVEL 5 ----------------
    {
        "id": "distant-opposition-even-to-odd",
        "level": 5,
        "name": "Level 5 — Grab the Distant Opposition",
        "techniqueSummary": "Count the squares between the kings and move to leave an odd number with the defender to move.",
        "distinctnessNote": "A 4-square gap converted to 3, then mirrored down the file into direct opposition on a key square.",
        "startFen": "3k4/8/8/8/8/2PK4/8/8 w - - 0 1",
        "expectedResult": "win",
        "plies": ["d3d4", "d8d7", "d4d5"],
        "unique": set(),
        "coachText": {
            1: (
                "Count the squares between the kings: d4, d5, d6, d7 — four, an even number, with you to "
                "move. Kd4 leaves three squares between the kings and hands Black the move, so Black lacks "
                "the distant opposition. Keep the same file as Black approaches."
            ),
            3: (
                "Black closes the distance to d7, keeping the file. Kd5 mirrors that approach and converts "
                "the distant opposition into direct opposition — one square between the kings, Black to "
                "move — while also landing on this pawn's key square d5."
            ),
        },
        "altChecks": [
            {"fen": "3k4/8/8/8/8/2PK4/8/8 w - - 0 1", "uci": "d3d2", "expected": "draw"},
        ],
    },
    {
        "id": "distant-opposition-long-approach",
        "level": 5,
        "name": "Level 5 — Hold It All the Way In",
        "techniqueSummary": "Keep the distant opposition move after move as the kings close the gap, until it becomes direct.",
        "distinctnessNote": "A longer approach (starting six squares apart) to show the mirroring technique repeated, not just used once.",
        "startFen": "4k3/8/8/8/8/8/5P2/4K3 w - - 0 1",
        "expectedResult": "win",
        "plies": ["e1e2", "e8e7", "e2e3", "e7e6", "e3e4"],
        "unique": set(),
        "coachText": {
            1: (
                "Six squares separate the kings — even, with you to move. Ke2 leaves five, an odd number, "
                "with Black to move, so Black lacks the distant opposition. Keep matching Black's file as the "
                "kings come together."
            ),
            3: (
                "Black steps in to e7. Ke3 mirrors it, keeping an odd gap (three squares) with Black to move "
                "again — same idea, closer in."
            ),
            5: (
                "Black closes further to e6, gap now even. Ke4 restores the odd gap at the closest range: one "
                "square between the kings, Black to move — direct opposition — and it lands on this pawn's "
                "key square e4 at the same time."
            ),
        },
        "altChecks": [],
    },
    # ---------------- LEVEL 6 ----------------
    {
        "id": "diagonal-opposition-queenside",
        "level": 6,
        "name": "Level 6 — Diagonal Opposition",
        "techniqueSummary": "Convert a diagonal one-square gap into progress toward the pawn, the same 'who must move' logic as Level 3.",
        "distinctnessNote": "Kings start on a diagonal (b6-c7-d8) with an odd gap; the winning move steps off the diagonal onto a key square.",
        "startFen": "3k4/8/1K6/3P4/8/8/8/8 w - - 0 1",
        "expectedResult": "win",
        "plies": ["b6c6", "d8e7", "d5d6"],
        "unique": {1},
        "coachText": {
            1: (
                "The kings sit on a diagonal, b6 and d8, with one square (c7) between them — the same "
                "'who must move' idea as direct opposition, just on a slant. Kc6 is the only move that keeps "
                "the win: it heads for this pawn's key square (c6, d6 or e6) and Black must give way."
            ),
            3: (
                "Black steps to e7 to contest the centre. d6+ pushes with check — your king already covers "
                "the squares around the pawn, so the push is safe and decisive now."
            ),
        },
        "altChecks": [],
    },
    {
        "id": "diagonal-opposition-kingside",
        "level": 6,
        "name": "Level 6 — Diagonal Opposition, Other Side",
        "techniqueSummary": "The same diagonal idea mirrored to the kingside, so the pattern isn't tied to one part of the board.",
        "distinctnessNote": "Same mechanism as the first Level 6 line, mirrored to the kingside files to show it isn't file-specific.",
        "startFen": "4k3/8/6K1/4P3/8/8/8/8 w - - 0 1",
        "expectedResult": "win",
        "plies": ["g6f6", "e8d7", "e5e6"],
        "unique": {1},
        "coachText": {
            1: (
                "Same idea as the last line, mirrored: the kings are on a diagonal (f6-e7-d8-ish here, g6 and "
                "e8) with an odd gap. Kf6 is the only move that keeps the win, heading for this pawn's key "
                "squares (e6, f6 or g6)."
            ),
            3: (
                "Black tries Kd7, reaching for the queenside. e6+ pushes with check — your king already "
                "controls the squares in front of the pawn, so this is completely safe."
            ),
        },
        "altChecks": [],
    },
    # ---------------- LEVEL 7 ----------------
    {
        "id": "spend-the-pawn-tempo-core",
        "level": 7,
        "name": "Level 7 — Spend the Spare Tempo",
        "techniqueSummary": "A pawn move passes the turn without moving either king, regaining the opposition.",
        "distinctnessNote": "The core zugzwang case: every king move draws, only the pawn tempo wins.",
        "startFen": "8/8/3K4/8/3kP3/8/8/8 w - - 0 1",
        "expectedResult": "win",
        "plies": ["e4e5"],
        "unique": {1},
        "coachText": {
            1: (
                "The kings already face off on the d-file, but it's your move — normally bad news, since "
                "moving the king would hand Black the opposition. e5 is a pass: it changes whose move it is "
                "without moving either king. Every king move draws; e5 is the only move that wins."
            ),
        },
        "altChecks": [],
    },
    {
        "id": "spend-the-pawn-tempo-too-early",
        "level": 7,
        "name": "Level 7 — Don't Spend It All at Once",
        "techniqueSummary": "Using the full two-square pawn advance now wastes the reserve tempo; a single step (or the king) keeps it in hand.",
        "distinctnessNote": "The pawn still has its two-square option; using both squares immediately throws the tempo away before it's needed.",
        "startFen": "3k4/8/8/3K4/8/8/4P3/8 w - - 0 1",
        "expectedResult": "win",
        "plies": ["d5d6", "d8c8", "d6c6"],
        "unique": set(),
        "coachText": {
            1: (
                "e4, the two-square pawn advance, spends your whole reserve tempo right now, before you "
                "actually need it — that specific move draws. Kd6 just walks forward instead and keeps "
                "winning; save the pawn move for when the kings are deadlocked."
            ),
            3: (
                "Black tries Kc8, the most stubborn retreat. Kc6 keeps closing in — Black is out of useful "
                "squares."
            ),
        },
        "altChecks": [
            {"fen": "3k4/8/8/3K4/8/8/4P3/8 w - - 0 1", "uci": "e2e4", "expected": "draw"},
        ],
    },
    {
        "id": "spend-the-pawn-tempo-check-mistake",
        "level": 7,
        "name": "Level 7 — A Check Can Be a Mistake",
        "techniqueSummary": "Pushing with check looks forcing but drives the defender to the square that blocks; a quiet move to a key square wins instead.",
        "distinctnessNote": "The check push is legal and tempting but concedes the draw; only the quiet king move to a key square wins.",
        "startFen": "8/2k5/8/3PK3/8/8/8/8 w - - 0 1",
        "expectedResult": "win",
        "plies": ["e5e6", "c7d8", "e6d6"],
        "unique": {1, 3},
        "coachText": {
            1: (
                "d6+ looks forcing — check! — but it only draws: Black's king is simply driven to the square "
                "that blocks the pawn again. Ke6 is the only move that wins; it's quiet, but it takes this "
                "pawn's key square e6 instead of pushing prematurely with check."
            ),
            3: (
                "Black's most stubborn try is Kd8, still guarding the queening square. Kd6 is again the only "
                "winning move, taking the key square directly in front of the pawn — Black is out of options."
            ),
        },
        "altChecks": [
            {"fen": "8/2k5/8/3PK3/8/8/8/8 w - - 0 1", "uci": "d5d6", "expected": "draw"},
        ],
    },
    # ---------------- LEVEL 8 ----------------
    {
        "id": "defend-from-in-front-retreat-straight",
        "level": 8,
        "name": "Level 8 — Defend From In Front",
        "techniqueSummary": "Stay directly in front of the pawn and retreat straight back, not sideways, whenever the attacker approaches.",
        "distinctnessNote": "The core defensive drill: sidestepping loses, only the straight retreat holds the draw.",
        "startFen": "8/8/8/8/4k3/4p3/8/4K3 w - - 0 1",
        "expectedResult": "draw",
        "plies": ["e1e2", "e4d4", "e2e1"],
        "unique": {1, 3},
        "coachText": {
            1: (
                "Now you're defending: keep Black's king off d6, e6 and f6 — this pawn's key squares — by "
                "staying directly in front of it. Ke2 is the only move that draws; stepping wide loses. You "
                "want the opposition here just as much as the attacker did in earlier levels."
            ),
            3: (
                "Black tries Kd4, stepping sideways to work around you. Ke1 retreats straight back rather than "
                "following sideways — the only drawing move. Straight retreats keep the opposition in hand; "
                "sidesteps give it away."
            ),
        },
        "altChecks": [],
    },
    {
        "id": "defend-from-in-front-stalemate",
        "level": 8,
        "name": "Level 8 — The Draw Ends in Stalemate",
        "techniqueSummary": "Correct defence can end the whole game in stalemate once the attacker runs out of useful tries.",
        "distinctnessNote": "Same defensive idea, carried through to its natural stalemate finish so the student sees how the draw actually ends.",
        "startFen": "8/8/8/8/8/1k6/2p5/3K4 w - - 0 1",
        "expectedResult": "draw",
        "plies": ["d1c1", "b3c3"],
        "unique": {1},
        "coachText": {
            1: (
                "Black's pawn is already giving check from c2. Kc1 is the only legal reply that holds the "
                "draw — it keeps the king right next to the pawn's queening square, c1 and c2, which Black "
                "cannot dislodge you from."
            ),
        },
        "altChecks": [],
    },
    # ---------------- LEVEL 9 ----------------
    {
        "id": "blocked-pawns-race-and-win",
        "level": 9,
        "name": "Level 9 — Race for the Key Square",
        "techniqueSummary": "With blocked pawns, the king that reaches the square next to the opponent's pawn first simply wins it.",
        "distinctnessNote": "A wide head start: White's king is close enough to capture the blocked pawn outright before Black arrives.",
        "startFen": "k7/8/8/3p4/2KP4/8/8/8 w - - 0 1",
        "expectedResult": "win",
        "plies": ["c4d5"],
        "unique": set(),
        "coachText": {
            1: (
                "Both pawns are blocked on the d-file and can't move. To win Black's pawn, the king needs a "
                "square that attacks it — c5 or e5 for this one. Your king is already on c4, one step away, "
                "and Black's king is all the way on a8. Kxd5 simply takes it; being first matters more than "
                "being close."
            ),
        },
        "altChecks": [],
    },
    {
        "id": "blocked-pawns-defend-with-opposition",
        "level": 9,
        "name": "Level 9 — Defend the Blocked Pawn",
        "techniqueSummary": "When the roles reverse, hold the blockade with the same precise, opposition-based retreats from Level 8.",
        "distinctnessNote": "The defensive mirror of the first Level 9 line: the student must hold, not win, using exact retreats.",
        "startFen": "8/8/8/3p4/2kP4/4K3/8/8 w - - 0 1",
        "expectedResult": "draw",
        "plies": ["e3e2", "c4d4", "e2d2"],
        "unique": {1, 3},
        "coachText": {
            1: (
                "Black's king is attacking your blocked d4 pawn from c4. Ke2 is the only move that draws — "
                "every other try loses the pawn under worse terms and eventually the game."
            ),
            3: (
                "Black just captures on d4. Kd2 is the only drawing move: it takes direct opposition against "
                "Black's king and blockades Black's own remaining pawn on d5, the exact idea from Level 3."
            ),
        },
        "altChecks": [],
    },
    # ---------------- LEVEL 10 ----------------
    {
        "id": "final-test-distant-opposition-win",
        "level": 10,
        "name": "Level 10 — Final Test: Win or Draw? (1)",
        "techniqueSummary": "Verdict-first final test built on Level 5's distant-opposition technique.",
        "distinctnessNote": "Reuses the Level 5 mechanism on fresh squares as a graded, verdict-first review position.",
        "startFen": "4k3/8/8/8/8/3PK3/8/8 w - - 0 1",
        "expectedResult": "win",
        "plies": ["e3e4", "e8d7", "e4d5"],
        "unique": set(),
        "coachText": {
            1: (
                "White wins. The kings are four squares apart on the e-file — even, with White to move — "
                "so White can grab the distant opposition, the Level 5 idea. Ke4 leaves three squares with "
                "Black to move."
            ),
            3: (
                "Black tries Kd7. Kd5 mirrors it into direct opposition and lands on this pawn's key square "
                "d5 at the same time — Level 3 and Level 5 in one move."
            ),
        },
        "altChecks": [],
    },
    {
        "id": "final-test-defend-in-front-draw",
        "level": 10,
        "name": "Level 10 — Final Test: Win or Draw? (2)",
        "techniqueSummary": "Verdict-first final test built on Level 8's defend-from-in-front technique.",
        "distinctnessNote": "Reuses the Level 8 mechanism on fresh squares as a graded, verdict-first review position.",
        "startFen": "8/8/8/8/5k2/5p2/8/5K2 w - - 0 1",
        "expectedResult": "draw",
        "plies": ["f1f2", "f4e4", "f2f1"],
        "unique": {1, 3},
        "coachText": {
            1: (
                "Draw. White is defending, not attacking: staying in front of the pawn and taking the "
                "opposition holds, the Level 8 idea. Kf2 is the only move that draws."
            ),
            3: (
                "Black tries Ke4, stepping sideways to go around. Kf1 retreats straight back rather than "
                "following — again the only drawing move, same rule as Level 8: retreat straight, never "
                "sideways."
            ),
        },
        "altChecks": [],
    },
    {
        "id": "final-test-blocked-pawn-win",
        "level": 10,
        "name": "Level 10 — Final Test: Win or Draw? (3)",
        "techniqueSummary": "Verdict-first final test built on Level 9's blocked-pawn race.",
        "distinctnessNote": "Reuses the Level 9 mechanism on fresh squares as a graded, verdict-first review position.",
        "startFen": "7k/8/8/2p5/1KP5/8/8/8 w - - 0 1",
        "expectedResult": "win",
        "plies": ["b4c5"],
        "unique": set(),
        "coachText": {
            1: (
                "White wins. The pawns are blocked on the c-file and Black's king is stuck in the corner on "
                "h8, the Level 9 idea: being first to the pawn beats being close to it. Kxc5 just takes it."
            ),
        },
        "altChecks": [],
    },
]


def word_count(text: str) -> int:
    return len(text.strip().split())


def build_lesson(lesson: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]]:
    board = chess.Board(lesson["startFen"])
    if not board.is_valid():
        raise RuntimeError(f"invalid start position in {lesson['id']}: {board.fen()}")
    if board.is_game_over():
        raise RuntimeError(f"start position is already game over in {lesson['id']}")

    expected = lesson["expectedResult"]
    if white_category(board.fen()) != expected:
        raise RuntimeError(
            f"wrong root result for {lesson['id']}: expected {expected}, "
            f"tablebase says {white_category(board.fen())}"
        )

    steps: list[dict[str, Any]] = []
    evidence: dict[str, Any] = {"id": lesson["id"], "level": lesson["level"], "plies": []}

    for ply_index, uci in enumerate(lesson["plies"], start=1):
        move = chess.Move.from_uci(uci)
        if move not in board.legal_moves:
            raise RuntimeError(f"illegal move in {lesson['id']} ply {ply_index}: {uci} from {board.fen()}")

        fen_before = board.fen()
        # Result must still be the declared one immediately before this ply.
        if white_category(fen_before) != expected:
            raise RuntimeError(f"result drift before {lesson['id']} ply {ply_index}: {fen_before}")

        san = board.san(move)
        mover = "white" if board.turn == chess.WHITE else "black"
        after_category = move_category_after(fen_before, uci)
        if after_category != expected:
            raise RuntimeError(
                f"move {uci} ({san}) breaks the declared result in {lesson['id']} ply {ply_index}: "
                f"got {after_category}, expected {expected}"
            )

        if mover == "white" and ply_index in lesson["unique"]:
            preserving = legal_moves_preserving(fen_before, expected)
            if preserving != [uci]:
                raise RuntimeError(
                    f"{lesson['id']} ply {ply_index} claims {uci} is the only move preserving {expected}, "
                    f"but the tablebase also allows {[m for m in preserving if m != uci]}"
                )

        board.push(move)
        step: dict[str, Any] = {
            "ply": ply_index,
            "mover": mover,
            "moveSan": san,
            "moveUci": uci,
            "fenBefore": fen_before,
            "fenAfter": board.fen(),
        }
        if mover == "white":
            prose = lesson["coachText"].get(ply_index)
            if prose is None:
                raise RuntimeError(f"missing coach text for {lesson['id']} ply {ply_index}")
            coach_text = f"{prose.strip()} Play {san}."
            limit = 70 if ply_index == 1 else 55
            if word_count(coach_text) > limit:
                raise RuntimeError(
                    f"coach text exceeds {limit} words in {lesson['id']} ply {ply_index} "
                    f"({word_count(coach_text)} words)"
                )
            step["coachText"] = coach_text
        steps.append(step)
        evidence["plies"].append(
            {
                "ply": ply_index,
                "mover": mover,
                "moveSan": san,
                "claimedUnique": ply_index in lesson["unique"] if mover == "white" else False,
                "resultAfter": after_category,
            }
        )

    for check in lesson["altChecks"]:
        actual = move_category_after(check["fen"], check["uci"])
        if actual != check["expected"]:
            raise RuntimeError(
                f"alt-move check failed for {lesson['id']}: {check['uci']} from {check['fen']} "
                f"is {actual}, expected {check['expected']} (coach text references this claim)"
            )
    evidence["altChecksPassed"] = len(lesson["altChecks"])

    line = {
        "id": lesson["id"],
        "name": lesson["name"],
        "techniqueSummary": lesson["techniqueSummary"],
        "distinctnessNote": lesson["distinctnessNote"],
        "startFen": lesson["startFen"],
        "sideToMove": "white",
        "expectedResult": expected,
        "mainLine": steps,
        "planCheckpoints": [],
        "variants": [],
    }
    return line, evidence


def main() -> int:
    lines: list[dict[str, Any]] = []
    evidence_all: list[dict[str, Any]] = []
    seen_ids: set[str] = set()
    level_counts: dict[int, int] = {}

    for lesson in LESSONS:
        if lesson["id"] in seen_ids:
            raise RuntimeError(f"duplicate lesson id: {lesson['id']}")
        seen_ids.add(lesson["id"])
        level_counts[lesson["level"]] = level_counts.get(lesson["level"], 0) + 1
        line, evidence = build_lesson(lesson)
        lines.append(line)
        evidence_all.append(evidence)

    if sorted(level_counts.keys()) != list(range(1, 11)):
        raise RuntimeError(f"expected levels 1..10, got {sorted(level_counts.keys())}")
    for level, count in sorted(level_counts.items()):
        if not (2 <= count <= 3):
            raise RuntimeError(f"level {level} has {count} lines, expected 2 or 3")

    total_lines = len(lines)
    if not (20 <= total_lines <= 27):
        raise RuntimeError(f"total line count {total_lines} outside the expected 20-27 range")

    # No rook pawns anywhere (scope rule): scan every FEN in the built course.
    for line in lines:
        for fen in [line["startFen"]] + [s["fenBefore"] for s in line["mainLine"]] + [s["fenAfter"] for s in line["mainLine"]]:
            board = chess.Board(fen)
            for square, piece in board.piece_map().items():
                if piece.piece_type == chess.PAWN:
                    file_index = chess.square_file(square)
                    if file_index in (0, 7):  # a-file or h-file
                        raise RuntimeError(f"rook pawn found in {line['id']}: {fen}")

    course = {
        "id": "opposition-key-squares",
        "trackId": "pawn-endgame-foundations",
        "title": "Opposition and Key Squares",
        "description": "The foundation of every pawn ending: reaching the right square with the right side to move.",
        "lines": lines,
    }

    PROPOSAL_OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    PROPOSAL_OUTPUT.write_text(json.dumps(course, indent=2, ensure_ascii=False) + "\n")

    summary = {
        "totalLines": total_lines,
        "levelCounts": {str(k): v for k, v in sorted(level_counts.items())},
        "lines": evidence_all,
    }
    print(json.dumps(summary, indent=2))
    print(f"wrote {PROPOSAL_OUTPUT.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
