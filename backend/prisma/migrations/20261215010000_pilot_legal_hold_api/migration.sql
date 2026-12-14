-- Facilitator legal hold place/release audit vocabulary.
ALTER TYPE "DomainEventSubjectType" ADD VALUE 'legal_hold';
ALTER TYPE "DomainEventType" ADD VALUE 'legal_hold_placed';
ALTER TYPE "DomainEventType" ADD VALUE 'legal_hold_released';
