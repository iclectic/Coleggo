-- Audit retention job runs.
ALTER TYPE "DomainEventType" ADD VALUE IF NOT EXISTS 'retention_applied';
