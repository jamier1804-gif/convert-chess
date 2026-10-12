#!/usr/bin/env python3
"""Re-runs T001's legality census through the real checker (checker.py)
instead of T001's throwaway scratch/legality_census.py, against the frozen
content/legacy/static/courses/*.json — never the live content/courses/ (that's
what generate_review_flags.py is for).

Writes reports/T003-legacy-legality.csv with the same columns T001 used
(course, level_id, position_index, fen, flags) so the two are diffable.

Run: python3 verify/legality/run_legacy_census.py
"""

from __future__ import annotations

import csv
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from checker import check_fen

REPO_ROOT = Path(__file__).resolve().parents[2]
COURSES_DIR = REPO_ROOT / "content" / "legacy" / "static" / "courses"
OUT_PATH = REPO_ROOT / "reports" / "T003-legacy-legality.csv"


def main() -> None:
    if not COURSES_DIR.is_dir():
        raise FileNotFoundError(
            f"{COURSES_DIR} not found — merge task/T001-recon before running this."
        )

    rows = []
    course_files = sorted(COURSES_DIR.glob("*.json"))
    for path in course_files:
        course_id = path.stem
        course = json.loads(path.read_text(encoding="utf-8"))

        for line in course.get("lines", []):
            level_id = line.get("id", "<missing-id>")

            start_fen = line.get("startFen", "")
            result = check_fen(start_fen) if start_fen else None
            rows.append({
                "course": course_id,
                "level_id": level_id,
                "position_index": 0,
                "fen": start_fen,
                "flags": result.reasons_display if result else "MISSING_FEN",
            })

            for i, step in enumerate(line.get("mainLine", []), start=1):
                fen_after = step.get("fenAfter", "")
                result = check_fen(fen_after) if fen_after else None
                rows.append({
                    "course": course_id,
                    "level_id": level_id,
                    "position_index": i,
                    "fen": fen_after,
                    "flags": result.reasons_display if result else "MISSING_FEN",
                })

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with OUT_PATH.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=["course", "level_id", "position_index", "fen", "flags"])
        writer.writeheader()
        writer.writerows(rows)

    print(f"Wrote {len(rows)} rows from {len(course_files)} course files to {OUT_PATH}")

    from collections import Counter
    counts = Counter(r["flags"] for r in rows)
    print("\nCounts per flags value:")
    for flags, count in sorted(counts.items(), key=lambda kv: -kv[1]):
        print(f"  {count:5d}  {flags}")


if __name__ == "__main__":
    main()
