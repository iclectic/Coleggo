# Pilot domain event types execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-event-types-1a1a`  
**Roadmap item:** 92

## Goal

Close free-string `DomainEvent.type` with a Prisma enum covering every audited event already emitted by pilot routes and jobs.

## Delivered

1. Prisma `DomainEventType` (underscore form of the previous dotted names)  
2. Migration remaps dotted legacy values onto the closed set  
3. `recordEvent` requires `DomainEventType`  
4. Call sites and tests updated to underscore vocabulary  
5. Unit coverage for the closed set size  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62).

## Proof

```bash
cd backend && npx prisma generate && npm test -- --testPathPattern='domainEventType|domainEventSubject'
```
