<div align="center">
  <img src="frontend/src/assets/logo/logo-completa.webp" alt="PokeBox" width="280" />

  # Sua coleção. Novas possibilidades de troca.

  Plataforma full-stack para colecionadores de Pokémon TCG organizarem suas cartas, descobrirem outros colecionadores e negociarem trocas presenciais.

  [**Explorar o PokeBox**](https://poke-box-gt.vercel.app/) · [Documentação da API](https://pokebox-api-anpv.onrender.com/docs) · [Guia técnico](README-TECNICO.md) · [Roadmap](docs/roadmap.md)

  [![CI](https://github.com/EduardoLopes085/PokeBox/actions/workflows/ci.yml/badge.svg?branch=develop)](https://github.com/EduardoLopes085/PokeBox/actions/workflows/ci.yml)
  [![Deploy](https://github.com/EduardoLopes085/PokeBox/actions/workflows/deploy.yml/badge.svg)](https://github.com/EduardoLopes085/PokeBox/actions/workflows/deploy.yml)

  <img src="frontend/src/assets/banners/pokebox-colecionismo-desktop.webp" alt="Cartas colecionáveis organizadas sobre uma mesa verde, identidade visual do PokeBox" width="100%" />
</div>

## Sobre o projeto

Quem coleciona cartas costuma ter exemplares repetidos, uma lista de cartas desejadas e dificuldade para encontrar parceiros de troca. O PokeBox reúne essas atividades em um marketplace especializado, com catálogo, gestão da coleção, anúncios e negociação entre colecionadores.

O produto começou como um projeto em equipe do curso Geração Tech. Após o encerramento do trabalho acadêmico, **Eduardo Lopes** deu continuidade ao desenvolvimento neste fork, ampliando o produto, sua segurança, a experiência de uso e a infraestrutura.

## O que é possível fazer

| Experiência | Funcionalidades |
| --- | --- |
| Colecionar | Catálogo Pokémon TCG em português e inglês, filtros, coleção pessoal, variantes, quantidades e wishlist. |
| Descobrir | Marketplace, busca de colecionadores, perfis e coleções públicas. |
| Negociar | Anúncios e propostas de troca, reservas de exemplares e confirmação bilateral de recebimento. |
| Acompanhar | Histórico de propostas e trocas, pendências no cabeçalho e gerenciamento da conta. |

### Nova etapa de negociações

A versão integrada à branch `develop` inclui contrapropostas versionadas, leilões de 24, 48 ou 72 horas e chat privado com WebSockets. Os termos da troca aparecem ao lado da conversa, com uma apresentação responsiva para celular.

Essa etapa foi validada localmente e integrada pelo [PR #19](https://github.com/EduardoLopes085/PokeBox/pull/19). A publicação e a validação do chat na infraestrutura hospedada fazem parte da próxima release.

## Engenharia por trás da experiência

| Desafio | Solução |
| --- | --- |
| Concorrência de propostas | Transações PostgreSQL, bloqueios de registros em ordem estável e validação de estoque no aceite. |
| Integridade da negociação | Revisões imutáveis, controle da versão vigente, idempotência e confirmação bilateral. |
| Conversas privadas | Socket.IO, autorização por participante, persistência de mensagens, reconexão e histórico paginado. |
| Segurança de contas | Autenticação JWT, bcrypt, validação Zod, verificação de e-mail e invalidação de sessões ao redefinir senha. |
| Catálogo externo | Integração TCGdex, cache persistente e busca no PostgreSQL, reduzindo dependência de chamadas externas. |
| Entrega contínua | GitHub Actions, testes automatizados, containers Docker e migrations versionadas. |

```mermaid
flowchart LR
    U["Colecionador"] --> F["React · Vite"]
    F -->|"HTTPS / REST"| B["Node.js · Express"]
    F <-->|"Socket.IO / WebSocket"| B
    B --> P[("PostgreSQL · Prisma")]
    B --> T["TCGdex"]
```

## Stack tecnológica

**Frontend** · React, Vite, React Router, Axios, CSS Modules, Socket.IO Client.

**Backend** · Node.js, TypeScript, Express, Prisma, Zod, JWT, bcrypt, Socket.IO.

**Dados** · PostgreSQL, Neon, TCGdex.

**Qualidade e infraestrutura** · Jest, Vitest, Testing Library, MSW, Cypress, Docker Compose, GitHub Actions, Swagger, Vercel e Render.

## Qualidade em números

Resultados locais da entrega de negociações de 18/12/2026, registrados no PR #19.

| Backend | Frontend |
| :---: | :---: |
| **1.212 testes aprovados** | **572 testes aprovados** |
| 97,61% de cobertura de linhas | 84,14% de cobertura de linhas |

O processo de validação inclui testes de API, regras de negócio, integração com PostgreSQL real, componentes React, concorrência de reservas e comunicação entre dois clientes WebSocket. O projeto também possui uma suíte Cypress para fluxos de ponta a ponta.

## Explore o código

- [Contexto para continuidade do desenvolvimento](context.md/continuidade.md) — decisões, estado das entregas e instruções para novos colaboradores.
- [Guia técnico completo](README-TECNICO.md) — configuração local, regras de negócio e documentação original.
- [Arquitetura e SOLID](docs/arquitetura.md) — camadas, decisões e padrões.
- [Contratos da API](docs/api.md) — endpoints e comportamento.
- [Regras de negociação](context.md/trading.md) — transações, reservas, leilões e chat.
- [Estratégia de testes](docs/testes.md) — cobertura e cenários.
- [Roadmap do produto](docs/roadmap.md) — entregas realizadas e próximos passos.

## Sobre o desenvolvedor

**Eduardo Lopes** · Desenvolvimento full-stack

O PokeBox faz parte do meu portfólio e demonstra minha experiência prática com evolução de produtos web, APIs, bancos relacionais, experiências responsivas, integrações, testes e entrega contínua.

Estou aberto a oportunidades de desenvolvimento de software e a conversar sobre os desafios técnicos deste projeto.

[Meu GitHub](https://github.com/EduardoLopes085) · [Histórico de contribuições](https://github.com/EduardoLopes085/PokeBox/commits/develop/) · [Repositório original do time](https://github.com/GeracaoBezerra/PokeBox)

---

Projeto independente de estudo e portfólio, desenvolvido originalmente em equipe. Pokémon e Pokémon TCG pertencem aos seus respectivos titulares. O PokeBox facilita trocas entre colecionadores, sem intermediar pagamentos ou verificar entregas físicas.
