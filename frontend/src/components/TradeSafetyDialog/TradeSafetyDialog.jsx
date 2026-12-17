import { useEffect, useState } from "react";
import { Check, Clock3, Layers, LockKeyhole, MapPin, Send, ShieldAlert, ShieldCheck } from "lucide-react";
import ConfirmModal from "../ConfirmModal/ConfirmModal";
import TradeEmblem from "./TradeEmblem";
import styles from "./TradeSafetyDialog.module.css";

const READING_MS = 5000;

function useReadingTimer() {
  const [seconds, setSeconds] = useState(READING_MS / 1000);
  const [paused, setPaused] = useState(document.hidden);

  useEffect(() => {
    let remaining = READING_MS;
    let started = performance.now();
    let timeout;

    function tick() {
      const now = performance.now();
      remaining = Math.max(0, remaining - (now - started));
      started = now;
      setSeconds(Math.ceil(remaining / 1000));
      if (remaining > 0 && !document.hidden) {
        timeout = setTimeout(tick, remaining % 1000 || 1000);
      }
    }

    function visibilityChanged() {
      clearTimeout(timeout);
      setPaused(document.hidden);
      if (!document.hidden) started = performance.now();
      tick();
    }

    if (!document.hidden) timeout = setTimeout(tick, 1000);
    document.addEventListener("visibilitychange", visibilityChanged);
    return () => {
      clearTimeout(timeout);
      document.removeEventListener("visibilitychange", visibilityChanged);
    };
  }, []);

  return { seconds, paused };
}

export default function TradeSafetyDialog({ onConfirm, onCancel, confirmLabel = "Confirmar e enviar" }) {
  const [checked, setChecked] = useState(false);

  const { seconds, paused } = useReadingTimer();
  const ready = checked && seconds === 0;

  function confirm() {
    if (ready) onConfirm({ confirmed: true, version: 1 });
  }

  return (
    <ConfirmModal
      aberto
      focarTitulo
      className={styles.dialog}
      ilustracao={<TradeEmblem>{checked ? <ShieldCheck /> : <ShieldAlert />}</TradeEmblem>}
      titulo="Antes de negociar"
      mensagem="O PokeBox é exclusivo para pessoas com 18 anos ou mais. Encontros com desconhecidos envolvem riscos de golpes e furtos."
      textoConfirmar={
        <span className={styles.action}>
          <span className={styles.label} style={{ visibility: seconds ? "hidden" : "visible" }}>
            <Send size={17} aria-hidden="true" />{confirmLabel}
          </span>
          {seconds > 0 && (
            <>
              <span
                aria-hidden="true"
                className={styles.fill}
                style={{ animationDuration: `${READING_MS}ms`, animationPlayState: paused ? "paused" : "running" }}
              />
              <span className={styles.countdown}>
                <Clock3 size={17} aria-hidden="true" />Aguarde {seconds} s
              </span>
            </>
          )}
        </span>
      }
      textoCancelar="Voltar"
      confirmarDesativado={!ready}
      onConfirmar={confirm}
      onCancelar={onCancel}
    >
      <ul className={styles.tips}>
        <li><MapPin aria-hidden="true" /><span><strong>Escolha um local público</strong>, em horário movimentado. Se possível, vá acompanhado.</span></li>
        <li><LockKeyhole aria-hidden="true" /><span>Evite compartilhar <strong>seu endereço residencial ou documentos.</strong></span></li>
        <li><Layers aria-hidden="true" /><span><strong>Confira as cartas pessoalmente</strong> antes de confirmar o recebimento.</span></li>
      </ul>
      <label className={styles.agreement}>
        <input type="checkbox" checked={checked} onChange={(event) => setChecked(event.target.checked)} />
        <Check size={16} strokeWidth={3} aria-hidden="true" />
        <span>Tenho 18 anos ou mais e li as orientações de segurança.</span>
      </label>
      <span className={styles.status} role="status">
        {seconds === 0 && (checked ? `${confirmLabel} disponível.` : "Marque a declaração para continuar.")}
      </span>
    </ConfirmModal>
  );
}
