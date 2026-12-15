# Pilot journey rate-limit audit execution report

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-journey-rate-audit-1a1a`  
**Roadmap item:** 197

## Goal

Leave a domain audit trail when journey cancel and backup nomination writes are blocked by in-process rate limits.

## Delivered

1. Journey cancel and backup 429 paths record `rate_limit_exceeded` with matching key prefixes  
2. Hardening integration asserts both audits  

## Deferred

Auditing remaining 429 routes. Live IdP / FCM credentials after human validation (roadmap item 62).

## Proof

```bash
cd backend && npm test -- --testPathPattern='hardening.integration'
```
