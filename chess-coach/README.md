# Chess Coach (backend)

An **engine-backed agentic** AI chess coach. The design principle:

> **The model investigates the position with real tools (Stockfish + board
> probes) before it says anything, and a mechanical grounding gate checks that
> every move and line it cites was actually verified.** The LLM is never the
> source of chess truth — but it is free to *reason*, which is what makes the
> explanations feel like a human coach instead of a template.

## Architecture

One coaching request flows through four layers:

```
request ──► briefing ──► agent loop ──► grounding gate ──► answer
            (engine)     (Claude+tools)  (board replay)      │
                                          │ violations       │
                                          ▼                  ▼
                                     repair feedback     fallback
                                     (≤2 retries)        (deterministic)
```

1. **Briefing** (`game_analysis.py`) — deterministic Stockfish analysis of the
   move under review: classification (blunder/mistake/…), eval before/after,
   the engine's best move + main line, and the opponent's punishment line.
   Evals in the briefing are for the agent's research only; they never reach
   the student.

2. **Agent loop** (`agent.py` + `chesstools.py`) — Claude runs a tool-use loop
   with five tools and a call budget:
   - `engine_lines(fen)` — top engine moves/lines for any position;
   - `evaluate_move(fen, move)` — verdict on any candidate ("what if I played
     X?"), with the refutation line;
   - `play_line(fen, moves)` — legality-checked replay with capture/check
     annotations, material swing and the end position's eval;
   - `threats(fen)` — null-move probe: what the opponent is threatening, plus
     hanging pieces on both sides;
   - `board_geometry(fen)` — attackers/defenders per piece, pins, available
     checks (how the agent confirms a "fork"/"pin" before naming it).

   All tool evals are White-POV (words + numbers) to kill perspective bugs.
   The toolbox records every position visited and every move surfaced.

3. **Grounding gate** (`grounding.py`) — mechanical checks on the final prose:
   every cited line must replay legally from a position the agent actually
   visited; mate talk needs a mate found by the tools (or a cited line ending
   in mate); no engine-speak (numbers, "eval", "the engine", markdown); no
   wrong-side "winning" claims. Violations go back to the agent as repair
   feedback (up to 2 rounds) — it may re-verify with tools and rewrite.

4. **Fallback** (`coach.py`) — if no LLM is configured, or the answer can't be
   grounded after repairs, a short deterministic explanation is built straight
   from the briefing (classification + refutation line + better move). Honest
   and correct, just plain.

The old single-shot pipeline (evidence packets → muzzled LLM → regex verifier
→ template fallback) is gone: it could only restate a fixed set of detector
facts, which is what produced robotic answers that missed the point of a
position. `evidence.py` remains for the `/games/*` batch pipeline.

## Endpoints

- `POST /coach/explain-move` — `{fen_before, played_uci, player_rating, tone,
  depth}` → `{explanation, move_label, classification, is_mistake,
  best_move_san}`. The main game-review entry point; `explanation` is flowing
  coach prose (verdict → the student's idea and where it fails → the better
  move's idea → takeaway).
- `POST /coach/chat` — `{fen, question, played_move?, conversation_history?,
  context_positions?, player_rating, tone}` → `{answer}`. Same agent, tuned to
  answer the question directly; `context_positions` (e.g. a variation the user
  explored on the board) become extra grounding anchors.
- `POST /coach/explain` — legacy: accepts an evidence packet from
  `/games/evidence-packets` and routes it through the same agent.
- `/games/*`, `/engine/*` — deterministic PGN analysis, mistake selection,
  evidence packets (no LLM).

Tones: `serious` (default) and `roast` (funny delivery, same grounding).
Finished answers are cached in SQLite keyed by the full request + pipeline
version (`COACH_PIPELINE_VERSION` in `routers/coach.py` — bump it after prompt
changes to invalidate).

## Tech stack

- Python 3.11+ (developed on 3.14), FastAPI + Uvicorn
- [python-chess](https://python-chess.readthedocs.io/) for board truth and the UCI engine driver
- Stockfish (UCI) as the analysis engine
- Anthropic SDK (Claude) for the agent; fully injectable/fakeable in tests
- SQLite for answer + analysis caching

## Setup

From the `chess-coach/` directory:

```bash
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
brew install stockfish             # or: sudo apt install stockfish
```

## Run the server

```bash
uvicorn app.main:app --reload
```

- Health check: <http://127.0.0.1:8000/health>
- Swagger docs: <http://127.0.0.1:8000/docs>

## Configuration

Env vars (prefix `COACH_`, or a local `.env`):

| Variable | Default | Meaning |
| --- | --- | --- |
| `COACH_STOCKFISH_PATH` | `stockfish` | UCI binary path |
| `COACH_DATABASE_PATH` | `chess_coach.db` | SQLite cache |
| `COACH_LLM_PROVIDER` | `fake` | `anthropic` for the real agent; anything else = deterministic fallback answers (no key needed) |
| `COACH_LLM_MODEL` | `claude-opus-4-8` | agent model |
| `COACH_ANTHROPIC_API_KEY` | *(unset)* | falls back to `ANTHROPIC_API_KEY` |
| `COACH_AGENT_PROBE_DEPTH` | `14` | engine depth for the agent's tool probes |
| `COACH_AGENT_MAX_TOOL_CALLS` | `12` | research budget per request |
| `COACH_AGENT_MAX_TOKENS` | `2000` | response cap per model call |
| `COACH_ENGINE_CACHE_SIZE` | `512` | in-memory (fen, depth, multipv) analysis cache |

## Tests & evals

```bash
.venv/bin/python -m pytest tests        # unit + endpoint tests (offline, no Stockfish needed)
.venv/bin/python -m evals.run           # engine-backed regression cases (needs Stockfish)
PYTHONPATH=. .venv/bin/python scripts/live_smoke.py   # real Claude + Stockfish, prints actual coach output
```

The agent loop is tested with a scripted fake client (`tests/test_agent.py`),
the tools against a fake engine (`tests/test_chesstools.py`), and the gate
with hand-built true/false claims (`tests/test_grounding.py`) — so the suite
runs fast and offline while still exercising the real control flow.
