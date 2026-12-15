# Pilot UK meeting-place search seam

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-meeting-places-1a1a`  
**Roadmap item:** 227

## Goal

Give organisers curated UK public pickup landmarks when agreeing a Circle meeting point, without a live map SDK or home-address search.

## Delivered

1. `GET /places/meeting` authenticated catalogue search (`q`, `region=GB`)  
2. In-repo UK landmark catalogue with approximate public coordinates only  
3. Per-user `meeting-places` rate limit  
4. Circle meeting-point editor surfaces searchable UK suggestions  
5. Local demo catalogue fallback when backend mode is off  

## Deferred

Live Google/Mapbox place search, interactive map pins, live driver ETA and turn-by-turn tracking.

## Proof

```bash
cd backend && npm test -- --testPathPattern='meetingPlaces|rateLimit.test|phase2.integration'
```
