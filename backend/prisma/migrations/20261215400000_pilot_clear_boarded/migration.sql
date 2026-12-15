-- Clear boarded audit event (manual signal, not live GPS).
ALTER TYPE "DomainEventType" ADD VALUE 'journey_passenger_boarded_cleared';
