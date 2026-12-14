import { useState } from "react";
import ConfirmModal from "../ConfirmModal/ConfirmModal";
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
      titulo="Antes de negociar"
      mensagem="O PokeBox é exclusivo para pessoas com 18 anos ou mais. Encontros com desconhecidos envolvem riscos de golpes e furtos."
      textoConfirmar="Confirmar e enviar"
      textoCancelar="Voltar"
      confirmarDesativado={!checked}
      onConfirmar={confirm}
      onCancelar={onCancel}
    >
      <ul className={styles.tips}>
        <li>Escolha um local público, em horário movimentado. Se possível, vá acompanhado.</li>
        <li>Evite compartilhar seu endereço residencial ou documentos.</li>
        <li>Confira as cartas pessoalmente antes de confirmar o recebimento.</li>
      </ul>
      <label className={styles.agreement}>
        <input type="checkbox" checked={checked} onChange={(event) => setChecked(event.target.checked)} />
        Tenho 18 anos ou mais e li as orientações de segurança.
      </label>
    </ConfirmModal>
  );
}
