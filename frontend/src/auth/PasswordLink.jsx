import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { passwordOptions } from "../api/auth";

export default function PasswordLink({ change = false, className }) {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    let active = true;
    passwordOptions().then(value => { if (active) setEnabled(value); }).catch(() => {});
    return () => { active = false; };
  }, []);
  return enabled && (
    <Link className={className} to={change ? "/alterar-senha" : "/esqueci-senha"}>
      {change ? "Alterar senha" : "Esqueci minha senha"}
    </Link>
  );
}
