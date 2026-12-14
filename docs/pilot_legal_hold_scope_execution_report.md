# Pilot legal hold scope execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-legal-hold-scope-1a1a`  
**Roadmap item:** 93

## Goal

Close free-string `LegalHold.scope` with a Prisma enum shared by retention and account-deletion hold checks.

## Delivered

1. Prisma `LegalHoldScope` (`global`, `user`, `workplace`)  
2. Migration remaps a few legacy aliases onto the closed set  
3. `hasActiveLegalHold` and `applyRetention` use the typed scope  
4. Unit coverage for the closed set  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62).

## Proof

```bash
cd backend && npx prisma generate && npm test -- --testPathPattern='legalHoldScope'
```
