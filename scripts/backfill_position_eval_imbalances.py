#!/usr/bin/env python3
"""
backfill_position_eval_imbalances.py

Recomputes `imbalances` (and the `zone` + explanation fields derived from
them) for every row in `position_eval_drills`, using the corrected
piece-activity mobility formula in generate_position_eval_v5.py (N/B/R/Q
moves only — the old formula counted every legal move including pawn
pushes and king shuffles, which let a side with a wall of free pawn moves
outscore a side with a genuinely dangerous piece attack).

Unlike backfill_position_eval_explanations.py, this does NOT skip rows
where the recomputed imbalances differ from what's stored — a mismatch is
exactly what this script exists to fix. It reports how many rows had their
`piece_activity` (and `zone`) verdict flip, so the size of the correction
is visible.

USAGE:
    export SUPABASE_URL=...
    export SUPABASE_SERVICE_KEY=...   # service-role key (bypasses RLS)

    python scripts/backfill_position_eval_imbalances.py [--batch 200] [--dry-run]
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


def update_row(
    url: str,
    key: str,
    row_id: int,
    imbalances: dict,
    zone: str | None,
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
            "imbalances": imbalances,
            "zone": zone,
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
    parser.add_argument("--dry-run", action="store_true", help="recompute and report, but don't PATCH")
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

    verb = "Recomputing" if args.dry_run else "Recomputing + updating"
    print(f"\n[2/2] {verb} {len(rows)} rows …")
    activity_flips = 0
    zone_flips = 0
    any_flips = 0
    for i, row in enumerate(rows):
        board = chess.Board(row["fen"])
        stats = compute_imbalance_stats(board)
        imbalances = compute_imbalances(board, stats)
        zone, contributing_axes = compute_zone(board, row["side"], imbalances)

        old_imbalances = row.get("imbalances") or {}
        if imbalances.get("piece_activity") != old_imbalances.get("piece_activity"):
            activity_flips += 1
        if zone != row.get("zone"):
            zone_flips += 1
        if imbalances != old_imbalances or zone != row.get("zone"):
            any_flips += 1

        imbalance_explanations = explain_imbalances(stats, imbalances)
        zone_explanation = explain_zone(zone, row["side"], contributing_axes)
        eval_explanation = explain_eval(row["side"], row["magnitude"], row["eval_cp"], stats, imbalances)

        if not args.dry_run:
            update_row(
                supabase_url, supabase_key, row["id"],
                imbalances, zone, imbalance_explanations, zone_explanation, eval_explanation,
            )

        if (i + 1) % args.batch == 0:
            print(f"  [{i+1}/{len(rows)}] processed …")

    print(f"\nDone. {'Would update' if args.dry_run else 'Updated'} {len(rows)} rows.")
    print(f"  piece_activity verdict changed on {activity_flips}/{len(rows)} rows "
          f"({100 * activity_flips / len(rows):.0f}%)")
    print(f"  zone changed on {zone_flips}/{len(rows)} rows")
    print(f"  any field changed on {any_flips}/{len(rows)} rows")


if __name__ == "__main__":
    main()
