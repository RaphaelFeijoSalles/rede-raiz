# Publicação pendente — causa e recuperação

- Repositório remoto lido pela integração: RaphaelFeijoSalles/rede-raiz, padrão main, tamanho0 e permissão push/admin. Busca posterior confirmou branches[].
- `git push origin main` foi rejeitado por revisão automática, antes da publicação: criação direta da branch padrão interpretada como fora do fluxo PR/feature. Não houve repetição nem contorno dessa rejeição.
- Alternativa de menor alcance: `git push -u origin feat/rede-raiz-fullstack-mvp`; executada e falhou por ausência de autenticação de terminal (não foi uma falha de teste ou do código).
- Integração consegue ler a conta/repo. create_branch exige SHA/ref já existente; create_file documenta exigir branch existente. Não foi usado um caminho indireto para criar main após a rejeição.

## Estado concreto para revisão

Código, testes e documentação estão em quatro commits locais, branch feat/rede-raiz-fullstack-mvp. O pacote entrega um bundle Git independente com o histórico. `git bundle verify` foi executado antes de empacotar. Nenhuma CI remota foi declarada aprovada.

## Passo necessário

Após autorização específica para inicializar a main e com autenticação Git disponível, criar main apontando ao protótipo original2f873ac e publicar a branch de implementação; abrir um único PR usando docs/PR_DESCRIPTION.md. Não fazer merge. Se usar a API para inicializar, preservar uma base que represente somente o protótipo, evitando usar o MVP completo como base e perder o diff do PR.

Quem tem Git autenticado pode importar o bundle, revisar `git log`, e executar os pushes depois da autorização. Não publicar banco/.env. Não alterar permissões nem incluir tokens no pacote.
