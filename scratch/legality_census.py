#!/usr/bin/env python3
"""Throwaway legality census for T001 — NOT part of the real verification
pipeline (see AGENTS.md: this directory is never imported by real code).

For every level (line) in every content/courses/*.json course file, checks:
  - position_index 0: the line's startFen
  - position_index 1..N: the fenAfter of each successive mainLine step, in
    ply order (i.e. every position actually reached by playing the line's
    scripted moves in sequence)

Each position is checked with python-chess's Board.status(), which returns
a Status IntFlag (0 == chess.STATUS_VALID). This is a raw dump: it records
which flags fired for which position and does not interpret the chess
beyond naming the flags. FENs that don't even parse as a 6-field FEN are
recorded with status_flags="UNPARSEABLE: <error>" rather than being
skipped, so no level silently disappears from the census.

Run:
    <venv>/bin/python3 scratch/legality_census.py
"""
import csv
import glob
import json
import os

import chess

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COURSES_DIR = os.path.join(REPO_ROOT, "content", "courses")
OUT_PATH = os.path.join(REPO_ROOT, "reports", "T001-legality-census.csv")

STATUS_FLAG_NAMES = [
    "VALID",
    "NO_WHITE_KING",
    "NO_BLACK_KING",
    "TOO_MANY_KINGS",
    "TOO_MANY_WHITE_PAWNS",
    "TOO_MANY_BLACK_PAWNS",
    "PAWNS_ON_BACKRANK",
    "TOO_MANY_WHITE_PIECES",
    "TOO_MANY_BLACK_PIECES",
    "BAD_CASTLING_RIGHTS",
    "INVALID_EP_SQUARE",
    "OPPOSITE_CHECK",
    "EMPTY",
    "RACE_CHECK",
    "RACE_OVER",
    "RACE_MATERIAL",
    "TOO_MANY_CHECKERS",
    "IMPOSSIBLE_CHECK",
]


def status_flags_to_names(status: chess.Status) -> str:
    if status == chess.STATUS_VALID:
        return "VALID"
    names = []
    for name in STATUS_FLAG_NAMES:
        if name == "VALID":
            continue
        flag = getattr(chess, f"STATUS_{name}", None)
        if flag is not None and status & flag:
            names.append(name)
    return "|".join(names) if names else f"UNKNOWN_FLAGS({int(status)})"


def check_fen(fen: str) -> str:
    try:
        board = chess.Board(fen)
    except ValueError as exc:
        return f"UNPARSEABLE: {exc}"
    try:
        status = board.status()
    except Exception as exc:  # board constructed but status() itself blew up
        return f"STATUS_ERROR: {exc}"
    return status_flags_to_names(status)


def main() -> None:
    rows = []
    course_files = sorted(glob.glob(os.path.join(COURSES_DIR, "*.json")))
    for path in course_files:
        course_id = os.path.splitext(os.path.basename(path))[0]
        with open(path, "r", encoding="utf-8") as fh:
            course = json.load(fh)

        for line in course.get("lines", []):
            level_id = line.get("id", "<missing-id>")

            start_fen = line.get("startFen", "")
            rows.append({
                "course": course_id,
                "level_id": level_id,
                "position_index": 0,
                "fen": start_fen,
                "status_flags": check_fen(start_fen) if start_fen else "MISSING_FEN",
            })

            for i, step in enumerate(line.get("mainLine", []), start=1):
                fen_after = step.get("fenAfter", "")
                rows.append({
                    "course": course_id,
                    "level_id": level_id,
                    "position_index": i,
                    "fen": fen_after,
                    "status_flags": check_fen(fen_after) if fen_after else "MISSING_FEN",
                })

    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    with open(OUT_PATH, "w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=["course", "level_id", "position_index", "fen", "status_flags"])
        writer.writeheader()
        writer.writerows(rows)

    print(f"Wrote {len(rows)} rows from {len(course_files)} course files to {OUT_PATH}")

    from collections import Counter
    counts = Counter(r["status_flags"] for r in rows)
    print("\nCounts per status_flags value:")
    for flags, count in sorted(counts.items(), key=lambda kv: -kv[1]):
        print(f"  {count:5d}  {flags}")


if __name__ == "__main__":
    main()
