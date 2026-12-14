-- Audit failed social provider unlink attempts.
ALTER TYPE "DomainEventType" ADD VALUE 'auth_social_unlink_failed';
