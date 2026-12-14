-- Closed vocabulary for validation session task outcomes (JSON map values).
CREATE TYPE "ValidationTaskOutcome" AS ENUM (
  'completed',
  'completed_with_help',
  'not_completed'
);
