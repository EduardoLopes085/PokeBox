import { useState } from "react";
import { Check, Layers, LockKeyhole, MapPin, Send, ShieldAlert, ShieldCheck } from "lucide-react";
import ConfirmModal from "../ConfirmModal/ConfirmModal";
import TradeEmblem from "./TradeEmblem";
import styles from "./TradeSafetyDialog.module.css";

export default function TradeSafetyDialog({ onConfirm, onCancel }) {
  const [checked, setChecked] = useState(false);

  function confirm() {
    if (checked) onConfirm({ confirmed: true, version: 1 });
  }

  return (
    <ConfirmModal
      aberto
      focarTitulo
      className={styles.dialog}
      ilustracao={<TradeEmblem>{checked ? <ShieldCheck /> : <ShieldAlert />}</TradeEmblem>}
      titulo="Antes de negociar"
      mensagem="O PokeBox é exclusivo para pessoas com 18 anos ou mais. Encontros com desconhecidos envolvem riscos de golpes e furtos."
      textoConfirmar={<><Send size={17} aria-hidden="true" />Confirmar e enviar</>}
      textoCancelar="Voltar"
      confirmarDesativado={!checked}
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
    </ConfirmModal>
  );
}
