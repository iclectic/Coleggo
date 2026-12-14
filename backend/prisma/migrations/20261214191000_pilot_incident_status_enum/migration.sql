-- CreateEnum
CREATE TYPE "IncidentStatus" AS ENUM ('submitted', 'acknowledged', 'resolved', 'escalated');

-- AlterTable: cast free-string status onto the enum (unknown values become submitted).
ALTER TABLE "incident_reports"
  ALTER COLUMN "status" DROP DEFAULT,
  ALTER COLUMN "status" TYPE "IncidentStatus"
  USING (
    CASE
      WHEN "status" IN ('submitted', 'acknowledged', 'resolved', 'escalated')
        THEN "status"::"IncidentStatus"
      ELSE 'submitted'::"IncidentStatus"
    END
  ),
  ALTER COLUMN "status" SET DEFAULT 'submitted'::"IncidentStatus";
