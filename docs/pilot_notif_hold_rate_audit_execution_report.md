# Pilot notification and legal hold rate-limit audit execution report

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-notif-hold-rate-audit-1a1a`  
**Roadmap item:** 201

## Goal

Leave a domain audit trail when notification mark-read and legal hold place or release writes are blocked by in-process rate limits.

## Delivered

1. Notification mark-read and legal hold 429 paths record `rate_limit_exceeded` with matching key prefixes  
2. Hardening integration asserts both audits  

## Deferred

Auditing remaining 429 routes. Live IdP / FCM credentials after human validation (roadmap item 62).

## Proof

```bash
cd backend && npm test -- --testPathPattern='hardening.integration'
```
