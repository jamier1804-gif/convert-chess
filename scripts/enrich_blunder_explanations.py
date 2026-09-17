#!/usr/bin/env python3
"""
enrich_blunder_explanations.py — content-quality pass over the existing
safe_or_blunder_drills pool's blunder rows.

Targets the ~571 existing blunder rows whose explanation is still the bare
"refutes the move — replay the sequence to see how" fallback. That fallback
fires when _headline_loss() finds no single piece falling for free — mostly
king/pawn endgames where the real loss is positional (opposition, zugzwang,
a passed pawn breaking through), not a capture.

For each targeted row, re-runs the outcome-swing check now built into
generate_safe_or_blunder.py's _build_blunder_template() (evaluate before the
blunder and after the full forced sequence, bucket each into
winning/level/worse/lost, describe the swing) and rebuilds the explanation
via the SAME shared function the main generator now uses, so this can't
drift from what a fresh generation run would produce.

Rows where the swing check finds nothing new to say (buckets unchanged, or
analysis fails) keep their current explanation — this is a strict
improvement pass, never a regression.

Usage:
    python3 scripts/enrich_blunder_explanations.py \
        --sql scripts/outputs/safe_or_blunder_drills.part01.sql \
              scripts/outputs/safe_or_blunder_drills.part02.sql \
              scripts/outputs/safe_or_blunder_drills.part03.sql \
              scripts/outputs/safe_or_blunder_drills.part04.sql \
        --out scripts/outputs/blunder_explanation_enrichment.sql \
        --inplace
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

import chess.engine

sys.path.insert(0, str(Path(__file__).parent))
from generate_safe_or_blunder import (  # noqa: E402
    Drill,
    _build_ledger,
    _build_blunder_template,
    _open_stockfish,
)

_ROW_RE = re.compile(
    r"\('((?:[^'\\]|'')*)',\s*'((?:[^'\\]|'')*)',\s*'((?:[^'\\]|'')*)',\s*(TRUE|FALSE),\s*"
    r"(NULL|'(?:[^'\\]|'')*'),\s*(NULL|'(?:[^'\\]|'')*'),\s*'((?:[^'\\]|'')*)',\s*'((?:[^'\\]|'')*)',\s*"
    r"(\d+),\s*(NULL|'(?:[^'\\]|'')*'),\s*(NULL|'(?:[^'\\]|'')*'),\s*'((?:[^'\\]|'')*)'\)"
)

_FALLBACK_MARKER = "refutes the move — replay the sequence to see how."


def _unesc(s: str) -> str:
    return s.replace("''", "'")


def _esc(s: str) -> str:
    return s.replace("'", "''")


def parse_rows(paths: list[str]) -> list[dict]:
    text = "".join(Path(p).read_text(encoding="utf-8") for p in paths)
    rows = []
    for m in _ROW_RE.finditer(text):
        g = m.groups()
        cont_raw = g[10]
        continuation = json.loads(_unesc(cont_raw[1:-1])) if cont_raw != "NULL" else []
        rows.append({
            "fen": _unesc(g[0]),
            "proposed_move_uci": g[1],
            "proposed_move_san": _unesc(g[2]),
            "is_safe": g[3] == "TRUE",
            "pattern_tag": _unesc(g[6]),
            "explanation": _unesc(g[7]),
            "difficulty": int(g[8]),
            "source_puzzle_id": _unesc(g[9][1:-1]) if g[9] != "NULL" else None,
            "continuation_uci": continuation,
            "endgame_category": _unesc(g[11]),
        })
    return rows


def patch_files_inplace(paths: list[str], updates: dict[str, str]) -> None:
    for path in paths:
        text = Path(path).read_text(encoding="utf-8")

        def repl(m: re.Match) -> str:
            raw_id = m.group(10)
            puzzle_id = _unesc(raw_id[1:-1]) if raw_id != "NULL" else None
            if puzzle_id not in updates:
                return m.group(0)
            new_expl = _esc(updates[puzzle_id])
            start, end = m.span(8)
            return m.group(0)[: start - m.start()] + new_expl + m.group(0)[end - m.start():]

        new_text = _ROW_RE.sub(repl, text)
        if new_text != text:
            Path(path).write_text(new_text, encoding="utf-8")
            print(f"  patched {path}")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--sql", nargs="+", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--inplace", action="store_true")
    args = ap.parse_args()

    rows = parse_rows(args.sql)
    targets = [
        r for r in rows
        if not r["is_safe"]
        and r["explanation"].endswith(_FALLBACK_MARKER)
        and r["source_puzzle_id"]
    ]
    print(f"Parsed {len(rows)} rows total, {len(targets)} targeted for enrichment.")

    engine = _open_stockfish()
    updates: list[tuple[str, str]] = []
    unchanged = 0
    try:
        for i, row in enumerate(targets, 1):
            drill = Drill(
                puzzle_id=row["source_puzzle_id"],
                fen=row["fen"],
                proposed_move_uci=row["proposed_move_uci"],
                proposed_move_san=row["proposed_move_san"],
                is_safe=False,
                refutation_uci=None,
                refutation_san=None,
                pattern_tag=row["pattern_tag"],
                explanation="",
                difficulty=row["difficulty"],
                endgame_category=row["endgame_category"],
                continuation_uci=row["continuation_uci"],
            )
            ledger = _build_ledger(drill.fen, drill.proposed_move_uci, drill.continuation_uci or [])
            new_explanation = _build_blunder_template(drill, ledger, engine)
            if new_explanation != row["explanation"]:
                updates.append((row["source_puzzle_id"], new_explanation))
            else:
                unchanged += 1
            if i % 25 == 0 or i == len(targets):
                print(f"  {i}/{len(targets)} analysed …")
    finally:
        engine.quit()

    print(f"{len(updates)} rows changed, {unchanged} left as-is (no new signal found).")

    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with out_path.open("w", encoding="utf-8") as f:
        f.write("-- Enriched explanations for blunder rows that were still the bare\n")
        f.write("-- 'refutes the move — replay the sequence to see how' fallback.\n")
        f.write("-- Generated by scripts/enrich_blunder_explanations.py — run in\n")
        f.write("-- Supabase SQL Editor.\n\n")
        for puzzle_id, explanation in updates:
            f.write(
                f"UPDATE safe_or_blunder_drills SET explanation = '{_esc(explanation)}' "
                f"WHERE source_puzzle_id = '{_esc(puzzle_id)}';\n"
            )

    print(f"Wrote {out_path}")

    if args.inplace:
        patch_files_inplace(args.sql, dict(updates))


if __name__ == "__main__":
    main()
