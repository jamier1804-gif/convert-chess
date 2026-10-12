#!/usr/bin/env python3
"""Write the complete Syzygy-preserving move set onto every learner step."""

from __future__ import annotations

import json
from pathlib import Path

import chess
import chess.syzygy

ROOT = Path(__file__).resolve().parents[2]
COURSES = ROOT / "content" / "courses"
SYZYGY = Path.home() / "syzygy" / "3-4-5-wdl"


def preserving_moves(board: chess.Board, expected_result: str, tablebase: chess.syzygy.Tablebase) -> list[str]:
    accepted: list[str] = []
    for move in board.legal_moves:
        san = board.san(move)
        board.push(move)
        try:
            child_wdl = -2 if board.is_checkmate() else tablebase.probe_wdl(board)
        finally:
            board.pop()

        preserves = child_wdl == 0 if expected_result == "draw" else child_wdl == -2
        if preserves:
            accepted.append(move.uci())
    return accepted


def main() -> None:
    changed_files = 0
    learner_steps = 0
    multi_solution_steps = 0

    with chess.syzygy.open_tablebase(str(SYZYGY)) as tablebase:
        for path in sorted(COURSES.glob("*.json")):
            course = json.loads(path.read_text(encoding="utf-8"))
            changed = False
            for line in course["lines"]:
                for step in line["mainLine"]:
                    if step["mover"] != "white":
                        step.pop("acceptedMoves", None)
                        continue
                    board = chess.Board(step["fenBefore"])
                    accepted = preserving_moves(board, line["expectedResult"], tablebase)
                    if step["moveUci"] not in accepted:
                        raise RuntimeError(f"{course['id']}/{line['id']} ply {step['ply']}: teaching move does not preserve {line['expectedResult']}")
                    accepted.sort(key=lambda uci: (uci != step["moveUci"], uci))
                    step["acceptedMoves"] = accepted
                    learner_steps += 1
                    multi_solution_steps += len(accepted) > 1
                    changed = True
            if changed:
                path.write_text(json.dumps(course, indent=2) + "\n", encoding="utf-8")
                changed_files += 1

    print(f"Annotated {learner_steps} learner steps in {changed_files} courses; {multi_solution_steps} steps have multiple correct moves.")


if __name__ == "__main__":
    main()
