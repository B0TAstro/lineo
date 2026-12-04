#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MODEL="vosk-model-small-fr-0.22"
URL="https://alphacephei.com/vosk/models/$MODEL.zip"
# The zip as published: a different download (truncated, replaced) is refused
SHA256="cabf6180e177eb9b3a9a9d43a437bd5e549f3a7d09525e5d69a3fed787be12ad"
MODEL_DIR="$ROOT/models/$MODEL"

if [ -d "$MODEL_DIR" ]; then
  echo "→ $MODEL already in models/"
  exit 0
fi

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

echo "→ downloading $MODEL"
curl -sSfL -o "$TMP/$MODEL.zip" "$URL"
echo "$SHA256  $TMP/$MODEL.zip" | shasum -a 256 -c - >/dev/null || {
  echo "✗ $MODEL.zip does not match its checksum" >&2
  exit 1
}
unzip -q "$TMP/$MODEL.zip" -d "$TMP"
mkdir -p "$ROOT/models"
mv "$TMP/$MODEL" "$MODEL_DIR"

echo "✓ ready ($(du -sh "$MODEL_DIR" | cut -f1))"
