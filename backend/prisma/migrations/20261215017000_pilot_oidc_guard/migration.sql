-- Audit and rate-limit workplace OIDC callbacks without storing codes.
ALTER TYPE "DomainEventType" ADD VALUE 'auth_oidc_signed_in';
ALTER TYPE "DomainEventType" ADD VALUE 'auth_oidc_callback_failed';
