-- CreateEnum
CREATE TYPE "SafetyContext" AS ENUM ('PROPOSAL', 'CHAT');

-- CreateTable
CREATE TABLE "SafetyAcceptance" (
    "offerId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "context" "SafetyContext" NOT NULL,
    "version" INTEGER NOT NULL,
    "acceptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SafetyAcceptance_pkey" PRIMARY KEY ("offerId","userId","context","version")
);

-- CreateIndex
CREATE INDEX "SafetyAcceptance_userId_acceptedAt_idx" ON "SafetyAcceptance"("userId", "acceptedAt");

-- AddForeignKey
ALTER TABLE "SafetyAcceptance" ADD CONSTRAINT "SafetyAcceptance_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "Offer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SafetyAcceptance" ADD CONSTRAINT "SafetyAcceptance_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
