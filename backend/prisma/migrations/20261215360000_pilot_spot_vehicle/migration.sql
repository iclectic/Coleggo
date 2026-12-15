-- AlterEnum
ALTER TYPE "DomainEventType" ADD VALUE 'journey_passenger_spotted_vehicle';

-- AlterTable
ALTER TABLE "attendances" ADD COLUMN "spottedVehicleAt" TIMESTAMP(3);
