-- Audit when organisers change the completed next-journey window hours.
ALTER TYPE "DomainEventType" ADD VALUE 'workplace_completed_window_updated';
