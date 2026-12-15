-- Domain audit when the driver clears commute-complete after a mistaken mark.
ALTER TYPE "DomainEventType" ADD VALUE 'journey_completed_cleared';
