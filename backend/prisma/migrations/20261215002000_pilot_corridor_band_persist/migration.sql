-- Persist the last applied cost-share corridor band on Commute Circles.
ALTER TABLE "commute_circles" ADD COLUMN "corridorBand" "CorridorBand";
