# Pilot OIDC token exchange seam

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-oidc-seam-1a1a`

## Goal

Advance roadmap item 21 with a real HTTP authorization-code exchange that fails closed when IdP credentials are incomplete, while keeping the mock provider as the pilot default.

## Delivered

1. `OIDC_TOKEN_URL`, `OIDC_USERINFO_URL`, and `OIDC_CLIENT_SECRET` runtime settings.
2. HTTP token + userinfo exchange in `exchangeOidcCode` when `OIDC_PROVIDER=oidc`.
3. `exchangeReady` on `GET /auth/oidc/status`.
4. Flutter verification screen reflects mock vs real readiness and disables SSO when real credentials are incomplete.
5. Unit coverage with injectable fetch for successful and fail-closed paths.

## Environment

| Variable | Purpose |
| --- | --- |
| `OIDC_ENABLED` | Enable SSO routes |
| `OIDC_PROVIDER` | `mock` (default) or `oidc` |
| `OIDC_CLIENT_ID` / `OIDC_CLIENT_SECRET` | Confidential client credentials |
| `OIDC_AUTHORIZATION_URL` | Authorize redirect |
| `OIDC_TOKEN_URL` | Token endpoint |
| `OIDC_USERINFO_URL` | UserInfo endpoint |
| `OIDC_REDIRECT_URI` | Optional redirect_uri for the token request |

## Out of scope

- Live company IdP credentials and discovery document caching.
- Human validation of SSO UX (still gated by `docs/pilot_readiness.md`).
