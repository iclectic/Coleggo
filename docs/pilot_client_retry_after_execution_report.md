# Pilot client Retry-After execution report

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-client-retry-after-1a1a`  
**Roadmap item:** 188

## Goal

Surface server rate-limit wait times in Flutter when the API returns HTTP 429 with `Retry-After`.

## Delivered

1. `parseRetryAfterSeconds` reads the `Retry-After` header or JSON `retryAfterSeconds`  
2. `handleDioError` turns 429 responses into British English copy with an explicit wait  
3. Unit coverage for header preference, body fallback and singular/plural wait wording  

## Deferred

Automatic request retries after the wait (would amplify load under shared limits). Live IdP / FCM credentials after human validation (roadmap item 62).

## Proof

```bash
flutter test test/data/backend_api_client_test.dart
```
