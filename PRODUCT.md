# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Colecionadores de cartas Pokémon TCG que organizam suas coleções e wishlists, consultam coleções públicas, encontram outros colecionadores e negociam cartas por troca.

## Product Purpose

PokeBox ajuda colecionadores Pokémon TCG a administrar suas cartas e realizar trocas com outros colecionadores. O sucesso do produto é permitir que as pessoas encontrem cartas desejadas, negociem com clareza e concluam trocas mantendo a coleção e as reservas consistentes.

## Positioning

PokeBox é um produto dedicado a trocas, sem venda, preço de venda ou pagamento. Ofertas especificam cartas da coleção oferecidas em troca. Preços exibidos são apenas referências de mercado da TCGdex para comparar os lados da troca. As cartas ficam reservadas durante o fluxo de confirmação em três passos e mudam de proprietário quando ambas as partes confirmam.

## Operating Context

Colecionadores mantêm uma coleção própria, podem marcar cada carta como pública ou privada, montam uma wishlist e pesquisam outros colecionadores por nome de usuário. Podem anunciar cartas disponíveis para troca, fazer e receber ofertas e concluir trocas com confirmação das duas partes. A wishlist compara cartas procuradas com cartas públicas e disponíveis de outros colecionadores.

## Capabilities and Constraints

- A wishlist mostra quantos outros colecionadores têm publicamente e disponíveis as cartas procuradas.
- Cartas privadas não aparecem no perfil público. Contas desativadas não podem entrar, retornam 404 no perfil público e não contam nas oportunidades da wishlist.
- Administradores podem bloquear anúncios.
- O catálogo local tem os idiomas inglês (`en`) e português (`pt`). Outros idiomas dependem da TCGdex.
- Cartas são armazenadas em cache no banco para manter catálogo e detalhes disponíveis quando a TCGdex está fora do ar.
- O preço de referência vem da TCGdex e é apenas informativo.
- Respostas da API seguem `{ success, data }` ou `{ success: false, error, details }`.
- Cerca de 21% das cartas não têm imagem e usam o componente `ImagemCarta` como reserva.
- Tipos de carta aparecem no idioma da busca, como `Fire` ou `Fogo`; `CartaCard` aceita ambos.
- O frontend usa React 19, Vite, React Router e axios. CSS Modules e tokens de `global.css` são os padrões existentes.
- A sessão usa JWT no `localStorage`, dura um dia e não tem token de atualização.
- O projeto tem 519 testes no frontend e cobertura reportada de 87% das linhas. A CI exige cobertura mínima de 40%. Mudanças em `CartaCard` e na grade devem manter os testes verdes.
- As regras de negócio RN-01 a RN-12 em `docs/regras.md` aplicam-se a todas as telas. Incluem uma única carta de catálogo compartilhada por registros, quantidades agregadas por carta/condição/variante, autorização apenas sobre itens próprios e reserva de cartas em trocas abertas.
- Uma carta reservada não pode ser usada em outra negociação nem ter sua quantidade reduzida abaixo do reservado. As confirmações finais transferem as cartas de forma atômica.
- O produto é um projeto de estudo e não tem ligação com The Pokémon Company, Nintendo ou Game Freak.

## Brand Commitments

Preservar o nome PokeBox e os termos de domínio usados no produto, incluindo coleção, wishlist, anúncio, oferta e troca.

## Evidence on Hand

- Regras detalhadas em `docs/regras.md`.
- Documentação de arquitetura, API, desenvolvimento, testes e decisões em `docs/` e `backend/docs/`.
- O repositório contém a implementação do frontend, backend e testes automatizados.
- Não inventar depoimentos, clientes, métricas comerciais ou associação oficial com marcas Pokémon.

## Product Principles

- Trocas são o único modelo de negociação.
- Proteger a propriedade, a privacidade e a disponibilidade das cartas em cada operação.
- Manter reservas e transferências consistentes mesmo com ações concorrentes ou falhas.
- Continuar servindo dados de cartas a partir do cache quando a TCGdex estiver indisponível.
- Tornar acessíveis por teclado as interações que também funcionam por mouse.

## Accessibility & Inclusion

- Painéis do card devem abrir com foco de teclado, além de hover. O painel usa `aria-hidden` quando apenas repete os dados que já existem na página da carta.
- A grade usa `role="list"` e `aria-busy` durante o carregamento. Esqueletos mantêm a proporção da carta para evitar deslocamento do layout.
- Em telas de até 600 px, o painel fica oculto. Nenhuma informação essencial pode depender exclusivamente dele.
- Repetir a conferência manual de acessibilidade, pois `eslint-plugin-jsx-a11y` não está no lint atual por incompatibilidade com ESLint 10.
- Dívida conhecida: o ícone do botão Wishlist desaparece no celular (issue #251).

## Workflow

- O fluxo de contribuição usa uma issue, uma branch e um PR para `develop`, com revisão de um colega.
- Commits seguem o formato `tipo(escopo): descrição`.
