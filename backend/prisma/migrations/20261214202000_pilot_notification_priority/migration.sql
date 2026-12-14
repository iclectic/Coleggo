-- Add closed notification priority and server-side defaults.
CREATE TYPE "NotificationPriority" AS ENUM ('normal', 'actionRequired', 'urgent');

ALTER TABLE "notifications"
  ADD COLUMN "priority" "NotificationPriority" NOT NULL DEFAULT 'normal';
