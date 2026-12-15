-- Separate organiser presets for completed-journey archive versus next-board visibility.
ALTER TYPE "DomainEventType" ADD VALUE 'workplace_archive_window_updated';

ALTER TABLE "workplaces"
ADD COLUMN "completedJourneyArchiveWindowHours" INTEGER NOT NULL DEFAULT 4;

UPDATE "workplaces"
SET "completedJourneyArchiveWindowHours" = "completedNextJourneyWindowHours";
