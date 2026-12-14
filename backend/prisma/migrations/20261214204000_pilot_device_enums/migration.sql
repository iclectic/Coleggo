-- Close free-string push platform and attestation state fields.
CREATE TYPE "PushPlatform" AS ENUM ('ios', 'android', 'web', 'mock');
CREATE TYPE "AttestationState" AS ENUM ('verified', 'unverified', 'rejected');

ALTER TABLE "device_push_tokens"
  ALTER COLUMN "platform" TYPE "PushPlatform"
  USING (
    CASE
      WHEN "platform" IN ('ios', 'android', 'web', 'mock')
        THEN "platform"::"PushPlatform"
      WHEN lower("platform") IN ('iphone', 'ipad') THEN 'ios'::"PushPlatform"
      ELSE 'mock'::"PushPlatform"
    END
  );

ALTER TABLE "client_telemetry_events"
  ALTER COLUMN "attestationState" DROP DEFAULT,
  ALTER COLUMN "attestationState" TYPE "AttestationState"
  USING (
    CASE
      WHEN "attestationState" IN ('verified', 'unverified', 'rejected')
        THEN "attestationState"::"AttestationState"
      ELSE 'unverified'::"AttestationState"
    END
  ),
  ALTER COLUMN "attestationState" SET DEFAULT 'unverified'::"AttestationState";
