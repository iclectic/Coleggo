-- Audit workplace invitation code rotation.
ALTER TYPE "DomainEventType" ADD VALUE IF NOT EXISTS 'workplace_invitation_rotated';
