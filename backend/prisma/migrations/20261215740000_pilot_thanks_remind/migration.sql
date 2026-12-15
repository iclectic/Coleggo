-- Timed thank-you reminders after commute complete.
ALTER TYPE "NotificationType" ADD VALUE 'thanksReminder';
ALTER TYPE "DomainEventType" ADD VALUE 'journey_thanks_reminder_sent';

ALTER TABLE "journey_occurrences"
ADD COLUMN "thanksReminderSentAt" TIMESTAMP(3);
