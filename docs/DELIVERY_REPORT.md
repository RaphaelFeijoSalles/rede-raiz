# Entrega — Rede Raiz MVP

30/11/2026, horário de São Paulo. Implementação local e branch de desenvolvimento; sem deploy público, merge, gasto ou pagamento real.

## A. Resultado

O ZIP original foi inspecionado e preservado no primeiro commit. O repositório remoto estava vazio e informava main como branch padrão, ainda sem commits. A versão atual é um monorepo React/TypeScript/React Router e FastAPI/Pydantic/SQLAlchemy/Alembic, com SQLite persistente e seed opt-in.

Cadastro/login/logout deixam de ser simulações em memória. Anúncios, propostas, mensagens, denúncias e avaliações são registros reais. Troca/compra/doação exigem proposta, aceite e duas confirmações; empréstimo acrescenta devolução. A interface distingue envio, aceite e conclusão. Oferta, preço e total vêm dos dados corretos; a proposta congela um resumo do momento da criação. Sem pagamento integrado.

Os nove requisitos RR-01–RR-09 estão **implementados e testados**, dentro das fronteiras explícitas do MVP acadêmico. A matriz BACKLOG.md preserva os dez cartões da captura do Trello e todas as histórias do mapa, com decisões e limitações. O Trello externo não foi alterado por ser apenas uma imagem fornecida.

Incluídos além do núcleo: edição/arquivamento de anúncios, perfil/senha, comunidade e avaliações, conversa persistida com fechar/reabrir, empréstimo/devolução, denúncia e moderação básica de texto, quatro modalidades, novos filtros, voz real de navegador, 404, loading/erro/retry, manifesto inicial de aplicação, logo/favicon, fotos ilustrativas com créditos/licença e apresentação mobile/desktop.

## B. Evidências executadas

| Verificação | Comando / escopo | Resultado |
|---|---|---|
| API | `cd backend && python -m pytest -q` | **12 passed**, 2 avisos de bibliotecas de teste |
| Python estilo | `python -m ruff check .` e `python -m ruff format --check .` em backend | Passou |
| Migração | Upgrade/check; roundtrip downgrade/upgrade em banco descartável | Passou; check sem alterações não migradas |
| Seed | Opt-in, recusa produção/banco existente; duas contas e sete produtos | Verificado |
| Frontend estilo | `pnpm lint` | Passou |
| Tipos | `pnpm typecheck` | Passou |
| Build | `pnpm build`, Vite8.4.0 | Passou; JS290.40KB, gzip90.72KB; CSS42.27KB |
| E2E | `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/tmp/rede-raiz-browser/chrome-headless-shell-linux64/chrome-headless-shell pnpm test` | **22 passed em51.5s**, sem skip/flaky |
| Acessibilidade automatizada | axe com tags WCAG2A/AA,2.1A/AA e2.2AA em inicial/catálogo/login/cadastro, desktop e mobile | Sem violações detectadas no escopo examinado |
| Dependências JS | `pnpm audit --json` | Zero vulnerabilidades reportadas |
| Dependências Python | `python -m pip_audit -r requirements.txt` | Nenhuma vulnerabilidade conhecida reportada |
| Shell | `bash -n scripts/start.sh scripts/verify.sh` | Sintaxe válida; PowerShell não executado neste ambiente |
| Revisão independente | Backend e frontend com revisão das correções | Aprovadas no escopo acadêmico local |

Logs e JSON estão em `docs/evidence`. Capturas reais da aplicação em `docs/screenshots`: inicial, catálogo e negociação em desktop e mobile. O relatório HTML/trace do Playwright pode ser gerado novamente com `pnpm test`; não foi incluído no Git para evitar volume desnecessário.

