# Pilot Circle seats organiser client

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-seats-client-1a1a`

## Goal

Let Circle organisers adjust seat capacity from Flutter, with server-side validation that seats cannot fall below current membership.

## Shipped

1. Organiser **Adjust seats** dialog on Circle details (1 to 8, not below members).
2. Backend rejects seat counts below membership with a clear error.
3. Audit event `circle.seats_updated` when seats change.
4. Phase 2 assertion for the under-member rejection.

## Explicitly deferred

- Live IdP / FCM credentials after human validation.
