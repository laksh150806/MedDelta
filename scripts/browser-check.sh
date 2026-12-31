#!/usr/bin/env bash
# Run from the repository root, with port 3000 free.
set -euo pipefail
node server.js &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
for suite in review pdf ocr validation spans hybrid longitudinal reliability; do
  kill -0 "$pid"
  python "scripts/smoke_${suite}.py"
done
python scripts/smoke_platform.py
