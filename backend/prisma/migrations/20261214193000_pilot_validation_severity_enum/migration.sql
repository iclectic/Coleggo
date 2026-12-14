-- CreateEnum
CREATE TYPE "ValidationSeverity" AS ENUM ('critical', 'high', 'medium', 'low');

-- AlterTable
ALTER TABLE "validation_sessions"
  ALTER COLUMN "severity" TYPE "ValidationSeverity"
  USING (
    CASE
      WHEN "severity" IN ('critical', 'high', 'medium', 'low')
        THEN "severity"::"ValidationSeverity"
      ELSE NULL
    END
  );
