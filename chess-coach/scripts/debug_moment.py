"""Reproduce one game-review explanation with full visibility.

Prints the briefing the agent received, every tool call + result summary, the
grounding report, and the final answer — the fastest way to see whether a bad
answer came from a bad briefing, lazy research, or a gate miss.

Usage: PYTHONPATH=. .venv/bin/python scripts/debug_moment.py
"""

import json

import chess

from app.chesstools import ChessToolbox
from app.coach import (
    build_system_prompt,
    extract_answer,
    get_coach_service,
    render_move_briefing,
    white_cp_after,
    _briefing_sans,
)
from app.game_analysis import analyse_single_move
from app.grounding import check_answer

MOVES = (
    "e4 e5 Nf3 Nc6 Bc4 Nf6 d4 exd4 e5 Ng4 Ng5 Ngxe5 Qe2 f6 f4 fxg5 fxe5 Be7 e6 dxe6"
).split()
PLAYED = "Bxe6"  # White's 11th

board = chess.Board()
for san in MOVES:
    board.push_san(san)
fen_before = board.fen()
played_uci = board.parse_san(PLAYED).uci()
print("FEN before:", fen_before)

service = get_coach_service()
engine = service.engine
move = analyse_single_move(fen_before, played_uci, engine, depth=17, multipv=3)

print("\n===== BRIEFING =====")
briefing = render_move_briefing(move)
print(briefing)

toolbox = ChessToolbox(engine, probe_depth=service.probe_depth)
toolbox.add_anchor(move.fen_before)
toolbox.add_anchor(move.fen_after)
system = build_system_prompt("explain", "serious", 1300)
user = briefing + "\n\nInvestigate with your tools, then write the explanation."

run = service.runner.run(system, [{"role": "user", "content": user}], toolbox)

print("\n===== TOOL TRACE =====")
for i, step in enumerate(run.tool_trace, 1):
    print(f"\n[{i}] {step['tool']}({json.dumps(step['input'])[:160]})")
    print("    →", json.dumps(step["output"], default=str)[:400])

answer = extract_answer(run.text)
report = check_answer(
    answer,
    anchors=toolbox.visited_fens,
    known_sans=_briefing_sans(move) | toolbox.seen_sans,
    mate_ok=toolbox.saw_mate_score,
    final_eval_cp_white=white_cp_after(move),
)
print("\n===== GATE =====")
print("ok:", report.ok)
for v in report.violations:
    print(" -", v)

print("\n===== ANSWER =====")
print(answer)

engine.close()
