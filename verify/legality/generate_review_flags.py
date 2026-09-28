#!/usr/bin/env python3
"""Generates static/course-review-flags.json from the LIVE static/courses/*.json
(never content/legacy/, which is a frozen historical snapshot the running app
doesn't serve).

For every line whose startFen is not VALID per checker.py, records its id
under that course. The running app (src/lib/courses/reviewFlags.ts) reads
this file to hide those lines behind an "Under review" state instead of ever
loading an illegal position into the board.

This file is generated — never hand-edit it, re-run this script instead. The
CI workflow (.github/workflows/position-guard.yml) fails a PR if the
committed file has drifted from what this script produces, which is what
stops a newly-illegal position from shipping un-flagged.

Run: python3 verify/legality/generate_review_flags.py
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from checker import check_fen

REPO_ROOT = Path(__file__).resolve().parents[2]
COURSES_DIR = REPO_ROOT / "static" / "courses"
OUT_PATH = REPO_ROOT / "static" / "course-review-flags.json"


def main() -> None:
    if not COURSES_DIR.is_dir():
        raise FileNotFoundError(f"{COURSES_DIR} not found")

    flagged: dict[str, list[dict]] = {}
    total_lines = 0

    for path in sorted(COURSES_DIR.glob("*.json")):
        course_id = path.stem
        course = json.loads(path.read_text(encoding="utf-8"))

        for line in course.get("lines", []):
            total_lines += 1
            start_fen = line.get("startFen", "")
            result = check_fen(start_fen) if start_fen else None
            # A missing startFen is also a reason to hide a line — fail
            # closed (AGENTS.md rule 2), don't let an absent FEN slip through
            # as implicitly fine.
            if result is None or not result.valid:
                flagged.setdefault(course_id, []).append({
                    "lineId": line.get("id", "<missing-id>"),
                    "reason": result.flags_display if result else "MISSING_FEN",
                })

    manifest = {
        "generatedBy": "verify/legality/generate_review_flags.py",
        "checkedLines": total_lines,
        "flaggedLineCount": sum(len(v) for v in flagged.values()),
        "flagged": flagged,
    }

    OUT_PATH.write_text(json.dumps(manifest, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    print(f"Checked {total_lines} lines across {len(list(COURSES_DIR.glob('*.json')))} courses.")
    print(f"Flagged {manifest['flaggedLineCount']} lines across {len(flagged)} courses.")
    print(f"Wrote {OUT_PATH}")


if __name__ == "__main__":
    main()
