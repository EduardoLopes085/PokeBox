BEGIN;
ALTER TABLE "Offer" ADD COLUMN "revision" INTEGER NOT NULL DEFAULT 1 CHECK ("revision" > 0);
ALTER TABLE "SafetyAcceptance" ADD COLUMN "revision" INTEGER NOT NULL DEFAULT 1,
  DROP CONSTRAINT "SafetyAcceptance_pkey",
  ADD PRIMARY KEY ("offerId", "userId", "context", "version", "revision");

CREATE TABLE "OfferRevision" (
  "offerId" TEXT NOT NULL REFERENCES "Offer"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "revision" INTEGER NOT NULL CHECK ("revision" > 0),
  "authorId" TEXT NOT NULL,
  "clientId" TEXT,
  "requestHash" TEXT,
  "terms" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("offerId", "revision")
);
CREATE UNIQUE INDEX "OfferRevision_offerId_authorId_clientId_key"
  ON "OfferRevision" ("offerId", "authorId", "clientId");

-- Preserve only public card attributes. Older trades can lack OfferItems.
WITH copies AS (
  SELECT "offerId", "collectionItemId", "cardId", "condition", "finish", "firstEdition", "quantity", "id"
    FROM "OfferItem"
  UNION ALL
  SELECT t."offerId", ti."collectionItemId", ti."cardId", ti."condition", ti."finish", ti."firstEdition", ti."quantity", ti."id"
    FROM "TradeItem" ti JOIN "Trade" t ON ti."tradeId" = t."id"
    WHERE ti."fromUserId" = t."proposerId" AND t."offerId" IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM "OfferItem" oi WHERE oi."offerId" = t."offerId")
), items AS (
  SELECT i."offerId", jsonb_agg(jsonb_build_object(
    'collectionItemId', i."collectionItemId", 'quantity', i.quantity,
    'condition', i.condition, 'finish', i.finish, 'firstEdition', i."firstEdition",
    'card', jsonb_build_object('id', c.id, 'name', c.name, 'imageUrl', c."imageUrl", 'setName', c."setName", 'number', c.number)
  ) ORDER BY i.id) AS terms
  FROM copies i JOIN "Card" c ON c.id = i."cardId" GROUP BY i."offerId"
)
INSERT INTO "OfferRevision" ("offerId", revision, "authorId", "createdAt", terms)
SELECT o.id, 1, o."proposerId", o."createdAt", jsonb_build_object(
  'quantity', o.quantity, 'message', o.message, 'items', COALESCE(items.terms, '[]'::jsonb),
  'listing', jsonb_build_object(
    'item', jsonb_build_object('id', ci.id, 'condition', ci.condition, 'finish', ci.finish, 'firstEdition', ci."firstEdition"),
    'card', jsonb_build_object('id', c.id, 'name', c.name, 'imageUrl', c."imageUrl", 'setName', c."setName", 'number', c.number))
)
FROM "Offer" o JOIN "Listing" l ON l.id = o."listingId"
JOIN "CollectionItem" ci ON ci.id = l."collectionItemId" JOIN "Card" c ON c.id = ci."cardId"
LEFT JOIN items ON items."offerId" = o.id;
COMMIT;
