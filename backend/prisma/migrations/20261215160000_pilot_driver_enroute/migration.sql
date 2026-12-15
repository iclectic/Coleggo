-- Manual driver "heading to pickup" signal (not live GPS tracking).
ALTER TYPE "DomainEventType" ADD VALUE 'journey_driver_enroute';
ALTER TABLE "journey_occurrences" ADD COLUMN "driverDepartedForPickupAt" TIMESTAMP(3);
