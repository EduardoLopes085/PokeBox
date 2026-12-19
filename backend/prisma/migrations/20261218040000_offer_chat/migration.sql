CREATE TABLE "ChatMessage" (
  "id" TEXT PRIMARY KEY,
  "offerId" TEXT NOT NULL REFERENCES "Offer"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "senderId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "clientId" TEXT NOT NULL,
  "text" TEXT NOT NULL CHECK (char_length("text") BETWEEN 1 AND 1000),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "readAt" TIMESTAMP(3)
);

CREATE UNIQUE INDEX "ChatMessage_offerId_senderId_clientId_key" ON "ChatMessage"("offerId", "senderId", "clientId");
CREATE INDEX "ChatMessage_offerId_createdAt_id_idx" ON "ChatMessage"("offerId", "createdAt", "id");
CREATE INDEX "ChatMessage_offerId_readAt_idx" ON "ChatMessage"("offerId", "readAt");
CREATE INDEX "ChatMessage_senderId_createdAt_idx" ON "ChatMessage"("senderId", "createdAt");

CREATE TABLE "UserBlock" (
  "blockerId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "blockedId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("blockerId", "blockedId"),
  CHECK ("blockerId" <> "blockedId")
);

CREATE TABLE "ChatReport" (
  "offerId" TEXT NOT NULL REFERENCES "Offer"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "reporterId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "reason" TEXT NOT NULL,
  "details" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("offerId", "reporterId")
);
