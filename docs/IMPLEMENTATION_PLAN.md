# Plano de implementação — Rede Raiz

Fonte: prompt principal fornecido em 30/11/2026, mapa de histórias, Trello e protocolo T0–T7.

## Estado inicial
Repositório remoto vazio (main sem commits). ZIP React/Vite com imagens locais e CSS aproveitável; cadastro, login, pedido e troca simulados em memória. Busca e ordenação locais funcionais. Sem API, persistência, testes ou anúncios editáveis.

## Decisões
Preservar assets e identidade visual do ZIP; frontend em frontend/, backend FastAPI/SQLAlchemy em backend/. React Router e API na mesma origem por proxy. Sessões opacas HttpOnly com CSRF e hash Argon2. Dinheiro em centavos. SQLite com migração Alembic. Compra é acordo sem pagamento. Troca exige aceite e confirmação das duas partes. Empréstimo exige devolução. Sem serviço pago/deploy. Imagens pré-selecionadas locais, sem upload arbitrário.

## Incrementos
1. Importar e registrar base visual original; criar contrato REST.
2. Backend, regras e testes de integração. Frontend integrado com rotas, catálogo, perfil, anúncios, propostas, mensagens e avaliações.
3. Build, testes de API, E2E mobile/desktop, inspeção heurística e correções.
4. Documentação, matriz de cobertura, demonstração, revisão final e PR sem merge.

## Restrições
Não fabricar pesquisa com pessoas. Teste de usabilidade pendente. Entrega e CEP são demonstrações explícitas. Não expor telefone publicamente. Não fazer deploy/merge. Não sobrescrever branches remotas.
