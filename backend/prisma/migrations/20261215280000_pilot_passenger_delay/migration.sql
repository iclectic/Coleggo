-- AlterEnum
ALTER TYPE "DomainEventType" ADD VALUE 'journey_passenger_delayed';
ALTER TYPE "DomainEventType" ADD VALUE 'journey_passenger_delay_cleared';

-- AlterTable
ALTER TABLE "attendances" ADD COLUMN "passengerDelayedAt" TIMESTAMP(3);
ALTER TABLE "attendances" ADD COLUMN "passengerDelayMinutes" INTEGER;
