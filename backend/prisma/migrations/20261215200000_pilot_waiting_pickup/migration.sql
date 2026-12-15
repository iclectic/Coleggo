-- Passenger "waiting at agreed pickup" signal (manual, not live GPS).
ALTER TYPE "DomainEventType" ADD VALUE 'journey_waiting_at_pickup';
ALTER TABLE "attendances" ADD COLUMN "waitingAtPickupAt" TIMESTAMP(3);
