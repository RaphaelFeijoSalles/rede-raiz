# Arquitetura e decisões

## Caminho de uma operação

O navegador React acessa `/api` na mesma origem. Em desenvolvimento, Vite encaminha a requisição para FastAPI. FastAPI valida o JSON com Pydantic, verifica sessão e autorização, aplica regras e persiste com SQLAlchemy. Alembic cria o esquema explicitamente. SQLite continua disponível para desenvolvimento; PostgreSQL tem driver e validação dedicada em CI.

Em hospedagem futura, um proxy HTTPS deve servir `frontend/dist`, retornar `index.html` para rotas da SPA e encaminhar `/api` ao backend preservando host/origem. Vite dev/preview não é servidor de produção. Não houve deploy.

## Responsabilidades

- `frontend/src/api.ts`: tipos, valores monetários e transporte. Cookie não fica em localStorage. O token CSRF permanece em memória e é recuperado de `/auth/me`.
- `shared.tsx`: sessão, rotas protegidas, foco na mudança de página, carregamento, erros, confirmação por dialog e voz real do navegador.
- `pages/Account.tsx`: descoberta, cadastro, login, perfil e privacidade.
- `pages/Catalog.tsx`: busca/filtros na URL, catálogo, similares, comunidade e CRUD de anúncios.
- `pages/Negotiations.tsx`: proposta, orçamento, histórico, ações permitidas, chat e avaliação.
- `backend/app/routes.py`: endpoints e autorização por recurso.
- `schemas.py`: tipos restritos, limites e validação de negócio de entrada.
- `services.py`: cálculo, serialização pública e transições.
- `security.py`: Argon2id, sessões opacas, CSRF e limitação de tentativas.
- `database.py`, `models.py`, `migrations/`: persistência e evolução do esquema.

## Modelo de dados

| Entidade | Dados e vínculos |
|---|---|
| User | Nome, telefone único privado, hash de senha, região |
| Session | Hash do token aleatório, user_id, CSRF, expiração |
| Product | Dono, título, descrição, categoria, modalidade, preço nullable, imagem permitida, região, disponibilidade e devolução |
| Proposal | Produto, comprador/interessado e anunciante, oferta, estado, resumo e preços congelados, confirmações de cada parte |
| Message | Proposta, autor e texto limitado, instante UTC |
| Review | Proposta, autor, destinatário e nota; único por proposta/autor |
| Report | Produto, autor e motivo; único por produto/autor |

Telefone nunca integra os serializers públicos. O local do encontro, CEP e mensagens são restritos aos participantes. A proposta congela título, imagem e preços do momento da criação; não há pagamento.

## Sessões e limites

Cookie opaco `rr_session`: HttpOnly, SameSite=Lax, validade de sete dias, Secure quando produção/HTTPS configurado. Somente digest SHA-256 do token aleatório vai ao banco. Login substitui a sessão anterior no mesmo navegador; logout revoga-a no banco. Atualizar senha revoga outras sessões. Senhas são Argon2id com parâmetros da biblioteca. Token CSRF é exigido em toda escrita autenticada. Origem e Sec-Fetch-Site protegem também cadastro/login. Corpo máximo 32 KiB nas rotas gerais; criação e edição de anúncios aceitam até 2,9 MB para fotos. Apenas JPEG, PNG e WebP, recodificados como JPEG sem metadados e persistidos no banco.

O limitador é em memória e vale para um processo local; antes de escalar, compartilhá-lo entre workers. Não há recuperação de senha/SMS. Política e operação com usuários reais precisam ser definidas.

## Estados e consistência

| Ação | Origem | Destino | Quem pode |
|---|---|---|---|
| Criar | Produto disponível | enviada | Pessoa diferente do dono |
| Aceitar | enviada | aceita | Anunciante; reserva anúncio |
| Recusar | enviada | recusada | Anunciante |
| Cancelar | enviada/aceita sem confirmações | cancelada | Participante; libera reserva se houver |
| Confirmar | aceita | aceita ou concluida | Cada parte; só duas confirmações concluem |
| Confirmar empréstimo | aceita | emprestado após ambas | Cada parte |
| Solicitar devolução | emprestado | devolucao_solicitada | Participante |
| Confirmar devolução | devolucao_solicitada | devolvido após ambas | Cada parte; libera anúncio |
| Fechar/reabrir conversa | Qualquer | Estado do acordo preservado | Cada participante para si |

Ações incompatíveis retornam 409/403. Confirmação repetida da mesma parte não conta como segunda pessoa. SQLite `BEGIN IMMEDIATE` serializa as transições antes da leitura; os testes exercitam aceites e confirmações concorrentes. Anúncios com acordo ativo não podem ser editados/arquivados. Uma confirmação de entrega bloqueia cancelamento unilateral.

PostgreSQL usa psycopg e um advisory lock transacional comum às operações de escrita críticas, conservando a serialização antes das leituras. Um job de CI executa migrações e os contratos de concorrência em Postgres 16. A conexão hospedada deve ser configurada e verificada conforme docs/PRODUCTION_SETUP.md.

## Escolhas e limites

Preservamos paleta, imagens e componentes visuais aproveitáveis, mas substituímos componentes definidos dentro de App e telas em memória por módulos/rotas reais. O protótipo não tinha backend ou armazenamento para preservar. Galeria controlada e fotos próprias verificadas; comunicação é persistida com atualização manual, sem alegar tempo real. Manifesto é preparação inicial para PWA, sem cache de respostas privadas ou fila offline. Sem pagamentos, IA externa, infraestrutura paga ou microserviços.
