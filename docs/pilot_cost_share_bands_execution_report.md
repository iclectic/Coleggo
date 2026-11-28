# Pilot cost-share corridor bands

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-cost-share-bands-1a1a`

## Goal

Let organisers choose short / medium / long corridor bands when applying optional colleague cost-share, and clear an existing agreement without editing raw fields.

## Shipped

1. Flutter cost-share dialog with band chips that reload the suggestion.
2. Apply uses the selected band; Clear calls the existing `clear: true` apply path.
3. Audit event `circle.cost_share_cleared` when an agreement is removed.
4. Organiser demo script exercises long-band apply and clear.
5. Roadmap item 48.

## Product guardrail

Copy still states this is a colleague share of running costs, not a fare, with settle-outside-the-app disclaimer.

## Explicitly deferred

- Live payment rails (non-goal).
- Live IdP / FCM credentials after human validation.
