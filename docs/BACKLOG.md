# Backlog e rastreabilidade — Rede Raiz

Fontes: imagem do User Story Mapping e captura do Trello fornecidas pelo usuário; prompt principal; protocolo T0–T7. Estado histórico do Trello: 2 A fazer, 0 Em andamento, 8 Concluídos. Não há acesso de edição ao quadro por esta captura; o quadro externo **não foi alterado**. A matriz abaixo registra o que existe no código e sua evidência, sem apagar o escopo original.

## Requisitos RR

Legenda de testes: **API** = `backend/tests/test_api.py`; **E2E** = `frontend/tests/journeys.spec.ts` em desktop e mobile. Inspeção significa revisão técnica/heurística, não observação de participantes. Resultados executados e eventuais limitações estão no relatório de entrega.

| ID | Aceite observável | Implementação | Evidência |
|---|---|---|---|
| RR-01 | Busca parcial por nome/descrição/categoria sem acentos, filtros combináveis e recuperação do vazio | GET products e Catalog | API filtros/acentos; E2E busca, vazio, carregamento/erro |
| RR-02 | R$ em venda, ordenação e faixa; modalidades sem preço fictício | money/priceLabel e preço nullable em centavos | API preços positivos/filtros; E2E catálogo/compra |
| RR-03 | Relacionados existentes da mesma categoria abrem seus detalhes | GET similar + ProductDetail | API consulta e E2E similares/histórico |
| RR-04 | Nome/telefone/senha/consentimento válidos, duplicidade recusada e hash no banco | register + formulário | API validação/duplicidade; E2E cadastro |
| RR-05 | Login válido cria sessão, credencial errada falha, ações protegidas exigem sessão | security/auth + Protected | API sessões/CSRF; E2E login e resposta atrasada |
| RR-06 | Sair revoga sessão no servidor e informa encerramento | logout + estado compartilhado | API logout; E2E sair/rota protegida |
| RR-07 | Proposta persistida, oferta correta, aceite por dono, conclusão pelas duas partes | Proposal/transitions + Negotiations | API permissões/estados/concorrência; E2E troca completa |
| RR-08 | CEP validado, retirada0/local500/outra1200, total do servidor explícito como simulação | quote + Propose | API cálculo/CEP; E2E total13/20/8 para arrozR$8 |
| RR-09 | Início, perfil, detalhes, histórico, mobile/desktop, teclado, 404 e recuperação | React Router + Header/Nav | E2E rotas/histórico/404/teclado/responsividade |

## Cartões do Trello preservados

| Cartão original | Estado na captura | Atendimento nesta versão |
|---|---|---|
| Pesquisar valores de itens em R$ | A fazer | RR-02: valores da oferta, filtro mínimo/máximo e ordenação; não há pesquisa de preço de mercado externo |
| ter mais filtros | A fazer | Categoria, modalidade, faixa de preço, proximidade demonstrativa e ordenação |
| Acessar tela inicial | Concluído | RR-09, mantido com rota própria, logo e retorno ao catálogo |
| Pesquisar um produto específico | Concluído | RR-01 ampliado a descrição e tolerância a acentos |
| Ver opções semelhantes aos pesquisados | Concluído | RR-03 com registros reais e navegação |
| Fazer Cadastro | Concluído | RR-04 agora persistido e validado no servidor |
| Fazer Login | Concluído | RR-05 agora com sessão real |
| Consultar valor de frete/entrega | Concluído | RR-08 com cálculo de servidor, sempre simulado |
| Fazer Logout | Concluído | RR-06 com revogação real |
| Comprar/Trocar produtos | Concluído | RR-07 sem confirmação automática indevida e sem pagamento |

## User Story Mapping completo

