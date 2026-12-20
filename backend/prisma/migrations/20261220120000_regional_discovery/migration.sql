ALTER TABLE "User"
ADD COLUMN "regionalDiscoveryEnabled" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX "User_state_regionalDiscoveryEnabled_idx"
ON "User"("state", "regionalDiscoveryEnabled");
