CREATE TABLE IF NOT EXISTS "client_telemetry_events" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "kind" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "stack" TEXT,
    "platform" TEXT,
    "appVersion" TEXT,
    "attestationState" TEXT NOT NULL DEFAULT 'unverified',
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "client_telemetry_events_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "client_telemetry_events_createdAt_idx"
  ON "client_telemetry_events"("createdAt");

CREATE INDEX IF NOT EXISTS "client_telemetry_events_kind_createdAt_idx"
  ON "client_telemetry_events"("kind", "createdAt");

DO $$ BEGIN
  ALTER TABLE "client_telemetry_events" ADD CONSTRAINT "client_telemetry_events_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null; END $$;
