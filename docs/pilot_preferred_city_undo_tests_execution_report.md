# Pilot verify the preferred city switch and Undo round trip

**Date:** 16 December 2026  
**Branch:** `cursor/pilot-home-city-chip-undo-1a1a`  
**Roadmap item:** 425 (revised)

## Why this replaced the planned item

Item 425 proposed an Undo on the Home city chip. The Home tile only navigates to the city screen, where the switch and its Undo already happen, so a second Undo would duplicate that flow. Items 415 to 424 had only been covered by pure helper tests, so this slice verifies the real behaviour instead.

## Delivered

`test/preferred_city_undo_test.dart` drives `savePreferredCity` and `undoPreferredCityChange` through a real `ProviderContainer` with mock preferences:

1. Switching city clears the new city's landmark filter and camera, and Undo restores the previous city plus both cleared values  
2. Saving the same city again offers no Undo and keeps map state  
3. Undo does not re-clear the previous city's map state  

## Verification

Full suite: 107 tests pass. `flutter analyze` reports only the existing `use_null_aware_elements` infos, with no warnings or errors.

## Deferred

Widget-level test that the snack Undo action triggers the restore.

## Proof

```bash
flutter test
flutter analyze --no-pub --no-fatal-infos
```
