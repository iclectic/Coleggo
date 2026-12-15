-- Clear arrived-at-pickup audit event (manual signal, not live GPS).
ALTER TYPE "DomainEventType" ADD VALUE 'journey_driver_arrived_pickup_cleared';
