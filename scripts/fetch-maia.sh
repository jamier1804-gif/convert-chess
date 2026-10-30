#!/usr/bin/env bash
# Downloads the Maia-3 human-move model (~45 MB ONNX, from the Maia Chess
# project) into ./bin/maia3.onnx. The server (src/lib/server/maia.ts) loads it
# to pick human-like moves for the computer side in drills and arcade modes.
# Without the file the server just plays as before, so this is optional.
#
# Runs at BUILD time on Render (package.json postbuild). Locally, run it once:
#   bash scripts/fetch-maia.sh
# Safe to re-run: a file already present with the right checksum is kept.
set -euo pipefail

# Pinned to a commit so the checksum below stays valid.
COMMIT="0013cc8e6ec52c88f5b3d694781d4cc8427cb91a"
URL="https://raw.githubusercontent.com/CSSLab/maia-platform-frontend/${COMMIT}/public/maia3/maia3_simplified.onnx"
SHA256="405bf76c15727dad8728b352c06a8f3c1b80fb2760e8d666b32485c63d75b856"
DEST="${MAIA_MODEL_PATH:-bin/maia3.onnx}"

sha_of() {
  if command -v sha256sum >/dev/null; then sha256sum "$1" | cut -d' ' -f1; else shasum -a 256 "$1" | cut -d' ' -f1; fi
}

mkdir -p "$(dirname "$DEST")"
if [ -s "$DEST" ] && [ "$(sha_of "$DEST")" = "$SHA256" ]; then
  echo "✓ Maia model already at $DEST"
  exit 0
fi

echo "→ Fetching Maia-3 model"
curl -fsSL --retry 3 "$URL" -o "$DEST.part"
if [ "$(sha_of "$DEST.part")" != "$SHA256" ]; then
  rm -f "$DEST.part"
  echo "✗ Maia model checksum mismatch" >&2
  exit 1
fi
mv "$DEST.part" "$DEST"
echo "✓ Maia model ready at $DEST"
