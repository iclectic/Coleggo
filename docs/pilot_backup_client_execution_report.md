# Pilot backup nomination client

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-backup-client-1a1a`

## Goal

Give Circle organisers a Flutter surface to nominate a Circle-level backup driver, with offline outbox replay and an audit event. This is behavioural coverage for disruption, not a safety or character rating.

## Shipped

1. Organiser **Nominate backup** control on Circle details (active non-primary members only).
2. `AppController.nominateCircleBackupDriver` against `/circles/:id/backup-driver`.
3. Offline outbox type `nominateBackupDriver` with conflict-discard flush.
4. Audit event `circle.backup_nominated` on successful nomination.
5. Clarified boundary test name for unauthenticated pause/leave failures.

## Explicitly deferred

- Live IdP / FCM credentials (still blocked on human validation).
- Real Play Integrity / App Attest.
