#!/usr/bin/env python3
"""
extract_facts_and_explain.py

Generates accurate blunder explanations for all Safe-or-Blunder drills in
Supabase (is_safe = false) using a programmatic facts extraction pipeline.

Explanations are generated from deterministic templates — no LLM required.

USAGE:
    export SUPABASE_URL=...
    export SUPABASE_SERVICE_KEY=...   # service-role key (bypasses RLS)

    python scripts/extract_facts_and_explain.py \\
        [--stockfish /path/to/stockfish] \\
        [--depth 20] \\
        [--batch 50] \\
        [--start-from-id 0]
"""

import argparse
import json
import logging
import os
import sys
from typing import Optional

import chess
import chess.engine
import requests

from templates import pick_template, fill_template, TEMPLATES


# ── Constants ─────────────────────────────────────────────────────────────────

_PLACEHOLDER = "Check if your piece is safe before moving."

PIECE_VALUE = {
    chess.PAWN:   1,
    chess.KNIGHT: 3,
    chess.BISHOP: 3,
    chess.ROOK:   5,
    chess.QUEEN:  9,
    chess.KING:   0,
}

PIECE_CP = {
    chess.PAWN:   100,
    chess.KNIGHT: 300,
    chess.BISHOP: 300,
    chess.ROOK:   500,
    chess.QUEEN:  900,
    chess.KING:   0,
}

PIECE_NAME = {
    chess.PAWN:   "pawn",
    chess.KNIGHT: "knight",
    chess.BISHOP: "bishop",
    chess.ROOK:   "rook",
    chess.QUEEN:  "queen",
    chess.KING:   "king",
}


# ── Facts extraction ──────────────────────────────────────────────────────────

def piece_name(piece: chess.Piece) -> str:
    return PIECE_NAME[piece.piece_type]


def count_material(board: chess.Board, color: chess.Color) -> int:
    total = 0
    for pt in [chess.PAWN, chess.KNIGHT, chess.BISHOP, chess.ROOK, chess.QUEEN]:
        total += len(board.pieces(pt, color)) * PIECE_CP[pt]
    return total


def extract_board_facts(board: chess.Board, side_that_blundered: chess.Color) -> dict:
    """
    Extract tactical facts from a board position.
    Returns: in_check, hanging, forks, pins
    """
    opponent = not side_that_blundered

    # ── Hanging pieces ────────────────────────────────────────────────────────
    hanging = []
    for square, piece in board.piece_map().items():
        if piece.color != side_that_blundered:
            continue
        if piece.piece_type == chess.KING:
            continue
        attackers = board.attackers(opponent, square)
        defenders = board.attackers(side_that_blundered, square)
        if len(attackers) > len(defenders):
            hanging.append({
                "piece":       piece_name(piece),
                "square":      chess.square_name(square),
                "attacked_by": [piece_name(board.piece_at(sq)) for sq in attackers
                                if board.piece_at(sq)],
            })

    hanging.sort(key=lambda h: PIECE_VALUE.get(
        next((pt for pt, n in PIECE_NAME.items() if n == h["piece"]), chess.PAWN), 0
    ), reverse=True)

    # ── Forks ────────────────────────────────────────────────────────────────
    forks = []
    for square, piece in board.piece_map().items():
        if piece.color == side_that_blundered:
            continue
        attacked_valuable = []
        for attacked_sq in board.attacks(square):
            target = board.piece_at(attacked_sq)
            if (target and target.color == side_that_blundered
                    and PIECE_VALUE[target.piece_type] >= 3):
                attacked_valuable.append(piece_name(target))
        if len(attacked_valuable) >= 2:
            forks.append({
                "forking_piece": piece_name(piece),
                "targets":       attacked_valuable,
            })

    # ── Pins ─────────────────────────────────────────────────────────────────
    pins = []
    for square, piece in board.piece_map().items():
        if piece.color != side_that_blundered:
            continue
        if piece.piece_type == chess.KING:
            continue
        if board.is_pinned(side_that_blundered, square):
            pins.append(piece_name(piece))

    return {
        "in_check": board.is_check(),
        "hanging":  hanging,
        "forks":    forks,
        "pins":     pins,
    }


