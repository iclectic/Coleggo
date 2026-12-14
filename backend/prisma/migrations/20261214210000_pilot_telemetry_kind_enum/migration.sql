-- Promote free-string client telemetry kind to a closed Prisma enum.
CREATE TYPE "TelemetryKind" AS ENUM ('crash', 'error', 'diagnostic', 'breadcrumb');

ALTER TABLE "client_telemetry_events"
  ALTER COLUMN "kind" TYPE "TelemetryKind"
  USING (
    CASE
      WHEN "kind" IN ('crash', 'error', 'diagnostic', 'breadcrumb')
        THEN "kind"::"TelemetryKind"
      WHEN "kind" IN ('exception', 'fatal') THEN 'crash'::"TelemetryKind"
      WHEN "kind" IN ('warn', 'warning') THEN 'error'::"TelemetryKind"
      WHEN "kind" IN ('info', 'log') THEN 'diagnostic'::"TelemetryKind"
      ELSE 'diagnostic'::"TelemetryKind"
    END
  );
