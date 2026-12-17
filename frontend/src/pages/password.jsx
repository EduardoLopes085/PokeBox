import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { changePassword, forgotPassword, passwordOptions, resetPassword, sessaoRevogada } from "../api/auth";
import { emailRules } from "../auth/rules";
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
  const { hash } = useLocation();
  const [status, setStatus] = useState("loading");
  useEffect(() => {
    if (status !== "loading") return;
    let active = true;
    passwordOptions()
      .then(enabled => { if (active) setStatus(enabled ? "enabled" : "disabled"); })
      .catch(() => { if (active) setStatus("error"); });
    return () => { active = false; };
  }, [status]);

  if (status === "enabled") return <PasswordForm key={hash} mode={mode} token={hash.slice(1)} />;
  const loading = status === "loading";
  const failed = status === "error";
  return (
    <AuthLayout title={loading ? "Verificando disponibilidade…" : failed ? "Falha na conexão" : "Recurso indisponível"}
      subtitle={loading ? "Aguarde um instante." : failed ? "Confira sua conexão e tente novamente." : "A alteração e a recuperação de senha estão desativadas neste ambiente."}
      footerText="" footerLinkTo={mode === "change" ? "/perfil" : "/login"}
      footerLinkLabel={mode === "change" ? "Voltar ao meu perfil" : "Voltar ao login"}>
      {failed && <button className="go" type="button" onClick={() => setStatus("loading")}>Tentar novamente</button>}
    </AuthLayout>
  );
}

function PasswordForm({ mode, token }) {
  const auth = useAuthService();
  const navigate = useNavigate();
  const active = useRef(false);
  useLayoutEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);
  const [done, setDone] = useState(false);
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
    if (mode === "forgot") {
      for (const rule of emailRules) {
        const reason = rule(values.email.trim());
        if (reason) return fail("email", reason);
      }
    } else {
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
      const session = auth.acompanharSessao();
      if (change) await changePassword(values.currentPassword, values.newPassword);
      else await resetPassword(token, values.newPassword);
      if (!active.current) return;
      if (!change && session.autenticada && session.atual()) {
        const revoked = await sessaoRevogada();
        if (!active.current) return;
        if (!revoked) return setDone(true);
      }
      if (!session.atual()) return setDone(true);
      if (change || session.autenticada) auth.logout({ voluntaria: true });
      if (!change) navigate("/login", { replace: true, state: { passwordChanged: true } });
    } catch (err) {
      if (!active.current) return;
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

  if (done) return (
    <AuthLayout title="Senha alterada" subtitle="Use a nova senha no próximo acesso à conta alterada."
      footerText="" footerLinkTo="/" footerLinkLabel="Voltar ao início" />
  );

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
