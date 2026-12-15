# Pilot membership rate-limit audit execution report

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-membership-rate-audit-1a1a`  
**Roadmap item:** 193

## Goal

Leave a domain audit trail when circle leave, accept and decline writes are blocked by in-process rate limits.

## Delivered

1. Leave, accept and decline 429 paths record `rate_limit_exceeded` with matching key prefixes  
2. Phase 2 integration asserts leave, accept and decline 429 audits  

## Deferred

Auditing remaining 429 routes. Live IdP / FCM credentials after human validation (roadmap item 62).

## Proof

```bash
cd backend && npm test -- --testPathPattern='phase2.integration'
```
