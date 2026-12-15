# Pilot Maps links in shared trip summaries

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-summary-maps-1a1a`  
**Roadmap item:** 353

## Goal

Embed static Google Maps search links for the agreed public pickup and worksite in trip summary copy used for share and clipboard, without inventing live GPS or image snapshot APIs.

## Delivered

1. `buildPickupMapsUrl` / `buildWorksiteMapsUrl` helpers matching in-app Maps URL shape  
2. `summaryCopy` lines for pickup and worksite map links when landmarks resolve  
3. Honest disclaimer that map links are public landmarks, not live GPS  

## Deferred

Rendered static map image embeds (would need a Maps Static API key) and in-app interactive maps. Recent journey history **Done** in item 354 (`docs/pilot_journey_history_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='tripSummaryMaps|journeyTripCard'
```