def find_critical_move_index(
    board_after_blunder: chess.Board,
    pv_moves: list[str],
    side_that_blundered: chess.Color,
) -> int:
    temp = board_after_blunder.copy()
    material_baseline = count_material(temp, side_that_blundered)

    for i, uci in enumerate(pv_moves[:8]):
        move = chess.Move.from_uci(uci)
        if move not in temp.legal_moves:
            break
        temp.push(move)

        material_now = count_material(temp, side_that_blundered)
        if material_baseline - material_now > 200:
            return i

        facts = extract_board_facts(temp, side_that_blundered)
        if facts["hanging"]:
            return i

    return 0


def extract_facts_simple(
    blunder_piece: str,
    blunder_captures: Optional[str],
    facts_at_critical: dict,
    material_lost_cp: int,
    pattern_tag: Optional[str],
) -> dict:
    """
    Convert structured Stockfish facts into a flat dict that can be used
    to fill template placeholders. All template keys are populated with
    sensible fallbacks so fill_template never raises.
    """
    # Material description for fallback fields
    material_desc = (
        "queen"        if material_lost_cp > 850 else
        "rook"         if material_lost_cp > 450 else
        "minor piece"  if material_lost_cp > 250 else
        "pawn"         if material_lost_cp > 80  else
        "piece"
    )

    # Base facts — every template key has a fallback
    facts: dict = {
        "tactic_type":   "tactical",
        "main_piece_lost": material_desc,
        # tactical template
        "piece":         material_desc,
        # fork / fork_with_check
        "forking_piece": "opponent piece",
        "target":        material_desc,
        "target1":       material_desc,
        "target2":       "another piece",
        # hanging / pin / skewer / attraction / quietMove / trappedPiece
        "attacker":      "opponent piece",
        "front_piece":   material_desc,
        "behind_piece":  "piece",
        # deflection / overloading / removeTheDefender
        "defender":      material_desc,
    }

    # ── Detection priority: forks with check > forks > hanging > pins ────────
    if facts_at_critical["forks"] and facts_at_critical["in_check"]:
        f = facts_at_critical["forks"][0]
        t0 = f["targets"][0] if f["targets"] else material_desc
        facts.update({
            "tactic_type":   "fork_with_check",
            "forking_piece": f["forking_piece"],
            "target":        t0,
            "piece":         t0,
        })

    elif facts_at_critical["forks"]:
        f = facts_at_critical["forks"][0]
        t0 = f["targets"][0] if len(f["targets"]) > 0 else material_desc
        t1 = f["targets"][1] if len(f["targets"]) > 1 else "another piece"
        facts.update({
            "tactic_type":   "fork",
            "forking_piece": f["forking_piece"],
            "target1":       t0,
            "target2":       t1,
            "piece":         t0,
        })

    elif facts_at_critical["hanging"]:
        h = facts_at_critical["hanging"][0]
        attacker = h["attacked_by"][0] if h["attacked_by"] else "opponent piece"
        facts.update({
            "tactic_type": "hangingPiece",
            "piece":       h["piece"],
            "attacker":    attacker,
            "defender":    h["piece"],
        })

    elif facts_at_critical["pins"]:
        facts.update({
            "tactic_type": "pin",
            "piece":       facts_at_critical["pins"][0],
            "attacker":    "opponent piece",
        })

    # If detection found nothing specific and pattern_tag is a known template,
    # use it (the base fallbacks above are sufficient for generic templates).
    if facts["tactic_type"] == "tactical" and pattern_tag and pattern_tag in TEMPLATES:
        facts["tactic_type"] = pattern_tag

    return facts


# ── Template-based explanation ────────────────────────────────────────────────

