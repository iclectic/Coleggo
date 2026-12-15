-- Timestamp for when the driver marked the commute complete (manual signal).
ALTER TABLE "journey_occurrences" ADD COLUMN "driverMarkedCompleteAt" TIMESTAMP(3);
