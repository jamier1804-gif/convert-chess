#!/usr/bin/env python3
"""
enrich_safe_explanations.py — one-off content-quality pass over the
already-generated safe_or_blunder_drills pool.

Targets the ~191 existing rows where is_safe=TRUE and pattern_tag is one
of the "this looks dangerous" tags (sacrifice, fork, pin, skewer,
hangingPiece, trappedPiece, discoveredAttack, deflection, attraction) but
the stored explanation is still the bare "isn't in danger" template —
i.e. it names a scary-sounding pattern and then explains nothing about
why it doesn't actually work.

For each targeted row, re-verifies the eval swing via a fresh Stockfish
check (the same well-defined quantity find_safe_move() computes at
generation time — it just wasn't persisted into the DB originally), then
rebuilds the explanation using the SAME _build_safe_template() the main
generator now uses, so the enriched wording is guaranteed consistent with
what a fresh generation run would produce.

Does NOT touch which positions are in the pool, is_safe verdicts, or
anything else — purely regenerates the `explanation` string for the
targeted subset. Emits UPDATE statements keyed on source_puzzle_id
(stable, unique) rather than rewriting the INSERT files, so this can run
against the live table without a destructive TRUNCATE+reinsert.

Usage:
    python3 scripts/enrich_safe_explanations.py \
        --sql scripts/outputs/safe_or_blunder_drills.part01.sql \
              scripts/outputs/safe_or_blunder_drills.part02.sql \
              scripts/outputs/safe_or_blunder_drills.part03.sql \
              scripts/outputs/safe_or_blunder_drills.part04.sql \
        --out scripts/outputs/safe_explanation_enrichment.sql
"""
from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

import chess
import chess.engine

# Reuse the exact same fact-extraction + template logic the main generator
# uses, so this enrichment can't drift from what a fresh run would produce.
sys.path.insert(0, str(Path(__file__).parent))
from generate_safe_or_blunder import (  # noqa: E402
    _extract_safe_facts,
    _build_safe_template,
    _RISKY_SAFE_TAGS,
    STOCKFISH_DEPTH,
)

_ROW_RE = re.compile(
    r"\('((?:[^'\\]|'')*)',\s*'((?:[^'\\]|'')*)',\s*'((?:[^'\\]|'')*)',\s*(TRUE|FALSE),\s*"
    r"(NULL|'(?:[^'\\]|'')*'),\s*(NULL|'(?:[^'\\]|'')*'),\s*'((?:[^'\\]|'')*)',\s*'((?:[^'\\]|'')*)',\s*"
    r"(\d+),\s*(NULL|'(?:[^'\\]|'')*'),\s*(NULL|'(?:[^'\\]|'')*'),\s*'((?:[^'\\]|'')*)'\)"
)


def _unesc(s: str) -> str:
    return s.replace("''", "'")


def _esc(s: str) -> str:
    return s.replace("'", "''")


def parse_rows(paths: list[str]) -> list[dict]:
    text = "".join(Path(p).read_text(encoding="utf-8") for p in paths)
    rows = []
    for m in _ROW_RE.finditer(text):
        g = m.groups()
        rows.append({
            "fen": _unesc(g[0]),
            "proposed_move_uci": g[1],
            "is_safe": g[3] == "TRUE",
            "pattern_tag": _unesc(g[6]),
            "explanation": _unesc(g[7]),
            "source_puzzle_id": _unesc(g[9][1:-1]) if g[9] != "NULL" else None,
        })
    return rows


def eval_delta_for(engine: chess.engine.SimpleEngine, fen: str, uci: str) -> int | None:
    """Same definitional quantity find_safe_move() uses: centipawn swing
    (mover's POV) between the position before the move and after it."""
    limit = chess.engine.Limit(depth=STOCKFISH_DEPTH)
    board = chess.Board(fen)
    mover = board.turn
    move = chess.Move.from_uci(uci)

    before = engine.analyse(board, limit)
    before_cp = before["score"].pov(mover).score(mate_score=10_000)
    if before_cp is None:
        return None

    board.push(move)
    after = engine.analyse(board, limit)
    after_cp = after["score"].pov(mover).score(mate_score=10_000)
    if after_cp is None:
        return None

    return after_cp - before_cp


def patch_files_inplace(paths: list[str], updates: dict[str, str]) -> None:
    """Rewrite the explanation field directly in the source SQL files, so a
    future full re-import (part01's TRUNCATE preamble) doesn't regress back
    to the old generic text. Matches each row by source_puzzle_id and
    replaces only its explanation segment — everything else in the row
    (fen, moves, tags, difficulty) is left untouched."""
    for path in paths:
        text = Path(path).read_text(encoding="utf-8")

        def repl(m: re.Match) -> str:
            # Regex group numbers are 1-indexed: group(7)=pattern_tag,
            # group(8)=explanation, group(10)=source_puzzle_id.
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
    ap.add_argument("--stockfish", default="/opt/homebrew/bin/stockfish")
    ap.add_argument("--inplace", action="store_true",
                     help="Also patch the explanation field directly in --sql files")
    args = ap.parse_args()

    rows = parse_rows(args.sql)
    targets = [
        r for r in rows
        if r["is_safe"]
        and r["pattern_tag"] in _RISKY_SAFE_TAGS
        and "isn't in danger" in r["explanation"]
        and "Stockfish confirms" not in r["explanation"]  # idempotency guard — already enriched
        and r["source_puzzle_id"]
    ]
    print(f"Parsed {len(rows)} rows total, {len(targets)} targeted for enrichment.")

    engine = chess.engine.SimpleEngine.popen_uci(args.stockfish)
    updates = []
    try:
        for i, row in enumerate(targets, 1):
            delta = eval_delta_for(engine, row["fen"], row["proposed_move_uci"])
            facts = _extract_safe_facts(row["fen"], row["proposed_move_uci"])
            new_explanation = _build_safe_template(facts, row["pattern_tag"], delta)
            if new_explanation != row["explanation"]:
                updates.append((row["source_puzzle_id"], new_explanation))
            if i % 25 == 0 or i == len(targets):
                print(f"  {i}/{len(targets)} analysed …")
    finally:
        engine.quit()

    print(f"{len(updates)} rows changed.")

    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with out_path.open("w", encoding="utf-8") as f:
        f.write("-- Enriched explanations for safe moves tagged with a 'looks dangerous'\n")
        f.write("-- pattern (sacrifice/fork/pin/skewer/hangingPiece/trappedPiece/\n")
        f.write("-- discoveredAttack/deflection/attraction). Generated by\n")
        f.write("-- scripts/enrich_safe_explanations.py — run in Supabase SQL Editor.\n\n")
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
