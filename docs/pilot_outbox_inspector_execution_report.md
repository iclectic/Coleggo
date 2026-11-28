# Pilot offline outbox inspector

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-outbox-inspector-1a1a`

## Goal

Give facilitators a Flutter surface to inspect queued offline writes, flush them, or discard individual / all entries without guessing from Settings alone.

## Shipped

1. `/offline-outbox` screen listing pending entries with type, age and idempotency key.
2. Flush now, discard one, and clear-all actions.
3. Settings link renamed to open the inspector.
4. Controller helpers for list / discard / clear.

## Explicitly deferred

- Drift/SQLite durable store (SharedPreferences outbox remains).
- Live IdP / FCM credentials after human validation.
