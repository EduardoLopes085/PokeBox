ALTER TABLE "PasswordReset"
  ADD COLUMN "pendingHash" TEXT,
  ALTER COLUMN "tokenHash" DROP NOT NULL,
  ALTER COLUMN "expiresAt" DROP NOT NULL,
  ADD CONSTRAINT "password_reset_active_pair" CHECK (("tokenHash" IS NULL) = ("expiresAt" IS NULL));
