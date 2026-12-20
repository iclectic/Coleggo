-- Optional ride home for a Commute Circle. Existing journeys stay inbound.
CREATE TYPE "JourneyDirection" AS ENUM ('outbound', 'returning');

ALTER TYPE "DomainEventType" ADD VALUE 'circle_return_window_updated';

ALTER TABLE "commute_circles" ADD COLUMN "returnDepartureWindow" TEXT;

ALTER TABLE "journey_occurrences"
  ADD COLUMN "direction" "JourneyDirection" NOT NULL DEFAULT 'outbound';

DROP INDEX "journey_occurrences_circleId_scheduledFor_key";

CREATE UNIQUE INDEX "journey_occurrences_circleId_scheduledFor_direction_key"
  ON "journey_occurrences"("circleId", "scheduledFor", "direction");
