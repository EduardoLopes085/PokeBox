# API

A documentação interativa fica no Swagger: `/docs` da API ([produção](https://pokebox-api-anpv.onrender.com/docs)).

Para entender o fluxo do app (coleção, wishlist, anúncio, oferta e troca) antes dos detalhes, leia o [guia do backend](../backend/docs/guia-backend.md) (também em [PDF](../backend/docs/guia-backend.pdf)).

Todas as respostas seguem o mesmo formato:

```json
{ "success": true, "data": { } }
{ "success": false, "error": "mensagem", "details": [{ "field": "quantity", "message": "..." }] }
```

`details` só aparece em erro de validação (400). Rotas com 🔒 exigem `Authorization: Bearer <token>`; com 🔓 o token é opcional (muda o que a pessoa enxerga).

**Paginação opcional nas listas (#77).** `GET /collection`, `GET /wishlist`, `GET /users/:username/collection`, `GET /listings/me`, `GET /offers/me` e `GET /trades/me` respondem como sempre quando não recebem nenhum parâmetro novo: a lista inteira, no mesmo formato. Qualquer parâmetro novo (`page`, `limit`, um filtro, `sort` ou `side`) liga a paginação, mesmo sem `page` (aí vem a página 1). A resposta paginada é igual à do `GET /listings`: `{ "success": true, "data": { "items": [] }, "pagination": { "page": 1, "limit": 20, "hasNextPage": false } }`, sem total. `limit` padrão 20, máximo 100 (acima disso → **400** com `details`). Sem `sort`, a ordem é a de antes, com uma exceção: em `GET /offers/me` e `GET /trades/me`, as recebidas sem `status` trazem as pendentes primeiro, paginadas ou não (#199); o `id` desempata para nenhum item repetir ou sumir entre as páginas.

Em `GET /collection` e `GET /wishlist`, a resposta paginada inclui `data.filters` por padrão. Use `includeFilters=false` para pedir apenas os itens quando já tiver as opções. O parâmetro sozinho não ativa a paginação. As rotas `/collection/filters` e `/wishlist/filters` permitem carregar as opções separadamente.

### Saúde

| Rota | | O que faz |
|---|---|---|
| `GET /health` | | processo de pé, não toca no banco; devolve `{ status, version }` (o commit) |
| `GET /health/ready` | | faz `SELECT 1` no banco; **503** se ele estiver fora |

### Autenticação e conta

| Rota | | O que faz |
|---|---|---|
| `POST /auth/register` | | exige `username`, `name`, `email`, `password`, `city` e `state` (UF brasileira). A senha deve ter pelo menos 8 caracteres sem contar espaços nas extremidades e até 72 bytes UTF-8 no total. Senhas iguais ao usuário, e-mail ou parte local do e-mail, repetições e padrões previsíveis conhecidos retornam HTTP 400. Aceita `phone` com DDD (10 ou 11 dígitos), `cep` (8 dígitos), `street`, `number`, `complement` e `neighborhood` opcionais. A conta e o perfil são gravados juntos. O token permite consultar os dados privados em `GET /auth/me` |
| `POST /auth/login` | | login com e-mail e senha, devolve o token |
| `GET /auth/me` | 🔒 | dados do usuário logado |
| `GET /auth/admin-check` | 🔒 ADMIN | testa o acesso de admin |
| `PATCH /user/me` | 🔒 | edita nome, telefone e endereço |
| `DELETE /user/me` | 🔒 | desativa a conta (soft delete). Com troca em andamento → **409** ("Conclua ou cancele suas trocas antes de desativar a conta."). Sem troca, cancela as ofertas abertas feitas e recebidas (`cancelReason: ACCOUNT_DEACTIVATED`) e fecha os anúncios abertos, na mesma transação |

### Cartas (catálogo)

| Rota | | O que faz |
|---|---|---|
| `GET /cards?name=&page=&limit=&lang=&type=&rarity=&set=&category=&sort=&order=` | | busca cartas, com paginação. Entende nome de set e ignora palavras que não acham nada: `charizard base` traz os Charizard com o do Base Set primeiro, e `charizard base x pipi popo` ainda traz os Charizard. O resultado vem ordenado por relevância, cada carta traz `set: { id, name }` e `number`, e a resposta traz `search: { name, sets, ignored }` dizendo como a busca foi entendida. **Catálogo local (#78):** com o catálogo sincronizado (`npm run catalog:sync`), a busca por nome roda no nosso banco, sem chamar a TCGdex: tolera erro de digitação (`charzard`, `pikachuu`), ignora acento (`flabebe` acha `Flabébé`) e continua funcionando com a TCGdex fora do ar. Palavra curta pode achar um nome parecido (`popo` acha `Po Town`) em vez de ir para `ignored`. Sem nome e com filtro de `type`, `rarity` ou `category`, a busca também roda no banco (#158). Só num idioma ainda não sincronizado (hoje `en` e `pt` são) ela vai à TCGdex como antes. Cartas com id que o detalhe não aceita (fora de letras, números, ponto e hífen) ficam fora da lista: hoje são só as Unown "!" e "?" do set `exu`; por isso uma página pode vir com uma carta a menos. **Filtros (#75):** `type`, `rarity`, `set` (id do set) e `category` filtram pelo valor exato, com ou sem nome; a caixa não importa (`fire` vira `Fire`), e valor que não existe no idioma responde 400 com `details`. `sort=name` com `order=asc` ou `desc` ordena pelo nome no lugar da relevância. **Rankings (#92):** `sort=recent` (sets mais novos primeiro), `sort=wanted` (mais wishlists de contas ativas, com `wishlistCount` em cada carta) e `sort=traded` (mais unidades em trocas concluídas, com `tradeCount`) usam o catálogo local e vêm em ordem decrescente por padrão (`order=asc` inverte); empate segue pelo nome e pelo id, então a página 2 não repete carta. Num idioma sem catálogo local, o ranking responde 200 com lista vazia, sem chamar a TCGdex. `sort` fora de `name`, `recent`, `wanted` e `traded` → **400** com `details` |
| `GET /cards/filters?lang=` | | opções dos filtros do catálogo no idioma pedido: `{ types, rarities, categories, sets: [{ id, name }] }`. Os valores vêm traduzidos pela TCGdex (em `pt`, `Fire` vira `Fogo`) e os sets na ordem de lançamento. Em `en` e `pt` sai do banco, gravado pelo sync (#158), e a lista de sets traz só os que têm carta naquele idioma: a TCGdex lista em `pt` coleções sem nenhuma carta traduzida (Coleção Básica, as EX, Diamante & Pérola...), que antes apareciam no filtro e não traziam nada (#196). Nos outros idiomas fica 1 dia em memória; com a TCGdex fora do ar usa a última lista guardada, e sem nenhuma guardada → 502 |
| `GET /cards/:id` | 🔓 | detalhe da carta (ataques, variantes, preço de referência) e os anúncios ativos dela. Sai do banco sempre que ele tem a carta (em `en` e `pt`, todas depois do sync, #192); o preço de referência pode ter até um dia. Ataque ou habilidade sem tradução na TCGdex (comum nas cartas Black & White em `pt`) vem com `name: null`, e a tela mostra "Nome não traduzido" (antes, a carta inteira dava 502); com login, traz `user`: `inCollection` (quantas você tem), `inWishlist`, `onTradeList` (se você tem anúncio ativo dela; pausado não conta) e `myListing` (`{ id, status }` do seu anúncio aberto dela, ativo, pausado ou em troca, preferindo o ativo e, no empate, o mais recente; `null` se não houver) |

### Coleção

| Rota | | O que faz |
|---|---|---|
| `GET /collection?q=&condition=&finish=&isPublic=&withZero=&setId=&type=&sort=&page=&limit=` | 🔒 | minha coleção, com `available` (quantidade menos reservada), pelo nome da carta. `q` busca por palavras no nome da carta ou do set; `isPublic=false` traz só os privados; `withZero=false` esconde os itens com quantidade 0 (sem o filtro eles vêm); `sort` é `name` (padrão) ou `recent` (entrada mais nova primeiro). Paginação opcional. Cada item traz `deleteBlockedBy`, o motivo de o `DELETE` recusar o item, na mesma ordem das checagens dele (#84): `RESERVED` (unidades reservadas numa troca), `OPEN_LISTING` (anúncio ativo, pausado ou em troca), `LISTING_HISTORY` (já foi anunciado e todos os anúncios terminaram; dá para zerar a quantidade), `OPEN_OFFER` (está numa oferta aguardando resposta ou aceita sem troca) ou `null` (pode apagar) |
| `GET /collection/summary` | 🔒 | totais da minha coleção inteira, sem filtros (#84): `{ totalUnits, distinctCards, listedItems }`. `totalUnits` soma as quantidades; `distinctCards` conta as cartas diferentes com quantidade maior que 0 (variantes da mesma carta contam uma vez); `listedItems` conta os itens com pelo menos um anúncio aberto (ativo, pausado ou em troca) |
| `GET /collection/filters?withZero=false` | 🔒 | opções da coleção inteira em `data` com `types`, `sets` (objetos com `id` e `name`), `conditions` e `finishes`. `withZero=false` exclui itens com quantidade zero |
| `POST /collection` | 🔒 | adiciona carta: `cardId`, `quantity`, `finish`, `firstEdition`, `condition?`, `isPublic?`, `lang?`. `lang` é o idioma em que a carta foi vista no catálogo (padrão `en`, aceita os mesmos idiomas de `GET /cards`, inclusive `pt-br`), para achar cartas que só existem em outro idioma (#163). A carta é buscada primeiro em inglês, para ficar gravada em inglês para todo mundo; o `lang` só é usado quando ela não existe em inglês (ex.: sets japoneses). Idioma fora da lista → 400. `cardId` só aceita letras, números, ponto e hífen, como em `GET /cards/:id` (`%`, `_`, `/` → 400). Se a carta estava na sua wishlist, ela sai (RN-11) e a resposta traz `removedFromWishlist: true` |
| `PATCH /collection/:id` | 🔒 | muda `quantity`, `condition` ou `isPublic`. A condição não muda enquanto o item está num anúncio aberto, numa oferta aberta ou aceita ou numa troca aberta (**409**) |
| `DELETE /collection/:id` | 🔒 | remove o item (não remove se tiver reserva ou se já foi anunciado; nesse caso, zere a quantidade) |
| `GET /users?q=&page=&limit=` | | Busca pública por parte do nome ou username, ignorando caixa e acentos. `q` é obrigatório (1–50 caracteres). Retorna apenas `name` e `username` de contas ativas ou pendentes de verificação. Contas inativas, suspensas ou excluídas não aparecem. Paginação desde a primeira consulta (20 por padrão, máximo 100). |
| `GET /users/:username/collection?q=&type=&page=&limit=` | | coleção pública de um colecionador (itens privados nunca aparecem, RN-10). Paginada, a resposta mantém `data: { user, items }` |

### Wishlist

| Rota | | O que faz |
|---|---|---|
| `GET /wishlist?q=&type=&rarity=&setId=&sort=&page=&limit=` | 🔒 | minha wishlist, com `opportunities` em cada carta (paginada, calculado só para os itens da página). `setId` filtra pela expansão. Paginação opcional |
| `GET /wishlist/filters` | 🔒 | opções da wishlist inteira em `data` com `types`, `sets` (objetos com `id` e `name`) e `rarities` |
| `POST /wishlist` | 🔒 | adiciona carta (`cardId`, `lang?` com padrão `en`, os dois com as mesmas regras de `POST /collection`). Carta que você já tem na coleção → **409** (RN-12) |
| `DELETE /wishlist/:id` | 🔒 | remove |

### Anúncios de troca

Em `GET /listings`, `wishlist=true` filtra pela wishlist da sessão antes de paginar. `includeWishlist=true` inclui `data.wishlistCardIds` com os IDs das cartas salvas que aparecem na página atual. Ambos exigem autenticação e devolvem `401` sem sessão válida.

| Rota | | O que faz |
|---|---|---|
| `GET /listings?q=&cardId=&username=&condition=&finish=&firstEdition=&setId=&type=&rarity=&state=&city=&wishlist=&includeWishlist=&sort=&page=&limit=` | | anúncios ativos e, no fim (depois de todos os ativos, inclusive entre páginas), os **Em troca** (`IN_TRADE`), com `hasNextPage`. A ordenação vale dentro de cada grupo. `q` busca por palavras no nome da carta ou do set (`charizard base` acha o Charizard do Base Set). Os filtros se somam e não diferenciam maiúscula (`type=fire`, `rarity=rare`, `condition=near_mint`); `sort` é `recent` (padrão), `oldest` ou `name`. `state` filtra por UF e pode ser usado sozinho; `city` exige `state` e ignora caixa e acentos. Filtros regionais só incluem anunciantes que ativaram a descoberta no perfil. Valor inválido → **400** com `details` |
| `GET /listings/me?page=&limit=` | 🔒 | meus anúncios, em qualquer status, mais novos primeiro. Paginação opcional |
| `GET /listings/:id` | 🔓 | detalhe; ativo e Em troca aparecem para todos (Em troca sem nenhum dado da negociação); pausado, fechado ou bloqueado só para o dono e para o ADMIN |
| `POST /listings` | auth | cria anuncio com `collectionItemId`, `quantity` e `description?`. A cidade/UF do cadastro e usada por padrao; enviar `city` e `state` juntos para indicar outra cidade. A resposta so revela cidade/UF se o dono ativou descoberta regional. CEP e endereco nunca sao retornados |
| `PATCH /listings/:id` | 🔒 | muda `quantity`, `description` ou `status` (`ACTIVE`, `PAUSED`, `CLOSED`); ADMIN só bloqueia (`BLOCKED`) ou desbloqueia. Fechar ou bloquear cancela as ofertas abertas (`cancelReason` `LISTING_CLOSED` ou `LISTING_BLOCKED`); diminuir ou pausar não cancela nada (as que não cabem ficam em espera). Anúncio Em troca: o dono pausa ou fecha, mas não muda a quantidade nem reativa (**409**); `IN_TRADE` ninguém pede (**422**) |

### Ofertas de troca

| Rota | | O que faz |
|---|---|---|
| `POST /listings/:id/offers` | 🔒 | exige `"safetyAcceptance": {"confirmed": true, "version": 1}` em cada envio. A conta vem da sessão e o horário vem do banco. Campos da oferta incluem `quantity` (quantas cartas do anúncio quero), `message?` e `items` (de 1 a 20 cartas da minha coleção, cada uma com `collectionItemId` e `quantity`) |
| `GET /offers/me?status=&side=&page=&limit=` | 🔒 | minhas ofertas: `sent` (que fiz) e `received` (nos meus anúncios), mais novas primeiro. Em `received` sem `status`, as que esperam sua resposta (`PROPOSED`) vêm antes das outras, também com paginação: a página 1 traz as pendentes mesmo que sejam antigas, e a página seguinte continua de onde a anterior parou (#199). Com `side=sent` ou `side=received`, vem só aquele lado em `{ items }` paginado; `page`/`limit` sem `side` → **400**. `status` sozinho não pagina. Em `received` sem `status`, as **em espera** vêm depois das que dá para aceitar e antes das respondidas. Cada oferta traz `tradeId` (id da troca criada no aceite, ou `null`), `tradeStatus` (situação dessa troca: `PROPOSED`, `ACCEPTED`, `REJECTED`, `CANCELED` ou `null`), `items` (as cartas oferecidas, com a cópia gravada na oferta, inclusive depois de recusada, cancelada ou trocada; `collectionItemId` vira `null` se o item sair da coleção), `cancelReason` (`PROPOSER`, `LISTING_CLOSED`, `LISTING_BLOCKED`, `LISTING_TRADED`, `ACCOUNT_DEACTIVATED` ou `null`) e `onHold` (`true` quando está `PROPOSED` mas não dá para aceitar agora: anúncio Em troca ou com menos unidades do que ela pede) |
| `GET /offers/:id` | 🔒 | detalhe; só quem fez a oferta e o dono do anúncio veem (outros → 404) |
| `PATCH /offers/:id/status` | 🔒 | `{ status, expectedRevision }`. O destinatário aceita ou recusa. O autor pode retirar. **Aceitar já cria a troca** na mesma transação e a resposta traz o `tradeId`; se a troca não puder nascer (cartas indisponíveis, anúncio Em troca, oferta em espera), **422** e nada muda. Oferta aceita não muda mais (**409**) |

### Trocas

A troca tem 3 passos (#213): **1.** quem quer a carta faz a oferta; **2.** o destinatário da revisão aceita e a troca **já nasce** (as cartas dos dois lados ficam reservadas, o anúncio perde a quantidade da oferta e, em 0, fica **Em troca**); **3.** **as duas partes confirmam o recebimento**, e a segunda confirmação faz as cartas mudarem de dono (tudo ou nada). Após a primeira confirmação, cancelar e recusar retornam 409.

| Rota | | O que faz |
|---|---|---|
| `POST /trades` | 🔒 | `{ offerId }` (rota do PDF). Só quem fez a oferta chama (outro → **403**). Como o aceite já cria a troca, oferta que já virou troca → **409**; oferta que não está aceita → **422** |
| `GET /trades/me?status=&side=&page=&limit=` | 🔒 | minhas trocas: `sent` (fiz a oferta) e `received` (meus anúncios), mais novas primeiro. `side` e as pendentes primeiro em `received` funcionam como em `GET /offers/me` |
| `GET /trades/:id` | 🔒 | detalhe; só as duas partes veem (outros, inclusive ADMIN → 403) |
| `POST /trades/:id/accept` | 🔒 | confirma o recebimento, para as **duas partes**: a primeira só grava a data (`proposerConfirmedAt` ou `recipientConfirmedAt`); a segunda conclui e as cartas trocam de dono, tudo ou nada. Confirmar de novo ou troca finalizada → **409** |
| `POST /trades/:id/reject` | 🔒 | o dono do anúncio recusa (antes da primeira confirmação, outro → **403**); a reserva é liberada e a quantidade volta aos anúncios ainda abertos |
| `POST /trades/:id/cancel` | 🔒 | quem fez a oferta cancela (antes da primeira confirmação, outro → **403**); a reserva é liberada e a quantidade volta aos anúncios ainda abertos |

A documentação completa, com exemplos de corpo e resposta, está no **Swagger (`/docs`)**.

### Códigos de status

| Código | Quando |
|---|---|
| 400 | dados inválidos (campo faltando, formato errado, campo a mais) ou JSON inválido no corpo (`"JSON inválido"`) |
| 401 | sem token, token inválido ou expirado, senha errada, ou conta desativada ou suspensa usando um token ainda válido |
| 403 | logado, mas sem permissão (item de outra pessoa, rota de admin) ou login de conta suspensa ou inativa |
| 404 | não encontrado (inclui perfil de conta desativada) |
| 409 | conflito (e-mail/username já usados, carta repetida na wishlist, apagar item com reserva, que já foi anunciado ou que está numa oferta, segunda oferta aberta no mesmo anúncio, oferta que já virou troca, troca já finalizada) |
| 413 | corpo da requisição acima do limite (100 KB) |
| 422 | regra de negócio violada (ex.: quantidade abaixo da reservada ou anunciada, anunciar mais do que tem, variante que a carta não tem, oferta no próprio anúncio, mudar oferta já finalizada, troca de oferta não aceita, cartas da troca indisponíveis) |
| 429 | muitas tentativas de login ou cadastro sem sucesso para o mesmo e-mail a partir do mesmo IP (20 em 15 minutos); o header `Retry-After` diz quantos segundos esperar |
| 500 | erro inesperado (o stack vai para o log com o `x-request-id`) |
| 502 | serviço de cartas (TCGdex) fora do ar, sem conexão ou respondendo errado, e sem cópia da carta guardada: "tente novamente em instantes" |
| 503 | `GET /health/ready` com o banco fora do ar |
| 504 | serviço de cartas (TCGdex) demorou mais de 8 s para responder, e sem cópia da carta guardada |

## Confirmação de e-mail local

O Compose de desenvolvimento fornece `MAILPIT_URL` e `LOCAL_APP_URL`. Sem uma das duas variáveis ou com `NODE_ENV=production`, a API desabilita a confirmação e o reenvio. O cadastro e o perfil continuam disponíveis, sem o campo adicional de confirmação. O login e os requisitos para negociar permanecem iguais.

| Operação | Resultado |
| --- | --- |
| `POST /auth/register` | HTTP 201 com `data.user.verificationStatus` igual a `sent` ou `failed`. Uma falha de envio preserva a conta e a sessão. |
| `GET /auth/me` | Uma conta pendente recebe `data.user.verificationStatus = pending`. |
| `GET /auth/verification-options` | Sempre disponível, sem sessão. HTTP 200 com `data.enabled`. A interface consulta a opção antes de oferecer confirmação ou reenvio. |
| `POST /auth/resend-verification` | Usa a sessão, sem e-mail no corpo. HTTP 200 ao enviar, 401 sem sessão, 409 sem pendência elegível ou se a tentativa foi substituída, 429 antes de 60 s ou ao exceder cinco tentativas por conta ou 60 por IP em uma hora, 503 em falha na caixa. Uma falha de envio preserva o link anterior e o prazo original. |
| `POST /auth/verify-email` | Recebe `{"token":"<64 caracteres hexadecimais>"}`. HTTP 200 ao confirmar, 400 para token inválido, expirado ou consumido, 429 por excesso de solicitações. |

Para testar, criar uma conta fictícia em [cadastro](http://localhost:5173/register), abrir o [Mailpit](http://localhost:8025) e seguir o link. Confirmar na página, reabrir a mesma mensagem e verificar que a segunda tentativa é recusada. Um novo envio pelo perfil substitui o anterior. A caixa de desenvolvimento é compartilhada por quem acessa a máquina. Usar somente dados de teste.

## Recuperação e alteração de senha local

A API usa o mesmo Mailpit da confirmação de e-mail. Apenas `GET /auth/password-options` está sempre disponível. As três operações a seguir são habilitadas somente com `MAILPIT_URL`, `LOCAL_APP_URL` e ambiente diferente de produção. Não há credenciais adicionais.

| Rota | Dados | Resultado |
| --- | --- | --- |
| `GET /auth/password-options` | Sem sessão | HTTP 200 com `data.enabled`. A interface só exibe as ações quando habilitadas. |
| `POST /auth/forgot-password` | `email` | HTTP 202 para endereço válido, exista conta ou não. Até 20 pedidos por IP e 5 por endereço por hora. O recebimento do pedido não garante a entrega. |
| `POST /auth/reset-password` | `token`, `newPassword` | HTTP 200 ao alterar. Até 20 tentativas por IP por hora. HTTP 400 para token malformado, vencido, substituído, já usado ou de conta indisponível. |
| `PATCH /auth/change-password` | Bearer da sessão, `currentPassword`, `newPassword` | HTTP 200 ao alterar. Até 10 tentativas por conta por hora. HTTP 401 sem sessão válida, 403 se a senha atual estiver errada e 409 em conflito de atualização. |

O limite excedido gera HTTP 429 e os contadores ficam em memória. A política de cadastro também se aplica à nova senha. A API responde 422 quando a senha não atende à política ou repete a atual. O navegador confirma a digitação antes de enviar.

Cadastro, login e recuperação removem espaços nas pontas do e-mail, limitam o endereço a 254 caracteres e normalizam para minúsculas. A interface consulta a disponibilidade antes de exibir qualquer formulário de senha, inclusive por URL direta.

O pedido de recuperação é processado em segundo plano, sem fila persistente. Apenas o pedido vigente substitui o link ativo após o aceite do envio pelo Mailpit. Se o envio falhar, o link anterior mantém o prazo original. O link aponta para `/redefinir-senha#<token>`. O token expira em 15 minutos e a abertura da página não o consome. A confirmação de endereço usa outro token. Contas ativas e pendentes podem trocar a senha sem mudar seu estado de verificação. Contas suspensas ou inativas não são reativadas.

Salvar a nova senha invalida sessões e links de recuperação anteriores. O usuário entra novamente pelo login. A falha no aviso posterior é registrada sem desfazer a mudança de senha. Use apenas contas fictícias na caixa compartilhada do Mailpit.

## Negociações e chat

Todas as rotas abaixo exigem Bearer. Consulte as [regras de negociação](../context.md/trading.md) e o Swagger em `/docs` da API. Publicar com `auctionHours` igual a 24, 48 ou 72 em `POST /listings` exige uma única unidade. Omitir esse campo cria uma troca direta. O filtro de vitrine `auction=true` seleciona leilões.

| Operação | Contrato |
| --- | --- |
| GET /offers/me/summary | Contagens próprias em offers e trades, cada uma com sent e received |
| GET /offers/:id/revisions | Lista cronológica privada de termos, autor relativo e horário |
| GET /offers/:id/alternatives | Sugestões de substituição para o anunciante durante a vez dele |
| POST /offers/:id/counter | Mesmo corpo da criação, com expectedRevision e clientId UUID. Repetir a mesma tentativa mantém a revisão. Reutilizar a chave com dados diferentes ou decidir sobre versão substituída retorna 409 |
| GET /chat/unread | total e byOffer, sem texto das mensagens |
| GET /chat/:id | Antes do aceite retorna accepted=false. Depois, até 40 mensagens e nextCursor para o parâmetro before |
| POST /chat/:id/accept | safetyAcceptance com confirmed=true e version=1 |
| POST /chat/:id/block | blocked booleano afeta a dupla em todos os anúncios |
| POST /chat/:id/report | reason entre FRAUD, ABUSE, SPAM e OTHER. details opcional até 500 caracteres |

O cliente Socket.IO conecta em `/socket.io` com transporte websocket, token e offerId no objeto auth. Envia `send` com clientId UUID e text de até 1.000 caracteres, `typing` sem conteúdo e `read` com o ID da mensagem. O evento `changed` sinaliza uma atualização para buscar o histórico autenticado. A reconexão consulta o histórico novamente. Manter a mesma chave ao repetir um envio sem confirmação.
