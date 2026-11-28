# Pilot cost-share offline outbox

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-cost-share-outbox-1a1a`

## Goal

Queue optional colleague cost-share apply and clear when offline, with optimistic local Circle updates.

## Shipped

1. Outbox type `applyCostShare`.
2. `CommuteCircleRepository.applyCostShare` with stable Idempotency-Key.
3. Connectivity failure queues apply/clear and updates local Circle cost-share fields.
4. Offline outbox inspector label + unit coverage.

## Explicitly deferred

- Drift/SQLite durable store.
- Live IdP / FCM credentials after human validation.
