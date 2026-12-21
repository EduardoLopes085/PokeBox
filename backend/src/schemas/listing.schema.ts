import { z } from 'zod';

import { ListingStatus } from '../generated/prisma/index.js';
import { UFS } from './user.schema.js';
import { CARD_ID_PATTERN } from '../utils/cardId.js';
import { LISTING_SORTS } from '../utils/listingSearch.js';
import { toPageRequest } from '../utils/pagination.js';
import {
  booleanFilter,
  conditionFilter,
  finishFilter,
  qFilter,
  rarityFilter,
  setIdFilter,
  typeFilter,
} from './cardFilters.schema.js';
import { optionalPaginationQuery, paginationQuery } from './pagination.schema.js';
import { usernameRule } from './user.schema.js';

const description = z
  .string()
  .trim()
  .max(500)
  .transform((value) => value || null);

export const createListingSchema = z
  .object({
    collectionItemId: z.uuid(),
    auctionHours: z.literal([24, 48, 72]).optional(),
    city: z.string().trim().min(2).max(100).optional(),
    state: z.string().trim().toUpperCase().pipe(z.enum(UFS)).optional(),
    quantity: z.number().int().min(1),
    description: description.optional(),
  })
  .strict()
  .refine((input) => !input.auctionHours || input.quantity === 1, {
    message: 'Cada leilão deve anunciar uma única unidade.',
    path: ['quantity'],
  })
  .refine((input) => Boolean(input.city) === Boolean(input.state), {
    message: 'Informe cidade e UF juntas.',
    path: ['city'],
  });

export const updateListingSchema = z
  .object({
    quantity: z.number().int().min(1),
    description: description.nullable(),
    status: z.enum(ListingStatus),
  })
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, 'Envie ao menos um campo');

export const listListingsQuerySchema = z.object({
  auction: booleanFilter('auction').optional(),
  cardId: z
    .string()
    .regex(CARD_ID_PATTERN, 'ID de carta inválido')
    .optional(),
  username: usernameRule.optional(),
  q: qFilter.optional(),
  condition: conditionFilter.optional(),
  finish: finishFilter.optional(),
  firstEdition: booleanFilter('firstEdition').optional(),
  setId: setIdFilter.optional(),
  type: typeFilter.optional(),
  rarity: rarityFilter.optional(),
  city: z.string().trim().min(1).max(100).regex(/^[^\0]+$/, 'Cidade inválida').optional(),
  state: z.string().trim().toUpperCase().pipe(z.enum(UFS, { error: 'Selecione uma UF válida' })).optional(),
  wishlist: booleanFilter('wishlist').optional(),
  includeWishlist: booleanFilter('includeWishlist').optional(),
  sort: z.enum(LISTING_SORTS, { message: `sort deve ser um de: ${LISTING_SORTS.join(', ')}` }).default('recent'),
  ...paginationQuery,
}).refine((query) => !query.city || Boolean(query.state), {
  message: 'Selecione uma UF ao filtrar por cidade.',
  path: ['city'],
});

export const listMyListingsQuerySchema = z.object(optionalPaginationQuery).transform((query) => toPageRequest(query));

export const listingIdSchema = z.object({ id: z.uuid() });

export type CreateListingInput = z.infer<typeof createListingSchema>;

export type UpdateListingInput = z.infer<typeof updateListingSchema>;

export type ListListingsQuery = z.infer<typeof listListingsQuerySchema>;
