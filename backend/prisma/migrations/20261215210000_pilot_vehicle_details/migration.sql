-- Optional structured vehicle colour and UK registration for trip-card recognition.
ALTER TABLE "profiles" ADD COLUMN "vehicleColour" TEXT;
ALTER TABLE "profiles" ADD COLUMN "vehicleRegistration" TEXT;
