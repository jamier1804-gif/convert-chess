#!/usr/bin/env python3
"""
regenerate_safe_explanations.py

Re-generates explanations for all safe drills in Supabase using the updated
_SAFE_PROMPT that avoids describing king escapes or specific defensive moves,
and instead explains WHY the position is structurally safe.

USAGE:
    export ANTHROPIC_API_KEY=...
    export SUPABASE_URL=...
    export SUPABASE_SERVICE_KEY=...   # service-role key (bypasses RLS)

    python scripts/regenerate_safe_explanations.py \\
        [--batch 50]

WHAT IT DOES:
    1. Reads all safe drills from Supabase (is_safe = true).
    2. For each drill, calls Claude with the updated _SAFE_PROMPT.
    3. Updates the explanation column in Supabase via the REST API.
    ~400 drills at 10 req/s ≈ 5 minutes.
"""

import argparse
import logging
import os
import sys
import time

import chess
import anthropic
import requests


# ── Constants ─────────────────────────────────────────────────────────────────

CLAUDE_MODEL  = "claude-sonnet-4-20250514"
CLAUDE_TOKENS = 150
RATE_LIMIT_S  = 0.1   # 10 req/s

_SAFE_PROMPT = """\
You are a chess coach explaining a move to a player rated around 1000 ELO.

Position FEN: {fen}
The player considered the move: {proposed_san}
Move type: {move_type}
Stockfish confirms the position only changes by {eval_delta} centipawns after this move.
After {proposed_san}, the opponent's most threatening responses are: {opponent_top3}

Write exactly one sentence (max 25 words) explaining WHY the move is structurally safe. \
Do NOT describe specific king moves, escape squares, or defensive responses. \
Do NOT say things like "the king escapes to f7" or "you can play Kg8". \
Instead explain WHY the move is structurally safe — for example: the piece is well \
protected, the attack has no forcing continuation, the threatened piece can simply move, \
or the opponent has no follow-up. \
Do not start with "This move" or "The move".

Examples of good explanations:
- "Although your knight looks exposed on e5, the pawn on d4 fully protects it and \
Black has no forcing way to attack it further."
- "Moving the bishop away looks risky, but the opponent's attack has no forcing \
continuation and your rook on e1 already covers the back rank."
- "The piece on c6 is well protected by two pawns, so the apparent threat has no \
real follow-up."
"""

_PLACEHOLDER = "Check if your piece is safe before moving."

_PIECE_VALUE = {
    chess.QUEEN: 9, chess.ROOK: 5, chess.BISHOP: 3,
    chess.KNIGHT: 3, chess.PAWN: 1, chess.KING: 0,
}


# ── Chess helpers ─────────────────────────────────────────────────────────────

def _move_type(fen: str, uci: str) -> str:
    """Return "capture", "check", or "quiet move" for the proposed safe move."""
    try:
        board = chess.Board(fen)
        move  = chess.Move.from_uci(uci)
        if board.is_capture(move):
            return "capture"
        if board.gives_check(move):
            return "check"
        return "quiet move"
    except Exception:
        return "move"


def _opponent_top3_san(fen: str, safe_uci: str) -> list[str]:
    """
    Return the 3 most threatening opponent responses after the safe move, as SAN.
    Ordered by: captures (highest-value first) → checks → quiet (centralised first).
    """
    try:
        board = chess.Board(fen)
        board.push(chess.Move.from_uci(safe_uci))

        def priority(m: chess.Move):
            captured = board.piece_at(m.to_square)
            if captured:
                return (0, -_PIECE_VALUE.get(captured.piece_type, 0))
            if board.gives_check(m):
                return (1, 0)
            f = chess.square_file(m.to_square)
            r = chess.square_rank(m.to_square)
            dist = abs(3.5 - f) + abs(3.5 - r)
            return (2, dist)

        top = sorted(board.legal_moves, key=priority)[:3]
        return [board.san(m) for m in top]
    except Exception:
        return []


# ── Claude explanation ────────────────────────────────────────────────────────

def generate_explanation(client: anthropic.Anthropic, drill: dict) -> str:
    top3      = _opponent_top3_san(drill["fen"], drill["proposed_move_uci"])
    eval_delta = drill.get("eval_delta") or 0

    prompt = _SAFE_PROMPT.format(
        fen           = drill["fen"],
        proposed_san  = drill["proposed_move_san"],
        move_type     = _move_type(drill["fen"], drill["proposed_move_uci"]),
        eval_delta    = eval_delta,
        opponent_top3 = ", ".join(top3) if top3 else "no notable threats",
    )

    for attempt in range(2):
        try:
            resp = client.messages.create(
                model      = CLAUDE_MODEL,
                max_tokens = CLAUDE_TOKENS,
                messages   = [{"role": "user", "content": prompt}],
            )
            return resp.content[0].text.strip()
        except Exception as e:
            logging.warning("Claude API attempt %d failed: %s", attempt + 1, e)
            if attempt == 0:
                time.sleep(3)

    return _PLACEHOLDER