def generate_explanation(facts: dict, fen: str) -> str:
    pattern = facts.get("tactic_type", "tactical")
    template = pick_template(pattern, fen)
    return fill_template(template, facts)


# ── Stockfish annotation ──────────────────────────────────────────────────────

def annotate_with_stockfish(
    engine: chess.engine.SimpleEngine,
    fen: str,
    proposed_uci: str,
    depth: int,
    pattern_tag: Optional[str],
) -> dict:
    board = chess.Board(fen)
    blunder_move = chess.Move.from_uci(proposed_uci)

    if blunder_move not in board.legal_moves:
        raise ValueError(f"Blunder move {proposed_uci} is illegal in {fen}")

    side_that_blundered = board.turn

    blunder_piece_obj = board.piece_at(blunder_move.from_square)
    blunder_piece = piece_name(blunder_piece_obj) if blunder_piece_obj else "piece"
    capture_obj = board.piece_at(blunder_move.to_square)
    blunder_captures = piece_name(capture_obj) if capture_obj else None

    board.push(blunder_move)

    info = engine.analyse(board, chess.engine.Limit(depth=depth))
    pv_chess_moves: list[chess.Move] = info.get("pv") or []
    pv_uci = [m.uci() for m in pv_chess_moves]

    temp = board.copy()
    material_before = count_material(temp, side_that_blundered)
    facts_per_move: list[dict] = [extract_board_facts(temp, side_that_blundered)]

    for uci in pv_uci[:6]:
        move = chess.Move.from_uci(uci)
        if move not in temp.legal_moves:
            break
        temp.push(move)
        facts_per_move.append(extract_board_facts(temp, side_that_blundered))

    critical_idx = find_critical_move_index(board, pv_uci, side_that_blundered)
    facts_at_critical = facts_per_move[critical_idx] if critical_idx < len(facts_per_move) else facts_per_move[0]

    final_material = count_material(temp, side_that_blundered)
    material_lost_cp = max(0, material_before - final_material)

    return extract_facts_simple(
        blunder_piece,
        blunder_captures,
        facts_at_critical,
        material_lost_cp,
        pattern_tag,
    )


# ── Supabase helpers ──────────────────────────────────────────────────────────

