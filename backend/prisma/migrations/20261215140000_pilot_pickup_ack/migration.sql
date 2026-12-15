-- AlterEnum
ALTER TYPE "DomainEventType" ADD VALUE 'journey_meeting_point_acknowledged';

-- AlterTable
ALTER TABLE "attendances" ADD COLUMN "meetingPointAcknowledgedAt" TIMESTAMP(3);
