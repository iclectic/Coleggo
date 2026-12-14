-- Close free-string HTTP methods and corridor cost-share bands.
CREATE TYPE "CorridorBand" AS ENUM ('short', 'medium', 'long');

CREATE TYPE "HttpMethod" AS ENUM (
  'GET',
  'POST',
  'PUT',
  'PATCH',
  'DELETE',
  'HEAD',
  'OPTIONS'
);

ALTER TABLE "idempotency_keys"
  ALTER COLUMN "method" TYPE "HttpMethod"
  USING (
    CASE UPPER("method")
      WHEN 'GET' THEN 'GET'::"HttpMethod"
      WHEN 'POST' THEN 'POST'::"HttpMethod"
      WHEN 'PUT' THEN 'PUT'::"HttpMethod"
      WHEN 'PATCH' THEN 'PATCH'::"HttpMethod"
      WHEN 'DELETE' THEN 'DELETE'::"HttpMethod"
      WHEN 'HEAD' THEN 'HEAD'::"HttpMethod"
      WHEN 'OPTIONS' THEN 'OPTIONS'::"HttpMethod"
      ELSE 'POST'::"HttpMethod"
    END
  );