Os E2E usam API real e banco isolado, duas sessões independentes para negociações, e cobrem cadastro, sessão após recarregar, logout/proteção, busca/filtros/acentos/vazio, proposta e oferta correta, mensagens/fechar/reabrir, aceite, dupla confirmação e avaliação, entrega em três opções, erro de rede/retry, 404, histórico, teclado, responsividade, login com resposta antiga, atualização de perfil, edição→novo, empréstimo/devolução e edição/arquivamento com dialog.

O teste de erro de rede e a resposta de sessão atrasada são cenários controlados explicitamente no código de teste. Não são serviços simulados escondidos na aplicação.

### Investigações e correções relevantes

- Chromium original do ambiente não tinha binário; download padrão Playwright recebeu403; Chrome completo alternativo não pôde criar socket Unix. O **Chrome headless shell** oficial funcionou e permitiu executar os testes. A configuração aceita executável por variável e o caminho temporário acima só descreve este ambiente.
- Testes iniciais encontraram seletor/expectativa com títulos/preços diferentes do seed; foram corrigidos para o dado real, sem mudar a regra para fazer o teste passar.
- Corrigidos: resposta de auth obsoleta, formulário de anúncio reutilizado, feedback perdido ao atualizar perfil, digitação perdida após limpar filtros mobile, submissão acidental ao abrir/cancelar arquivamento e nomes acessíveis divergentes do texto visível.
- Revisão encontrou cabeçalho CSRF não ASCII causando500; novo teste falhou antes da correção e passou com validação prévia.
- Auditoria inicial encontrou sete alertas no Vite herdado, incluindo um alto. Atualização para8.4.0 zerou os alertas conhecidos na auditoria final.

## C. GitHub

Repositório: https://github.com/RaphaelFeijoSalles/rede-raiz

Branch de trabalho: `feat/rede-raiz-fullstack-mvp`.

| Commit | Conteúdo |
|---|---|
| 2f873ac | Base original do ZIP e plano de implementação |
| abd5d93 | API, persistência, sessões, regras e testes |
| 2d646a9 | Interface integrada, rotas, testes E2E, imagens e correções |
| Commit de documentação posterior | Manuais, rastreabilidade, CI e evidências finais; consultar git log |

**PR pendente de branch de base.** A revisão automática rejeitou `git push origin main` por interpretar a criação inicial da branch padrão como mutação consequente fora do fluxo de PR/feature branch. A rejeição não foi contornada. A alternativa permitida é publicar a branch de trabalho. A tentativa `git push -u origin feat/rede-raiz-fullstack-mvp` falhou especificamente com `could not read Username for https://github.com: No such device or address`. O terminal não possui autenticação de escrita. A integração GitHub confirmou permissões da conta e zero branches remotas; suas operações de criar branch exigem commit/ref existente e criar arquivo exige branch existente. Assim, não foi alegada indisponibilidade geral do GitHub: leitura funcionou, mas não houve caminho autorizado concluído para inicializar o repositório vazio.

**Situação final: quatro commits locais, nenhuma branch/PR publicada, nenhuma CI remota executada.** Entrega alternativa concreta: pacote com código rastreado, manuais, evidências, capturas e bundle Git verificável. É possível executar e revisar tudo localmente. O texto concreto de PR está em `docs/PR_DESCRIPTION.md`.

Para abrir o PR preservando uma comparação útil, a base main deve conter somente o commit original `2f873ac`, não toda a implementação. Essa criação depende da autorização específica após a rejeição automática. Sem main, não é possível declarar um PR existente. Não houve merge nem force push. A situação remota final e execução de CI devem ser conferidas no resumo entregue ao usuário.

## D. Executar

Comandos exatos no README e DEVELOPER_GUIDE. Resumo Linux:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.txt
cd backend
python -m alembic upgrade head
RR_DEMO=1 python -m app.seed
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Em outro terminal, `cd frontend`, `pnpm install --frozen-lockfile`, `FIGMA_DEV_SERVER_HOST=127.0.0.1 pnpm dev --port 8443`. Abra http://127.0.0.1:8443. API/docs local em8000. Seed nunca sobrescreve banco existente. A virtualenv e o banco não são versionados.

