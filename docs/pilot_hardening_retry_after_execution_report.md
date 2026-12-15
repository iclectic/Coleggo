# Pilot hardening Retry-After header coverage

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-hardening-retry-after-1a1a`  
**Roadmap item:** 211

## Goal

Prove every pilot hardening HTTP 429 probe returns a `Retry-After` header that matches `retryAfterSeconds` in the JSON body.

## Delivered

1. Hardening integration assertions for `Retry-After` on all 31 rate-limit probes  
2. Validation export probe also asserts body `retryAfterSeconds` for parity with other paths  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62).

## Proof

```bash
cd backend && npm test -- --testPathPattern='hardening.integration'
```