# ── Supabase helpers ──────────────────────────────────────────────────────────

def fetch_safe_drills(url: str, key: str) -> list[dict]:
    """Fetch all safe drills from Supabase via REST API (handles pagination)."""
    print("[1/3] Fetching safe drills from Supabase …")
    all_rows: list[dict] = []
    page_size = 1000
    offset    = 0

    headers = {
        "apikey":        key,
        "Authorization": f"Bearer {key}",
        "Content-Type":  "application/json",
    }

    while True:
        params = {
            "select":  "id,fen,proposed_move_san,proposed_move_uci,pattern_tag",
            "is_safe": "eq.true",
            "order":   "id.asc",
            "limit":   str(page_size),
            "offset":  str(offset),
        }
        resp = requests.get(
            f"{url}/rest/v1/safe_or_blunder_drills",
            headers = headers,
            params  = params,
            timeout = 30,
        )
        resp.raise_for_status()
        rows = resp.json()
        if not rows:
            break
        all_rows.extend(rows)
        if len(rows) < page_size:
            break
        offset += page_size
        print(f"  fetched {len(all_rows)} so far …")

    print(f"  Total safe drills: {len(all_rows)}")
    return all_rows


def update_explanation(url: str, key: str, drill_id: int, explanation: str) -> None:
    """PATCH a single row's explanation in Supabase."""
    headers = {
        "apikey":        key,
        "Authorization": f"Bearer {key}",
        "Content-Type":  "application/json",
        "Prefer":        "return=minimal",
    }
    resp = requests.patch(
        f"{url}/rest/v1/safe_or_blunder_drills",
        headers = headers,
        params  = {"id": f"eq.{drill_id}"},
        json    = {"explanation": explanation},
        timeout = 10,
    )
    resp.raise_for_status()


def batch_update(url: str, key: str, updates: list[tuple[int, str]]) -> None:
    """Flush a batch of (id, explanation) updates to Supabase."""
    for drill_id, explanation in updates:
        update_explanation(url, key, drill_id, explanation)


# ── Main ──────────────────────────────────────────────────────────────────────

def main() -> None:
    parser = argparse.ArgumentParser(description="Regenerate safe drill explanations")
    parser.add_argument("--batch", type=int, default=50,
                        help="Flush updates to Supabase every N drills (default: 50)")
    args = parser.parse_args()

    logging.basicConfig(level=logging.WARNING, format="%(levelname)s: %(message)s")

    supabase_url = os.environ.get("SUPABASE_URL")
    supabase_key = os.environ.get("SUPABASE_SERVICE_KEY")
    api_key      = os.environ.get("ANTHROPIC_API_KEY")

    if not supabase_url:
        sys.exit("SUPABASE_URL is not set.")
    if not supabase_key:
        sys.exit("SUPABASE_SERVICE_KEY is not set. Use the service-role key (not anon).")
    if not api_key:
        sys.exit("ANTHROPIC_API_KEY is not set.")

    # 1. Fetch safe drills
    drills = fetch_safe_drills(supabase_url, supabase_key)
    if not drills:
        print("No safe drills found — nothing to do.")
        return

    # 2. Generate explanations + batch-update Supabase
    print(f"\n[2/3] Generating {len(drills)} explanations via {CLAUDE_MODEL} …")
    client  = anthropic.Anthropic(api_key=api_key)
    pending: list[tuple[int, str]] = []
    placeholder_count = 0

    for i, drill in enumerate(drills):
        explanation = generate_explanation(client, drill)
        if explanation == _PLACEHOLDER:
            placeholder_count += 1

        pending.append((drill["id"], explanation))

        if len(pending) >= args.batch:
            print(f"  [{i+1}/{len(drills)}] flushing {len(pending)} updates …")
            batch_update(supabase_url, supabase_key, pending)
            pending.clear()

        time.sleep(RATE_LIMIT_S)

    # Flush remainder
    if pending:
        print(f"  Flushing final {len(pending)} updates …")
        batch_update(supabase_url, supabase_key, pending)

    # 3. Summary
    print(f"\n[3/3] Done.")
    print(f"  Updated : {len(drills)} safe drill explanations")
    if placeholder_count:
        print(f"  Fallback: {placeholder_count} drills used placeholder explanation")


if __name__ == "__main__":
    main()