## E. Demonstração e seminário

Roteiro completo em [DEMO_5_MIN.md](DEMO_5_MIN.md). Use duas sessões: Maria43999990002/MariaDemo123! e Dona Ana43999990001/AnaDemo123!. Jornada: encontrar sementes→propor feijão→aguardar→Ana aceita→as duas confirmam→avaliar. Mostre preço/entrega simulada e logout. Não editar código durante a apresentação.

## F. Pendências e limites

**Teste de usabilidade pendente**. Não há entrevistas, notas, métricas humanas ou validação de campo fabricadas. As planilhas anexadas permanecem sem resultados de participantes.

Acessibilidade automatizada em quatro páginas e verificações de teclado/mobile não certificam WCAG2.2AA de toda a aplicação. PowerShell não foi executado; não há validação de iOS/Safari ou leitor de tela real. PostgreSQL é caminho de evolução, não plataforma já testada. CI está configurada; aprovação local não comprova aprovação remota.

Distâncias são dados de demonstração. CEP é validado por formato e cálculo, sem consulta de endereço. Frete0/5/12 é simulado. A galeria contém fotos ilustrativas, sem upload próprio ou áudio anexado. Voz depende do suporte do navegador e não é reconhecimento de fala. Manifesto é preparação inicial; não existe fila offline nem cache de conversas privadas. Mensagens atualizam manualmente. Sem pagamento, recuperação de senha, SMS, notificações ou central operacional de moderação.

Prioridades, impacto e dificuldade estão em [NEXT_STEPS.md](NEXT_STEPS.md). Antes de público real: pesquisa, política/governança de dados, recuperação/verificação de conta, moderação, HTTPS/backup/observabilidade e revisão de segurança/acessibilidade.

## G. Dependências externas

Para executar localmente: nenhuma conta, chave ou serviço pago. Instalação inicial usa registros Python/npm e download de navegador de teste. As imagens já são locais, com origem/licença documentadas. Futuro: hospedagem com HTTPS e disco/banco persistente, backup, contato de suporte, eventual serviço de notificações/contato sob decisão da equipe. Não foram contratados.

## H. Próxima missão reutilizável

> Continue a Rede Raiz na branch/PR existente. Leia README, DELIVERY_REPORT, BACKLOG e git log; confira CI e jobs anteriores. Não refaça os nove requisitos já entregues. Primeiro resolva a base Git/PR se ainda pendente. Depois prepare uma rodada T0–T7 com participantes reais, mantendo a planilha sem métricas inventadas, ou implemente um item P0 de NEXT_STEPS com aceite, teste e evidência. Preserve autenticação, privacidade, centavos e confirmação bilateral. Sem merge, deploy, pagamento ou serviço pago. Investigue a causa de qualquer falha e registre a correção.

## I. Classificação dos nove requisitos

| Requisito | Classificação | Limite explícito |
|---|---|---|
| RR-01 Busca | Implementado e testado | Busca para pequeno catálogo, sem índice avançado/paginação |
| RR-02 Preços | Implementado e testado | Preço do anunciante, sem pesquisa de mercado externa |
| RR-03 Semelhantes | Implementado e testado | Categoria, sem IA |
| RR-04 Cadastro | Implementado e testado | Sem SMS/verificação de identidade |
| RR-05 Login | Implementado e testado | Sessões locais, limitador de um processo |
| RR-06 Logout | Implementado e testado | Revoga sessão no servidor |
| RR-07 Compra/troca | Implementado e testado | Acordo persistido, sem pagamento/garantia comercial |
| RR-08 Entrega | Implementado e testado | Cálculo demonstrativo solicitado, sem cotação real |
| RR-09 Navegação | Implementado e testado | Chromium desktop/mobile; outros navegadores pendentes |
