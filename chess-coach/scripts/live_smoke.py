"""Live end-to-end smoke test: real Stockfish + real Claude agent.

Run from chess-coach/:  .venv/bin/python scripts/live_smoke.py
Uses .env (COACH_LLM_PROVIDER=anthropic). Prints the coach's actual output and
the tool calls the agent made, so the quality is inspectable by eye.
"""

import logging
import time

logging.basicConfig(level=logging.INFO)

from app.coach import get_coach_service  # noqa: E402
from app.game_analysis import analyse_single_move  # noqa: E402

service = get_coach_service()
engine = service.engine

# 1. e4 e5 2. Qh5 Nc6 3. Qxe5+?? — grabbing a defended pawn; Nxe5 wins the queen.
FEN_BEFORE = "r1bqkbnr/pppp1ppp/2n5/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR w KQkq - 2 3"

print("=" * 72)
print("EXPLAIN-MOVE: 3. Qxe5+?? (serious tone, 1100 player)")
print("=" * 72)
t0 = time.time()
move = analyse_single_move(FEN_BEFORE, "h5e5", engine, depth=16, multipv=3)
print(f"[analysis {time.time() - t0:.1f}s] classification={move.classification} best={move.best_move_san}")

t0 = time.time()
explanation = service.explain_move(move, player_rating=1100, tone="serious")
print(f"[agent {time.time() - t0:.1f}s]\n")
print(explanation)

print()
print("=" * 72)
print("CHAT: 'what if I had played Qxf7 instead?' (roast tone)")
print("=" * 72)
t0 = time.time()
answer = service.chat(
    question="what if I had played Qxf7 instead?",
    fen=FEN_BEFORE,
    move=move,
    player_rating=1100,
    tone="roast",
)
print(f"[agent {time.time() - t0:.1f}s]\n")
print(answer)

engine.close()  # otherwise the Stockfish subprocess keeps the script alive
