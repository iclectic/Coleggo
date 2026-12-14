# Pilot retention job audit execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-retention-job-audit-1a1a`  
**Roadmap item:** 104

## Goal

Record a domain audit event whenever the retention job runs, including when a global legal hold skips purges.

## Delivered

1. Prisma `DomainEventType.retention_applied` plus migration  
2. `applyRetention` emits the event with purge counts / skip flag in the payload  
3. Manual `POST /jobs/apply-retention` passes the facilitator as actor  
4. Unit and Phase 3 integration coverage  
5. Closed-set unit coverage updated to length 45  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62).

## Proof

```bash
cd backend && npx prisma generate && npm test -- --testPathPattern='domainEventType|applyRetention'
```
