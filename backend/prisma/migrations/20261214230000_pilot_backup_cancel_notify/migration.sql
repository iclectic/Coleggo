-- Audit requester cancel of pending join requests.
ALTER TYPE "DomainEventType" ADD VALUE IF NOT EXISTS 'request_cancelled';
