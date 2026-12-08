# Rede Raiz — dados persistentes e operação

A aplicação completa permanece disponível no mesmo domínio Render, com cookies HttpOnly, Secure (RR_ENV=production), SameSite=Lax e CSRF. GitHub Pages pode exibir a interface pública, mas não é a origem recomendada para login.

## PostgreSQL (Render ou Supabase)

1. Crie um banco PostgreSQL exclusivo para Rede Raiz. Não reutilize a base de outro projeto. Para Supabase, use a conexão direta se houver IPv6 disponível ou o pooler em modo **session**, porta 5432. Utilize SSL conforme configuração do provedor.
2. No Render, em Environment, substitua DATABASE_URL pela string de conexão PostgreSQL. O código aceita postgresql:// e postgres:// e seleciona psycopg 3; modelo e Alembic também suportam SQLite para desenvolvimento.
3. Mantenha RR_ENV=production e RR_ALLOWED_ORIGINS=https://rede-raiz-api.onrender.com (adicione https://raphaelfeijosalles.github.io apenas se desejar catálogo público nessa origem).
4. Root Directory vazio, Build Command:

   `pip install -r backend/requirements.txt && cd frontend && npx --yes pnpm@11.25.0 install --frozen-lockfile && VITE_API_URL=/api VITE_BASE_PATH=/ npx --yes pnpm@11.25.0 build`

5. Start Command para dados reais (sem seed):

   `cd backend && alembic upgrade head && RR_FRONTEND_DIR=../frontend/dist uvicorn app.main:app --host 0.0.0.0 --port $PORT`

   Para apresentação com banco vazio, pode incluir `RR_DEMO_CATALOG=1 python -m app.seed &&` antes do uvicorn. Esses anúncios são exemplos fictícios e as contas não possuem credenciais divulgadas.
6. Depois do deploy, verifique /api/health, /api/products e cadastro/login no Render. A verificação de saúde consulta o banco.

**Migração de dados existentes:** trocar DATABASE_URL não copia o SQLite. Exportação/importação de registros existentes precisa de backup e migração própria; este PR cria o esquema no novo banco e preserva o SQLite em desenvolvimento. Não substitua uma base com dados importantes sem essa etapa. Não publique a string de conexão nem senhas.

O PostgreSQL mantém dados, fotos e sessões após repouso do Render; a instância Free ainda pode demorar a despertar. O PostgreSQL usa um advisory lock transacional por banco nas operações de negociação concorrentes, equivalente à serialização que o SQLite já utilizava. É uma solução conservadora para MVP, não uma estratégia de escalabilidade ilimitada.

## Fotos e privacidade

O formulário permite enviar JPG/PNG/WebP próprios até 12 MB; o navegador reduz a resolução e o servidor valida o conteúdo, limita a entrada a 2 MB decodificados e 16 milhões de pixels, recodifica para JPEG sem metadados e guarda bytes no banco. As imagens são públicas por referência de anúncio; evite documentos, rostos e endereços. Uma foto de outro usuário não pode ser associada ao próprio anúncio. Fotos de versões anteriores permanecem disponíveis no histórico das propostas. Não existe cobrança ou upload para terceiros.

## Busca e negociação

Filtro por cidade/comunidade e ordenação por anúncios recentes. Distância continua explicitamente demonstrativa, pois não coletamos GPS. A API impede duas propostas simultâneas abertas pelo mesmo comprador no mesmo anúncio. Respostas HTML de indisponibilidade no lugar do JSON são apresentadas como erro recuperável.

## Validação

CI verifica o conjunto de testes da API também no PostgreSQL 16 descartável (migração e concorrência), e mantém os testes SQLite, desktop e mobile. A ativação de banco externo em ambiente publicado depende da configuração e teste da conexão pelo responsável. Os testes de usabilidade com participantes reais continuam pendentes.
