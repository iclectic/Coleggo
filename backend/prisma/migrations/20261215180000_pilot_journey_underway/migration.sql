-- Manual driver "heading to worksite" signal after pickup (not live GPS tracking).
ALTER TYPE "DomainEventType" ADD VALUE 'journey_underway_to_worksite';
ALTER TABLE "journey_occurrences" ADD COLUMN "driverUnderwayToWorksiteAt" TIMESTAMP(3);
