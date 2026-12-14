-- Audit failed email registration attempts without storing credentials.
ALTER TYPE "DomainEventType" ADD VALUE 'auth_register_failed';
