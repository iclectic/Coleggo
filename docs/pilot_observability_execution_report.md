# Pilot observability execution report

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-observability-1a1a`

## Goal

Give staging on-call a vertical slice of crash intake, mock traces and error-budget SLOs without adding a real OpenTelemetry collector or mobile crash vendor.

## Delivered

1. `ClientTelemetryEvent` Prisma model + migration  
2. `POST /telemetry/events` with rate limit and mock attestation header  
3. `GET /telemetry/events` for the caller’s recent reports  
4. In-process mock OTEL span buffer (`mockOtel`) written from request logging  
5. `GET /telemetry/traces` JSON exporter stub  
6. SLO snapshot extended with error-budget remaining and burn flag  
7. Flutter `ClientTelemetryService` + error/crash hooks in backend mode  
8. Settings “Send diagnostic report”  
9. Unit + integration tests  
10. Demo script `backend/scripts/demo_pilot_observability.sh`  
11. Docs / roadmap truth-up  

## Explicitly deferred

- Real OpenTelemetry collectors / exporters  
- Sentry / Crashlytics / Firebase Crash Reporting  
- Play Integrity / App Attest (header remains mock-only)  

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test
bash backend/scripts/demo_pilot_observability.sh
```
