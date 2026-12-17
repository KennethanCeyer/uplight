#!/usr/bin/env bash
# Capture a real running macOS window (iTerm2, Terminal, VS Code, JetBrains, UpStudio)
# and frame it with subtle 10px rounding, soft drop shadow, and transparent WebP output.
#
# Usage:
#   bash scripts/capture_macos_real.sh <app_id> <dark|light> [raw_png_path]
# Examples:
#   bash scripts/capture_macos_real.sh iterm2 dark
#   bash scripts/capture_macos_real.sh vscode light /tmp/vscode_light.png
set -euo pipefail

APP_ID="${1:-}"
MODE="${2:-dark}"
INPUT_PNG="${3:-}"

if [ -z "$APP_ID" ]; then
  echo "Usage: $0 <iterm2|terminal|vscode|jetbrains|upstudio|wt> <dark|light> [raw_png_path]"
  exit 1
fi

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DOCS_OUT="$ROOT/docs/assets/guide_${APP_ID}_${MODE}.webp"
WEB_OUT="$ROOT/website/public/images/guide_${APP_ID}_${MODE}.webp"

if [ -z "$INPUT_PNG" ]; then
  if [ "$(uname -s)" != "Darwin" ]; then
    echo "Error: interactive window capture requires macOS, or pass an existing PNG path as 3rd argument."
    exit 1
  fi
  INPUT_PNG="$(mktemp /tmp/uplight_capture_XXXXXX.png)"
  echo "Click the running ${APP_ID} window to capture (without macOS hard shadow — subtle round + soft shadow will be applied cleanly)..."
  screencapture -i -W -o "$INPUT_PNG"
fi

python3 "$ROOT/scripts/frame_real_capture.py" "$INPUT_PNG" "$DOCS_OUT" --mode "$MODE" --radius 10 --width 1280
cp "$DOCS_OUT" "$WEB_OUT"
echo "Updated:"
echo "  - $DOCS_OUT"
echo "  - $WEB_OUT"
