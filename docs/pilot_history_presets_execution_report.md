# Pilot journey history filter presets

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-history-presets-1a1a`  
**Roadmap item:** 366

## Goal

Offer one-tap combined history filters (state + Circle) and remember the last selection, without inventing live GPS.

## Delivered

1. Quick-filter chips for All / Completed / Archived plus active-Circle combined presets  
2. SharedPreferences restore of the last state + Circle selection on open  
3. Empty-state copy that respects Circle-scoped filters  

## Deferred

Server-side named saved searches and date-range history filters.

## Proof

```bash
dart analyze lib/data/services/journey_history_filter_prefs.dart lib/features/home/journey_history_list_screen.dart
flutter test test/journey_history_filter_prefs_test.dart
```
