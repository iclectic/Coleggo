-- Bind curated public meeting-place catalogue entries onto Circles.
-- Approximate landmark coordinates only; never exact home addresses.
ALTER TABLE "commute_circles" ADD COLUMN "meetingPlaceId" TEXT;
ALTER TABLE "commute_circles" ADD COLUMN "meetingPlaceApproxLatitude" DOUBLE PRECISION;
ALTER TABLE "commute_circles" ADD COLUMN "meetingPlaceApproxLongitude" DOUBLE PRECISION;
