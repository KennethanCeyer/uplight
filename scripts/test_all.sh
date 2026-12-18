#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "[1/6] Type checking src/main.up..."
up check src/main.up

echo "[2/6] Linting src/ and tests/..."
up lint src/ tests/

echo "[3/6] Running native tests with >=95% LLVM coverage..."
up test --coverage --min-coverage 95 --no-cache tests/

echo "[4/6] Building -O3 native binary & verifying WCAG/APCA/CVD gate + 100KB <50ms benchmark..."
mkdir -p dist
up build -O3 -o dist/uplight src/main.up
./dist/uplight --version
./dist/uplight --list
NO_COLOR=1 ./dist/uplight --audit
./dist/uplight check-contrast --json | grep -q '"pass":true'
./dist/uplight export --format css | grep -q -- '--ul-bg-canvas:'
./dist/uplight bench
./dist/uplight bench --json | grep -q '"pass":true'

echo "[5/6] Exporting all 68 theme files & syncing assets..."
./dist/uplight --export themes
./dist/uplight --languages
node scripts/sync-assets.mjs

echo "[6/6] Building & verifying UpLight interactive SSR website..."
cd website
if [ ! -d node_modules ]; then
  npm install --no-audit --no-fund
fi
npm run build
npm run verify

echo "PASS: all 6 UpLight verification stages succeeded!"
