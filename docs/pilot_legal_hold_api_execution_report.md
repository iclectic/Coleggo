# Pilot legal hold place/release API execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-legal-hold-api-1a1a`  
**Roadmap item:** 118

## Goal

Give facilitators an authenticated API to place and release legal holds, with a documented audit trail, instead of inserting rows only through direct database access.

## Delivered

1. `GET /legal-holds`, `POST /legal-holds`, `POST /legal-holds/:id/release`  
2. Scope validation (global without subject; user/workplace require subject)  
3. Prisma `DomainEventSubjectType.legal_hold` plus `legal_hold_placed` / `legal_hold_released`  
4. Phase 3 asserts place, list, account-delete block, release and invalid global payload  
5. Closed-set unit coverage updated (types length 53)  

## Deferred

Flutter client for placing/releasing holds shipped in `docs/pilot_legal_hold_client_execution_report.md`. Live IdP / FCM after human validation (roadmap item 62).

## Proof

```bash
cd backend && npx prisma generate && npm test -- --testPathPattern='domainEventType|domainEventSubject|phase3.integration|legalHoldScope'
```
