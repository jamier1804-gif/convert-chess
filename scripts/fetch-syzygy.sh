#!/usr/bin/env bash
# Downloads the 3-4-5 piece Syzygy endgame tablebase (~940 MB, 290 files) into
# ./bin/syzygy, builds the native prober bin/tbserve (scripts/tbserve), and
# vendors python-chess into ./bin/pylib for the fallback scripts/tbserver.py. Level exams then judge every move against
# our own copy instead of the rate-limited Lichess tablebase API.
#
# Runs at BUILD time on Render (see render.yaml). Locally, run it once:
#   bash scripts/fetch-syzygy.sh
# Safe to re-run: files already present at the right size are skipped.
set -euo pipefail

MIRROR="${SYZYGY_MIRROR:-http://tablebase.sesse.net/syzygy/3-4-5}"
DEST="${SYZYGY_DEST:-bin/syzygy}"
PYLIB="bin/pylib"
PYTHON_CHESS_VERSION="1.11.2"
mkdir -p "$DEST" "$PYLIB"

echo "→ Listing Syzygy 3-4-5 tables from $MIRROR"
FILES=$(curl -fsSL "$MIRROR/" | grep -o 'href="[^"]*\.rtb[wz]"' | sed 's/href="//;s/"//' | sort -u)
COUNT=$(echo "$FILES" | wc -l | tr -d ' ')
if [ "$COUNT" -lt 290 ]; then echo "✗ Expected 290 table files, mirror listed $COUNT" >&2; exit 1; fi

# The mirror answers 403 to parallel connections, so fetch one at a time.
echo "→ Downloading $COUNT tables into $DEST (skipping ones already present)"
echo "$FILES" | xargs -P "${SYZYGY_PARALLEL:-1}" -I{} sh -c '
  f="$1"; dest="$2/$f"
  [ -s "$dest" ] && exit 0
  curl -fsSL --retry 3 "$3/$f" -o "$dest.part" && mv "$dest.part" "$dest"
' _ {} "$DEST" "$MIRROR"

HAVE=$(ls "$DEST" | grep -c '\.rtb[wz]$' || true)
if [ "$HAVE" -lt 290 ]; then echo "✗ Only $HAVE of 290 tables downloaded" >&2; exit 1; fi
echo "✓ $HAVE tables ($(du -sh "$DEST" | cut -f1)) in $DEST"

# Fast native prober (bin/tbserve): Fathom, pinned, compiled with the
# system C compiler. ~100x faster than the Python prober, which stays as the
# fallback if no compiler is available.
FATHOM_SHA="c9c6fef0dddc05d2e242c183acf5833149ab676d"
if command -v cc >/dev/null 2>&1; then
  echo "→ Building bin/tbserve (Fathom ${FATHOM_SHA:0:7})"
  rm -rf /tmp/fathom && mkdir -p /tmp/fathom
  curl -fsSL "https://github.com/jdart1/Fathom/archive/$FATHOM_SHA.tar.gz" | tar -xz -C /tmp/fathom
  FSRC="/tmp/fathom/Fathom-$FATHOM_SHA/src"
  cc -std=gnu99 -O2 -DTB_NO_THREADS -I"$FSRC" scripts/tbserve/tbserve.c "$FSRC/tbprobe.c" -o bin/tbserve
  rm -rf /tmp/fathom
  if printf '{"id":1,"fen":"2K5/2P2k2/8/8/8/7r/R7/8 w - - 0 1"}\n' | bin/tbserve --path "$DEST" | grep -q '"category": "win"'; then
    echo "✓ Native prober ready at bin/tbserve"
  else
    echo "⚠ bin/tbserve failed its smoke test; removing it (Python prober will be used)" >&2
    rm -f bin/tbserve
  fi
else
  echo "⚠ No C compiler: skipping bin/tbserve (Python prober will be used)" >&2
fi

# python-chess is pure Python. pip if present, otherwise unpack the sdist.
if [ ! -f "$PYLIB/chess/syzygy.py" ]; then
  echo "→ Vendoring python-chess $PYTHON_CHESS_VERSION into $PYLIB"
  if python3 -m pip --version >/dev/null 2>&1; then
    python3 -m pip install --quiet --no-deps --target "$PYLIB" "chess==$PYTHON_CHESS_VERSION"
  else
    rm -rf /tmp/pychess && mkdir -p /tmp/pychess
    curl -fsSL "https://files.pythonhosted.org/packages/source/c/chess/chess-$PYTHON_CHESS_VERSION.tar.gz" -o /tmp/pychess/chess.tgz
    tar -xzf /tmp/pychess/chess.tgz -C /tmp/pychess
    cp -R "/tmp/pychess/chess-$PYTHON_CHESS_VERSION/chess" "$PYLIB/"
    rm -rf /tmp/pychess
  fi
fi

# Smoke test: a Lucena position must probe as a win for the side to move.
RESULT=$(printf '{"id":1,"fen":"2K5/2P2k2/8/8/8/7r/R7/8 w - - 0 1"}\n' \
  | PYTHONPATH="$PYLIB" python3 scripts/tbserver.py --path "$DEST" | head -1)
if echo "$RESULT" | grep -q '"category": *"win"'; then
  echo "✓ Local tablebase answers correctly"
else
  echo "✗ Local tablebase smoke test failed: $RESULT" >&2
  exit 1
fi
