#!/usr/bin/env python3
"""
generate_greek_gift.py
Generates Greek Gift drill content (Levels 1–4) for ConvertChess.

USAGE:
    python scripts/generate_greek_gift.py \\
        [--csv lichess_db_puzzle.csv.zst] \\
        [--per-level 5] \\
        [--out-dir src/lib/data/drills]

    Set ANTHROPIC_API_KEY in your environment before running.

SETUP:
    pip install python-chess anthropic zstandard
"""

# ── PLAN ──────────────────────────────────────────────────────────────────────
#
# CSV FORMAT (Lichess puzzle DB):
#   col 0  PuzzleId
#   col 1  FEN           position BEFORE the opponent's last move
#   col 2  Moves         moves[0] = opponent's setup move (UCI)
#                        moves[1..] = solution moves (player, opp, player, …)
#   col 3  Rating
#   col 4  RatingDeviation
#   col 5  Popularity
#   col 6  NbPlays
#   col 7  Themes        space-separated Lichess theme tags
#
# STEP 1  Stream the CSV.  Apply moves[0] to get the actual puzzle FEN and
#         determine orientation.  Convert the solution sequence to SAN.
#         Filter candidates into per-level buckets based on:
#           Level 1 — Bxh7+/Bxh2+ first move, Black accepts (Kxh7/Kxh2),
#                     800–1200, ≥8 pieces, ≥5 UCI moves
#           Level 2 — Bxh7+/Bxh2+ first move, Black declines (Kh8/Kh1),
#                     900–1300, ≥8 pieces, ≥7 UCI moves
#           Level 3 — Bxh7+/Bxh2+ first move, any response,
#                     1100–1400, ≥8 pieces, ≥7 UCI moves
#           Level 4 — Bxh7+/Bxh2+ first move, any response,
#                     1300–1600, ≥8 pieces, ≥5 UCI moves
#
# STEP 2  For each level, shuffle candidates and call Claude Haiku per position
#         to generate a complete drill JSON (name, concept, failMessage,
#         arrows, squares, steps with coaching text).
#         Validate JSON; retry once on failure.
#
# STEP 3  Write one TypeScript file per level:
#           src/lib/data/drills/greekGiftL{N}.ts
#         Print a summary showing drills generated per level.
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
from pathlib import Path
from typing import Optional

import chess
import anthropic


# ── Constants ─────────────────────────────────────────────────────────────────

CLAUDE_MODEL  = "claude-haiku-4-5-20251001"
CLAUDE_TOKENS = 800

# Example drill shown in every Claude prompt as a quality reference
EXAMPLE_DRILL = {
    "id": "gg-l1-ch1",
    "name": "The Classic Gift",
    "failMessage": "Bishop takes on h7 with check — the king is forced out and the mating attack begins.",
    "orientation": "white",
    "fen": "r1bq1rk1/ppp2ppp/2n1p3/3pN3/1b1P4/2NBB3/PPP2PPP/R2QK2R w KQ - 0 8",
    "concept": (
        "**The Greek Gift** is a bishop sacrifice on h7 that rips open the king's pawn shield. "
        "The king is dragged out into the open — and your pieces are already waiting.\n\n"
        "Knight jumps in with check. Queen joins the hunt. Game over."
    ),
    "arrows": [
        {"orig": "e3", "dest": "h7", "brush": "g"},
    ],
    "squares": [],
    "steps": [
        {
            "move": "Bxh7+",
            "text": "Bishop takes on h7. Check. The pawn shield is gone — king has to move.",
        },
        {"move": "Kxh7", "auto": True},
        {
            "move": "Ng5+",
            "text": "Knight jumps in with check. The king retreats — and now the queen arrives.",
        },
        {"move": "Kg8", "auto": True},
        {
            "move": "Qh5",
            "text": "Queen to h5. Mate on h7 is coming. That's the Greek Gift.",
        },
    ],
}

