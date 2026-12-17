import { passwordError } from "./password";

const EMAIL_REGEX =
  /^(?!\.)(?!.*\.\.)([A-Za-z0-9_'+\-.]*)[A-Za-z0-9_+-]@([A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,}$/;

const LIMITS = {
  name: { min: 2, max: 120 },
};

export const emailRules = [
  (v) => (v ? null : "Informe seu e-mail."),
  (v) => (v.trim().length <= 254 ? null : "Use até 254 caracteres no e-mail."),
  (v) => (EMAIL_REGEX.test(v.trim()) ? null : "E-mail inválido."),
];

export const loginRules = {
  email: emailRules,
  
  password: [(v) => (v ? null : "Informe sua senha.")],
};

export const registerRules = {
  name: [
    (v) => (v ? null : "Informe seu nome."),
    (v) => (v.length >= LIMITS.name.min ? null : "Nome muito curto."),
    (v) => (v.length <= LIMITS.name.max ? null : "Nome muito longo."),
  ],
  username: [
    (v) => (v ? null : "Escolha um nome de usuário."),
    (v) =>
      /^[a-z0-9_]{3,20}$/.test(v)
        ? null
        : "Use 3–20 caracteres: letras minúsculas, números ou _.",
  ],
  email: emailRules,
  password: [passwordError],
  confirmPassword: [
    (v) => (v ? null : "Confirme sua senha."),
    (v, all) => (v === all?.password ? null : "As senhas não coincidem."),
  ],
};
