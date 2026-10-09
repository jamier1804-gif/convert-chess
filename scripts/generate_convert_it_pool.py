#!/usr/bin/env python3
"""
generate_convert_it_pool.py

Builds static/convert-it-pool.json for Convert It — real positions
instead of procedural generation.

Why: a procedurally scattered position that lands at +2 to +3 is usually
winning for a crude reason (an unstoppable passed pawn, a trapped piece,
a king-safety accident from random clustering). A real position at the
same eval is winning for structural reasons (a better rook, weak pawns,
an outside majority) and actually requires technique. Same number,
completely different experience — that's the whole bug this file exists
to fix.

Four archetypes, three sources:
  - rook-pawn-vs-rook: curated Lichess study chapters (Lucena, Philidor,
    Vancura, etc.) — hand-authored instructive positions, not mined.
    Verified via the exact Lichess tablebase (all <=7 men by construction).
  - up-pawn-rook-endgame: mined from real games at deep ply — rook
    endings with pawns still on both sides occur late in real games, not
    in the ply 12-70 range the other archetypes use.
  - queen-vs-rook / up-exchange-pieces: mined from real games at ply
    12-70, material-signature classified, 10+ pieces on the board
    required (the mechanical proxy for "not a bare mate-in-3 or pawn
    race" — see the project conversation this pipeline came out of).

Every mined candidate is verified twice with the same acceptance gate the
live app used to apply per-round: its own eval must land in the
archetype's band (cp band, capped everywhere at MAX_CP_CEILING — or a DTZ
band if it happens to be tablebase-exact at <=7 men), AND the position
after the defender's own actual best reply must also still land in band.
This mirrors the app's own former live two-stage validation, just
performed once here instead of on every round.

Each accepted entry also gets a computed difficulty (0-1, from where its
eval/DTZ sits within the band) and a difficulty-scaled timeLimitSecs/
moveCap baked in — harder positions get more of both. The client weights
its random pick per round toward higher-difficulty entries (see
pickFromPool in convertIt.ts), so most rounds are hard with easier ones
only occasionally sprinkled in, rather than a flat uniform pick across
the whole band.

Run:
  python3 scripts/generate_convert_it_pool.py \
    --pgn ~/Downloads/lichess_db_standard_rated_2013-01.pgn \
    --studies ~/Downloads/lichess_study_rook-pawn-endgames_by_kuruchess_2023.09.22.pgn \
              ~/Downloads/lichess_study_rook-endgames-you-must-know_by_NoseKnowsAll_2021.10.10.pgn \
    --out static/convert-it-pool.json
"""

import argparse
import json
import re
import sys
from pathlib import Path

import chess
import chess.engine
import chess.pgn
import requests

TABLEBASE_URL = "https://tablebase.lichess.ovh/standard"

# Hard ceiling across every archetype: above roughly +5, a position
# converts itself on autopilot no matter how it got there — there's
# nothing left to calculate around. queen-vs-rook used to have no ceiling
# at all (its difficulty was reasoned to come from technique despite a
# large material gap) — overridden here on explicit instruction: even
# queen-vs-rook gets capped like everything else now.
MAX_CP_CEILING = 500
# Floor of +2.0 everywhere (matches MIN_START_CP in convertIt.ts): below
# that, real-game positions played like an even fight against Stockfish.
BANDS = {
    "rook-pawn-vs-rook": {"minCp": 200, "maxCp": 350},
    "up-pawn-rook-endgame": {"minCp": 200, "maxCp": 300},
    "up-exchange-pieces": {"minCp": 200, "maxCp": 380},
    "queen-vs-rook": {"minCp": 300, "maxCp": MAX_CP_CEILING},
}
MIN_DTZ, MAX_DTZ = 8, 45

# Per-entry difficulty (0 = easiest accepted, 1 = hardest accepted) drives
# both the time budget and the move cap: harder positions get more of
# both. For cp-graded archetypes, "harder" means closer to the band's
# floor (barely winning, easy to fumble); for tablebase-exact archetypes,
# it means a longer DTZ (more precise moves required before the win is
# even in reach, more chances to drift). Selection weighting toward
# harder entries happens client-side (see pickFromPool in convertIt.ts) —
# this script just computes and stores the number each entry needs for
# that to work.
BASE_TIME_SECS = 70
TIME_BONUS_SECS = 110   # range: 70s (easiest) .. 180s (hardest)
BASE_MOVE_CAP = 40
MOVE_CAP_BONUS = 30     # range: 40 (easiest) .. 70 (hardest)