# Per-level configuration
LEVEL_CONFIGS = {
    1: {
        "subtitle":         "The Classic",
        "description":      "The standard Greek Gift: Bxh7+ Kxh7 Ng5+ with a queen coming to h5. Clean positions where the sacrifice clearly works.",
        "min_rating":       800,
        "max_rating":       1200,
        "min_pieces":       8,
        "min_uci_moves":    5,
        "greek_gift_required": True,
        "accept_response":  True,   # Black must accept (Kxh7 / Kxh2)
        "decline_response": False,
        "concept": (
            "Greek Gift: bishop sacrifice on h7 rips open the pawn shield, "
            "knight jumps in with check, queen delivers the mating attack."
        ),
    },
    2: {
        "subtitle":         "When Black Declines",
        "description":      "Black doesn't take the bishop — Kh8 instead of Kxh7. Different defensive try, player must adapt the attack.",
        "min_rating":       900,
        "max_rating":       1300,
        "min_pieces":       8,
        "min_uci_moves":    7,
        "greek_gift_required": True,
        "accept_response":  False,
        "decline_response": True,   # Black must decline (Kh8 / Kh1)
        "concept": (
            "You know the pattern. Now Black tries to hide — Kh8 instead of taking. "
            "The pieces are still there. Find the follow-up."
        ),
    },
    3: {
        "subtitle":         "The Conditions",
        "description":      "Verify the sacrifice works — positions with a slight twist or extra defensive resource to overcome.",
        "min_rating":       1100,
        "max_rating":       1400,
        "min_pieces":       8,
        "min_uci_moves":    7,
        "greek_gift_required": True,
        "accept_response":  False,
        "decline_response": False,
        "concept": (
            "You know the sacrifice. There's a twist. Find it."
        ),
    },
    4: {
        "subtitle":         "Find It In The Wild",
        "description":      "Spot the Greek Gift yourself. Messier positions.",
        "min_rating":       1300,
        "max_rating":       1600,
        "min_pieces":       8,
        "min_uci_moves":    5,
        "greek_gift_required": True,
        "accept_response":  False,
        "decline_response": False,
        "concept":          "",
    },
}

TARGETS = {1: 5, 2: 4, 3: 4, 4: 4}   # drills to generate per level


# ── CSV helpers ────────────────────────────────────────────────────────────────

def open_csv(path: str):
    """Open the Lichess puzzle CSV, decompressing .zst on the fly if needed."""
    if path.endswith(".zst"):
        try:
            import zstandard as zstd
        except ImportError:
            sys.exit("zstandard not installed — run: pip install zstandard")

        fh      = open(path, "rb")
        dctx    = zstd.ZstdDecompressor()
        zreader = dctx.stream_reader(fh)
        text    = io.TextIOWrapper(zreader, encoding="utf-8")

        def _close():
            try:    text.detach()
            except: pass
            try:    zreader.close()
            except: pass
            fh.close()

        return text, _close
    else:
        fh = open(path, "r", encoding="utf-8", newline="")
        return fh, fh.close


# ── Puzzle processing ──────────────────────────────────────────────────────────

def process_puzzle(cols: list[str]) -> Optional[dict]:
    """
    Parse one CSV row into a puzzle dict.

    Applies the opponent's first move (moves[0]) to get the actual puzzle FEN,
    then converts the solution sequence (moves[1..]) to SAN, validating every
    move with python-chess.  Returns None on any error.
    """
    if len(cols) < 8:
        return None

    try:
        puzzle_id  = cols[0].strip()
        fen_raw    = cols[1].strip()
        moves_raw  = cols[2].strip().split()
        rating     = int(cols[3])
        rd         = int(cols[4])
        themes     = set(cols[7].strip().split())
    except (ValueError, IndexError):
        return None

    # Filter out high-uncertainty ratings
    if rd >= 100:
        return None

    # Need opponent's setup move + at least 2 solution moves (len >= 3)
    if len(moves_raw) < 3:
        return None

    # Apply opponent's setup move to reach the actual puzzle position
    try:
        board    = chess.Board(fen_raw)
        opp_move = chess.Move.from_uci(moves_raw[0])
        if opp_move not in board.legal_moves:
            return None
        board.push(opp_move)
    except Exception:
        return None

    puzzle_fen  = board.fen()
    orientation = "white" if board.turn == chess.WHITE else "black"

    # Check if first player move is a Greek Gift (bishop capture on h7 or h2)
    is_greek_gift = False
    if len(moves_raw) > 1:
        try:
            fm_move   = chess.Move.from_uci(moves_raw[1])
            dest_name = chess.square_name(fm_move.to_square)
            if dest_name in ("h7", "h2"):
                src_piece = board.piece_at(fm_move.from_square)
                if src_piece and src_piece.piece_type == chess.BISHOP:
                    if board.is_capture(fm_move):
                        is_greek_gift = True
        except Exception:
            pass

    # Convert solution moves to SAN; validate every move
    steps = []
    for i, uci in enumerate(moves_raw[1:]):
        try:
            move = chess.Move.from_uci(uci)
            if move not in board.legal_moves:
                return None
            san = board.san(move)
            board.push(move)
            steps.append({"move": san, "is_player": (i % 2 == 0)})
        except Exception:
            return None

    # Must have at least one player move
    if not any(s["is_player"] for s in steps):
        return None

    # No promotions allowed
    if any("=" in s["move"] for s in steps):
        return None

    piece_count    = len(chess.Board(puzzle_fen).piece_map())
    first_move_san = steps[0]["move"] if steps else ""
    second_move_san = steps[1]["move"] if len(steps) > 1 else ""

    return {
        "puzzle_id":        puzzle_id,
        "fen":              puzzle_fen,
        "orientation":      orientation,
        "steps":            steps,
        "rating":           rating,
        "themes":           themes,
        "piece_count":      piece_count,
        "first_move_uci":   moves_raw[1],    # first solution move (player's first move)
        "first_move_san":   first_move_san,  # SAN of first player move
        "second_move_san":  second_move_san, # SAN of opponent's first response
        "is_greek_gift":    is_greek_gift,
        "uci_moves_total":  len(moves_raw),  # total UCI moves including setup
    }


