import { Timer } from "lucide-react";
import { useFaseLeilao, useSegundosRestantes } from "../../utils/leilao";
import s from "./PrazoLeilao.module.css";

const ETAPA = {
  aberto: "Leilão aberto",
  escolha: "Leilão em escolha",
  emTroca: "Leilão em negociação",
  encerrado: "Leilão encerrado",
};

const data = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

function contagem(total) {
  return [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60]
    .map((valor) => String(valor).padStart(2, "0")).join(":");
}

export default function PrazoLeilao({ anuncio, compacto = false }) {
  const fase = useFaseLeilao(anuncio);
  const prazo = fase === "aberto" ? anuncio.auctionEndsAt : fase === "escolha" ? anuncio.auctionDecisionEndsAt : null;
  const segundos = useSegundosRestantes(prazo);
  if (!fase) return null;

  const total = anuncio.auctionBidCount;
  return (
    <div className={s.prazo} data-compacto={compacto} data-urgente={prazo && segundos < 3600}>
      <div className={s.linha}>
        <Timer size={16} aria-hidden="true" />
        <strong>{ETAPA[fase]}</strong>
        {prazo && <time dateTime={prazo} role="timer" title={data.format(new Date(prazo))}>{contagem(segundos)}</time>}
      </div>
      {!compacto && prazo && (
        <p>
          {fase === "aberto" ? "Propostas até " : "Escolha até "}{data.format(new Date(prazo))}
          {Number.isInteger(total) && ` · ${total} ${total === 1 ? "proposta" : "propostas"}`}
        </p>
      )}
    </div>
  );
}
