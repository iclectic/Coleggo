-- Clear on-the-way-to-pickup audit event (manual signal, not live GPS).
ALTER TYPE "DomainEventType" ADD VALUE 'journey_walking_to_pickup_cleared';
