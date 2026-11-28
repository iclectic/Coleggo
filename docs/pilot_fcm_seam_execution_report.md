# Pilot FCM/APNs provider seam

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-fcm-seam-1a1a`

## Goal

Advance roadmap item 20 with a fail-closed HTTP push provider seam so pilot builds can select `mock`, `fcm` or `apns` via `PUSH_PROVIDER` without wiring production credentials yet.

## Delivered

1. `PUSH_PROVIDER=mock|fcm|apns` in runtime config.
2. `HttpPushDeliveryProvider` that records failed deliveries when credentials are missing (fail closed; journeys still succeed).
3. `GET /push/provider` status endpoint and richer `/push/deliveries` payload.
4. Flutter push deliveries screen shows active provider, status and delivery outcome.
5. Unit coverage for mock default and FCM fail-closed behaviour.

## Environment

| Variable | Purpose |
| --- | --- |
| `PUSH_PROVIDER` | `mock` (default), `fcm`, or `apns` |
| `FCM_ENDPOINT` / `FCM_SERVER_KEY` | Required for live FCM sends |
| `APNS_ENDPOINT` / `APNS_SERVER_KEY` | Required for live APNs sends |

## Out of scope

- Live Google/Apple credentials and production device token validation.
- Human validation of push UX with real devices (still gated by `docs/pilot_readiness.md`).
