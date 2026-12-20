import { z } from 'zod';
import { paginationQuery } from './pagination.schema.js';

export const UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
  'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
] as const;

export const searchCollectorsQuerySchema = z.object({
  q: z.string().trim().min(1).max(50).regex(/^[^\0]+$/, 'Texto de busca inválido'),
  ...paginationQuery,
});

export const usernameRule = z
  .string()
  .regex(/^[a-z0-9_]{3,20}$/, 'username: 3 a 20 caracteres, apenas a-z, 0-9 e _');

const optionalText = (max: number) => z.string().trim().max(max).nullable();

export const updateUserSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    phone: z
      .string()
      .trim()
      .regex(/^\d{10,11}$/, 'Telefone com DDD, só números')
      .nullable(),
    cep: z
      .string()
      .trim()
      .regex(/^\d{8}$/, 'CEP com 8 dígitos, só números')
      .nullable(),
    street: optionalText(150),
    number: optionalText(10),
    complement: optionalText(100),
    neighborhood: optionalText(100),
    city: optionalText(100),
    state: z.string().trim().toUpperCase().pipe(z.enum(UFS, { error: 'Selecione uma UF válida' })).nullable(),
    regionalDiscoveryEnabled: z.boolean(),
  })
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, 'Envie ao menos um campo')
  .refine((data) => !data.regionalDiscoveryEnabled || (typeof data.city === 'string' && data.city.trim().length >= 2 && typeof data.state === 'string'), {
    message: 'Informe cidade e UF para aparecer na busca regional.',
    path: ['regionalDiscoveryEnabled'],
  });

export const usernameParamSchema = z.object({ username: usernameRule });

export type UpdateUserInput = z.infer<typeof updateUserSchema>;
