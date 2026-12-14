# Pilot journey job audit execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-journey-job-audit-1a1a`  
**Roadmap item:** 99

## Goal

Emit domain audit events when the confirmation-window job opens confirmation or marks a journey missed, so automated journey transitions appear in the same trail as HTTP cancel/confirm/backup.

## Delivered

1. Prisma `DomainEventType` values `journey_confirmation_opened` and `journey_missed`  
2. `advanceConfirmationWindows` records both events with null actor (system job)  
3. Phase 1 integration asserts confirmation-opened after the job runs  
4. Unit coverage for missed audit emission  
5. Closed-set unit coverage updated to length 40  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62).

## Proof

```bash
cd backend && npx prisma generate && npm test -- --testPathPattern='domainEventType|confirmationWindows'
```
