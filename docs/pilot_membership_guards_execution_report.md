# Pilot membership guards execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-membership-guards-1a1a`  
**Roadmap item:** 75

## Goal

Stop Circles being orphaned when the sole organiser leaves, and stop backup nomination from demoting organisers or primary drivers.

## Delivered

1. `membershipGuards.ts` for sole-lead leave and backup nomination rules  
2. `POST /circles/:id/leave` returns 409 when the only lead would leave other members behind  
3. `POST /circles/:id/backup-driver` returns 409 for lead demotion; previous backup returns to passenger  
4. Leaving clears `backupDriverId` when the leaving member was the backup  
5. Phase 2 covers demotion refusal and sole-organiser leave refusal  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62).

## Proof

```bash
cd backend && npm test -- --testPathPattern='membershipGuards|phase2'
```
