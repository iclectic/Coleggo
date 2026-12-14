-- Close free-string validation session devices onto TelemetryPlatform.
ALTER TABLE "validation_sessions"
  ALTER COLUMN "device" TYPE "TelemetryPlatform"
  USING (
    CASE LOWER(COALESCE("device", ''))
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
