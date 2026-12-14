-- Close free-string legal hold scopes.
CREATE TYPE "LegalHoldScope" AS ENUM ('global', 'user', 'workplace');

ALTER TABLE "legal_holds"
  ALTER COLUMN "scope" TYPE "LegalHoldScope"
  USING (
    CASE
      WHEN "scope" IN ('global', 'user', 'workplace') THEN "scope"::"LegalHoldScope"
      WHEN "scope" IN ('all', 'system') THEN 'global'::"LegalHoldScope"
      WHEN "scope" IN ('account', 'profile') THEN 'user'::"LegalHoldScope"
      WHEN "scope" IN ('worksite', 'company', 'employer') THEN 'workplace'::"LegalHoldScope"
      ELSE 'global'::"LegalHoldScope"
    END
  );
