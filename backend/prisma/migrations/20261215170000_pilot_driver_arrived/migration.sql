-- Manual driver "arrived at pickup" signal (not live GPS tracking).
ALTER TYPE "DomainEventType" ADD VALUE 'journey_driver_arrived_pickup';
ALTER TABLE "journey_occurrences" ADD COLUMN "driverArrivedAtPickupAt" TIMESTAMP(3);
