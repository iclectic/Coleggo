-- Timed peer-feedback reminders after worksite arrival.
ALTER TYPE "NotificationType" ADD VALUE 'feedbackReminder';
ALTER TYPE "DomainEventType" ADD VALUE 'journey_feedback_reminder_sent';

ALTER TABLE "journey_occurrences"
ADD COLUMN "feedbackReminderSentAt" TIMESTAMP(3);
