-- Ordered public pickup stops for a Circle. Never exact home addresses.
ALTER TYPE "DomainEventType" ADD VALUE 'circle_pickup_stops_updated';
ALTER TYPE "DomainEventType" ADD VALUE 'membership_pickup_stop_updated';

CREATE TABLE "circle_pickup_stops" (
    "id" TEXT NOT NULL,
    "circleId" TEXT NOT NULL,
    "sequence" INTEGER NOT NULL,
    "label" TEXT NOT NULL,
    "meetingPlaceId" TEXT,
    "approxLatitude" DOUBLE PRECISION,
    "approxLongitude" DOUBLE PRECISION,

    CONSTRAINT "circle_pickup_stops_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "circle_pickup_stops_circleId_sequence_key" ON "circle_pickup_stops"("circleId", "sequence");

ALTER TABLE "circle_pickup_stops" ADD CONSTRAINT "circle_pickup_stops_circleId_fkey" FOREIGN KEY ("circleId") REFERENCES "commute_circles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "circle_memberships" ADD COLUMN "pickupStopId" TEXT;

ALTER TABLE "circle_memberships" ADD CONSTRAINT "circle_memberships_pickupStopId_fkey" FOREIGN KEY ("pickupStopId") REFERENCES "circle_pickup_stops"("id") ON DELETE SET NULL ON UPDATE CASCADE;
