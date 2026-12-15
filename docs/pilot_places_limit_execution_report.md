# Pilot denser meeting-place and city search limits

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-places-limit-1a1a`  
**Roadmap item:** 376

## Goal

Stop truncating densified city pickup lists and worldwide city catalogues at the old low search limits so members see the full curated set for cities such as Berlin and Birmingham.

## Delivered

1. Meeting-place search default raised to 24 (max 60)  
2. World-city search default raised to 50 (max 80) so the full catalogue returns by default  
3. Flutter clients pass `limit` on `/places/meeting` and `/places/cities`  
4. Your city screen shows city and pickup counts; Circle meeting-point dialog lists more suggestions  

## Privacy

Unchanged: curated public landmarks and city centres only.

## Deferred

Live place-provider search; pagination UI for catalogues larger than the hard caps.

## Proof

```bash
cd backend && npm test -- --testPathPattern='meetingPlaces|worldCities'
flutter analyze --no-pub --no-fatal-infos lib/features/state/app_controller.dart lib/features/places/city_screen.dart
```
