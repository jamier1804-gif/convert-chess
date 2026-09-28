#!/usr/bin/env python3
"""Proves the checker against every T002 `category: legality` fixture.

For each known-bad fixture: the checker's flags must intersect the flag set
`mapping.py` requires for that fixture's `expected_rejection` — UNLESS the
mapping says that label is a documented coverage gap (maps to None), in which
case the fixture is expected to come back VALID and is reported as a gap, not
a failure.

For each known-good fixture: the checker must return VALID.

Exit code is nonzero only on a genuine, undocumented mismatch — never on a
documented gap. Run: python3 verify/legality/run_fixtures.py
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from checker import check_fen
from fixtures import load_legality_fixtures
from mapping import UnmappedExpectedRejection, required_flags


def main() -> int:
    fixtures = load_legality_fixtures()
    if not fixtures:
        raise RuntimeError("no category:legality fixtures found — did T002's branch get merged?")

    rows = []
    gaps = []
    failures = []

    for fx in fixtures:
        result = check_fen(fx.fen)
        try:
            needed = required_flags(fx.expected_rejection)
        except UnmappedExpectedRejection as exc:
            failures.append((fx, f"UNMAPPED LABEL: {exc}"))
            rows.append((fx.id, fx.expected_rejection or "null", result.flags_display, "ERROR"))
            continue

        if needed is None:
            # Documented coverage gap: the fixture SHOULD be rejected but no
            # python-chess flag can do it. Confirm the checker indeed sees it
            # as VALID (i.e. confirm the gap still exists, don't just assume it).
            if result.valid:
                gaps.append(fx)
                rows.append((fx.id, fx.expected_rejection, result.flags_display, "GAP (documented)"))
            else:
                # The gap closed — python-chess now rejects a case T002 recorded
                # as undetectable. Worth surfacing loudly, not silently "fixing".
                rows.append((fx.id, fx.expected_rejection, result.flags_display, "GAP CLOSED — update mapping.py"))
                failures.append((fx, "documented gap no longer reproduces — mapping.py now stale"))
            continue

        if fx.is_known_good:
            ok = result.valid
        else:
            ok = bool(needed & set(result.flags))

        status = "pass" if ok else "FAIL"
        rows.append((fx.id, fx.expected_rejection or "null", result.flags_display, status))
        if not ok:
            failures.append((fx, f"expected flags intersecting {sorted(needed)}, got {result.flags_display}"))

    print(f"{len(fixtures)} category:legality fixtures loaded "
          f"({sum(1 for f in fixtures if not f.is_known_good)} known_bad, "
          f"{sum(1 for f in fixtures if f.is_known_good)} known_good)\n")
    print(f"{'id':<16} {'expected_rejection':<32} {'checker flags':<30} result")
    print("-" * 96)
    for fid, expected, flags_display, status in rows:
        print(f"{fid:<16} {expected:<32} {flags_display:<30} {status}")

    print(f"\n{len(rows) - len(gaps) - len(failures)} pass, {len(gaps)} documented gap(s), {len(failures)} failure(s)")

    if gaps:
        print("\nDocumented coverage gaps (expected, not a bug — see reports/T002-known-bad.md):")
        for fx in gaps:
            print(f"  - {fx.id} ({fx.expected_rejection}): {fx.why_this_is_bad}")

    if failures:
        print("\nFAILURES:")
        for fx, reason in failures:
            print(f"  - {fx.id}: {reason}")
        return 1

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
