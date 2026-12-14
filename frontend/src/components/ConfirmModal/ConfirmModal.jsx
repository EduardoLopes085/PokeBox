import { useLayoutEffect, useId, useRef } from "react";
import styles from "./ConfirmModal.module.css";

export default function ConfirmModal({
  aberto,
  className = "",
  ilustracao,
  titulo,
  mensagem,
  textoConfirmar = "Confirmar",
  textoCancelar = "Cancelar",
  perigo = false,
  ocupado = false,
  confirmarDesativado = false,
  focarTitulo = false,
  onConfirmar,
  onCancelar,
  children,
}) {
  const ref = useRef(null);
  const tituloRef = useRef(null);
  const cancelarRef = useRef(null);
  const idTitulo = useId();
  const idMensagem = useId();

  useLayoutEffect(() => {
    if (!aberto) return;
    const dialog = ref.current;
    dialog.showModal();
    if (focarTitulo) {
      tituloRef.current.focus({ preventScroll: true });
      dialog.scrollTop = 0;
    } else {
      cancelarRef.current.focus();
    }
    // Fechar antes da desmontagem permite ao navegador devolver o foco ao acionador.
    return () => dialog.close();
  }, [aberto, focarTitulo]);

  function cancelarPeloTeclado(evento) {
    evento.preventDefault();
    if (!ocupado) onCancelar();
  }

  return (
    <dialog
      ref={ref}
      className={`${styles.modal} ${className}`}
      aria-labelledby={idTitulo}
      aria-describedby={mensagem ? idMensagem : undefined}
      onCancel={cancelarPeloTeclado}
    >
      {ilustracao}
      <h2 ref={tituloRef} tabIndex={focarTitulo ? -1 : undefined} id={idTitulo} className={styles.titulo}>
        {titulo}
      </h2>
      {mensagem && (
        <p id={idMensagem} className={styles.mensagem}>
          {mensagem}
        </p>
      )}
      {children && <div className={styles.extra}>{children}</div>}
      <div className={styles.acoes}>
        <button ref={cancelarRef} type="button" className={styles.cancelar} onClick={onCancelar} disabled={ocupado}>
          {textoCancelar}
        </button>
        {onConfirmar && (
          <button
            type="button"
            className={perigo ? styles.perigo : styles.confirmar}
            onClick={onConfirmar}
            disabled={ocupado || confirmarDesativado}
          >
            {ocupado ? "Aguarde..." : textoConfirmar}
          </button>
        )}
      </div>
    </dialog>
  );
}
