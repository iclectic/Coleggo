# Pilot timed peer-feedback reminders after worksite arrival

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-feedback-remind-1a1a`  
**Roadmap item:** 348

## Goal

Remind colleagues who still have pending peer feedback a short time after worksite arrival, without stars or live GPS.

## Delivered

1. `JourneyOccurrence.feedbackReminderSentAt` so each journey is reminded once  
2. Facilitator job `POST /jobs/remind-pending-feedback` (30-minute delay) with `feedbackReminder` notifications  
3. Audit `journey_feedback_reminder_sent`  
4. Clear arrived-at-worksite resets the reminder marker  
5. Flutter notification type parity for `feedbackReminder`  

## Deferred

Auto-complete after feedback is fully submitted. **Done** in item 349 (`docs/pilot_auto_complete_execution_report.md`).

## Proof

```bash
cd backend && npx prisma generate && npx tsc --noEmit && npm test -- --testPathPattern='remindPendingFeedback|notificationTypes|domainEventType|efficiencyMetrics'
dart analyze lib/data/models/notification_record.dart lib/features/notifications/notifications_screen.dart
```
