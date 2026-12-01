# Continuidade para os dois desenvolvedores

## Começar sem repetir trabalho

Leia o relatório de entrega e a matriz do backlog. Faça `git fetch`, confira branch/PR/checks existentes e leia o último commit. Não reproduza um recurso já entregue só porque uma execução anterior falhou. O README contém os comandos completos para iniciar; este guia explica como evoluir.

Para uma pessoa com menos experiência, comece por rótulos, componentes ou um filtro existente, sempre acompanhado por outra na revisão. Para quem tem mais prática, priorize regras/segurança e evolução do banco. Ambos devem entender e executar a jornada T4 antes de alterar o domínio.

## Ambiente

Python 3.12+, Node24, pnpm11.25.0. Crie `.venv`, ative e instale `backend/requirements.txt`. Em `backend`: `python -m alembic upgrade head`. Para dados fictícios em banco vazio: `RR_DEMO=1 python -m app.seed`. Inicie `python -m uvicorn app.main:app --host 127.0.0.1 --port 8000`. Em outro terminal, `cd frontend`, `pnpm install --frozen-lockfile` e `FIGMA_DEV_SERVER_HOST=127.0.0.1 pnpm dev --port 8443`.

Não ative seed num serviço público. Para uma nova demonstração, use `DATABASE_URL=sqlite:///./outra_demo.db` em todos os comandos backend. Sem apagar bancos existentes. `.env.example` é referência, não carregamento automático. No Windows use `$env:NOME='valor'` em lugar de `NOME=valor comando`; comandos PowerShell adicionais no README.

## Evoluir banco e API

1. Entenda o requisito e acrescente caso de teste observável em `backend/tests/test_api.py` antes da correção/regra.
2. Valide entrada em `app/schemas.py`. Inclua limites, invariantes e uma mensagem adequada. Nunca confiar em preço, dono ou participante enviado pelo cliente.
3. Mantenha regra de domínio em `services.py`; autorização em rotas e segurança. Use serializers públicos explícitos.
4. Para novo modelo/campo, altere `models.py`, execute `python -m alembic revision --autogenerate -m "descricao"`, revise a migração e aplique `python -m alembic upgrade head` em banco de teste. Não use `create_all` em produção.
5. Teste permissões negativas e concorrência quando houver reserva/confirmacão. Atualize OpenAPI/contrato e frontend tipado.
6. Rode `python -m pytest -q`, `python -m ruff check .`, `python -m ruff format --check .`. Depois da alteração, banco alvo diferente exige sua própria suíte.

SQLite tem WAL, foreign keys e timeout. O teste usa diretório temporário e recria tabelas somente ali. Migrações precisam de smoke em banco vazio e rollback separado; nunca teste downgrade com dados importantes.

## Evoluir interface

As páginas ficam em `src/pages`; não defina componentes com estado dentro do render de App, porque isso pode perder formulário/foco. Rotas em `App.tsx`; API tipada em `api.ts`; estado de sessão e estados compartilhados em `shared.tsx`. Atualizações assíncronas de sessão usam epoch para descartar respostas antigas. Ao mudar entre edição e novo anúncio, a chave do formulário deve mudar.

Filtros estão na URL para funcionar com recarregar e Voltar. Não sincronize todo objeto de parâmetros com campo de busca: isso apagava digitação rápida ao limpar filtros. A sincronização observa somente q e ocorre antes da pintura.

Tokens estão em `src/index.css`. A base do ZIP foi mantida; overrides no bloco Rede Raiz definem grid desktop, navegação mobile, formulários e estados. Faça limpeza futura por componente de modo incremental; não substitua tudo por outro template. Use Lucide com texto visível, foco forte, áreas de toque de 44px+ e redução de movimento. Não acrescente dependência de fontes remotas.

## Testar integração

`pnpm typecheck`, `pnpm lint`, `pnpm build`. `pnpm exec playwright install --with-deps chromium` uma vez; `pnpm test` inicia API8001/frontend8444 isolados e recria apenas `.e2e/e2e.sqlite`. Cenários desktop e Pixel7 usam Chromium. Capturas ficam em `docs/screenshots` e resultados em `test-results`. Ambiente sem browser padrão pode definir `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/caminho/chrome-headless-shell`.

Não aumentar timeout para esconder seletor incorreto ou falha de aplicação. Leia erro, snapshot e trace. Testes usam duas sessões reais para uma troca; simulação de erro de rede é isolada e explícita. Não são testes com pessoas.

## Problemas comuns

| Sintoma | Investigação / solução |
|---|---|
| Banco indisponível/503 | Diretório backend correto, DATABASE_URL, `alembic current`, `alembic upgrade head`, permissões de arquivo |
| Não conecta API | Uvicorn8000 ativo, proxy `/api`, alvo API_PROXY_TARGET; API docs funciona? |
| Erro de origem/403 | Hostname/porta consistentes e RR_ALLOWED_ORIGINS explícito; preserve Origin no proxy |
| Sessão antiga/CSRF | Atualize página para `/auth/me`; veja cookie e cabeçalho; não desative CSRF |
| Seed recusa banco | Use novo DATABASE_URL e migre; seed não deve sobrescrever usuários |
| Anúncio não edita | Existe acordo aceito/empréstimo ativo? Resolva o acordo, preserve a regra |
| Browser Playwright ausente | Instale binários ou defina executável; não declare E2E aprovado sem abrir navegador |
| uv_interface_addresses no ambiente restrito | Use FIGMA_DEV_SERVER_HOST=127.0.0.1 |
| Porta ocupada | Confira processos; não mate servidores alheios. Escolha outra porta e ajuste CORS/proxy/teste |

## Git e revisão

Branch `feat/descricao` ou `fix/descricao` a partir de base conhecida. Commits por mudança lógica, sem banco, logs pessoais ou credenciais. Execute checks relevantes, abra PR com problema, comportamento final, requisitos e evidências. Sem merge automático, force push ou deploy. CI configurada não equivale a CI executada: confira o job remoto.

## Reutilizar metodologias solicitadas

Foram consultados os projetos [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) e [Superpowers](https://github.com/obra/superpowers), ambos MIT. Revisões consultadas: UI/UX `8dcc92c1970fa40d204dcdcce42bda9862371501`; Superpowers `22f0b463e7a5e579904dd6211a520321035526f7`. Consulte READMEs/licenças atuais antes de instalar; não há cópia integral dessas skills no produto.

UI/UX: CLI atual `ui-ux-pro-max-cli`, comando `uipro init --ai codex` (execute em ambiente da equipe, após revisar o que será criado). A busca usada nesta missão foi `python scripts/search.py "community agriculture marketplace accessible" --design-system -p "Rede Raiz" -f markdown` na instalação temporária. Resultado relevante: estilo orgânico, contraste verificável, foco visível e baixa dependência de rede. Mantivemos a paleta solicitada e fontes do sistema em vez de adotar automaticamente toda recomendação.

Superpowers: instalação atual pelo marketplace Codex descrito no README oficial. Nesta execução foram aplicados planejamento escrito, testes de regressão, investigação de causas e revisão independente de backend e frontend. Regras de pausa incompatíveis com a autorização explícita do usuário não substituíram o escopo autorizado. Não há telemetria dessas ferramentas incorporada à aplicação.