# ── Level filter ──────────────────────────────────────────────────────────────

def fits_level(puzzle: dict, config: dict) -> bool:
    """Return True if the puzzle satisfies a level's filter criteria."""
    if config.get("greek_gift_required") and not puzzle.get("is_greek_gift"):
        return False

    if not (config["min_rating"] <= puzzle["rating"] <= config["max_rating"]):
        return False
    if puzzle["piece_count"] < config["min_pieces"]:
        return False

    # Minimum UCI moves (includes setup move at index 0)
    min_uci = config.get("min_uci_moves", 3)
    if puzzle["uci_moves_total"] < min_uci:
        return False

    # Level 1: Black must accept the sacrifice (Kxh7 or Kxh2)
    if config.get("accept_response"):
        san = puzzle.get("second_move_san", "")
        if san not in ("Kxh7", "Kxh2"):
            return False

    # Level 2: Black must decline the sacrifice (Kh8 or Kh1)
    if config.get("decline_response"):
        san = puzzle.get("second_move_san", "")
        if san not in ("Kh8", "Kh1"):
            return False

    return True


# ── Claude drill generation ────────────────────────────────────────────────────
#
# ARCHITECTURE: moves come from the CSV (validated by python-chess), never from
# Claude.  Claude's sole job is to write coaching text around a move sequence
# that we provide.  The script assembles the final steps array.
#
# Claude returns:
#   name, failMessage, concept, arrows, squares
#   player_move_texts — one entry per PLAYER move (in order), each with:
#     "text"    : coaching sentence(s) for that move
#     "squares" : optional per-step square highlights (e.g. capture square)

