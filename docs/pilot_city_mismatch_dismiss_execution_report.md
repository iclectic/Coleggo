# Pilot persist city-mismatch dismiss across app restarts

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-city-mismatch-dismiss-1a1a`  
**Roadmap item:** 386

## Goal

Remember a Keep decision for a preferred-city / nearer-city pair so the mismatch banner does not return after an app restart until the nearer city suggestion changes.

## Delivered

1. Device-local `CityMismatchDismissPrefs` storing `preferredId|nearerId`  
2. City map Keep writes the pair; Switch clears it  
3. Load skips the banner when the nearer city matches the stored dismiss  

## Privacy

On-device preference only; no coordinates are stored in the dismiss record.

## Deferred

Expiry after a number of days; multi-pair dismiss history.

## Proof

```bash
flutter test test/city_mismatch_dismiss_prefs_test.dart test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/data/services/city_mismatch_dismiss_prefs.dart lib/features/places/journey_map_screen.dart lib/features/state/providers.dart
```
