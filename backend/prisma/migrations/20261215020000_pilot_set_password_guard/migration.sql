-- Audit failed set/change password attempts without storing passwords.
ALTER TYPE "DomainEventType" ADD VALUE 'auth_password_failed';
