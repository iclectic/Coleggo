# Pilot dedicated skippedAt attendance column

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-skipped-at-1a1a`  
**Roadmap item:** 313

## Goal

Store a dedicated `skippedAt` timestamp when a member cannot make today's pickup, so skip age does not rely on attendance `updatedAt`.

## Delivered

1. Prisma `Attendance.skippedAt` with migration  
2. Skip and clear-skip routes set and clear `skippedAt`  
3. Trip card skip age uses `skippedAt`  

## Deferred

Backfill `skippedAt` for historical notTravelling rows that only have `updatedAt`. Relative ages for thank-you and feedback follow as later trip-card polish.

## Proof

```bash
cd backend && npx prisma generate && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
```
