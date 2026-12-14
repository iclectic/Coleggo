-- Audit empty-Circle archive after the last member leaves.
ALTER TYPE "DomainEventType" ADD VALUE IF NOT EXISTS 'circle_archived';
