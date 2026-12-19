import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRightLeft, History, Store, UserRound } from "lucide-react";
import { counterOffer, updateOfferStatus } from "../../api/offers";
import { useAcao } from "../../hooks/useAcao";
import { avisarQuePendenciasMudaram } from "../../hooks/usePendencias";
import { useConfirmacao } from "../../hooks/useConfirmacao";
import { useToast } from "../../hooks/useToast";
import { useFaseLeilao } from "../../utils/leilao";
import { STATUS_NEGOCIACAO, formatarData, proximoPassoOferta } from "../../utils/rotulos";
import Aviso from "../Aviso/Aviso";
import LadoNegociacao from "../LadoNegociacao/LadoNegociacao";
import OfferChat from "../OfferChat/OfferChat";
import PrazoLeilao from "../PrazoLeilao/PrazoLeilao";
import Contraproposta from "./Contraproposta";
import Historico from "./Historico";
import { descricao, lados } from "./revisoes";
import s from "../../styles/cartaoNegociacao.module.css";
import n from "./negociacao.module.css";

function rotuloDoStatus({ tradeId, tradeStatus, onHold, status }, responder) {
  if (tradeStatus === "ACCEPTED") return { chave: "ACCEPTED", texto: "Troca concluída" };
  if (tradeStatus === "REJECTED" || tradeStatus === "CANCELED") return { chave: "UNDONE", texto: "Troca desfeita" };
  if (tradeId) return { chave: "TRADE", texto: "Virou troca" };
  if (onHold && status === "PROPOSED") return { chave: "ON_HOLD", texto: "Em espera" };
  if (status === "PROPOSED") return { chave: status, texto: responder ? "Sua vez" : "Aguardando" };
  return { chave: status, texto: STATUS_NEGOCIACAO[status] };
}

function instrucao(oferta, fase, recebida, minhaVez, parceiro) {
  const { listing, proposer, status, cancelReason, onHold } = oferta;
  if (status === "PROPOSED" && !onHold) {
    if (fase === "aberto") return recebida ? "Você poderá escolher uma oferta ao fim do leilão." : "Você pode editar ou retirar sua oferta até o fim do leilão.";
    if (fase === "escolha") return recebida ? "Escolha uma oferta para reservar as cartas." : "Ofertas encerradas. Aguardando a escolha do anunciante.";
    if (fase === "encerrado") return "Prazo encerrado.";
    if (minhaVez) return "Confira as cartas antes de responder.";
    return `Aguardando @${parceiro.username} responder.`;
  }
  if (status === "PROPOSED" && onHold && listing.status === "ACTIVE" && oferta.quantity <= listing.quantity) {
    return "Uma carta oferecida ficou indisponível. Aguarde a liberação ou revise os itens com a outra pessoa.";
  }
  if (cancelReason === "PROPOSER" && oferta.authorSide === "OWNER") {
    return recebida ? "Você retirou a contraproposta." : `@${parceiro.username} retirou a contraproposta.`;
  }
  return proximoPassoOferta({
    status, recebida, virouTroca: Boolean(oferta.tradeId), statusDaTroca: oferta.tradeStatus,
    emEspera: onHold, statusDoAnuncio: listing.status, cancelReason,
    dono: listing.owner.username, proponente: proposer.username,
  });
}

function resumo(itens) {
  return itens.map((i) => `${i.quantity}× ${i.card.name} (${descricao(i)})`).join(", ");
}

