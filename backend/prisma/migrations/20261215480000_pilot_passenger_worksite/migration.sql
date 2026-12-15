-- Manual passenger arrival at worksite (not live GPS).
ALTER TABLE "attendances" ADD COLUMN "passengerArrivedAtWorksiteAt" TIMESTAMP(3);

-- Domain audit for passenger worksite arrival.
ALTER TYPE "DomainEventType" ADD VALUE 'journey_passenger_arrived_worksite';
