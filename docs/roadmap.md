# PokeBox · Roadmap de trocas presenciais

O MVP conecta colecionadores adultos da mesma região. Cada pessoa pode encontrar cartas, propor uma troca, conversar sobre a proposta e confirmar o recebimento presencial. A negociação envolve cartas da coleção. O valor de mercado serve como referência.

Os marcos abaixo descrevem o trabalho planejado. Cada entrega deve demonstrar o cenário de aceite no celular e no desktop e incluir testes das regras afetadas. A ordem segue as dependências entre funcionalidades.

## [01 · Acesso e segurança nas trocas](https://github.com/EduardoLopes085/PokeBox/milestone/1)

- Antes de enviar cada proposta, exigir uma única caixa desmarcada que reúna a declaração de 18 anos ou mais e a leitura do aviso. Liberar o botão após cinco segundos de aviso visível e com a caixa marcada. Pausar a contagem em aba oculta e reiniciar ao reabrir. Registrar conta, proposta, data do banco e versão do aviso na mesma transação da oferta. Orientar encontros em local público, em horário movimentado, e conferência das cartas antes de confirmar. Tratar recusa e contas existentes.
- Remover o vídeo de login e cadastro. Reorganizar os formulários, preservar o retorno à página de origem e oferecer mensagens de erro por campo.
- Implementar [política de senha](https://github.com/EduardoLopes085/PokeBox/issues/6), [verificação de e-mail](https://github.com/EduardoLopes085/PokeBox/issues/4) e [recuperação de acesso](https://github.com/EduardoLopes085/PokeBox/issues/5). Planejar a transição das contas pendentes antes de exigir confirmação de e-mail para negociar.

**Aceite do marco.** Uma conta nova e uma antiga conseguem concluir o fluxo de segurança, recuperar acesso e iniciar uma negociação. Cancelar o aviso interrompe a ação. A autodeclaração não concede selo de identidade verificada. CPF, documentos e verificação de identidade ficam fora do MVP.

## [02 · Perfis e descoberta por cidade](https://github.com/EduardoLopes085/PokeBox/milestone/2)

- Padronizar cidade e UF por município. Manter cidade e UF obrigatórias no cadastro e permitir que usuários antigos completem o perfil antes de negociar. Telefone, CEP e endereço são opcionais. Preservar privacidade do endereço e do CEP.
- Evoluir `/u/:username` com avatar, biografia, data de entrada, coleção pública, cartas disponíveis e total de trocas concluídas. Acrescentar avaliações e leilões à medida que os respectivos marcos forem entregues.
- Filtrar anúncios e colecionadores por cidade ou estado. Permitir controlar visibilidade e descoberta regional. A participação como interessado em um leilão fica privada por padrão.

**Aceite do marco.** Um visitante encontra usuários que optaram por aparecer na cidade selecionada. Itens privados, localização oculta e contas desativadas permanecem protegidos inclusive em filtros e contagens.

## [03 · Eventos e notificações](https://github.com/EduardoLopes085/PokeBox/milestone/3)

- Substituir a leitura de listas completas no cabeçalho por um resumo de pendências. Preservar a distinção entre propostas em espera, mensagens não lidas e trocas aguardando confirmação.
- Persistir notificações junto às mudanças de estado. Usar REST para histórico e recuperação por cursor, conexão WebSocket autenticada para avisos e polling adaptativo quando a conexão cair. Registrar a decisão técnica antes da implementação.
- Exibir avisos acionáveis no canto superior direito, com som opcional inicialmente desligado. Agrupar eventos próximos, deduplicar entre abas e evitar som ao recuperar o histórico.

**Aceite do marco.** Em duas contas abertas, uma proposta atualiza o contador do destinatário sem recarregar. Após uma desconexão, o resumo converge com o banco e os eventos não aparecem em duplicidade.

## [04 · Chat privado e denúncias](https://github.com/EduardoLopes085/PokeBox/milestone/4)

- Entregar a [conversa por proposta](https://github.com/EduardoLopes085/PokeBox/issues/7) entre anunciante e proponente pelo WebSocket do marco 03. Somente texto, histórico paginado, não lidas e balão de digitação efêmero. Excluir mídia, áudio e presença online do escopo.
- No primeiro acesso de cada participante ao chat da proposta, reutilizar o aviso com a mesma declaração e a espera de cinco segundos antes de liberar o histórico ou o envio. Registrar o aceite com contexto `CHAT`, separado de `PROPOSAL`. Reabrir em outro dispositivo dispensa novo aceite da mesma versão. Cancelar mantém a conversa fechada.
- Validar tamanho, frequência e linguagem no servidor. Mostrar feedback antes do envio e oferecer bloqueio e denúncia pelo chat, perfil e troca. Registrar motivo, descrição e referência ao conteúdo para análise restrita.
- Exibir eventos da negociação no chat. Três horas após a conclusão, mover a conversa para o histórico e impedir novos envios no servidor. Definir retenção e acesso às evidências antes da abertura pública.

**Aceite do marco.** Dois participantes conversam e recuperam mensagens após reconexão. Terceiros não acessam o histórico. Uma pessoa bloqueada não envia mensagens. Testar o instante anterior e posterior ao arquivamento.

## [05 · Confirmações, reputação e moderação](https://github.com/EduardoLopes085/PokeBox/milestone/5)

- Manter reserva no aceite e transferência atômica na segunda confirmação. Impedir cancelamento unilateral após a primeira confirmação. Encaminhar pendências abandonadas para revisão, com lembretes e registro da decisão.
- Permitir uma avaliação de uma a cinco estrelas por participante e troca concluída. Publicar média e quantidade no perfil. Oferecer denúncia de avaliações.
- Analisar denúncias de assédio, fraude, spam e abandono recorrente. Prever advertência, restrições temporárias progressivas e banimento definitivo após análise de reincidência ou gravidade. Registrar justificativa e permitir revisão. Contagem de denúncias ou recusa de uma proposta isolada não gera punição automática.

**Aceite do marco.** Confirmação e cancelamento concorrentes preservam o estoque. A moderação consegue tratar reservas pendentes e aplicar uma medida revisável. Terceiros e participantes de trocas incompletas não podem avaliar.

## [06 · Leilões de trocas](https://github.com/EduardoLopes085/PokeBox/milestone/6)

- Manter troca direta para anúncios existentes. Oferecer [leilão](https://github.com/EduardoLopes085/PokeBox/issues/2) de uma unidade por 24, 48 ou 72 horas, com prazo controlado pelo servidor, contador público e propostas privadas.
- Permitir alterações enquanto o leilão estiver aberto. Após o prazo, dar ao anunciante até 24 horas para escolher manualmente uma proposta. Destacar cartas da wishlist ao comparar ofertas.
- Revalidar disponibilidade e reservar somente no aceite. Encerrar sem vencedor se faltar proposta ou decisão. Definir o destino das propostas restantes ao concluir ou desfazer a troca.

**Aceite do marco.** Dois interessados disputam uma carta sem expor suas ofertas. O servidor recusa propostas tardias e aceita no máximo um vencedor. Validar prazos, falta de estoque e concorrência com trocas diretas.

## Critérios para abertura pública

Antes de disponibilizar encontros e chat ao público, revisar privacidade, regras de idade, moderação, canal de denúncia, retenção e termos de uso. Validar os fluxos completos com banco real, duas contas, interrupções de conexão e acessibilidade por teclado. A verificação documental é uma decisão posterior ao MVP.
