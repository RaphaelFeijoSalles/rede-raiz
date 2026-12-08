# API da Rede Raiz

Base `/api`, JSON UTF-8. Consulte o OpenAPI executável em `http://127.0.0.1:8000/docs` após iniciar o backend. O contrato completo de campos está em [API_CONTRACT.md](API_CONTRACT.md).

## Autenticação

```http
POST /api/auth/register
Content-Type: application/json

{"name":"Pessoa fictícia","phone":"43999990111","password":"SenhaTeste123!","consent":true,"location":"Londrina"}
```

Retorna 201 `{user:{id,name,phone,location},csrf_token}` e cookie HttpOnly. Login: `POST /auth/login` com `{phone,password}` retorna o mesmo formato. `GET /auth/me` retorna `{user:null,csrf_token}` para visitante, ou perfil próprio autenticado. Guarde CSRF em memória. Em escritas autenticadas envie cookie e cabeçalho `X-CSRF-Token`.

```bash
curl -c cookies.txt -H 'Content-Type: application/json' \
  -d '{"phone":"43999990002","password":"MariaDemo123!"}' \
  http://127.0.0.1:8000/api/auth/login
# Copie o csrf_token retornado apenas no seu terminal; não faça commit do cookie/token.
```

`POST /auth/logout` invalida a sessão. `PATCH /auth/profile` recebe `{name,location}`. `POST /auth/password` recebe `{current_password,new_password}` e revoga outras sessões.

## Endpoints

| Método e rota | Entrada / resposta |
|---|---|
| GET /health | `{status:"ok"}` |
| GET /products | Array de anúncios; q, category, mode, min_price, max_price, max_distance, sort, mine |
| GET /products/{id} | Anúncio e nome público do anunciante |
| GET /products/{id}/similar | Até seis disponíveis da mesma categoria |
| POST /products | Anúncio validado; dono obtido da sessão |
| PATCH /products/{id} | Campos parciais; somente dono, sem acordo ativo |
| DELETE /products/{id} | Arquiva, preservando histórico |
| GET /people e /people/{id} | Nome, região, média e quantidade de avaliações; detalhe inclui avaliações |
| POST /delivery/quote | `{product_id,delivery,cep}` → centavos do produto/entrega/total e simulated:true |
| GET /proposals e /proposals/{id} | Somente acordos em que a pessoa participa |
| POST /proposals | `{product_id,offer,delivery,cep,meeting_place,meeting_at,return_date}` |
| POST /proposals/{id}/action | `{action}`; tabela de estados na arquitetura |
| GET/POST /proposals/{id}/messages | Histórico privado / `{text}` |
| GET /proposals/{id}/reviews | Avaliações do acordo, somente participantes |
| POST /proposals/{id}/review | `{rating:1..5,comment}` após concluir/devolver |
| POST /products/{id}/report | `{reason}` → registro para análise |

Modalidade: `venda`, `troca`, `emprestimo`, `doacao`. Categoria: `Sementes`, `Alimentos`, `Ferramentas`, `Outros`. Imagem: uma das seis rotas da galeria em `/products/*.jpg` ou referência própria `/api/photos/{id}`. Envie `photo_data` opcional (base64 de JPG/PNG/WebP até 2 MB); servidor normaliza para JPEG sem metadados, devolve a referência e não inclui os bytes no catálogo. GET /api/photos/{id} serve a imagem. GET /api/products aceita `region` (sem acentos) e `sort=newest`. Disponibilidade: `disponivel`, `reservado` (só servidor), `indisponivel`, `arquivado`.

Preço de venda: inteiro estritamente positivo `price_cents`; outras modalidades usam null. Filtros monetários também usam centavos e selecionam venda. `sort`: relevance/low/high/near. Preço mínimo maior que máximo retorna 422. Busca é parcial e ignora acentos/maiúsculas em título, descrição, categoria e região. Distâncias são demonstrativas, sem GPS.

```json
{"title":"Sementes de milho","description":"Sementes selecionadas para plantio","category":"Sementes","mode":"troca","price_cents":null,"image":"/products/milho.jpg","location":"Londrina","status":"disponivel","exchange_for":"2 kg de feijão","return_date":null,"payment_methods":""}
```

Entrega: `retirada`=0; `local`=500; `outra`=1200 centavos. CEP válido com oito dígitos é obrigatório para as duas entregas; retirada aceita CEP opcional. Não há consulta de endereço ou transportadora. O servidor recalcula e congela os totais ao criar proposta; o cliente não envia preços.

Empréstimos exigem devolução futura explícita no anúncio e na proposta. Oferta é obrigatória em troca. `meeting_at` aceita ISO datetime. Compra é acordo, nunca confirmação de pagamento.

## Erros e privacidade

`{detail:"mensagem em português"}`. Status: 401 sessão ausente, 403 sem permissão/CSRF/origem, 404 inexistente, 409 estado conflitante/duplicidade, 413 corpo excessivo, 415 tipo de corpo, 422 validação, 429 tentativas demais, 503 banco indisponível. Mensagens ficam salvas mesmo após fechar a conversa. Nunca retornar telefone/hash/token de sessão em respostas públicas.
