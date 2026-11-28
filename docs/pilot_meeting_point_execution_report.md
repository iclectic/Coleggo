# Pilot meeting-point organiser polish

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-meeting-point-1a1a`

## Goal

Harden the organiser public meeting-point editor with clearer privacy copy, light client validation, and an audit event.

## Shipped

1. Dialog explains public landmarks only (no home / flat / driveway).
2. Client rejects labels shorter than three characters or that look like private addresses.
3. Audit event `circle.meeting_point_updated` on Circle `PATCH`.
4. Organiser demo script exercises a public meeting-point update.

## Explicitly deferred

- Server-side NLP or gazetteer verification of meeting points.
- Live IdP / FCM credentials after human validation.