def difficulty_and_budget(ev, band):
    if ev["exact"]:
        dtz = ev["dtz"] if ev["dtz"] is not None else MIN_DTZ
        span = max(1, MAX_DTZ - MIN_DTZ)
        difficulty = max(0.0, min(1.0, (dtz - MIN_DTZ) / span))
    else:
        cp = abs(ev["whiteCp"])
        span = max(1, band["maxCp"] - band["minCp"])
        difficulty = max(0.0, min(1.0, 1 - (cp - band["minCp"]) / span))
    time_limit = int(round((BASE_TIME_SECS + difficulty * TIME_BONUS_SECS) / 5) * 5)
    move_cap = int(round(BASE_MOVE_CAP + difficulty * MOVE_CAP_BONUS))
    return round(difficulty, 3), time_limit, move_cap

# ply ranges for the *mined* archetypes (not the curated-study source).
# queen-vs-rook/up-exchange-pieces: same range sample_real_positions.py
# already uses for the rest of the app (skip the pure opening, avoid
# picking from a finished game). up-pawn-rook-endgame needs real games to
# have shed most of their pieces first, which only happens much later.
PLY_RANGES = {
    # A clean, zero-minors queen-vs-rook is a reduced late-game shape,
    # same reasoning as the rook endings — real games rarely reach it by
    # ply 90.
    "queen-vs-rook": (40, 220),
    "up-exchange-pieces": (20, 130),
    "up-pawn-rook-endgame": (80, 220),
    # Down to a single pawn (occasionally two) is an even later-game shape
    # than up-pawn-rook-endgame's already-reduced range — same floor, same
    # ceiling, it just needs more of the game to have happened first.
    "rook-pawn-vs-rook": (80, 220),
}

TARGET_PER_TYPE = 30   # aim for this many verified pool entries per archetype
MAX_RAW_CANDIDATES = 250  # cap on unverified candidates collected per type, before Stockfish ever runs


def piece_count(fen: str) -> int:
    return sum(1 for c in fen.split(" ")[0] if c.isalpha())


def material_counts(board: chess.Board):
    counts = {chess.WHITE: {p: 0 for p in "pnbrq"}, chess.BLACK: {p: 0 for p in "pnbrq"}}
    for piece in board.piece_map().values():
        if piece.piece_type == chess.KING:
            continue
        counts[piece.color][chess.piece_symbol(piece.piece_type)] += 1
    return counts


def classify(board: chess.Board):
    """Material-signature classification — real positions have organic,
    non-symmetric imbalances, so this matches structural shape (which
    piece is missing/extra) rather than exact piece lists the way the old
    procedural generator did. Deliberately strict about what ELSE is on
    the board, not just the defining imbalance: "White has an extra queen
    somewhere inside a full, un-reduced middlegame with both sides still
    holding two rooks, two bishops, two knights" is not a queen-vs-rook
    endgame — it's a middlegame with an incidental material lead buried
    under six other pieces, and playing it out tests completely different
    skills (tactics, king safety) than the technique this mode is for.
    """
    c = material_counts(board)
    w, b = c[chess.WHITE], c[chess.BLACK]
    total_pieces = sum(w.values()) + sum(b.values()) + 2  # + 2 kings

    # Clean queen vs rook — no other pieces at all for either side, the
    # imbalance IS the whole position, same shape as the original
    # procedural config (Q+pawns vs R+pawns).
    if (
        w["q"] == 1 and b["q"] == 0
        and w["r"] == 0 and b["r"] == 1
        and w["b"] == 0 and b["b"] == 0 and w["n"] == 0 and b["n"] == 0
    ):
        return "queen-vs-rook"

    # Up the exchange, "with pieces on" meaning ONE matching minor left
    # for real activity/compensation — not a full six-minor-piece
    # middlegame. No queens (this should read as an endgame, not a
    # middlegame with tactics dominating everything else).
    if (
        w["q"] == 0 and b["q"] == 0
        and (w["r"] - b["r"]) == 1
        and (w["b"] + w["n"]) <= 1 and (b["b"] + b["n"]) <= 2
        and ((b["b"] + b["n"]) - (w["b"] + w["n"])) >= 1
        and total_pieces >= 10
    ):
        return "up-exchange-pieces"

    if (
        w["q"] == 0 and b["q"] == 0 and w["b"] == 0 and b["b"] == 0
        and w["n"] == 0 and b["n"] == 0 and w["r"] == 1 and b["r"] == 1
        and (w["p"] - b["p"]) == 1 and (w["p"] + b["p"]) >= 3
    ):
        return "up-pawn-rook-endgame"

    # Bare rook-pawn-vs-rook (Lucena/Philidor/Vancura territory): down to
    # one pawn total (occasionally two, if the defender still has one of
    # their own), nothing else on the board. Deliberately distinct from
    # up-pawn-rook-endgame above (>=3 total pawns, a much less reduced,
    # more drawish shape) — this used to have no mined source at all, only
    # curated studies, precisely because this branch didn't exist yet.
    if (
        w["q"] == 0 and b["q"] == 0 and w["b"] == 0 and b["b"] == 0
        and w["n"] == 0 and b["n"] == 0 and w["r"] == 1 and b["r"] == 1
        and (w["p"] - b["p"]) == 1 and (w["p"] + b["p"]) <= 2
    ):
        return "rook-pawn-vs-rook"

    return None


