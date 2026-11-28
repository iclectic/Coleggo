ALTER TABLE "commute_circles" ADD COLUMN IF NOT EXISTS "meetingPointLabel" TEXT;
ALTER TABLE "commute_circles" ADD COLUMN IF NOT EXISTS "costShareAgreement" TEXT;
ALTER TABLE "commute_circles" ADD COLUMN IF NOT EXISTS "costShareAmountPence" INTEGER;

CREATE TABLE IF NOT EXISTS "incident_reports" (
    "id" TEXT NOT NULL,
    "circleId" TEXT NOT NULL,
    "reporterId" TEXT NOT NULL,
    "journeyId" TEXT,
    "category" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'submitted',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "incident_reports_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "incident_reports_circleId_createdAt_idx" ON "incident_reports"("circleId", "createdAt");

DO $$ BEGIN
  ALTER TABLE "incident_reports" ADD CONSTRAINT "incident_reports_circleId_fkey"
    FOREIGN KEY ("circleId") REFERENCES "commute_circles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  ALTER TABLE "incident_reports" ADD CONSTRAINT "incident_reports_reporterId_fkey"
    FOREIGN KEY ("reporterId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null; END $$;

CREATE TABLE IF NOT EXISTS "validation_sessions" (
    "id" TEXT NOT NULL,
    "facilitatorUserId" TEXT,
    "participantAlias" TEXT NOT NULL,
    "device" TEXT,
    "taskOutcomes" JSONB NOT NULL,
    "observations" TEXT,
    "severity" TEXT,
    "recommendedAction" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "validation_sessions_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "validation_sessions_createdAt_idx" ON "validation_sessions"("createdAt");

DO $$ BEGIN
  ALTER TABLE "validation_sessions" ADD CONSTRAINT "validation_sessions_facilitatorUserId_fkey"
    FOREIGN KEY ("facilitatorUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null; END $$;
