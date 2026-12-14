-- Audit failed workplace verification attempts without storing full emails.
ALTER TYPE "DomainEventType" ADD VALUE 'workplace_verify_failed';
