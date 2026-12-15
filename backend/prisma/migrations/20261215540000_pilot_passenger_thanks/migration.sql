-- Passenger thank-you after worksite arrival.
ALTER TABLE "attendances" ADD COLUMN "thankedDriverAt" TIMESTAMP(3);
ALTER TYPE "DomainEventType" ADD VALUE 'journey_passenger_thanked';
