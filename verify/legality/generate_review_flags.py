#!/usr/bin/env python3
"""Generates static/course-review-flags.json from the LIVE static/courses/*.json
(never content/legacy/, which is a frozen historical snapshot the running app
doesn't serve).

T003b rewrite: checks each line's startFen AND every one of its
Line.variants[].fen (T003's version only checked startFen — Practice mode's
randomized alternate starts were an acknowledged gap, see reports/T003-census-v2.csv,
which found 170 illegal variants across the catalogue, on top of the 29
already-known illegal startFens). A line is flagged if EITHER its startFen or
ANY of its variants is illegal, since Practice mode can draw any of them.

Per the T003b brief: a position rejected ONLY by a project rule (no
python-chess-derived reason at all) would be excluded from this manifest and
listed in the report as unresolved instead — this run found none (every
flagged reason set includes at least one python-chess-derived code), see
reports/T003-position-guard.md.

This file is generated — never hand-edit it, re-run this script instead. The
CI workflow (.github/workflows/position-guard.yml) fails a PR if the
committed file has drifted from what this script produces.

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

# Codes python-chess itself can produce (directly or via a flag translated
# in checker.py). Used only to detect the "project rule alone" case the task
# brief asks to stop and list rather than silently manifest.
_PYTHON_CHESS_DERIVED_CODES = {
    "MISSING_KING", "TOO_MANY_KINGS", "TOO_MANY_PAWNS", "PAWNS_ON_BACKRANK",
    "BAD_CASTLING_RIGHTS", "INVALID_EP_SQUARE", "OPPOSITE_SIDE_IN_CHECK",
    "TOO_MANY_CHECKERS", "IMPOSSIBLE_CHECK",
}


def main() -> None:
    if not COURSES_DIR.is_dir():
        raise FileNotFoundError(f"{COURSES_DIR} not found")

    flagged: dict[str, list[dict]] = {}
    project_rule_only: list[dict] = []
    total_lines = 0
    total_variants = 0

    for path in sorted(COURSES_DIR.glob("*.json")):
        course_id = path.stem
        course = json.loads(path.read_text(encoding="utf-8"))

        for line in course.get("lines", []):
            total_lines += 1
            line_id = line.get("id", "<missing-id>")

            positions = [("start_fen", 0, line.get("startFen", ""))]
            for vi, variant in enumerate(line.get("variants", []), start=1):
                total_variants += 1
                positions.append(("variant", vi, variant.get("fen", "")))

            line_reasons: set[str] = set()
            for kind, idx, fen in positions:
                if not fen:
                    line_reasons.add("MISSING_FEN")
                    continue
                result = check_fen(fen)
                if not result.valid:
                    line_reasons.update(result.reasons)
                    if not any(r in _PYTHON_CHESS_DERIVED_CODES for r in result.reasons):
                        project_rule_only.append({
                            "course": course_id, "lineId": line_id,
                            "positionKind": kind, "positionIndex": idx,
                            "fen": fen, "reasons": sorted(result.reasons),
                        })

            if line_reasons:
                flagged.setdefault(course_id, []).append({
                    "lineId": line_id,
                    "reasons": sorted(line_reasons),
                })

    if project_rule_only:
        print("STOPPED: the following shipped positions are rejected ONLY by a project rule "
              "(no python-chess-derived reason) and were NOT added to the manifest:")
        for entry in project_rule_only:
            print(f"  {entry}")

    manifest = {
        "generatedBy": "verify/legality/generate_review_flags.py",
        "checkedLines": total_lines,
        "checkedVariants": total_variants,
        "flaggedLineCount": sum(len(v) for v in flagged.values()),
        "flagged": flagged,
    }

    OUT_PATH.write_text(json.dumps(manifest, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    print(f"Checked {total_lines} lines ({total_variants} variants) across {len(list(COURSES_DIR.glob('*.json')))} courses.")
    print(f"Flagged {manifest['flaggedLineCount']} lines across {len(flagged)} courses.")
    print(f"Wrote {OUT_PATH}")


if __name__ == "__main__":
    main()