export default function CartaoOferta({ oferta, recebida, atualizando, onMudou, unread, onRead }) {
  const acao = useAcao();
  const toast = useToast();
  const navigate = useNavigate();
  const { pedir } = useConfirmacao();
  const [editando, setEditando] = useState(null);
  const [historico, setHistorico] = useState(false);
  const botaoEditar = useRef(null);
  const { listing, revision = 1, tradeStatus, onHold } = oferta;
  const fase = useFaseLeilao(listing);
  const aberta = oferta.status === "PROPOSED";
  const parceiro = recebida ? oferta.proposer : listing.owner;
  const [dou, recebo] = lados(oferta, recebida);
  const minhaVez = (oferta.authorSide === "OWNER") !== recebida;
  const responder = aberta && minhaVez && (!fase || fase === "escolha");
  const retirar = aberta && !minhaVez && (!fase || fase === "aberto");
  const revisar = listing.status !== "IN_TRADE" && listing.status !== "PAUSED" && (fase ? retirar : responder);
  const emEdicao = revisar && editando === revision;
  const ocupado = acao.ocupado || atualizando;
  const selo = rotuloDoStatus(oferta, responder);
  const aba = recebida ? "recebidas" : "enviadas";
  const linkDaTroca = `/trocas?aba=${aba}${tradeStatus ? `&status=${tradeStatus}` : ""}`;

  async function executar(fn, mensagem, aceitar = false) {
    const { ok, erro } = await acao.executar(fn, mensagem);
    if (!ok && erro.status !== 409) return;
    if (!ok) toast.aviso("A negociação mudou. Confira a versão atual antes de responder.");
    setEditando(null);
    avisarQuePendenciasMudaram();
    if (ok && aceitar) navigate(`/trocas?aba=${aba}&status=PROPOSED`);
    else onMudou();
  }

  async function decidir(status) {
    const aceitar = status === "ACCEPTED";
    const recusar = status === "REJECTED";
    const cancelar = status === "CANCELED";
    const verbo = aceitar ? "Aceitar" : recusar ? "Recusar" : "Cancelar";
    const confirmou = await pedir({
      titulo: cancelar ? `Cancelar sua oferta para @${parceiro.username}?` : `${verbo} a oferta de @${parceiro.username}?`,
      mensagem: aceitar
        ? "Aceitar cria a troca na hora e reserva as cartas dos dois lados. Depois, cada um confirma quando receber as cartas."
        : "A negociação será encerrada. Não dá para reabrir depois.",
      children: aceitar && (
        <div className={n.resumo}>
          <p><strong>Você dá </strong>{resumo(dou)}</p>
          <p><strong>Você recebe </strong>{resumo(recebo)}</p>
        </div>
      ),
      textoConfirmar: `${verbo} oferta`,
      textoCancelar: "Voltar",
      perigo: !aceitar,
    });
    if (!confirmou) return;
    const mensagem = aceitar ? "Oferta aceita: a troca foi criada e as cartas estão reservadas." : recusar ? "Oferta recusada." : "Oferta cancelada.";
    executar(() => updateOfferStatus(oferta.id, status, oferta.revision), mensagem, aceitar);
  }

  function acoes(fecharChat) {
    return (
      <div className={s.acoes}>
        {responder && !fase && (
          <button type="button" className={n.recusar} disabled={ocupado} onClick={() => { fecharChat?.(); decidir("REJECTED"); }}>Recusar</button>
        )}
        {retirar && (
          <button type="button" className={n.recusar} disabled={ocupado} onClick={() => { fecharChat?.(); decidir("CANCELED"); }}>Cancelar oferta</button>
        )}
        {revisar && (
          <button type="button" ref={fecharChat ? undefined : botaoEditar} className={n.secundaria} disabled={ocupado} onClick={() => { fecharChat?.(); setEditando(revision); }}>
            {fase ? "Editar oferta" : "Fazer contraproposta"}
          </button>
        )}
        {responder && (
          <button type="button" className={s.primaria} disabled={ocupado || onHold} onClick={() => { fecharChat?.(); decidir("ACCEPTED"); }}>Aceitar</button>
        )}
        {oferta.tradeId && <Link className={s.primaria} to={linkDaTroca} onClick={fecharChat}>Ver troca</Link>}
      </div>
    );
  }

  return (
    <article className={s.cartao} data-cy="cartao-oferta">
      <header className={s.cabecalho}>
        <span className={s.avatar}><UserRound size={20} aria-hidden="true" /></span>
        <div className={s.identidade}>
          <h2><Link to={`/u/${parceiro.username}`}>{revision > 1 ? "Com" : recebida ? "De" : "Para"} @{parceiro.username}</Link></h2>
          <span className={s.detalhes}>
            {revision > 1 && `Versão ${revision} · `}Iniciada em <time dateTime={oferta.createdAt}>{formatarData(oferta.createdAt)}</time>
          </span>
        </div>
        <span className={s.status} data-status={selo.chave}>{selo.texto}</span>
      </header>
      {fase && <PrazoLeilao anuncio={listing} />}
      <div className={s.comparacao}>
        <LadoNegociacao titulo="Você dá" itens={dou} />
        <ArrowRightLeft className={s.setas} size={18} aria-hidden="true" />
        <LadoNegociacao titulo="Você recebe" itens={recebo} />
      </div>
      {oferta.message && <blockquote className={s.mensagem}>{minhaVez ? `@${parceiro.username}` : "Você"} · “{oferta.message}”</blockquote>}
      <div className={n.ferramentas}>
        <Link className={s.anuncio} to={`/marketplace/${listing.id}`}><Store size={16} aria-hidden="true" /> Ver anúncio</Link>
        {revision > 1 && (
          <button className={s.anuncio} type="button" aria-expanded={historico} onClick={() => setHistorico(!historico)}>
            <History size={16} aria-hidden="true" />{historico ? "Fechar histórico" : "Ver histórico"}
          </button>
        )}
        <OfferChat outgoing={dou} incoming={recebo} actions={emEdicao ? undefined : acoes} label={selo.texto} offer={oferta} unread={unread} onRead={onRead} />
      </div>
      {historico && <Historico oferta={oferta} anunciante={recebida} onMudou={onMudou} />}
      {emEdicao ? (
        <Contraproposta oferta={oferta} anunciante={recebida} ocupado={ocupado} erro={acao.erro}
          aoFechar={() => { setEditando(null); requestAnimationFrame(() => botaoEditar.current?.focus()); }}
          aoEnviar={(dados) => executar(() => counterOffer(oferta.id, dados), fase ? "Oferta atualizada." : "Contraproposta enviada.")}
        />
      ) : (
        <>
          <Aviso erro={acao.erro} />
          <footer className={s.rodape}>
            <p className={s.contexto}>{instrucao(oferta, fase, recebida, minhaVez, parceiro)}</p>
            {acoes()}
          </footer>
        </>
      )}
    </article>
  );
}
