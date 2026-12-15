-- AlterEnum
ALTER TYPE "DomainEventType" ADD VALUE 'journey_driver_last_call';

-- AlterTable
ALTER TABLE "journey_occurrences" ADD COLUMN "driverLastCallAt" TIMESTAMP(3);