| Etapa / história original | Critério de aceite e destino | Evidência / ressalva |
|---|---|---|
| Descobrir a comunidade e o aplicativo | `/` explica modalidades e leva a explorar/conta | T0; inspeção e E2E inicial |
| Entender como funciona | Exemplos feijão/sementes e texto direto | IHC; compreensão empírica pendente |
| Saber se é confiável | Dono identificado, perfil/avaliações, segurança e denúncia; sem promessa de garantia | API privacidade/avaliações; inspeção |
| Ver exemplos de uso | Inicial com exemplos de troca e segurança | Inspeção |
| Criar conta com facilidade | Poucos campos, erro/consentimento; usuário persistido | RR-04/API/E2E |
| Incluir dados básicos | Nome, telefone privado, senha e região | RR-04 |
| Usar sem precisar saber muito ler | Ícones com rótulos, voz de navegador e fluxos curtos | Implementado; eficácia com público-alvo **pendente** |
| Realizar login adicionando e-mail e senha | Login por **telefone e senha** como prompt principal/ZIP; e-mail substituído conscientemente | RR-05; decisão de consistência, não requisito esquecido |
| Atualizar dados | `/perfil`, nome/região e feedback de gravação | API perfil; E2E perfil |
| Atualizar senha | Atual verifica e outras sessões são revogadas | API senha/sessões; interface implementada |
| Encontrar o que precisa (sementes/ferramentas/alimentos) | Catálogo e busca parcial em registros persistidos | RR-01 |
| Ver pessoas próximas | `/comunidade`, regiões e avaliações; filtro de distância nos produtos | Localização **demonstrativa**, sem GPS real |
| Filtrar por categoria | Botões com estado pressionado e parâmetros na URL | RR-01/E2E |
| Anunciar o que tem | `/anunciar`, persistência e acesso pelo próprio perfil | API CRUD/E2E publicação |
| Escolher se é troca/empréstimo/venda | Modalidades explícitas, inclui doação | API modalidade/validação; UI formulário |
| Colocar fotos ou áudios | Galeria de **fotos** reais ilustrativas; alternativa “ou” atendida por fotos | Upload de foto/áudio próprio fica em próximo sprint |
| Definir data de devolução (empréstimo) | Data futura no anúncio e proposta | API datas; E2E empréstimo |
| Atualizar preço | Editar anúncio próprio de venda sem acordo ativo | API CRUD/validação; UI edição |
| Atualizar meios de pagamento e/ou troca | Campos payment_methods/exchange_for | API PATCH e UI; sem processamento de pagamento |
| Atualizar status do produto | Disponível/indisponível/arquivado e reserva automática | API estado/CRUD |
| Remover produto do catálogo | Arquivamento reversível por edição, histórico mantido | API archive; UI dialog |
| Conversar de forma simples e segura | Chat privado persistido; acesso só de participantes | API permissões e E2E conversa |
| Combinar local, horário e detalhes | Proposta inclui local/horário; conversa complementa | E2E troca; API campos |
| Fechar conversa se desejado | Fechar/reabrir por participante, sem apagar histórico | API e E2E |
| Trocar/pegar emprestado/vender/comprar | Proposta por modalidade, autorização por papel | API estados; E2E troca/compra/empréstimo |
| Realizar troca de forma segura | Aceite, duas confirmações e cancelamento bloqueado após primeira | API concorrência/permissões e E2E |
| Registrar que foi concluído | Registro de confirmação individual e estado final | API e E2E |
| Solicitar devolução | Empréstimo ativo permite solicitar e acompanhar | API e E2E empréstimo |
| Realizar devolução em data estipulada | Data visível, confirmação de ambas as partes | API e E2E; sem lembrete automático |
| Cancelar venda ou empréstimo | Cancelar proposta enviada/aceita antes da primeira entrega; empréstimo já entregue segue devolução | API cancelamento + UI confirmação |
| Dar feedback e fortalecer confiança | Nota/comentário por autor após concluir/devolver | API unicidade e E2E avaliação |
| Avaliar experiência | Formulário não reaparece para quem já avaliou | API e UI |
| Ajudar outras pessoas da comunidade | Avaliações públicas no perfil do destinatário | API privacidade/reputação |

O mapa repete “Realizar devolução em data estipulada” sob Cancelar venda ou empréstimo. A repetição foi mantida conceitualmente em devolução; cancelar e devolver têm estados distintos, evitando apagar um empréstimo já entregue.

## Regra de manutenção

