import { randomUUID } from 'node:crypto';
import { createListingSchema, updateListingSchema } from '../schemas/listing.schema.js';
import { assertAuctionAction, auctionDates } from './auctionRules.js';

const base = { collectionItemId: randomUUID(), quantity: 1 };

test('aceita os prazos fixos para uma unidade sem permitir editar datas', () => {
  for (const auctionHours of [24, 48, 72]) {
    expect(createListingSchema.safeParse({ ...base, auctionHours }).success).toBe(true);
    expect(createListingSchema.safeParse({ ...base, auctionHours, quantity: 2 }).success).toBe(false);
  }
  expect(createListingSchema.safeParse({ ...base, auctionHours: 96 }).success).toBe(false);
  expect(createListingSchema.safeParse({ ...base, auctionEndsAt: new Date() }).success).toBe(false);
  expect(updateListingSchema.safeParse({ auctionHours: 24 }).success).toBe(false);
});

test('o limite de cada janela é exclusivo, sem sobreposição entre edição e escolha', () => {
  const listing = { status: 'ACTIVE' as const, ...auctionDates(48, 0) };
  const ends = listing.auctionEndsAt.getTime();
  const decision = listing.auctionDecisionEndsAt.getTime();
  for (const action of ['CREATE', 'REVISE', 'CANCELED'] as const) {
    expect(() => assertAuctionAction(listing, action, ends - 1)).not.toThrow();
    expect(() => assertAuctionAction(listing, action, ends)).toThrow();
  }
  expect(() => assertAuctionAction(listing, 'ACCEPTED', ends - 1)).toThrow();
  expect(() => assertAuctionAction(listing, 'ACCEPTED', ends)).not.toThrow();
  expect(() => assertAuctionAction(listing, 'ACCEPTED', decision - 1)).not.toThrow();
  expect(() => assertAuctionAction(listing, 'ACCEPTED', decision)).toThrow();
  expect(() => assertAuctionAction(listing, 'REJECTED', ends)).toThrow();
  expect(() => assertAuctionAction({ ...listing, status: 'IN_TRADE' }, 'ACCEPTED', ends)).toThrow();
});
