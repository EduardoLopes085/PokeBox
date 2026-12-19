-- Datas ausentes preservam os anúncios de troca direta.
ALTER TABLE "Listing"
    ADD COLUMN "auctionEndsAt" TIMESTAMP(3),
    ADD COLUMN "auctionDecisionEndsAt" TIMESTAMP(3),
    ADD CONSTRAINT "Listing_auction_deadlines_check" CHECK (
      ("auctionEndsAt" IS NULL AND "auctionDecisionEndsAt" IS NULL)
      OR (
        "auctionEndsAt" IS NOT NULL AND "auctionDecisionEndsAt" IS NOT NULL
        AND "auctionDecisionEndsAt" = "auctionEndsAt" + INTERVAL '24 hours'
        AND "quantity" IN (0, 1)
      )
    );

CREATE INDEX "Listing_status_auctionEndsAt_idx" ON "Listing" ("status", "auctionEndsAt");
