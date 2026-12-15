-- Manual driver ready-for-boarding at agreed pickup (not live GPS).
ALTER TABLE "journey_occurrences" ADD COLUMN "driverReadyToBoardAt" TIMESTAMP(3);

-- Domain audit for ready-to-board signal.
ALTER TYPE "DomainEventType" ADD VALUE 'journey_driver_ready_to_board';
