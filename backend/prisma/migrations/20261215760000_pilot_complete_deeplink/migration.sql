-- Deep-link route for notifications that open the completed trip board.
ALTER TABLE "notifications"
ADD COLUMN "contextRoute" TEXT;
