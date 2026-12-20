# Pilot worldwide home areas

**Date:** 20 December 2026  
**Branch:** `cursor/worldwide-home-areas-32d1`  
**Roadmap item:** 427

## Goal

Stop commute setup assuming every member lives on a Birmingham corridor. A colleague joining a ride to a shared worksite can enter a broad neighbourhood or town anywhere, and can reuse areas already used by colleagues at that worksite.
    10|
## Delivered

1. Public `/workplaces/areas` no longer returns the Birmingham pilot list  
2. `/workplaces/me/areas` returns colleague home areas for the caller's worksite  
3. Profile setup and commute edit accept a typed broad area, with suggestion chips  
4. Street-address-like labels are rejected on the client and at registration or migration  
5. Thank-you eligibility tests pin `now` to the fixture working day so Backend CI does not fail after that date  

## Privacy
    20|
Home area stays a broad label. Exact street addresses are rejected. Colleague suggestions never include a home address.

## Deferred

Same-day seat board, return journeys, and live place search for public pickups.

## Proof

```bash
    30|cd backend && npm test -- --testPathPattern='homeAreaPolicy|areaCatalog|journeyTripCard.test'
cd .. && flutter test test/home_area_test.dart
flutter analyze --no-pub --no-fatal-infos
```
