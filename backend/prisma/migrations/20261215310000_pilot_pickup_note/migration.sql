-- AlterEnum
ALTER TYPE "DomainEventType" ADD VALUE 'circle_pickup_note_updated';

-- AlterTable
ALTER TABLE "commute_circles" ADD COLUMN "pickupRecognitionNote" TEXT;
