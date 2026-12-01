# Próximos passos

Esta lista distingue a entrega acadêmica funcional de uma plataforma aprovada para uso público. A cobertura do backlog original está em BACKLOG.md; itens abaixo não apagam as funcionalidades já implementadas.

## Obrigatório antes de usuários reais

| Prioridade | Pendência | Impacto | Dificuldade |
|---|---|---|---|
| P0 | Rodada moderada T0–T7 com pessoas do público-alvo e correção dos bloqueios | Compreensão e acessibilidade ainda não validadas empiricamente | Média |
| P0 | Política de privacidade, responsáveis, retenção, exclusão/exportação e canais de suporte | Governança dos dados e direitos dos participantes | Média |
| P0 | Recuperação de senha e verificação de contato | Evitar perda de conta/identidade falsa | Média |
| P0 | Operação de moderação e análise de denúncias, critérios e recurso | Denúncia hoje é registro, sem equipe/painel operacional | Média |
| P0 | HTTPS, origem final, cookie Secure, proxy e cabeçalhos de segurança | Proteção de sessão e dados em trânsito | Média |
| P0 | Backups, restauração testada, observabilidade, segredo de ambiente e incidentes | Confiabilidade da operação | Média |
| P0 | Revisão independente de segurança e auditoria WCAG completa com leitor de tela/dispositivos reais | Testes atuais não certificam produção nem WCAG | Média/alta |
| P0 | Controle de cadastros/abuso e rate limit compartilhado ao usar múltiplos workers | Limitação atual é local a um processo | Média |
| P0 | Substituir distâncias/entrega fictícias ou manter recurso claramente demonstrativo e desligado para operação real | Não induzir promessa logística | Média |

## Próximo sprint

- P1: fotos próprias com validação de tipo real, limite de bytes/dimensões, remoção de metadados, armazenamento e moderação; hoje existe galeria local segura.
- P1: ajustar data de devolução e local/horário por acordo com confirmação bilateral, além do chat.
- P1: idempotência por chave nas escritas de criação para recuperar resposta perdida sem risco de proposta duplicada.
- P1: paginação e busca SQL normalizada/indexada para volumes maiores; catálogo acadêmico atual é pequeno.
- P1: busca de comunidade/região e melhoria da geolocalização aproximada com consentimento, sem telefone/endereço público.
- P1: teste de fluxo de doação/recusa/cancelamento também por UI, complementando testes API e UI atuais.
- P1: desacoplar dependências de teste das de execução e gerar lock transitivo Python com hashes.
- P1: modularizar gradualmente CSS herdado/overrides, mantendo regressão visual. Não refazer a identidade.
- P1: confirmar CI remota e abrir PR quando existir base main autorizada; não fazer merge automático.

## Melhorias futuras

- P2: notificações consentidas de proposta e devolução, sem spam.
- P2: PWA com cache apenas de shell público e atualização segura; não cachear conversas, tokens ou dados pessoais.
- P2: mensagens periódicas ou tempo real somente se a pesquisa indicar valor.
- P2: anexos de áudio acessíveis e transcrição opcional sob consentimento.
- P2: PostgreSQL com migrações e concorrência testadas no banco alvo.
- P3: pagamentos, transportadoras e recomendações avançadas só com regras e operação definidas. Não são necessários ao MVP acadêmico.
