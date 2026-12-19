import { listOfferRevisions } from "../../api/offers";
import { useCarregar } from "../../hooks/useCarregar";
import { STATUS_NEGOCIACAO } from "../../utils/rotulos";
import Aviso from "../Aviso/Aviso";
import { descricao, diferencas } from "./revisoes";
import s from "./negociacao.module.css";

const dataHora = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" });

export function Mudancas({ itens }) {
  return (
    <ul className={s.mudancas}>
      {itens.map(({ lado, item, de, para }, i) => (
        <li key={i}>
          <span>{lado}</span>
          <strong data-removida={para === 0}>
            {de > 0 && <><del>{de}×</del> para </>}{para > 0 ? `${para}×` : "removida"}
          </strong>
          <span>{item.card.name} <small>{descricao(item)}</small></span>
        </li>
      ))}
    </ul>
  );
}

export default function Historico({ oferta, anunciante, onMudou }) {
  const { dados, erro, carregando, recarregar } = useCarregar(() => listOfferRevisions(oferta.id), oferta.revision);
  if (carregando) return <p role="status">Carregando histórico…</p>;
  if (erro) return <div><Aviso erro={erro} /><button type="button" className={s.secundaria} onClick={recarregar}>Tentar de novo</button></div>;
  const revisoes = [...dados].sort((a, b) => a.revision - b.revision);
  return (
    <section className={s.painel} aria-label="Histórico da proposta">
      {revisoes.at(-1)?.revision > oferta.revision && (
        <button type="button" className={s.secundaria} onClick={onMudou}>Atualizar para a versão mais recente</button>
      )}
      <ol className={s.historico}>
        {revisoes.map((versao, indice) => {
          const autor = versao.authorSide === "OWNER" ? oferta.listing.owner : oferta.proposer;
          const minha = (versao.authorSide === "OWNER") === anunciante;
          return (
            <li key={versao.revision}>
              <div className={s.linha}>
                <strong>Versão {versao.revision} · {minha ? "Você" : `@${autor.username}`}</strong>
                <time dateTime={versao.createdAt}>{dataHora.format(new Date(versao.createdAt))}</time>
                {versao.revision === oferta.revision && <b>{oferta.status === "PROPOSED" ? "Atual" : STATUS_NEGOCIACAO[oferta.status]}</b>}
              </div>
              <Mudancas itens={diferencas(revisoes[indice - 1], versao, anunciante)} />
              {versao.message && <blockquote>“{versao.message}”</blockquote>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
