# Pilot optimistic Circle pause, resume and backup

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-pause-optimistic-1a1a`

## Goal

When organiser pause, resume or backup nomination is queued offline, update local Circle state immediately so the UI matches intent before flush.

## Shipped

1. Offline pause sets Circle state to `paused`.
2. Offline resume restores `active` or `full` from member/seat counts.
3. Offline backup nomination promotes the selected member locally.
4. Existing outbox flush and conflict-discard rules unchanged.

## Explicitly deferred

- Live IdP / FCM credentials after human validation.
