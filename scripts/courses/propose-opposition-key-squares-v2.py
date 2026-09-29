#!/usr/bin/env python3
"""Build the from-scratch Opposition and Key Squares owner-review proposal.

Syzygy is authoritative for every result and move verdict. Stockfish only
ranks the defender's replies after Syzygy has confirmed that they preserve
the same result. The script fails closed on a missing oracle, illegal
position, non-unique learner move, changed outcome, or engine-version drift.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

import chess
import chess.engine
import chess.syzygy
import yaml


ROOT = Path(__file__).resolve().parents[2]
PROPOSAL_OUTPUT = ROOT / "proposals" / "opposition-key-squares.proposal.json"
LIVE_OUTPUT = ROOT / "static" / "courses" / "opposition-key-squares.json"


LESSONS: list[dict[str, Any]] = [
    {
        "id": "protect-the-promotion-square",
        "name": "Level 1 — Protect the Promotion Square",
        "techniqueSummary": "Use the king's advanced position to push, then protect the promotion square before queening.",
        "distinctnessNote": "A near-promotion introduction with two forced learner moves: advance, then escort.",
        "startFen": "4k3/8/3KP3/8/8/8/8/8 w - - 0 1",
        "expectedResult": "win",
        "moves": ["e6e7", "e8f7", "d6d7"],
        "coachText": {
            "e6e7": "Welcome to Opposition and Key Squares. The goal is to promote without letting Black's king take the pawn. Syzygy shows that only e7 keeps the win: the protected push drives the king from e8 while your king stays close to the promotion square. Play e7.",
            "d6d7": "Black attacks e8 from f7. Promoting now lets the king take the new queen, so Kd7 is the only move that keeps the win: it protects e8 before the pawn arrives. Play Kd7.",
        },
    },
    {
        "id": "seal-the-blockade-square",
        "name": "Level 2 — Seal the Blockade Square",
        "techniqueSummary": "Move the king beside an advanced pawn so the defending king cannot occupy the square in front of it.",
        "distinctnessNote": "The pawn is already on c6; the learner must prevent a blockade rather than push immediately.",
        "startFen": "8/8/1kP5/3K4/8/8/8/8 w - - 0 1",
        "expectedResult": "win",
        "moves": ["d5d6"],
        "coachText": {
            "d5d6": "The goal is to stop Black from blockading the c-pawn. Kd6 is the only winning move: it controls c7 and keeps the king beside the pawn. Pushing c7 or moving away gives Black enough time to draw. Play Kd6.",
        },
    },
    {
        "id": "take-direct-opposition",
        "name": "Level 3 — Take Direct Opposition",
        "techniqueSummary": "Place the kings on one file with one square between them and make the defender move first.",
        "distinctnessNote": "A clean direct-opposition decision where exactly one king move retains the win.",
        "startFen": "8/8/3k4/8/8/2P1K3/8/8 w - - 0 1",
        "expectedResult": "win",
        "moves": ["e3d4"],
        "coachText": {
            "e3d4": "The goal is to make Black surrender ground before the c-pawn advances. Kd4 creates direct opposition: the kings stand on d4 and d6 with one square between them, and Black must move. Every other legal move draws. Play Kd4.",
        },
    },
    {
        "id": "spend-the-pawn-tempo",
        "name": "Level 4 — Spend the Pawn Tempo",
        "techniqueSummary": "Use a pawn move as a spare tempo so the kings keep their squares while the defender gets the move.",
        "distinctnessNote": "The learner cannot move the king without losing the opposition; the pawn supplies the only winning tempo.",
        "startFen": "8/8/3K4/8/3kP3/8/8/8 w - - 0 1",
        "expectedResult": "win",
        "moves": ["e4e5"],
        "coachText": {
            "e4e5": "The kings already face each other on the d-file, but moving your king gives up the opposition. e5 is the only winning move: it spends a pawn tempo, leaves both kings where they are, and hands the move to Black. Play e5.",
        },
    },
    {
        "id": "choose-the-far-side-route",
        "name": "Level 5 — Choose the Far-Side Route",
        "techniqueSummary": "Approach the relevant key square from the side the defending king cannot reach in time.",
        "distinctnessNote": "A longer approach: the nearest useful route is away from the defending king, and only one first step wins.",
        "startFen": "8/8/5k2/8/3P4/3K4/8/8 w - - 0 1",
        "expectedResult": "win",
        "moves": ["d3c4"],
        "coachText": {
            "d3c4": "The target is c6: with this pawn and defender placement, reaching that key square wins regardless of whose turn it is. Black's king is nearest the right side, so Kc4 is the only winning first step toward c6. Every other legal move draws. Play Kc4.",
        },
    },
    {
        "id": "defend-from-in-front",
        "name": "Level 6 — Defend from In Front",
        "techniqueSummary": "Hold the draw by staying directly in front of the pawn and answering an outflank with a retreat.",
        "distinctnessNote": "The learner switches roles and must find two unique drawing moves against a black pawn.",
        "startFen": "8/8/8/8/4k3/4p3/8/4K3 w - - 0 1",
        "expectedResult": "draw",
        "moves": ["e1e2", "e4d4", "e2e1"],
        "coachText": {
            "e1e2": "Now the goal is to defend. Ke2 is the only move that draws: it keeps your king directly in front of the pawn and blocks Black's king from advancing with it. Either sidestep loses. Play Ke2.",
            "e2e1": "Black's king steps left to try to outflank you. Ke1 is the only drawing reply: retreat directly in front of the pawn and keep access to its promotion file. Every other legal move loses. Play Ke1.",
        },
    },
    {
        "id": "build-the-route",
        "name": "Level 7 — Build the Route",
        "techniqueSummary": "Bring the king forward before the pawn, then take opposition when the defender meets it.",
        "distinctnessNote": "A two-decision final test from a less advanced start, using Stockfish's top defensive reply between the unique winning moves.",
        "startFen": "8/8/3k4/8/8/8/4PK2/8 w - - 0 1",
        "expectedResult": "win",
        "moves": ["f2f3", "d6e5", "f3e3"],
        "coachText": {
            "f2f3": "The goal is to bring your king toward the key squares before pushing the e-pawn. Kf3 is the only winning move: it advances the king while keeping it in front of the pawn. Every pawn push or sideways king move draws. Play Kf3.",
            "f3e3": "Stockfish chooses Ke5, its top-ranked defence. Ke3 is the only winning answer: it takes direct opposition on the e-file, so Black must give ground and your king can keep advancing. Play Ke3.",
        },
    },
]


def white_outcome(board: chess.Board, tablebase: chess.syzygy.Tablebase) -> str:
    wdl = tablebase.probe_wdl(board)
    white_wdl = wdl if board.turn == chess.WHITE else -wdl
    if white_wdl == 2:
        return "win"
    if white_wdl == 0:
        return "draw"
    if white_wdl == -2:
        return "loss"
    return "unknown"


def preserving_moves(
    board: chess.Board,
    tablebase: chess.syzygy.Tablebase,
    expected: str,
) -> list[chess.Move]:
    result: list[chess.Move] = []
    for move in board.legal_moves:
        board.push(move)
        outcome = white_outcome(board, tablebase)
        board.pop()
        if outcome == expected:
            result.append(move)
    return result


def verify_key_square_band(tablebase: chess.syzygy.Tablebase) -> int:
    """Verify the exact c6 key-square claim made for Level 5's placement."""
    checked = 0
    for turn in (chess.WHITE, chess.BLACK):
        board = chess.Board("8/8/2K2k2/8/3P4/8/8/8 w - - 0 1")
        board.turn = turn
        if white_outcome(board, tablebase) != "win":
            raise RuntimeError(f"key-square claim failed: {board.fen()}")
        checked += 1
    if checked == 0:
        raise RuntimeError("key-square verification checked no positions")
    return checked


