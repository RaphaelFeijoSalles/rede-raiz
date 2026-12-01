# Demonstração de cinco minutos

Preparação: executar migração e seed em banco novo de demonstração. Iniciar API e frontend conforme README. Abrir navegador normal (Maria) e janela privada/perfil separado (Dona Ana). No mesmo perfil, as abas compartilham cookie; não tentar representar duas pessoas no mesmo perfil. CEP fictício86000000. Não usar dados ou dinheiro reais.

| Tempo | Demonstração | O que explicar |
|---|---|---|
| 0:00–0:35 | Página inicial; explique troca/empréstimo/doação/venda e exemplos | Persona orienta investigação, não infantilização. Identidade de terra/cooperacão. Voz depende do navegador e é real, sem IA externa |
| 0:35–1:10 | Entrar como Maria; buscar milho; filtrar Sementes | Busca sem acentos, textos curtos, ícones rotulados, estados claros |
| 1:10–1:40 | Abrir Sementes de milho crioulo da Dona Ana; conferir perfil, região e desejo de troca | Preço não é inventado para troca; fotos e distâncias são demonstrativas |
| 1:40–2:20 | Propor2kg de feijão, Feira da comunidade, retirada; enviar | “Aguardando resposta” demonstra que enviar ainda não é aceitar ou concluir |
| 2:20–3:15 | Na outra janela, Ana entra, abre Conversas, lê proposta e mensagem e aceita | Persistência real e autorização por papel. Encontro seguro em local público |
| 3:15–3:55 | Encene a entrega; Maria confirma, ainda não conclui; Ana confirma e conclui | Duas confirmações registradas no servidor, sem pagamento automático. Avaliar a experiência |
| 3:55–4:35 | Abrir venda de arrozR$8; entrega local com CEP→R$13; outra região→R$20; retirada→R$8 | Cálculo do backend, sempre simulado e sem transportadora. Não enviar um novo pedido se não houver tempo |
| 4:35–5:00 | Mostrar anúncio próprio/perfil e sair; resumir método de avaliação | Testes automatizados e inspeção realizados; **teste de usabilidade pendente** |

Contas locais: Ana43999990001/AnaDemo123!, Maria43999990002/MariaDemo123!. A configuração de produção não carrega esses usuários automaticamente e o seed é bloqueado em produção.

Se uma proposta já foi concluída numa apresentação anterior, crie um anúncio de troca novo pela Ana antes de começar ou use banco novo de demonstração. Não altere o código, reabra estados no banco nem esconda o histórico durante a apresentação.

## Preparação para o seminário

Leve: mapa de histórias, matriz BACKLOG.md, protocolo originalT0–T7, planilha ainda sem participantes, capturas desktop/mobile e resultados dos testes. Mostre um problema do protótipo corrigido: ele concluía a troca sem outra parte, enquanto esta versão torna explícitos envio, aceite e duas confirmações. Relacione a Norman (feedback/modelo conceitual/restrições) e Krug (caminho claro/texto direto). Não atribua resultados empíricos inexistentes ao público rural.

Pergunta a investigar depois: “Ao enviar a proposta, a pessoa entende que ainda falta o aceite e a entrega?” Defina observação e tarefa antes de medir. A apresentação prova execução de software; a pesquisa vai avaliar a compreensão e a utilidade.
