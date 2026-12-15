# Pilot push rate-limit audit execution report

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-push-rate-audit-1a1a`  
**Roadmap item:** 202

## Goal

Leave a domain audit trail when push device registration, removal and test push writes are blocked by in-process rate limits.

## Delivered

1. Push device and test 429 paths record `rate_limit_exceeded` with matching key prefixes  
2. Hardening integration asserts both audits  

## Deferred

Auditing remaining 429 routes. Live IdP / FCM credentials after human validation (roadmap item 62).

## Proof

```bash
cd backend && npm test -- --testPathPattern='hardening.integration'
```
