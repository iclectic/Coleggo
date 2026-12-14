-- Audit failed social provider link attempts without storing codes or passwords.
ALTER TYPE "DomainEventType" ADD VALUE 'auth_social_link_failed';
