#!/usr/bin/env python3
"""Proves the Python checker (checker.py) against every T002
`category: legality` fixture, judging reject-vs-pass only (T003b: fixture
`expected_rejection` spellings are being renamed on a separate branch, so
this no longer compares against them — see the Vitest fixture test for the
TypeScript checker, which is the acceptance-criterion test for this).

Every known_bad fixture must be rejected (valid == False). Every known_good
fixture must pass (valid == True). "Documented coverage gap" is no longer an
acceptable outcome now that KINGS_ADJACENT, IMPOSSIBLE_DOUBLE_CHECK and
PROMOTION_BUDGET_EXCEEDED are implemented as project rules (rules.py).

Run: python3 verify/legality/run_fixtures.py
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from checker import check_fen
from fixtures import load_legality_fixtures


def main() -> int:
    fixtures = load_legality_fixtures()
    if not fixtures:
        raise RuntimeError("no category:legality fixtures found — did T002's branch get merged?")

    rows = []
    failures = []

    for fx in fixtures:
        result = check_fen(fx.fen)
        if fx.is_known_good:
            ok = result.valid
        else:
            ok = not result.valid
        status = "pass" if ok else "FAIL"
        rows.append((fx.id, "known_good" if fx.is_known_good else "known_bad", result.reasons_display, status))
        if not ok:
            failures.append((fx, result))

    print(f"{len(fixtures)} category:legality fixtures loaded "
          f"({sum(1 for f in fixtures if not f.is_known_good)} known_bad, "
          f"{sum(1 for f in fixtures if f.is_known_good)} known_good)\n")
    print(f"{'id':<16} {'group':<12} {'checker reasons':<40} result")
    print("-" * 90)
    for fid, group, reasons_display, status in rows:
        print(f"{fid:<16} {group:<12} {reasons_display:<40} {status}")

    print(f"\n{len(rows) - len(failures)} pass, {len(failures)} failure(s)")

    if failures:
        print("\nFAILURES:")
        for fx, result in failures:
            print(f"  - {fx.id}: expected {'valid' if fx.is_known_good else 'rejected'}, "
                  f"got valid={result.valid} reasons={result.reasons_display}")
        return 1

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
