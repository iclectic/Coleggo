# Pilot incident report rate limit execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-incident-report-limit-1a1a`  
**Roadmap item:** 148

## Goal

Slow authenticated incident-report probing with a per-user rate limit beside the existing incident audit trail.

## Delivered

1. `POST /incidents` user bucket (`incident-report:<userId>`, 10 attempts per minute) with HTTP 429  
2. Facilitator rate-limit diagnostics include the incident-report policy  
3. Hardening integration asserts 429 after ten report probes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Successful reports still emit `incident_reported`. Rate-limit responses are not audited. Facilitator incident status updates remain a separate slice.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit|hardening.integration'
```
