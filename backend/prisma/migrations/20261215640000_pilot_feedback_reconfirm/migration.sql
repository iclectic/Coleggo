-- One-tap refresh of commute feedback submission timestamps.
ALTER TYPE "DomainEventType" ADD VALUE 'journey_feedback_signal_refreshed';
