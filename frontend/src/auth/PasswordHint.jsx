import { passwordError } from "./password";

export default function PasswordHint({ values }) {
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
