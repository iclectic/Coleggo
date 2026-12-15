-- Clear arrived-at-worksite audit event (manual signal, not live GPS).
ALTER TYPE "DomainEventType" ADD VALUE 'journey_arrived_at_worksite_cleared';
