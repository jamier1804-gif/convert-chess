#!/usr/bin/env python3
"""
regenerate_explanations.py

Re-generates explanations for all blunder drills in Supabase using
Stockfish depth-20 annotation before calling Claude.

USAGE:
    export ANTHROPIC_API_KEY=...
    export SUPABASE_URL=...
    export SUPABASE_SERVICE_KEY=...   # service-role key (bypasses RLS)

    python scripts/regenerate_explanations.py \\
        [--stockfish /path/to/stockfish] \\
        [--depth 20] \\
        [--batch 50]

WHAT IT DOES:
    1. Reads all blunder drills from Supabase (is_safe = false).
    2. For each drill, plays the blunder move then runs Stockfish at depth 20.
    3. Extracts PV as SAN, material changes, captures, and check involvement.
    4. Passes a structured annotation dict to Claude with a tight prompt.
    5. Validates the explanation contains no coordinate notation; retries once.
    6. Updates the explanation column in Supabase via the REST API.
"""

import argparse
import json
import logging
import os
import re
import sys
import time
from typing import Optional

import chess
import chess.engine
import anthropic
import requests


# ── Constants ─────────────────────────────────────────────────────────────────

CLAUDE_MODEL  = "claude-sonnet-4-20250514"
CLAUDE_TOKENS = 150
RATE_LIMIT_S  = 0.1   # 10 req/s

_COORD_RE = re.compile(r'\b[A-Ha-h][1-8]\b|[KQRBN][a-h][1-8]')

_BLUNDER_PROMPT = """\
Write one sentence (max 20 words) explaining why this chess move loses material.

Here are the verified facts from chess engine analysis:
- The blunder: {blunder_move}
- Opponent's response: {response}
- What gets captured: {what_was_captured}
- Material lost: {material_result}
- Tactic used: {tactic}
- Involves check: {involves_check}

Write in plain English, no coordinate notation, describe only what is in the facts above.
Example: "Your knight lands undefended and the bishop captures it for free."
"""

_PLACEHOLDER = "Check if your piece is safe before moving."

_PIECE_VALUE = {
    chess.PAWN:   1,
    chess.KNIGHT: 3,
    chess.BISHOP: 3,
    chess.ROOK:   5,
    chess.QUEEN:  9,
    chess.KING:   0,
}

_CENTIPAWN_VALUE = {
    chess.PAWN:   100,
    chess.KNIGHT: 300,
    chess.BISHOP: 300,
    chess.ROOK:   500,
    chess.QUEEN:  900,
    chess.KING:   0,
}

_PIECE_NAME = {
    chess.PAWN:   "pawn",
    chess.KNIGHT: "knight",
    chess.BISHOP: "bishop",
    chess.ROOK:   "rook",
    chess.QUEEN:  "queen",
    chess.KING:   "king",
}


# ── Facts extraction helpers ──────────────────────────────────────────────────

def piece_name(piece: chess.Piece) -> str:
    color = "white" if piece.color == chess.WHITE else "black"
    return f"{color} {_PIECE_NAME[piece.piece_type]}"


def count_material(board: chess.Board, color: chess.Color) -> int:
    """Return total centipawn material for the given color (king excluded)."""
    total = 0
    for piece_type in [chess.PAWN, chess.KNIGHT, chess.BISHOP, chess.ROOK, chess.QUEEN]:
        total += len(board.pieces(piece_type, color)) * _CENTIPAWN_VALUE[piece_type]
    return total


def count_attacked_valuable(board: chess.Board, square: chess.Square) -> int:
    """Count opponent pieces of value >= knight attacked by the piece on `square`."""
    piece = board.piece_at(square)
    if not piece:
        return 0
    opponent_color = not piece.color
    attacked_count = 0
    for sq in board.attacks(square):
        target = board.piece_at(sq)
        if target and target.color == opponent_color and _PIECE_VALUE[target.piece_type] >= 3:
            attacked_count += 1
    return attacked_count


def detect_tactic(
    board: chess.Board,
    blunder_move: chess.Move,
    pv_moves: list[str],
) -> str:
    """Detect the tactic used after the blunder from position, not Lichess tag."""
    temp = board.copy()
    temp.push(blunder_move)

    if pv_moves:
        response = chess.Move.from_uci(pv_moves[0])
        if response in temp.legal_moves:
            response_dest = response.to_square
            temp2 = temp.copy()
            temp2.push(response)
            # Fork: response piece now attacks 2+ valuable opponent pieces
            if count_attacked_valuable(temp2, response_dest) >= 2:
                return "fork"

    # Check for pinned pieces in post-blunder position
    for sq in chess.SQUARES:
        piece = temp.piece_at(sq)
        if piece and piece.color == temp.turn and temp.is_pinned(piece.color, sq):
            return "pin"

    # Check for hanging pieces (undefended pieces under attack)
    for sq in chess.SQUARES:
        piece = temp.piece_at(sq)
        if piece and piece.color == temp.turn:
            attackers = temp.attackers(not piece.color, sq)
            defenders = temp.attackers(piece.color, sq)
            if attackers and not defenders and _PIECE_VALUE[piece.piece_type] >= 3:
                return "hangingPiece"

    return "tactical"


