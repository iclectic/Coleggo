# Pilot timed thank-you reminders after complete

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-thanks-remind-1a1a`  
**Roadmap item:** 347

## Goal

Remind eligible passengers to thank the driver a short time after commute complete, without tips, payments, or live GPS.

## Delivered

1. `JourneyOccurrence.thanksReminderSentAt` so each completed journey is reminded once  
2. Facilitator job `POST /jobs/remind-pending-thanks` (30-minute delay) with `thanksReminder` notifications  
3. Audit `journey_thanks_reminder_sent`  
4. Clear-complete resets the reminder marker  
5. Flutter notification type parity for `thanksReminder`  

## Deferred

Automatic reminders for pending peer feedback after arrival. **Done** in item 348 (`docs/pilot_feedback_remind_execution_report.md`).

## Proof

```bash
cd backend && npx prisma generate && npx tsc --noEmit && npm test -- --testPathPattern='remindPendingThanks|notificationTypes|domainEventType'
dart analyze lib/data/models/notification_record.dart lib/features/notifications/notifications_screen.dart
```
