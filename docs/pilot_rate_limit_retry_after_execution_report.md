# Pilot rate-limit Retry-After execution report

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-rate-limit-retry-after-1a1a`  
**Roadmap item:** 187

## Goal

Make every HTTP 429 from in-process rate limits return a consistent JSON body and a standard `Retry-After` header.

## Delivered

1. Shared `respondRateLimited` helper in `backend/src/lib/rateLimit.ts` that sets `Retry-After` and `{ error, retryAfterSeconds }`  
2. All route 429 responses wired through the helper (including previously incomplete bodies)  
3. Unit coverage for the helper and social integration asserts matching `Retry-After` headers on auth status and OAuth start probes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Rate-limit responses are not audited.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit.test|social.integration'
```
