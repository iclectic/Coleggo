-- Clear mistaken peer commute feedback after worksite arrival.
ALTER TYPE "DomainEventType" ADD VALUE 'journey_commute_feedback_cleared';
