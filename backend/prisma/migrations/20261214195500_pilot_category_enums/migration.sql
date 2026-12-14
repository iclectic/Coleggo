-- Promote remaining free-string request type and incident category fields.
CREATE TYPE "RequestType" AS ENUM ('join');
CREATE TYPE "IncidentCategory" AS ENUM ('safety', 'conduct', 'reliability', 'other');

ALTER TABLE "commute_requests"
  ALTER COLUMN "type" TYPE "RequestType"
  USING (
    CASE
      WHEN "type" IN ('join', 'joinCircle') THEN 'join'::"RequestType"
      ELSE 'join'::"RequestType"
    END
  ),
  ALTER COLUMN "type" SET DEFAULT 'join'::"RequestType";

ALTER TABLE "incident_reports"
  ALTER COLUMN "category" TYPE "IncidentCategory"
  USING (
    CASE
      WHEN "category" IN ('safety', 'conduct', 'reliability', 'other')
        THEN "category"::"IncidentCategory"
      ELSE 'other'::"IncidentCategory"
    END
  );
