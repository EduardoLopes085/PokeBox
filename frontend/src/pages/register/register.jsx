import { useLocation, useNavigate } from "react-router-dom";
import AuthLayout from "../../auth/authLayout";
import RegisterForm from "../../auth/registerForm";

export default function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <AuthLayout
      mode="register"
      title="Crie sua conta"
      subtitle="Seu nome e usuário aparecem no perfil público."
      footerText="Já tem conta?"
      footerLinkTo="/login"
      footerLinkLabel="Entrar"
    >
      <RegisterForm onSuccess={() => navigate(location.state?.de ?? "/", { replace: true })} />
    </AuthLayout>
  );
}
