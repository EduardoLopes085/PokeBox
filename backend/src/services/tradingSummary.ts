import type { Db } from '../lib/prisma.js';

type Counts = { received: number; sent: number };

// Both groups are scoped to the authenticated account. No card, chat or profile data leaves the database.
export async function tradingSummary(db: Db, userId: string) {
  const [[offers], [trades]] = await Promise.all([
    db.$queryRaw<Counts[]>`
      SELECT count(*) FILTER (WHERE ci."userId" = ${userId})::int AS received,
             count(*) FILTER (WHERE o."proposerId" = ${userId})::int AS sent
      FROM "Offer" o
      JOIN "Listing" l ON l.id = o."listingId"
      JOIN "CollectionItem" ci ON ci.id = l."collectionItemId"
      WHERE o.status = 'PROPOSED' AND l.status = 'ACTIVE' AND o.quantity <= l.quantity
        AND ((ci."userId" = ${userId} AND (
              (l."auctionEndsAt" IS NULL AND o.revision % 2 = 1) OR
              (l."auctionEndsAt" <= CURRENT_TIMESTAMP AND l."auctionDecisionEndsAt" > CURRENT_TIMESTAMP)))
          OR (o."proposerId" = ${userId} AND l."auctionEndsAt" IS NULL AND o.revision % 2 = 0))
        AND NOT EXISTS (
          SELECT 1 FROM "OfferItem" oi LEFT JOIN "CollectionItem" i ON i.id = oi."collectionItemId"
          WHERE oi."offerId" = o.id AND (i.id IS NULL OR i.quantity - i."reservedQuantity" < oi.quantity)
        )
    `,
    db.$queryRaw<Counts[]>`
      SELECT count(*) FILTER (WHERE "recipientId" = ${userId})::int AS received,
             count(*) FILTER (WHERE "proposerId" = ${userId})::int AS sent
      FROM "Trade" WHERE status = 'PROPOSED'
        AND (("recipientId" = ${userId} AND "recipientConfirmedAt" IS NULL)
          OR ("proposerId" = ${userId} AND "proposerConfirmedAt" IS NULL))
    `,
  ]);
  return { offers, trades };
}
