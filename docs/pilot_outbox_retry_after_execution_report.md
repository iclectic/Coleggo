# Pilot outbox Retry-After delayed flush execution report

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-outbox-retry-after-1a1a`  
**Roadmap item:** 190

## Goal

After an offline outbox flush hits HTTP 429, wait for the server Retry-After window before automatically flushing again.

## Delivered

1. `parseWaitSecondsFromMessage` and `outboxRetryDelaySeconds` (fallback 30s, cap 60s)  
2. Flush stops on the first retryable failure so shared buckets are not hammered  
3. Rate-limited failures schedule a single delayed `flushOfflineOutbox`  
4. Unit coverage for wait parsing and delay caps  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Cross-instance Redis rate limits.

## Proof

```bash
flutter test test/data/backend_api_client_test.dart
```