_DRILL_PROMPT = """\
You are writing coaching content for a chess drill in a web app called ConvertChess.

The move sequence is FIXED — it comes from a real game database and has already \
been validated. Your only job is to write English coaching text around it.

━━━ VOICE & STYLE (follow this exactly) ━━━
Write like you're commentating a highlights reel, not writing a textbook.

CONCEPT TEXT rules — THIS IS CRITICAL, READ CAREFULLY:
You are writing Level {level_number} of a 4-level Greek Gift course. The concept text must \
feel like a story that BUILDS across levels, not a textbook that repeats itself.

  Level 1: The big introduction. Max 2 short paragraphs. Explain what the Greek Gift is and set up the position.
  Level 2: One short paragraph max. The student already knows the pattern — focus on what happens when Black declines.
  Level 3: One punchy sentence only. Like a coach giving a pre-game fist bump.
  Level 4: MUST be exactly "" (empty string). No concept text at all — not even one word.

By Level 2–3 the concept should feel like a coach giving a pre-game fist bump, \
not a lecture. Think: "You know the pattern. Black hides. Find it anyway." or "There's a twist. Force it."

Always use **bold** only for the key chess term.
Casual, punchy — like you're explaining it to a friend who already knows chess.

STEP TEXT rules:
- 1–2 sentences MAX per step. Dramatic and direct.
- Use phrases like: "Boom.", "That's it.", "Game over.", "Nowhere to run.",
  "Just like that.", "Cooked.", "Corner. Done."

FAIL MESSAGE rules:
- Blunt and slightly brutal. Name the move. Say what it does. Done.
- Example: "Bishop takes on h7 — the pawn shield is gone and the king gets dragged out into the open."

BANNED WORDS — never use these:
  simultaneously, decisively, devastating, furthermore, moreover, however,
  in order to, it is important, this allows

━━━ STYLE EXAMPLES ━━━

Example concept (Greek Gift):
  "**The Greek Gift** is a bishop sacrifice on h7 that rips open the king's pawn shield — the king is dragged out where your pieces are waiting.\\n\\nKnight jumps in with check. Queen joins the hunt. Game over."

Example step texts:
  "Bishop takes on h7. Check. The pawn shield is gone — king has to move."
  "Knight to g5. Check. Nowhere to hide — the queen is coming."
  "Queen to h5. Mate on h7 is unstoppable. That's the Greek Gift."

━━━ COACHING EXAMPLE (exact voice, style, and JSON format required) ━━━
{example_coaching}

━━━ POSITION TO COACH ━━━
FEN: {fen}
Player's colour: {orientation}
Level: {level_number}
Level concept: {level_concept}

Move sequence (do NOT change or invent moves):
{move_sequence_display}

━━━ WHAT TO RETURN ━━━
Return a raw JSON object with EXACTLY these fields — no markdown, no extra keys:

{{
  "name": "short evocative drill name (3–5 words)",
  "failMessage": "blunt one-sentence hint — name the key first move and what it does",
  "concept": "concept text following the Level {level_number} length rules above",
  "arrows": [
    {{"orig": "from_square", "dest": "to_square", "brush": "g"}}
  ],
  "squares": [],
  "player_move_texts": [
    {{
      "text": "1–2 sentence dramatic coaching comment for the first player move",
      "squares": []
    }},
    {{
      "text": "1–2 sentence coaching comment for the second player move (if any)",
      "squares": []
    }}
  ]
}}

Rules:
- player_move_texts must have exactly {n_player_moves} entries (one per player move, in order)
- arrows: EXACTLY one entry — a single green arrow (brush "g") showing the player's \
  first move only (orig = the piece's current square, dest = where it moves). \
  No second arrow. No blue arrows. No opponent piece arrows.
- squares: ALWAYS an empty array []  — no square highlights at all
- Level 4 only: set arrows to [] as well — no visual hints; player must find it
- Do NOT include any chess move strings in your output — those are handled by the app
- Match the coaching voice exactly — punchy, casual, highlights-reel energy
"""

# Coaching-only example to show Claude the expected style
_EXAMPLE_COACHING = """\
Position: r1bq1rk1/ppp2ppp/2n1p3/3pN3/1b1P4/2NBB3/PPP2PPP/R2QK2R w KQ - 0 8
Player: white
Move 1 (player): Bxh7+
Move 2 (opponent, auto): Kxh7
Move 3 (player): Ng5+
Move 4 (opponent, auto): Kg8
Move 5 (player): Qh5

{
  "name": "The Classic Gift",
  "failMessage": "Bishop takes on h7 with check — the king is forced out and the mating attack begins.",
  "concept": "**The Greek Gift** is a bishop sacrifice on h7 that rips open the king's pawn shield — the king is dragged out where your pieces are waiting.\\n\\nKnight jumps in with check. Queen joins the hunt. Game over.",
  "arrows": [
    {"orig": "e3", "dest": "h7", "brush": "g"}
  ],
  "squares": [],
  "player_move_texts": [
    {
      "text": "Bishop takes on h7. Check. The pawn shield is gone — king has to move.",
      "squares": []
    },
    {
      "text": "Knight to g5 with check. The king retreats — and now the queen arrives.",
      "squares": []
    },
    {
      "text": "Queen to h5. Mate on h7 is coming. That's the Greek Gift.",
      "squares": []
    }
  ]
}"""


