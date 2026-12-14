# Pilot domain event subject type execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-event-subject-1a1a`  
**Roadmap item:** 91

## Goal

Close free-string `DomainEvent.subjectType` with a Prisma enum covering the audit subjects already used in production seams.

## Delivered

1. Prisma `DomainEventSubjectType` (`user`, `circle`, `journey`, `commuteRequest`, `message`, `message_moderation_report`, `incident`, `worksite`)  
2. Migration remaps a few legacy aliases onto the closed set  
3. `recordEvent` and request-expiry audit writes use the typed subject  
4. Unit coverage for the closed set  

## Deferred

Closing free-string `DomainEvent.type` vocabulary; live IdP / FCM after human validation (roadmap item 62).

## Proof

```bash
cd backend && npx prisma generate && npm test -- --testPathPattern='domainEventSubject'
```
