import useAvailability from "./useAvailability";
import { Link } from "react-router-dom";
import { passwordOptions } from "../api/auth";

export default function PasswordLink({ change = false, className }) {
  const { status } = useAvailability(passwordOptions);
  return status === "enabled" && (
    <Link className={className} to={change ? "/alterar-senha" : "/esqueci-senha"}>
      {change ? "Alterar senha" : "Esqueci minha senha"}
    </Link>
  );
}
