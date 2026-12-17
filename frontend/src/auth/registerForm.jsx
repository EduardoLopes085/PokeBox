import { useState } from "react";
import { ArrowLeft, ChevronDown, LockKeyhole } from "lucide-react";
import { passwordError } from "./password";
import Field from "../components/ui/field";
import { useRegisterForm } from "../hooks/useRegisterForm";
import { UFS } from "../utils/perfil";

function PasswordHint({ values }) {
  const password = values.password ?? "";
  const error = passwordError(password, values);
  const trimmed = password.trim();
  const length = Array.from(trimmed).length;
  const groups = [/\p{Ll}/u, /\p{Lu}/u, /\p{N}/u, /[\p{P}\p{S}]/u].filter(rule => rule.test(trimmed)).length;
  const varied = new Set(trimmed).size >= 8 && (length >= 20 || (length >= 12 && groups >= 3));
  const level = !password ? 0 : error ? 1 : varied ? 3 : 2;
  const hints = [
    "Use pelo menos 8 caracteres. Experimente uma frase.",
    error,
    "Senha aceita. Mais palavras ajudam.",
    "Força estimada da senha: alta.",
  ];
  return (
    <div id="password-hint" className="passwordHint" data-level={level} role="status" aria-label="Força da senha">
      <span aria-hidden="true" />
      {hints[level]}
    </div>
  );
}

export default function RegisterForm({ onSuccess }) {
  const { values, form, step, errors, message, loading, expanded, setExpanded, bind, submit, back } = useRegisterForm(onSuccess);
  const [show, setShow] = useState(false);

  function input(name, label, props) {
    return (
      <Field htmlFor={name} label={label} error={errors[name]}>
        <input {...bind(name)} {...props} />
      </Field>
    );
  }

  return (
    <form className="signup" ref={form} onSubmit={submit} noValidate>
      <div className="step">
        <span aria-live="polite">{step === 1 ? "1 de 2 · Sua conta" : "2 de 2 · Localização"}</span>
        {step === 2 && (
          <button type="button" className="back" disabled={loading} onClick={back}>
            <ArrowLeft size={16} aria-hidden="true" />Voltar
          </button>
        )}
      </div>
      {step === 1 ? (
        <>
          <div className="identity">
            <div>{input("name", "Nome", { autoComplete: "name", placeholder: "Ash Ketchum", required: true, maxLength: 120 })}</div>
            <div>{input("username", "Nome de usuário", { autoComplete: "username", autoCapitalize: "none", placeholder: "ash_ketchum", required: true, maxLength: 20 })}</div>
          </div>
          {input("email", "E-mail", { type: "email", autoComplete: "email", placeholder: "ash@pallet.town", required: true })}
          <Field htmlFor="password" label="Senha" error={errors.password}>
            <div className="field">
              <input {...bind("password")} type={show ? "text" : "password"} autoComplete="new-password"
                aria-describedby={errors.password ? "password-erro" : "password-hint"}
                placeholder="Use uma frase única" required />
              <button type="button" className="eye" aria-pressed={show} aria-label="Mostrar senha" onClick={() => setShow(!show)}>
                {show ? "ocultar" : "mostrar"}
              </button>
            </div>
          </Field>
          {!errors.password && <PasswordHint values={values} />}
          {input("confirmPassword", "Confirmar senha", { type: show ? "text" : "password", autoComplete: "new-password", placeholder: "Repita sua senha", required: true })}
        </>
      ) : (
        <>
          <p>Informe a cidade onde você pretende fazer trocas.</p>
          <div className="row">
            <div>{input("city", "Cidade", { autoComplete: "address-level2", placeholder: "Fortaleza", required: true, maxLength: 100 })}</div>
            <div>
              <Field htmlFor="state" label="UF" error={errors.state}>
                <select {...bind("state")} autoComplete="address-level1" required>
                  <option value="">UF</option>
                  {UFS.map(uf => <option key={uf}>{uf}</option>)}
                </select>
              </Field>
            </div>
          </div>
          <button type="button" className="private-toggle" aria-expanded={expanded} aria-controls={expanded ? "private-fields" : undefined}
            onClick={() => setExpanded(!expanded)}>
            <LockKeyhole size={17} aria-hidden="true" />
            Telefone e endereço (opcionais)
            <ChevronDown size={18} aria-hidden="true" />
          </button>
          <p className="hint">Esses dados são privados. Você também pode preenchê-los depois no perfil.</p>
          {expanded && <div id="private-fields">
            {input("phone", "Telefone com DDD", { type: "tel", autoComplete: "tel-national", placeholder: "(85) 99999-9999" })}
            {input("cep", "CEP", { inputMode: "numeric", autoComplete: "postal-code", placeholder: "00000-000" })}
            <div className="row">
              <div>{input("street", "Rua", { autoComplete: "address-line1", maxLength: 150 })}</div>
              <div>{input("number", "Número", { maxLength: 10 })}</div>
            </div>
            {input("neighborhood", "Bairro", { maxLength: 100 })}
            {input("complement", "Complemento", { autoComplete: "address-line2", maxLength: 100 })}
          </div>}
        </>
      )}
      {message && <div className="msg" role="alert">{message}</div>}
      <button className="go" type="submit" disabled={loading}>
        {loading ? "Criando conta…" : step === 1 ? "Continuar" : "Criar conta"}
      </button>
    </form>
  );
}
