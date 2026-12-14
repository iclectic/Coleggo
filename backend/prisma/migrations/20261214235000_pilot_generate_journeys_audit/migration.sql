-- Audit journey occurrence generation job runs.
ALTER TYPE "DomainEventType" ADD VALUE IF NOT EXISTS 'journeys_generated';
