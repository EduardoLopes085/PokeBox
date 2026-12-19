import { Link } from "react-router-dom";
import { ArrowDownLeft, ArrowRightLeft, ArrowUpRight, ShieldCheck, UserRound } from "lucide-react";
import { acceptTrade, cancelTrade, rejectTrade } from "../../api/trades";
import { useAcao } from "../../hooks/useAcao";
import { useConfirmacao } from "../../hooks/useConfirmacao";
import { avisarQuePendenciasMudaram } from "../../hooks/usePendencias";
import {
  STATUS_TROCA,
  confirmacoesDaTroca,
  descreverCartas,
  formatarData,
  proximoPassoTroca,
} from "../../utils/rotulos";
import TradeEmblem from "../TradeSafetyDialog/TradeEmblem";
import dialog from "../TradeSafetyDialog/TradeSafetyDialog.module.css";
import OfferChat from "../OfferChat/OfferChat";
import Aviso from "../Aviso/Aviso";
import LadoNegociacao from "../LadoNegociacao/LadoNegociacao";
import s from "../../styles/cartaoNegociacao.module.css";

export default function CartaoTroca({ troca, souDonoDoAnuncio, onMudou, unread, onRead }) {
  const acao = useAcao();
  const { pedir } = useConfirmacao();
  const parceiro = souDonoDoAnuncio ? troca.proposer : troca.recipient;
  const eu = souDonoDoAnuncio ? troca.recipient : troca.proposer;
  const dou = troca.items.filter((item) => item.from === eu.username);
  const recebo = troca.items.filter((item) => item.to === eu.username);
  const emAndamento = troca.status === "PROPOSED";
  const { euConfirmei, parceiroConfirmou } = confirmacoesDaTroca(troca, souDonoDoAnuncio);
  const podeDesistir = emAndamento && !euConfirmei && !parceiroConfirmou;
  const podeConfirmar = emAndamento && !euConfirmei;

  async function agir(fn, mensagem) {
    const { ok } = await acao.executar(() => fn(troca.id), mensagem);
    if (!ok) return;
    avisarQuePendenciasMudaram();
    onMudou();
  }

  async function confirmarRecebimento() {
    const confirmou = await pedir({
      titulo: "Confirmar que recebeu as cartas?",
      className: dialog.dialog,
      ilustracao: <TradeEmblem><ArrowRightLeft /></TradeEmblem>,
      children: (
        <ul className={dialog.tips}>
          <li><ArrowUpRight aria-hidden="true" /><span>Você dá <strong>{descreverCartas(dou)}</strong></span></li>
          <li><ArrowDownLeft aria-hidden="true" /><span>Você recebe <strong>{descreverCartas(recebo)}</strong></span></li>
        </ul>
      ),
      mensagem: `A primeira confirmação impede o cancelamento. Quando você e @${parceiro.username} confirmarem, as cartas mudam de dono e não dá para desfazer.`,
      textoConfirmar: "Confirmar recebimento",
      textoCancelar: "Voltar",
    });
    if (!confirmou) return;
    const mensagem = parceiroConfirmou
      ? "Troca concluída: as cartas mudaram de dono."
      : `Recebimento confirmado. Aguardando @${parceiro.username} confirmar.`;
    agir(acceptTrade, mensagem);
  }

  async function recusar() {
    const confirmou = await pedir({
      titulo: "Recusar a troca?",
      mensagem: "As cartas reservadas voltam a ficar disponíveis e ninguém recebe nada.",
      textoConfirmar: "Recusar troca",
      textoCancelar: "Voltar",
      perigo: true,
    });
    if (confirmou) agir(rejectTrade, "Troca recusada. A reserva foi liberada.");
  }

  async function cancelar() {
    const confirmou = await pedir({
      titulo: "Cancelar a troca?",
      mensagem: "As cartas reservadas voltam a ficar disponíveis e ninguém recebe nada.",
      textoConfirmar: "Cancelar troca",
      textoCancelar: "Voltar",
      perigo: true,
    });
    if (confirmou) agir(cancelTrade, "Troca cancelada. A reserva foi liberada.");
  }

  return (
    <article className={s.cartao} data-pendente={podeConfirmar} data-cy="cartao-troca">
      <header className={s.cabecalho}>
        <span className={s.avatar}><UserRound size={20} aria-hidden="true" /></span>
        <div className={s.identidade}>
          <h2><Link to={`/u/${parceiro.username}`}>Troca com @{parceiro.username}</Link></h2>
          <p className={s.detalhes}>
            Criada em <time dateTime={troca.createdAt}>{formatarData(troca.createdAt)}</time>
            {troca.completedAt && <> · finalizada em <time dateTime={troca.completedAt}>{formatarData(troca.completedAt)}</time></>}
          </p>
        </div>
        <span className={s.status} data-status={troca.status}>{STATUS_TROCA[troca.status]}</span>
      </header>

      <div className={s.comparacao}>
        <LadoNegociacao titulo="Você dá" itens={dou} />
        <ArrowRightLeft className={s.setas} size={18} aria-hidden="true" />
        <LadoNegociacao titulo="Você recebe" itens={recebo} />
      </div>

      <Aviso erro={acao.erro} />

      {podeConfirmar && (
        <aside className={s.seguranca}>
          <ShieldCheck size={22} aria-hidden="true" />
          <div>
            <strong>Antes de confirmar</strong>
            <p>Marque a troca em local público, em horário movimentado. Confira as cartas antes de confirmar o recebimento.</p>
          </div>
        </aside>
      )}

      {emAndamento && !podeDesistir && <p className={s.detalhes}>Após a primeira confirmação, a troca não pode mais ser cancelada.</p>}
      {troca.offerId && (
        <OfferChat outgoing={dou} incoming={recebo}
          offer={{
            id: troca.offerId,
            proposer: troca.proposer,
            listing: { owner: troca.recipient, card: (souDonoDoAnuncio ? dou : recebo)[0]?.card },
            status: "ACCEPTED",
            tradeId: troca.id,
            tradeStatus: troca.status,
          }}
          unread={unread}
          onRead={onRead}
        />
      )}

      <footer className={s.rodape}>
        <p className={`${s.contexto} ${s.proximoPasso}`}>
          {proximoPassoTroca({ status: troca.status, euConfirmei, parceiroConfirmou, parceiro: parceiro.username })}
        </p>
        <div className={s.acoes}>
          {souDonoDoAnuncio && podeDesistir && (
            <button type="button" className={s.perigo} disabled={acao.ocupado} onClick={recusar}>
              Recusar troca
            </button>
          )}
          {!souDonoDoAnuncio && podeDesistir && (
            <button type="button" className={s.perigo} disabled={acao.ocupado} onClick={cancelar}>
              Cancelar troca
            </button>
          )}
          {podeConfirmar && (
            <button type="button" className={s.primaria} disabled={acao.ocupado} onClick={confirmarRecebimento}>
              Confirmar recebimento
            </button>
          )}
        </div>
      </footer>
    </article>
  );
}
