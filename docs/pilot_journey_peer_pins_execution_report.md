# Pilot journey-only approximate colleague location pins

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-journey-peer-pins-1a1a`  
**Roadmap item:** 371

## Goal

Let Circle colleagues see each other’s approximate location during an active commute (for example both in Berlin), without continuous home GPS or exact addresses.

## Delivered

1. Attendance fields for journey-only location sharing (`locationSharingEnabled`, coarsened lat/lng, `locationSharedAt`)  
2. Coordinate coarsening (~500 m grid) before storage  
3. `POST /journeys/:id/location-share` and `POST /journeys/:id/clear-location-share`  
4. `GET /journeys/:id/location-shares` for active, non-stale peer pins (30-minute freshness)  
5. Shares cleared when the journey is marked complete  
6. Domain events `journey_location_share_updated` / `journey_location_share_cleared`  
7. Home **Colleague locations** panel: opt-in toggle, refresh, open peer pins in Maps  
8. Share seed uses preferred city or agreed pickup landmark when device GPS is not yet wired  

## Privacy

- Opt-in per journey only  
- Coarsened coordinates only; never exact home GPS  
- Pins expire after 30 minutes without refresh  
- Sharing stops on clear or journey complete  

## Deferred

Device GPS refresh (roadmap 372). **Done.** Embedded interactive map with live peer markers (roadmap 373). **Done** (`docs/pilot_city_map_execution_report.md`).

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyLocationShare|rateLimit.test'
cd .. && flutter analyze --no-pub --no-fatal-infos
```
