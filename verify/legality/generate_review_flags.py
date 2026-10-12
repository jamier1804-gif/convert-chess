#!/usr/bin/env python3
"""Generates static/course-review-flags.json from the LIVE content/courses/*.json
(never content/legacy/, which is a frozen historical snapshot the running app
doesn't serve).

Per-line detail, not just a single flat "flagged or not":
  - learnBlocked: true if the line's startFen OR any mainLine position
    (fenBefore/fenAfter) is illegal. Learn mode only ever plays startFen and
    walks mainLine — it never touches variants — so this is exactly and only
    what should hide a line from Learn.
  - startFenBlocked: true if startFen itself is illegal (a component of
    learnBlocked, but tracked separately because it also matters for
    Practice's starting-position pool, which does NOT care about mainLine).
  - blockedVariantIndices: indices into Line.variants[] that are illegal.
  - practiceBlocked: true only if NO valid starting position remains for
    Practice mode at all — startFenBlocked AND (no variants OR every variant
    blocked). A line with a bad variant but a fine startFen is NOT
    practiceBlocked; Practice should just skip that one variant.

A line appears in `flagged` if it has ANY problem (learnBlocked or any
blocked variant) — Learn and Practice each read only the fields relevant to
them, per src/lib/courses/reviewFlags.ts.

Per the T003b brief: a position rejected ONLY by a project rule (no
python-chess-derived reason at all) would be excluded from this manifest and
listed in the report as unresolved instead — this run found none.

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
COURSES_DIR = REPO_ROOT / "content" / "courses"
OUT_PATH = REPO_ROOT / "static" / "course-review-flags.json"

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

            def check(kind: str, idx, fen: str) -> tuple[bool, list[str]]:
                if not fen:
                    return True, ["MISSING_FEN"]
                result = check_fen(fen)
                if not result.valid and not any(r in _PYTHON_CHESS_DERIVED_CODES for r in result.reasons):
                    project_rule_only.append({
                        "course": course_id, "lineId": line_id,
                        "positionKind": kind, "positionIndex": idx,
                        "fen": fen, "reasons": sorted(result.reasons),
                    })
                return (not result.valid), result.reasons

            learn_reasons: set[str] = set()

            start_fen = line.get("startFen", "")
            start_bad, start_reasons = check("start_fen", 0, start_fen)
            if start_bad:
                learn_reasons.update(start_reasons)

            main_line_bad = False
            for i, step in enumerate(line.get("mainLine", []), start=1):
                for kind, fen in (("main_line_before", step.get("fenBefore", "")),
                                  ("main_line_after", step.get("fenAfter", ""))):
                    bad, reasons = check(kind, i, fen)
                    if bad:
                        main_line_bad = True
                        learn_reasons.update(reasons)

            variants = line.get("variants", [])
            blocked_variant_indices: list[int] = []
            for vi, variant in enumerate(variants):
                total_variants += 1
                bad, _reasons = check("variant", vi, variant.get("fen", ""))
                if bad:
                    blocked_variant_indices.append(vi)

            learn_blocked = start_bad or main_line_bad
            practice_blocked = start_bad and (not variants or len(blocked_variant_indices) == len(variants))

            if learn_blocked or blocked_variant_indices:
                flagged.setdefault(course_id, []).append({
                    "lineId": line_id,
                    "learnBlocked": learn_blocked,
                    "learnBlockedReasons": sorted(learn_reasons),
                    "startFenBlocked": start_bad,
                    "blockedVariantIndices": blocked_variant_indices,
                    "practiceBlocked": practice_blocked,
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
    learn_blocked_count = sum(1 for lines in flagged.values() for l in lines if l["learnBlocked"])
    practice_blocked_count = sum(1 for lines in flagged.values() for l in lines if l["practiceBlocked"])
    print(f"  learnBlocked: {learn_blocked_count}")
    print(f"  practiceBlocked (no valid position remains at all): {practice_blocked_count}")
    print(f"Wrote {OUT_PATH}")


if __name__ == "__main__":
    main()
