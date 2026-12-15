-- Manual driver "running late" signal (not live GPS ETA).
ALTER TYPE "DomainEventType" ADD VALUE 'journey_driver_delayed';
ALTER TABLE "journey_occurrences" ADD COLUMN "driverDelayedAt" TIMESTAMP(3);
ALTER TABLE "journey_occurrences" ADD COLUMN "driverDelayMinutes" INTEGER;
