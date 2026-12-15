-- Manual driver "arrived at worksite" signal after the shared commute (not live GPS tracking).
ALTER TYPE "DomainEventType" ADD VALUE 'journey_arrived_at_worksite';
ALTER TABLE "journey_occurrences" ADD COLUMN "driverArrivedAtWorksiteAt" TIMESTAMP(3);