Toda mudança deverá indicar o ID/história, atualizar o critério de aceite quando necessário, anexar teste/evidência e preservar os casos anteriores. Cartão só pode ser marcado como concluído quando o fluxo existir no código e a validação correspondente estiver registrada. Serviços simulados e pesquisa pendente continuam identificados assim. Reabrir item em caso de regressão; não apagar o histórico.

## Correção RR-09 — regressão após Pages (01/12/2026)

Causa: a migração para HashRouter deixou os acessos diretos dos testes no formato BrowserRouter. As telas esperadas não eram abertas e a execução consumia o timeout de cada cenário. O link de salto de conteúdo também substituía a rota no fragmento.

Correção: testes navegam por /#/rota; o salto de conteúdo move foco/scroll sem alterar a URL. O cenário de teclado agora verifica foco no conteúdo e preservação de /#/catalogo. CI encerra após três falhas para evitar uma sequência de timeouts da mesma regressão. Validação: suíte completa de 22 cenários desktop/mobile, incluindo axe, executada com API real e banco isolado; lint, TypeScript e build. Evidência: docs/evidence/hash-routing-tests.txt.


## Correção RR-01/RR-02 — filtros rápidos mobile (01/12/2026)

Incidente: a execução push 46654445890 falhou no filtro de preço, enquanto a execução pull_request do mesmo commit passou. O trace mostra `/products?q=feijao`, limpeza para `/products?` e recuperação indevida do termo em `/products?q=feijao&mode=venda&max_price=600`. A consulta vazia era correta para esses parâmetros incorretos; não era lentidão da API.

Causa: cada callback de `useSearchParams` partia do último render; uma segunda ação antes do commit da transição do HashRouter recuperava parâmetros antigos. Correção: referência aos últimos parâmetros alterada imediatamente em cada ação; sincronização com parâmetros confirmados preserva navegação/histórico. Os dois botões de limpeza usam a mesma função.

Aceite: limpar busca e selecionar venda no mesmo turno não restaura `q`; preço máximo R$ 6 mantém apenas Milho verde, inclusive após recarregar. Novo E2E reproduziu deterministicamente a falha antes do ajuste. Cenário original preservado; sem aumento de timeout, retries ou esperas artificiais. Evidência e comandos: `docs/evidence/mobile-filter-race.txt`.

## RR-01/RR-04/RR-05 — demonstração hospedada

O catálogo público pode receber sete exemplos fictícios mediante RR_DEMO_CATALOG=1 e comando explícito de seed. As contas fictícias usam senhas aleatórias não divulgadas; dados existentes não são sobrescritos. RR_FRONTEND_DIR permite servir o build React no mesmo host da API, mantendo a sessão HttpOnly, SameSite=Lax e CSRF. Consulte docs/RENDER_DEMO.md para configuração e limitações.

## RR-01/RR-02/RR-04/RR-05/RR-07 — evolução para uso real

- Busca por cidade/comunidade sem acentos e ordenação recente mantêm os filtros anteriores; aceite: região correspondente retorna anúncios e região inexistente retorna vazio.
- Foto própria: formulário permite seleção/preview e imagem aparece no detalhe após gravar; API valida conteúdo, tamanho, propriedade e recodifica sem metadados; mantém galeria e foto do histórico. Testes API + E2E foto.
- PostgreSQL: driver, migração de fotos, health com consulta e serialização das operações via lock transacional; CI dedicado Postgres 16 executa migrações e o mesmo conjunto de contratos, inclusive concorrência. SQLite preservado.
- Propostas: impedir duas abertas simultaneamente para mesmo comprador/anúncio, sem alterar negociações existentes. API testa 409.
- Recuperação: resposta HTML do servidor indisponível é tratada como erro em vez de objeto de dados. Fluxos existentes de tentativa novamente preservados.
- Configuração documentada em docs/PRODUCTION_SETUP.md. A persistência hospedada depende de conexão PostgreSQL configurada; não é migração automática de registros SQLite. Evidência local: API 14 testes, lint, typecheck, build e migração SQLite aprovados; CI registra PostgreSQL e E2E.
