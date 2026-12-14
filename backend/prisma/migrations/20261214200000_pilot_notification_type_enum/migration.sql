-- Promote free-string notification types to a closed Prisma enum.
CREATE TYPE "NotificationType" AS ENUM (
  'journeyConfirmation',
  'joinRequest',
  'cancellation',
  'backupDriver',
  'message',
  'system',
  'confirmationReminder'
);

ALTER TABLE "notifications"
  ALTER COLUMN "type" TYPE "NotificationType"
  USING (
    CASE
      WHEN "type" IN (
        'journeyConfirmation',
        'joinRequest',
        'cancellation',
        'backupDriver',
        'message',
        'system',
        'confirmationReminder'
      ) THEN "type"::"NotificationType"
      WHEN "type" IN ('secureMessage', 'chat', 'circleMessage') THEN 'message'::"NotificationType"
      WHEN "type" IN ('backup', 'backupSelected') THEN 'backupDriver'::"NotificationType"
      WHEN "type" IN ('join', 'join_request') THEN 'joinRequest'::"NotificationType"
      WHEN "type" IN ('reminder', 'confirmReminder') THEN 'confirmationReminder'::"NotificationType"
      ELSE 'system'::"NotificationType"
    END
  );
