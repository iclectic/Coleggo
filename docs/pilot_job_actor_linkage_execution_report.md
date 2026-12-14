# Pilot manual job actor linkage execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-job-actor-linkage-1a1a`  
**Roadmap item:** 108

## Goal

Pass the authenticated facilitator as `actorUserId` on confirmation-window and request-expiry job audit events, matching generate-journeys and apply-retention.

## Delivered

1. `advanceConfirmationWindows` accepts optional `actorUserId` and writes it on open/missed events  
2. `expirePendingRequests` accepts optional `actorUserId` and writes it on expiry events  
3. Manual `POST /jobs/advance-confirmation-windows` and `POST /jobs/expire-requests` pass the facilitator  
4. Unit coverage asserts actor linkage on both jobs  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Telemetry platform enum shipped in `docs/pilot_telemetry_platform_execution_report.md`.

## Proof

```bash
cd backend && npm test -- --testPathPattern='confirmationWindows|expireRequests'
```
