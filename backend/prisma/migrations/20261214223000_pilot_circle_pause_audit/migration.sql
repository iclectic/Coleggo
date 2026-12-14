-- Audit organiser Circle pause and resume.
ALTER TYPE "DomainEventType" ADD VALUE IF NOT EXISTS 'circle_paused';
ALTER TYPE "DomainEventType" ADD VALUE IF NOT EXISTS 'circle_resumed';