def mirror_to_white(board: chess.Board) -> chess.Board:
    """Colors swapped, board flipped vertically — a Black-favored shape
    becomes an equivalent White-favored one, roughly doubling usable
    real-game yield for free."""
    mirrored = chess.Board(None)
    mirrored.turn = not board.turn
    for sq, piece in board.piece_map().items():
        mirrored.set_piece_at(chess.square_mirror(sq), chess.Piece(piece.piece_type, not piece.color))
    return mirrored


def tablebase_eval(fen: str):
    try:
        r = requests.get(TABLEBASE_URL, params={"fen": fen}, timeout=8)
        if r.status_code != 200:
            return None
        data = r.json()
    except Exception:
        return None
    category = data.get("category")
    # Lichess's dtz is signed from the mover's own perspective (positive
    # when the side to move is winning, negative when losing) — but
    # everything downstream (is_acceptable's MIN_DTZ/MAX_DTZ band,
    # difficulty_and_budget's difficulty calc) treats dtz as a plain
    # magnitude, same as whiteCp is already normalized below. Curated
    # studies are always White-to-move-and-winning, where those two
    # conventions happen to coincide, which is exactly how this went
    # unnoticed: mining never hit the tablebase-exact path for any other
    # archetype, and rook-pawn-vs-rook is Black-to-move-and-losing by
    # construction (see verify_candidate) — the one shape where the two
    # conventions disagree, silently rejecting every mined candidate
    # regardless of its actual difficulty.
    dtz = data.get("dtz")
    if dtz is not None:
        dtz = abs(dtz)
    moves = data.get("moves") or []
    uci = moves[0]["uci"] if moves else None
    sign = 1 if fen.split(" ")[1] == "w" else -1
    if category == "win":
        return {"whiteCp": sign * (100000 - (dtz or 0) * 10), "exact": True, "dtz": dtz, "uci": uci}
    if category == "loss":
        return {"whiteCp": sign * (-100000 + (dtz or 0) * 10), "exact": True, "dtz": dtz, "uci": uci}
    if category == "draw":
        return {"whiteCp": 0, "exact": True, "dtz": dtz, "uci": uci}
    return None  # unknown/maybe-* — no data, fall through to the engine


def eval_position(engine: "chess.engine.SimpleEngine", fen: str, depth=16):
    """Mirrors evalPosition() in src/lib/engine/convertDefense.ts —
    tablebase-first within 7 pieces, engine search otherwise. Kept
    deliberately parallel so the offline verification and the live app
    agree on what a position is worth."""
    if piece_count(fen) <= 7:
        tb = tablebase_eval(fen)
        if tb is not None:
            return tb
    board = chess.Board(fen)
    info = engine.analyse(board, chess.engine.Limit(depth=depth))
    score = info["score"].white()
    pv = info.get("pv")
    uci = pv[0].uci() if pv else None
    if score.is_mate():
        m = score.mate()
        cp = 100000 if m > 0 else -100000
    else:
        cp = score.score()
    return {"whiteCp": cp, "exact": False, "dtz": None, "uci": uci}


