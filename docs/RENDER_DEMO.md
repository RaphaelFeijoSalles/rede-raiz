# Demonstração no Render

Em um Web Service Python, use a raiz do repositório (Root Directory vazio).
Build: `pip install -r backend/requirements.txt && cd frontend && npx --yes pnpm@11.25.0 install --frozen-lockfile && VITE_API_URL=/api VITE_BASE_PATH=/ npx --yes pnpm@11.25.0 build`
Start: `cd backend && alembic upgrade head && RR_DEMO_CATALOG=1 python -m app.seed && RR_FRONTEND_DIR=../frontend/dist uvicorn app.main:app --host 0.0.0.0 --port $PORT`
Defina RR_ENV=production e DATABASE_URL=sqlite:///./rede_raiz.db para demonstração temporária.
Use a URL do Render para o aplicativo completo; o GitHub Pages continua separado e não oferece sessão entre sites.
As contas automáticas são fictícias e têm senhas aleatórias não divulgadas; cadastre contas próprias para testar os fluxos completos. Seed não altera banco com usuários.
O SQLite local é perdido em repousos/redeploys do plano gratuito; não use dados reais.
