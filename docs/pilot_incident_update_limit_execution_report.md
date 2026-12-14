# Pilot incident update rate limit execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-incident-update-limit-1a1a`  
**Roadmap item:** 149

## Goal

Slow authenticated incident-queue probing with a per-user rate limit beside the existing incident-report limit and status-update audit trail.

## Delivered

1. `PATCH /incidents/:id` user bucket (`incident-update:<userId>`, 20 attempts per minute) with HTTP 429  
2. Facilitator rate-limit diagnostics include the incident-update policy  
3. Hardening integration asserts 429 after twenty update probes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Successful updates still emit `incident_updated`. Rate-limit responses are not audited.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit|hardening.integration'
```
