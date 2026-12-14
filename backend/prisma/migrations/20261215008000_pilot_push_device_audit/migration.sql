-- Audit push device register and remove without storing raw tokens.
ALTER TYPE "DomainEventType" ADD VALUE 'push_device_registered';
ALTER TYPE "DomainEventType" ADD VALUE 'push_device_removed';
