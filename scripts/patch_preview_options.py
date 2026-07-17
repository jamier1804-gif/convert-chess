#!/usr/bin/env python3
"""
patch_preview_options.py
Re-generates only the wrong options for drills already in threat_detection_preview.txt,
using the fixed prompt and no-threat logic. Does NOT re-run the full pipeline.

Usage:
    ANTHROPIC_API_KEY=... python scripts/patch_preview_options.py
"""

import os
import random
import sys
import time

import chess
import anthropic

# Import helpers from the main script
sys.path.insert(0, os.path.dirname(__file__))
from generate_threat_detection import (
    PIECE_NAME,
    _get_real_pieces_in_position,
    _no_threat_wrong_options,
    generate_threat_options,
    find_hanging_piece,
)

PREVIEW_PATH = "scripts/outputs/threat_detection_preview.txt"

# ── Parse existing preview ─────────────────────────────────────────────────────

def parse_preview(path: str) -> list[dict]:
    drills = []
    current: dict = {}
    with open(path) as f:
        for line in f:
            line = line.rstrip("\n")
            if line.startswith("Drill "):
                if current:
                    drills.append(current)
                label = "THREAT" if "[THREAT]" in line else "NO THREAT"
                current = {"type": label}
            elif line.strip().startswith("FEN:"):
                current["fen"] = line.split("FEN:")[1].strip()
            elif line.strip().startswith("Opp Move:"):
                # e.g. "  Opp Move:  Rxe6 (e2e6)"
                move_part = line.split("Opp Move:")[1].strip()
                san = move_part.split("(")[0].strip()
                uci = move_part.split("(")[1].rstrip(")").strip()
                current["san"] = san
                current["uci"] = uci
            elif line.strip().startswith("Threatened:"):
                # e.g. "  Threatened:bishop on c6"
                rest = line.split("Threatened:")[1].strip()
                piece = rest.split(" on ")[0].strip()
                sq = rest.split(" on ")[1].strip()
                current["threat_piece"] = piece
                current["threat_sq"] = sq
            elif line.strip().startswith("Correct:"):
                current["correct"] = line.split("Correct:")[1].strip()
            elif line.strip().startswith("Wrong 1:"):
                current["wrong1_old"] = line.split("Wrong 1:")[1].strip()
            elif line.strip().startswith("Wrong 2:"):
                current["wrong2_old"] = line.split("Wrong 2:")[1].strip()
            elif line.strip().startswith("Difficulty:"):
                current["difficulty"] = int(line.split("Difficulty:")[1].strip())
            elif line.strip().startswith("Source:"):
                current["source"] = line.split("Source:")[1].strip()
    if current:
        drills.append(current)
    return drills


# ── Re-generate wrong options ──────────────────────────────────────────────────

def regen_drill(drill: dict, client: anthropic.Anthropic) -> tuple[str, str]:
    board_before = chess.Board(drill["fen"])
    move_obj = chess.Move.from_uci(drill["uci"])
    board_after = board_before.copy()
    board_after.push(move_obj)
    moving_color = board_before.turn
    opponent_color = not moving_color

    if drill["type"] == "THREAT":
        # Find the threatened square to exclude from other_pieces
        result = find_hanging_piece(board_after, moving_color)
        exclude_sq = result[0] if result else None
        other_pieces = _get_real_pieces_in_position(board_after, opponent_color, exclude_square=exclude_sq)
        _, w1, w2 = generate_threat_options(client, drill["threat_piece"], other_pieces)
        time.sleep(0.2)
        return w1, w2
    else:
        # NO THREAT — deterministic fixed logic
        w1, w2 = _no_threat_wrong_options(board_after, opponent_color)
        return w1, w2


# ── Rewrite preview ────────────────────────────────────────────────────────────

def rewrite_preview(path: str, drills: list[dict]) -> None:
    drill_iter = iter(drills)
    current_drill = None
    out_lines = []

    with open(path) as f:
        lines = f.readlines()

    i = 0
    drill_idx = -1
    while i < len(lines):
        line = lines[i].rstrip("\n")
        if line.startswith("Drill "):
            drill_idx += 1
            current_drill = drills[drill_idx]
            out_lines.append(line + "\n")
        elif line.strip().startswith("Wrong 1:") and current_drill:
            out_lines.append(f"  Wrong 1:   {current_drill['wrong1_new']}\n")
        elif line.strip().startswith("Wrong 2:") and current_drill:
            out_lines.append(f"  Wrong 2:   {current_drill['wrong2_new']}\n")
        else:
            out_lines.append(lines[i])
        i += 1

    with open(path, "w") as f:
        f.writelines(out_lines)


# ── Main ───────────────────────────────────────────────────────────────────────

def main():
    api_key = os.environ.get("ANTHROPIC_API_KEY")
    if not api_key:
        sys.exit("ANTHROPIC_API_KEY not set")

    client = anthropic.Anthropic(api_key=api_key)

    print(f"Parsing {PREVIEW_PATH} …")
    drills = parse_preview(PREVIEW_PATH)
    print(f"Found {len(drills)} drills.")

    for i, drill in enumerate(drills, 1):
        old_w1 = drill.get("wrong1_old", "?")
        old_w2 = drill.get("wrong2_old", "?")
        w1, w2 = regen_drill(drill, client)
        drill["wrong1_new"] = w1
        drill["wrong2_new"] = w2
        status = "THREAT" if drill["type"] == "THREAT" else "NO THREAT"
        print(f"  Drill {i:02d} [{status}]")
        print(f"    OLD: {old_w1!r} / {old_w2!r}")
        print(f"    NEW: {w1!r} / {w2!r}")

    print(f"\nRewriting {PREVIEW_PATH} …")
    rewrite_preview(PREVIEW_PATH, drills)
    print("Done.")


if __name__ == "__main__":
    main()
