# IHC — decisões e preparação da avaliação

**Teste de usabilidade pendente.** Nenhum participante foi recrutado, nenhuma sessão humana foi conduzida e nenhuma métrica empírica foi preenchida. As planilhas e o protocolo originais não foram alterados. Resultados de software/revisão abaixo não representam comentários ou desempenho de Maria.

## Persona e questão

A persona Maria, trabalhadora rural inspirada no relato do documentário HUMAN, valoriza autonomia e cooperação e está aprendendo a ler e escrever. Seu contexto orienta perguntas sobre linguagem, conectividade e compreensão; não prova incapacidade digital. Nenhuma imagem de HUMAN foi incorporada.

Questão: uma pessoa de diferentes níveis de letramento e familiaridade digital compreende o aplicativo, encontra sementes e negocia sem instruções extras? A apresentação de um protótipo funcional é preparação para responder, não a resposta.

## Jornada prioritária

Maria entra com sua conta, encontra Sementes de milho crioulo, consulta quem oferece e o que deseja, propõe 2kg de feijão e recebe “Aguardando resposta”. Dona Ana entra em sessão distinta, conversa e aceita. Após a entrega encenada, cada pessoa confirma. O estado final indica explicitamente as duas confirmações. Cancelamento e devolução são caminhos próprios.

## Teoria → decisão → tarefa → evidência

| Referência | Decisão de interface | Tarefa | Verificação técnica / hipótese a validar |
|---|---|---|---|
| Krug: compreensão inicial e leitura por varredura | Mensagem inicial, exemplos concretos, uma ação principal | T0 | Captura inicial; compreensão espontânea ainda pendente |
| Norman: significantes e modelo conceitual | Modalidades explícitas; venda tem preço, troca não | T2/T3 | Testes de preço e catálogo; pedir explicação com palavras da pessoa |
| Nielsen: reconhecimento e consistência | Ícones acompanhados por texto, mesmas ações mobile/desktop | T1/T7 | Inspeção e navegação E2E |
| Krug: navegação evidente | Início, Voltar, perfil e rotas com histórico | T5/T7 | Testes de histórico e 404 |
| Norman: restrições e prevenção | Dono não negocia consigo; só anunciante aceita | T4 | API permissões negativas |
| Norman: feedback e golfo de avaliação | Estados enviada/aceita/concluída e confirmações individuais | T4 | E2E duas sessões e teste de concorrência |
| Nielsen: controle e liberdade | Cancelar antes da entrega, fechar/reabrir sem apagar histórico | T4/T5 | API e E2E conversa; dialog de confirmação |
| Nielsen: prevenção de erros | Confirmação para arquivar/cancelar; datas futuras e CEP de oito números | T5/T6 | Testes de validação/diálogos |
| Krug: texto conciso e decisão clara | “Enviar proposta”, “Confirmar que recebi/entreguei” | T4 | Revisão de rótulos por papel; compreensão com usuários pendente |
| Norman: mapeamento | Produto, entrega e total separados; sem pagamento automático | T6 | Cálculo no servidor e E2E retirada/local/outra |
| Nielsen: recuperação e estado visível | Erro com tentar novamente, vazio com limpar filtros | T2/T5 | Teste com rede interrompida explicitamente |
| WCAG2.2AA como referência | Foco visível, labels, link para conteúdo, áreas de toque, reduced-motion | Todas | Teclado/responsividade e inspeção; auditoria completa não presumida |

Não atribuímos aos livros metas universais de tempo/sucesso nem alegamos que uma inspeção prova usabilidade. Referências: KRUG, *Don't Make Me Think, Revisited*, 2014; NORMAN, *The Design of Everyday Things*, edição revisada2013; Nielsen, heurísticas de usabilidade; WCAG2.2. Ajustar a edição citada no seminário à estudada pela turma.

## Inspeção preliminar realizada

Achados de engenharia/heurística, identificados nesta implementação:

| Achado | Impacto | Correção | Evidência |
|---|---|---|---|
| Protótipo dizia “Troca combinada” sem aceite da outra pessoa | Alto: modelo conceitual incorreto | Proposta persistida e dupla confirmação | API e E2E |
| Oferta escolhida era ignorada e resumo fixava Feijão | Alto: registro não correspondia à ação | Campo offer persistido e exibido | E2E mostra 2kg de feijão |
| Cadastro/login não persistiam identidade | Alto | API, hash e sessão real | API e E2E |
| Busca perdia digitação com atualização de filtros | Médio | Sincronização apenas do termo q antes da pintura | Regressão E2E mobile |
| Resposta de sessão atrasada podia desfazer login/logout | Alto | Epoch invalida resposta antiga | Regressão E2E controlada |
| Formulário novo herdava valores do anúncio editado | Médio | Chave por id/novo | Regressão E2E edição→novo |
| Feedback de perfil desaparecia por remontagem | Médio | Atualização de sessão em segundo plano | Regressão E2E perfil |
| Arquivar dentro de formulário podia disparar submit | Alto | Tipos explícitos de botões e dialog | E2E editar/arquivar |
| Fotos de produtos herdadas divergiam do título | Médio | Imagens ilustrativas verificadas por conteúdo e origem | Inspeção visual e ASSETS.md |

Na auditoria automatizada, o nome acessível do logotipo e das fotos/cartões precisava incluir os rótulos visíveis. A correção preserva o texto visível e melhora o acionamento por voz; o teste axe acompanha regressões.

## Pesquisa com pessoas: como executar

Use o protocolo anexado T0–T7 e a planilha original em branco. Recrute inicialmente cinco pessoas diversas para exploração qualitativa; universitários servem de piloto, sem representar a comunidade rural. Consentimento para participação é obrigatório; gravação exige autorização separada. Use apenas dados fictícios e permita desistência.

Moderador: “Estamos avaliando o aplicativo, não você. Diga o que está procurando e o que espera que aconteça.” Apresente uma tarefa por vez, sem ensinar os cliques. Registre ajuda sem apagar a dificuldade. Encerre com perguntas neutras sobre confusão, confiança e mudanças desejadas.

- T0: primeira impressão na página inicial, antes de explicar.
- T1: cadastro ou entrada na conta de demonstração.
- T2: procurar sementes de milho tendo feijão.
- T3: descobrir anunciante, desejo de troca e condições.
- T4: oferecer feijão, enviar e explicar o que ainda falta acontecer.
- T5: voltar de um produto errado e recuperar orientação.
- T6: abrir venda, informar CEP de teste, escolher retirada e explicar total.
- T7: sair e identificar encerramento da sessão.

Registrar desfecho sem ajuda/com ajuda/não concluiu/não testado, tempo observado, erros, ajuda e evidência. Não preencher zero para tarefa não testada. Satisfação é medida separada, não sinônimo de eficácia. Não inferir frequência populacional de uma ocorrência.

Após a primeira rodada, criar issues com local, comportamento observado, hipótese, princípio, severidade e proposta de correção. Reexecutar a tarefa modificada. Manter observações identificadas como técnicas ou de participante.
