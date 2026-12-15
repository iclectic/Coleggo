-- Clear waiting-at-pickup audit event (manual signal, not live GPS).
ALTER TYPE "DomainEventType" ADD VALUE 'journey_waiting_at_pickup_cleared';
