import { z } from 'zod';
import { passwordError } from './password.rule.js';

import { updateUserSchema, usernameRule } from './user.schema.js';

const profile = updateUserSchema.shape;
const emailRule = z.string().trim().max(254, 'email inválido').toLowerCase().pipe(z.email('email inválido'));
export const forgotPasswordSchema = z.object({ email: emailRule });
export const UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
  'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
] as const;

export const registerSchema = z.object({
  username: usernameRule,
  city: z.string().trim().min(2, 'Informe sua cidade').max(100).regex(/\p{L}/u, 'Informe sua cidade'),
  state: z.string().trim().toUpperCase().pipe(z.enum(UFS, { error: 'Selecione uma UF válida' })),
  phone: profile.phone,
  cep: profile.cep,
  street: profile.street,
  number: profile.number,
  complement: profile.complement,
  neighborhood: profile.neighborhood,
  name: z.string().trim().min(2, 'name: mínimo 2 caracteres').max(120),
  email: emailRule,
  password: z.string(),
}).superRefine((fields, ctx) => {
  const message = passwordError(fields.password, fields);
  if (message) ctx.addIssue({ code: 'custom', path: ['password'], message });
});

export const loginSchema = z.object({
  email: emailRule,
  password: z.string().min(1, 'password é obrigatório'),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export type LoginInput = z.infer<typeof loginSchema>;
