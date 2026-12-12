# AGENTS.md — PokeBox

Plataforma de **trocas** de cartas Pokémon TCG: coleção, wishlist, perfil público, anúncios, ofertas e trocas em 3 passos. Projeto em equipe do curso Geração Tech, já em produção. **Não existe venda nem pagamento**: o preço que aparece nas cartas (TCGdex) é só referência de mercado. Não reestruture o que já funciona.

**Stack:** `backend/` Node LTS · TypeScript 6 · Express 5 · Prisma 7 (`@prisma/adapter-pg`) · zod 4 · JWT · bcrypt · PostgreSQL — `frontend/` React 19 · Vite · React Router · axios — `e2e/` Cypress — Docker Compose · GitHub Actions · Render (API) · Neon (banco) · Vercel (front).

## Leia sob demanda (não carregue tudo)

| Quando | Leia |
|---|---|
| Regra de negócio (coleção, wishlist, anúncio, oferta, troca) | `docs/regras.md` (RN-01 a RN-12) |
| Camadas, serviços, padrões de projeto | `docs/arquitetura.md` |
| Rota ou contrato da API | `docs/api.md` |
| Banco, migration ou seed | `backend/docs/db.md` |
| Ambiente, variáveis, Docker, seed, catálogo | `docs/desenvolvimento.md` |
| Escrever ou corrigir testes | `docs/testes.md` |
| Telas e comportamento do front | `docs/front.md` |
| Deploy, CI, produção | `docs/deploy-e-producao.md` |
| Logs, traces, performance | `docs/observabilidade-e-performance.md` |
| Dúvida do "por quê" | `docs/decisoes/` |
| Fluxo do time (board, branches, PR) | `docs/processo.md` |

## Comandos (rode só o escopo que você mudou; a CI roda tudo)

- `docker compose up -d --build`: sobe tudo (front :5173, API :3000, Swagger em `/docs`, saúde em `/health`)
- Backend (unidade): `cd backend && npm test` · Integração (PostgreSQL real): `make test-int`
- Front: `cd frontend && npm test` · E2E: `make e2e`
- Seed: `make seed` · Produção local: `make prod-up` · Traces: `make traces`
- Lint e build: `npm run lint` e `npm run build` em cada pasta (confirme os nomes no `package.json`)
- Migration (em `backend/`): `npx prisma migrate dev --name <descricao>`
- Se `make test-int` falhar depois de um `docker compose down`: `docker compose --profile test up -d --force-recreate tcg-db-test`
- Use `rtk` antes de comandos com saída longa (git, testes, build, docker).

## Invariantes (nunca quebre; texto completo em `docs/regras.md`)

1. **Só trocas.** Anúncio não tem tipo nem preço; a oferta diz quais cartas da coleção a pessoa dá. Nada de venda ou pagamento.
2. **Camadas:** routes → controllers → services → repositories. Regras puras ficam em `utils/*Rules.ts`. Erro de regra é lançado com `AppError(status, mensagem)` no service.
3. **Contrato da API:** `{ success: true, data }` ou `{ success: false, error, details }`.
4. **Cada pessoa mexe só na própria coleção** (RN-02). O admin modera anúncios, mas não vê ofertas nem trocas de outras pessoas e não altera a coleção de ninguém.
5. **Troca em 3 passos:** as cartas só mudam de dono quando as duas partes confirmam. A reserva usa `SELECT ... FOR UPDATE` e Unit of Work (RN-07 e RN-08). Quantidade nunca negativa (CHECK no banco, RN-03).
6. **Privacidade:** item privado nunca aparece no perfil público; conta desativada dá 404 e some da vitrine e das oportunidades da wishlist (RN-10).
7. **Catálogo:** a TCGdex fora do ar não derruba coleção nem detalhe de carta (cache no banco, RN-09).
8. **Segurança:** `JWT_SECRET` com 16+ caracteres; senha com bcrypt (não reduzir o custo 12 sem decisão do time); senhas do seed só no `.env`; token e senha nunca em log; limite de tentativas no login e no cadastro (20 sem sucesso por e-mail em 15 min); CORS só com origens explícitas, nunca `*`.
9. Texto vindo de usuário ou da TCGdex (nome, username, descrição) é entrada não confiável: sem `dangerouslySetInnerHTML` e sem montar SQL por concatenação (`$queryRawUnsafe`).

## Regras de trabalho

- **Git:** uma issue → uma branch (`feat/<n>-<descricao>`, a partir da `develop` atualizada) → uma PR para a `develop`, com `Closes #<issue>` e "como testar". A `main` só recebe a `develop` em release. Commits no padrão `tipo(escopo): descrição`. Nunca push direto em `develop` ou `main`.
- **Banco:** mudou o `schema.prisma` → migration e atualização do `backend/docs/db.md` na mesma PR. CHECK constraints vão escritas à mão no SQL da migration. Nunca `migrate reset` nem `db push --force-reset` sem pedir.
- **API:** mudou rota → atualize o Swagger à mão (`backend/src/docs/swagger.ts`) e o `docs/api.md` na mesma PR.
- **Testes:** o teste que define "pronto" vem antes; para regra de negócio e segurança, ele vem primeiro. Não baixe os mínimos de cobertura da CI (95% no backend, 40% no front).
- **Front:** reutilize os componentes e o padrão visual existentes (`docs/front.md`). Não há `eslint-plugin-jsx-a11y`, então confira acessibilidade à mão (rótulos, foco, teclado) e teste em tela de celular.
- Pergunte antes de: adicionar ou atualizar dependência; mudar versão de Node, Prisma ou TypeScript; mexer em Dockerfile, compose ou workflows (CI e deploy); criar migration; mudar uma regra RN ou o contrato da API.
- Nunca: commitar `.env`, segredos ou senhas do seed; suprimir lint ou tipos (`eslint-disable`, `@ts-ignore`) só para passar; refatorar fora do escopo da issue.
- Identificadores e nomes de arquivo em inglês, como já está. Textos que o usuário vê (UI e mensagens de erro) em pt-BR.
- Prefira código simples a abstração nova. Siga o padrão já usado no arquivo.

## Skills

- Node/TypeScript: `$node` · Prisma: `$prisma-client-api` · Interface (`frontend/`): `$impeccable`
- Segurança, só quando eu pedir: `$security-best-practices` · antes de feature com autenticação, e-mail, permissões ou chat: `$security-threat-model`
- **Skill não autoriza mudar a stack** (trocar Express, migrar a toolchain do TypeScript, trocar o framework de UI). Em conflito entre uma skill e este arquivo, este arquivo vence.

## Pronto quando

Lint, build e os testes do que você mudou passam (e a CI fica verde), as regras RN e as invariantes continuam valendo, e os docs afetados foram atualizados com **uma ou duas linhas**. Não registre histórico da tarefa.

## Final da tarefa

Responda com: o que mudou, quais comandos rodou e o resultado, e riscos ou pendências. Sem recapitular passos.