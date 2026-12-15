# Pilot one-tap reconfirm for a stale pickup acknowledgement

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-ack-reconfirm-1a1a`  
**Roadmap item:** 330

## Goal

Let a passenger confirm their pickup acknowledgement is still accurate by refreshing its timestamp in one tap, without inventing live GPS.

## Delivered

1. Trip card `meetingPointAcknowledgedMayBeStale` and `suggestRefreshStaleMeetingPointAck`  
2. `POST /journeys/:id/refresh-ack-signal` re-stamps `meetingPointAcknowledgedAt`  
3. Domain event `journey_ack_signal_refreshed` and rate-limit policy `refresh-ack`  
4. Flutter confirm button beside clearable stale acknowledgement actions  

## Deferred

One-tap reconfirm for stale thank-you marks after journey completion. **Done** in item 331 (`docs/pilot_thanks_reconfirm_execution_report.md`).

## Proof

```bash
cd backend && npx prisma generate && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit'
dart analyze lib/data/models/journey.dart lib/data/repositories lib/features/home/home_screen.dart lib/features/state/app_controller.dart
```
