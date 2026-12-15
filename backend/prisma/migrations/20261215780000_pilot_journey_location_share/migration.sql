-- Journey-only opt-in approximate peer location shares (coarsened, not continuous home GPS).
ALTER TYPE "DomainEventType" ADD VALUE 'journey_location_share_updated';
ALTER TYPE "DomainEventType" ADD VALUE 'journey_location_share_cleared';

ALTER TABLE "attendances"
  ADD COLUMN "locationSharingEnabled" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "approxSharedLatitude" DOUBLE PRECISION,
  ADD COLUMN "approxSharedLongitude" DOUBLE PRECISION,
  ADD COLUMN "locationSharedAt" TIMESTAMP(3);
