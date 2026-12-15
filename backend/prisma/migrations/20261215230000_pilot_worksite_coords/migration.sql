-- Public approximate worksite coordinates for destination map pins (never home addresses).
ALTER TABLE "worksites" ADD COLUMN "approxLatitude" DOUBLE PRECISION;
ALTER TABLE "worksites" ADD COLUMN "approxLongitude" DOUBLE PRECISION;
