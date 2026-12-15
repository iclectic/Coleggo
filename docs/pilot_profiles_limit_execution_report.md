# Pilot profiles directory rate limit execution report

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-profiles-limit-1a1a`  
**Roadmap item:** 167

## Goal

Slow authenticated colleague directory probing with a shared per-user rate limit beside the existing worksite-scoped privacy filters.

## Delivered

1. Shared `profiles:<userId>` bucket (30 attempts per minute) on `GET /profiles` and `GET /profiles/:id` with HTTP 429  
2. Facilitator rate-limit diagnostics include the profiles policy  
3. Profiles integration asserts 429 after thirty directory probes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Rate-limit responses are not audited.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit|profiles.integration'
```
