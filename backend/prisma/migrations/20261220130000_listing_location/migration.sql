ALTER TABLE "Listing"
ADD COLUMN "city" TEXT,
ADD COLUMN "state" TEXT;

UPDATE "Listing" AS listing
SET "city" = owner."city",
    "state" = owner."state"
FROM "CollectionItem" AS item
JOIN "User" AS owner ON owner."id" = item."userId"
WHERE item."id" = listing."collectionItemId";

ALTER TABLE "Listing"
ADD CONSTRAINT "listing_city_state_pair_check"
CHECK (("city" IS NULL) = ("state" IS NULL));

CREATE INDEX "Listing_state_city_idx" ON "Listing"("state", "city");
