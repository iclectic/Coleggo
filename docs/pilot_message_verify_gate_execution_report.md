# Pilot Circle messaging workplace-verification gate

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-message-verify-gate-1a1a`  
**Roadmap item:** 220

## Goal

Keep Circle messaging among currently verified colleagues only.

## Delivered

1. Circle message read and send return 403 when workplace verification is missing or expired  
2. Phase 2 coverage for the unverified messaging path  

## Deferred

Live IdP/FCM credentials after human validation (roadmap item 62).

## Proof

```bash
cd backend && npm test -- --testPathPattern='phase2.integration|phase3.integration|hardening.integration'
```