def _build_move_display(steps: list[dict]) -> str:
    """Format the move sequence for Claude, clearly labelling player vs opponent moves."""
    lines = []
    player_idx = 1
    opp_idx    = 1
    for step in steps:
        move = step["move"]
        if step["is_player"]:
            lines.append(f"  Move {player_idx + opp_idx - 1} (player #{player_idx}): {move}")
            player_idx += 1
        else:
            lines.append(f"  Move {player_idx + opp_idx - 1} (opponent, auto): {move}")
            opp_idx += 1
    return "\n".join(lines)


def _assemble_steps(puzzle_steps: list[dict], player_move_texts: list[dict]) -> list[dict]:
    """
    Merge validated moves from the CSV with Claude's coaching text.
    Moves come ONLY from puzzle_steps; Claude's text is layered on top.
    """
    final_steps = []
    player_idx  = 0
    for step in puzzle_steps:
        move = step["move"]
        if step["is_player"]:
            coaching = player_move_texts[player_idx] if player_idx < len(player_move_texts) else {}
            entry: dict = {"move": move, "text": coaching.get("text", "")}
            sq = coaching.get("squares", [])
            if sq:
                entry["squares"] = sq
            final_steps.append(entry)
            player_idx += 1
        else:
            final_steps.append({"move": move, "auto": True})
    return final_steps


def generate_drill(
    client:        anthropic.Anthropic,
    puzzle:        dict,
    level:         int,
    drill_id:      str,
    level_concept: str,
) -> Optional[dict]:
    """
    Call Claude Haiku for coaching text only.  Moves come from puzzle["steps"]
    (validated by python-chess from the Lichess CSV) and are never touched by
    Claude.  Retries once on failure; returns None if both attempts fail.
    """
    n_player_moves = sum(1 for s in puzzle["steps"] if s["is_player"])

    prompt = _DRILL_PROMPT.format(
        example_coaching      = _EXAMPLE_COACHING,
        fen                   = puzzle["fen"],
        orientation           = puzzle["orientation"],
        level_number          = level,
        level_concept         = level_concept,
        move_sequence_display = _build_move_display(puzzle["steps"]),
        n_player_moves        = n_player_moves,
    )

    for attempt in range(2):
        try:
            resp = client.messages.create(
                model      = CLAUDE_MODEL,
                max_tokens = CLAUDE_TOKENS,
                messages   = [{"role": "user", "content": prompt}],
            )
            raw = resp.content[0].text.strip()

            # Strip markdown fences if Claude added them despite instructions
            if raw.startswith("```"):
                start = raw.index("{")
                end   = raw.rindex("}") + 1
                raw   = raw[start:end]

            coaching = json.loads(raw)

            # Validate required coaching fields
            required = {"name", "failMessage", "concept", "arrows", "squares",
                        "player_move_texts"}
            missing = required - coaching.keys()
            if missing:
                raise ValueError(f"Missing fields: {missing}")

            pmt = coaching["player_move_texts"]
            if not isinstance(pmt, list):
                raise ValueError("player_move_texts must be a list")
            if len(pmt) != n_player_moves:
                raise ValueError(
                    f"player_move_texts has {len(pmt)} entries, expected {n_player_moves}"
                )
            for entry in pmt:
                if "text" not in entry:
                    raise ValueError("player_move_texts entry missing 'text'")

            # Assemble the final drill — moves from CSV, text from Claude
            drill = {
                "id":          drill_id,
                "name":        coaching["name"],
                "failMessage": coaching["failMessage"],
                "orientation": puzzle["orientation"],   # always from CSV
                "fen":         puzzle["fen"],           # always from CSV
                "concept":     coaching["concept"],
                "arrows":      coaching["arrows"],
                "squares":     coaching["squares"],
                "steps":       _assemble_steps(puzzle["steps"], pmt),
            }

            # Level 4 override: no concept text, no arrows (must find it yourself)
            if level == 4:
                drill["concept"] = ""
                drill["arrows"]  = []

            return drill

        except json.JSONDecodeError as e:
            logging.warning("JSON parse error (attempt %d): %s", attempt + 1, e)
        except Exception as e:
            logging.warning("Validation error (attempt %d): %s", attempt + 1, e)

        if attempt == 0:
            time.sleep(3)

    return None


# ── TypeScript serialisation ───────────────────────────────────────────────────

