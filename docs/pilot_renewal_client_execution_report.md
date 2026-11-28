# Pilot verification renewal client

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-renewal-client-1a1a`

## Goal

Give colleagues a Flutter surface to inspect workplace verification currency and renew domain verification before discovery trust drops.

## Delivered

1. `loadVerificationStatus()` from `/auth/me` (current flag, expiry, workplace domain).
2. `renewWorkplaceVerification(email)` via `POST /auth/verify-workplace`.
3. Verification renewal screen under Settings (backend mode).
4. Copy clarifies domain access only, not character or driving fitness.

## Out of scope

- Forced re-verification gates that block all navigation when expired (still relies on server-side trust checks).
- Email delivery of renewal reminders (push seam remains mock/fail-closed).
