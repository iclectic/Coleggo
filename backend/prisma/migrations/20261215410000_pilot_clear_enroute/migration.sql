-- Clear heading-to-pickup audit event (manual signal, not live GPS).
ALTER TYPE "DomainEventType" ADD VALUE 'journey_driver_enroute_cleared';
