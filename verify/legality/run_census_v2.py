#!/usr/bin/env python3
"""T003b step 3: census v2, over LIVE content/courses/*.json (the running
app's real content, same source generate_review_flags.py uses — NOT
content/legacy/, which is a frozen historical snapshot).

Covers every position T001's original census covered (startFen, every
mainLine fenAfter) PLUS what it didn't: every mainLine fenBefore, and every
Line.variants[].fen (Practice mode's randomized alternate starts — flagged
as unchecked in both T001's and T003's earlier reports).

For every row, records:
  - the checker's canonical legality reasons (verify/legality/checker.py)
  - piece_count (all pieces including kings)
  - tb_coverable (piece_count <= 7 — the Syzygy/Lichess tablebase's own limit)
  - stm_mismatch (the position's OWN declared side to move — Line.sideToMove
    for a start_fen/variant row, MainLineStep.mover for a main_line row —
    differs from the FEN's own w/b token)
  - chain_break (a mainLine step's fenBefore differs from the position it
    should chain from — the previous step's fenAfter, or the line's
    startFen for the first step — comparing board placement, side to move,
    castling rights and en passant square; halfmove/fullmove clocks ignored)

Run: python3 verify/legality/run_census_v2.py
"""

from __future__ import annotations

import csv
import json
import sys
from collections import Counter, defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from checker import check_fen

REPO_ROOT = Path(__file__).resolve().parents[2]
COURSES_DIR = REPO_ROOT / "content" / "courses"
OUT_CSV = REPO_ROOT / "reports" / "T003-census-v2.csv"


def piece_count(fen: str) -> int | None:
    placement = fen.split(" ", 1)[0]
    count = sum(1 for ch in placement if ch.isalpha())
    return count


def fen_side_to_move(fen: str) -> str | None:
    parts = fen.split(" ")
    return parts[1] if len(parts) > 1 else None


def fen_comparable_key(fen: str) -> tuple[str, str, str, str]:
    """(placement, side-to-move, castling, en-passant) — ignores the
    halfmove/fullmove clocks, per the task's chain_break definition."""
    parts = fen.split(" ")
    parts += ["-"] * (6 - len(parts))
    return (parts[0], parts[1], parts[2], parts[3])


def declared_side_to_fen_letter(side: str | None) -> str | None:
    if side is None:
        return None
    return {"white": "w", "black": "b"}.get(side, side)


def main() -> None:
    rows: list[dict] = []
    course_files = sorted(COURSES_DIR.glob("*.json"))

    for path in course_files:
        course_id = path.stem
        course = json.loads(path.read_text(encoding="utf-8"))

        for line in course.get("lines", []):
            level_id = line.get("id", "<missing-id>")
            start_fen = line.get("startFen", "")
            declared_side = declared_side_to_fen_letter(line.get("sideToMove"))

            def make_row(kind: str, index, fen: str, declared_stm: str | None, prev_fen_for_chain: str | None) -> dict:
                result = check_fen(fen) if fen else None
                pc = piece_count(fen) if fen else None
                actual_stm = fen_side_to_move(fen) if fen else None
                stm_mismatch = bool(declared_stm and actual_stm and declared_stm != actual_stm)
                chain_break = False
                if prev_fen_for_chain is not None and fen:
                    chain_break = fen_comparable_key(fen) != fen_comparable_key(prev_fen_for_chain)
                return {
                    "course": course_id,
                    "level_id": level_id,
                    "position_kind": kind,
                    "position_index": index,
                    "fen": fen,
                    "legality_reasons": result.reasons_display if result else "MISSING_FEN",
                    "piece_count": pc if pc is not None else "",
                    "tb_coverable": (pc is not None and pc <= 7),
                    "stm_mismatch": stm_mismatch,
                    "chain_break": chain_break,
                }

            rows.append(make_row("start_fen", 0, start_fen, declared_side, None))

            prev_fen = start_fen
            for i, step in enumerate(line.get("mainLine", []), start=1):
                fen_before = step.get("fenBefore", "")
                fen_after = step.get("fenAfter", "")
                step_declared = declared_side_to_fen_letter(
                    {"white": "white", "black": "black"}.get(step.get("mover"))
                )
                rows.append(make_row("main_line_before", i, fen_before, step_declared, prev_fen))
                rows.append(make_row("main_line_after", i, fen_after, None, None))
                prev_fen = fen_after

            for vi, variant in enumerate(line.get("variants", []), start=1):
                variant_declared = declared_side_to_fen_letter(variant.get("sideToMove"))
                rows.append(make_row("variant", vi, variant.get("fen", ""), variant_declared, None))

    OUT_CSV.parent.mkdir(parents=True, exist_ok=True)
    fieldnames = ["course", "level_id", "position_kind", "position_index", "fen",
                  "legality_reasons", "piece_count", "tb_coverable", "stm_mismatch", "chain_break"]
    with OUT_CSV.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)

    print(f"Wrote {len(rows)} rows from {len(course_files)} course files to {OUT_CSV}")

    reason_counts = Counter(r["legality_reasons"] for r in rows)
    print("\nCounts per legality_reasons value (top 20):")
    for reasons, count in sorted(reason_counts.items(), key=lambda kv: -kv[1])[:20]:
        print(f"  {count:5d}  {reasons}")

    print(f"\ntb_coverable: {sum(1 for r in rows if r['tb_coverable'])} / {len(rows)}")
    print(f"stm_mismatch: {sum(1 for r in rows if r['stm_mismatch'])}")
    print(f"chain_break:  {sum(1 for r in rows if r['chain_break'])}")

    print("\nPer-course max piece_count and %% tb_coverable:")
    by_course: dict[str, list[dict]] = defaultdict(list)
    for r in rows:
        if r["piece_count"] != "":
            by_course[r["course"]].append(r)
    for course_id in sorted(by_course):
        crows = by_course[course_id]
        max_pc = max(r["piece_count"] for r in crows)
        pct_tb = 100.0 * sum(1 for r in crows if r["tb_coverable"]) / len(crows)
        print(f"  {course_id:<32} max_piece_count={max_pc:>2}  tb_coverable={pct_tb:5.1f}%")

    print("\nEvery stm_mismatch row:")
    for r in rows:
        if r["stm_mismatch"]:
            print(f"  {r['course']}#{r['level_id']} [{r['position_kind']} {r['position_index']}] fen={r['fen']}")

    print("\nEvery chain_break row:")
    for r in rows:
        if r["chain_break"]:
            print(f"  {r['course']}#{r['level_id']} [{r['position_kind']} {r['position_index']}] fen={r['fen']}")


if __name__ == "__main__":
    main()
