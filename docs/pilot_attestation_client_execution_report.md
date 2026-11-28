# Pilot mock attestation diagnostics client

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-attestation-client-1a1a`

## Goal

Let facilitators exercise the mock device-attestation seam from Flutter: switch `mock-ok` / `mock-fail` / omit, see policy notes, and observe accepted vs rejected telemetry posts.

## Shipped

1. `GET /telemetry/attestation` mock policy description.
2. Persisted `MockAttestationMode` on the client telemetry service.
3. Telemetry diagnostics screen chips to select the mock token.
4. Diagnostic send returns false when attestation is rejected.
5. Observability integration assertion for the policy endpoint.

## Explicitly deferred

- Real Play Integrity / App Attest.
- Live IdP / FCM credentials after human validation.
