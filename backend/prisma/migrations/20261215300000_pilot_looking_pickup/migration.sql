-- AlterEnum
ALTER TYPE "DomainEventType" ADD VALUE 'journey_driver_looking_pickup';

-- AlterTable
ALTER TABLE "journey_occurrences" ADD COLUMN "driverLookingAtPickupAt" TIMESTAMP(3);