def extract_facts(
    board: chess.Board,
    blunder_uci: str,
    pv_moves: list[str],
) -> dict:
    """
    Replay the blunder and PV to extract structured English facts about what happens.
    `board` is the position BEFORE the blunder is played.
    `pv_moves` is a list of UCI strings (Stockfish best response line).
    """
    facts: dict = {
        "blunder_move":      "",
        "response":          "",
        "what_was_captured": "",
        "material_result":   "",
        "critical_moment":   "",
        "tactic":            "",
        "involves_check":    False,
        "is_mate":           False,
    }

    blunder_move = chess.Move.from_uci(blunder_uci)
    blunder_piece = board.piece_at(blunder_move.from_square)
    capture_on_blunder = board.piece_at(blunder_move.to_square)

    if blunder_piece:
        if capture_on_blunder:
            facts["blunder_move"] = (
                f"{piece_name(blunder_piece)} captures {piece_name(capture_on_blunder)}"
            )
        else:
            facts["blunder_move"] = (
                f"{piece_name(blunder_piece)} moves to "
                f"{chess.square_name(blunder_move.to_square)}"
            )
    else:
        facts["blunder_move"] = f"move {blunder_uci}"

    # Replay blunder, then walk the PV
    temp_board = board.copy()
    temp_board.push(blunder_move)

    blundering_color = board.turn
    material_before = count_material(temp_board, blundering_color)
    critical_move: Optional[int] = None

    for i, move_uci in enumerate(pv_moves[:6]):
        move = chess.Move.from_uci(move_uci)
        if move not in temp_board.legal_moves:
            break

        mover = temp_board.piece_at(move.from_square)
        captured = temp_board.piece_at(move.to_square)

        if captured and mover:
            capture_desc = f"{piece_name(mover)} captures {piece_name(captured)}"
            if i == 0:
                facts["response"] = capture_desc
                facts["what_was_captured"] = piece_name(captured)
        elif mover and i == 0 and not facts["response"]:
            facts["response"] = f"{piece_name(mover)} moves"

        temp_board.push(move)

        if temp_board.is_check():
            facts["involves_check"] = True
        if temp_board.is_checkmate():
            facts["is_mate"] = True

        material_after = count_material(temp_board, blundering_color)
        if material_before - material_after > 200 and critical_move is None:
            critical_move = i + 1
            facts["critical_moment"] = f"move {critical_move}"

    # Tactic
    facts["tactic"] = detect_tactic(board, blunder_move, pv_moves)

    # Material result (in points for readability)
    final_material = count_material(temp_board, blundering_color)
    net_loss_cp = material_before - final_material
    net_loss_pts = round(net_loss_cp / 100)
    if net_loss_pts > 0:
        facts["material_result"] = f"net loss of {net_loss_pts} point{'s' if net_loss_pts != 1 else ''}"
    elif net_loss_cp > 0:
        facts["material_result"] = f"net loss of {net_loss_cp} centipawns"
    else:
        facts["material_result"] = "no immediate material loss (positional)"

    return facts


# ── Stockfish annotation ──────────────────────────────────────────────────────

def annotate_with_stockfish(
    engine: chess.engine.SimpleEngine,
    fen: str,
    proposed_uci: str,
    depth: int,
    pattern_tag: str,
) -> dict:
    """
    Play the blunder move, then ask Stockfish for the best response.
    Returns a structured facts dict ready for the Claude prompt.
    """
    try:
        board = chess.Board(fen)
        blunder = chess.Move.from_uci(proposed_uci)
        if blunder not in board.legal_moves:
            raise ValueError(f"Blunder move {proposed_uci} is illegal in position {fen}")

        # Run Stockfish on the post-blunder position
        post_blunder_board = board.copy()
        post_blunder_board.push(blunder)
        info = engine.analyse(post_blunder_board, chess.engine.Limit(depth=depth))
        pv_chess_moves: list[chess.Move] = info.get("pv") or []
        pv_uci = [m.uci() for m in pv_chess_moves]

        facts = extract_facts(board, proposed_uci, pv_uci)
        # Preserve combination_length for progress display
        facts["combination_length"] = len(pv_uci)
        return facts

    except Exception as exc:
        logging.warning("Stockfish annotation failed: %s", exc)
        return {
            "blunder_move":      "unknown",
            "response":          "unknown",
            "what_was_captured": "unknown",
            "material_result":   "unknown",
            "critical_moment":   "",
            "tactic":            pattern_tag or "tactical",
            "involves_check":    False,
            "is_mate":           False,
            "combination_length": 0,
        }


# ── Claude explanation ────────────────────────────────────────────────────────

def _has_coords(text: str) -> bool:
    return bool(_COORD_RE.search(text))