def is_acceptable(ev, band):
    if ev["whiteCp"] is None:
        return False
    if ev["exact"]:
        if ev["whiteCp"] <= 0:
            return False
        return ev["dtz"] is not None and MIN_DTZ <= ev["dtz"] <= MAX_DTZ
    cp = ev["whiteCp"]
    if cp < band["minCp"]:
        return False
    if band["maxCp"] is not None and cp > band["maxCp"]:
        return False
    return True


def verify_candidate(engine, fen: str, archetype: str, allow_flip_synthesis: bool):
    """Two-stage check, mirroring generateValidatedConvertPosition's own
    fen-then-preFen validation in the live app. Returns a pool entry dict
    or None."""
    band = BANDS[archetype]
    board = chess.Board(fen)
    ev = eval_position(engine, fen)
    if not is_acceptable(ev, band):
        return None

    if board.turn == chess.BLACK:
        # This already IS the "opponent to move" position — verify the
        # position after their actual best reply also holds up.
        if not ev["uci"]:
            return None
        after = board.copy()
        after.push_uci(ev["uci"])
        after_ev = eval_position(engine, after.fen())
        if not is_acceptable(after_ev, band):
            return None
        difficulty, time_limit, move_cap = difficulty_and_budget(after_ev, band)
        return {
            "type": archetype, "fen": after.fen(), "preFen": fen, "startCp": after_ev["whiteCp"],
            "difficulty": difficulty, "timeLimitSecs": time_limit, "moveCap": move_cap,
        }

    # White to move — only reached for the curated-study source, where a
    # real "one ply earlier, Black to move" state isn't available. The
    # flipped-turn FEN is used only as a low-stakes fallback board on the
    # client (see startRound's openingApplied fallback) — not depended on
    # as a literal reachable position for the primary flow.
    if not allow_flip_synthesis:
        return None
    pre_board = board.copy()
    pre_board.turn = chess.BLACK
    pre_fen = pre_board.fen() if not pre_board.is_check() else fen
    difficulty, time_limit, move_cap = difficulty_and_budget(ev, band)
    return {
        "type": archetype, "fen": fen, "preFen": pre_fen, "startCp": ev["whiteCp"],
        "difficulty": difficulty, "timeLimitSecs": time_limit, "moveCap": move_cap,
    }


def load_curated_studies(paths):
    """Parses [FEN]/[ChapterName] tags out of Lichess study PGN exports.
    Returns a deduped list of (chapter_name, fen)."""
    out = []
    seen_placements = set()
    for path in paths:
        text = Path(path).read_text(encoding="utf-8", errors="replace")
        name = None
        for line in text.splitlines():
            m = re.match(r'\[ChapterName "(.*)"\]', line)
            if m:
                name = m.group(1)
                continue
            m = re.match(r'\[FEN "(.*)"\]', line)
            if m:
                fen = m.group(1)
                placement = fen.split(" ")[0]
                if placement in seen_placements:
                    continue
                seen_placements.add(placement)
                out.append((name, fen))
    return out


# Chapters that are explicit draws, defensive demonstrations, or
# non-decisive setups — not what "convert this" should ever hand out.
CURATED_EXCLUDE_SUBSTR = [
    "draw", "defense", "defence", "exercise", "prevent", "missed",
    "start", "advice", "introduction", "thanks",
]


def build_from_curated(engine, study_paths):
    chapters = load_curated_studies(study_paths)
    entries = []
    for name, fen in chapters:
        if any(s in (name or "").lower() for s in CURATED_EXCLUDE_SUBSTR):
            continue
        try:
            board = chess.Board(fen)
        except Exception:
            continue
        if board.is_check() or board.is_game_over():
            continue
        c = material_counts(board)
        w, b = c[chess.WHITE], c[chess.BLACK]
        # Only pure single-rook-each endings with White up on pawns —
        # this is specifically the rook-pawn-vs-rook archetype's source.
        if not (w["q"] == b["q"] == 0 and w["b"] == b["b"] == 0 and w["n"] == b["n"] == 0
                and w["r"] == b["r"] == 1 and w["p"] > b["p"]):
            continue
        entry = verify_candidate(engine, fen, "rook-pawn-vs-rook", allow_flip_synthesis=True)
        if entry:
            entry["source"] = f"study:{name}"
            entries.append(entry)
    return entries


