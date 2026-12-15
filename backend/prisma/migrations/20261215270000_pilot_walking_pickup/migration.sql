-- Manual passenger "on the way to pickup" signal (not live GPS).
ALTER TYPE "DomainEventType" ADD VALUE 'journey_walking_to_pickup';
ALTER TABLE "attendances" ADD COLUMN "walkingToPickupAt" TIMESTAMP(3);
