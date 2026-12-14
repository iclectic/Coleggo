# Pilot attendance states execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-attendance-states-1a1a`  
**Roadmap item:** 79

## Goal

Enforce attendance status transitions on journey confirmation so updates are typed, validated, and refused when the journey is already closed.

## Delivered

1. `attendanceStates.ts` transition table for `AttendanceStatus`  
2. `POST /journeys/:id/confirm` uses `z.nativeEnum(AttendanceStatus)`  
3. Existing attendance rows assert transitions before update  
4. Closed journeys return 409 instead of a soft 400  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62).

## Proof

```bash
cd backend && npm test -- --testPathPattern='attendanceStates'
```
