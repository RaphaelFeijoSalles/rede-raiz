# Rede Raiz API

Python 3.12+. API em `/api`, documentação local em `/docs`.

```bash
python -m pip install -r requirements.txt
export DATABASE_URL=sqlite:///./rede_raiz.db
alembic upgrade head
uvicorn app.main:app --host 127.0.0.1 --port 8000
```

O aplicativo não cria tabelas nem usuários automaticamente. Para demonstração, em banco vazio e depois da migração:

```bash
RR_DEMO=1 python -m app.seed
```

Dona Ana: `43999990001` / `AnaDemo123!`. Maria: `43999990002` / `MariaDemo123!`. A criação das contas de demonstração é recusada quando `RR_ENV=production`. O seed também recusa bancos que já contêm usuários.

```bash
pytest -q
ruff check .
ruff format --check .
```

## Configuração e segurança

- `DATABASE_URL`: padrão `sqlite:///./rede_raiz.db`. Migrações são explícitas via Alembic. SQLite usa `BEGIN IMMEDIATE`; PostgreSQL usa psycopg e advisory lock transacional para serializar transições concorrentes. Consulte docs/PRODUCTION_SETUP.md.
- `RR_ALLOWED_ORIGINS`: lista de origens separadas por vírgula. Padrões explícitos localhost/127.0.0.1 nas portas 5173 e 8443, incluindo HTTPS em 8443; wildcard é recusado. Configure a origem final quando aplicável.
- `RR_ENV=production` ativa cookie Secure. `RR_COOKIE_SECURE=1` também pode ativar Secure em ambiente HTTPS de teste. Cookie HttpOnly, SameSite=Lax, sete dias de validade; somente SHA-256 do token de sessão é persistido.
- `/api/auth/me` retorna `{user, csrf_token}`. Login e cadastro também retornam o token. Enviar `X-CSRF-Token` em alterações autenticadas. Origem e `Sec-Fetch-Site` são verificados em todas as alterações, incluindo login e cadastro. O proxy deve preservar o host e o protocolo corretos.
- Senhas Argon2id; login inexistente verifica hash fictício para reduzir diferenças de tempo. Trocar senha revoga as outras sessões. Telefones aparecem apenas na autenticação e no perfil próprio.
- Limite de corpo 32 KiB, inclusive transmissão sem Content-Length, exceto criação/edição de produtos (2,9 MB). Fotos próprias passam por validação de formato, tamanho, recodificação e autorização; galeria com allowlist. Bloqueio básico de palavras de conteúdo proibido; denúncias são registradas sem bloqueio automático.
- Login/cadastro limitados por IP (30/15 min) e telefone (8/15 min), em memória no processo. Para múltiplos workers, implantar um limitador compartilhado ou proteção equivalente no proxy. Não configurar confiança irrestrita em cabeçalhos de proxy.
- Local de encontro e mensagens são privados aos participantes. Fechar conversa afeta apenas o autor e preserva todo o histórico; reabrir permite novos envios.

## Regras de integração

Preços e totais em centavos inteiros. Entrega simulada: retirada 0, local 500, outra localidade 1200; entregas local e em outra localidade exigem CEP válido. A proposta armazena os valores e dados do anúncio no momento da criação. Não há pagamento, transferência bancária ou frete real.

Propostas: enviada → aceita → concluída após confirmação de ambas as partes. Empréstimos: aceita → emprestado → devolucao_solicitada → devolvido, também com dupla confirmação de devolução. Anúncios e propostas de empréstimo exigem data futura de devolução. Vendas exigem preço positivo. Aceitar reserva o anúncio; cancelar antes da primeira confirmação libera a reserva; concluir indisponibiliza; devolver disponibiliza. Durante um acordo ativo o anúncio não pode ser editado ou arquivado. Ofertas concorrentes permanecem visíveis, mas outra aceitação é recusada enquanto o anúncio estiver reservado. Avaliações são únicas por proposta/autor e só permitidas após conclusão ou devolução.

Busca ignora maiúsculas e acentos. Filtros de preço selecionam somente anúncios de venda. Distâncias são demonstrativas (zero em novos anúncios), sem geolocalização real. A API retorna erros no formato `{detail: string}`.

## Limites conhecidos

Aplicação acadêmica local: moderação de texto é básica, não existe painel administrativo de análise de denúncias, geocodificação, logística, pagamento, recuperação de senha, verificação por SMS ou entrega de notificações. SQLite exige armazenamento persistente e backups sob responsabilidade de quem executar. Não habilite o seed local com senhas conhecidas em serviço público. O seed hospedado explícito usa contas fictícias com senhas aleatórias não divulgadas.
