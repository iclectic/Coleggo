-- Audit confirmation-window job transitions.
ALTER TYPE "DomainEventType" ADD VALUE IF NOT EXISTS 'journey_confirmation_opened';
ALTER TYPE "DomainEventType" ADD VALUE IF NOT EXISTS 'journey_missed';
