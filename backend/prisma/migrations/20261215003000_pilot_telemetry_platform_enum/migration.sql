-- Close free-string client telemetry platforms.
CREATE TYPE "TelemetryPlatform" AS ENUM (
  'android',
  'ios',
  'web',
  'mock',
  'linux',
  'macos',
  'windows',
  'other'
);

ALTER TABLE "client_telemetry_events"
  ALTER COLUMN "platform" TYPE "TelemetryPlatform"
  USING (
    CASE LOWER(COALESCE("platform", ''))
      WHEN 'android' THEN 'android'::"TelemetryPlatform"
      WHEN 'ios' THEN 'ios'::"TelemetryPlatform"
      WHEN 'iphone' THEN 'ios'::"TelemetryPlatform"
      WHEN 'ipad' THEN 'ios'::"TelemetryPlatform"
      WHEN 'web' THEN 'web'::"TelemetryPlatform"
      WHEN 'mock' THEN 'mock'::"TelemetryPlatform"
      WHEN 'flutter-test' THEN 'mock'::"TelemetryPlatform"
      WHEN 'linux' THEN 'linux'::"TelemetryPlatform"
      WHEN 'macos' THEN 'macos'::"TelemetryPlatform"
      WHEN 'windows' THEN 'windows'::"TelemetryPlatform"
      WHEN '' THEN NULL
      ELSE 'other'::"TelemetryPlatform"
    END
  );
