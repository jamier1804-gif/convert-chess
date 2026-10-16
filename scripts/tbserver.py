#!/usr/bin/env python3
"""Local Syzygy tablebase prober for level exams.

Reads one JSON request per line on stdin: {"id": 1, "fen": "..."}
Writes one JSON response per line on stdout, in the same shape as the
Lichess tablebase API (https://tablebase.lichess.ovh/standard) so the app
can use either:

  {"id": 1, "category": "win", "dtz": 21,
   "moves": [{"uci": "a2a4", "san": "Ra4", "category": "loss", "dtz": -20}, ...]}

As with Lichess, the root category/dtz are from the side to move's point of
view, and each move's category/dtz are from the point of view of the side to
move AFTER that move. On failure: {"id": 1, "error": "..."}.

Started and kept alive by src/lib/server/localTablebase.ts.
"""
import argparse
import json
import sys

import chess
import chess.syzygy

WDL_CATEGORY = {2: "win", 1: "cursed-win", 0: "draw", -1: "blessed-loss", -2: "loss"}
MAX_PIECES = 5


def probe(tb: chess.syzygy.Tablebase, board: chess.Board) -> tuple[str, int]:
    """Category and DTZ for the side to move in `board`."""
    if board.is_checkmate():
        return "loss", 0
    if board.is_stalemate() or board.is_insufficient_material():
        return "draw", 0
    wdl = tb.probe_wdl(board)
    dtz = tb.probe_dtz(board)
    return WDL_CATEGORY[wdl], dtz


def answer(tb: chess.syzygy.Tablebase, fen: str) -> dict:
    board = chess.Board(fen)
    if not board.is_valid():
        raise ValueError("invalid position")
    if chess.popcount(board.occupied) > MAX_PIECES:
        raise ValueError(f"more than {MAX_PIECES} pieces")
    category, dtz = probe(tb, board)
    moves = []
    for move in board.legal_moves:
        san = board.san(move)
        board.push(move)
        try:
            move_category, move_dtz = probe(tb, board)
        finally:
            board.pop()
        moves.append({"uci": move.uci(), "san": san, "category": move_category, "dtz": move_dtz})
    return {"category": category, "dtz": dtz, "moves": moves}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--path", required=True, help="directory of .rtbw/.rtbz files")
    args = parser.parse_args()
    tb = chess.syzygy.open_tablebase(args.path)
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        request_id = None
        try:
            request = json.loads(line)
            request_id = request.get("id")
            response = answer(tb, request["fen"])
            response["id"] = request_id
        except Exception as error:  # one bad request must not kill the prober
            response = {"id": request_id, "error": str(error) or type(error).__name__}
        sys.stdout.write(json.dumps(response) + "\n")
        sys.stdout.flush()


if __name__ == "__main__":
    main()
