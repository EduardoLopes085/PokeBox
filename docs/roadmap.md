# PokeBox · Roadmap de trocas presenciais

**Revisão de 18/12/2026.** O objetivo do MVP é ajudar dois colecionadores adultos da mesma região a se encontrarem, negociarem cartas e registrarem uma troca presencial. O sistema controla anúncios, propostas e estoque. A confirmação representa o relato dos participantes. O PokeBox não verifica a entrega física, intermedeia dinheiro nem organiza transporte.

## Como ler e atualizar

- `[x]` Uma caixa marcada indica comportamento implementado no código indicado. O quadro de situação e os PRs distinguem as entregas em desenvolvimento das publicadas. A marca não comprova publicação em produção.
- `[ ]` Uma caixa aberta indica trabalho restante. Quando a entrega é parcial, marcar só a parte demonstrada e manter as demais linhas abertas.
- **Proposta** identifica uma decisão técnica ou de produto ainda ajustável. **Aceite** descreve como reproduzir o resultado antes de encerrar o marco.

Ao concluir uma tarefa, atualizar a caixa e a referência no mesmo PR. Registrar testes executados, limitações, mudanças de API e migrations. Para fechar um marco, demonstrar o cenário de aceite no celular e no desktop, testar os erros e conferir permissões pela API. Consultar [contratos](api.md), [frontend](front.md) e [regras de troca](../context.md/trading.md) para detalhes do sistema atual.

