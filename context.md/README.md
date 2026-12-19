# Como o PokeBox funciona

**Comece por [continuidade.md](continuidade.md)** se estiver assumindo o projeto. O guia reúne decisões, estado das entregas, issue atual, preferências de Eduardo e instruções de trabalho.

O PokeBox negocia exemplares físicos de cartas Pokémon TCG. Uma carta do catálogo tem identidade própria; cada pessoa mantém quantidades por condição e variante. O anúncio expõe unidades para troca, a oferta especifica a contrapartida e a troca registra as duas confirmações de recebimento. O preço importado da TCGdex serve como referência de mercado.

| Pergunta | Onde consultar |
|---|---|
| Como uma requisição chega ao banco? Quem pode ler ou escrever? | [API, identidade e acesso](api.md) |
| Qual tabela responde à busca, ao detalhe e à coleção? Como funciona sem a TCGdex? | [Dados e catálogo](data.md) |
| Quando uma carta fica reservada, muda de dono ou volta ao anúncio? | [Estoque e negociação](trading.md) |
| Qual tela chama qual operação? Quem mantém a sessão e quando os dados são recarregados? | [Cliente React](frontend.md) |
| Como executar, observar, testar e publicar? | [Ambientes e verificação](operations.md) |
| Qual arquivo implementa a funcionalidade ou comprova a regra? | [Índice do código por diretório](source-map.md) |

```mermaid
flowchart LR
  browser["Navegador · React"] -->|Axios / JSON| api["Express"]
  browser <-->|Socket.IO / WebSocket| api
  api --> service["Serviços de domínio"]
  service --> repo["Repositórios Prisma"]
  repo --> pg[("PostgreSQL")]
  service --> catalog["Catálogo e caches"]
  catalog --> pg
  catalog --> tcg["TCGdex"]
  sync["Sincronização de catálogo"] --> tcg
  sync --> pg
```

**Exemplo de leitura transversal.** Na tela de propostas, aceitar chama `PATCH /offers/:id/status`. O controller valida o corpo, o serviço localiza as cartas e o anúncio, e a unidade de trabalho cria a troca e reserva o estoque. A página de trocas usa outro endpoint para confirmar o recebimento. Para investigar uma divergência de quantidade, comece pelos movimentos da troca e pelas reservas do anúncio. [Tela de propostas](../frontend/src/pages/myOffers.jsx) · [Serviço de ofertas](../backend/src/services/OfferService.ts) · [Teste de conservação](../backend/test/integration/tradeConservation.int.test.ts)

Documentação atualizada após o PR #19 integrado à develop (96c6351), em 18/12/2026. O índice do código mantém referências históricas e uma seção de arquivos recentes. As regras numeradas, os exemplos de payloads e as decisões históricas continuam consultáveis em [regras de negócio](../docs/regras.md), [contrato da API](../docs/api.md) e [decisões de arquitetura](../docs/decisoes/README.md).
