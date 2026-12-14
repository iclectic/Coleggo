# Pilot idempotency persist-before-response execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-idempotency-persist-1a1a`  
**Roadmap item:** 135

## Goal

Stop flaky join (and similar) idempotency replays that returned business `409` because the first response was sent before the idempotency key row was written.

## Delivered

1. `withIdempotency` persists the key/status/body, then sends the JSON response  
2. Concurrent create conflicts remain ignored (unique constraint catch)  
3. Phase 1 join replay coverage stays the proof path  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Cross-instance Redis idempotency remains out of scope.

## Proof

```bash
cd backend && npm test -- --testPathPattern='phase1.integration'
```