| Marco | Situação | Próxima entrega |
| --- | --- | --- |
| [07 · Negociações e contrapropostas](#marco-07) | Revisões e comparação privadas implementadas | Pedidos por catálogo e lotes |
| [03 · Notificações](#marco-03) | Resumo autenticado e contagem de mensagens | Eventos persistentes e preferências |
| [04 · Chat](#marco-04) | Chat por proposta e troca com bloqueio e denúncia | Permitir contato privado pelo anúncio antes da primeira oferta |
| [01 · Acesso](#marco-01) | Cadastro, senha e aviso disponíveis. E-mail funcional em desenvolvimento | Correção do endereço e entrega externa antes de abrir o chat ao público |
| [02 · Perfis](#marco-02) | Cadastro com cidade e UF, perfil, coleção pública e anúncios disponíveis | Municípios, visibilidade e filtros por região |
| [05 · Confirmações e reputação](#marco-05) | A reserva e a confirmação bilateral já funcionam | Resolver abandono após confirmação parcial antes de publicar avaliações |
| [06 · Leilões](#marco-06) | Leilões unitários implementados | Validar encerramento e recuperação no ambiente de publicação |

### Sequência de entregas

Os números identificam as milestones do GitHub e preservam seus links. A ordem de execução é a seguinte.

1. **Trocas e contrapropostas.** Integradas à develop. Validar com colecionadores e conferir notificações de revisão.
2. **Leilões.** O anunciante escolhe entre ofertas privadas. Testar horários e retomada da API no ambiente de homologação.
3. **Chat integrado.** Conversa privada vinculada à proposta, também disponível na troca. Preparar entrega externa de e-mails, revisão de denúncias e regras de retenção antes de abrir ao público.
4. **Próximas entregas.** Contato anterior à proposta, eventos persistentes, reservas abandonadas, filtros regionais, lotes e reputação.

### Próximas entregas por esforço

Estimativas relativas ao código já disponível. O tamanho da entrega, as alterações no banco, as integrações e os testes influenciam o esforço e o consumo de tokens. Os níveis não representam uma previsão exata de tempo ou custo.

| Ordem sugerida | Entrega | Esforço | Critério de conclusão |
| --- | --- | --- | --- |
| 1 | Ajustes do indicador de pendências e avisos visuais simples | Baixo | Aviso discreto em primeira sessão ativa, link para propostas ou trocas e atualização sem recarregar. |
| 2 | Som opcional dos avisos simples | Baixo | Preferência desligada inicialmente, som breve após interação explícita e ausência de duplicação entre abas. |
| 3 | Melhorar filtro de palavras no chat | Baixo a médio | Testes de acentos, variações, falsos positivos e mensagem de erro que permita corrigir o texto. |
| 4 | Filtros de cidade e UF | Médio | Busca paginada, região da conta como atalho e respeito à privacidade. |
| 5 | Configurar e-mail externo e validar a release | Médio, depende do provedor | Cadastro, recuperação, CORS, migrations, chat e leilão testados na infraestrutura hospedada. |
| 6 | Notificações persistentes | Médio a alto | Eventos transacionais, histórico, leitura, destinos corretos e recuperação de eventos após desconexão. |
| 7 | Chat anterior à proposta | Alto | Conversa por anúncio e dupla, vínculo posterior com proposta, autorização e migração compatível. |
| 8 | Avaliações e reputação | Médio a alto | Uma avaliação por participante e troca concluída, média e quantidade no perfil. |
| 9 | Prazos e prorrogação das trocas | Alto | Expiração segura, decisão bilateral e preservação de reservas após confirmação parcial. |
| 10 | Moderação e sanções progressivas | Alto | Revisão de denúncias, evidências privadas, histórico de decisões, restrições e contestação. |
| 11 | Anúncios em lote | Alto | Reserva atômica de múltiplas cartas e compatibilidade com anúncios unitários. |

**Entrega rápida recomendada ([issue #21](https://github.com/EduardoLopes085/PokeBox/issues/21)).** Começar pelos avisos visuais simples e, em seguida, adicionar som opcional. Os hooks `usePendencias` e `useChatUnread` já consultam resumos autenticados. Reutilizar esses dados, registrar uma referência inicial silenciosa, avisar apenas sobre aumentos detectados e limpar o estado na troca de sessão. Um aumento indica uma nova pendência, mas não identifica o evento exato. Usar texto genérico e abrir a lista apropriada. Não prometer entrega de todos os eventos ou histórico nessa etapa.

- [ ] Avisos visuais provisórios acionados por aumentos nas contagens atuais. Testar carregamento inicial, reconexão, troca de conta, várias abas e navegação móvel.
- [ ] Som opcional associado aos avisos, com preferência local e controle acessível. Testar permissões de reprodução e deduplicação.
- [ ] Migrar os avisos para eventos persistentes do marco 03 quando o contrato completo estiver pronto. Retirar a inferência provisória baseada em contagens.

**Antes da abertura pública.** A validação da release, o envio externo de e-mails e o fluxo de revisão de denúncias são prioridades operacionais que podem antecipar a ordem por esforço. Manter o chat condicionado ao e-mail verificado em produção.

### Integrado à develop · PR #19

O [PR #19](https://github.com/EduardoLopes085/PokeBox/pull/19) foi integrado à develop. A main ainda não contém essa entrega. A próxima release precisa validar a infraestrutura hospedada. Nos testes locais do PR, 1.212 testes de backend (97,61% das linhas) e 572 testes de frontend (84,14% das linhas) passaram, além do fluxo em duas sessões no Brave e da simulação de migrations com dados antigos. Consulte [regras e limitações](../context.md/trading.md), [contratos](api.md) e testes de [revisões](../backend/test/integration/revisions.int.test.ts), [leilões](../backend/test/integration/auctions.int.test.ts) e [conversas](../backend/test/integration/chat.int.test.ts).

### Entregas verificadas no fork

- [x] [PR #15](https://github.com/EduardoLopes085/PokeBox/pull/15) integrado à `main`. O [deploy do fork](https://github.com/EduardoLopes085/PokeBox/actions/runs/50194889807) passou pelos testes e publicou a API no Render e o frontend na Vercel. A API respondeu com a versão da `main` da publicação, autorizou a origem de produção e consultou o banco no Neon.
- [x] Habilitar a [rotina semanal do catálogo](../.github/workflows/catalog-sync.yml) e iniciar a [primeira carga](https://github.com/EduardoLopes085/PokeBox/actions/runs/50194725434). A busca externa pode retornar cartas mesmo sem a carga completa.
- [x] Validar a consulta de ranking local em produção. `GET /cards?sort=recent&lang=pt&limit=1` e a mesma consulta com `lang=en` retornaram HTTP 200 e uma carta em cada idioma. Essa ordenação depende do catálogo local.
- [ ] Conferir falhas e cobertura por coleção antes de considerar a carga completa.
- [x] [PR #16](https://github.com/EduardoLopes085/PokeBox/pull/16) integrado à `develop`. Links da API e do Swagger usam a URL do ambiente. Rodapé, documentação e indicadores de CI apontam para o fork.
- [ ] Publicar o PR #16 na próxima versão da `main` e validar os links em produção. A correção do CORS de produção não resolve a [questão dos previews #1](https://github.com/EduardoLopes085/PokeBox/issues/1).

<a id="marco-07"></a>

## [07 · Negociações e contrapropostas](https://github.com/EduardoLopes085/PokeBox/milestone/7)

**Objetivo.** Permitir que as duas pessoas ajustem as cartas e quantidades sem recusar e recomeçar. Uma negociação tem duas partes fixas, um anúncio de origem e uma única revisão vigente. O autor da revisão pode alternar sem mudar a identidade do anunciante ou do interessado.

### 7.1 · Ponto de partida e primeira entrega

- [x] Criar propostas com itens e quantidades, validar o aviso e guardar o aceite com a proposta. Conferir [OfferService](../backend/src/services/OfferService.ts) e [schema](../backend/prisma/schema.prisma).
- [x] Reservar ao aceitar e atualizar as coleções digitais após a segunda confirmação. Preservar a regra de disponibilidade para outras ofertas afetadas. Ver [marco 05](#marco-05).
- [x] Inventariar em [regras de troca](../context.md/trading.md) as rotas, permissões e condições para enviar, aceitar, recusar, retirar, confirmar e cancelar. Cobrir aprovações simultâneas, estoque insuficiente e ações de terceiros antes de mudar o modelo.
- [ ] Exibir a próxima ação e quem precisa agir. Distinguir “Aguardando resposta”, “Em negociação”, “Proposta aceita”, “Aguardando encontro”, “Aguardando confirmação”, “Concluída”, “Recusada”, “Cancelada” e “Expirada”. Derivar os rótulos do estado e das confirmações, sem criar um estado de banco para cada texto.

### 7.2 · Fluxo de contraproposta

**Exemplo.** Ana anuncia um Charizard. Bruno oferece Pikachu, Gengar e Eevee na revisão 1. Ana pede Mewtwo no lugar de Eevee na revisão 2. Bruno vê a remoção e a inclusão, confere a quantidade e a condição e decide. Ana não pode aceitar a própria revisão. Se Bruno responder com a revisão 3, só Ana pode aceitá-la.

| Ação | Quem pode agir | Efeito esperado |
| --- | --- | --- |
| Enviar a proposta inicial | Interessado elegível | Criar a revisão 1 e avisar o anunciante |
| Contrapropor | Destinatário da revisão vigente | Criar a próxima revisão, preservar a anterior e inverter quem deve responder |
| Aceitar | Destinatário da revisão vigente | Revalidar os dois lados e criar uma única troca com as cartas reservadas |
| Recusar | Destinatário da revisão vigente | Encerrar a negociação sem reservar nem restaurar uma versão anterior |
| Retirar | Autor da revisão vigente | Encerrar a oferta aberta e avisar a outra parte |
| Confirmar recebimento | Cada participante da troca aceita | Registrar uma confirmação por lado e concluir na segunda |

- [x] Oferecer **Recusar**, **Fazer contraproposta** e **Aceitar** em Minhas propostas e na conversa. Mostrar “Você entrega” e “Você recebe” sempre na perspectiva da pessoa conectada. Comparar inclusões, remoções e alterações de quantidade, estado de conservação, acabamento e edição.
- [ ] Permitir que cada pessoa selecione suas próprias cópias. Para pedir uma substituição, usar itens que a outra pessoa disponibilizou ou solicitar a carta pelo catálogo. Uma solicitação sem cópia definida exige nova revisão pelo dono antes do aceite. Nunca listar coleção privada nem comprometer uma carta alheia sem autorização.
- [x] Exigir o aviso de cinco segundos e a caixa de maioridade a cada envio, inclusive de contraproposta. Registrar o aceite do remetente para aquela revisão, com contexto, versão do aviso e data. O aceite de chat é independente.
- [x] Mostrar histórico privado por ordem de envio, autor, horário, diferenças e resultado. Cada revisão anterior é somente leitura. Destacar indisponibilidade de estoque.

### 7.3 · Persistência, concorrência e integração

- [x] Preservar o ID da oferta. A migration 20261218021000_offer_revisions guarda os termos antigos como revisão 1. Trade.offerId aponta para a oferta congelada na revisão aceita.
- [x] A chave de SafetyAcceptance distingue a revisão comercial e a versão do aviso sem perder os registros existentes.
- [x] Exigir expectedRevision e clientId na contraproposta. Repetir o mesmo envio enquanto a revisão for atual mantém a proposta. Reutilizar a chave com outro conteúdo ou agir sobre revisão substituída retorna 409. A decisão sem expectedRevision só se aplica à versão 1.
- [ ] Resolver participantes pela sessão e pelo anúncio. Verificar permissões, bloqueios e situação das contas na API. Bloquear a negociação e as cópias em ordem estável. Validar estoque, gravar o aceite, reservar, criar a troca e registrar o evento em uma transação. Em falha, desfazer tudo e publicar eventos somente após a confirmação.
- [ ] Na contraproposta, atualizar a pendência de quem deve responder. O ato de ler o aviso não decide a oferta. Abrir a revisão exata a partir do evento, sinalizando quando já tiver sido substituída.
- [ ] **Lotes.** Permitir anúncios com uma ou várias cartas, preservando anúncios unitários. Definir se o lote pode ser dividido antes de publicar. Revalidar cada item e reservar o conjunto inteiro ou nenhum. O primeiro leilão continua limitado a uma unidade.

**Aceite.** Testar com Ana, Bruno e uma terceira conta. Repetir o exemplo no celular e no desktop. A terceira conta não acessa histórico ou eventos. Tentar aceitar a revisão 1 depois da 2 deve falhar. Simular aceite e contraproposta simultâneos, duplo clique, reconexão e perda de estoque. Só uma transição vence, sem duplicar reserva, troca ou notificação. Concluir a revisão válida e conferir que apenas as cartas acordadas mudaram de coleção.

<a id="marco-01"></a>

## [01 · Acesso e segurança nas trocas](https://github.com/EduardoLopes085/PokeBox/milestone/1)

### 1.1 · Cadastro, experiência e senha

- [x] [PR #8](https://github.com/EduardoLopes085/PokeBox/pull/8) · Ajustar a wishlist no celular, as ações das cartas no catálogo e a navegação por teclado. Correção encerrada na [issue #3](https://github.com/EduardoLopes085/PokeBox/issues/3).
- [x] [PR #11](https://github.com/EduardoLopes085/PokeBox/pull/11) · Substituir o vídeo de fundo pela Mesa de Trocas. Login apresenta novidades. Cadastro explica coleção, wishlist e trocas. Manter pausa manual e avanço automático na home (5 s) e no acesso (6,5 s).
- [x] Separar credenciais e localização em duas etapas. Validar os campos antes de avançar, manter os valores ao voltar, criar a conta no último envio e preservar a página de origem.
- [x] [PR #12](https://github.com/EduardoLopes085/PokeBox/pull/12) · Aplicar no cliente e na API o mínimo de **8 caracteres** e o máximo de **72 bytes UTF-8** do bcrypt. Desconsiderar espaços nas pontas apenas para o mínimo. Recusar alguns padrões previsíveis, repetições e senha igual ao usuário, e-mail ou parte antes do @.
- [x] Mostrar uma estimativa local de força e o motivo de recusa. A variedade de caracteres influencia a barra. Letras maiúsculas, números e símbolos são opcionais. Manter o login de contas antigas.
- [x] Concluir a [issue #6](https://github.com/EduardoLopes085/PokeBox/issues/6) reutilizando a mesma política na recuperação e na alteração autenticada da senha.

**Evitar.** Não exigir uma composição fixa, enviar a senha a um serviço de pontuação ou tratar a barra como prova de segurança. Não aplicar a política nova ao login de quem já possui conta.

**Aceite.** Testar 7 e 8 caracteres, uma senha de 12 com seis números, quatro letras e dois símbolos, uma sequência comum e os limites de 72 e 73 bytes com acentos. Conferir o erro HTTP 400 e o foco no campo. Um conflito HTTP 409 deve preservar a segunda etapa.

### 1.2 · Segurança presencial

- [x] [PR #9](https://github.com/EduardoLopes085/PokeBox/pull/9) · Antes de **cada** proposta, apresentar uma única caixa desmarcada reunindo leitura do aviso e declaração de 18 anos ou mais. Orientar encontros em locais públicos e movimentados e conferência das cartas.
- [x] Exibir progresso durante cinco segundos de aviso visível. Pausar em aba oculta, reiniciar ao reabrir e exigir a caixa marcada mesmo após o tempo. Cancelar interrompe o envio.
- [x] Exigir `safetyAcceptance.confirmed = true` e versão vigente em `POST /listings/:id/offers`. Gravar oferta e aceite na mesma transação, com conta autenticada, proposta, contexto `PROPOSAL`, versão e data do banco. Migration `20261214190000_trade_safety_acceptance`.
- [x] Mostrar o que cada pessoa dá e recebe antes de confirmar e explicar a consequência da confirmação bilateral.
- [ ] Reutilizar o aviso no primeiro acesso ao chat por participante, conversa e versão, mesmo antes de existir proposta. Ver [marco 04](#marco-04).

**Evitar.** O temporizador é uma orientação de interface. Ele não comprova leitura, idade ou identidade. Não coletar CPF, documento, selfie ou comprovante de residência neste MVP. Não conceder selo de identidade verificada.

**Aceite.** Recusar aceite ausente, falso ou desatualizado sem gravar a proposta. Simular envio simultâneo, cancelamento e nova proposta. Conferir no banco que cada proposta válida tem seu próprio aceite.

### 1.3 · [Verificação de e-mail #4](https://github.com/EduardoLopes085/PokeBox/issues/4)

**Primeiro ambiente local.** O backend gera o link e entrega a mensagem à caixa de testes. Usar endereços fictícios. Ninguém precisa cadastrar cartão, comprar domínio ou fornecer senha de SMTP para testar.

- [x] [PR #13](https://github.com/EduardoLopes085/PokeBox/pull/13) · Configurar o Mailpit no Compose de desenvolvimento, com interface em [localhost:8025](http://localhost:8025). Usar a API HTTP na rede interna e manter o serviço fora da configuração padrão de produção.
- [x] Implementar a emissão de token aleatório de 32 bytes. A migration `20261215150000_email_verification` guarda um hash SHA-256 por conta, endereço de destino, criação e expiração. Prazo de 24 h. A mensagem contém o segredo no fragmento do link.
- [x] Implementar `POST /auth/verify-email` e `POST /auth/resend-verification`. Reenvio usa a conta autenticada, intervalo de 60 segundos e limites por hora de cinco tentativas por conta e 60 por IP. A confirmação consome o registro e altera apenas a conta pendente correspondente para `ACTIVE` e `emailVerified = true`.
- [x] Preservar o link anterior em falha de envio, descartar entregas atrasadas e consultar `GET /auth/verification-options` antes de mostrar ações. Testar mudança de fragmento e conflito durante o reenvio.
- [x] Exibir o resultado do envio após o cadastro, permitir reenvio pelo perfil e mostrar confirmação, link expirado ou indisponibilidade. Exigir clique explícito antes de consumir o token.
- [x] Validar o caminho completo com Mailpit, PostgreSQL e navegador. No Chrome, o cadastro recebeu a mensagem na caixa local, o primeiro uso ativou a conta e o segundo foi recusado. Os testes com PostgreSQL e transporte simulado cobriram link já usado, expirado ou substituído, conta suspensa, reenvios simultâneos e preservação da conta quando o envio falha.
- [ ] Definir como corrigir um endereço digitado errado com nova autenticação, unicidade do novo endereço e invalidação do link anterior.

**Depois, entrega externa.** Manter o transporte isolado do serviço de verificação. Avaliar a API de um provedor transacional ou SMTP autenticado com TLS. Comparar [OCI Email Delivery](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm), Resend e Brevo por origem permitida, domínio, limites, custos e tratamento de falhas. Uma VPS na Oracle não garante saída pela porta 25. Ver [restrições da OCI](https://docs.oracle.com/en-us/iaas/releasenotes/changes/f7e95770-9844-43db-916c-6ccbaf2cfe24/) e [portas no Render](https://render.com/articles/can-i-send-email-over-smtp-from-render).

- [ ] Verificar domínio e remetente, configurar SPF, DKIM e DMARC, restringir credenciais ao backend e testar entrega real em caixas de provedores diferentes. Definir retentativas limitadas e observar falhas sem registrar links.
- [ ] **Proposta de permissões.** Depois de validar a entrega externa, permitir login, edição de perfil, catálogo, coleção, wishlist e denúncias para contas pendentes. Exigir verificação na API para criar anúncios, propor ou aceitar trocas, iniciar conversas e entrar em leilões. A interface deve explicar a restrição e oferecer reenvio.
- [ ] Como as contas atuais são de teste, dispensar período de transição. Testar os estados pendente, ativo, suspenso e inativo. Manter um caminho para concluir negociações existentes. Não alterar todas as contas em massa.

**Evitar.** Não expor o Mailpit na internet, usar mensagens reais na caixa compartilhada, registrar tokens em logs, reativar contas bloqueadas ou consumir o link com um simples GET. Não exigir confirmação para negociar em um ambiente que ainda não consegue enviar o e-mail.

**Aceite.** A primeira confirmação funciona uma única vez. O primeiro uso consome o link. Um reenvio substitui o anterior. A indisponibilidade do provedor permite nova tentativa sem duplicar a conta. Antes da publicação, verificar que um visitante sem permissão também é bloqueado ao chamar a API diretamente.

### 1.4 · [Recuperação e alteração de senha #5](https://github.com/EduardoLopes085/PokeBox/issues/5)

**[PR #14](https://github.com/EduardoLopes085/PokeBox/pull/14) integrado à `main` pelo PR #15.** A funcionalidade de senha por e-mail permanece local. O Mailpit entrega as mensagens de ativação, recuperação e alteração com um template comum. O token de recuperação tem tabela e finalidade próprias. Sem a integração, a API omite as operações de alteração e recuperação. Links diretos exibem a indisponibilidade antes de pedir credenciais.

- [x] Ligar “Esqueci minha senha” à tela de solicitação. `POST /auth/forgot-password` recebe o e-mail e retorna o mesmo status e mensagem para endereços existentes e inexistentes, com tempos de resposta semelhantes. Limitar tentativas por IP e endereço.
- [x] Gerar token de uso único com validade de 15 minutos. Guardar apenas hashes. Substituir o link ativo quando o Mailpit aceitar o envio vigente. Testar falha no reenvio e conclusão fora de ordem.
- [x] Verificar disponibilidade em links diretos, limpar o formulário ao mudar o fragmento e preservar sessões de outras contas ou iniciadas durante a tentativa. Unificar o limite de 254 caracteres do e-mail.
- [x] `POST /auth/reset-password` valida token e nova senha. Em uma transação, gravar o hash bcrypt, consumir a solicitação e invalidar as sessões anteriores. Cada troca incrementa `User.tokenVersion`. A API confere a versão do JWT a cada requisição autenticada. Tokens legados correspondem à versão zero.
- [x] Enviar aviso de alteração e direcionar ao login. Para a troca pelo perfil, exigir senha atual e confirmação da nova senha. A sessão atual também é encerrada. O usuário volta ao login.
- [x] Testar acesso com token antigo, recuperação simultânea em duas requisições, expiração e conta bloqueada. Conferir pelo navegador a recuperação e a mudança pelo perfil.
- [ ] Antes de habilitar em produção, substituir o transporte local, planejar entrega confiável em caso de reinício e validar limites de tentativa entre instâncias. Hoje os limites usam memória do processo e o pedido de recuperação é processado após o HTTP 202.

**Evitar.** Nunca enviar senha por e-mail, revelar a existência de conta na solicitação, bloquear a conta só porque alguém pediu um link ou iniciar sessão automaticamente pelo link.

**Aceite do marco.** Demonstrar cadastro, ativação, recuperação, novo login e proposta com duas contas. A senha e o JWT anteriores devem falhar após recuperação. A ativação do e-mail não substitui o aviso de maioridade.

<a id="marco-02"></a>

## [02 · Perfis e descoberta por cidade](https://github.com/EduardoLopes085/PokeBox/milestone/2)

**Objetivo.** Encontrar parceiros de troca na mesma região sem revelar onde moram. Começar pela consistência dos dados e só então abrir a descoberta pública.

### 2.1 · Localização e privacidade

- [x] Solicitar cidade e UF no cadastro. Validar uma das 27 siglas. Hoje a cidade é texto livre. Telefone, CEP, rua, número, complemento e bairro são opcionais.
- [ ] **Proposta.** Usar o código do município do IBGE como chave, junto de nome e UF. Importar uma lista versionada para busca local. Selecionar primeiro a UF, depois sugerir municípios com busca sem distinção de acento. Validar o par no servidor.
- [ ] Migrar registros antigos somente quando houver correspondência inequívoca. Pedir revisão quando a cidade estiver ausente ou ambígua. Não adivinhar município pelo CEP. Permitir corrigir os dados antes de negociar.
- [ ] Separar os controles de mostrar cidade no perfil e aparecer na busca regional. Explicar que aparecer num filtro de cidade revela a região mesmo se o nome da cidade estiver oculto. Exigir opção explícita para descoberta.
- [ ] Centralizar a seleção de campos públicos no backend. Aplicar as mesmas regras a resultados, contagens, sugestões e anúncios. Invalidar caches ao alterar a visibilidade.

### 2.2 · Perfil e filtros

- [x] Disponibilizar `/u/:username` com identificação, data de entrada, coleção pública pesquisável, paginação e acesso aos anúncios do usuário.
- [ ] Adicionar avatar, biografia, cidade/UF autorizadas e total de trocas concluídas. Contar uma vez por troca, independentemente de quantas cartas foram negociadas.
- [ ] Diferenciar cartas da coleção visível, disponíveis para troca e já reservadas. Consultar anúncios ativos no servidor. Uma carta pública não implica disponibilidade.
- [x] Filtrar anúncios do marketplace por UF e cidade. Preservar filtros na URL, oferecer “Minha cidade”, limpar filtros e paginar no servidor. Contas antigas ficam fora até ativarem a descoberta regional no perfil; a API não devolve localidade privada junto aos anúncios.
- [x] Completar o `db:seed`: 17 de 24 contas de demonstracao estao no Ceara (mais de 2/3), as demais em outros estados. Anuncios usam cidade/UF do perfil por padrao; o formulario aceita outra cidade/UF para a troca presencial. A busca usa o local do anuncio; a resposta publica so inclui cidade/UF quando o dono ativou descoberta regional. CEP e endereco nao sao expostos. Migration `20261220130000_listing_location`.
- [ ] Trocar o campo de cidade livre por seleção validada com código municipal do IBGE, incluindo migração segura de registros antigos e revisão de valores ambíguos.
- [ ] Criar busca paginada de colecionadores por UF e município. Manter resultados e anúncios limitados às contas que autorizaram a descoberta regional.
- [ ] Integrar média e total de avaliações após o marco 05. Mostrar leilões públicos do anunciante após o marco 06. Manter a participação como interessado privada por padrão.

**Evitar.** Não publicar e-mail, telefone, CEP, endereço ou localização precisa. Não carregar itens privados para escondê-los no navegador. Não inferir proximidade exata de pessoas na mesma cidade.

**Aceite.** Preparar duas contas na mesma cidade, uma em cidade homônima de outra UF e uma desativada. Conferir como visitante, proprietário e terceiro. Ocultar a região e repetir a busca, inclusive pela API. Resultados e totais devem refletir as escolhas de privacidade.

<a id="marco-03"></a>

## [03 · Eventos e notificações](https://github.com/EduardoLopes085/PokeBox/milestone/3)

**Objetivo.** Atualizar os contadores e avisar o destinatário sem exigir recarga. A tela deve continuar correta após perda de conexão, suspensão do celular ou abertura em várias abas.

### 3.1 · Começar pelo resumo

- [x] O [contador](../frontend/src/hooks/usePendencias.js) busca GET /offers/me/summary a cada 30 s em primeiro plano e após decisões. O chat compartilha a consulta /chat/unread entre páginas e cabeçalho a cada 45 s.
- [x] Substituir as listas completas por resumos autenticados em `GET /offers/me/summary` e `GET /chat/unread`. Contar a revisão que exige resposta e manter o destino por aba.
- [ ] Medir o volume de dados e considerar unificar os resumos quando existir o histórico persistente.
- [ ] Exibir ícones separados para mensagens e notificações no cabeçalho atual, com rótulos acessíveis. Conferir navegação móvel sem reorganizar o menu.
- [x] Consultar contagens no banco por usuário e estado e revalidar pendências após ações locais.
- [ ] Distinguir leitura de eventos persistentes da existência de propostas ainda pendentes.
- [x] Polling de pendências a cada 30 segundos com aba visível e intervalo de 90 segundos em erro; mensagens não lidas a cada 45 segundos.
- [ ] Refinar suspensão offline, sincronização entre abas e recuperação de falhas das consultas de mensagens.

### 3.2 · Eventos persistentes e atualização em tempo real

- [ ] Registrar uma decisão técnica comparando polling, SSE e WebSocket. SSE atende avisos unidirecionais. Planejar uma conexão autenticada compartilhada para notificações e chat com Socket.IO no backend Node e histórico REST no PostgreSQL. Começar sem Redis e sem worker externo. Validar custos, reconexão e suporte da hospedagem.
- [ ] Salvar o evento destinado à conta na mesma transação da mudança de estado. Incluir ID estável, tipo, referência, horário e data de leitura. Publicar somente após a confirmação da transação.
- [ ] Consultar histórico paginado por cursor via REST e marcar leitura de forma idempotente. Ao reconectar, buscar o que faltou e recalcular o resumo. Enquanto a conexão estiver saudável, evitar polling frequente em paralelo.
- [ ] No desktop, mostrar aviso acionável no canto superior direito. No celular, manter o aviso dentro da tela e sem cobrir controles essenciais. Agrupar eventos próximos e deduplicar por ID entre abas.
- [ ] Deixar o som desligado até escolha explícita. Respeitar movimento reduzido e leitura por tecnologia assistiva. Ao recuperar histórico, atualizar a lista silenciosamente.

| Evento | Destinatário | Destino ao abrir |
| --- | --- | --- |
| Proposta recebida | Anunciante | Proposta recebida |
| Contraproposta recebida | Pessoa que deve responder | Comparação com a revisão anterior |
| Proposta aceita, recusada ou retirada | Outra parte | Troca ou proposta correspondente |
| Prazo de reserva próximo | Ambos | Confirmação ou pedido de prorrogação |
| Troca concluída | Ambos | Resumo e opção de avaliação |
| Avaliação publicada | Avaliado | Avaliações do perfil |
| Oferta em leilão | Anunciante | Oferta privada no leilão |
| Confirmação pendente | Participante que ainda não confirmou | Detalhes da troca |
| Nova mensagem | Outro participante | Conversa autorizada, respeitando o aceite |
| Leilão encerrado | Anunciante e interessados elegíveis | Resultado permitido para cada conta |

**Evitar.** Não baixar listas completas em cada intervalo, incluir conteúdo privado em avisos globais, tocar som em todas as abas ou confiar no contador do navegador para autorizar uma ação.

**Aceite.** Abrir A e B, com B em duas abas. A envia uma proposta. B recebe um aviso e o contador muda no próximo ciclo ou evento. Desligar a rede, concluir outra ação e reconectar. Conferir histórico, ausência de duplicatas e contagens iguais às do banco. Encerrar a sessão e verificar que os avisos param.

<a id="marco-04"></a>

## [04 · Chat privado e denúncias](https://github.com/EduardoLopes085/PokeBox/milestone/4)

**Objetivo.** Na [issue #7](https://github.com/EduardoLopes085/PokeBox/issues/7), oferecer uma conversa simples para combinar a negociação. Depende do aceite do marco 01 e da estratégia de entrega do marco 03. Terceiros não podem descobrir nem ler a conversa.

### 4.1 · Entrada e autorização

- [x] Reservar o contexto `CHAT` no enum `SafetyContext`. O aviso do chat é independente do aceite de cada proposta.
- [ ] Oferecer “Conversar” no anúncio direto e no leilão antes de existir proposta. Identificar a dupla pelo anunciante e pelo interessado autenticado. Reutilizar a conversa aberta da dupla naquele anúncio. Impedir contato consigo mesmo, limitar novos contatos e isolar os interessados entre si.
- [ ] Separar o vínculo da conversa com o anúncio do vínculo opcional com a proposta. Adaptar o aceite `CHAT` hoje dependente de `offerId` para funcionar por conversa, sem criar ofertas fictícias.
- [ ] Resolver o remetente pela sessão e verificar participação, estado da conta e bloqueios ao listar, entrar, ler e enviar. Revogar o acesso ao expirar a sessão, alterar a senha ou suspender a conta. Exigir e-mail verificado antes da abertura pública, após disponibilizar a entrega externa.
- [x] Antes do primeiro acesso de **cada participante**, exigir o aviso de segurança por cinco segundos visíveis e a mesma caixa de leitura e maioridade. Registrar `CHAT` separado de `PROPOSAL`. Cancelar mantém o chat fechado.
- [x] Conferir no servidor a combinação conta, conversa, contexto e versão antes de liberar o histórico ou os eventos. Em outro aparelho, aceitar o registro já existente. Nova versão exige novo aceite.

### 4.2 · Mensagens e ciclo de vida

- [ ] Mostrar lista de conversas, busca, anúncio de origem, horário, mensagens não lidas e confirmação de leitura. No celular, separar lista e conversa com retorno que preserve a posição.
- [ ] Oferecer “Fazer proposta” e “Contrapropor” na conversa direta, com as mesmas permissões e revisões de Minhas propostas. No leilão, respeitar os prazos e as ações do [marco 06](#marco-06).
- [ ] Permitir que o usuário compartilhe voluntariamente um contato como WhatsApp em texto. Orientar sobre riscos antes do compartilhamento. Não preencher nem publicar o telefone do cadastro.

- [x] Persistir texto simples com ID do servidor, conversa, remetente, data e ID de envio do cliente. Repetir um envio após falha deve retornar a mensagem já gravada. Ordenar por data e ID. Paginar mensagens antigas por cursor.
- [x] Usar WebSocket para eventos em tempo real, REST para recuperar histórico e um marcador de leitura por participante. Enviar a confirmação ao cliente só após gravar.
- [x] Mostrar “digitando…” como evento efêmero, com expiração automática ao parar de digitar, sair ou perder conexão. Não manter histórico desse indicador.
- [x] Validar tamanho, conteúdo, frequência e palavras bloqueadas na API. Manter o texto para correção. Testar acentos e palavras legítimas que contêm trechos parecidos.
- [ ] Inserir eventos de sistema sobre aceite e confirmação na conversa.
- [x] Arquivar imediatamente em caso de retirada ou recusa e três horas após conclusão.
- [ ] Definir a retenção das mensagens e evidências antes de abrir ao público.

### 4.3 · Bloqueio e denúncia

- [x] Bloquear e desbloquear pela conversa. Registrar uma denúncia por oferta e denunciante com motivo e detalhes opcionais.

- [ ] Oferecer “Denunciar” no perfil, chat e troca. Usar formulário curto com motivo, descrição opcional, referência automática ao conteúdo e confirmação de recebimento.
- [ ] Permitir bloqueio imediato de novos contatos. Manter acesso a canais de denúncia e à resolução de uma troca já reservada. Preservar evidência mínima com acesso restrito à moderação.
- [ ] Testar denúncias repetidas, bloqueio durante conversa e mensagens enviadas em paralelo ao arquivamento.

**Evitar.** Não implementar áudio, mídia, anexos, chamadas, status online ou acesso livre ao histórico. Não incluir texto de mensagens no aviso antes do aceite. Não banir automaticamente por palavra detectada.

**Aceite.** A e B aceitam individualmente e conversam. C abre outra conversa no mesmo anúncio e não acessa a conversa de A e B. A e B negociam antes da primeira oferta, criam uma proposta e mantêm o histórico. Reenviar após queda de rede não duplica a mensagem. Simular 2h59 e 3h após a conclusão e conferir a recusa no servidor. Bloquear, denunciar e verificar que a evidência fica restrita.

<a id="marco-05"></a>

## [05 · Confirmações, reputação e moderação](https://github.com/EduardoLopes085/PokeBox/milestone/5)

### 5.1 · Integridade da troca presencial

- [x] Reservar cartas ao aceitar uma oferta. A primeira confirmação registra a ação de uma das partes. A segunda conclui a transferência no banco. Conferir [TradeService](../backend/src/services/TradeService.ts).
- [x] Mostrar as cartas dadas e recebidas antes da confirmação. Manter a conclusão bilateral como registro final da troca.
- [x] Impedir cancelamento unilateral depois da primeira confirmação em todas as rotas. Antes disso, liberar reservas apenas nas transições permitidas. Testar ações simultâneas e pedidos repetidos.
- [ ] Contar sete dias a partir da aceitação da proposta. Exibir o prazo, avisar antes do vencimento e permitir prorrogação com nova data aprovada por ambos. Persistir pedidos e decisões. Uma solicitação sem resposta não estende o prazo.
- [ ] Sem confirmações no vencimento, expirar a troca e liberar as reservas uma única vez. Com uma confirmação, manter a reserva, lembrar a outra pessoa e encaminhar a pendência para revisão. Verificar o prazo no servidor inclusive após reinício e testar a corrida entre confirmação, prorrogação e expiração.
- [ ] Documentar como um moderador resolve uma reserva pendente, com motivo, histórico e notificação às partes. Inatividade isolada não deve transferir cartas nem comprovar entrega.

### 5.2 · Avaliações

- [ ] Permitir uma avaliação de 1 a 5 estrelas por autor e troca concluída. Obter o avaliado a partir da outra parte. Usar restrição de unicidade no banco.
- [ ] Exibir média e quantidade no perfil. Quando não houver avaliações, indicar “Ainda sem avaliações”. Excluir da média avaliações removidas pela moderação.
- [ ] Disponibilizar denúncia de avaliação. Definir prazo de edição e decidir se as notas só aparecem após ambas as respostas ou ao fim de uma janela para reduzir retaliação.

### 5.3 · Revisão e medidas progressivas

- [ ] Separar denúncia de conduta de pedido de ajuda com uma negociação parada. Aceitar denúncias de assédio, fraude, spam e abandono. Reservar a revisão de uma troca aos participantes e à moderação autorizada.
- [ ] **Exemplo de abuso.** Insistir com envios repetidos após recusa ou usar a proposta para assediar. Oferecer cartas de valor de mercado diferente, recusar uma oferta ou desistir antes do compromisso, isoladamente, não justifica punição.
- [ ] Registrar análise, evidências consultadas, decisão, responsável, motivo e prazo. Prever advertência, restrição temporária crescente e banimento definitivo em casos graves ou reincidência analisada. Permitir contestação e reversão.
- [ ] Aplicar restrições no servidor, inclusive a sessões e conexões já abertas. Definir o tratamento das trocas em curso e dos acessos a suporte.

**Evitar.** Não decidir propriedade física com base em uma denúncia, deduzir fraude de uma avaliação baixa, punir pela contagem bruta de denúncias ou oferecer desistência unilateral após conclusão. Não expor autor ou evidência de denúncia em perfil público.

**Aceite.** Simular confirmação e cancelamento concorrentes sem estoque negativo ou duplicado. Tentar avaliar como terceiro, antes da conclusão e duas vezes com a mesma conta. Revisar uma denúncia, aplicar restrição, contestar e verificar o histórico da decisão.

<a id="marco-06"></a>

## [06 · Leilões de trocas](https://github.com/EduardoLopes085/PokeBox/milestone/6)

**Objetivo da [issue #2](https://github.com/EduardoLopes085/PokeBox/issues/2).** Permitir que o anunciante escolha entre propostas de cartas durante uma janela definida. O valor de mercado é apenas uma referência. Os anúncios atuais continuam na modalidade direta.

### 6.1 · Estados propostos

| Etapa | Quem pode agir | Regra do servidor |
| --- | --- | --- |
| Aberto | Interessados elegíveis | Uma unidade anunciada por 24, 48 ou 72 h. Receber, revisar ou retirar ofertas antes do prazo, sem escolher vencedor |
| Em escolha | Anunciante | Congelar propostas. Dar até 24 h após o encerramento para escolher uma oferta válida |
| Em negociação | Dupla selecionada | Reservar as cartas atomicamente e iniciar o fluxo normal da troca |
| Encerrado sem vencedor | Sistema | Encerrar se não houver ofertas ou se o prazo de escolha terminar sem decisão |
| Concluído | Sistema | Finalizar após a segunda confirmação e comunicar o resultado permitido a cada participante |

### 6.2 · Ordem de implementação

- [x] Adicionar modalidade, datas e estado ao anúncio. Preservar anúncios existentes como diretos. Guardar horários em UTC e usar o relógio do servidor nas escritas, inclusive quando a rotina de encerramento atrasar.
- [x] Mostrar prazo, contagem regressiva e número de propostas abertas. O anunciante vê as ofertas e cada interessado só vê a própria. Validar a apresentação em produção na próxima release.
- [x] Manter uma oferta ativa por interessado. Cada edição cria uma revisão e preserva o histórico do [marco 07](#marco-07). Revalidar disponibilidade e aceite de segurança a cada envio. Bloquear encerramento antecipado pelo anunciante após a primeira oferta, mesmo se for retirada.
- [x] Permitir conversa privada por oferta, edição pelo próprio interessado durante o leilão e congelamento das ofertas na virada do prazo.
- [ ] Permitir comparar cartas, quantidades, condição, acabamento e correspondências com a wishlist. A escolha é manual. Não eleger automaticamente pelo maior preço.
- [x] Revalidar estoque do anunciante e do interessado na escolha. Bloquear os registros em ordem estável e criar no máximo uma troca. Caso uma oferta fique indisponível, permitir outra escolha enquanto houver prazo.
- [x] Manter outras ofertas em espera após a escolha. Encerrar o anúncio ao concluir ou desfazer a troca, sem segunda escolha.
- [ ] Implementar encerramento idempotente e notificações. Testar reinício do processo, prazo vencido sem proposta, ausência de decisão e duas aceitações simultâneas.

**Evitar.** Não reservar todas as cartas ao ofertar, transformar o leilão em venda, divulgar o conteúdo de ofertas concorrentes, alterar o prazo após receber ofertas ou confiar no contador do navegador.

**Aceite.** Usar três contas, dois interessados e uma carta também disponível em troca direta. Simular a virada do prazo, perda de estoque, escolha simultânea e conclusão. Confirmar um único vencedor, nenhuma reserva duplicada e privacidade das propostas.

## Antes de abrir ao público

- [ ] Resolver ou documentar a [issue #1 de preview e CORS](https://github.com/EduardoLopes085/PokeBox/issues/1). Testar origens permitidas e recusadas, sem liberar qualquer origem por conveniência.
- [ ] Validar entrega de e-mail real, recuperação de acesso, permissões, configurações de privacidade, termos de uso, público adulto, canais de suporte e prazo de retenção de mensagens e denúncias.
- [ ] Revisar migrations, backup e restauração em ambiente isolado. Definir ordem de publicação e reversão para cliente e API. Não apagar volumes de produção.
- [ ] Executar testes automatizados e um fluxo completo com banco real de testes, duas contas negociando e uma terceira sem acesso. Verificar teclado, leitor de tela, movimento reduzido, celular físico, desktop e interrupção de rede.
- [ ] Acompanhar falhas de envio, conexões, atraso dos eventos e reservas presas sem registrar dados pessoais desnecessários. Confirmar quem responde por denúncias antes de abrir encontros e chat.
- [ ] Publicar separadamente o que for opcional. Leilões e verificação documental não são pré-requisitos para testar a troca direta. CPF e verificação de identidade ficam para avaliação posterior ao MVP.
