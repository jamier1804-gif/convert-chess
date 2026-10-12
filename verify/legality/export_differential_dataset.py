#!/usr/bin/env python3
"""T003b step 6 support: computes the Python checker's result for every
unique FEN across the live course catalogue (census v2's positions), the
Lesson Challenge positions and the T002 legality fixture corpus, and writes them to a JSON file the Vitest
differential test reads (src/lib/trainer/validatePosition.differential.test.ts).

Vitest can't shell out to Python per-FEN at any reasonable speed (23k+
positions), so this is computed once, here, and diffed against live in Node.

The dataset only grows: FENs already in the committed file are kept (and
re-checked) even after their course is rebuilt or retired, so rewriting a
course never shrinks the differential test's coverage. Every verdict is
recomputed on each run, so the output is deterministic and CI can still
regenerate it and diff against the committed file.

Run: python3 verify/legality/export_differential_dataset.py
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from checker import check_fen
from fixtures import load_legality_fixtures

REPO_ROOT = Path(__file__).resolve().parents[2]
COURSES_DIR = REPO_ROOT / "content" / "courses"
CHALLENGES_DIR = REPO_ROOT / "content" / "challenges"
OUT_PATH = REPO_ROOT / "verify" / "legality" / "differential_dataset.json"


def all_shipped_fens() -> set[str]:
    fens: set[str] = set()
    for path in sorted(COURSES_DIR.glob("*.json")):
        course = json.loads(path.read_text(encoding="utf-8"))
        for line in course.get("lines", []):
            if line.get("startFen"):
                fens.add(line["startFen"])
            for step in line.get("mainLine", []):
                if step.get("fenBefore"):
                    fens.add(step["fenBefore"])
                if step.get("fenAfter"):
                    fens.add(step["fenAfter"])
            for variant in line.get("variants", []):
                if variant.get("fen"):
                    fens.add(variant["fen"])
    # Lesson Challenge positions reach the same board, so they get the same
    # cross-check (content/challenges/*.json, built by
    # scripts/challenges/build-lesson-challenges.mjs).
    for path in sorted(CHALLENGES_DIR.glob("*.json")):
        challenge_file = json.loads(path.read_text(encoding="utf-8"))
        for challenge in challenge_file.get("challenges", {}).values():
            for item in challenge.get("items", []):
                if item.get("fen"):
                    fens.add(item["fen"])
    return fens


def previously_exported_fens() -> set[str]:
    if not OUT_PATH.exists():
        return set()
    return set(json.loads(OUT_PATH.read_text(encoding="utf-8")))


def main() -> None:
    fens = all_shipped_fens() | previously_exported_fens()
    for fx in load_legality_fixtures():
        fens.add(fx.fen)

    dataset = {}
    for fen in sorted(fens):
        result = check_fen(fen)
        dataset[fen] = {"valid": result.valid, "reasons": result.reasons}

    OUT_PATH.write_text(json.dumps(dataset, indent=0, sort_keys=True), encoding="utf-8")
    print(f"Wrote {len(dataset)} unique FENs to {OUT_PATH}")


if __name__ == "__main__":
    main()
