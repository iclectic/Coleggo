-- Clear manual driver running-late estimate (not live traffic ETA).
ALTER TYPE "DomainEventType" ADD VALUE 'journey_driver_delay_cleared';
