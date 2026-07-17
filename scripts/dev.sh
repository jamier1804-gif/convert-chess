#!/usr/bin/env bash
# Boot the whole dev stack with one command: the Python engine-backed coach
# (chess-coach/, port 8000) + the diagnosis facts backfill + the SvelteKit app
# (vite). The coach and backfill are started in the background and torn down
# automatically when you stop the app (Ctrl-C).
#
# Run via: npm run dev   (or: bash scripts/dev.sh)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COACH_DIR="$ROOT/chess-coach"
COACH_PORT="${COACH_PORT:-8000}"
UVICORN="$COACH_DIR/.venv/bin/uvicorn"

COACH_PID=""
APP_PID=""
BACKFILL_PID=""
cleanup() {
  # Tear down the app first, then the coach (only what THIS script started).
  if [ -n "$APP_PID" ] && kill -0 "$APP_PID" 2>/dev/null; then
    kill "$APP_PID" 2>/dev/null || true
    wait "$APP_PID" 2>/dev/null || true
  fi
  if [ -n "$BACKFILL_PID" ] && kill -0 "$BACKFILL_PID" 2>/dev/null; then
    kill "$BACKFILL_PID" 2>/dev/null || true
    wait "$BACKFILL_PID" 2>/dev/null || true
  fi
  if [ -n "$COACH_PID" ] && kill -0 "$COACH_PID" 2>/dev/null; then
    printf '\n[dev] stopping coach (pid %s)...\n' "$COACH_PID"
    kill "$COACH_PID" 2>/dev/null || true
    wait "$COACH_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT INT TERM

# Reuse an already-running coach if the port is taken, otherwise start one.
if lsof -ti "tcp:$COACH_PORT" >/dev/null 2>&1; then
  echo "[dev] coach already running on :$COACH_PORT - reusing it."
elif [ ! -x "$UVICORN" ]; then
  echo "[dev] WARNING: $UVICORN not found - starting the app WITHOUT the coach."
  echo "[dev] Set up chess-coach/.venv first (see chess-coach/README.md) to enable coaching."
else
  echo "[dev] starting coach on :$COACH_PORT..."
  ( cd "$COACH_DIR" && exec "$UVICORN" app.main:app --port "$COACH_PORT" --log-level warning ) &
  COACH_PID=$!

  # Wait (up to ~20s) for the coach to answer health checks before launching vite.
  for _ in $(seq 1 40); do
    if curl -sf -o /dev/null "http://localhost:$COACH_PORT/health" 2>/dev/null; then
      echo "[dev] coach is up."
      break
    fi
    # If the coach process died on startup, don't hang - surface it and continue.
    if ! kill -0 "$COACH_PID" 2>/dev/null; then
      echo "[dev] WARNING: coach exited during startup - continuing without it."
      COACH_PID=""
      break
    fi
    sleep 0.5
  done
fi

# Backfill diagnosis Layer A/B facts (board_event/thinking_error — see
# supabase/diagnosis_facts.sql) in the background. Idempotent: only processes
# moments with facts_computed_at IS NULL, so after the first full run this is
# a fast no-op on every later `npm run dev`. Needs the coach reachable and
# Supabase creds in .env; skipped quietly otherwise (e.g. coach not set up).
if curl -sf -o /dev/null "http://localhost:$COACH_PORT/health" 2>/dev/null; then
  if [ -f "$ROOT/.env" ]; then
    set -a
    # shellcheck disable=SC1091
    source "$ROOT/.env"
    set +a
  fi
  if [ -n "${PUBLIC_SUPABASE_URL:-}" ] && [ -n "${SUPABASE_SERVICE_ROLE_KEY:-}" ]; then
    BACKFILL_LOG="/tmp/diagnosis-backfill.log"
    echo "[dev] backfilling diagnosis facts in the background (log: $BACKFILL_LOG)..."
    ( cd "$ROOT" && COACH_BACKEND_URL="http://localhost:$COACH_PORT" \
        npx tsx scripts/diagnosis-backfill-facts.ts > "$BACKFILL_LOG" 2>&1 ) &
    BACKFILL_PID=$!
  fi
fi

# Start vite as a tracked child (not exec) so this shell - and its cleanup trap -
# stays alive; waiting on its PID means Ctrl-C or any signal tears BOTH down and
# never orphans vite.
echo "[dev] starting app (vite)..."
cd "$ROOT"
npm run dev:app &
APP_PID=$!
wait "$APP_PID"
