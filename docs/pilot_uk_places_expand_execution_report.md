# Pilot UK meeting-place catalogue expansion

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-uk-places-expand-1a1a`  
**Roadmap item:** 238

## Goal

Broaden the curated UK public pickup landmark catalogue so Circles in more cities can agree a mapped pickup without a live map SDK.

## Delivered

1. Additional public station/plaza landmarks across UK cities (England, Scotland, Wales, Northern Ireland)  
2. Flutter local catalogue kept in sync for offline demo search  
3. Search limit raised to 30; locality coverage assertions in unit tests  

## Deferred

Live Google/Mapbox place search and non-UK catalogues.

## Proof

```bash
cd backend && npm test -- --testPathPattern='meetingPlaces'
dart analyze lib/data/models/meeting_place.dart
```
