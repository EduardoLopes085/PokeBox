# Continuidade do desenvolvimento

**Referência de 18/12/2026.** Este documento registra o contexto necessário para continuar o PokeBox em outra sessão, conta ou instalação do Codex. A fonte de verdade para comportamento executável é o código da branch em uso. Confirme o estado das branches e dos PRs antes de alterar arquivos.

## 1. Produto e escopo

PokeBox é um marketplace de troca presencial de cartas Pokémon TCG para colecionadores adultos. Nasceu como um projeto em equipe do curso Geração Tech e continua sendo desenvolvido por Eduardo Lopes no fork [EduardoLopes085/PokeBox](https://github.com/EduardoLopes085/PokeBox). A referência de preço da TCGdex ajuda a comparar cartas. O produto permite troca de exemplares físicos, sem pagamento integrado, transporte ou verificação de entrega.

A prioridade é a experiência de negociar entre pessoas da mesma região, com consistência de estoque, privacidade, segurança de contas e uso simples no celular.

## 2. Leia primeiro

| Arquivo | Para que serve |
| --- | --- |
| `AGENTS.md` (quando presente na instalação local) | Regras de trabalho, commits, PRs e revisão. O arquivo anterior era excluído localmente do Git. A seção 7 deste guia registra as regras para a nova conta. |
| [Roadmap](../docs/roadmap.md) | Sequência de entregas, dependências, milestones e critérios de aceite. |
| [Issue #21](https://github.com/EduardoLopes085/PokeBox/issues/21) | Próxima implementação de baixo esforço, avisos visuais e sonoros. |
| [Regras de negociação](trading.md) | Estoque, reserva, revisões, leilões e chat. |
| [Cliente React](frontend.md) | Navegação, sessão, componentes e consultas. |
| [API e identidade](api.md) | Contratos, controle de acesso e fluxo do servidor. |
| [Dados](data.md) | Prisma, PostgreSQL, catálogo e migrations. |
| [Ambientes](operations.md) | Desenvolvimento local, deploy e testes. |
| [Índice do código](source-map.md) | Localização de arquivos por funcionalidade. |

Leia as seções relevantes para a tarefa e confira os arquivos correspondentes. O README principal é a apresentação de portfólio. O [guia técnico](../README-TECNICO.md) preserva a documentação original do projeto, com alguns registros históricos da entrega acadêmica.

## 3. Estado da entrega

| Referência | Situação verificada em 18/12/2026 |
| --- | --- |
| `origin/develop` (`96c6351`) | PR #19 integrado. Inclui contrapropostas, leilões, conversa por proposta, contadores e proteção contra desistência após primeira confirmação. |
| `origin/main` (`c29008f`) | Merge do PR #18. Ainda anterior à entrega de negociações do PR #19. |
| [PR #19](https://github.com/EduardoLopes085/PokeBox/pull/19) | Integrado à develop. |
| [PR #20](https://github.com/EduardoLopes085/PokeBox/pull/20) | Aberto para develop. README de portfólio, roadmap priorizado e atualização deste contexto. Branch docs/portfolio-roadmap. |
| [Issue #21](https://github.com/EduardoLopes085/PokeBox/issues/21) | Aberta. Milestone 03, P1, tamanho P. A funcionalidade ainda precisa ser implementada. |

A última validação completa do PR #19 registrou 1.212 testes backend em 91 suítes (97,61% de cobertura de linhas) e 572 testes frontend em 74 suítes (84,14% das linhas), além de typecheck, build, lint e fluxo real em duas sessões do Brave com larguras de 1240 e 390 px. Migrations foram verificadas em PostgreSQL descartável; uma simulação preservou 107 ofertas e 126 aceites. Esses são resultados históricos locais, sujeitos a regressões nas próximas alterações. A validação das novas funções no Render/Vercel/Neon ainda está pendente.

## 4. Decisões de produto consolidadas

- **Identidade e segurança presencial.** Cadastro exige cidade e UF. Telefone, CEP e endereço são opcionais e privados. CPF, biometria e documentos ficam para uma etapa futura. Senha mínima de oito caracteres e demais validações atuais do código. Verificação e recuperação por e-mail funcionam localmente via Mailpit. Antes de abrir o chat em produção, configurar entrega externa real.
- **Aviso de segurança.** Exibir em todo envio de oferta ou contraproposta e no primeiro acesso de cada participante ao chat daquela proposta. Uma única caixa confirma maioridade de 18 anos e leitura. Botão liberado após cinco segundos visíveis, com progresso animado. Registrar versão e data no banco. Orientar encontros em locais públicos, movimentados, e cuidado com dados pessoais. O registro é uma declaração.
- **Negociações.** A primeira revisão é do interessado. Em anúncios diretos o destinatário aceita, recusa ou contrapropõe, e o autor retira. Histórico privado e imutável. Anunciante só pode pedir quantidades de itens já oferecidos ou cópias publicadas pelo interessado em anúncios diretos. Reservar no aceite, exigir a revisão vigente e transferir apenas após duas confirmações. A primeira confirmação impede desistência unilateral.
- **Leilão.** Duração de 24, 48 ou 72 horas e uma unidade anunciada. Ofertas privadas em cartas. Interessados revisam ou retiram durante a janela aberta. Anunciante escolhe em até 24 horas após o encerramento. Encerramento antecipado pelo anunciante fica indisponível após a primeira oferta. Escolha única, sem reabrir se a troca for desfeita.
- **Chat.** Texto privado por proposta, sem mídia, sem áudio e sem status online. Mostrar digitação temporária. Filtro de palavras ofensivas, limites de frequência e tamanho, idempotência, leitura, bloqueio e denúncia. O acesso exige aceite separado. Arquivar em três horas após concluir a troca e imediatamente após recusa ou cancelamento. Chat anterior à proposta está planejado.
- **Notificações.** O usuário quer avisos no canto superior direito, atualização dinâmica e som opcional. Primeiro usar as contagens existentes e depois desenvolver eventos persistentes. Som depende de opção explícita.
- **Perfis e moderação.** Buscar colecionadores por cidade/UF, mostrar informações públicas e trocas, criar reputação e avaliações. Denúncias pelo chat, troca e perfil. Aplicar punições progressivas após análise, com registro e possibilidade de contestação. Prazos de reserva, extensão bilateral, abandono e painel de moderação permanecem no roadmap.

## 5. Próxima tarefa — issue #21

**Objetivo.** Implementar avisos visuais e sonoros com a infraestrutura existente, mantendo a interface e os contratos atuais.

Pontos de entrada reais:

| Arquivo | Papel |
| --- | --- |
| [header.jsx](../frontend/src/components/header/header.jsx) | MinhaAreaLogada já chama os dois hooks de contagem. Propostas agrega pendências de oferta e mensagens; Trocas tem indicador próprio. |
| [usePendencias.js](../frontend/src/hooks/usePendencias.js) | Consulta GET /offers/me/summary, a cada 30 s em primeiro plano, 90 s em falha. Retorna ofertas, trocas e abas pertinentes. Evento pendencias:mudou pede atualização. |
| [useChatUnread.js](../frontend/src/hooks/useChatUnread.js) | Store compartilhada em WeakMap por sessão, GET /chat/unread a cada 45 s, resultado total e byOffer, onRead atualiza. |
| [ToastProvider.jsx](../frontend/src/components/ToastProvider/ToastProvider.jsx) | Toasts existentes com durações, fechamento, regiões ARIA e ação opcional. API toast.info(mensagem, { acao: { rotulo, onClick } }). |
| [CSS dos toasts](../frontend/src/components/ToastProvider/ToastProvider.module.css) | Layout, animação e estados dos avisos. Conferir posição e adaptação móvel antes de alterar. |
| [AuthService](../frontend/src/auth/authService.js) | Identidade da sessão, armazenamento e invalidação. |
| [tradingSummary.ts](../backend/src/services/tradingSummary.ts) | Agregação autorizada de pendências por conta, revisão e lado, sem listas completas. |
| [Rotas de chat](../backend/src/chat/routes.ts) | GET /chat/unread retorna contagem agregada e por oferta. |
| [Testes de pendências](../frontend/src/hooks/usePendencias.test.jsx) | Cenários de recarga, sessão, mudança de rota e contagens. |
| [Testes do ToastProvider](../frontend/src/components/ToastProvider/ToastProvider.test.jsx) | Interação e feedback do aviso. |

A proposta de implementação é reutilizar resultados bem-sucedidos dessas consultas e os toasts existentes. Montar a coordenação uma única vez por sessão autenticada. Verificar se há consumidores duplicados e preservar a consulta compartilhada. Uma primeira consulta bem-sucedida deve apenas estabelecer uma referência. O valor inicial de zero, reset de sessão, falha de rede e respostas fora de ordem não devem ser tratados como novas ocorrências. O hook de pendências hoje devolve valores padrão em determinados estados, então exponha ou preserve a informação de consulta bem-sucedida ao criar a detecção.

Para deduplicação entre abas, avaliar BroadcastChannel ou evento storage com estado por conta e expiração, evitando persistir tokens, mensagens e outros dados privados. Essa fase trabalha com aumentos líquidos das contagens. Ela pode perder eventos quando uma pendência é resolvida e outra chega no mesmo intervalo. Usar mensagens genéricas como “Você tem novas propostas para revisar” e ações para a aba correta. Mensagem não lida pode estar associada a uma troca, portanto não encaminhar sempre ao filtro PROPOSED. O som deve ser curto, desligado por padrão e ativado por interação explícita. Tratar falhas de reprodução sem quebrar o aviso visual.

Testar primeira carga, aumento/redução, conta A → B, logout, duas abas, rede interrompida, recuperação, desmontagem, rota privada e movimento reduzido. Validar no navegador em desktop e mobile. Sem necessidade de nova tabela para a primeira fase. A central persistente de notificações será uma próxima entrega com IDs de evento, destinatário, leitura e transação.

## 6. Identidade visual e preferências de desenvolvimento

- Manter a identidade do PokeBox, verde escuro de feltro, dourado como acento, texto creme e tipografia já definida em [global.css](../frontend/src/styles/global.css). Reutilizar componentes, tokens e espaçamentos existentes.
- A experiência escolhida para chat é a conversa junto das cartas e ações da proposta, com termos recolhíveis no celular. Evitar uma caixa de entrada separada nesta etapa.
- Eduardo prefere telas modernas, bem finalizadas, com animações suaves e consistência em desktop/mobile. Respeitar prefers-reduced-motion, acessibilidade e mensagem de erro acionável.
- A reformulação ampla do menu/header foi adiada porque o resultado no mobile ficou estranho. Melhorias pontuais de notificações cabem no roadmap.
- Usar Impeccable para UI/UX (a skill está em [.agents/skills/impeccable/SKILL.md](../.agents/skills/impeccable/SKILL.md)). As outras skills instaladas anteriormente em diretórios de usuário podem precisar de nova instalação na conta empresarial. Verificar disponibilidade local antes de usar. As principais são security-best-practices, security-threat-model, prisma-cli, prisma-client-api e ferramentas Trail of Bits para análise estática e dependências. Aplicar de acordo com a tarefa e evitar atualizações automáticas de ferramentas sem necessidade.

## 7. Fluxo de trabalho e economia de tokens

1. Ler AGENTS.md, verificar `git status -sb`, confirmar origin e a base remota. A branch de integração é develop. Criar branch específica para a issue a partir de origin/develop atualizada, preservando alterações locais de Eduardo. Se PR #20 estiver aberto, este documento estará dentro da branch de documentação até integração.
2. Usar rg para localizar as implementações necessárias e testes existentes. Consultar apenas as partes pertinentes deste contexto e do roadmap. Evitar reabrir arquivos extensos sem mudança e ler logs completos de rotina.
3. Desenvolver uma unidade coerente, validar com testes direcionados e depois com as verificações relevantes. Em tarefas que mexem em segurança, estoque ou migrations, testar o fluxo de integração e concorrência.
4. A autorização permanente cobre commits das alterações do agente, push ao fork e abertura/atualização de PR para develop quando maduro. Usar o template em português e explicar motivação, funcionamento, riscos, contratos, migrations, testes e pendências. Vincular issue e milestone. Merge e deploy manual são decisões de Eduardo.
5. Eduardo acompanha a CI/CD do GitHub. Consultar a execução remota apenas quando solicitado. Acompanhar resultados locais e relatar falhas de forma objetiva.
6. Atualizar roadmap, contratos, contexto e issues na medida em que uma entrega mudar o comportamento correspondente. Distinguir código implementado, merge em develop, publicação em main e validação do ambiente publicado.

A conta empresarial pode ter ferramentas, credenciais e skills diferentes. Não depender da memória da conta anterior, de diretórios temporários ou de sessões de navegador. Usar a documentação versionada, confirmar identidade do GitHub e permissões antes de operações remotas. Segredos devem permanecer no gerenciador de secrets ou nos arquivos locais ignorados pelo Git.

## 8. Comandos úteis

Na raiz, a configuração local existente usa Docker Compose e Mailpit. Em PowerShell, os scripts de Jest com NODE_OPTIONS em sintaxe de shell POSIX podem precisar de invocação direta.

```powershell
# Frontend
Set-Location frontend
npm run lint
npm test -- --maxWorkers=2
npm run build
```

```powershell
# Backend, partindo da raiz
Set-Location backend
npm run db:generate
npm run typecheck
npm run build
node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand
```

A integração recria o schema. Usar um PostgreSQL isolado com banco terminado em _test e DATABASE_URL e PRISMA_DATABASE_URL apontando explicitamente para ele. Consultar [globalSetup.ts](../backend/test/integration/support/globalSetup.ts) e [config de cobertura](../backend/jest.coverage.config.js). Executar `node --experimental-vm-modules node_modules/jest/bin/jest.js --config jest.coverage.config.js --coverage --runInBand` nesse ambiente. Nunca usar a URL de produção nesses testes.

## 9. Como retomar com uma nova sessão

Mensagem sugerida para iniciar a próxima tarefa, depois de integrar o PR de documentação:

> Leia context.md/continuidade.md e AGENTS.md, se disponível. Consulte o roadmap e a issue #21 no meu fork EduardoLopes085/PokeBox. Confirme a develop atual, implemente os avisos visuais e sonoros com segurança, baixo esforço e a identidade do PokeBox. Use Impeccable, reaproveite os componentes existentes, teste e abra um PR para develop. Eu acompanho a CI/CD do GitHub.

