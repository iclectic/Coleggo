# Pilot worldwide city catalogue and map framing

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-world-cities-1a1a`  
**Roadmap item:** 370

## Goal

Make Coleggo usable worldwide by framing maps and public pickup landmarks around the city the user is in (for example Berlin), without turning continuous home GPS into a default product surface.

## Delivered

1. Curated `WORLD_CITY_CATALOG` with city centres, country codes and time zones  
2. `GET /places/cities` authenticated search (`q`, `country`, `limit`)  
3. `GET /places/cities/nearest` from approximate device coordinates (nearest city centre only)  
4. Meeting-place catalogue expanded beyond the UK with `cityId` scoping (Berlin and other cities)  
5. `GET /places/meeting` accepts `cityId` as well as `region`  
6. Flutter **Your city** screen: search, select, open city in Maps, list city-scoped public pickups  
7. Preferred city persisted on-device; surfaced on Home and Profile  
8. Circle meeting-point editor uses the preferred city for pickup suggestions  

## Privacy

- City centres and public landmarks only; never exact home addresses  
- Device coordinates for nearest-city are not stored as home GPS  
- Live colleague location pins remain deferred as journey-only opt-in (roadmap 371)

## Deferred

Embedded interactive map SDK, continuous live GPS, journey-session peer location shares.

## Proof

```bash
cd backend && npm test -- --testPathPattern='worldCities|meetingPlaces|rateLimit.test'
cd .. && flutter test test/city_maps_test.dart
```
