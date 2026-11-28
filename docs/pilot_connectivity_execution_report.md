# Pilot connectivity execution report

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-connectivity-1a1a`  
**Source plan:** deferred items after Phase 3 in `docs/master_efficiency_roadmap.md`

## Goal

Close the remaining pilot seam: server-backed journey writes with offline replay, mock push delivery that respects quiet hours, and a mockable OIDC login path.

## Delivered

| Item | Status | Evidence |
| --- | --- | --- |
| Journey confirm/cancel/backup API wiring in Flutter | Done | `BackendJourneyRepository` + `AppController` sync |
| Offline outbox (SharedPreferences) | Done | `OfflineOutboxService` + `flushOfflineOutbox()` |
| Device push token registration | Done | `POST /push/devices`, `DevicePushToken` model |
| Mock push delivery + quiet hours | Done | `PushDeliveryProvider` + `notifyUser` |
| Peer notify on confirm/cancel | Done | Journey routes call `notifyUser` |
| Mock OIDC start/callback | Done | `GET /auth/oidc/start`, `POST /auth/oidc/callback` when `OIDC_ENABLED=true` |
| Real FCM/APNs / real IdP | Deferred | Interfaces keep mock providers |

## Proof

```bash
cd backend && npm test
bash backend/scripts/demo_pilot_connectivity.sh
```

## Product reminder

SSO and push do not turn Coleggo into a marketplace. OIDC remains worksite-bounded. Push is for confirmation and cancellation reliability, not live tracking spectacle.
