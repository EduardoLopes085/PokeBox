# PokeBox · Roadmap de trocas presenciais

**Revisão de 17/12/2026.** O objetivo do MVP é ajudar dois colecionadores adultos da mesma região a se encontrarem, negociarem cartas e registrarem uma troca presencial. O sistema controla anúncios, propostas e estoque. A confirmação representa o relato dos participantes. O PokeBox não verifica a entrega física, intermedeia dinheiro nem organiza transporte.

## Como ler e atualizar

- `[x]` Uma caixa marcada indica comportamento implementado no código indicado. A coluna de situação distingue o que chegou à `develop` do que ainda está em revisão. A marca não comprova publicação em produção.
- `[ ]` Uma caixa aberta indica trabalho restante. Quando a entrega é parcial, marcar só a parte demonstrada e manter as demais linhas abertas.
- **Proposta** identifica uma decisão técnica ou de produto ainda ajustável. **Aceite** descreve como reproduzir o resultado antes de encerrar o marco.

Ao concluir uma tarefa, atualizar a caixa e a referência no mesmo PR. Registrar testes executados, limitações, mudanças de API e migrations. Para fechar um marco, demonstrar o cenário de aceite no celular e no desktop, testar os erros e conferir permissões pela API. Consultar [contratos](api.md), [frontend](front.md) e [regras de troca](../context.md/trading.md) para detalhes do sistema atual.

