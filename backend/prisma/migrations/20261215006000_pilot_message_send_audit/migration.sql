-- Audit Circle message sends without storing message body text.
ALTER TYPE "DomainEventType" ADD VALUE 'message_sent';
