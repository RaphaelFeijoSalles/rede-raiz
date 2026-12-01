# Rede Raiz: transformar protótipo em MVP full stack verificável

O protótipo original mantinha conta e ações em memória e concluía uma troca sem aceite da outra pessoa. Esta implementação conecta a interface ao banco/API e torna explícitos o envio da proposta, aceite e confirmação das duas partes.

## Alterações

- FastAPI/Pydantic/SQLAlchemy/Alembic e SQLite, seed local opt-in com duas contas.
- Argon2id, sessão HttpOnly, logout efetivo, CSRF, autorização por recurso e telefone privado.
- Catálogo, filtros, preços/semelhantes, anúncios próprios e quatro modalidades.
- Propostas persistidas, regras de estado/concorrência, chat, avaliação, empréstimo/devolução e denúncia.
- React Router, mobile/desktop, foco/erros/recuperação/404, imagens locais licenciadas e identidade verde/creme.
- Frete e distâncias explicitamente demonstrativos; nenhum pagamento real.
- CI, documentação de continuidade, matriz do User Story Mapping/Trello e demonstração de cinco minutos.

## Requisitos e validação

RR-01–RR-09 implementados e testados no escopo acadêmico. `backend`: 12 testes Pytest, Ruff e migração. `frontend`: TypeScript, formatação, build e 22 E2E desktop/mobile com API real. Axe sem violações detectadas nas quatro páginas públicas examinadas. Auditorias Python/npm sem vulnerabilidades conhecidas reportadas. Evidências e capturas em docs/evidence e docs/screenshots.

## Como revisar

Execute os comandos do README; abra catálogo, entre como Maria e proponha feijão pelas sementes da Ana. Em outra sessão, Ana aceita; confirme de ambos os lados. Verifique também empréstimo/devolução, edição/arquivamento, preço/entrega simulada e logout. Consulte docs/BACKLOG.md para os critérios de aceite.

## Limites

Teste de usabilidade com pessoas pendente; sem métricas inventadas. Sem certificação de produção/WCAG, pagamento, logística, SMS, recuperação de senha, upload arbitrário ou moderação operacional. SQLite e Chromium são as plataformas testadas. Não realizar merge nem deploy automaticamente.
