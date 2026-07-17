#!/usr/bin/env python3
"""
audit_safe_drills.py

Audits is_safe=true rows in Supabase using Stockfish (depth 15).
Flags drills for deletion if:
  - The baseline position is already losing (< -150 cp from mover's POV)
  - The proposed move drops the eval by more than 20 cp (move isn't safe enough)

USAGE:
    SUPABASE_URL=... SUPABASE_SERVICE_KEY=... python scripts/audit_safe_drills.py

Stockfish must be installed: brew install stockfish
"""

import os
import sys
from collections import defaultdict

import chess
import chess.engine
import requests


# ── Constants ─────────────────────────────────────────────────────────────────

STOCKFISH_DEPTH   = 15
BASELINE_FLOOR_CP = -150   # drills where the position is already this bad get deleted
MAX_DROP_CP       = -20    # drills where the move drops eval by more than this get deleted
PAGE_SIZE         = 1000


# ── Stockfish ─────────────────────────────────────────────────────────────────

def _open_stockfish() -> chess.engine.SimpleEngine:
    for path in (
        "stockfish",
        "/opt/homebrew/bin/stockfish",
        "/usr/local/bin/stockfish",
        "/usr/bin/stockfish",
    ):
        try:
            return chess.engine.SimpleEngine.popen_uci(path)
        except (FileNotFoundError, chess.engine.EngineError):
            continue
    sys.exit(
        "Stockfish binary not found.\n"
        "  macOS : brew install stockfish\n"
        "  Linux : sudo apt install stockfish"
    )


# ── Supabase helpers ──────────────────────────────────────────────────────────

def _headers(service_key: str) -> dict:
    return {
        "apikey":        service_key,
        "Authorization": f"Bearer {service_key}",
        "Content-Type":  "application/json",
    }


def fetch_safe_drills(supabase_url: str, service_key: str) -> list[dict]:
    """Fetch all is_safe=true rows, paginating as needed."""
    url     = f"{supabase_url}/rest/v1/safe_or_blunder_drills"
    headers = _headers(service_key)
    drills  = []
    offset  = 0

    while True:
        params = {
            "is_safe": "eq.true",
            "select":  "*",
            "limit":   PAGE_SIZE,
            "offset":  offset,
        }
        r = requests.get(url, headers=headers, params=params, timeout=30)
        r.raise_for_status()
        page = r.json()
        drills.extend(page)
        if len(page) < PAGE_SIZE:
            break
        offset += PAGE_SIZE
        print(f"  … fetched {len(drills)} so far")

    return drills


def count_safe_drills(supabase_url: str, service_key: str) -> int:
    """Return the current count of is_safe=true rows using a HEAD request."""
    headers = {**_headers(service_key), "Prefer": "count=exact"}
    url     = f"{supabase_url}/rest/v1/safe_or_blunder_drills"
    params  = {"is_safe": "eq.true", "select": "id"}
    r = requests.get(url, headers=headers, params=params, timeout=30)
    r.raise_for_status()
    # Content-Range: 0-999/1234
    cr = r.headers.get("Content-Range", "")
    return int(cr.split("/")[1]) if "/" in cr else len(r.json())


def delete_drills(supabase_url: str, service_key: str, ids: list[int]) -> None:
    """Delete rows by id, batching to stay within URL length limits."""
    url     = f"{supabase_url}/rest/v1/safe_or_blunder_drills"
    headers = _headers(service_key)
    batch_size = 500

    for start in range(0, len(ids), batch_size):
        batch    = ids[start : start + batch_size]
        ids_str  = ",".join(str(i) for i in batch)
        params   = {"id": f"in.({ids_str})"}
        r = requests.delete(url, headers=headers, params=params, timeout=30)
        r.raise_for_status()
        end = min(start + batch_size, len(ids))
        print(f"  Deleted rows {start + 1}–{end}")


# ── Evaluation ────────────────────────────────────────────────────────────────

