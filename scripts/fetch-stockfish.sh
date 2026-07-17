#!/usr/bin/env bash
# Downloads a static Linux Stockfish binary into ./bin/stockfish for cloud hosts
# (Render / Fly / Railway) that don't ship one. The server engine pool
# (src/lib/server/stockfishPool.ts) finds it via STOCKFISH_PATH=./bin/stockfish.
#
# Runs at BUILD time on the host — NOT needed locally on macOS (the pool already
# finds Homebrew's /opt/homebrew/bin/stockfish). Safe to re-run; it overwrites.
set -euo pipefail

SF_VERSION="${SF_VERSION:-sf_16.1}"
# sse41-popcnt is fast and runs on essentially every modern x86-64 cloud CPU.
# If you ever see "Illegal instruction" at runtime, set SF_ARCH=x86-64 (the most
# compatible build) or SF_ARCH=x86-64-avx2 (faster, only if the host has AVX2).
SF_ARCH="${SF_ARCH:-x86-64-sse41-popcnt}"
ASSET="stockfish-ubuntu-${SF_ARCH}"
URL="https://github.com/official-stockfish/Stockfish/releases/download/${SF_VERSION}/${ASSET}.tar"

echo "→ Fetching Stockfish ${SF_VERSION} (${SF_ARCH})"
rm -rf /tmp/sf && mkdir -p /tmp/sf bin
curl -fsSL "$URL" -o /tmp/sf.tar
tar -xf /tmp/sf.tar -C /tmp/sf

# Locate the binary (named like the asset) and any NNUE net inside the tarball.
SF_BIN="$(find /tmp/sf -maxdepth 2 -type f -name 'stockfish*' ! -name '*.nnue' | head -1)"
if [ -z "${SF_BIN:-}" ]; then echo "✗ Stockfish binary not found in tarball" >&2; exit 1; fi
cp "$SF_BIN" bin/stockfish
chmod +x bin/stockfish

# Modern official builds embed the NNUE net, but copy any loose *.nnue next to the
# binary AND into the repo root (the process CWD) just in case, so EvalFile loads.
for net in $(find /tmp/sf -maxdepth 2 -type f -name '*.nnue'); do
  cp "$net" bin/ 2>/dev/null || true
  cp "$net" .   2>/dev/null || true
done
rm -rf /tmp/sf /tmp/sf.tar

# Smoke test: a working engine answers "uciok".
if printf 'uci\nquit\n' | ./bin/stockfish | grep -q uciok; then
  echo "✓ Stockfish ready at ./bin/stockfish"
else
  echo "✗ Stockfish did not respond to UCI handshake" >&2
  exit 1
fi
