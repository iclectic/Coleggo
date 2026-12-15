# Pilot telemetry read rate limit execution report

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-telemetry-read-limit-1a1a`  
**Roadmap item:** 181

## Goal

Slow authenticated telemetry diagnostics polling with a shared per-user rate limit.

## Delivered

1. Shared `telemetry-read:<userId>` bucket (60 attempts per minute) on `GET /telemetry/events`, `GET /telemetry/traces`, and `GET /telemetry/attestation` with HTTP 429  
2. Facilitator rate-limit diagnostics include the telemetry-read policy  
3. Observability integration asserts 429 after sixty telemetry-event probes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Rate-limit responses are not audited. Live OTEL collectors remain deferred.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit.test|observability.integration'
```