def _drill_to_ts(drill: dict) -> str:
    """Serialize a drill dict to TypeScript source matching the L1 style."""
    lines = []
    lines.append("  {")
    lines.append(f"    id: {json.dumps(drill['id'])},")
    lines.append(f"    name: {json.dumps(drill['name'])},")
    lines.append(f"    failMessage: {json.dumps(drill['failMessage'])},")
    lines.append(f"    orientation: {json.dumps(drill['orientation'])},")
    lines.append(f"    fen: {json.dumps(drill['fen'])},")

    # concept — split on \n\n and use string concatenation like L1
    paragraphs = drill["concept"].split("\n\n")
    if len(paragraphs) <= 1:
        lines.append(f"    concept: {json.dumps(drill['concept'])},")
    else:
        lines.append("    concept:")
        for i, para in enumerate(paragraphs):
            suffix = " +" if i < len(paragraphs) - 1 else ","
            chunk  = para + ("\n\n" if i < len(paragraphs) - 1 else "")
            lines.append(f"      {json.dumps(chunk)}{suffix}")

    # arrows
    if drill.get("arrows"):
        lines.append("    arrows: [")
        for a in drill["arrows"]:
            orig  = a.get("orig", "")
            dest  = a.get("dest", "")
            brush = a.get("brush", "g")
            lines.append(f"      {{ orig: {json.dumps(orig)}, dest: {json.dumps(dest)}, brush: {json.dumps(brush)} }},")
        lines.append("    ],")
    else:
        lines.append("    arrows: [],")

    # squares
    if drill.get("squares"):
        lines.append("    squares: [")
        for sq in drill["squares"]:
            square = sq.get("square", "")
            brush  = sq.get("brush", "y")
            lines.append(f"      {{ square: {json.dumps(square)}, brush: {json.dumps(brush)} }},")
        lines.append("    ],")
    else:
        lines.append("    squares: [],")

    # steps
    lines.append("    steps: [")
    for step in drill["steps"]:
        move = step.get("move", "")
        if step.get("auto"):
            lines.append(f"      {{ move: {json.dumps(move)}, auto: true }},")
        else:
            text         = step.get("text", "")
            step_squares = step.get("squares", [])
            if step_squares:
                lines.append("      {")
                lines.append(f"        move: {json.dumps(move)},")
                lines.append(f"        text: {json.dumps(text)},")
                lines.append("        squares: [")
                for sq in step_squares:
                    sqname  = sq.get("square", "")
                    sqbrush = sq.get("brush", "g")
                    lines.append(f"          {{ square: {json.dumps(sqname)}, brush: {json.dumps(sqbrush)} }},")
                lines.append("        ]")
                lines.append("      },")
            else:
                lines.append(f"      {{ move: {json.dumps(move)}, text: {json.dumps(text)} }},")
    lines.append("    ]")
    lines.append("  }")
    return "\n".join(lines)


def write_ts_file(drills: list[dict], level: int, path: str) -> None:
    """Write a TypeScript drill export file for one level."""
    var_name = f"greekGiftL{level}Drills"

    parts = [
        "import type { Drill } from '$lib/types';",
        "",
        f"export const {var_name}: Drill[] = [",
    ]
    parts.append(",\n\n".join(_drill_to_ts(d) for d in drills))
    parts.append("];")
    parts.append("")

    Path(path).parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w") as f:
        f.write("\n".join(parts))


# ── Main ───────────────────────────────────────────────────────────────────────

