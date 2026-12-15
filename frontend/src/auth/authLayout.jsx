import { Link, useLocation } from "react-router-dom";
import Logo from "../components/Logo/Logo";
import AuthShowcase from "./AuthShowcase";
import "../styles/login.css";

export default function AuthLayout({ mode, title, subtitle, footerText, footerLinkTo, footerLinkLabel, children }) {
  const location = useLocation();

  return (
    <main className="login-page">
      <section className="formPane" aria-labelledby="auth-title">
        <div className="formBody">
          <Link to="/" className="brand" aria-label="PokeBox, página inicial">
            <Logo variante="simbolo" tamanho={46} decorativa />
            <span>Poke<b>Box</b></span>
          </Link>
          <h1 id="auth-title">{title}</h1>
          <p>{subtitle}</p>
          {children}
          <div className="foot">
            {footerText} <Link to={footerLinkTo} state={location.state}>{footerLinkLabel}</Link>
          </div>
        </div>
      </section>
      <AuthShowcase mode={mode} />
    </main>
  );
}
