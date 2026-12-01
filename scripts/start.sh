#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ ! -d .venv ]]; then python3 -m venv .venv; fi
. .venv/bin/activate
python -m pip install -r backend/requirements.txt
(cd backend && python -m alembic upgrade head)
(cd frontend && pnpm install --frozen-lockfile)
echo 'Para dados fictícios: .venv/bin/python -m app.seed no diretório backend, com RR_DEMO=1.'
(cd backend && python -m uvicorn app.main:app --host 127.0.0.1 --port 8000) &
api_pid=$!
trap 'kill "$api_pid" 2>/dev/null || true' EXIT INT TERM
(cd frontend && FIGMA_DEV_SERVER_HOST=127.0.0.1 pnpm dev --port 8443)