def main() -> None:
    parser = argparse.ArgumentParser(
        description="Generate Greek Gift drills (Levels 1–4) for ConvertChess"
    )
    parser.add_argument("--csv",       default="lichess_db_puzzle.csv.zst",
                        help="Path to the Lichess puzzle CSV (.csv or .csv.zst)")
    parser.add_argument("--per-level", type=int, default=10,
                        help="Max drills to generate per level (default: uses TARGETS)")
    parser.add_argument("--out-dir",   default="src/lib/data/drills",
                        help="Output directory for TypeScript files")
    args = parser.parse_args()

    logging.basicConfig(level=logging.WARNING, format="%(levelname)s: %(message)s")

    api_key = os.environ.get("ANTHROPIC_API_KEY")
    if not api_key:
        sys.exit("ANTHROPIC_API_KEY is not set. Export it before running.")

    # ── Step 1: Stream and filter the puzzle CSV ───────────────────────────────
    print(f"[1/3] Streaming puzzle CSV: {args.csv}")

    # Collect 20× the target per level so we have variety after shuffling
    targets = {l: min(args.per_level, TARGETS[l]) for l in TARGETS}
    need_per_level   = max(targets.values()) * 20
    level_candidates: dict[int, list[dict]] = {1: [], 2: [], 3: [], 4: []}
    scanned = 0

    text_stream, close_fn = open_csv(args.csv)
    try:
        reader = csv.reader(text_stream)
        next(reader, None)   # skip header row

        for cols in reader:
            scanned += 1

            # Stop early if all levels are full
            if all(len(level_candidates[l]) >= need_per_level for l in [1, 2, 3, 4]):
                break

            puzzle = process_puzzle(cols)
            if puzzle is None:
                continue

            for level, config in LEVEL_CONFIGS.items():
                if len(level_candidates[level]) < need_per_level:
                    if fits_level(puzzle, config):
                        level_candidates[level].append(puzzle)

            if scanned % 200_000 == 0:
                counts = {l: len(v) for l, v in level_candidates.items()}
                print(f"  scanned {scanned:,} | "
                      f"L1:{counts[1]} L2:{counts[2]} L3:{counts[3]} L4:{counts[4]}")
    finally:
        close_fn()

    print(f"\n  Scanned {scanned:,} rows total.")
    for level in [1, 2, 3, 4]:
        n = len(level_candidates[level])
        print(f"  Level {level} ({LEVEL_CONFIGS[level]['subtitle']}): {n} candidates")

    # ── Step 2: Generate drills via Claude Haiku ───────────────────────────────
    print(f"\n[2/3] Generating drills via {CLAUDE_MODEL} …")

    client    = anthropic.Anthropic(api_key=api_key)
    generated: dict[int, list[dict]] = {1: [], 2: [], 3: [], 4: []}

    for level in [1, 2, 3, 4]:
        cfg        = LEVEL_CONFIGS[level]
        candidates = list(level_candidates[level])
        target     = targets[level]

        if not candidates:
            print(f"\n  Level {level}: NO candidates — skipping.")
            continue

        random.shuffle(candidates)
        print(f"\n  Level {level} — {cfg['subtitle']} (target: {target})")

        for puzzle in candidates:
            if len(generated[level]) >= target:
                break

            drill_num = len(generated[level]) + 1
            drill_id  = f"gg-l{level}-ch{drill_num}"

            drill = generate_drill(
                client        = client,
                puzzle        = puzzle,
                level         = level,
                drill_id      = drill_id,
                level_concept = cfg["concept"],
            )

            if drill is None:
                print(f"    x {drill_id} failed (skipping)")
                continue

            generated[level].append(drill)
            print(f"    + {drill_id}: {drill.get('name', '(unnamed)')}")
            time.sleep(0.5)   # stay well within API rate limits

        print(f"  Level {level}: {len(generated[level])}/{target} drills generated.")

    # ── Step 3: Write TypeScript files ────────────────────────────────────────
    print(f"\n[3/3] Writing TypeScript files …")

    for level in [1, 2, 3, 4]:
        drills = generated[level]
        if not drills:
            print(f"  Level {level}: skipped (no drills generated)")
            continue

        out_path = os.path.join(args.out_dir, f"greekGiftL{level}.ts")
        write_ts_file(drills, level, out_path)
        print(f"  L{level} -> {out_path}  ({len(drills)} drills)")

    # ── Summary ───────────────────────────────────────────────────────────────
    print("\n" + "=" * 55)
    print("PIPELINE COMPLETE")
    print("=" * 55)
    subtitles = {
        1: "The Classic",
        2: "When Black Declines",
        3: "The Conditions",
        4: "Find It In The Wild",
    }
    for level in [1, 2, 3, 4]:
        n   = len(generated[level])
        bar = "█" * n
        print(f"  Level {level} ({subtitles[level]:<22s}): {n:2d} drills  {bar}")
    total = sum(len(v) for v in generated.values())
    print(f"  {'Total':>28s}: {total:2d} drills")
    print("=" * 55)


if __name__ == "__main__":
    main()
