# Pilot membership offline outbox

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-membership-offline-1a1a`

## Goal

Queue Circle membership pause/resume and leave when the device is offline, with optimistic local updates and the existing conflict-discard flush rules.

## Shipped

1. Outbox types `pauseParticipation` and `leaveCircle`.
2. Optimistic local membership status / circle removal while queued.
3. Flush dispatch through the existing Circle repository APIs.
4. Outbox unit coverage for the new operation types.

## Explicitly deferred

- Drift/SQLite durable store (SharedPreferences outbox remains).
- Live IdP / FCM credentials after human validation.
