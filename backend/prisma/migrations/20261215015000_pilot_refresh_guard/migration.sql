-- Audit and rate-limit refresh-token rotation without storing tokens.
ALTER TYPE "DomainEventType" ADD VALUE 'auth_token_refreshed';
ALTER TYPE "DomainEventType" ADD VALUE 'auth_token_refresh_failed';
