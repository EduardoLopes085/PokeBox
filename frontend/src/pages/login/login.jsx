import { useLocation, useNavigate } from "react-router-dom";
import AuthLayout from "../../auth/authLayout";
import LoginForm from "../../auth/loginForm";

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <AuthLayout
      title="Que bom te ver!"
      subtitle="Entre para acessar sua coleção e suas trocas."
      footerText="Ainda não tem conta?"
      footerLinkTo="/register"
      footerLinkLabel="Criar conta"
    >
      <LoginForm onSuccess={() => navigate(location.state?.de ?? "/", { replace: true })} />
    </AuthLayout>
  );
}
