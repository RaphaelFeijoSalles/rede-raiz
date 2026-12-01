$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
$root = (Get-Location).Path
if (!(Test-Path '.venv')) { python -m venv .venv }
$python = Join-Path $root '.venv/Scripts/python.exe'
& $python -m pip install -r backend/requirements.txt
if ($LASTEXITCODE -ne 0) { throw 'Falha ao instalar backend' }
Push-Location backend
& $python -m alembic upgrade head
if ($LASTEXITCODE -ne 0) { throw 'Falha na migração' }
Pop-Location
Push-Location frontend
pnpm install --frozen-lockfile
if ($LASTEXITCODE -ne 0) { throw 'Falha ao instalar frontend' }
Pop-Location
$api = Start-Process $python -ArgumentList '-m','uvicorn','app.main:app','--host','127.0.0.1','--port','8000' -WorkingDirectory (Join-Path $root 'backend') -PassThru
try {
  $env:FIGMA_DEV_SERVER_HOST = '127.0.0.1'
  Push-Location frontend
  pnpm dev --port 8443
} finally { Pop-Location; Stop-Process -Id $api.Id -ErrorAction SilentlyContinue }
