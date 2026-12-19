<div align="center">
  <img src="frontend/src/assets/logo/logo-completa.webp" alt="PokeBox" width="280" />

  # Sua coleção. Novas possibilidades de troca.

  Encontre cartas, conheça colecionadores e transforme duplicatas em novas descobertas.

  **PokeBox é o espaço para organizar sua coleção Pokémon TCG e combinar trocas presenciais com mais clareza e confiança.**

  [**Explorar o PokeBox**](https://poke-box-gt.vercel.app/) · [Conhecer o projeto](#uma-nova-forma-de-trocar-cartas) · [Roadmap](docs/roadmap.md) · [Guia técnico](README-TECNICO.md)

  [![CI](https://github.com/EduardoLopes085/PokeBox/actions/workflows/ci.yml/badge.svg?branch=develop)](https://github.com/EduardoLopes085/PokeBox/actions/workflows/ci.yml)
  [![Deploy](https://github.com/EduardoLopes085/PokeBox/actions/workflows/deploy.yml/badge.svg)](https://github.com/EduardoLopes085/PokeBox/actions/workflows/deploy.yml)

  <img src="frontend/src/assets/banners/pokebox-colecionismo-desktop.webp" alt="Cartas colecionáveis organizadas sobre uma mesa verde, identidade visual do PokeBox" width="100%" />
</div>

## Uma nova forma de trocar cartas

Toda coleção conta uma história — e cada carta repetida pode ser o começo de uma nova. O PokeBox aproxima colecionadores, ajuda a descobrir quem tem aquela carta que você procura e organiza a negociação para que as duas pessoas saibam exatamente o que estão combinando.

Feito para trocas de cartas físicas entre colecionadores. Sem venda ou pagamento dentro da plataforma: você combina a troca e o encontro diretamente com a outra pessoa.

## Sua coleção em movimento

- **Organize cada carta:** catalogue exemplares, variantes, acabamento, condição e quantidade; mantenha sua wishlist sempre à mão.
- **Descubra novas possibilidades:** explore anúncios, encontre colecionadores e veja as cartas que eles escolheram compartilhar publicamente.
- **Negocie com flexibilidade:** envie propostas, compare mudanças e faça contrapropostas sem perder o histórico do que foi combinado.
- **Escolha o melhor caminho:** aceite uma troca direta ou participe de leilões de troca com duração definida.
- **Converse no contexto da troca:** chat privado ligado à proposta, com os termos e as cartas negociadas acessíveis junto da conversa.
- **Acompanhe cada etapa:** veja pendências, revisões e o andamento das trocas até que ambas as pessoas confirmem o recebimento.

## Propostas que evoluem junto com a conversa

Uma troca nem sempre começa perfeita. No PokeBox, as pessoas podem ajustar cartas e quantidades por meio de **contrapropostas versionadas**. Cada versão fica registrada, então os dois lados conseguem comparar o que mudou e decidir com base nos termos atuais.

Quando um anúncio recebe várias possibilidades, o **leilão de troca** permite que o anunciante escolha entre propostas privadas ao fim do prazo. E, durante a negociação, o **chat privado por proposta** mantém a conversa ligada às cartas e às condições combinadas — no desktop e no celular.

As propostas aceitas reservam as cartas envolvidas. A troca só é concluída depois da confirmação das duas pessoas, mantendo o estoque coerente durante todo o processo.

## Feito para colecionadores

| Descobrir | Colecionar | Trocar |
| --- | --- | --- |
| Catálogo Pokémon TCG em português e inglês, busca de colecionadores, marketplace e perfis públicos. | Coleção pessoal com variantes e quantidades, wishlist e filtros para encontrar o que importa. | Anúncios diretos e leilões, propostas com contrapropostas, chat privado e confirmação bilateral. |

## Tecnologia que cuida dos detalhes

Por trás de uma experiência simples, o PokeBox trata com cuidado os desafios de uma troca real: disponibilidade de exemplares, propostas concorrentes, privacidade entre participantes e histórico dos acordos.

| O que precisa funcionar | Como o PokeBox trata isso |
| --- | --- |
| Uma mesma carta não pode ser comprometida em duas trocas incompatíveis | Reservas e validações transacionais no PostgreSQL. |
| Os termos precisam continuar claros enquanto a negociação muda | Revisões preservadas, comparação entre versões e controle de quem pode responder. |
| A conversa deve permanecer privada | Chat em tempo real autorizado por participante e vinculado à proposta. |
| O catálogo precisa continuar útil | Dados da TCGdex com cache persistente e busca local. |
| A experiência deve funcionar em diferentes telas | Interface responsiva, com a conversa e as cartas reunidas no mesmo fluxo. |

```mermaid
flowchart LR
    C["Colecionadores"] --> F["PokeBox · React"]
    F -->|"API segura"| B["Node.js · Express"]
    F <-->|"Conversa em tempo real"| B
    B --> D[("PostgreSQL · Prisma")]
    B --> T["TCGdex"]
```

## Um projeto vivo

O PokeBox começou como um projeto em equipe do curso Geração Tech e continua evoluindo no portfólio de **Eduardo Lopes**. A branch `develop` já reúne a experiência de coleção, propostas com contrapropostas, leilões de troca e chat privado. O roadmap mostra as próximas melhorias e o que ainda está em construção.

Resultados registrados na validação local da entrega de negociações ([PR #19](https://github.com/EduardoLopes085/PokeBox/pull/19)):

| Backend | Frontend |
| :---: | :---: |
| **1.212 testes aprovados** | **572 testes aprovados** |
| 97,61% de cobertura de linhas | 84,14% de cobertura de linhas |

O projeto também conta com testes de integração usando PostgreSQL, verificações de qualidade automatizadas e testes de ponta a ponta com Cypress.

## Explore

- [**Abrir o PokeBox**](https://poke-box-gt.vercel.app/)
- [Documentação da API](https://pokebox-api-anpv.onrender.com/docs)
- [Roadmap e próximas entregas](docs/roadmap.md)
- [Guia técnico e instruções para rodar](README-TECNICO.md)
- [Arquitetura](docs/arquitetura.md) · [Regras de troca](context.md/trading.md) · [Estratégia de testes](docs/testes.md)
- [Issues abertas e ideias](https://github.com/EduardoLopes085/PokeBox/issues)

## Sobre o desenvolvedor

**Eduardo Lopes** · Desenvolvimento full-stack

Estou aberto a oportunidades em desenvolvimento de software e a conversar sobre os desafios técnicos e as decisões por trás do PokeBox.

[Meu GitHub](https://github.com/EduardoLopes085) · [Histórico de contribuições](https://github.com/EduardoLopes085/PokeBox/commits/develop) · [Repositório original do time](https://github.com/GeracaoBezerra/PokeBox)

---

Projeto independente de estudo e portfólio, desenvolvido originalmente em equipe. Pokémon e Pokémon TCG pertencem aos seus respectivos titulares. O PokeBox facilita trocas entre colecionadores; não intermedeia pagamentos, transporte ou confirmação da entrega física.
