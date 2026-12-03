#!/usr/bin/env bash
set -euo pipefail

workspace_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$workspace_dir"
node scripts/generate-tokens.mjs --check
node scripts/generate-demo.mjs --check
npm run typecheck
npm test
node --test scripts/tokens.test.mjs
node scripts/check-architecture.mjs
(
  cd apps/mobile
  flutter pub get
  flutter analyze
  flutter test --reporter expanded
)
(
  cd packages/flutter-ui
  flutter pub get
  flutter analyze
  flutter test --reporter expanded
)