def generate_explanation(
    client: anthropic.Anthropic,
    annotation: dict,
) -> str:
    prompt = _BLUNDER_PROMPT.format(
        blunder_move      = annotation["blunder_move"],
        response          = annotation["response"] or "opponent recaptures",
        what_was_captured = annotation["what_was_captured"] or "your piece",
        material_result   = annotation["material_result"],
        tactic            = annotation["tactic"],
        involves_check    = annotation["involves_check"],
    )

    for attempt in range(2):
        try:
            resp = client.messages.create(
                model      = CLAUDE_MODEL,
                max_tokens = CLAUDE_TOKENS,
                messages   = [{"role": "user", "content": prompt}],
            )
            text = resp.content[0].text.strip()

            if _has_coords(text):
                logging.warning(
                    "Coordinate notation found in explanation (attempt %d): %s",
                    attempt + 1, text,
                )
                if attempt == 0:
                    time.sleep(1)
                    continue   # retry once
                # Second attempt also had coords — fall through to placeholder
                logging.warning("Coordinate notation still present after retry — using placeholder.")
                return _PLACEHOLDER

            return text

        except Exception as e:
            logging.warning("Claude API attempt %d failed: %s", attempt + 1, e)
            if attempt == 0:
                time.sleep(3)

    return _PLACEHOLDER


# ── Supabase helpers ──────────────────────────────────────────────────────────

def fetch_blunder_drills(url: str, key: str) -> list[dict]:
    """Fetch all blunder drills from Supabase via REST API (handles pagination)."""
    print("[1/3] Fetching blunder drills from Supabase …")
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
            "is_safe": "eq.false",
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

    print(f"  Total blunder drills: {len(all_rows)}")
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
    parser = argparse.ArgumentParser(description="Regenerate blunder drill explanations via Stockfish + Claude")
    parser.add_argument("--stockfish", default="stockfish",
                        help="Path to Stockfish binary (default: 'stockfish' on PATH)")
    parser.add_argument("--depth",  type=int, default=20,
                        help="Stockfish analysis depth (default: 20)")
    parser.add_argument("--batch",  type=int, default=50,
                        help="Flush updates to Supabase every N drills (default: 50)")
    parser.add_argument("--start-from-id", type=int, default=0,
                        help="Skip drills with id less than this value (default: 0 = process all)")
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

    # 1. Fetch blunder drills
    drills = fetch_blunder_drills(supabase_url, supabase_key)
    if not drills:
        print("No blunder drills found — nothing to do.")
        return

    # 2. Open Stockfish engine
    print(f"[2/3] Opening Stockfish engine ({args.stockfish}) …")
    try:
        engine = chess.engine.SimpleEngine.popen_uci(args.stockfish)
    except FileNotFoundError:
        sys.exit(
            f"Stockfish not found at '{args.stockfish}'.\n"
            "Install it (e.g. brew install stockfish) or pass --stockfish /path/to/binary."
        )

    # 3. Generate explanations + batch-update Supabase
    print(f"[3/3] Generating {len(drills)} explanations (Stockfish depth={args.depth}) …")
    client  = anthropic.Anthropic(api_key=api_key)
    pending: list[tuple[int, str]] = []
    placeholder_count = 0
    coord_retry_count = 0

    try:
        for i, drill in enumerate(drills):
            if args.start_from_id and drill["id"] < args.start_from_id:
                continue

            proposed_uci = drill.get("proposed_move_uci") or ""
            if not proposed_uci:
                logging.warning("Drill %s has no proposed_move_uci — skipping.", drill["id"])
                pending.append((drill["id"], _PLACEHOLDER))
                placeholder_count += 1
                continue

            annotation = annotate_with_stockfish(
                engine,
                drill["fen"],
                proposed_uci,
                args.depth,
                drill.get("pattern_tag", "tactical"),
            )

            explanation = generate_explanation(client, annotation)
            if explanation == _PLACEHOLDER:
                placeholder_count += 1

            pending.append((drill["id"], explanation))

            if (i + 1) % 10 == 0 or i == 0:
                tactic_preview = annotation.get("tactic", "?")
                print(
                    f"  [{i+1}/{len(drills)}] id={drill['id']} "
                    f"tactic='{tactic_preview}' → '{explanation[:60]}'"
                )

            if len(pending) >= args.batch:
                print(f"  Flushing {len(pending)} updates …")
                batch_update(supabase_url, supabase_key, pending)
                pending.clear()

            time.sleep(RATE_LIMIT_S)

    finally:
        engine.quit()

    # Flush remainder
    if pending:
        print(f"  Flushing final {len(pending)} updates …")
        batch_update(supabase_url, supabase_key, pending)

    print(f"\nDone.")
    print(f"  Updated : {len(drills)} explanations")
    if placeholder_count:
        print(f"  Fallback: {placeholder_count} drills used placeholder explanation")


if __name__ == "__main__":
    main()