def engine_ranking(
    engine: chess.engine.SimpleEngine,
    board: chess.Board,
    nodes: int,
) -> list[chess.Move]:
    legal_count = board.legal_moves.count()
    engine.configure({"Clear Hash": None})
    infos = engine.analyse(
        board,
        chess.engine.Limit(nodes=nodes),
        multipv=legal_count,
        game=object(),
    )
    return [info["pv"][0] for info in infos]


def build() -> tuple[dict[str, Any], dict[str, Any]]:
    thresholds = yaml.safe_load((ROOT / "config" / "thresholds.yaml").read_text())
    oracles = yaml.safe_load((ROOT / "config" / "oracles.yaml").read_text())
    nodes = int(thresholds["course_proposal_stockfish_nodes"])
    stockfish = oracles["stockfish"]
    syzygy_path = str(Path(oracles["syzygy"]["path"]).expanduser())

    evidence: dict[str, Any] = {
        "stockfishNodes": nodes,
        "lines": [],
    }
    lines: list[dict[str, Any]] = []

    with chess.syzygy.open_tablebase(syzygy_path) as tablebase:
        evidence["keySquarePositionsChecked"] = verify_key_square_band(tablebase)
        with chess.engine.SimpleEngine.popen_uci(stockfish["path"]) as engine:
            engine_name = engine.id.get("name", "")
            if engine_name != f"Stockfish {stockfish['version']}":
                raise RuntimeError(f"expected Stockfish {stockfish['version']}, got {engine_name!r}")
            engine.configure(
                {
                    "Threads": int(stockfish["threads"]),
                    "Hash": int(stockfish["hash_mb"]),
                    "SyzygyPath": syzygy_path,
                }
            )
            evidence["stockfish"] = engine_name

            for lesson in LESSONS:
                board = chess.Board(lesson["startFen"])
                if not board.is_valid() or board.is_game_over() or board.is_check():
                    raise RuntimeError(f"invalid lesson start: {lesson['id']} {board.fen()}")
                if white_outcome(board, tablebase) != lesson["expectedResult"]:
                    raise RuntimeError(f"wrong root result: {lesson['id']}")

                steps: list[dict[str, Any]] = []
                learner_evidence: list[dict[str, Any]] = []
                defender_evidence: list[dict[str, Any]] = []
                for ply, uci in enumerate(lesson["moves"], start=1):
                    move = chess.Move.from_uci(uci)
                    if move not in board.legal_moves:
                        raise RuntimeError(f"illegal move in {lesson['id']}: {uci} from {board.fen()}")
                    if white_outcome(board, tablebase) != lesson["expectedResult"]:
                        raise RuntimeError(f"outcome drift before {lesson['id']} ply {ply}")

                    fen_before = board.fen()
                    san = board.san(move)
                    mover = "white" if board.turn == chess.WHITE else "black"
                    preserving = preserving_moves(board, tablebase, lesson["expectedResult"])

                    if board.turn == chess.WHITE:
                        if preserving != [move]:
                            raise RuntimeError(
                                f"learner move is not uniquely preserving in {lesson['id']}: "
                                f"planned={uci}, preserving={[candidate.uci() for candidate in preserving]}"
                            )
                        learner_evidence.append(
                            {
                                "ply": ply,
                                "move": san,
                                "legalMoves": board.legal_moves.count(),
                                "preservingMoves": 1,
                            }
                        )
                    else:
                        if move not in preserving:
                            raise RuntimeError(f"defender reply changes result in {lesson['id']}: {uci}")
                        ranking = engine_ranking(engine, board, nodes)
                        rank = ranking.index(move) + 1
                        if rank != 1:
                            raise RuntimeError(f"defender reply is Stockfish rank {rank}, not 1: {lesson['id']} {uci}")
                        defender_evidence.append({"ply": ply, "move": san, "stockfishRank": rank})

                    board.push(move)
                    step: dict[str, Any] = {
                        "ply": ply,
                        "mover": mover,
                        "moveSan": san,
                        "moveUci": uci,
                        "fenBefore": fen_before,
                        "fenAfter": board.fen(),
                    }
                    if mover == "white":
                        coach_text = lesson["coachText"][uci]
                        if not coach_text.endswith(f"Play {san}."):
                            raise RuntimeError(f"bad coach-text instruction in {lesson['id']}: {san}")
                        word_limit = 70 if len(learner_evidence) == 1 else 55
                        if len(coach_text.split()) > word_limit:
                            raise RuntimeError(f"coach text exceeds {word_limit} words in {lesson['id']}: {san}")
                        step["coachText"] = coach_text
                    steps.append(step)

                lines.append(
                    {
                        "id": lesson["id"],
                        "name": lesson["name"],
                        "techniqueSummary": lesson["techniqueSummary"],
                        "distinctnessNote": lesson["distinctnessNote"],
                        "startFen": lesson["startFen"],
                        "sideToMove": "white",
                        "expectedResult": lesson["expectedResult"],
                        "mainLine": steps,
                        "planCheckpoints": [],
                        "variants": [],
                    }
                )
                evidence["lines"].append(
                    {
                        "id": lesson["id"],
                        "result": lesson["expectedResult"],
                        "learnerMoves": learner_evidence,
                        "defenderMoves": defender_evidence,
                    }
                )

    course = {
        "id": "opposition-key-squares",
        "trackId": "pawn-endgame-foundations",
        "title": "Opposition and Key Squares",
        "description": "Learn how key squares turn king support into promotion, how opposition wins a tempo, and how the same ideas hold a draw from the defending side.",
        "lines": lines,
    }
    return course, evidence


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--publish",
        action="store_true",
        help="Write the owner-approved course to static/courses instead of proposals.",
    )
    args = parser.parse_args()
    course, evidence = build()
    output = LIVE_OUTPUT if args.publish else PROPOSAL_OUTPUT
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(course, indent=2, ensure_ascii=False) + "\n")
    print(json.dumps(evidence, indent=2))
    print(f"wrote {output.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
