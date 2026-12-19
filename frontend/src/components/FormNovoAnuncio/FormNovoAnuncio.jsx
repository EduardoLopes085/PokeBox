import { useId, useState } from "react";
import s from "../../styles/paginas.module.css";
import ErroCampo from "../ErroCampo/ErroCampo";
import f from "./FormNovoAnuncio.module.css";

export default function FormNovoAnuncio({ disponivel, ocupado, onCriar, erros = {} }) {
  const [anuncio, setAnuncio] = useState({ quantity: 1, description: "" });
  const [horas, setHoras] = useState(0);
  const id = useId();

  function enviar(evento) {
    evento.preventDefault();
    onCriar({
      quantity: horas ? 1 : Number(anuncio.quantity),
      ...(horas ? { auctionHours: horas } : {}),
      ...(anuncio.description.trim() ? { description: anuncio.description.trim() } : {}),
    });
  }

  return (
    <form className={s.form} onSubmit={enviar}>
      <fieldset className={f.modalidade} disabled={ocupado}>
        <legend>Como você quer negociar?</legend>
        <div className={f.opcoes}>
          {[0, 24].map((valor) => (
            <label key={valor}>
              <input type="radio" name={`${id}-modalidade`} checked={Boolean(horas) === Boolean(valor)} onChange={() => setHoras(valor)} />
              {valor ? "Leilão" : "Troca direta"}
            </label>
          ))}
        </div>
      </fieldset>
      {horas > 0 ? (
        <fieldset className={f.modalidade} disabled={ocupado}>
          <legend>Prazo para receber propostas</legend>
          <div className={f.opcoes}>
            {[24, 48, 72].map((valor) => (
              <label key={valor}>
                <input type="radio" name={`${id}-duracao`} checked={horas === valor} onChange={() => setHoras(valor)} />
                {valor} h
              </label>
            ))}
          </div>
          <p>Uma cópia da carta entra no leilão. Depois do prazo, você tem 24 h para escolher uma proposta privada. Após a primeira oferta, o leilão não pode ser cancelado.</p>
          <ErroCampo id={`${id}-prazo`} mensagem={erros.auctionHours} />
        </fieldset>
      ) : <div>
        <label className={s.campo}>
          Quantidade para troca
          <input
            type="number"
            min="1"
            max={disponivel}
            value={anuncio.quantity}
            aria-invalid={Boolean(erros.quantity)}
            aria-describedby={erros.quantity ? `${id}-quantidade` : undefined}
            onChange={(e) => setAnuncio({ ...anuncio, quantity: e.target.value })}
          />
        </label>
        <ErroCampo id={`${id}-quantidade`} mensagem={erros.quantity} />
      </div>}
      <div>
        <label className={s.campo}>
          Descrição (opcional)
          <input
            value={anuncio.description}
            maxLength={500}
            aria-invalid={Boolean(erros.description)}
            aria-describedby={erros.description ? `${id}-descricao` : undefined}
            onChange={(e) => setAnuncio({ ...anuncio, description: e.target.value })}
          />
        </label>
        <ErroCampo id={`${id}-descricao`} mensagem={erros.description} />
      </div>
      <button className={s.botao} type="submit" disabled={ocupado}>
        {horas ? "Publicar leilão" : "Criar anúncio"}
      </button>
    </form>
  );
}