| Marco | Situação | Próxima entrega |
| --- | --- | --- |
| [01 · Acesso](#marco-01) | Parcial. Cadastro, política de senha e [verificação local](https://github.com/EduardoLopes085/PokeBox/pull/13) na develop. Recuperação em `feat/5-password-recovery` | Corrigir o endereço de e-mail e preparar o envio externo |
| [02 · Perfis](#marco-02) | Parcial. Cadastro, perfil público e anúncios já existem | Padronizar município e preferências de visibilidade |
| [03 · Notificações](#marco-03) | Planejado sobre o contador existente | Medir e reduzir as consultas do cabeçalho |
| [04 · Chat](#marco-04) | Planejado. O banco já prevê o contexto de aceite | Definir autorização, histórico e retenção antes de abrir o chat |
| [05 · Reputação](#marco-05) | Parcial. Já existem reservas e confirmação bilateral | Rever desistência e tratar pendências antes de publicar avaliações |
| [06 · Leilões](#marco-06) | Planejado. A troca direta é a base | Modelar prazos, privacidade, concorrência e escolha de vencedor |

**Ordem de trabalho.** Fechar o acesso e a privacidade antes de ampliar a descoberta regional. Implementar eventos recuperáveis antes do chat. Disponibilizar denúncia e revisão antes de abrir conversas ao público. Testar as reservas sob concorrência antes de introduzir leilões. Um fluxo local pode avançar enquanto a escolha do provedor de produção está pendente.

<a id="marco-01"></a>

## [01 · Acesso e segurança nas trocas](https://github.com/EduardoLopes085/PokeBox/milestone/1)

### 1.1 · Cadastro, experiência e senha

- [x] [PR #8](https://github.com/EduardoLopes085/PokeBox/pull/8) · Ajustar a wishlist no celular, as ações das cartas no catálogo e a navegação por teclado. Regressão a conferir na [issue #3](https://github.com/EduardoLopes085/PokeBox/issues/3).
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
- [ ] Reutilizar o aviso no primeiro acesso ao chat por participante, proposta e versão. Ver marco 04.

**Evitar.** O temporizador é uma orientação de interface. Ele não comprova leitura, idade ou identidade. Não coletar CPF, documento, selfie ou comprovante de residência neste MVP. Não conceder selo de identidade verificada.

**Aceite.** Recusar aceite ausente, falso ou desatualizado sem gravar a proposta. Simular envio simultâneo, cancelamento e nova proposta. Conferir no banco que cada proposta válida tem seu próprio aceite.

### 1.3 · [Verificação de e-mail #4](https://github.com/EduardoLopes085/PokeBox/issues/4)

**Primeiro ambiente local.** O backend gera o link e entrega a mensagem à caixa de testes. Usar endereços fictícios. Ninguém precisa cadastrar cartão, comprar domínio ou fornecer senha de SMTP para testar.

- [x] Na branch `feat/4-local-email`, configurar o Mailpit no Compose de desenvolvimento, com interface em [localhost:8025](http://localhost:8025). Usar a API HTTP na rede interna e manter o serviço fora da configuração padrão de produção.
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

**Implementação local em `feat/5-password-recovery`.** O Mailpit entrega as mensagens de ativação, recuperação e alteração com um template comum. O token de recuperação tem tabela e finalidade próprias. Sem a integração local, os botões ficam ocultos e as rotas de alteração e recuperação não são montadas.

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
- [ ] Criar busca paginada de colecionadores e filtros de UF e município no marketplace. Preservar filtros na URL, oferecer “Minha cidade”, limpar filtros e explicar resultados vazios.
- [ ] Integrar média e total de avaliações após o marco 05. Mostrar leilões públicos do anunciante após o marco 06. Manter a participação como interessado privada por padrão.

**Evitar.** Não publicar e-mail, telefone, CEP, endereço ou localização precisa. Não carregar itens privados para escondê-los no navegador. Não inferir proximidade exata de pessoas na mesma cidade.

**Aceite.** Preparar duas contas na mesma cidade, uma em cidade homônima de outra UF e uma desativada. Conferir como visitante, proprietário e terceiro. Ocultar a região e repetir a busca, inclusive pela API. Resultados e totais devem refletir as escolhas de privacidade.

<a id="marco-03"></a>

## [03 · Eventos e notificações](https://github.com/EduardoLopes085/PokeBox/milestone/3)

**Objetivo.** Atualizar os contadores e avisar o destinatário sem exigir recarga. A tela deve continuar correta após perda de conexão, suspensão do celular ou abertura em várias abas.

### 3.1 · Começar pelo resumo

- [ ] Medir quantas requisições e quantos itens o cabeçalho carrega. Definir um contrato de resumo autenticado com propostas recebidas que exigem ação, trocas aguardando a minha confirmação e mensagens não lidas.
- [ ] Consultar contagens no banco por usuário e estado. Revalidar o resumo ao enviar, aceitar, cancelar ou concluir uma negociação. Distinguir uma notificação lida de uma proposta ainda pendente.
- [ ] **Primeira entrega proposta.** Polling a cada 30 segundos com aba visível. Parar em segundo plano ou sem rede, atualizar ao voltar, evitar consultas simultâneas e aumentar o intervalo em falhas. Medir antes de reduzir o intervalo.

### 3.2 · Eventos persistentes e atualização em tempo real

- [ ] Registrar uma decisão técnica comparando polling, SSE e WebSocket. SSE atende avisos unidirecionais. A proposta é reaproveitar uma conexão WebSocket autenticada para notificações e chat. Validar custos, reconexão e suporte da hospedagem.
- [ ] Salvar o evento destinado à conta na mesma transação da mudança de estado. Incluir ID estável, tipo, referência, horário e data de leitura. Publicar somente após a confirmação da transação.
- [ ] Consultar histórico paginado por cursor via REST e marcar leitura de forma idempotente. Ao reconectar, buscar o que faltou e recalcular o resumo. Enquanto a conexão estiver saudável, evitar polling frequente em paralelo.
- [ ] No desktop, mostrar aviso acionável no canto superior direito. No celular, manter o aviso dentro da tela e sem cobrir controles essenciais. Agrupar eventos próximos e deduplicar por ID entre abas.
- [ ] Deixar o som desligado até escolha explícita. Respeitar movimento reduzido e leitura por tecnologia assistiva. Ao recuperar histórico, atualizar a lista silenciosamente.

| Evento | Destinatário | Destino ao abrir |
| --- | --- | --- |
| Proposta recebida | Anunciante | Proposta recebida |
| Proposta aceita ou recusada | Proponente | Troca ou proposta correspondente |
| Confirmação pendente | Participante que ainda não confirmou | Detalhes da troca |
| Nova mensagem | Outro participante | Conversa autorizada, respeitando o aceite |
| Leilão encerrado | Anunciante e interessados elegíveis | Resultado permitido para cada conta |

**Evitar.** Não baixar listas completas em cada intervalo, incluir conteúdo privado em avisos globais, tocar som em todas as abas ou confiar no contador do navegador para autorizar uma ação.

**Aceite.** Abrir A e B, com B em duas abas. A envia uma proposta. B recebe um aviso e o contador muda no próximo ciclo ou evento. Desligar a rede, concluir outra ação e reconectar. Conferir histórico, ausência de duplicatas e contagens iguais às do banco. Encerrar a sessão e verificar que os avisos param.

<a id="marco-04"></a>

## [04 · Chat privado e denúncias](https://github.com/EduardoLopes085/PokeBox/milestone/4)

**Objetivo.** Na [issue #7](https://github.com/EduardoLopes085/PokeBox/issues/7), oferecer uma conversa simples para combinar a negociação. Depende do aceite do marco 01 e da estratégia de entrega do marco 03. Terceiros não podem descobrir nem ler a conversa.

### 4.1 · Entrada e autorização

- [x] Reservar o contexto `CHAT` no enum `SafetyContext`. A existência do enum ainda não disponibiliza mensagens.
- [ ] Vincular uma conversa a uma proposta e aos dois participantes. Identificar o remetente pela sessão e conferir participação, situação da conta e bloqueios ao listar, entrar, ler e enviar.
- [ ] Antes do primeiro acesso de **cada participante**, exigir o aviso de segurança por cinco segundos visíveis e a mesma caixa de leitura e maioridade. Registrar `CHAT` separado de `PROPOSAL`. Cancelar mantém o chat fechado.
- [ ] Conferir no servidor a combinação conta, proposta, contexto e versão antes de liberar o histórico ou os eventos. Em outro aparelho, aceitar o registro já existente. Nova versão exige novo aceite.

### 4.2 · Mensagens e ciclo de vida

- [ ] Persistir texto simples com ID do servidor, proposta, remetente, data e ID de envio do cliente. Repetir um envio após falha deve retornar a mensagem já gravada. Ordenar por data e ID. Paginar mensagens antigas por cursor.
- [ ] Usar WebSocket para eventos em tempo real, REST para recuperar histórico e um marcador de leitura por participante. Enviar a confirmação ao cliente só após gravar.
- [ ] Mostrar “digitando…” como evento efêmero, com expiração automática ao parar de digitar, sair ou perder conexão. Não manter histórico desse indicador.
- [ ] Validar comprimento, conteúdo, frequência e palavrões no servidor. Mostrar orientação antes do envio e permitir corrigir o texto. Testar acentos e palavras legítimas que contêm trechos parecidos.
- [ ] Inserir eventos de sistema sobre aceite e confirmação sem permitir que o usuário os forje. Ao concluir a troca, calcular o arquivamento em **3 horas** a partir do horário do servidor. Depois disso, manter histórico consultável e bloquear novos envios, mesmo em conexões antigas.
- [ ] **Decisão pendente.** Definir o fechamento em caso de recusa, retirada ou cancelamento sem conclusão. Definir por quanto tempo guardar mensagens e evidências de denúncias antes de abrir ao público.

### 4.3 · Bloqueio e denúncia

- [ ] Oferecer “Denunciar” no perfil, chat e troca. Usar formulário curto com motivo, descrição opcional, referência automática ao conteúdo e confirmação de recebimento.
- [ ] Permitir bloqueio imediato de novos contatos. Manter acesso a canais de denúncia e à resolução de uma troca já reservada. Preservar evidência mínima com acesso restrito à moderação.
- [ ] Testar denúncias repetidas, bloqueio durante conversa e mensagens enviadas em paralelo ao arquivamento.

**Evitar.** Não implementar áudio, mídia, anexos, chamadas, status online ou acesso livre ao histórico. Não incluir texto de mensagens no aviso antes do aceite. Não banir automaticamente por palavra detectada.

**Aceite.** A e B aceitam individualmente e conversam. C tenta acessar a mesma proposta e não recebe dados. Reenviar após queda de rede não duplica a mensagem. Simular 2h59 e 3h após a conclusão e conferir a recusa no servidor. Bloquear, denunciar e verificar que a evidência fica restrita.

<a id="marco-05"></a>

## [05 · Confirmações, reputação e moderação](https://github.com/EduardoLopes085/PokeBox/milestone/5)

### 5.1 · Integridade da troca presencial

- [x] Reservar cartas ao aceitar uma oferta. A primeira confirmação registra a ação de uma das partes. A segunda conclui a transferência no banco. Conferir [TradeService](../backend/src/services/TradeService.ts).
- [x] Mostrar as cartas dadas e recebidas antes da confirmação. Manter a conclusão bilateral como registro final da troca.
- [ ] Impedir cancelamento unilateral depois da primeira confirmação em todas as rotas. Antes disso, liberar reservas apenas nas transições permitidas. Testar ações simultâneas e pedidos repetidos.
- [ ] Criar uma fila de pendências para casos de abandono. Enviar lembrete, registrar prazo, permitir resposta e encaminhar à revisão. Definir o prazo antes de automatizar qualquer medida.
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
| Aberto | Interessados elegíveis | Uma unidade anunciada por 24, 48 ou 72 h. Aceitar, editar ou retirar ofertas antes do prazo |
| Em escolha | Anunciante | Congelar propostas. Dar até 24 h após o encerramento para escolher uma oferta válida |
| Em negociação | Dupla selecionada | Reservar as cartas atomicamente e iniciar o fluxo normal da troca |
| Encerrado sem vencedor | Sistema | Encerrar se não houver ofertas ou se o prazo de escolha terminar sem decisão |
| Concluído | Sistema | Finalizar após a segunda confirmação e comunicar o resultado permitido a cada participante |

### 6.2 · Ordem de implementação

- [ ] Adicionar modalidade, datas e estado ao anúncio. Preservar anúncios existentes como diretos. Guardar horários em UTC e usar o relógio do servidor nas escritas, inclusive quando a rotina de encerramento atrasar.
- [ ] Mostrar prazo, contagem regressiva e número de propostas válidas. O anunciante vê as ofertas. Cada interessado só vê a própria. Ocultar cartas e identidades dos concorrentes em APIs, avisos e perfis.
- [ ] **Proposta.** Manter uma oferta ativa por interessado e histórico das revisões. Revalidar disponibilidade e aceite de segurança a cada envio. Definir se uma edição substitui a proposta ou cria uma nova versão antes de definir o contrato.
- [ ] Permitir comparar cartas, quantidades, condição, acabamento e correspondências com a wishlist. A escolha é manual. Não eleger automaticamente pelo maior preço.
- [ ] Revalidar estoque do anunciante e do interessado na escolha. Bloquear os registros em ordem estável e criar no máximo uma troca. Caso uma oferta fique indisponível, permitir outra escolha enquanto houver prazo.
- [ ] **Decisão pendente.** A proposta inicial é manter as demais em espera até a conclusão, encerrá-las ao concluir e liberar reservas se a negociação for desfeita. Definir se será possível escolher novamente dentro da janela restante. Nunca reabrir sem regra explícita.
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
