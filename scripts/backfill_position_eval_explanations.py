#!/usr/bin/env python3
"""
backfill_position_eval_explanations.py

Fills in `imbalance_explanations` / `zone_explanation` / `eval_explanation`
for existing rows in `position_eval_drills`. Fully deterministic — no LLM.
Recomputes the same stats/verdicts generate_position_eval_v5.py used from
each row's stored `fen`, sanity-checks they still match the stored
`imbalances`/`zone`, then formats sentences with the same template
functions and PATCHes them back.

Requires the `eval_explanation` column to exist first — run
supabase/position_eval_add_eval_explanation.sql if it doesn't yet.

USAGE:
    export SUPABASE_URL=...
    export SUPABASE_SERVICE_KEY=...   # service-role key (bypasses RLS)

    python scripts/backfill_position_eval_explanations.py [--batch 200]
"""

import argparse
import os
import sys

import chess
import requests

sys.path.insert(0, os.path.dirname(__file__))
from generate_position_eval_v5 import (  # noqa: E402
    compute_imbalance_stats,
    compute_imbalances,
    compute_zone,
    explain_eval,
    explain_imbalances,
    explain_zone,
)


def fetch_rows(url: str, key: str) -> list[dict]:
    print("[1/2] Fetching position_eval_drills rows …")
    all_rows: list[dict] = []
    page_size = 1000
    offset = 0
    headers = {"apikey": key, "Authorization": f"Bearer {key}", "Content-Type": "application/json"}

    while True:
        params = {
            "select": "id,fen,side,magnitude,eval_cp,imbalances,zone",
            "order": "id.asc",
            "limit": str(page_size),
            "offset": str(offset),
        }
        resp = requests.get(f"{url}/rest/v1/position_eval_drills", headers=headers, params=params, timeout=30)
        resp.raise_for_status()
        rows = resp.json()
        if not rows:
            break
        all_rows.extend(rows)
        if len(rows) < page_size:
            break
        offset += page_size
        print(f"  fetched {len(all_rows)} so far …")

    print(f"  Total rows: {len(all_rows)}")
    return all_rows


def update_explanations(
    url: str,
    key: str,
    row_id: int,
    imbalance_explanations: dict,
    zone_explanation: str | None,
    eval_explanation: str,
) -> None:
    headers = {
        "apikey": key,
        "Authorization": f"Bearer {key}",
        "Content-Type": "application/json",
        "Prefer": "return=minimal",
    }
    resp = requests.patch(
        f"{url}/rest/v1/position_eval_drills",
        headers=headers,
        params={"id": f"eq.{row_id}"},
        json={
            "imbalance_explanations": imbalance_explanations,
            "zone_explanation": zone_explanation,
            "eval_explanation": eval_explanation,
        },
        timeout=10,
    )
    resp.raise_for_status()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--batch", type=int, default=200, help="progress log interval")
    args = parser.parse_args()

    supabase_url = os.environ.get("SUPABASE_URL")
    supabase_key = os.environ.get("SUPABASE_SERVICE_KEY")
    if not supabase_url:
        sys.exit("SUPABASE_URL is not set.")
    if not supabase_key:
        sys.exit("SUPABASE_SERVICE_KEY is not set. Use the service-role key (not anon).")

    rows = fetch_rows(supabase_url, supabase_key)
    if not rows:
        print("No rows found — nothing to do.")
        return

    print(f"\n[2/2] Recomputing + updating {len(rows)} rows …")
    mismatches = 0
    for i, row in enumerate(rows):
        board = chess.Board(row["fen"])
        stats = compute_imbalance_stats(board)
        imbalances = compute_imbalances(board, stats)

        if imbalances != row["imbalances"]:
            mismatches += 1
            print(f"  WARNING id={row['id']}: recomputed imbalances {imbalances} != stored {row['imbalances']}, skipping")
            continue

        zone, contributing_axes = compute_zone(board, row["side"], imbalances)
        if zone != row["zone"]:
            mismatches += 1
            print(f"  WARNING id={row['id']}: recomputed zone {zone!r} != stored {row['zone']!r}, skipping")
            continue

        imbalance_explanations = explain_imbalances(stats, imbalances)
        zone_explanation = explain_zone(zone, row["side"], contributing_axes)
        eval_explanation = explain_eval(row["side"], row["magnitude"], row["eval_cp"], stats, imbalances)

        update_explanations(
            supabase_url, supabase_key, row["id"],
            imbalance_explanations, zone_explanation, eval_explanation,
        )

        if (i + 1) % args.batch == 0:
            print(f"  [{i+1}/{len(rows)}] updated …")

    print(f"\nDone. Updated {len(rows) - mismatches}/{len(rows)} rows.")
    if mismatches:
        print(f"  {mismatches} rows skipped due to imbalance mismatch (investigate: chess.js/python-chess version drift?)")


if __name__ == "__main__":
    main()
