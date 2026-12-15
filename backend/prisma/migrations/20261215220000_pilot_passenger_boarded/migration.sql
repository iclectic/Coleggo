-- Passenger boarded-at-pickup signal (manual, not live GPS).
ALTER TABLE "attendances" ADD COLUMN "boardedAt" TIMESTAMP(3);

-- Domain event for passenger boarded signal.
ALTER TYPE "DomainEventType" ADD VALUE IF NOT EXISTS 'journey_passenger_boarded';
