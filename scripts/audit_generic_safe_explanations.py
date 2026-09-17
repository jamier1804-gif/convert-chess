#!/usr/bin/env python3
"""
audit_generic_safe_explanations.py — reproducible report on the remaining
generic-safe Safe-or-Blunder explanations (quietMove/defensiveMove tags
whose explanation is still the bare "isn't in danger" template).

For each targeted row, checks (pure board geometry — diagnostic only, NOT
used to generate any user-facing text, since attacker/defender geometry
alone was already shown to produce false claims elsewhere in this
pipeline — see the comment on _extract_safe_facts in
generate_safe_or_blunder.py) whether the destination square has any
opponent attacker at all, as a rough signal for "is there anything here
that would even need explaining."

Usage:
    python3 scripts/audit_generic_safe_explanations.py \
        --sql scripts/outputs/safe_or_blunder_drills.part01.sql \
              scripts/outputs/safe_or_blunder_drills.part02.sql \
              scripts/outputs/safe_or_blunder_drills.part03.sql \
              scripts/outputs/safe_or_blunder_drills.part04.sql
"""
from __future__ import annotations

import argparse
import re
from pathlib import Path

import chess

_ROW_RE = re.compile(
    r"\('((?:[^'\\]|'')*)',\s*'((?:[^'\\]|'')*)',\s*'((?:[^'\\]|'')*)',\s*(TRUE|FALSE),\s*"
    r"(NULL|'(?:[^'\\]|'')*'),\s*(NULL|'(?:[^'\\]|'')*'),\s*'((?:[^'\\]|'')*)',\s*'((?:[^'\\]|'')*)',\s*"
    r"(\d+),\s*(NULL|'(?:[^'\\]|'')*'),\s*(NULL|'(?:[^'\\]|'')*'),\s*'((?:[^'\\]|'')*)'\)"
)


def _unesc(s: str) -> str:
    return s.replace("''", "'")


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


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--sql", nargs="+", required=True)
    args = ap.parse_args()

    rows = parse_rows(args.sql)
    total_safe = sum(1 for r in rows if r["is_safe"])

    # The exact denominator matters: 601 safe rows carry a quietMove/
    # defensiveMove tag, but 32 of those already mention a capture (not the
    # bare "isn't in danger" template) — those aren't the generic/contentless
    # case the original review complaint was about. Filter on the literal
    # phrase, not just the tag, to match that complaint precisely.
    qd_all = [r for r in rows if r["is_safe"] and r["pattern_tag"] in ("quietMove", "defensiveMove")]
    qd_bare = [r for r in qd_all if "isn't in danger" in r["explanation"]]

    print(f"Total safe rows: {total_safe}")
    print(f"Safe rows tagged quietMove/defensiveMove (any phrasing): {len(qd_all)}")
    print(f"  of those, already capture-phrased (not generic): {len(qd_all) - len(qd_bare)}")
    print(f"  of those, still the bare 'isn't in danger' template: {len(qd_bare)}")

    contested = []
    for r in qd_bare:
        board = chess.Board(r["fen"])
        move = chess.Move.from_uci(r["proposed_move_uci"])
        mover_color = board.turn
        board.push(move)
        if board.attackers(not mover_color, move.to_square):
            contested.append(r["source_puzzle_id"])

    print(f"\nOf the {len(qd_bare)} bare explanations, {len(contested)} have SOME opponent")
    print("attacker on the destination square (pure geometry, diagnostic only —")
    print("not proof of a real threat; recapture legality/pins not checked).")
    print(f"The other {len(qd_bare) - len(contested)} ({100*(len(qd_bare)-len(contested))//len(qd_bare)}%) have none at all —")
    print("\"isn't in danger\" is genuinely the complete, accurate answer for those.")

    if contested:
        print("\nContested source_puzzle_ids (candidates for a future, properly")
        print("verified — not naive-geometry — enrichment pass):")
        for pid in contested:
            print(f"  {pid}")


if __name__ == "__main__":
    main()
