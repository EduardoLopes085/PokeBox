import { useId } from "react";

import ErroCampo from "../ErroCampo/ErroCampo";
import styles from "./BlocoDados.module.css";

// Um grupo de campos com título (ex.: "Informações pessoais").
// Fora da edição mostra "rótulo → valor"; na edição, um input por campo.
export default function BlocoDados({
  titulo,
  campos,
  valores,
  editando,
  onAlterar,
  erros = {},
  focarPrimeiro = false, // põe o foco no 1º campo ao entrar na edição
}) {
  const id = useId();

  return (
    <section className={styles.bloco} aria-labelledby={`${id}-titulo`}>
      <h3 id={`${id}-titulo`} className={styles.titulo}>
        {titulo}
      </h3>

      {editando ? (
        <div className={styles.formulario}>
          {campos.map((campo, indice) => {
            const idCampo = `${id}-${campo.chave}`;
            const valor = valores[campo.chave] ?? "";
            const erro = erros?.[campo.chave];
            const idErro = `${idCampo}-erro`;
            const propsEntrada = {
              id: idCampo,
              "aria-invalid": Boolean(erro),
              "aria-describedby": erro ? idErro : undefined,
              className: styles.entrada,
              value: campo.mascara ? campo.mascara(valor) : valor,
              readOnly: campo.somenteLeitura,
              autoFocus: focarPrimeiro && indice === 0,
              onChange: (evento) =>
                onAlterar(campo.chave, campo.mascara ? campo.mascara(evento.target.value) : evento.target.value),
            };

            return (
              <div
                key={campo.chave}
                className={
                  campo.tipo === "textarea" ? styles.campoLargo : styles.campo
                }
              >
                {campo.tipo === "checkbox" ? (
                  <>
                    <label className={styles.opcao} htmlFor={idCampo}>
                      <input
                        id={idCampo}
                        type="checkbox"
                        checked={Boolean(valor)}
                        aria-invalid={Boolean(erro)}
                        aria-describedby={erro ? idErro : undefined}
                        onChange={(evento) => onAlterar(campo.chave, evento.target.checked)}
                      />
                      {campo.rotulo}
                    </label>
                    {campo.ajuda && <p className={styles.ajuda}>{campo.ajuda}</p>}
                  </>
                ) : (
                  <>
                    <label htmlFor={idCampo} className={styles.rotulo}>
                      {campo.rotulo}
                    </label>
                    {campo.tipo === "textarea" ? (
                      <textarea rows={3} {...propsEntrada} />
                    ) : campo.tipo === "select" ? (
                      <select {...propsEntrada}>
                        <option value="">Selecione</option>
                        {campo.opcoes.map((opcao) => (
                          <option key={opcao} value={opcao}>
                            {opcao}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={campo.tipo ?? "text"}
                        inputMode={campo.inputMode}
                        required={campo.obrigatorio}
                        {...propsEntrada}
                      />
                    )}
                  </>
                )}

                <ErroCampo id={idErro} mensagem={erro} />
              </div>
            );
          })}
        </div>
      ) : (
        <dl className={styles.lista}>
          {campos.map((campo) => {
            const valor = valores[campo.chave];
            const exibicao = campo.tipo === "checkbox" ? (valor ? "Ativada" : "Desativada") : valor;

            return (
              <div key={campo.chave} className={styles.linha}>
                <dt>{campo.rotulo}</dt>
                <dd>
                  {(campo.mascara && valor ? campo.mascara(valor) : exibicao) || (
                    <span className={styles.vazio}>Não informado</span>
                  )}
                </dd>
              </div>
            );
          })}
        </dl>
      )}
    </section>
  );
}
