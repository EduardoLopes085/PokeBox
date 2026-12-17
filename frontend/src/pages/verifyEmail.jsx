import { useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { resendVerification, verificationOptions, verifyEmail } from "../api/auth";
import useAvailability from "../auth/useAvailability";
import AuthLayout from "../auth/authLayout";
import { useSession } from "../auth/useSession";

const copy = {
  loading: ["Verificando disponibilidade…", "Aguarde um instante."],
  disabled: ["Confirmação indisponível", "A confirmação de e-mail está desativada neste ambiente."],
  error: ["Falha na conexão", "Confira sua conexão e tente novamente."],
  conflict: ["Solicitação indisponível", "Confira a situação da conta no perfil e procure a mensagem mais recente no seu e-mail."],
  pending: ["Confirme seu e-mail", "Peça um link para o endereço cadastrado na sua conta."],
  sent: ["Confira seu e-mail", "Enviamos um link que vale por 24 horas. Abra a mensagem do PokeBox e confirme seu endereço."],
  failed: ["Sua conta foi criada", "O envio do link falhou. Você pode tentar de novo agora ou pelo perfil."],
  confirm: ["Confirme seu e-mail", "Confirme que você criou a conta associada ao endereço que recebeu este link."],
  invalid: ["Link indisponível", "Este link expirou, já foi usado ou foi substituído. Confira o e-mail mais recente ou solicite outro pelo perfil."],
  verified: ["E-mail confirmado", "Tudo certo! A conta associada ao link foi ativada."],
};

export default function VerifyEmailPage() {
  const location = useLocation();
  const { status, retry } = useAvailability(verificationOptions);
  return <Verification key={location.key} availability={status} retry={retry} />;
}

function Verification({ availability, retry }) {
  const active = useRef(false);
  useLayoutEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);
  const { hash, state } = useLocation();
  const navigate = useNavigate();
  const session = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const status = availability !== "enabled" ? availability : hash ? "confirm" : state?.delivery ?? "pending";
  const [title, subtitle] = copy[status] ?? copy.pending;
  const confirm = status === "confirm";
  const resend = session && ["pending", "sent", "failed"].includes(status);

  async function submit() {
    if (busy) return;
    setBusy(true);
    setError("");
    function show(delivery) {
      if (!active.current) return;
      navigate("/confirmar-email", { replace: true, state: { delivery, de: state?.de } });
    }
    try {
      if (confirm) await verifyEmail(hash.slice(1));
      else await resendVerification();
      show(confirm ? "verified" : "sent");
    } catch (err) {
      if (confirm && err.status === 400) show("invalid");
      else if (err.status === 409) show("conflict");
      else if (err.status === 429) setError("Aguarde pelo menos um minuto antes de tentar novamente. Há um limite de tentativas por hora.");
      else setError("Não foi possível concluir agora. Tente novamente em instantes.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title={title} subtitle={subtitle}
      footerText={session ? "Sua conta" : "Já tem uma conta?"}
      footerLinkTo={session ? (state?.de ?? "/perfil") : "/login"}
      footerLinkLabel={session ? "Continuar" : "Entrar"}>
      {status === "error" && <button className="go" type="button" onClick={retry}>Tentar novamente</button>}
      {(confirm || resend) && (
        <button className="go" onClick={submit} disabled={busy}>
          {busy ? "Aguarde…" : confirm ? "Confirmar meu e-mail" : status === "pending" ? "Enviar link" : "Reenviar link"}
        </button>
      )}
      {error && <p className="msg" role="alert">{error}</p>}
    </AuthLayout>
  );
}