def fetch_blunder_drills(url: str, key: str) -> list[dict]:
    print("[1/3] Fetching blunder drills from Supabase …")
    all_rows: list[dict] = []
    page_size = 1000
    offset = 0
    headers = {
        "apikey":        key,
        "Authorization": f"Bearer {key}",
        "Content-Type":  "application/json",
    }

    while True:
        params = {
            "select":  "id,fen,proposed_move_san,proposed_move_uci,pattern_tag",
            "is_safe": "eq.false",
            "order":   "id.asc",
            "limit":   str(page_size),
            "offset":  str(offset),
        }
        resp = requests.get(
            f"{url}/rest/v1/safe_or_blunder_drills",
            headers=headers,
            params=params,
            timeout=30,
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

    print(f"  Total blunder drills: {len(all_rows)}")
    return all_rows


def update_explanation(url: str, key: str, drill_id: int, explanation: str) -> None:
    headers = {
        "apikey":        key,
        "Authorization": f"Bearer {key}",
        "Content-Type":  "application/json",
        "Prefer":        "return=minimal",
    }
    resp = requests.patch(
        f"{url}/rest/v1/safe_or_blunder_drills",
        headers=headers,
        params={"id": f"eq.{drill_id}"},
        json={"explanation": explanation},
        timeout=30,
    )
    resp.raise_for_status()


def batch_update(url: str, key: str, updates: list[tuple[int, str]]) -> None:
    for drill_id, explanation in updates:
        update_explanation(url, key, drill_id, explanation)


# ── Main ──────────────────────────────────────────────────────────────────────

def main() -> None:
    parser = argparse.ArgumentParser(
        description="Regenerate blunder drill explanations via Stockfish facts + templates"
    )
    parser.add_argument("--stockfish", default="stockfish",
                        help="Path to Stockfish binary (default: 'stockfish' on PATH)")
    parser.add_argument("--depth",  type=int, default=20,
                        help="Stockfish analysis depth (default: 20)")
    parser.add_argument("--batch",  type=int, default=50,
                        help="Flush updates to Supabase every N drills (default: 50)")
    parser.add_argument("--start-from-id", type=int, default=0,
                        help="Skip drills with id < this value (default: 0 = process all)")
    args = parser.parse_args()

    logging.basicConfig(level=logging.WARNING, format="%(levelname)s: %(message)s")

    supabase_url = os.environ.get("SUPABASE_URL")
    supabase_key = os.environ.get("SUPABASE_SERVICE_KEY")

    if not supabase_url:
        sys.exit("SUPABASE_URL is not set.")
    if not supabase_key:
        sys.exit("SUPABASE_SERVICE_KEY is not set. Use the service-role key (not anon).")

    # 1. Fetch blunder drills
    drills = fetch_blunder_drills(supabase_url, supabase_key)
    if not drills:
        print("No blunder drills found — nothing to do.")
        return

    # 2. Open Stockfish
    print(f"[2/3] Opening Stockfish ({args.stockfish}) …")
    try:
        engine = chess.engine.SimpleEngine.popen_uci(args.stockfish)
    except FileNotFoundError:
        sys.exit(
            f"Stockfish not found at '{args.stockfish}'.\n"
            "Install it (e.g. brew install stockfish) or pass --stockfish /path/to/binary."
        )

    # 3. Generate explanations
    print(f"[3/3] Generating {len(drills)} explanations (Stockfish depth={args.depth}) …")
    pending: list[tuple[int, str]] = []
    placeholder_count = 0

    try:
        for i, drill in enumerate(drills):
            if args.start_from_id and drill["id"] < args.start_from_id:
                continue

            proposed_uci = drill.get("proposed_move_uci") or ""
            fen = drill["fen"]
            pattern_tag = drill.get("pattern_tag")

            if not proposed_uci:
                logging.warning("Drill %s has no proposed_move_uci — skipping.", drill["id"])
                pending.append((drill["id"], _PLACEHOLDER))
                placeholder_count += 1
                continue

            try:
                facts = annotate_with_stockfish(
                    engine,
                    fen,
                    proposed_uci,
                    args.depth,
                    pattern_tag,
                )
            except Exception as exc:
                logging.warning("Stockfish annotation failed for drill %s: %s", drill["id"], exc)
                facts = {
                    "tactic_type": pattern_tag if pattern_tag and pattern_tag in TEMPLATES else "tactical",
                    "piece": "piece",
                    "attacker": "opponent piece",
                    "forking_piece": "opponent piece",
                    "target": "piece",
                    "target1": "piece",
                    "target2": "another piece",
                    "front_piece": "piece",
                    "behind_piece": "piece",
                    "defender": "piece",
                    "main_piece_lost": "piece",
                }

            explanation = generate_explanation(facts, fen)
            pending.append((drill["id"], explanation))

            if (i + 1) % 50 == 0 or i == 0:
                print(
                    f"  [{i+1}/{len(drills)}] id={drill['id']} "
                    f"tactic='{facts['tactic_type']}' → '{explanation[:60]}'"
                )

            if len(pending) >= args.batch:
                print(f"  Flushing {len(pending)} updates …")
                batch_update(supabase_url, supabase_key, pending)
                pending.clear()

    finally:
        engine.quit()

    if pending:
        print(f"  Flushing final {len(pending)} updates …")
        batch_update(supabase_url, supabase_key, pending)

    print(f"\nDone.")
    print(f"  Updated:  {len(drills)} drills")
    if placeholder_count:
        print(f"  Fallback: {placeholder_count} drills used placeholder explanation")


if __name__ == "__main__":
    main()
