#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
(cd backend && python -m pytest -q && python -m ruff check . && python -m ruff format --check .)
(cd frontend && pnpm typecheck && pnpm lint && pnpm build && pnpm test)
