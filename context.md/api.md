# API, identidade e acesso

## Composição de uma requisição

`server.ts` valida o ambiente, monta o container e abre a porta. O container cria um Prisma Client com o adaptador PostgreSQL e injeta suas dependências nos módulos. Trading fornece operações de oferta para listings; listings fornece a leitura de anúncios para cards; cards fornece a consulta da carta e a persistência do snapshot para collection e wishlist. Essa composição permite substituir o catálogo ou os repositórios em testes. [Servidor](../backend/src/server.ts) · [Container](../backend/src/container.ts) · [Módulos](../backend/src/modules)

No Express, o pedido passa por log, Helmet, CORS, compressão e parser JSON limitado a 100 KB. Depois do roteamento, o controller lê identidade, parâmetros, query e corpo. Schemas Zod validam a entrada. Serviços aplicam regras de papel, propriedade e estado. Repositórios recebem Prisma ou o cliente da transação. O middleware final trata rotas desconhecidas e traduz exceções. Em produção o Express confia em um salto de proxy. [Aplicação](../backend/src/app.ts) · [Schemas](../backend/src/schemas) · [Tratamento de erros](../backend/src/middlewares/errorHandler.ts)

## Superfície HTTP

| Base | Operações relativas à base | Acesso |
|---|---|---|
| `/auth` | POST register, login, forgot-password, reset-password, verify-email, resend-verification · PATCH change-password · GET me, admin-check, password-options, verification-options | Cadastro e login públicos. Sessão em me; papel ADMIN em admin-check |
| `/user` | PATCH e DELETE me | Edição ou desativação da própria conta |
| `/users` | GET / · GET :username/collection | Busca de colecionadores e perfil público |
| `/cards` | GET /, filters, :id | Busca e filtros públicos. Identidade opcional no detalhe |
| `/collection` | GET /, filters, summary · POST / · PATCH e DELETE :id | Coleção do titular autenticado |
| `/wishlist` | GET /, filters · POST / · DELETE :id | Wishlist do titular autenticado |
| `/listings` | GET /, me, :id · POST / · PATCH :id · POST :id/offers | Vitrine pública. `state` filtra pelo local do listing e `city` exige UF. POST aceita cidade/UF juntas; omitidas, usa o cadastro. A resposta exibe cidade/UF apenas se o dono ativou descoberta regional; nunca CEP ou endereco. Consulta com wishlist ou includeWishlist igual a true exige sessão. Detalhe aceita identidade opcional. Sessão nas demais operações |
| `/offers` | GET me, me/summary, :id, :id/revisions, :id/alternatives · POST :id/counter · PATCH :id/status | Participantes, autor e destinatário da versão vigente |
| `/chat` | GET unread, :id · POST :id/accept, :id/block, :id/report | Chat por oferta, com eventos Socket.IO via WebSocket |
| `/trades` | POST / · GET me, :id · POST :id/accept, :id/reject, :id/cancel | Participantes; confirmação por pessoa e desistência por papel até a primeira confirmação |

Os routers declaram os middlewares por operação. Com autenticação opcional, um pedido sem Authorization segue anônimo; um cabeçalho enviado passa pela validação integral. O detalhe de oferta consultado por terceiro devolve 404. A moderação atua no anúncio; o administrador segue as mesmas regras de participação nas negociações. [Rotas](../backend/src/routes) · [Autorização](../backend/src/middlewares/AuthMiddleware.ts) · [Contrato e exemplos](../docs/api.md)

## Sessão e ciclo de vida da conta

Cadastro normaliza o e-mail, verifica duplicidade de e-mail e username, aplica bcrypt com custo 12 e devolve usuário e token. Login compara a senha, inclusive com um hash substituto para e-mail desconhecido; credenciais inválidas recebem 401. Com credenciais válidas, conta suspensa ou inativa recebe 403. Login aceito atualiza lastLoginAt. Cadastro e login têm limitadores separados; cada um conta falhas por combinação de IP e e-mail normalizado, por 15 minutos, com padrão de 20. [AuthService](../backend/src/services/AuthService.ts) · [Configuração](../backend/src/modules/auth.module.ts) · [Limitador](../backend/src/middlewares/rateLimit.ts)

O middleware verifica Bearer JWT com HS256, extrai o identificador de sub e recarrega o usuário do banco. ACTIVE e PENDING_VERIFICATION permitem sessão. O JWT tem validade padrão de um dia e inclui a versão de sessão. A API recarrega o usuário e confere tokenVersion; alteração ou recuperação de senha invalida tokens anteriores. Desativar a conta cancela ofertas abertas, verifica trocas em andamento, fecha anúncios abertos e desativa o usuário em uma transação. Uma troca pendente gera 409 e desfaz inclusive o cancelamento das ofertas. Consultas públicas também consideram deletedAt e accountStatus. [Estados da conta](../backend/src/utils/accountStatus.ts) · [Desativação](../backend/src/services/UserService.ts) · [Perfil](../backend/src/services/ProfileService.ts)

## Como interpretar respostas

O envelope de sucesso contém success e data; o de erro contém success igual a false, error e, quando aplicável, details. Em listas paginadas há metadados de paginação. A paginação compartilhada começa em 1, usa 20 itens por padrão, limita a 100 e pede um registro extra para calcular hasNextPage. Nas listas pessoais de ofertas e trocas, a consulta sem lado mantém os grupos sent e received; para paginar é preciso selecionar um lado. No catálogo a resposta traz a lista em data e pode incluir a interpretação da busca em search. [Paginação](../backend/src/utils/pagination.ts) · [Schema de paginação](../backend/src/schemas/pagination.schema.ts) · [Controller de cartas](../backend/src/controllers/CardController.ts)

O tradutor Prisma mapeia violação de unicidade e referência em uso para 409, registro ausente para 404 e violação de CHECK PostgreSQL para 422. Para distinguir entrada inválida, conflito e indisponibilidade externa, consulte o tradutor específico e o erro de domínio que gerou a resposta. O Swagger em /docs é mantido manualmente junto dos routers. [Tradutores](../backend/src/errors/translators) · [Swagger](../backend/src/docs/swagger.ts)

## Canal de chat

O [servidor Socket.IO](../backend/src/chat/socket.ts) é ligado ao servidor HTTP em /socket.io. Autentica token e offerId na conexão e confere origem autorizada. Revalida a sessão nos eventos e periodicamente. Em produção exige e-mail verificado. Cada oferta tem sala própria; o evento changed sinaliza mudança e o cliente busca o histórico autorizado por HTTP. send usa clientId UUID e text, read recebe o ID da mensagem, typing é efêmero. [Serviço](../backend/src/chat/service.ts) e [rotas](../backend/src/chat/routes.ts) aplicam participação, aceite, arquivo, bloqueio e persistência.

As rotas de verificação e recuperação dependem de serviços habilitados. O Mailpit recebe mensagens para testes locais por HTTP; o link abre a aplicação, cujo formulário envia o token para a API. Os tokens são armazenados como hashes e as operações de consumo e atualização da conta são transacionais. Ver [EmailVerificationService](../backend/src/services/EmailVerificationService.ts), [roteador de autenticação](../backend/src/routes/auth.routes.ts) e [roadmap de acesso](../docs/roadmap.md#marco-01).
