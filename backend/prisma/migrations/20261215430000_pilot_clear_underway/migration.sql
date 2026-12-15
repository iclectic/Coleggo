-- Clear underway-to-worksite audit event (manual signal, not live GPS).
ALTER TYPE "DomainEventType" ADD VALUE 'journey_underway_to_worksite_cleared';
