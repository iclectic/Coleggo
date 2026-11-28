# Pilot organiser Circle details offline outbox

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-organiser-outbox-1a1a`

## Goal

Queue organiser Circle detail patches (seats, days, departure window, meeting point, cost-share fields) when offline, with optimistic local updates and stable Idempotency-Key replay.

## Shipped

1. Outbox type `updateCircleDetails`.
2. Connectivity failure queues the patch and applies an optimistic local Circle update.
3. Flush dispatches through `CommuteCircleRepository.updateCircleDetails` with the stored idempotency key.
4. Offline outbox inspector label for the new operation.
5. Unit coverage for enqueue of the new type.

## Conflict rule

Unchanged: server state wins; 404/conflict-style errors discard the entry; connectivity failures stay queued.

## Explicitly deferred

- Drift/SQLite durable store (SharedPreferences outbox remains).
- Live IdP / FCM credentials after human validation.

## Follow-up

- Cost-share apply/clear offline outbox: `docs/pilot_cost_share_outbox_execution_report.md`.
