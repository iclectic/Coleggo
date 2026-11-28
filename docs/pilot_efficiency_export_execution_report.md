# Pilot efficiency markdown export

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-efficiency-export-1a1a`

## Goal

Let facilitators copy an employer-safe corridor efficiency report for pilot conversations with facilities teams, without exposing individual home locations.

## Shipped

1. Shared `loadWorksiteEfficiency` builder used by JSON and export routes.
2. `GET /metrics/efficiency/export` (markdown default, JSON optional) with `metrics.efficiency_exported` audit.
3. Flutter Corridor efficiency screen: copy markdown to clipboard.
4. Unit coverage for markdown rendering; phase3 assertion for the export route.

## Explicitly deferred

- Live IdP / FCM credentials (still blocked on human validation).
- Automated email delivery of reports to employers.
