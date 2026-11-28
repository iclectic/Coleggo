-- AlterTable
ALTER TABLE "users" ALTER COLUMN "passwordHash" DROP NOT NULL;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "oidcSubject" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "users_oidcSubject_key" ON "users"("oidcSubject");

-- CreateTable
CREATE TABLE IF NOT EXISTS "device_push_tokens" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "device_push_tokens_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "device_push_tokens_userId_token_key" ON "device_push_tokens"("userId", "token");
CREATE INDEX IF NOT EXISTS "device_push_tokens_userId_idx" ON "device_push_tokens"("userId");

DO $$ BEGIN
  ALTER TABLE "device_push_tokens" ADD CONSTRAINT "device_push_tokens_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;
