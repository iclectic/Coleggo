-- Configurable completed next-journey window hours per workplace.
ALTER TABLE "workplaces"
ADD COLUMN "completedNextJourneyWindowHours" INTEGER NOT NULL DEFAULT 4;
