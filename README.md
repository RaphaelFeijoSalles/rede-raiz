# Rede Raiz

Trocar alimentos por sementes, emprestar uma ferramenta, doar o excedente ou combinar uma compra com alguém da comunidade. A Rede Raiz é um MVP acadêmico de Interação Humano-Computador pensado para tornar essas relações claras e acessíveis, sem presumir incapacidade de quem está aprendendo a ler ou usar tecnologia.

Esta versão transforma o protótipo exportado do Figma em aplicação com banco e API reais. Compra significa **proposta de acordo**, sem pagamento. Entrega e distâncias são **simuladas**. **Teste de usabilidade pendente**: testes de software e inspeção não substituem pesquisa com pessoas.

![Catálogo desktop](docs/screenshots/catalogo-desktop.png)

## O que funciona

- Cadastro com consentimento, login, sessão HttpOnly, logout, perfil e troca de senha.
- Catálogo persistido, busca sem acentos, categorias, modalidades, preços em reais, ordenação, faixa de preço e proximidade demonstrativa.
- Detalhes e produtos semelhantes com destinos reais; pessoas da comunidade e avaliações.
- Publicar, editar, mudar disponibilidade e arquivar anúncios próprios. Fotos próprias validadas e galeria local.
- Venda, troca, empréstimo e doação; propostas, aceite/recusa/cancelamento, duas confirmações da entrega e devolução de empréstimos.
- Conversa privada persistida com atualização manual, fechamento/reabertura e avaliação após conclusão.
- Retirada grátis, entrega local R$ 5 e outra região R$ 12, calculadas no servidor e identificadas como simulação.
- Denúncias persistidas, bloqueio básico de texto, telefone privado, permissões por recurso, proteção CSRF e limites de requisição.
- Rotas e histórico, erro/recuperação/404, navegação mobile/desktop, leitura por voz do navegador e manifesto inicial de aplicação.

## Instalação e execução local

Requisitos: Python **3.12+**, Node **24 LTS**, pnpm **11.25.0**, Git. Nenhuma chave ou serviço pago.

Extraia o pacote entregue e abra a pasta `rede-raiz`. A publicação no GitHub ainda depende da inicialização autorizada do repositório; por enquanto, o pacote contém o código e o histórico portátil.

```bash
cd rede-raiz
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.txt
cd backend
python -m alembic upgrade head
RR_DEMO=1 python -m app.seed
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Em outro terminal:

```bash
cd rede-raiz/frontend
pnpm install --frozen-lockfile
FIGMA_DEV_SERVER_HOST=127.0.0.1 pnpm dev --port 8443
```

Abra **http://127.0.0.1:8443**. A API fica em http://127.0.0.1:8000/docs. O frontend usa `/api` através do proxy Vite. Use o mesmo hostname em todas as abas para manter cookies coerentes.

Windows PowerShell: `py -3.12 -m venv .venv`, `.\.venv\Scripts\Activate.ps1`, e `$env:RR_DEMO='1'; python -m app.seed` no diretório backend. Antes de iniciar Vite: `$env:FIGMA_DEV_SERVER_HOST='127.0.0.1'`. Também há `scripts/start.sh` e `scripts/start.ps1`, que instalam dependências, migram e iniciam os dois servidores; o seed é uma etapa explícita, nunca automático.

O arquivo `.env.example` lista a configuração; carregue variáveis no terminal. A aplicação não lê `.env` automaticamente. O banco padrão é `backend/rede_raiz.db` quando iniciado no diretório backend. Faça backup antes de qualquer alteração com dados reais. O seed recusa um banco com usuários; para outra demonstração use um **novo** caminho `DATABASE_URL`, em vez de apagar o banco existente.

## Contas fictícias

Somente para ambiente local após seed opt-in. A interface exibe estas contas apenas no modo desenvolvimento; seed é recusado em produção.

| Pessoa | Telefone fictício | Senha de demonstração |
|---|---|---|
| Dona Ana | 43999990001 | AnaDemo123! |
| Maria | 43999990002 | MariaDemo123! |

Há sete anúncios com as quatro modalidades. Use dois perfis de navegador/janelas privadas distintas para demonstrar as partes sem misturar sessões. As imagens são ilustrativas; não representam produtos de pessoas reais.

## Verificações

Com a virtualenv ativa:

```bash
cd backend
python -m pytest -q
python -m ruff check .
python -m ruff format --check .
cd ../frontend
pnpm typecheck
pnpm lint
pnpm build
pnpm exec playwright install --with-deps chromium
pnpm test
```

Playwright inicia dois servidores isolados e recria somente `frontend/.e2e/e2e.sqlite`, descartável. Não usa o banco de desenvolvimento. Se precisar de um navegador já instalado, defina `PLAYWRIGHT_CHROMIUM_EXECUTABLE` com o caminho do binário. Os resultados ficam em `frontend/test-results/results.json` e `frontend/playwright-report/`. Evidências consolidadas: [relatório de entrega](docs/DELIVERY_REPORT.md).

CI em `.github/workflows/ci.yml` executa API, Ruff, TypeScript, formatação, build e E2E. A execução remota precisa ser confirmada no GitHub; configurar o arquivo não significa que o job passou.

## Organização

| Caminho | Responsabilidade |
|---|---|
| frontend/src/pages | Conta, catálogo/anúncios e negociações |
| frontend/src/api.ts | Contrato tipado e acesso HTTP com CSRF |
| frontend/src/shared.tsx | Sessão, estados, componentes e acessibilidade |
| backend/app | Rotas, validação, persistência e regras |
| backend/migrations | Histórico Alembic |
| backend/tests e frontend/tests | Testes API e E2E |
| docs | Arquitetura, API, backlog, IHC e continuidade |
| scripts | Inicialização, testes e preparação E2E |

[Hospedagem e PostgreSQL](docs/PRODUCTION_SETUP.md) · [Arquitetura](docs/ARCHITECTURE.md) · [API](docs/API.md) · [Backlog completo](docs/BACKLOG.md) · [Manual de uso](docs/USER_MANUAL.md) · [Guia dos desenvolvedores](docs/DEVELOPER_GUIDE.md) · [IHC](docs/IHC.md) · [Próximos passos](docs/NEXT_STEPS.md) · [Imagens/licenças](docs/ASSETS.md).
