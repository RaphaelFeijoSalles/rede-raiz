# Rede Raiz — continuidade

Leia README.md, docs/DELIVERY_REPORT.md, docs/BACKLOG.md e docs/ARCHITECTURE.md antes de alterar código. Confira a branch e os checks anteriores. Preserve o User Story Mapping e os cartões do Trello transcritos no backlog; não trate cartão histórico concluído como prova de funcionamento.

- Monorepo: frontend React/Vite, backend FastAPI/SQLAlchemy/Alembic. Guia frontend em frontend/AGENTS.md. O servidor NÃO está necessariamente iniciado: verifique antes.
- Dinheiro sempre em centavos; preço somente em venda. Entrega sempre explicitamente simulada.
- Compra é proposta sem pagamento; conclusão exige duas confirmações. Não remover proteções de estado, autorização e CSRF.
- Operações privadas somente aos participantes. Telefones nunca no catálogo/comunidade.
- Cada alteração deve citar o requisito, critério de aceite, teste e evidência em docs/BACKLOG.md. Não apagar funcionalidades concluídas para simplificar uma alteração.
- Antes de PR: pytest, Ruff, typecheck, lint, build e Playwright desktop/mobile pertinentes. Investigue falhas com causa e comando reprodutível; nunca declarar aprovado sem execução.
- Não fabricar testes de usabilidade, métricas, entrevistas ou consentimentos. Teste de usabilidade pendente até pesquisa real documentada.
- Não fazer merge, force push, deploy público, contratar serviços ou executar pagamento. Trabalhe em branch própria e abra PR revisável.
- Não publicar banco, .env, tokens, senhas reais ou resultados de testes com dados pessoais. Contas demo somente seed opt-in local.
