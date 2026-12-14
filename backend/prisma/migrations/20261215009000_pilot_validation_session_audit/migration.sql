-- Audit facilitator validation session create/update without free-text notes.
ALTER TYPE "DomainEventSubjectType" ADD VALUE 'validation_session';
ALTER TYPE "DomainEventType" ADD VALUE 'validation_session_recorded';
ALTER TYPE "DomainEventType" ADD VALUE 'validation_session_updated';
