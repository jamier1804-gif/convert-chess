#!/usr/bin/env python3
"""
export_move_evals_sql.py

Converts scripts/outputs/move_evals.json (written incrementally by
backfill_move_evals.py) into a SQL file to paste into the Supabase SQL
editor — same manual-paste convention as every other drill table in this
project (position_eval_drills, safe_or_blunder_drills, ...).

Run any time — safe to run against a partial backfill; re-run once the
backfill finishes to get the full set.

Run:
  python3 scripts/export_move_evals_sql.py
"""

import json
from pathlib import Path

IN_PATH = Path("scripts/outputs/move_evals.json")
OUT_PATH = Path("scripts/outputs/move_evals.sql")

SCHEMA_SQL = """\
-- Shared move-eval table for Scramble and Play Like a Legend — every legal
-- move's eval in a real-game position (not a puzzle DB position), not just
-- the best one. See scripts/sample_real_positions.py + backfill_move_evals.py.
-- `moves` is sorted best-first for the side to move; cp is White-POV
-- centipawns (mate scored as +/-100000), consistent with eval_cp elsewhere
-- in this project (e.g. position_eval_drills).

CREATE TABLE IF NOT EXISTS move_evals (
  id            SERIAL PRIMARY KEY,
  fen           TEXT NOT NULL,
  side_to_move  TEXT NOT NULL,       -- 'w' | 'b'
  moves         JSONB NOT NULL,      -- [{uci, cp}], best-first, White-POV cp
  best_uci      TEXT NOT NULL,
  best_cp       INTEGER,             -- White-POV cp of the best move (denormalised for quick filtering)
  ply           INTEGER,
  created_at    TIMESTAMP DEFAULT NOW()
);
"""


def _q(s: str) -> str:
    return s.replace("'", "''")


def _pg_jsonb(obj) -> str:
    return f"'{_q(json.dumps(obj))}'::jsonb"


def main():
    data = json.loads(IN_PATH.read_text())
    lines = [SCHEMA_SQL, ""]
    for fen, v in data.items():
        moves = v["moves"]
        best_cp = moves[0]["cp"] if moves else None
        best_cp_sql = str(best_cp) if best_cp is not None else "NULL"
        ply_sql = str(v["ply"]) if v.get("ply") is not None else "NULL"
        lines.append(
            "INSERT INTO move_evals (fen, side_to_move, moves, best_uci, best_cp, ply) VALUES ("
            f"'{_q(fen)}', '{_q(v['sideToMove'])}', {_pg_jsonb(moves)}, "
            f"'{_q(v['bestUci'])}', {best_cp_sql}, {ply_sql}"
            ");"
        )
    OUT_PATH.write_text("\n".join(lines) + "\n")
    print(f"Wrote {len(data)} rows -> {OUT_PATH}")


if __name__ == "__main__":
    main()
