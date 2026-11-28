# Pilot offline expand execution report

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-offline-expand-1a1a`

## Goal

Widen the SharedPreferences outbox beyond journey attendance so join, messaging and organiser pause/resume survive brief offline windows, with conflict discard rules.

## Delivered

1. Expanded `OutboxOperationType` (message, join, pause, resume)  
2. Outbox key v2 with legacy v1 migration  
3. Flush outcomes: flushed / retry / discarded (404/conflict discard)  
4. Queue on connectivity failure for join, message, pause, resume  
5. Idempotent join key on backend circle repository  
6. Messaging `idempotencyKey` passthrough  
7. Settings “Flush offline outbox” with pending count  
8. Unit tests for migration and new types  
9. Docs / roadmap truth-up  

## Conflict rule

Server state wins. Entries that hit not-found / already-applied style domain errors are discarded so the queue cannot stall. Connectivity failures stay queued.

## Proof

```bash
flutter test test/offline_outbox_service_test.dart
cd backend && npm test
```
