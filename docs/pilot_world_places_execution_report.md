# Pilot expand curated public meeting places worldwide

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-world-places-1a1a`  
**Roadmap item:** 374

## Goal

Give every curated world city at least one public pickup landmark so members in Madrid, Nairobi, Melbourne and beyond can bind Circles to recognisable public places, not home addresses.

## Delivered

1. Expanded `WORLD_MEETING_PLACE_CATALOG` so all 46 world-city ids have curated public landmarks (102 places total)  
2. Extra landmarks for previously thin cities (Munich, Amsterdam, Sydney, Tokyo, Lagos, Dublin)  
3. Flutter `localWorldMeetingPlaces` and `localWorldCities` regenerated to mirror the backend catalogues for offline demos  
4. City-scoped search continues to return only landmarks for the preferred city  

## Privacy

- Public stations, plazas and transit hubs only  
- Exact home addresses are never catalogued  

## Deferred

Live Google/Mapbox place search once credentials are validated; denser neighbourhood coverage per city.

## Proof

```bash
cd backend && npm test -- --testPathPattern='meetingPlaces'
cd .. && flutter analyze --no-pub --no-fatal-infos lib/data/models/meeting_place.dart lib/data/models/world_city.dart
```
