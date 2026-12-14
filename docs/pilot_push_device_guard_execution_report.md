# Pilot push device and test rate limits execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-push-device-guard-1a1a`  
**Roadmap item:** 142

## Goal

Slow authenticated push-token churn and facilitator test-push spam with per-user rate limits beside the existing register/remove/test audits.

## Delivered

1. Shared `POST/DELETE /push/devices` user bucket (`push-device:<userId>`, 20 attempts per minute) with HTTP 429  
2. `POST /push/test` user bucket (`push-test:<userId>`, 10 attempts per minute) with HTTP 429  
3. Facilitator rate-limit diagnostics include both policies  
4. Push integration asserts 429 after device and test probes  

## Deferred

Live FCM / APNs credentials after human validation (roadmap item 62). Successful register/remove/test audits are unchanged. Rate-limit responses are not audited.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit|push.integration'
```
