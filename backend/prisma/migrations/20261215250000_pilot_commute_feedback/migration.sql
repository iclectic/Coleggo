-- Post-trip peer commute feedback (behavioural tags, not star ratings).
CREATE TYPE "CommuteFeedbackTag" AS ENUM (
  'ready_on_time',
  'clear_communication',
  'respectful',
  'helped_circle_run',
  'late_without_notice',
  'missed_agreed_plan'
);

ALTER TYPE "DomainEventType" ADD VALUE 'journey_commute_feedback';

CREATE TABLE "journey_feedback" (
    "id" TEXT NOT NULL,
    "journeyId" TEXT NOT NULL,
    "fromProfileId" TEXT NOT NULL,
    "aboutProfileId" TEXT NOT NULL,
    "tags" "CommuteFeedbackTag"[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "journey_feedback_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "journey_feedback_journeyId_fromProfileId_aboutProfileId_key" ON "journey_feedback"("journeyId", "fromProfileId", "aboutProfileId");
CREATE INDEX "journey_feedback_aboutProfileId_idx" ON "journey_feedback"("aboutProfileId");

ALTER TABLE "journey_feedback" ADD CONSTRAINT "journey_feedback_journeyId_fkey" FOREIGN KEY ("journeyId") REFERENCES "journey_occurrences"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "journey_feedback" ADD CONSTRAINT "journey_feedback_fromProfileId_fkey" FOREIGN KEY ("fromProfileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "journey_feedback" ADD CONSTRAINT "journey_feedback_aboutProfileId_fkey" FOREIGN KEY ("aboutProfileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
