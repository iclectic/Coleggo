-- Work-email mailbox proof challenges (hashes only) and code-sent audit event.
ALTER TYPE "DomainEventType" ADD VALUE 'workplace_verify_code_sent';

CREATE TABLE "workplace_email_challenges" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "emailHash" TEXT NOT NULL,
    "emailDomain" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "consumedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "workplace_email_challenges_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "workplace_email_challenges_userId_emailHash_consumedAt_idx" ON "workplace_email_challenges"("userId", "emailHash", "consumedAt");
CREATE INDEX "workplace_email_challenges_expiresAt_idx" ON "workplace_email_challenges"("expiresAt");

ALTER TABLE "workplace_email_challenges" ADD CONSTRAINT "workplace_email_challenges_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
