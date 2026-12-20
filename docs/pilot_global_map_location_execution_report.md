# Pilot global map framing from device location

**Date:** 20 December 2026  
**Branch:** `cursor/global-map-location-32d1`  
**Roadmap item:** 428

## Goal

Let the in-app map follow the traveller anywhere in the world. When location is allowed, Coleggo names the town, city and country, centres the map on the device, and shows a You pin that updates while the map stays open.
    10|
## Delivered

1. Reverse place lookup for town, city and country, with a nearby curated-city fallback  
2. `GET /places/reverse` for backend mode; the client can also resolve the place directly  
3. Map open requests a location fix, frames on that place, and no longer snaps an uncatalogued fix to a distant city or the UK default  
4. Meeting-place search no longer defaults to Great Britain when no city or region is supplied  
5. Foreground You-pin updates while the map is open, plus a Show me control  
6. Public pickup landmarks load from a nearby curated city only when one is within 80 km  

    20|## Privacy

- Location is requested for map framing and optional journey shares  
- The You pin updates only while the map is open and the app is in the foreground  
- Exact home addresses are never stored  
- Colleague pins remain journey-only and opt-in  

## Deferred

Widget-level test that the city-change snack Undo action restores the previous city (roadmap item 426). Live place search for towns outside the curated city list.
    30|
## Proof

```bash
cd backend && npm test -- --testPathPattern='reverseGeocode|worldCities|meetingPlaces'
cd .. && flutter test test/place_lookup_service_test.dart test/city_maps_test.dart test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos
```
