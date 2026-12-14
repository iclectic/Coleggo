-- Audit and rate-limit email/password login without storing credentials.
ALTER TYPE "DomainEventType" ADD VALUE 'auth_login_succeeded';
ALTER TYPE "DomainEventType" ADD VALUE 'auth_login_failed';