def audit_drill(
    engine: chess.engine.SimpleEngine,
    drill:  dict,
) -> tuple[str | None, int | None, int | None]:
    """
    Evaluate the drill position before and after the proposed move.

    Returns (reason, before_cp, after_cp):
      - reason is None  → drill passes (keep it)
      - reason is str   → drill should be deleted for this reason
      - before_cp / after_cp may be None when evaluation is not available
    """
    fen = drill.get("fen", "")
    uci = drill.get("proposed_move_uci", "")

    # ── Parse position ────────────────────────────────────────────────────────
    try:
        board = chess.Board(fen)
        move  = chess.Move.from_uci(uci)
    except Exception as exc:
        return f"invalid_fen_or_uci ({exc})", None, None

    if move not in board.legal_moves:
        return "illegal_proposed_move", None, None

    mover = board.turn
    limit = chess.engine.Limit(depth=STOCKFISH_DEPTH)

    # ── Baseline: eval before the proposed move ───────────────────────────────
    try:
        base_info = engine.analyse(board, limit)
    except Exception as exc:
        return f"stockfish_error ({exc})", None, None

    before_cp = base_info["score"].pov(mover).score(mate_score=10_000)
    if before_cp is None:
        # Forced mate already exists — position is effectively decided
        return "forced_mate_in_position", None, None

    if before_cp < BASELINE_FLOOR_CP:
        return "baseline_losing", before_cp, None

    # ── After: eval after the proposed move ───────────────────────────────────
    board.push(move)
    try:
        after_info = engine.analyse(board, limit)
    except Exception as exc:
        return f"stockfish_error_after_move ({exc})", before_cp, None

    # Use .pov(mover) so the sign convention stays relative to the original mover
    after_cp = after_info["score"].pov(mover).score(mate_score=10_000)
    if after_cp is None:
        return "forced_mate_after_move", before_cp, None

    delta = after_cp - before_cp
    if delta < MAX_DROP_CP:
        return "eval_drop_too_large", before_cp, after_cp

    return None, before_cp, after_cp


# ── Main ──────────────────────────────────────────────────────────────────────

def main() -> None:
    supabase_url = os.environ.get("SUPABASE_URL")
    service_key  = os.environ.get("SUPABASE_SERVICE_KEY")

    if not supabase_url:
        sys.exit("SUPABASE_URL is not set.")
    if not service_key:
        sys.exit("SUPABASE_SERVICE_KEY is not set.")

    # ── Step 1: Fetch ─────────────────────────────────────────────────────────
    print("[1/4] Fetching safe drills from Supabase …")
    drills = fetch_safe_drills(supabase_url, service_key)
    print(f"  Fetched {len(drills)} safe drills.")

    if not drills:
        print("No safe drills found. Nothing to audit.")
        return

    # ── Step 2: Evaluate with Stockfish ───────────────────────────────────────
    print(f"\n[2/4] Evaluating with Stockfish depth {STOCKFISH_DEPTH} …")
    engine = _open_stockfish()

    flagged:  list[dict]        = []
    by_reason: dict[str, list]  = defaultdict(list)

    try:
        for i, drill in enumerate(drills, 1):
            reason, before_cp, after_cp = audit_drill(engine, drill)

            if reason is not None:
                flagged.append(drill)
                by_reason[reason].append({
                    "id":        drill.get("id"),
                    "before_cp": before_cp,
                    "after_cp":  after_cp,
                })

            if i % 50 == 0 or i == len(drills):
                print(f"  {i}/{len(drills)} evaluated  |  flagged: {len(flagged)}")
    finally:
        engine.quit()

    # ── Step 3: Summary ───────────────────────────────────────────────────────
    print("\n[3/4] Audit summary")
    print("=" * 55)
    print(f"  Total safe drills evaluated : {len(drills)}")
    print(f"  Flagged for deletion        : {len(flagged)}")
    print(f"  Would remain after deletion : {len(drills) - len(flagged)}")

    if by_reason:
        print("\n  Breakdown by deletion reason:")
        for reason, items in sorted(by_reason.items(), key=lambda x: -len(x[1])):
            label = {
                "baseline_losing":      f"position already ≤ {BASELINE_FLOOR_CP} cp",
                "eval_drop_too_large":  f"move drops eval by > {abs(MAX_DROP_CP)} cp",
                "forced_mate_in_position": "forced mate already in position",
                "forced_mate_after_move":  "forced mate introduced by move",
                "illegal_proposed_move":   "proposed move is illegal",
            }.get(reason, reason)
            print(f"    {label:<45s}: {len(items)}")

    if not flagged:
        print("\nAll safe drills passed — nothing to delete.")
        return

    # ── Step 4: Confirm and delete ────────────────────────────────────────────
    print()
    answer = input(f"Delete {len(flagged)} drills? (y/n): ").strip().lower()
    if answer != "y":
        print("Aborted. No rows deleted.")
        return

    print("\n[4/4] Deleting flagged drills …")
    ids = [d["id"] for d in flagged if d.get("id") is not None]
    delete_drills(supabase_url, service_key, ids)

    remaining = count_safe_drills(supabase_url, service_key)
    print(f"\nDone. {remaining} safe drills remain in Supabase.")


if __name__ == "__main__":
    main()
