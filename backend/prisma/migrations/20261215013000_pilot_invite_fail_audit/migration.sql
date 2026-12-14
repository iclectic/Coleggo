-- Audit failed workplace invitation resolve attempts without storing the code.
ALTER TYPE "DomainEventType" ADD VALUE 'workplace_invitation_resolve_failed';
