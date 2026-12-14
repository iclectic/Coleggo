-- Audit workplace verification and quiet-hours preference updates.
ALTER TYPE "DomainEventType" ADD VALUE IF NOT EXISTS 'workplace_verified';
ALTER TYPE "DomainEventType" ADD VALUE IF NOT EXISTS 'preferences_updated';
