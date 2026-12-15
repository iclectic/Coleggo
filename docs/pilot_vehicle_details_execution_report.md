# Pilot structured vehicle details on trip card

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-vehicle-details-1a1a`  
**Roadmap item:** 239

## Goal

Let colleagues recognise the arriving car at an agreed pickup using structured colour and optional registration on the journey trip card, without live GPS or map SDK tracking.

## Delivered

1. `vehicleColour` and `vehicleRegistration` on profiles (migration + Prisma)  
2. `vehicleDisplay` composed line on the journey trip card (`colour` + type + plate)  
3. Auth register/migrate and profile/match directory responses expose the fields  
4. Flutter profile setup captures type, colour and optional registration  
5. Home trip card, profile and match details show the composed vehicle line  

## Deferred

Live map SDK, automatic plate recognition, and DVLA lookups.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|phase1'
dart analyze lib/data/models/commuter_profile.dart lib/data/models/journey.dart lib/features/profile/profile_setup_screen.dart
```
