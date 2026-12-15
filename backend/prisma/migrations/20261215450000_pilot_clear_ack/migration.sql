-- Clear pickup acknowledgement audit event (manual signal, not live GPS).
ALTER TYPE "DomainEventType" ADD VALUE 'journey_meeting_point_ack_cleared';
