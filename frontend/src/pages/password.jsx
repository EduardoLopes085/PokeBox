import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { changePassword, forgotPassword, resetPassword } from "../api/auth";
import AuthLayout from "../auth/authLayout";
import PasswordHint from "../auth/PasswordHint";
import { passwordError } from "../auth/password";
import { useAuthService } from "../auth/useAuthService";
import Field from "../components/ui/field";

const screens = {
  forgot: ["Recupere sua conta", "Informe o e-mail que você usou no cadastro para receber um link de recuperação.", "Enviar link"],
  sent: ["Confira seu e-mail", "Se houver uma conta disponível, você receberá um link válido por 15 minutos. Confira também a pasta de spam."],
  reset: ["Crie uma nova senha", "Ao salvar, suas sessões serão encerradas em todos os dispositivos.", "Salvar nova senha"],
  change: ["Altere sua senha", "Confirme a senha atual. Depois de salvar, entre de novo em todos os dispositivos.", "Alterar senha"],
  invalid: ["Link indisponível", "O link expirou, foi substituído ou já foi usado. Solicite outro para continuar."],
};

export default function PasswordPage({ mode }) {
  const auth = useAuthService();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const token = hash.slice(1);
  const [sent, setSent] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState({});
  const [show, setShow] = useState(false);
  const [password, setPassword] = useState("");
  const expired = mode === "reset" && (invalid || !/^[a-f0-9]{64}$/.test(token));
  const [title, subtitle, action] = screens[expired ? "invalid" : sent ? "sent" : mode];
  const change = mode === "change";

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    function fail(field, message) {
      setError({ field, message });
      form.elements.namedItem(field)?.focus();
    }
    if (mode !== "forgot") {
      const reason = passwordError(values.newPassword);
      if (reason) return fail("newPassword", reason);
      if (values.newPassword !== values.confirmPassword) return fail("confirmPassword", "As senhas não coincidem.");
    }
    setBusy(true);
    setError({});
    try {
      if (mode === "forgot") {
        await forgotPassword(values.email.trim());
        setSent(true);
        return;
      }
      if (change) await changePassword(values.currentPassword, values.newPassword);
      else await resetPassword(token, values.newPassword);
      auth.logout({ voluntaria: true });
      if (!change) navigate("/login", { replace: true, state: { passwordChanged: true } });
    } catch (err) {
      if (mode === "reset" && err.status === 400) setInvalid(true);
      else if (err.status === 403 && change) fail("currentPassword", "Senha atual incorreta.");
      else if (err.status === 422) fail("newPassword", err.message);
      else if (err.status === 400 && mode === "forgot") fail("email", "Confira o endereço de e-mail.");
      else setError({ message: err.status === 429 ? "Muitas tentativas. Tente mais tarde." : "Não foi possível concluir agora. Tente novamente." });
    } finally {
      setBusy(false);
    }
  }

  function field(name, label, autoComplete) {
    const message = error.field === name ? error.message : undefined;
    const hint = name === "newPassword" && !message;
    return (
      <Field htmlFor={name} label={label} error={message}>
        <div className="field">
          <input id={name} name={name} required autoComplete={autoComplete}
            type={name === "email" ? "email" : show && name !== "currentPassword" ? "text" : "password"}
            aria-invalid={!!message} aria-describedby={message ? name + "-erro" : hint ? "password-hint" : undefined}
            onChange={event => {
              if (name === "newPassword") setPassword(event.target.value);
              setError({});
            }} />
          {name === "newPassword" && (
            <button type="button" className="eye" aria-pressed={show} aria-label="Mostrar nova senha e confirmação" onClick={() => setShow(!show)}>
              {show ? "ocultar" : "mostrar"}
            </button>
          )}
        </div>
        {hint && <PasswordHint values={{ password }} />}
      </Field>
    );
  }

  return (
    <AuthLayout title={title} subtitle={subtitle} footerText=""
      footerLinkTo={change ? "/perfil" : "/login"} footerLinkLabel={change ? "Voltar ao meu perfil" : "Voltar ao login"}>
      {expired && <Link className="go" to="/esqueci-senha" replace>Solicitar novo link</Link>}
      {sent && <button type="button" className="go" onClick={() => setSent(false)}>Usar outro e-mail</button>}
      {action && (
        <form onSubmit={submit}>
          {mode === "forgot" ? field("email", "E-mail", "email") : (
            <>
              {change && field("currentPassword", "Senha atual", "current-password")}
              {field("newPassword", "Nova senha", "new-password")}
              {field("confirmPassword", "Confirmar nova senha", "new-password")}
            </>
          )}
          {!error.field && error.message && <div className="msg" role="alert">{error.message}</div>}
          <button type="submit" className="go" disabled={busy}>{busy ? "Aguarde…" : action}</button>
        </form>
      )}
    </AuthLayout>
  );
}
