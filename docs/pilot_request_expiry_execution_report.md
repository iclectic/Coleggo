# Pilot request expiry execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-request-expiry-1a1a`  
**Roadmap item:** 73

## Goal

Make pending join-request expiry server-authoritative: job transitions use the request state table, APIs return truthful `expiresAt`, and Flutter stops inventing a fresh 7-day window on every fetch.

## Delivered

1. Shared `requestExpiresAt` / TTL helpers used by serializers and the expire job  
2. `POST /jobs/expire-requests` expires row-by-row with `assertRequestTransition` and `request.expired` audit events  
3. `GET /requests/mine`, circle nested requests, join create, and cancel responses include `expiresAt`  
4. Nested circle requests include `requesterProfileId` (not only user id)  
5. Flutter backend mappers prefer server `expiresAt` and `requesterProfileId`  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62).

## Proof

```bash
cd backend && npm test -- --testPathPattern='requestExpiry|expireRequests|hardening'
flutter test test/data/backend_request_mapping_test.dart
```