def mine_from_games(engine, pgn_path, wanted_types, target_per_type):
    raw_by_type = {t: [] for t in wanted_types}
    seen_placements = set()
    games_scanned = 0
    with open(pgn_path, encoding="utf-8", errors="replace") as f:
        while True:
            if all(len(v) >= MAX_RAW_CANDIDATES for v in raw_by_type.values()):
                break
            game = chess.pgn.read_game(f)
            if game is None:
                break
            games_scanned += 1
            if games_scanned % 10000 == 0:
                counts = {t: len(v) for t, v in raw_by_type.items()}
                print(f"  scanned {games_scanned} games, raw candidates so far: {counts}", file=sys.stderr)

            board = game.board()
            ply = 0
            for move in game.mainline_moves():
                try:
                    board.push(move)
                except Exception:
                    break
                ply += 1
                for t in wanted_types:
                    if len(raw_by_type[t]) >= MAX_RAW_CANDIDATES:
                        continue
                    lo, hi = PLY_RANGES[t]
                    if not (lo <= ply <= hi):
                        continue
                    candidate_board = board
                    matched = classify(board) == t
                    if not matched:
                        mirrored = mirror_to_white(board)
                        if classify(mirrored) == t:
                            matched = True
                            candidate_board = mirrored
                    if not matched:
                        continue
                    # Only Black-to-move candidates are usable without
                    # synthesizing a preFen — see verify_candidate.
                    if candidate_board.turn != chess.BLACK:
                        continue
                    placement = candidate_board.board_fen()
                    if placement in seen_placements:
                        continue
                    seen_placements.add(placement)
                    raw_by_type[t].append(candidate_board.fen())

    print(f"Scanned {games_scanned} games total.", file=sys.stderr)
    verified = {t: [] for t in wanted_types}
    for t, fens in raw_by_type.items():
        print(f"Verifying {len(fens)} raw candidates for {t}...", file=sys.stderr)
        for fen in fens:
            if len(verified[t]) >= target_per_type:
                break
            entry = verify_candidate(engine, fen, t, allow_flip_synthesis=False)
            if entry:
                entry["source"] = "mined"
                verified[t].append(entry)
        print(f"  -> {len(verified[t])} verified for {t}", file=sys.stderr)
    return verified


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pgn", required=True)
    ap.add_argument("--studies", nargs="+", required=True)
    ap.add_argument("--stockfish", default="/opt/homebrew/bin/stockfish")
    ap.add_argument("--out", default="static/convert-it-pool.json")
    ap.add_argument("--target-per-type", type=int, default=TARGET_PER_TYPE)
    args = ap.parse_args()

    engine = chess.engine.SimpleEngine.popen_uci(args.stockfish)
    try:
        print("=== rook-pawn-vs-rook (curated studies) ===", file=sys.stderr)
        curated = build_from_curated(engine, args.studies)
        print(f"  -> {len(curated)} verified from studies", file=sys.stderr)

        print("=== mining real games ===", file=sys.stderr)
        mined = mine_from_games(
            engine, args.pgn,
            wanted_types=[
                "up-pawn-rook-endgame", "up-exchange-pieces", "queen-vs-rook",
                "rook-pawn-vs-rook",
            ],
            target_per_type=args.target_per_type,
        )
    finally:
        engine.quit()

    pool = list(curated)
    # Curated and mined can independently land on the same real position
    # (a famous Lucena/Philidor study chapter is exactly the kind of
    # position a mined game might also pass through) — dedup on the
    # post-move placement so the pool doesn't carry visible duplicates.
    seen_placements = {e["fen"].split(" ")[0] for e in pool}
    for t, entries in mined.items():
        for entry in entries:
            placement = entry["fen"].split(" ")[0]
            if placement in seen_placements:
                continue
            seen_placements.add(placement)
            pool.append(entry)

    for i, entry in enumerate(pool):
        entry["id"] = f"{entry['type']}-{i}"

    by_type = {}
    for entry in pool:
        by_type[entry["type"]] = by_type.get(entry["type"], 0) + 1
    print("Final pool counts:", by_type, file=sys.stderr)

    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(pool))
    print(f"Wrote {len(pool)} entries -> {out_path}", file=sys.stderr)


if __name__ == "__main__":
    main()
