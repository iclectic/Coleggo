import 'package:coleggo/data/models/world_city.dart';
import 'package:coleggo/features/places/journey_map_points.dart';
import 'package:coleggo/features/state/providers.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:latlong2/latlong.dart';
import 'package:shared_preferences/shared_preferences.dart';

Future<ProviderContainer> _container() async {
  SharedPreferences.setMockInitialValues({});
  final preferences = await SharedPreferences.getInstance();
  final container = ProviderContainer(
    overrides: [sharedPreferencesProvider.overrideWithValue(preferences)],
  );
  addTearDown(container.dispose);
  return container;
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  final berlin = findLocalWorldCityById('de-berlin')!;
  final munich = findLocalWorldCityById('de-munich')!;
  final camera = rememberedMapCamera(
    center: const LatLng(52.52, 13.405),
    zoom: 12,
    rotation: 15,
  );

  test('switching city clears the new city map state and Undo restores it',
      () async {
    final container = await _container();
    final notifier = container.read(appControllerProvider.notifier);

    await notifier.savePreferredCity(munich);
    await container
        .read(landmarkFilterPrefsProvider)
        .save(cityId: berlin.id, query: 'Hauptbahnhof');
    await container
        .read(mapCameraPrefsProvider)
        .save(cityId: berlin.id, camera: camera);

    final undo = await notifier.savePreferredCity(berlin);

    expect(undo, isNotNull);
    expect(undo!.previousCity.id, munich.id);
    expect(notifier.loadPreferredCity().id, berlin.id);
    expect(container.read(landmarkFilterPrefsProvider).load(berlin.id), isEmpty);
    expect(container.read(mapCameraPrefsProvider).load(berlin.id), isNull);

    await notifier.undoPreferredCityChange(undo);

    expect(notifier.loadPreferredCity().id, munich.id);
    expect(
      container.read(landmarkFilterPrefsProvider).load(berlin.id),
      'Hauptbahnhof',
    );
    expect(container.read(mapCameraPrefsProvider).load(berlin.id), camera);
  });

  test('saving the same city again offers no Undo and keeps map state',
      () async {
    final container = await _container();
    final notifier = container.read(appControllerProvider.notifier);

    await notifier.savePreferredCity(berlin);
    await container
        .read(landmarkFilterPrefsProvider)
        .save(cityId: berlin.id, query: 'Hauptbahnhof');

    final undo = await notifier.savePreferredCity(berlin);

    expect(undo, isNull);
    expect(
      container.read(landmarkFilterPrefsProvider).load(berlin.id),
      'Hauptbahnhof',
    );
  });

  test('Undo does not re-clear the previous city map state', () async {
    final container = await _container();
    final notifier = container.read(appControllerProvider.notifier);

    await notifier.savePreferredCity(munich);
    await container
        .read(landmarkFilterPrefsProvider)
        .save(cityId: munich.id, query: 'Marienplatz');

    final undo = await notifier.savePreferredCity(berlin);
    await notifier.undoPreferredCityChange(undo!);

    expect(notifier.loadPreferredCity().id, munich.id);
    expect(
      container.read(landmarkFilterPrefsProvider).load(munich.id),
      'Marienplatz',
    );
  });
}
