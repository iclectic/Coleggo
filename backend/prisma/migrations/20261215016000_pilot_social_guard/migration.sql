-- Audit and rate-limit social OAuth callbacks without storing codes.
ALTER TYPE "DomainEventType" ADD VALUE 'auth_social_signed_in';
ALTER TYPE "DomainEventType" ADD VALUE 'auth_social_callback_failed';
