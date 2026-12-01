"""Recreate ONLY the disposable E2E database; never touches development data."""
import os
from pathlib import Path
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
folder = root / 'frontend' / '.e2e'
folder.mkdir(exist_ok=True)
db = folder / 'e2e.sqlite'
if db.exists():
    db.unlink()
env = os.environ | {'DATABASE_URL': f'sqlite:///{db}', 'RR_DEMO': '1'}
subprocess.run([sys.executable, '-m', 'alembic', 'upgrade', 'head'], cwd=root / 'backend', env=env, check=True)
subprocess.run([sys.executable, '-m', 'app.seed'], cwd=root / 'backend', env=env, check=True)
