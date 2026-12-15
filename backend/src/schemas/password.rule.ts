export function passwordError(password: string, { username, email }: { username: string; email: string }) {
  if (!password) return 'Informe sua senha.';
  if (new TextEncoder().encode(password).length > 72) return 'Máximo de 72 bytes. Acentos e emojis podem ocupar mais de um byte.';
  const key = password.trim().toLowerCase();
  if (Array.from(password.trim()).length < 15) return 'Use pelo menos 15 caracteres.';
  if ([username, email, email.split('@')[0]].some(value => key === value.trim().toLowerCase())) {
    return 'Escolha uma senha diferente do usuário e do e-mail.';
  }
  const compact = key.replace(/\s/g, '');
  if (/^(.+)\1+$/u.test(compact) ||
      /^(?:senha|password|qwerty|pokebox|pokemon|1234567890|abcdefghij)[\d!@#$%]*$/.test(compact) ||
      'abcdefghijklmnopqrstuvwxyz'.includes(compact) || '012345678901234567890123456789'.includes(compact)) {
    return 'Evite sequências previsíveis e repetições. Experimente uma frase.';
  }
  return null;
}
